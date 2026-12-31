// Klíčník: vývojářské menu k tajemstvím krytu. Otevře ho slovo „klicnik“ napsané na klávesnici, na telefonu sedm rychlých klepnutí na podlahu místnosti.
// Mění jen hádanku v tomto prohlížeči, partií ani poražených velitelů se nedotkne.
import * as store from './store.js?v=17';
import { part, setPart, lit, clockSet, setMoved, setLatch } from './tajemstvi.js?v=17';
import { setBreakers } from './places.js?v=17';
import { listina } from './listina.js?v=17';

const WORD = 'klicnik', PLACE = ['ztracený', 'u hráče', 'v rozvaděči'], DR = [2, 8, 11];
const light = (k) => (v) => { if (v) setPart(k, 2); store.set(k, !v); }, breaker = (k) => (v) => { setPart(k, v); if (v < 2) store.set(k, true); };
let dlg = null, typed = '', n = 0, last = 0;
export function knock(app) { const now = performance.now(); n = now - last < 700 ? n + 1 : 1; last = now; if (n >= 7) { n = 0; open(app); } }
export function listen(app) {
  document.addEventListener('keydown', (e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.key.length !== 1 || e.target.closest?.('input, textarea, select')) return; typed = (typed + e.key.toLowerCase().normalize('NFD')[0]).slice(-WORD.length); if (typed === WORD) { typed = ''; open(app); } }); // platí i s háčky
}
export async function open(app) {
  if (dlg) return; if (!['kryt', 'hra'].includes(app.place)) await app.go('kryt'); if (dlg) return;
  const t = app.table, ROWS = [
    ['Zásuvky 2, 8 a 11', 'po všech třech leží v zásuvce 11 jistič', ['neotevřené', 'otevřené'], () => (DR.every((k) => store.get('supliky', []).includes(k)) ? 1 : 0), (v) => store.set('supliky', v ? DR : [])],
    ['Jistič lustru', 'ze zásuvky 11', PLACE, () => part('lustr'), breaker('lustr')],
    ['Jistič zářivek', 'za výhru nebo mír se všemi veliteli', PLACE, () => part('zarivky'), breaker('zarivky')],
    ['Lustr', 'bez jističe zhasnout nejde', ['svítí', 'zhasnutý'], () => (lit('lustr') ? 0 : 1), light('lustr')],
    ['Zářivky', 'když nesvítí ani lustr, ukáže se 1137', ['svítí', 'zhasnuté'], () => (lit('zarivky') ? 0 : 1), light('zarivky')],
    ['Kolo od dveří', 'za splněný výcvik visí na nástěnce', ['ztracené', 'u hráče', 'na dveřích'], () => part('kolo'), (v) => setPart('kolo', v)],
    ['Zámek kola', 'odjistí ho čas 11:37 na hodinách', ['zajištěný', 'odjištěný'], () => (app.latch ? 1 : 0), (v) => setLatch(app, !!v)],
    ['Skříň se zásuvkami', 'otočka kola ji posune o čtvrtinu, zpátky jde jen tady', ['na místě', '¼', '½', '¾', 'odsunutá'], () => app.moved || 0, (v) => { setMoved(app, v); if (!t.flat) { const a = (t.slid || 0) / t.plan.cab.go; t.tween(700, (q) => t.slide1(a + (v / 4 - a) * q)); } }],
  ];
  dlg = document.createElement('dialog'); dlg.className = 'klicnik'; dlg.setAttribute('aria-label', 'Klíčník');
  dlg.innerHTML = `<h2>Klíčník</h2><p>Mění jen hádanku v krytu, a to jen v tomhle prohlížeči. Partie a poražení velitelé zůstanou, jak jsou.</p>${ROWS.map(([name, how, opts], i) => `<div class="kl-r" role="group" aria-label="${name}"><span><b>${name}</b><small>${how}</small></span><span class="kl-v">${opts.map((o, j) => `<button data-r="${i}" data-v="${j}">${o}</button>`).join('')}</span></div>`).join('')}<div class="kl-d"><button data-do="cas">Hodiny na 11:37</button><button data-do="listina">Ukázat listinu s jističem</button><button data-do="reset">Začít hádanku od začátku</button><button data-do="zavrit">Zavřít</button></div>`;
  const look = () => dlg.querySelectorAll('[data-r]').forEach((b) => b.setAttribute('aria-pressed', ROWS[b.dataset.r][3]() === +b.dataset.v)), apply = () => { setBreakers(app); app.lights(400); t.need?.(); look(); };
  const clock = (v) => { store.set('cas', v); if (!t.flat && app.place !== 'hra') { t.minutes = v; t.need(); } };
  dlg.onclick = async (e) => {
    if (e.target === dlg) return dlg.close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset; app.sound.play('klik'); if (d.r) { ROWS[d.r][4](+d.v); return apply(); }
    if (d.do === 'reset') { setPart('lustr', 0); setPart('zarivky', 0); setPart('kolo', 0); for (const k of ['lustr', 'zarivky', 'supliky']) store.del(k); setLatch(app, false); ROWS[7][4](0); clock(499); return apply(); }
    dlg.close(); if (d.do === 'cas') { setLatch(app, false); clock(23); clockSet(app, 23); }
    if (d.do === 'listina') { if (app.place === 'hra') await app.go('kryt'); if (!part('zarivky')) setPart('zarivky', 1); apply(); listina(app, {}, { kind: 'vzdal', win: 0, me: 0, foe: 'Generál Buck', score: [3, 0], why: 'Východ se vzdal.', no: 1137, after: 'Ukázka z Klíčníku.', again: false, record: false, prize: true }); }
  };
  dlg.onclose = () => { dlg.remove(); dlg = null; }; document.body.append(dlg); look(); dlg.showModal();
}
