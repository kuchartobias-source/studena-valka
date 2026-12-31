// Vchod do krytu: jedna místnost, na věci v ní se kliká. Kamera k nim doletí a stránka na ně promítne to, co se dá psát a mačkat.
import { Table } from './table.js?v=17';
import { FONTS, INFO } from './signs.js?v=17';
import * as store from './store.js?v=17';
import { Sound } from './sound.js?v=17';
import { Match } from './play.js?v=17';
import { places, setBreakers } from './places.js?v=17';
import { Replay } from './replay.js?v=17';
import { Lesson, LESSONS } from './lessons.js?v=17';
import { Pins } from './pins.js?v=17';
import { frames } from './ink.js?v=17';
import { trans, rot } from './mat.js?v=17';
import { lit, part, wheel, mount } from './tajemstvi.js?v=17';
import { listen as word, knock } from './klicnik.js?v=17';
import { Pocket } from './kapsa.js?v=17';
import { warm } from './kniha.js?v=17';

import { smerovka } from './veci.js?v=17';
export const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const app = { table: null, match: null, sound: new Sound(), reduced, place: 'kryt', go, home, say: (t) => { $('#hlasatel').textContent = t; } };
window.__sv = app;
const tall = () => innerWidth / innerHeight < 0.9;

// Kde stojí hráč, když se nikam nedívá: celá místnost od stěny ke stěně
const room = () => { const t = app.table, A = t.w / t.h, N = t.plan?.N; if (N) { const h = Math.atan(Math.max(0.335 / A, 0.5)), p = h * 0.55 + 0.04; return { eye: [0, 9.8, 28.5], at: [0, 9.8 - Math.tan(p) * 20, 8.5], fov: h * 2 }; } return { eye: [0, 9.4, 20.8], at: [0, 1.2, -6], fov: 2 * Math.atan(Math.max(0.4586, 0.86 / A)) }; };

