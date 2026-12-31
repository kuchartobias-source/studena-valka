// Desky na šachovnici: rozkaz k partii. Velitel se zakroužkuje, čtverečky se zaškrtnou a podpis partii spustí.
import { PEOPLE } from './people.js?v=15';
import { SHEET } from './room.js?v=15';
import { ring, tick, square, line, signature, path, write, wipe } from './ink.js?v=15';
import * as store from './store.js?v=15';
import { beaten } from './tajemstvi.js?v=15';
import { cross } from './kartoteka.js?v=15';

export const LEVELS = ['Lehká', 'Střední', 'Těžká', 'Nejtěžší'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FOE = Object.entries(PEOPLE).filter(([, p]) => !p.retired);
const stamp = `<svg class="razitko" viewBox="0 0 250 120" aria-hidden="true"><defs><filter id="ztrata" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.9"/><feComposite in="SourceGraphic" operator="in"/></filter></defs><g filter="url(#ztrata)" fill="none" stroke="#a82a19"><rect x="6" y="8" width="238" height="104" rx="8" stroke-width="6"/><rect x="15" y="17" width="220" height="86" rx="4" stroke-width="2"/><g fill="#a82a19" stroke="none" text-anchor="middle"><text x="125" y="68" class="ra">SCHVÁLENO</text><text x="125" y="91" class="rb">velitelství krytu</text></g></g></svg>`;

export function desk(app) {
  const t = app.table, s = { style: 'vyvazeny', level: 1, side: 0, hot: false, mod: 0, serie: 0, ...store.get('hra', {}) }, el = document.createElement('div'), $ = (q) => el.querySelector(q); if (!FOE.some(([k]) => k === s.style)) s.style = 'vyvazeny'; el.className = 'rozkaz papir'; let done = false;
  const box = (g, v, name, i) => `<button type="button" role="radio" class="ctverec" data-g="${g}" data-v="${v}" aria-checked="false"><svg viewBox="-6 -12 54 50" aria-hidden="true">${path(square(30, i + 3), 'psano tenky')}${path(tick(i + 1), 'fajfka')}</svg><span>${name}</span></button>`;
  el.innerHTML = `<h2>Rozkaz k partii</h2><div class="fotky" role="radiogroup" aria-label="Soupeř">${[...FOE.map(([k, p]) => [k, p.name, p.art]), ['hot', 've dvou u stolu', '']].map(([k, name, art], i) => `<button type="button" role="radio" class="foto${art ? '' : ' prazdna'}" data-g="kdo" data-v="${k}" aria-checked="false" style="--n:${[-1.6, 1.1, -0.7, 1.4, -1.2, 0.6][i]}deg"><span class="snimek">${art && beaten(k, 3) ? cross : ''}${art || '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M3 14V3H14M46 3H57V14M57 46V57H46M14 57H3V46" /></svg>'}</span>${art ? '<i class="paska"></i>' : ''}<b>${name}</b><svg class="krouzek" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${path(ring(100, 100, i + 2))}</svg></button>`).join('')}</div>
    <div class="skrtky"><div class="jen-ai" role="radiogroup" aria-label="Obtížnost"><h3>Obtížnost</h3>${LEVELS.map((n, i) => box('level', i, n, i)).join('')}</div><div class="jen-ai" role="radiogroup" aria-label="Vaše strana"><h3>Vaše strana</h3>${[[0, 'Západ'], [1, 'Východ'], ['los', 'Losem']].map(([v, n], i) => box('side', v, n, i + 5)).join('')}</div><div class="mod"><div class="druh" role="radiogroup" aria-label="Mód"><h3>Mód</h3>${[[0, 'Strategický'], [1, 'Náhodný']].map(([v, n], i) => box('mod', v, n, i + 8)).join('')}</div><div class="kolik" role="radiogroup" aria-label="Kolik partií"><h3>Partií</h3>${[[0, '1'], [4, '4'], [6, '6']].map(([v, n], i) => box('serie', v, n, i + 10)).join('')}</div></div></div>
    <button type="button" class="podpis" aria-label="Podepsat rozkaz a začít partii"><svg viewBox="0 0 300 108" class="rukou" aria-hidden="true"></svg><svg viewBox="0 0 300 8" class="linka-p" aria-hidden="true">${path(line(300, 4), 'psano tenky')}</svg><span>Podpis</span>${stamp}</button>`;
  const now = (g) => String(g === 'kdo' ? (s.hot ? 'hot' : s.style) : s[g]);
  const paint = (first) => { for (const b of el.querySelectorAll('[data-g]')) { const on = b.dataset.v === now(b.dataset.g), was = b.getAttribute('aria-checked') === 'true', p = b.querySelector('.krouzek .tah, .fajfka'); b.tabIndex = on ? 0 : -1; if (on === was) continue; b.setAttribute('aria-checked', on); if (!on) wipe(p); else if (first) p.classList.add('psano'); else { app.sound.play('pero'); write(p, b.dataset.g === 'kdo' ? 900 : 320, 90); } } for (const x of el.querySelectorAll('.jen-ai')) x.classList.toggle('netreba', s.hot); };
  const choose = (b) => { if (done) return; const { g, v } = b.dataset; if (g === 'kdo') { s.hot = v === 'hot'; if (!s.hot) s.style = v; } else s[g] = v === 'los' ? v : +v; store.set('hra', s); paint(); };
  const sign = async () => {
    if (done) return; done = true; const side = s.hot ? 0 : s.side === 'los' ? (Math.random() < 0.5 ? 0 : 1) : s.side, svg = $('.rukou'); if (!s.hot && s.side === 'los') { const b = el.querySelector(`[data-g="side"][data-v="${side}"]`); b.insertAdjacentHTML('beforeend', `<svg class="podtrh" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">${path(line(100, 9))}</svg>`); app.sound.play('pero'); await write(b.querySelector('.podtrh path'), 260); app.say(`Los určil: ${side ? 'Východ' : 'Západ'}.`); }
    for (const v of s.hot ? [0, 1] : [side]) { svg.insertAdjacentHTML('beforeend', `<g transform="${s.hot ? `translate(${v * 150} 26) scale(.5 .72)` : ''}">${signature(v).map((d) => path(d, 'podpisovy')).join('')}</g>`); app.sound.play('pero', 0, 1); const L = [...svg.lastElementChild.children]; L[0].getBoundingClientRect(); for (const [i, p] of L.entries()) await write(p, [820, L.length > 2 ? 900 : 420, 240][i] * (s.hot ? 0.6 : 1), i ? 60 : 0); }
    await wait(140); if (!el.isConnected) return; el.classList.add('orazitkovano'); app.sound.play('razitko'); await wait(app.reduced ? 250 : 620); if (!el.isConnected) return;
    app.play(s.hot ? { mode: 'hot', side: 0, nahoda: !!s.mod, serie: s.serie } : { mode: 'ai', style: s.style, level: s.level, side, nahoda: !!s.mod, serie: s.serie });
  };
  el.onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) choose(b); else if (e.target.closest('.podpis')) sign(); };
  el.onkeydown = (e) => { const b = e.target.closest?.('[data-g]'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!b || !d) return; e.preventDefault(); const L = [...b.parentNode.querySelectorAll('[data-g]')], n = L[(L.indexOf(b) + d + L.length) % L.length]; choose(n); n.focus(); };
  let pan = 0, reach = 0, put = () => {}, y0 = null, moved = 0; const slide = (d) => { if (!reach) return; pan = Math.max(-reach, Math.min(reach, pan + d)); put(0); };
  el.onwheel = (e) => slide(-e.deltaY); el.onpointerdown = (e) => { y0 = e.clientY; moved = 0; }; el.onpointermove = (e) => { if (y0 === null || !reach || !e.buttons) return; moved += Math.abs(e.clientY - y0); slide(e.clientY - y0); y0 = e.clientY; }; el.onpointerup = el.onpointercancel = () => { y0 = null; }; el.addEventListener('click', (e) => { if (moved > 12) { e.stopPropagation(); moved = 0; } }, true);
  el.addEventListener('focusin', (e) => { if (!reach || y0 !== null || e.target === el) return; const r = e.target.getBoundingClientRect(); if (r.bottom > t.h) slide(t.h - r.bottom - 12); else if (r.top < 0) slide(12 - r.top); });
  paint(true);
  const cam = () => ({ eye: [0, 10.4, 13.4], at: [0, 0.2, -0.8], fov: t.plan.N ? 0.95 : 0.66, expo: 1.12 });
  return {
    els: [el], focus: el, cam,
    pins: () => { const p = SHEET(t.plan.N), k = t.plan.N ? 188 : 216; el.classList.toggle('uzky', !!t.plan.N); return [{ el, at: () => t.where('desky'), w: p.w, h: p.h, W: p.w * k, H: p.h * k }]; },
    layout(dur, first) { // na nízkém displeji (telefon naležato) jsou desky větší než okno a papírem se posouvá
      const p = SHEET(t.plan.N), top = t.plan.N ? 66 : 0, low = t.h < 520 && !t.plan.N, u = Math.min((Math.max(t.h, low ? 640 : 0) * 0.97 - top) / (p.h + 0.78), t.w * 0.98 / (p.w + 0.36)); reach = low ? Math.max(0, (u * (p.h + 0.78) + 16 - t.h) / 2) : 0; pan = first ? reach : Math.max(-reach, Math.min(reach, pan));
      put = (d) => t.carry('desky', t.hold(cam(), t.w / 2, (t.h + top) / 2 + 0.16 * u + pan, u, 1), d, d ? 1.2 : 0); put(dur); },
    near(v) { if (t.things.deskyInk) t.things.deskyInk.hide = v; },
    leave(dur, to) { if (to !== 'hra') { t.carry('desky', null, dur, 0.6); return; } const i = t.things.desky; if (!i) return; t.carry('desky', t.hold(cam(), t.w / 2, t.h * 2.1, t.h * 0.2, 1), dur * 0.7).then(() => { if (app.place === 'hra') { i.hide = true; i.W = null; } }); },
  };
}
