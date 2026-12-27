// Co se v krytu skrývá: ztracené jističe, svítící číslo, čas na hodinách a chodba za kartotékou. Nikde ve hře se o tom nemluví.
import { PEOPLE } from './people.js?v=5';
import { rot } from './mat.js?v=5';
import * as store from './store.js?v=5';

export const FIVE = Object.keys(PEOPLE).filter((k) => !PEOPLE[k].retired);
// ---------- poražení velitelé: { styl: [lehká, střední, těžká, nejtěžší] }, doplní se i z partií v kartotéce ----------
export function wins() {
  const W = store.get('porazeni', {}); let more = false;
  for (const g of store.archive.list()) { const s = g.over?.score; if (g.mode !== 'ai' || !s || !(s[g.side] > s[g.side ^ 1]) || !PEOPLE[g.style]) continue; const L = (W[g.style] ||= [0, 0, 0, 0]); if (!L[g.level]) { L[g.level] = 1; more = true; } }
  if (more) store.set('porazeni', W); return W;
}
export const beaten = (k, level = null) => { const L = wins()[k]; return !!L && (level === null ? L.some(Boolean) : !!L[level]); };
// Výhra nad počítačem; vrátí true, když jí hráč porazil posledního z pěti velitelů a patří mu jistič
export function award(style, level) { const W = wins(), L = (W[style] ||= [0, 0, 0, 0]); L[level] = 1; store.set('porazeni', W); if (part('zarivky') || !FIVE.every((k) => beaten(k))) return false; setPart('zarivky', 1); return true; }

// ---------- jističe lustru a zářivek: 0 = ztracený, 1 = hráč ho má u sebe, 2 = zpátky v rozvaděči ----------
export const part = (k) => store.get('nalezeno', {})[k] || 0;
export const setPart = (k, v) => store.set('nalezeno', { ...store.get('nalezeno', {}), [k]: v });
export const lit = (k) => part(k) < 2 || store.get(k, true); // bez jističe se světlo zhasnout nedá
const DRAWERS = [2, 8, 11];
export function opened(n) { // otevřená zásuvka číslo n; true = místo spisů v ní leží jistič
  const L = store.get('supliky', []); if (DRAWERS.includes(n) && !L.includes(n)) { L.push(n); store.set('supliky', L); } return n === 11 && !part('lustr') && DRAWERS.every((k) => L.includes(k));
}

// ---------- hodiny na 11:37 odjistí kolo na dveřích; každá otočka posune skříň o čtvrtinu ----------
export const setLatch = (app, v) => { app.latch = v; store.set('zamek', v); }, setMoved = (app, v) => { app.moved = v; store.set('skrin', v); };
const RIGHT = 720 - (11 * 60 + 37); let wait = 0, busy = false;
export function clockSet(app, v) {
  clearTimeout(wait); if (app.latch || Math.abs(v - RIGHT) > 0.7) return;
  wait = setTimeout(() => { if (Math.abs(app.table.minutes - RIGHT) > 0.7) return; setLatch(app, true); app.sound.play('zapadka'); app.say('Vpravo něco cvaklo.'); }, 800);
}
export async function wheel(app) {
  const t = app.table, w = t.things.kolo; if (busy || !w) return; busy = true; const a = app.moved || 0, back = a >= 4, b = back ? 0 : a + 1, dir = back ? 1 : -1; setMoved(app, b); app.sound.play('kolo');
  await t.tween(1500, (q) => { w.move = rot(dir * 6.28319 * q, 0, 0, 1); }); w.move = null; app.sound.play('skrin'); if (back) app.sound.play('skrin', 1.7);
  app.say(back ? 'Skříň se vrátila na místo.' : b < 4 ? 'Skříň se kousek posunula.' : 'Za skříní je chodba.'); await t.tween(back ? 3600 : 2100, (q) => t.slide1((a + (b - a) * q) / 4)); t.slide1(b / 4); busy = false;
}
