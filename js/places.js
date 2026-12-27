// Místa v krytu. Každé vrátí, co se má promítnout na věci ve scéně, kam poletí kamera a co se s věcmi stane:
// { els, pins(), cam(), layout(ms), near(zblízka?), leave(ms, kam), stop(), focus }
import { TITLE, plain, rounds } from './play.js?v=4';
import { LESSONS } from './lessons.js?v=4';
import { SIDE } from './hud.js?v=4';
import { BOARD, BREAKERS, notes } from './room.js?v=4';
import { trans, rot, mul, chain } from './mat.js?v=4';
import { ring, path } from './ink.js?v=4';
import { desk } from './desky.js?v=4';
import { phone } from './radio.js?v=4';
import { rulebook } from './kniha.js?v=4';
import * as store from './store.js?v=4';

const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const learned = () => { const old = store.get('vycvik', null); if (old) { const id = ['kostka', 'hlavice', 'uder', 'dama', 'silo', 'pulnoc']; store.set('lekce', [...new Set([...store.get('lekce', []), ...old.map((i) => id[i]).filter(Boolean)])]); store.del('vycvik'); } return store.get('lekce', []); }; // dřív se pamatovala pořadí, teď jména lekcí

export const places = {
  hrat: desk, spojeni: phone, predpisy: rulebook,

  // ---------- nástěnka: lekce jsou přišpendlené lístky ----------
  vycvik(app) {
    const t = app.table, done = learned(), a = el('div', 'nastenka', '<h2 class="skryt">Výcvik</h2>'), next = LESSONS.findIndex((l) => !done.includes(l.id));
    const L = LESSONS.map((l, i) => { const b = el('button', 'listek' + (done.includes(l.id) ? ' splneno' : '') + (i === next ? ' dalsi' : ''), `<i>${i + 1}</i><b>${l.name}</b><span>${l.text}</span>${done.includes(l.id) ? '<u>splněno</u>' : ''}${i === next ? `<svg class="krouzek" viewBox="0 0 100 100" aria-hidden="true">${path(ring(100, 100, 5), 'psano')}</svg>` : ''}`); b.onclick = () => { app.sound.play('papir'); app.lesson(i); }; a.append(b); return b; });
    return {
      els: [a], focus: L[Math.max(0, next)], cam: () => t.facing(t.face.vycvik, { fh: 0.9, fw: 0.95, sy: t.plan.N ? -0.03 : 0 }),
      pins() { const N = !!t.plan.N, B = BOARD(N), k = N ? 104 : 126; a.classList.toggle('uzky', N); notes(N).forEach((n, i) => { if (L[i]) L[i].style.cssText = `left:${(B.w / 2 + n.x - n.w / 2) * k}px;top:${(B.h / 2 - n.y - n.h / 2) * k}px;width:${n.w * k}px;height:${n.h * k}px;--n:${-n.r}rad`; }); return [{ el: a, at: () => t.face.vycvik.T, w: B.w, h: B.h, W: B.w * k, H: B.h * k }]; },
      near(v) { if (t.things.listkyInk) t.things.listkyInk.hide = v; },
    };
  },

  // ---------- kartotéka: vysune se zásuvka a v ní je tolik spisů, kolik je dohraných partií ----------
  archiv(app) {
    const t = app.table, wrap = el('div', 'suplik', '<h2 class="skryt">Archiv</h2><p class="skryt" role="status"></p>'), FULL = 10; let page = 0, cards = [], pulled = null;
    const all = () => store.archive.list(), order = () => { const n = t.plan.cab.length * 4, o = t.plan.open; return (i) => 'zasuvka' + ((o + i) % n); }, name = (i) => order()(i), date = (g) => new Date(g.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
    const result = (g) => { const s = g.over.score, w = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1; return TITLE[g.over.kind] || `${SIDE[w]} vyhrál`; };
    const short = (g) => { const [a, b] = g.over.score; if (a === b) return a ? (a > 1 ? 'mír' : 'remíza') : 'zkáza'; const w = a > b ? 0 : 1; return g.mode === 'hot' ? SIDE[w] : w === g.side ? 'výhra' : 'prohra'; };
    const slide = (k, out, ms) => { const i = t.things[k]; if (!i) return Promise.resolve(); const a = i.out || 0, b = out ? 2.72 : 0; i.out = b; return t.tween(ms || 1, (q) => { i.move = trans(0, 0, a + (b - a) * q); }); };
    const clear = () => { for (const c of cards) delete t.things[c.key]; for (const c of [...wrap.querySelectorAll('.spis, .karta')]) c.remove(); cards = []; pulled = null; wrap.classList.remove('cte'); };
    const spot = (i) => { const N = t.plan.N, col = N ? [-0.62, 0.62][i % 2] : [-0.82, 0, 0.82][i % 3]; return { mesh: 'slozka' + i % (N ? 2 : 3), local: chain(trans(0, -0.33, -0.52 - i * 0.178), rot(-0.3, 1, 0, 0)), tab: trans(col, 0.86, 0.022), w: N ? 1.12 : 0.76, k: N ? 150 : 230 }; };
    const fill = () => { // spisy vybrané zásuvky; poslední ouško vede k dalším
      clear(); wrap.classList.toggle('uzky', !!t.plan.N); const G = all(), from = page * FULL, L = G.slice(from, from + FULL).map((g) => ({ g })); if (from + FULL < G.length) L.push({ go: 1 }); if (page) L.push({ go: -1 }); wrap.querySelector('p').textContent = G.length ? `Počet spisů v zásuvce: ${L.filter((x) => x.g).length}.` : 'Zásuvka je prázdná. První spis přibude, až dohrajete partii.';
      L.forEach((x, i) => { const s = spot(i), key = 'spis' + i, b = el('button', 'spis' + (x.g ? '' : ' dalsi'), x.g ? `<b>${esc(x.g.title)}</b><span>${date(x.g)} ${short(x.g)}</span>` : `<b>${x.go > 0 ? 'starší partie' : 'novější partie'}</b>`); b.onclick = () => (x.g ? pull(i) : turn(x.go)); wrap.append(b); if (!t.flat) t.things[key] = { mesh: s.mesh, T: s.local, local: s.local, rider: name(page), glow: 0 }; cards.push({ ...x, ...s, key, b }); });
    };
    const turn = async (d) => { app.sound.play('suplik'); const old = name(page); page += d; clear(); app.pin(); await slide(old, false, 380); if (!wrap.isConnected) return; fill(); app.pin(); slide(name(page), true, 520); t.fly(cam(), 420); };
    const pull = async (i) => { // vytažený spis: víko s popisem
      if (pulled) { back(); return; } const c = cards[i], g = c.g; pulled = c; app.sound.play('papir'); const k = el('div', 'karta papir', `<h3>${esc(g.title)}</h3><p>${new Date(g.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}, ${rounds(g.ply)}</p><p>${result(g)}. ${g.r === 2 ? plain[g.over.kind]?.[0] || '' : 'Hrálo se podle starých pravidel, přehrát už nejde.'}</p><div><button class="hraj"${g.r === 2 ? '' : ' disabled'}>Přehrát</button><button class="vratit">Zasunout</button><button class="smazat">Skartovat</button></div>`); wrap.append(k); wrap.classList.add('cte'); c.b.classList.add('ven'); c.card = k; k.querySelector('.hraj').onclick = () => app.replay(g); k.querySelector('.vratit').onclick = back;
      k.querySelector('.smazat').onclick = async (e) => { const T = e.currentTarget; if (!T.dataset.jiste) { T.dataset.jiste = 1; T.textContent = 'Opravdu?'; T.setAttribute('aria-label', 'Opravdu skartovat? Partie zmizí natrvalo.'); T.onblur = () => { delete T.dataset.jiste; T.textContent = 'Skartovat'; T.removeAttribute('aria-label'); }; return; } T.onblur = null; app.sound.play('skartace'); store.archive.remove(g.id); k.remove(); if (!t.flat) { const n = t.things[c.key]; n.rider = null; await t.carry(c.key, t.hold(cam(), t.w / 2, t.h * 1.9, 300, 1.6), 420); } if (!wrap.isConnected) return; if (page * FULL >= all().length && page) page--; fill(); app.pin(); };
      app.pin(); if (!t.flat) { const n = t.things[c.key]; n.W = t.where(c.key); n.rider = null; await t.carry(c.key, t.hold(cam(), t.w / 2, t.h * 0.52, Math.min(t.h * 0.6, t.w * 0.55), 1.6), 520, 0.5); } if (k.isConnected) { k.classList.add('citelna'); k.querySelector('button:not(:disabled)').focus({ preventScroll: true }); }
    };
    const back = () => { const c = pulled; if (!c) return; pulled = null; c.card.remove(); wrap.classList.remove('cte'); c.b.classList.remove('ven'); app.sound.play('papir'); if (!t.flat) { const n = t.things[c.key]; t.carry(c.key, mul(t.where(name(page)), c.local), 420, 0.4).then(() => { if (t.things[c.key] === n && !pulled) { n.W = null; n.rider = name(page); } }); } app.pin(); };
    const cam = () => { const i = t.things[name(page)]; if (!i) return null; const T = chain(trans(i.T[12], i.T[13] + 0.3, i.T[14] + 1.28), rot(-Math.PI / 3, 1, 0, 0)); return { expo: 1.75, ...t.facing({ T, w: 3.2, h: 3.5 }, { fov: 0.6, fw: 0.97, fh: t.h < 520 ? 1.4 : 0.94, sy: t.plan.N ? -0.08 : t.h < 520 ? -0.26 : 0 }) }; };
    fill();
    return {
      els: [wrap], cam: () => cam() || {}, miss: () => (pulled ? (back(), true) : false),
      get focus() { return cards[0]?.b; },
      pins: () => cards.flatMap((c) => [{ el: c.b, at: () => mul(t.where(c.key), c.tab), w: c.w, h: 0.36, W: c.w * c.k, H: 0.36 * c.k }, ...(c.card ? [{ el: c.card, at: () => mul(t.where(c.key), trans(0, 0, 0.022)), w: 2.42, h: 1.35, W: t.plan.N ? 430 : 620, H: t.plan.N ? 240 : 346 }] : [])]),
      layout(ms, first) { if (t.flat) return; if (!first) { page = 0; fill(); } app.sound.play('suplik'); slide(name(page), true, ms * 0.8); },
      leave(ms) { if (t.flat) return; const k = name(page), i = t.things[k]; if (!i) return; app.sound.play('suplik'); slide(k, false, ms * 0.7).then(() => { if (!wrap.isConnected && !document.querySelector('.suplik')) clear(); }); },
    };
  },

  // ---------- jističe: svislá páčka je zapnuto, šikmá vypnuto; dvířka se zavřou, jakmile hráč odejde ----------
  jistice(app) {
    const t = app.table, a = el('div', 'jistice', '<h2 class="skryt">Jističe</h2>'), K = 150, S = app.sound, LIST = [
      ['Zvuky', S.on, (v) => S.set(v)], ['Hudba', S.music, (v) => S.setMusic(v)], ['Vzduch', S.air, (v) => S.setAir(v)],
      ['Odhady', store.get('stab', true), (v) => store.set('stab', v)], ['Lustr', store.get('lustr', true), (v) => { store.set('lustr', v); app.glim(160); }], ['Zářivky', store.get('zarivky', true), (v) => { store.set('zarivky', v); app.lights(500); }]];
    const flick = (i, on, ms) => { const f = t.things['jistic' + i], l = t.things['kontrolka' + i]; if (!f) return; const a0 = f.off ?? (on ? 1 : 0), b0 = on ? 0 : 1; f.off = b0; t.tween(ms || 1, (q) => { f.move = rot(-1.15 * (a0 + (b0 - a0) * q), 0, 0, 1); }).then(() => { l.hide = !!f.off; t.need(); }); };
    const door = (open, ms) => { const d = t.things.dvirka; if (!d) return; const a0 = d.k || 0; d.k = open; t.tween(ms || 1, (q) => { d.move = rot(-2.05 * (a0 + (open - a0) * q), 0, 1, 0); }, undefined, open ? ms * 0.35 : 0); };
    LIST.forEach(([n, on, set], i) => { const [x, y] = BREAKERS.at[i], b = el('button', 'jistic', `<span>${n}</span>`); b.style.cssText = `left:${(BREAKERS.w / 2 + x - 0.45) * K}px;top:${(BREAKERS.h / 2 - y - 0.66) * K}px;width:${0.9 * K}px;height:${2.44 * K}px`; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.onclick = () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); S.play('jistic'); flick(i, v, 130); set(v); }; a.append(b); });
    return { els: [a], focus: a.querySelector('button'), cam: () => ({ expo: 1.35, ...t.facing(t.face.jistice, { fh: 0.62, fw: t.plan.N ? 0.9 : 0.66, turn: 0.06 }) }), pins: () => [{ el: a, at: () => t.face.jistice.T, w: BREAKERS.w, h: BREAKERS.h, W: BREAKERS.w * K, H: BREAKERS.h * K }],
      layout(ms, first) { if (t.flat) return; if (first) S.play('dvirka', ms / 2600); door(1, first ? ms * 0.75 : 0); }, leave(ms) { if (t.flat) return; S.play('dvirka', 0.05); door(0, ms * 0.6); } };
  },
  // ---------- hodiny: ručičkami se dá točit, malá jde s velkou jako u opravdových ----------
  hodiny(app) {
    const t = app.table, [cx, cy, k] = t.plan.clock, a = el('div', 'cifernik', '<h2 class="skryt">Hodiny</h2>'), W = 5.5 * k, PI = Math.PI, near = (d) => ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; let grab = null, last = 0; a.tabIndex = 0; a.setAttribute('role', 'slider'); a.setAttribute('aria-label', 'Ručičky hodin');
    const spot = (e) => { const c = t.screen(0, 0, [cx, cy, -16.5]), r = document.querySelector('#stul').getBoundingClientRect(), q = t.screen(0, 0, [cx, cy + W / 2, -16.5]), x = c.x - (e.clientX - r.left), y = c.y - (e.clientY - r.top); return { p: Math.atan2(x, y), r: Math.hypot(x, y) / Math.abs(c.y - q.y) }; };
    const set = (v) => { const old = t.minutes; v = ((v % 720) + 720) % 720; t.minutes = v; t.need(); const now = performance.now(); if (Math.round(old) !== Math.round(v) && now - last > 45) { last = now; app.sound.play('tik', 0, 0.5); } const m = Math.round((720 - v) % 720); a.setAttribute('aria-valuenow', m); a.setAttribute('aria-valuetext', `${(m / 60 | 0) || 12} hodin ${m % 60} minut`); if (Math.abs(old - v) > 360 || (old > 0.5) !== (v > 0.5) && Math.min(old, v) <= 0.5) app.blink?.(); }; // o půlnoci lustr zabliká
    a.onpointerdown = (e) => { const s = spot(e); a.setPointerCapture(e.pointerId); grab = { p: s.p, k: s.r > 0.62 || Math.abs(near(s.p - t.minutes / 30 * PI)) <= Math.abs(near(s.p - t.minutes / 360 * PI)) ? 30 : 360 }; a.classList.add('drzi'); };
    a.onpointermove = (e) => { if (!grab) return; const s = spot(e), d = near(s.p - grab.p); grab.p = s.p; set(t.minutes + d / PI * grab.k); }; a.onpointerup = a.onpointercancel = () => { grab = null; a.classList.remove('drzi'); };
    a.onkeydown = (e) => { const d = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1, PageUp: -60, PageDown: 60 }[e.key]; if (d) { e.preventDefault(); set(t.minutes + d); } };
    return { els: [a], focus: a, cam: () => ({ expo: 1.1, ...t.facing(t.face.hodiny, { fh: 0.84, fw: 0.92 }) }), pins: () => [{ el: a, at: () => t.face.hodiny.T, w: W, h: W, W: 600, H: 600 }] };
  },
};
export function setBreakers(app) { const t = app.table, S = app.sound; [S.on, S.music, S.air, store.get('stab', true), store.get('lustr', true), store.get('zarivky', true)].forEach((on, i) => { const f = t.things['jistic' + i], l = t.things['kontrolka' + i]; if (!f) return; f.off = on ? 0 : 1; l.hide = !on; f.move = on ? null : rot(-1.15, 0, 0, 1); }); }
