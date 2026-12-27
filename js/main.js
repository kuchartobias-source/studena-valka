// Vchod do krytu: jedna místnost, kamera létá k věcem, papíry a přístroje se kreslí před ni.
import { Table } from './table.js?v=1';
import { FONTS } from './signs.js?v=1';
import * as store from './store.js?v=1';
import { Sound } from './sound.js?v=1';
import { Match } from './play.js?v=1';
import { places } from './places.js?v=1';
import { Replay } from './replay.js?v=1';
import { Lesson } from './lessons.js?v=1';

export const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const app = { table: null, match: null, sound: new Sound(), reduced, place: 'kryt', go, home, say: (t) => { $('#hlasatel').textContent = t; } };
window.__sv = app;

// Pohledy kamery: pro úzké obrazovky se ustoupí dál
const VIEWS = {
  kryt: { eye: [0, 7.4, 20.5], at: [0, 1.6, -6], fov: 0.86 },
  hrat: { eye: [-7.2, 7.6, 11.2], at: [1.9, 0.2, 0], fov: 0.72 },
  spojeni: { eye: [-6.4, 4.6, 3.4], at: [-15.2, -0.4, -3.2], fov: 0.72, sx: 0.42 },
  vycvik: { eye: [-3.2, 4.2, 0.5], at: [-3.2, 3.6, -17], fov: 0.72 },
  predpisy: { eye: [4.4, 3.6, -5.5], at: [5.6, 2.2, -17], fov: 0.72 },
  archiv: { eye: [-10.4, 3.4, -3.6], at: [-13.2, 0.2, -16], fov: 0.8, sx: -0.36 },
  vzduch: { eye: [5.8, 4.4, 4.2], at: [15.4, 0.2, -4.4], fov: 0.72, sx: 0.4 },
};
const cam = (n) => { const v = VIEWS[n], t = app.table, A = t.w / t.h; if (A >= 1.25) return v; const k = Math.min(1.9, 1.25 / A * (n === 'kryt' ? 0.92 : 0.72)); return { ...v, fov: Math.min(1.5, v.fov * k), sx: 0, sy: n === 'kryt' ? 0.16 : 0.42 }; };
app.cam = cam;

// Cedule v krytu: kde visí (bod v místnosti), co říkají a kam vedou
const SIGNS = [
  { to: 'hrat', at: [0, -0.62, 5.1], main: true, name: 'Hrát', text: 'proti počítači i ve dvou u stolu', leg: 0 },
  { to: 'spojeni', group: 'spojeni', name: 'Na dálku', text: 's přítelem nebo s kýmkoli', color: '#c8321f' },
  { to: 'vycvik', at: [-6.3, 2.55, -16.8], group: 'vycvik', name: 'Výcvik', text: 'šest krátkých lekcí', color: '#d49a17' },
  { to: 'predpisy', at: [5.9, 7.3, -16.9], group: 'predpisy', name: 'Předpisy', text: 'úplná pravidla', color: '#2b5f8f' },
  { to: 'archiv', at: [-13.3, 6, -16.9], group: 'archiv', name: 'Archiv', text: 'odtajněné partie', color: '#6d7872' },
  { to: 'vzduch', group: 'vzduch', name: 'Větrání', text: 'zvuk a světlo', color: '#2f5d50' },
];
const spots = () => { // střed věcí patřících k ceduli
  const T = app.table.things; for (const s of SIGNS) { if (s.at) continue; const p = Object.values(T).filter((i) => i.group === s.to || i.group === s.group).map((i) => [i.T[12], i.T[13], i.T[14]]); if (p.length) s.at = [0, 1, 2].map((k) => p.reduce((a, q) => a + q[k], 0) / p.length); }
};
const OFFSET = { spojeni: [-1.4, 5.4, 0], vzduch: [0.6, 6.2, 0] };
function signs() {
  const nav = $('#cedule'); nav.replaceChildren();
  for (const s of SIGNS) {
    const b = document.createElement('button'); b.className = 'cedule' + (s.main ? ' hlavni' : ''); b.innerHTML = `<b>${s.name}</b><span>${s.text}</span>`; if (s.color) b.style.setProperty('--barva', s.color);
    b.onclick = () => { app.sound.play('klik'); go(s.to); };
    const glow = (v) => { for (const i of Object.values(app.table.things)) if (i.group === s.to) i.glow = v; app.table.need(); };
    b.onpointerenter = b.onfocus = () => glow(0.35); b.onpointerleave = b.onblur = () => glow(0);
    nav.append(b); s.el = b;
  }
}
function layoutSigns() {
  if (app.place !== 'kryt' || !app.table) return; const t = app.table, W = innerWidth, H = innerHeight, small = W < 760 || document.body.classList.contains('plocho'); $('#cedule').classList.toggle('plan', small);
  for (const s of SIGNS) {
    if (small) { s.el.style.transform = ''; continue; } if (!s.at) continue;
    const o = OFFSET[s.to] || [0, 0, 0], p = t.screen(0, 0, s.at.map((v, i) => v + o[i])), w = s.el.offsetWidth, h = s.el.offsetHeight;
    s.el.style.transform = `translate(${Math.round(Math.min(W - w - 14, Math.max(14, p.x - w / 2)))}px, ${Math.round(Math.min(H - h - 14, Math.max(14, p.y - h / 2)))}px)`;
  }
}

