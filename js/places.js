// Místa v krytu. Každé vrátí, co se má promítnout na věci ve scéně, kam poletí kamera a co se s věcmi stane:
// { els, pins(), cam(), layout(ms), near(zblízka?), leave(ms, kam), stop(), focus }
import { LESSONS } from './lessons.js?v=16';
import { BOARD, BREAKERS, notes } from './room.js?v=16';
import { trans, rot, scale, mul, chain } from './mat.js?v=16';
import { ring, path } from './ink.js?v=16';
import { desk } from './desky.js?v=16';
import { phone } from './radio.js?v=16';
import { rulebook } from './kniha.js?v=16';
import { cabinet } from './kartoteka.js?v=16';
import { part, setPart, lit, clockSet } from './tajemstvi.js?v=16';
import * as store from './store.js?v=16';

const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const learned = () => store.get('lekce', []);

export const places = {
  hrat: desk, spojeni: phone, predpisy: rulebook,

  // ---------- nástěnka: lekce jsou přišpendlené lístky; za všechny visí na nástěnce kolo od dveří ----------
  vycvik(app) {
    const t = app.table, done = learned(), a = el('div', 'nastenka', '<h2 class="skryt">Výcvik</h2>'), next = LESSONS.findIndex((l) => !done.includes(l.id));
    const L = LESSONS.map((l, i) => { const b = el('button', 'listek' + (done.includes(l.id) ? ' splneno' : '') + (i === next ? ' dalsi' : ''), `<i>${i + 1}</i><b>${l.name}</b><span>${l.text}</span>${done.includes(l.id) ? '<u>splněno</u>' : ''}${i === next ? `<svg class="krouzek" viewBox="0 0 100 100" aria-hidden="true">${path(ring(100, 100, 5), 'psano')}</svg>` : ''}`); b.onclick = () => { app.sound.play('papir'); app.lesson(i); }; a.append(b); return b; });
    let gift = trained() && !part('kolo') && !t.flat && t.things.kolo ? el('button', 'vzit', '<span class="skryt">Vzít kolo od dveří</span>') : null; const cam = () => t.facing(t.face.vycvik, { fh: 0.9, fw: 0.95, sy: t.plan.N ? -0.03 : 0 }), R = rot(0.4, 0, 1, 0); a.classList.toggle('skolem', !!gift);
    if (gift) gift.onclick = async () => { const w = t.things.kolo; gift.disabled = true; setPart('kolo', 1); app.sound.play('jistic'); app.say('Máte kolo od dveří.'); t.things.cedulka.hide = true; await t.carry('kolo', t.hold(cam(), t.w / 2, t.h * 0.5, Math.min(t.w, t.h) * 0.6, 2.6, R), 650, 0.4); await t.carry('kolo', t.hold(cam(), t.w * 0.6, t.h * 1.5, t.h * 0.6, 2.6, R), 420); gift?.remove(); gift = null; setWheel(app); a.classList.remove('skolem'); if (a.isConnected && t.things.listkyInk) t.things.listkyInk.hide = true; app.pin(); };
    return {
      els: gift ? [a, gift] : [a], focus: gift || L[Math.max(0, next)], cam,
      pins() { const N = !!t.plan.N, B = BOARD(N), k = N ? 104 : 126; a.classList.toggle('uzky', N); notes(N).forEach((n, i) => { if (L[i]) L[i].style.cssText = `left:${(B.w / 2 + n.x - n.w / 2) * k}px;top:${(B.h / 2 - n.y - n.h / 2) * k}px;width:${n.w * k}px;height:${n.h * k}px;--n:${-n.r}rad`; }); return [{ el: a, at: () => t.face.vycvik.T, w: B.w, h: B.h, W: B.w * k, H: B.h * k }, ...(gift ? [{ el: gift, at: () => mul(t.face.vycvik.T, trans(0, -0.3, 0.5)), w: 3.2, h: 3.8, W: 320, H: 380 }] : [])]; },
      near(v) { if (t.things.listkyInk) t.things.listkyInk.hide = v && !gift; },
    };
  },

  archiv: cabinet,

  // ---------- štola za odsunutou skříní: dál se zatím nedá ----------
  stola(app) {
    const t = app.table, a = el('div', 'priste', '<p><span>Pokračování</span> <span>příště</span></p>'), F = t.face.stola; app.say('Pokračování příště');
    return { els: [a], cam: () => ({ expo: 1.25, ...t.facing(F, t.plan.N ? { fh: 0.8, fw: 0.86 } : { fh: 0.8, fw: 0.86, fov: 1.05, turn: 0.1 }) }), pins: () => [{ el: a, at: () => F.T, w: F.w, h: F.h, W: F.w * 100, H: F.h * 100 }] };
  },

  // ---------- jističe: svislá páčka je zapnuto, šikmá vypnuto; dvířka se zavřou, jakmile hráč odejde ----------
  jistice(app) {
    const t = app.table, a = el('div', 'jistice', '<h2 class="skryt">Jističe</h2>'), K = 150, S = app.sound, LIST = [
      ['Zvuky', S.on, (v) => S.set(v)], ['Hudba', S.music, (v) => S.setMusic(v)], ['Vzduch', S.air, (v) => S.setAir(v)],
      ['Odhady', store.get('stab', false), (v) => store.set('stab', v)], ['Lustr', lit('lustr'), (v) => { store.set('lustr', v); app.lights(260); }, 'lustr'], ['Zářivky', lit('zarivky'), (v) => { store.set('zarivky', v); app.lights(500); }, 'zarivky']];
    const flick = (i, on, ms) => { const f = t.things['jistic' + i], l = t.things['kontrolka' + i]; if (!f) return; const a0 = f.off ?? (on ? 1 : 0), b0 = on ? 0 : 1; f.off = b0; t.tween(ms || 1, (q) => { f.move = rot(-1.15 * (a0 + (b0 - a0) * q), 0, 0, 1); }).then(() => { l.hide = !!f.off; t.need(); }); };
    const door = (open, ms) => { const d = t.things.dvirka; if (!d) return; const a0 = d.k || 0; d.k = open; t.tween(ms || 1, (q) => { d.move = rot(-2.05 * (a0 + (open - a0) * q), 0, 1, 0); }, undefined, open ? ms * 0.35 : 0); };
    const lying = (i) => mul(t.plan.fuse, chain(trans(BREAKERS.at[i][0] - 0.1, -1.83, 0.02), rot(i === 4 ? 1.35 : 1.8, 0, 0, 1), rot(-0.25, 1, 0, 0)));
    const make = ([n, on, set, key], i, old) => { const [x, y] = BREAKERS.at[i], b = el('button', 'jistic', `<span>${n}</span>`), st = key ? part(key) : 2, f = t.things['jistic' + i]; b.style.cssText = `left:${(BREAKERS.w / 2 + x - 0.45) * K}px;top:${(BREAKERS.h / 2 - y - 0.66) * K}px;width:${0.9 * K}px;height:${2.44 * K}px`;
      if (st < 2) { b.classList.add('prazdny'); b.setAttribute('aria-label', st ? `Vrátit jistič: ${n}` : `${n}: jistič chybí`); if (f && st) { f.hide = false; f.W = lying(i); } b.onclick = async () => { if (!st) { S.play('klik'); return; } b.disabled = true; setPart(key, 2); store.set(key, true); if (f) { f.off = 0; f.move = null; await t.carry('jistic' + i, null, 520, 0.7); } S.play('jistic'); const q = make([n, true, set, key], i); b.replaceWith(q); if (a.isConnected) q.focus({ preventScroll: true }); }; return b; } // prázdná objímka čeká na svůj jistič
      b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.onclick = () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); S.play('jistic'); flick(i, v, 130); set(v); }; return b; };
    LIST.forEach((q, i) => a.append(make(q, i)));
    return { els: [a], focus: a.querySelector('button'), cam: () => ({ expo: 1.35, ...t.facing(t.face.jistice, { fh: 0.62, fw: t.plan.N ? 0.9 : 0.66, turn: 0.06 }) }), pins: () => [{ el: a, at: () => t.face.jistice.T, w: BREAKERS.w, h: BREAKERS.h, W: BREAKERS.w * K, H: BREAKERS.h * K }],
      layout(ms, first) { if (t.flat) return; if (first) S.play('dvirka', ms / 2600); door(1, first ? ms * 0.75 : 0); }, leave(ms) { if (t.flat) return; S.play('dvirka', 0.05); door(0, ms * 0.6); setTimeout(() => { if (app.place !== 'jistice') setBreakers(app); }, ms); } };
  },
  // ---------- hodiny: ručičkami se dá točit, malá jde s velkou jako u opravdových ----------
  hodiny(app) {
    const t = app.table, [cx, cy, k] = t.plan.clock, a = el('div', 'cifernik', '<h2 class="skryt">Hodiny</h2>'), W = 5.5 * k, PI = Math.PI, near = (d) => ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; let grab = null, last = 0; a.tabIndex = 0; a.setAttribute('role', 'slider'); a.setAttribute('aria-label', 'Ručičky hodin');
    const spot = (e) => { const c = t.screen(0, 0, [cx, cy, -16.5]), r = document.querySelector('#stul').getBoundingClientRect(), q = t.screen(0, 0, [cx, cy + W / 2, -16.5]), x = c.x - (e.clientX - r.left), y = c.y - (e.clientY - r.top); return { p: Math.atan2(x, y), r: Math.hypot(x, y) / Math.abs(c.y - q.y) }; };
    const set = (v) => { const old = t.minutes; v = ((v % 720) + 720) % 720; t.minutes = v; t.need(); clockSet(app, v); const now = performance.now(); if (Math.round(old) !== Math.round(v) && now - last > 45) { last = now; app.sound.play('tik', 0, 0.5); } const m = Math.round((720 - v) % 720); a.setAttribute('aria-valuenow', m); a.setAttribute('aria-valuetext', `${(m / 60 | 0) || 12} hodin ${m % 60} minut`); if (Math.abs(old - v) > 360 || (old > 0.5) !== (v > 0.5) && Math.min(old, v) <= 0.5) app.blink?.(); }; // o půlnoci lustr zabliká
    a.onpointerdown = (e) => { const s = spot(e); a.setPointerCapture(e.pointerId); grab = { p: s.p, k: s.r > 0.62 || Math.abs(near(s.p - t.minutes / 30 * PI)) <= Math.abs(near(s.p - t.minutes / 360 * PI)) ? 30 : 360 }; a.classList.add('drzi'); };
    a.onpointermove = (e) => { if (!grab) return; const s = spot(e), d = near(s.p - grab.p); grab.p = s.p; set(t.minutes + d / PI * grab.k); }; a.onpointerup = a.onpointercancel = () => { if (!grab) return; grab = null; a.classList.remove('drzi'); set(Math.round(t.minutes)); store.set('cas', t.minutes); };
    a.onkeydown = (e) => { const d = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1, PageUp: -60, PageDown: 60 }[e.key]; if (d) { e.preventDefault(); set(Math.round(t.minutes) + d); store.set('cas', t.minutes); } };
    return { els: [a], focus: a, cam: () => ({ expo: 1.1, ...t.facing(t.face.hodiny, { fh: 0.84, fw: 0.92 }) }), pins: () => [{ el: a, at: () => t.face.hodiny.T, w: W, h: W, W: 600, H: 600 }] };
  },
};
const trained = () => { const d = learned(); return LESSONS.every((l) => d.includes(l.id)); };
export function setWheel(app) { // kolo od dveří: ztracené, po splnění výcviku visí na nástěnce, pak ho má hráč u sebe, nakonec je na dveřích
  const t = app.table, w = t.things.kolo, c = t.things.cedulka; if (!w) return; const p = part('kolo'), up = !p && trained(); w.hide = p < 2 && !up; w.W = up ? chain(t.face.vycvik.T, trans(0, 0.25, 0.42), scale(1.12)) : null; w.move = null; w.group = up ? 'vycvik' : 'vychod'; c.hide = !up; t.need();
}
export function setBreakers(app) { setWheel(app); const t = app.table, S = app.sound; [S.on, S.music, S.air, store.get('stab', false), lit('lustr'), lit('zarivky')].forEach((on, i) => { const f = t.things['jistic' + i], l = t.things['kontrolka' + i]; if (!f) return; f.off = on ? 0 : 1; l.hide = !on; f.W = null; f.hide = i > 3 && part(i > 4 ? 'zarivky' : 'lustr') < 2; f.move = on ? null : rot(-1.15, 0, 0, 1); }); }