// ---------- věci, na které se dá kliknout ----------
const GO = [['hrat', 'Hrát: desky s rozkazem na šachovnici'], ['spojeni', 'Hrát na dálku: telefon a rádio'], ['vycvik', 'Výcvik: nástěnka s lekcemi'], ['predpisy', 'Předpisy: kniha na poličce'], ['archiv', 'Archiv: kartotéka s dohranými partiemi'], ['jistice', 'Jističe: zvuk, hudba a nastavení'], ['hodiny', 'Hodiny na zdi'], ['vychod', 'Dveře ven'], ['stola', 'Štola za kartotékou']];
const SHORT = { hrat: 'Hrát', spojeni: 'Na dálku', vycvik: 'Výcvik', predpisy: 'Předpisy', archiv: 'Archiv', jistice: 'Jističe', hodiny: 'Hodiny', vychod: 'Dveře', stola: 'Štola' };
function signs() { // tlačítka pro klávesnici a čtečku; ukážou se, jen když na nich stojí kurzor klávesnice (nebo když není 3D)
  const nav = $('#cedule'); nav.replaceChildren(...GO.filter(([to]) => (to !== 'stola' || (app.moved || 0) >= 4) && (!app.table.flat || !['vychod', 'hodiny', 'stola'].includes(to))).map(([to, text]) => { const b = document.createElement('button'); b.className = 'cedule' + (to === 'hrat' ? ' hlavni' : ''); b.dataset.to = to; b.innerHTML = `<b>${SHORT[to]}</b><span class="skryt">${text}</span>`; b.onclick = () => act(to); b.onfocus = () => { if (b.matches(':focus-visible')) app.table.glow(to, 0.3); spotSigns(); }; b.onblur = () => app.table.glow(null, 0); return b; }));
}
function spotSigns() { const t = app.table; if (t.flat) return; for (const b of $('#cedule').children) { const h = t.hits.find((x) => x.to === b.dataset.to); if (!h) continue; const p = t.screen(0, 0, h.lo.map((v, i) => (v + h.hi[i]) / 2)); b.style.transform = `translate(${Math.round(Math.max(8, Math.min(t.w - b.offsetWidth - 8, p.x - b.offsetWidth / 2)))}px, ${Math.round(Math.max(8, Math.min(t.h - 60, p.y - 24)))}px)`; } }
function act(to) { if (to === 'lampa') { app.sound.play('lampa'); app.table.swing((Math.random() < 0.5 ? -1 : 1) * (0.17 + Math.random() * 0.07), (Math.random() - 0.5) * 0.16); return; } if (to === 'vychod') { const p = app.table.flat ? 0 : part('kolo'); if (p === 1) mount(app, room()); else if (p === 2 && app.latch && (app.moved || 0) < 4) wheel(app); else rattle(); return; } if (to === 'zpatky') { app.sound.play('papir'); app.resume(); return; } app.sound.play('klik'); go(to); }
let shaking = false;
async function rattle() { // zevnitř to nejde: dveře drcnou, kolo má jen malou vůli
  const t = app.table, w = t.things.kolo, d = t.things.dvere; if (shaking || !w) return; shaking = true; app.sound.play('dvere'); app.say('Dveře jsou zajištěné zvenku.');
  const K = [[0, 0], [0.16, 0.62], [0.24, 0.55], [0.3, 0.6], [0.42, 0.06], [0.5, 0], [0.62, 0.4], [0.68, 0.34], [0.8, 0], [0.88, -0.05], [1, 0]], at = (u) => { let i = 1; while (i < K.length - 1 && K[i][0] < u) i++; const [a, b] = K[i - 1], [c, e] = K[i], q = Math.min(1, Math.max(0, (u - a) / (c - a))); return b + (e - b) * q * q * (3 - 2 * q); };
  await t.tween(1250, (q, u) => { const a = at(u), k = (u > 0.15 && u < 0.34) || (u > 0.61 && u < 0.72) ? Math.sin(u * 160) * 0.022 : 0; w.move = part('kolo') === 2 ? rot(-a * 0.14, 0, 0, 1) : null; d.move = trans(0, 0, k); }, (x) => x); w.move = d.move = null; t.need(); shaking = false;
}
function listen(cv) {
  let down = null, want = null, raf = 0; const at = (e) => { const r = cv.getBoundingClientRect(); return app.table.hit(e.clientX - r.left, e.clientY - r.top); }, idleNow = () => app.place !== 'hra' && !app.table.flat;
  cv.addEventListener('pointerdown', (e) => { down = idleNow() && !e.button ? { x: e.clientX, y: e.clientY } : null; });
  cv.addEventListener('pointerup', (e) => { const d = down; down = null; if (!d || !idleNow() || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; const h = at(e); if (app.place === 'kryt') { if (h === 'archiv') { const r = cv.getBoundingClientRect(); app.table.plan.open = app.table.drawer(e.clientX - r.left, e.clientY - r.top); } if (h) act(h); else knock(app); return; } if (stage?.miss?.()) return; if (h === 'archiv' && stage?.tap) { const r = cv.getBoundingClientRect(); stage.tap(app.table.drawer(e.clientX - r.left, e.clientY - r.top)); return; } if (h !== app.place) home(); }); // klepnutí mimo vrátí hráče doprostřed místnosti
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !idleNow() || raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!idleNow()) return; const h = app.place === 'kryt' ? at(e) : null; if (h === want) return; want = h; cv.style.cursor = h ? 'pointer' : ''; app.table.glow(h, 0.22); }); });
  cv.addEventListener('pointerleave', () => { if (want) { want = null; app.table.glow(null, 0); } });
}

