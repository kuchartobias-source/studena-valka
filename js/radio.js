// Telefon a rádio: sluchátko se zvedne k hráči a všechno ostatní se nastavuje přímo na přístroji.
// Klávesy volí stranu (obě vyskočené = los), knoflík ladí stanice: přítel (odkaz), kdokoli (ústředna), případně rozehraná partie.
import { Wire, series } from './online.js?v=15';
import { Matchmaker, newRoomId, ROOM_RE } from './net.js?v=15';
import { RADIO } from './room.js?v=15';
import { trans, rot, scale, mul, chain, sub, norm, cross } from './mat.js?v=15';
import * as store from './store.js?v=15';

const K = 140, X = (x) => (RADIO.w / 2 + x) * K, Y = (y) => (RADIO.h / 2 - y) * K; // souřadnice přístroje → px listu
const NAMES = ['západ', 'východ', 'losem', 'strategický', 'náhodný', 'série'], area = ({ x, y, w, h }) => `left:${X(x - w / 2)}px;top:${Y(y + h / 2)}px;width:${w * K}px;height:${h * K}px`;
const AT = { ticho: -2.42, pritel: -1.5, kdokoli: 0.3, zpatky: 1.9 };

export function phone(app) {
  const t = app.table, th = new Proxy({}, { get: (_, k) => t.things[k] }), el = document.createElement('div'), $ = (q) => el.querySelector(q); el.className = 'radio'; const saved = store.get('sit11');
  let friend = null, other = null, mm = null, side = 'los', mod = false, many = 0, at = 'ticho', dead = false, turned = 0;
  el.innerHTML = `<h2 class="skryt">Na dálku</h2><div class="stupnice" style="${area(RADIO.dial)}"><div class="stanice" role="group" aria-label="Stanice"><button data-a="pozvat" style="left:${50 + AT.pritel / RADIO.dial.w * 100}%">přítel</button><button data-a="kdokoli" style="left:${50 + AT.kdokoli / RADIO.dial.w * 100}%">kdokoli</button>${saved ? `<button data-a="zpatky" style="left:${50 + AT.zpatky / RADIO.dial.w * 100}%">rozehraná</button>` : ''}</div><p class="linka" role="status"></p><div class="odkaz" hidden><input readonly aria-label="Odkaz na partii"><button data-a="kopie">zkopírovat</button></div><p class="za"></p></div>
    ${RADIO.keys.map((k, i) => `<button class="klavesa" data-s="${i}" aria-pressed="false" aria-label="${['Hrát za Západ', 'Hrát za Východ', 'Stranu určí los', 'Strategický mód, bez házení kostkami', 'Náhodný mód, kostkami se hází', 'Série čtyř nebo šesti partií'][i]}" style="${area({ ...k, w: 0.94, h: 0.86 })}">${NAMES[i]}</button><span class="ryto maly" style="left:${X(k.x)}px;top:${Y(k.y + 0.52)}px">${NAMES[i]}</span>`).join('')}<button class="knoflik" data-a="ladit" aria-label="Ladit stanice: najít soupeře" style="${area({ ...RADIO.knob, w: RADIO.knob.r * 2.3, h: RADIO.knob.r * 2.3 })}">ladění</button><span class="ryto" style="left:${X(RADIO.knob.x)}px;top:${Y(RADIO.knob.y - RADIO.knob.r - 0.27)}px">LADĚNÍ</span>`;
  const KEYS = [0, 1, 2, 3, 4, 5], down = (i) => (i === 5 ? many > 0 && at !== 'kdokoli' : i > 2 ? mod === (i === 4) : side === (i > 1 ? 'los' : i) && at !== 'kdokoli'); // která klávesa je zamáčknutá
  const status = (x, calm) => { const l = $('.linka'); l.textContent = x; l.classList.toggle('klid', !!calm); };
  const word = () => { $('.za').textContent = at === 'kdokoli' ? 'Strany i mód přidělí ústředna.' : `Hrajete za ${side === 'los' ? 'toho, koho určí los' : side === 0 ? 'Západ' : 'Východ'}, ${mod ? 'náhodný' : 'strategický'} mód${many ? `, série ${many} partií` : ''}.`; for (const i of KEYS) { const on = down(i); el.querySelector(`[data-s="${i}"]`).setAttribute('aria-pressed', on); const k = th['klavesa' + i]; if (k && !!k.down !== on) { k.down = on; const a = on ? 0 : -0.15, b = on ? -0.15 : 0; t.tween(130, (q) => { k.move = trans(0, 0, a + (b - a) * q); }); } } };
  const tune = (to) => { // ručička přejede na stanici, knoflík se otočí s ní
    const a = AT[at], b = AT[to], n = th.rafika; at = to; for (const x of el.querySelectorAll('.stanice button')) x.classList.toggle('naladeno', x.dataset.a === { pritel: 'pozvat', kdokoli: 'kdokoli', zpatky: 'zpatky' }[to]); word(); app.sound.play('ladeni'); if (!n) return Promise.resolve(); const r0 = turned; turned += (b - a) * -1.5;
    return t.tween(720, (q, u) => { const x = a + (b - a) * q + Math.sin(u * 19) * 0.1 * (1 - u); n.move = trans(x + 2.3, 0, 0); th.knoflik.move = rot(r0 + (turned - r0) * q, 0, 0, 1); th.stupnice.lit = 1 - 0.45 * Math.abs(Math.sin(u * 23)) * (1 - u); });
  };
  const start = (w) => { if (dead) return; dead = true; for (const x of [friend, other]) if (x && x !== w) x.close(); friend = other = null; mm?.stop(); app.sound.play('telefon'); status('Spojeno. Rozmisťuje se.'); setTimeout(() => app.play({ mode: 'net', side: w.s.side, link: w, title: 'Na dálku' }), 500); };
  const make = (s) => { const w = new Wire(s, { onPeer: () => start(w), onFull: () => status('Tahle linka už je obsazená.', true), onState: (st) => { if (st === 'offline' && !dead) status('Spojení se nedaří navázat. Zkuste to za chvíli.', true); } }); return w; };
  const pick = () => (side === 'los' ? (Math.random() < 0.5 ? 0 : 1) : side);
  const invite = async () => {
    if (at === 'pritel') return; mm?.stop(); mm = null; const go = tune('pritel'); status('Ladím.'); $('.odkaz').hidden = true;
    if (!friend) { const room = newRoomId(); friend = make({ room, host: true, side: pick(), mod, serie: series(many) }); $('.odkaz input').value = `${location.origin}${location.pathname}${location.search}#/x/${room}`; } await go; if (dead || at !== 'pritel') return; $('.odkaz').hidden = false; status('Pošlete odkaz příteli. Čeká se, až ho otevře.');
  };
  const anyone = async () => {
    if (at === 'kdokoli') return; const go = tune('kdokoli'); $('.odkaz').hidden = true; status('Vytáčí se ústředna.');
    mm = new Matchmaker({ onMatch: ({ room, color }) => { if (dead) return; status('Protějšek nalezen, spojuji.'); other?.close(); other = make({ room, host: color === 'w', side: color === 'w' ? 0 : null, mod }); }, onStatus: (st) => { if (at === 'kdokoli' && !other && !dead) status(st === 'offline' ? 'Ústředna neodpovídá. Zkuste to za chvíli.' : st === 'online' ? 'Čeká se, až zavolá někdo další.' : 'Vytáčí se ústředna.', st === 'offline'); } }); mm.start?.(); await go;
  };
  const resume = async (s) => { tune('zpatky'); status('Vracíte se do rozehrané partie.'); dead = true; friend?.close(); mm?.stop(); const w = new Wire(s); app.play({ mode: 'net', side: s.side, link: w, title: 'Na dálku' }); };
  el.onclick = (e) => {
    const s = e.target.closest('[data-s]'), k = e.target.closest('[data-a]')?.dataset.a; if (dead) return;
    if (s?.dataset.s === '5') { app.sound.play('klavesa'); if (at === 'kdokoli') return; many = many === 0 ? 4 : many === 4 ? 6 : 0; if (friend) friend.s.serie = series(many); word(); return; } // každý stisk: čtyři, šest, zase jedna partie
    if (s && +s.dataset.s > 2) { app.sound.play('klavesa'); mod = s.dataset.s === '4'; if (friend) friend.s.mod = mod; word(); return; }
    if (s) { app.sound.play('klavesa'); if (at === 'kdokoli') return; side = [0, 1, 'los'][+s.dataset.s]; if (friend) friend.s.side = pick(); word(); return; }
    if (k === 'kopie') { const i = $('.odkaz input'), b = e.target; app.sound.play('klik'); (navigator.clipboard?.writeText(i.value) || Promise.reject()).catch(() => { i.select(); document.execCommand('copy'); }).finally(() => { b.textContent = 'zkopírováno'; setTimeout(() => { b.textContent = 'zkopírovat'; }, 2500); }); return; }
    if (k === 'pozvat') invite(); else if (k === 'kdokoli') anyone(); else if (k === 'zpatky') resume(saved); else if (k === 'ladit') (at === 'pritel' ? anyone : invite)();
  };
  $('.odkaz input').onfocus = (e) => e.target.select();
  const room = app.room; app.room = null; status('Otočte knoflíkem a nalaďte soupeře.', true); word();
  setTimeout(() => { if (dead || !el.isConnected || !room || !ROOM_RE.test(room)) return; if (saved?.room === room) resume(saved); else { tune('pritel'); status('Volá druhý kryt. Zvedám sluchátko.'); $('.za').textContent = 'Stranu, mód i počet partií určil ten, kdo vás zve.'; friend = make({ room, host: false }); } }, 0);
  const cam = () => ({ expo: t.plan.N ? 1.15 : 1.45, ...t.facing(t.face.spojeni, t.plan.N ? { fw: 0.95, fh: 0.62, sy: Math.min(0.62, 0.89 * t.w / t.h) - 0.92, fov: 0.9, lean: 0.1 } : { fh: 0.86, fw: 0.6, sx: 0.32, sy: -0.02, fov: 0.6 }) });
  // šňůra se natáhne od telefonu ke sluchátku
  const cord = () => { const A = t.where('telefon'), B = t.where('sluchatko'), a = [0, 1, 2].map((r) => A[12 + r] - A[r] * 1.05 + A[4 + r] * 0.3 - A[8 + r] * 0.6), b = [0, 1, 2].map((r) => B[12 + r] - B[r] * 1.66 + B[4 + r] * 0.36), d = sub(b, a), L = Math.hypot(...d), y = norm(d), x = norm(cross(y, [0.2, 0.1, 1])), z = cross(x, y); const s = t.plan.ps; return new Float32Array([...x.map((v) => v * s), 0, ...y.map((v) => v * L), 0, ...z.map((v) => v * s), 0, ...a, 1]); };
  return {
    els: [el], focus: el.querySelector('.knoflik'), cam, pins: () => [{ el, at: () => t.face.spojeni.T, w: RADIO.w, h: RADIO.h, W: RADIO.w * K, H: RADIO.h * K }],
    layout(dur, first) { el.classList.toggle('uzky', !!t.plan.N); if (t.flat) return; if (!first) { th.rafika.move = trans(AT[at] + 2.3, 0, 0); th.knoflik.move = rot(turned, 0, 0, 1); for (const i of KEYS) { const d = down(i); th['klavesa' + i].down = d; th['klavesa' + i].move = d ? trans(0, 0, -0.15) : null; } } // po otočení telefonu je místnost nová
      const c = cam(), N = t.plan.N, s = t.plan.ps, low = t.h < 520, len = N ? t.h * 0.43 : t.h * (low ? 0.98 : 0.9), a0 = 0.72; // sluchátko visí svisle u levého okraje: nahoře ucho, dole ústa, rukojeť je zpola mimo obraz
      const hold = t.hold(c, N ? t.w * 0.05 : t.h * 0.035, N ? 92 + len / 2 : t.h * (low ? 0.5 : 0.55), len, 3.8 * s, mul(new Float32Array([0, 1, 0, 0, -Math.cos(a0), 0, -Math.sin(a0), 0, -Math.sin(a0), 0, Math.cos(a0), 0, 0, 0, 0, 1]), scale(s)));
      th.snura.link = cord; th.snura.hide = false; t.carry('sluchatko', hold, dur, 0.6); const a = th.stupnice.lit; t.tween(dur || 1, (q) => { th.stupnice.lit = a + (1 - a) * q; }); if (dur) app.sound.play('sluchatko'); },
    stop() { if (!dead) { friend?.close(); other?.close(); } dead = true; mm?.stop(); },
    leave(dur) { if (t.flat) return; t.carry('sluchatko', null, dur * 0.8, 0.4).then(() => { if (app.place !== 'spojeni') th.snura.hide = true; }); app.sound.play('zaveseno', dur / 1400); for (const i of KEYS) { th['klavesa' + i].down = false; th['klavesa' + i].move = null; } th.rafika.move = null; th.stupnice.lit = 0.25; },
  };
}