function resume() { // visačka s rozehranou partií
  const b = $('#pokracovat'), g = store.get('partie'); b.hidden = !g; if (g) b.innerHTML = `Pokračovat v partii<small>${g.title || ''}</small>`;
}
async function home(fast) { return go('kryt', fast); }
let flight = 0;
async function go(place, fast = false) {
  const t = app.table, my = ++flight, prev = app.place; app.place = place;
  $('#kryt').hidden = true; const M = $('#misto'); M.hidden = true; if (place !== 'hra') { M.stop?.(); M.stop = null; } M.replaceChildren(); $('#hra').hidden = place !== 'hra'; $('#deska').hidden = place !== 'hra'; document.body.dataset.place = place;
  if (prev === 'hra' && place !== 'hra' && app.match) { app.match.leave(); app.match = null; }
  const m = app.match, want = '#/' + (place === 'kryt' ? '' : place !== 'hra' ? place : m.link ? 'x/' + m.link.s.room : m.mode === 'lekce' ? 'vycvik' : m.mode === 'replay' ? 'archiv' : 'hra'); if (location.hash !== want) history.pushState(null, '', want); // obnovená stránka se vrátí rovnou do rozehrané partie
  if (place === 'hra') return;
  if (place === 'kryt') { t.setInset({ l: 0, r: 0, t: 0, b: 0 }); idle(); }
  app.sound.play('krok'); await t.fly(cam(place), fast || prev === null ? 0 : 760); if (my !== flight) return;
  if (place === 'kryt') { resume(); $('#kryt').hidden = false; layoutSigns(); return; }
  const box = $('#misto'); box.stop?.(); const back = document.createElement('button'); back.className = 'zpet'; back.innerHTML = 'Zpět<span> do krytu</span>'; back.setAttribute('aria-label', 'Zpět do krytu'); back.onclick = () => { app.sound.play('klik'); home(); };
  const el = places[place](app); box.stop = el.stop; box.append(back, ...[el].flat()); box.hidden = false; $('h2', box)?.setAttribute('tabindex', '-1'); $('h2', box)?.focus({ preventScroll: true });
}
// V klidu stojí na stole rozestavená partie
function idle() {
  const t = app.table, back = 'RNBQKBNR', E = [0, 1, 2, 3, 4, 5], S = [0, 1, 3, 2, 5, 4]; t.clear(); t.marks([]);
  for (let f = 0; f < 8; f++) { t.put({ id: 'w' + f, type: back[f], side: 'w', sq: f }); t.put({ id: 'p' + f, type: 'P', side: 'w', sq: 8 + f, ori: E }); t.put({ id: 'b' + f, type: back[f], side: 'b', sq: 56 + f }); t.put({ id: 'q' + f, type: 'P', side: 'b', sq: 48 + f, ori: S }); }
}
// Spustí partii: opts viz Match
app.play = async (opts) => { if (app.match) app.match.leave(); app.match = new Match(app, opts); await go('hra'); return app.match.start(); };
const run = async (m) => { if (app.match) app.match.leave(); app.match = m; await go('hra'); return m.start(); };
app.replay = (g) => run(new Replay(app, g)); app.lesson = (i) => run(new Lesson(app, i));
app.resume = () => { const g = store.get('partie'); if (g) return app.play({ ...g, saved: true }); };

const route = () => { const h = location.hash.replace(/^#\/?/, ''), room = h.match(/^x\/([a-z0-9]{12})$/); if (room) { app.room = room[1]; go('spojeni'); return; } if (h === 'hra') { if (!app.match) (store.get('partie') ? app.resume() : go('kryt', true)); return; } go(places[h] ? h : 'kryt'); };

async function boot() {
  await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f, 'Aěščř'))), new Promise((r) => setTimeout(r, 1800))]).catch(() => {});
  const cv = $('#stul');
  try { if (/[?&]plocho/.test(location.search)) throw new Error('vyžádáno'); app.table = new Table(cv, { reduced }); app.table.furnish(); } catch (e) { console.warn('Bez 3D:', e.message); const c = cv.cloneNode(); cv.replaceWith(c); // plátno, které už jednou dostalo WebGL, obyčejné kreslení odmítne
    const { Flat } = await import('./flat.js?v=1'); app.table = new Flat(c, { reduced }); document.body.classList.add('plocho'); }
  signs(); idle(); spots(); app.place = null;
  let r = 0; addEventListener('resize', () => { cancelAnimationFrame(r); r = requestAnimationFrame(() => { app.table.resize(); if (app.place === 'hra') app.match?.layout(); else app.table.fly(cam(app.place), 0); layoutSigns(); }); });
  $('#pokracovat').onclick = () => app.resume();
  addEventListener('popstate', route); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#misto').hidden && $('#okno').hidden) home(); });
  route(); requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('nacitam')));
}
boot();