// ---------- přecházení po místnosti ----------
let used = false; // na stole zůstala partie nebo lekce, uklidí se, až ji nebude vidět
let flight = 0, stage = null, pins = null; const fly = () => { const S = stage, c = S?.cam(); return c?.eye ? c : room(); };
app.pin = () => { if (stage) pins.set(stage.pins()); };
// Lustr a zářivky; když nesvítí ani jedno, vystoupí na zadní stěně číslo. Při partii svítí lampa nad deskou vždycky.
app.lights = (ms = 0) => {
  const t = app.table; if (t.flat) return; t.numEye = room().eye; const game = app.place === 'hra', lamp = game || lit('lustr'), gas = lit('zarivky'), dark = !lamp && !gas, A = [t.shade, t.gas, t.lampK, t.ambK], B = [gas ? 1 : lamp ? 0.3 : 0.014, gas ? 1 : 0, lamp ? 1 : 0, game || gas ? 1 : lamp ? 0.6 : 0.03], my = app.light_ = (app.light_ || 0) + 1, set = (L) => { [t.shade, t.gas, t.lampK, t.ambK] = L; };
  t.num = dark ? 1 : 0; t.tween(ms || 1, (q, u) => { if (my !== app.light_) return; const L = A.map((a, i) => a + (B[i] - a) * q); if (B[1] > A[1] && u < 0.8) L[1] = Math.max(0, L[1] + Math.sin(u * 60) * 0.3); set(L); }).then(() => { if (my === app.light_) set(B); t.need(); });
};
app.blink = () => { const t = app.table; if (t.flat || reduced || document.hidden || app.place === 'hra' || !lit('lustr')) return; t.tween(760, (q, u) => { const h = Math.sin(u * 47) * Math.sin(u * 29 + 1); t.lampK = u >= 1 ? 1 : h > 0.2 ? 0.22 : h < -0.5 ? 0.62 : 1; }, (x) => x); };
const flicker = () => setTimeout(() => { app.blink(); flicker(); }, 24000 + Math.random() * 66000); // velmi občas
async function home(fast) { return go('kryt', fast); }
const ticket = () => { const i = app.table.things.listek, g = store.get('partie4'), b = $('#pokracovat'); b.hidden = !g; if (g) b.innerHTML = `<b>rozehráno</b><span>${g.title || ''}</span>`; if (i) i.hide = !g || app.place !== 'kryt'; };
async function go(place, fast = false) {
  const my = ++flight; if (!fast && !reduced && stage?.shut && place !== app.place) { await stage.shut(); if (my !== flight) return; } // kniha se nejdřív zavře
  const t = app.table, prev = app.place; if (place === prev && stage) return; app.place = place; const dur = fast || prev === null ? 0 : 950, M = $('#misto'), old = stage; stage = null; t.glow(null, 0); $('#stul').style.cursor = '';
  if (old) { old.stop?.(); old.near?.(false); pins.set([]); M.hidden = true; M.replaceChildren(); old.leave?.(dur, place); } else if (place !== 'kryt') pins.set([]);
  if ((place === 'hra') !== (prev === 'hra') && prev !== null) app.lights(dur || 1); if (prev === 'hra') t.minutes = store.get('cas', 499);
  $('#kryt').hidden = place !== 'kryt'; $('#hra').hidden = place !== 'hra'; $('#deska').hidden = place !== 'hra'; document.body.dataset.place = place; app.sound.hush(place === 'hra');
  if (prev === 'hra' && place !== 'hra' && app.match) { app.match.leave(); app.match = null; }
  const m = app.match, want = '#/' + (place === 'kryt' ? '' : place !== 'hra' ? place : m.link ? 'x/' + m.link.s.room : m.mode === 'lekce' ? 'vycvik' : m.mode === 'replay' ? 'archiv' : 'hra'); if (location.hash !== want) history.pushState(null, '', want); // obnovená stránka se vrátí rovnou do rozehrané partie
  if (place === 'hra') { for (const k of ['pero', 'listek', ...(old && prev === 'hrat' ? [] : ['desky'])]) if (t.things[k]) t.things[k].hide = true; return; }
  t.setInset({ l: 0, r: 0, t: 0, b: 0 }); if (prev === 'hra') used = true; if (prev === null || (used && (place === 'kryt' || place === 'hrat'))) { used = false; idle(); } if (prev === 'hra' || prev === null) setBreakers(app); app.sound.play('krok'); ticket();
  if (place === 'kryt') { await t.fly(room(), dur); if (my !== flight) return; ticket(); pins.set(t.flat ? [] : [{ el: $('#pokracovat'), at: () => t.face.listek.T, w: 2.9, h: 0.86, W: 319, H: 95 }]); spotSigns(); return; }
  const S = stage = places[place](app), back = document.createElement('button'); back.className = 'zpet'; back.innerHTML = smerovka(); back.setAttribute('aria-label', 'Zpět do místnosti'); back.onclick = () => { app.sound.play('klik'); home(); };
  M.className = 'scena prilet leti'; M.append(back, ...S.els); M.hidden = false; app.pin(); S.layout?.(dur, true); const up = () => { if (my !== flight) return; S.near?.(true); M.classList.remove('prilet'); t.need?.(); }; if (dur && !reduced) setTimeout(up, dur * 0.62); else up();
  await t.fly(fly(), dur); if (my !== flight) return; if (used) { used = false; idle(); } M.classList.remove('leti'); app.pin(); const f = S.focus; if (f) { if (!f.matches('button, input')) f.tabIndex = -1; f.focus({ preventScroll: true }); }
}
// V klidu stojí na stole rozestavená partie a na ní leží desky s rozkazem
function idle() {
  const t = app.table, back = 'CNNKQBBR', E = [0, 1, 2, 3, 4, 5], S = [0, 1, 3, 2, 5, 4]; t.clear(); t.marks([]); t.board(true); for (const k of ['desky', 'pero']) if (t.things[k]) { t.things[k].hide = false; t.things[k].W = null; }
  for (let f = 0; f < 8; f++) { t.put({ id: 'w' + f, type: back[f], side: 'w', sq: f, depot: f === 0 }); t.put({ id: 'b' + f, type: back[f], side: 'b', sq: 56 + f, depot: f === 0 }); if (f === 7) continue; t.put({ id: 'p' + f, type: 'P', side: 'w', sq: 8 + f, ori: E }); t.put({ id: 'q' + f, type: 'P', side: 'b', sq: 48 + f, ori: S }); }
}
const run = async (m) => { if (app.match) app.match.leave(); app.match = m; await go('hra'); return m.start(); };
app.play = (opts) => run(new Match(app, opts)); app.replay = (g) => run(new Replay(app, g)); app.lesson = (i) => run(new Lesson(app, i));
app.resume = () => { const g = store.get('partie4'); if (g) return app.play({ ...g, saved: !g.nova }); };

