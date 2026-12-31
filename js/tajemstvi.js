// Co se v krytu skrývá: ztracené jističe, svítící číslo, čas na hodinách a chodba za kartotékou. Nikde ve hře se o tom nemluví.
import { PEOPLE } from './people.js?v=17';
import { rot } from './mat.js?v=17';
import * as store from './store.js?v=17';

export const FIVE = Object.keys(PEOPLE).filter((k) => !PEOPLE[k].retired);
// ---------- poražení velitelé (výhrou, nebo mírem): { styl: [lehká, střední, těžká, nejtěžší] }, doplní se i z partií v kartotéce ----------
export function wins() {
  const W = store.get('porazeni', {}); let more = false;
  for (const g of store.archive.list()) { const s = g.over?.score; if (g.mode !== 'ai' || !s || !(s[g.side] > s[g.side ^ 1] || g.over.kind === 'mir') || !PEOPLE[g.style]) continue; const L = (W[g.style] ||= [0, 0, 0, 0]); if (!L[g.level]) { L[g.level] = 1; more = true; } }
  if (more) store.set('porazeni', W); return W;
}
export const beaten = (k, level = null) => { const L = wins()[k]; return !!L && (level === null ? L.some(Boolean) : !!L[level]); };
// Velitelé, proti kterým už hráč usedl; spis ostatních v zásuvce není
export const meet = (k) => { const L = store.get('poznani', []); if (!L.includes(k)) store.set('poznani', [...L, k]); };
export const met = (k) => store.get('poznani', []).includes(k) || beaten(k) || store.get('partie4')?.style === k || store.archive.list().some((g) => g.mode === 'ai' && g.style === k);
// Výhra nad počítačem nebo mír s ním; vrátí true, když jí hráč porazil posledního z pěti velitelů a patří mu jistič
export function award(style, level) { const W = wins(), L = (W[style] ||= [0, 0, 0, 0]); L[level] = 1; store.set('porazeni', W); if (part('zarivky') || !FIVE.every((k) => beaten(k))) return false; setPart('zarivky', 1); return true; }

// ---------- jističe lustru a zářivek: 0 = ztracený, 1 = hráč ho má u sebe, 2 = zpátky v rozvaděči ----------
export const part = (k) => store.get('nalezeno', {})[k] || 0;
let told = () => {}; export const watch = (f) => { told = f; }; // kapsa v rohu se dozví o každé změně
export const setPart = (k, v) => { store.set('nalezeno', { ...store.get('nalezeno', {}), [k]: v }); told(k, v); };
export const lit = (k) => part(k) < 2 || store.get(k, true); // bez jističe se světlo zhasnout nedá
const DRAWERS = [2, 8, 11];
export function opened(n) { // otevřená zásuvka číslo n; true = místo spisů v ní leží jistič
  const L = store.get('supliky', []); if (DRAWERS.includes(n) && !L.includes(n)) { L.push(n); store.set('supliky', L); } return n === 11 && !part('lustr') && DRAWERS.every((k) => L.includes(k));
}

// ---------- hodiny na 11:37 odjistí kolo na dveřích; každá otočka posune skříň o čtvrtinu ----------
export const setLatch = (app, v) => { app.latch = v; store.set('zamek', v); }, setMoved = (app, v) => { app.moved = v; store.set('skrin', v); app.signs?.(); };
const RIGHT = 720 - (11 * 60 + 37); let wait = 0, busy = false;
export function clockSet(app, v) {
  clearTimeout(wait); if (app.latch || Math.abs(v - RIGHT) > 0.7) return;
  wait = setTimeout(() => { if (Math.abs(app.table.minutes - RIGHT) > 0.7) return; setLatch(app, true); app.sound.play('zapadka'); app.say('Vpravo něco cvaklo.'); }, 800);
}
export const jam = (app) => part('kolo') === 2 && (app.moved || 0) >= 4; // skříň je na konci, kolo už se neotočí
export async function wheel(app) { // jedna otočka kola = čtvrtina cesty; obojí jede jedním pohybem, vrátit to jde jen Klíčníkem
  const t = app.table, w = t.things.kolo, a = app.moved || 0; if (busy || !w || a >= 4) return; busy = true; const b = a + 1; setMoved(app, b); app.sound.play('kolo'); app.sound.play('skrin');
  app.say(b < 4 ? 'Kolo se otočilo a skříň se kousek posunula.' : 'Za skříní je štola.'); await t.tween(2700, (q) => { w.move = rot(-6.28319 * q, 0, 0, 1); t.slide1((a + q) / 4); }); w.move = null; t.slide1(b / 4); busy = false;
}
export async function mount(app, cam) { // hráč nasadí kolo na hřídel
  const t = app.table, w = t.things.kolo; if (busy || !w) return; busy = true; const from = app.pocket.at('kolo'); setPart('kolo', 2); w.hide = false; w.W = from || t.hold(cam, t.w * 0.55, t.h * 1.35, t.h * 0.5, 2.6, rot(0.6, 1, 0, 0)); app.sound.play('klik'); await t.carry('kolo', null, 900, 0.5); app.sound.play('jistic'); app.say('Kolo je zpátky na dveřích.'); busy = false;
}