const route = () => { const h = location.hash.replace(/^#\/?/, '').replace(/^(vzduch|pojistky)$/, 'jistice'), x = h.match(/^x\/([a-z0-9]{12})$/); if (x) { app.room = x[1]; go('spojeni'); return; } if (h === 'hra') { if (!app.match) (store.get('partie4') ? app.resume() : go('kryt', true)); return; } go(places[h] && !(h === 'hodiny' && app.table.flat) && !(h === 'stola' && (app.table.flat || (app.moved || 0) < 4)) ? h : 'kryt'); };

async function boot() {
  frames(); INFO.lessons = LESSONS.map((l) => l.name);
  const all = Promise.allSettled(FONTS.map((f) => document.fonts.load(f, 'Aěščř'))), fonts = Promise.race([all, new Promise((r) => setTimeout(r, 1800, null))]); // na pomalé síti se dýl nečeká, popisky se pak přemalují
  let cv = $('#stul'); // než dorazí písmo, karta už překládá, jak se má kreslit
  try { if (/[?&]plocho/.test(location.search)) throw new Error('vyžádáno'); const t = new Table(cv, { reduced, wait: true }); await fonts; t.furnish(tall()); app.table = t; } catch (e) { console.warn('Bez 3D:', e.message); const c = cv.cloneNode(); cv.replaceWith(c); cv = c; // plátno, které už jednou dostalo WebGL, obyčejné kreslení odmítne
    await fonts; const { Flat } = await import('./flat.js?v=17'); app.table = new Flat(c, { reduced }); document.body.classList.add('plocho'); }
  app.pocket = new Pocket(app); pins = new Pins(app.table); signs(); setBreakers(app); if (!app.table.flat) { app.table.minutes = store.get('cas', 499); app.table.slide1((app.moved = store.get('skrin', 0)) / 4); } app.latch = store.get('zamek', false); app.signs = signs; signs(); app.go = go; app.stage_ = () => stage; word(app); app.lights(); flicker(); listen(cv); app.place = null;
  let r = 0; addEventListener('resize', () => { cancelAnimationFrame(r); r = requestAnimationFrame(() => { const t = app.table, P = app.place; t.resize(); if (!t.flat && tall() !== !!t.plan.N) { t.furnish(tall()); setBreakers(app); t.slide1((app.moved || 0) / 4); t.numEye = room().eye; if (P === 'hra') for (const k of ['desky', 'pero', 'listek']) t.things[k].hide = true; else if (stage?.near) stage.near(true); } if (P === 'hra') { app.match?.layout(); return; } stage?.layout?.(0); t.fly(fly(), 0); if (stage) app.pin(); else { ticket(); pins.draw(); spotSigns(); } }); });
  $('#pokracovat').onclick = () => act('zpatky');
  addEventListener('popstate', route); addEventListener('keydown', (e) => { if (e.key === 'Escape' && stage && $('#okno').hidden) { if (!stage.miss?.()) home(); } });
  route(); requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('nacitam'))); if (!await fonts) all.then(() => app.table.repaint()); setTimeout(() => warm().catch(() => {}), 1500); // text předpisů se načte dopředu, ať kniha při otevření nezdržuje let kamery
}
addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.body.classList.add('klavesy'); }, true); addEventListener('pointerdown', () => document.body.classList.remove('klavesy'), true); // žlutý okraj vidí jen ten, kdo chodí klávesnicí
boot();
