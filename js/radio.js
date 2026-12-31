// Telefon a rádio: sluchátko se zvedne k hráči a všechno ostatní se nastavuje přímo na přístroji.
// Přepínač se třemi polohami volí stranu (uprostřed los), druhý mód, posuvník počet partií, knoflík ladí stanice: přítel (odkaz), kdokoli (ústředna), případně rozehraná partie.
import { Wire, series } from './online.js?v=17';
import { Matchmaker, newRoomId, ROOM_RE } from './net.js?v=17';
import { RADIO, CORD, LEAN } from './room.js?v=17';
import { trans, rot, scale, mul, chain, sub, norm, cross } from './mat.js?v=17';
import * as store from './store.js?v=17';

const K = 140, X = (x) => (RADIO.w / 2 + x) * K, Y = (y) => (RADIO.h / 2 - y) * K; // souřadnice přístroje → px listu
const SIDE3 = [0, 'los', 1], PACKY = [{ names: ['západ', 'losem', 'východ'], label: 'Za koho hrajete', says: ['Západ', 'určí los', 'Východ'] }, { names: ['strategický', 'náhodný'], label: 'Mód', says: ['strategický, bez házení kostkami', 'náhodný, kostkami se hází'] }], SERIE = [0, 4, 6], area = ({ x, y, w, h }) => `left:${X(x - w / 2)}px;top:${Y(y + h / 2)}px;width:${w * K}px;height:${h * K}px`;
const AT = { ticho: -2.42, pritel: -1.5, kdokoli: 0.3, zpatky: 1.9 };

export function phone(app) {
  const t = app.table, th = new Proxy({}, { get: (_, k) => t.things[k] }), el = document.createElement('div'), $ = (q) => el.querySelector(q); el.className = 'radio'; const saved = store.get('sit11');
  let friend = null, other = null, mm = null, side = 'los', mod = false, many = 0, at = 'ticho', dead = false, turned = 0;
  el.innerHTML = `<h2 class="skryt">Na dálku</h2><div class="stupnice" style="${area(RADIO.dial)}"><div class="stanice" role="group" aria-label="Stanice"><button data-a="pozvat" style="left:${50 + AT.pritel / RADIO.dial.w * 100}%">přítel</button><button data-a="kdokoli" style="left:${50 + AT.kdokoli / RADIO.dial.w * 100}%">kdokoli</button>${saved ? `<button data-a="zpatky" style="left:${50 + AT.zpatky / RADIO.dial.w * 100}%">rozehraná</button>` : ''}</div><p class="linka" role="status"></p><div class="odkaz" hidden><input readonly aria-label="Odkaz na partii"><button data-a="kopie">zkopírovat</button></div><p class="za"></p></div>
    ${RADIO.packy.map((k, i) => { const P = PACKY[i], w = k.stops.at(-1) * 2 + (i ? 1.02 : 0.9); return `<div class="packa" data-p="${i}" role="slider" tabindex="0" aria-label="${P.label}" aria-valuemin="0" aria-valuemax="${k.stops.length - 1}" style="${area({ x: k.x, y: k.y + 0.2, w, h: 1 })}"><i></i>${k.stops.map((s, j) => `<span class="ryto maly volba" data-j="${j}" style="left:${(w / 2 + s) * K}px">${P.names[j]}</span>`).join('')}</div>`; }).join('')}<div class="posuvnik" role="slider" tabindex="0" aria-label="Kolik partií" aria-valuemin="1" aria-valuemax="6" style="${area({ ...RADIO.serie, w: RADIO.serie.w + 0.4, h: 0.86 })}"><i></i></div><span class="ryto maly partii" style="left:${X(RADIO.serie.x)}px;top:${Y(RADIO.serie.y + 0.52)}px">počet partií</span>${RADIO.serie.stops.map((s, i) => `<span class="ryto maly dilek" style="left:${X(RADIO.serie.x + s)}px;top:${Y(RADIO.serie.y - 0.33)}px">${SERIE[i] || 1}</span>`).join('')}<button class="knoflik" data-a="ladit" aria-label="Ladit stanice: najít soupeře" style="${area({ ...RADIO.knob, w: RADIO.knob.r * 2.3, h: RADIO.knob.r * 2.3 })}">ladění</button><span class="ryto" style="left:${X(RADIO.knob.x)}px;top:${Y(RADIO.knob.y - RADIO.knob.r - 0.27)}px">LADĚNÍ</span>`;
  // páčky: 0 = strana (západ, losem, východ), 1 = mód (strategický, náhodný); lean = kde páčka právě stojí, od −1 do 1
  const LEV = [...el.querySelectorAll('.packa')], lean = [0, -1], from = [2, 0], pos = (i) => (i ? +mod : at === 'kdokoli' ? 1 : SIDE3.indexOf(side)), want = (i) => (i ? pos(i) * 2 - 1 : pos(i) - 1);
  const tip = (i, v) => { lean[i] = v; LEV[i].style.setProperty('--x', `${v * 0.4 * K}px`); const p = th['packa' + i]; if (p) { p.move = v ? rot(v * LEAN, 0, 1, 0) : null; t.need(); } };
  const flick = (i, now) => { const a = lean[i], b = want(i), my = LEV[i].my = (LEV[i].my || 0) + 1; for (const n of LEV[i].querySelectorAll('.volba')) n.classList.toggle('plati', +n.dataset.j === pos(i)); LEV[i].setAttribute('aria-valuenow', pos(i)); LEV[i].setAttribute('aria-valuetext', PACKY[i].says[pos(i)]); if (now || t.flat || a === b) return tip(i, b); t.tween(150, (q) => { if (LEV[i].my === my) tip(i, a + (b - a) * q); }, (q) => 1 - (1 - q) ** 3); };
  const put = (i, n) => { // přepnutí do polohy n
    if (dead || (!i && at === 'kdokoli') || n === pos(i) || n < 0 || n > (i ? 1 : 2)) return; from[i] = pos(i); app.sound.play('klavesa');
    if (i) { mod = !!n; if (friend) friend.s.mod = mod; } else { side = SIDE3[n]; if (friend) friend.s.side = pick(); } word();
  };
  const next = (i) => put(i, i ? 1 - pos(1) : pos(0) !== 1 ? 1 : 2 - from[0]); // klepnutí na samotnou páčku ji přehodí o polohu dál
  const status = (x, calm) => { const l = $('.linka'); l.textContent = x; l.classList.toggle('klid', !!calm); };
  // posuvník: běžec jede za prstem a zapadne na nejbližší dílek; přes ústřednu se hraje vždy jedna partie
  const bar = $('.posuvnik'), stop = () => RADIO.serie.stops[at === 'kdokoli' ? 0 : SERIE.indexOf(many)]; let ride = RADIO.serie.stops[0], held = false;
  const slip = (x) => { ride = x; bar.style.setProperty('--x', `${x * K}px`); if (th.posuvnik) { th.posuvnik.move = trans(x - RADIO.serie.stops[0], 0, 0); t.need(); } };
  slip(ride);
  const settle = () => { const a = ride, b = stop(); if (a !== b && !held) { if (t.flat) slip(b); else t.tween(130, (q) => { if (!held) slip(a + (b - a) * q); }); } };
  const count = (n) => { if (n === many || at === 'kdokoli') return; many = n; if (friend) friend.s.serie = series(many); app.sound.play('klavesa'); word(); };
  const word = () => { const n = at === 'kdokoli' ? 0 : many; bar.setAttribute('aria-valuenow', n || 1); bar.setAttribute('aria-valuetext', n ? `série ${n} partií` : 'jedna partie'); bar.setAttribute('aria-disabled', at === 'kdokoli'); settle(); $('.za').textContent = at === 'kdokoli' ? 'Strany i mód přidělí ústředna.' : `Hrajete za ${side === 'los' ? 'toho, koho určí los' : side === 0 ? 'Západ' : 'Východ'}, ${mod ? 'náhodný' : 'strategický'} mód${many ? `, série ${many} partií` : ''}.`; LEV[0].setAttribute('aria-disabled', at === 'kdokoli'); flick(0); flick(1); };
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
    const k = e.target.closest('[data-a]')?.dataset.a; if (dead) return;
    if (k === 'kopie') { const i = $('.odkaz input'), b = e.target; app.sound.play('klik'); (navigator.clipboard?.writeText(i.value) || Promise.reject()).catch(() => { i.select(); document.execCommand('copy'); }).finally(() => { b.textContent = 'zkopírováno'; setTimeout(() => { b.textContent = 'zkopírovat'; }, 2500); }); return; }
    if (k === 'pozvat') invite(); else if (k === 'kdokoli') anyone(); else if (k === 'zpatky') resume(saved); else if (k === 'ladit') (at === 'pritel' ? anyone : invite)();
  };
  { const S = RADIO.serie.stops, x = (e) => Math.max(S[0], Math.min(S[2], (e.offsetX - bar.offsetWidth / 2) / K)), near = (v) => S.reduce((b, s, i) => (Math.abs(s - v) < Math.abs(S[b] - v) ? i : b), 0);
    bar.onpointerdown = (e) => { if (dead || e.button || at === 'kdokoli') return; e.preventDefault(); bar.focus({ preventScroll: true }); bar.setPointerCapture(e.pointerId); held = true; slip(x(e)); count(SERIE[near(ride)]); };
    bar.onpointermove = (e) => { if (!held) return; slip(x(e)); count(SERIE[near(ride)]); }; bar.onpointerup = bar.onpointercancel = () => { if (held) { held = false; settle(); } };
    bar.onkeydown = (e) => { const i = SERIE.indexOf(many), n = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: 2 }[e.key]; if (n === undefined || dead) return; e.preventDefault(); if (n >= 0 && n < 3) count(SERIE[n]); }; }
  LEV.forEach((b, i) => { // klepnutí na popisek nebo tažení páčky vybere polohu, klepnutí na páčku ji přehodí
    const S = RADIO.packy[i].stops, x = (e) => (e.clientX - b.getBoundingClientRect().left) / b.getBoundingClientRect().width * b.offsetWidth / K - b.offsetWidth / K / 2, near = (v) => S.reduce((m, s, j) => (Math.abs(s - v) < Math.abs(S[m] - v) ? j : m), 0); let g = null;
    b.onpointerdown = (e) => { if (dead || e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); g = { x: x(e), y: e.offsetY, moved: false }; };
    b.onpointermove = (e) => { if (!g) return; const d = x(e) - g.x; if (Math.abs(d) > 0.12) g.moved = true; if (g.moved) put(i, near(Math.max(S[0], Math.min(S.at(-1), S[pos(i)] + (x(e) - g.x) * 2)))) , Math.abs(d) > 0.25 && (g.x = x(e)); };
    b.onpointerup = (e) => { const d = g; g = null; if (!d || d.moved) return; Math.abs(d.x) < 0.27 && d.y > b.offsetHeight * 0.42 ? next(i) : put(i, near(d.x)); }; b.onpointercancel = () => { g = null; };
    b.onkeydown = (e) => { const p = pos(i), n = { ArrowRight: p + 1, ArrowUp: p + 1, ArrowLeft: p - 1, ArrowDown: p - 1, Home: 0, End: S.length - 1 }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(i); } else if (n !== undefined) { e.preventDefault(); put(i, n); } };
  });
  $('.odkaz input').onfocus = (e) => e.target.select();
  const room = app.room; app.room = null; status('Otočte knoflíkem a nalaďte soupeře.', true); word();
  setTimeout(() => { if (dead || !el.isConnected || !room || !ROOM_RE.test(room)) return; if (saved?.room === room) resume(saved); else { tune('pritel'); status('Volá druhý kryt. Zvedám sluchátko.'); $('.za').textContent = 'Stranu, mód i počet partií určil ten, kdo vás zve.'; friend = make({ room, host: false }); } }, 0);
  const cam = () => ({ expo: t.plan.N ? 1.15 : 1.45, ...t.facing(t.face.spojeni, t.plan.N ? { fw: 0.95, fh: 0.62, sy: Math.min(0.62, 0.89 * t.w / t.h) - 0.92, fov: 0.9, lean: 0.1 } : { fh: 0.86, fw: 0.6, sx: 0.32, sy: -0.02, fov: 0.6 }) });
  // Šňůra vychází z průchodky na levém boku telefonu, obloukem ho obejde a do sluchátka vchází v ose jeho konce
  let bow = null; const bend = () => { // body oblouku; všechny články se kreslí ze stejného
    const A = t.where('telefon'), B = t.where('sluchatko'), at = (M, x, y, z) => [0, 1, 2].map((r) => M[12 + r] + M[r] * x + M[4 + r] * y + M[8 + r] * z), P = [at(A, -1.28, 0.36, -0.35), at(A, -2.2, 0.75, 0.25), at(B, -2.3, 0.1, 0), at(B, -1.66, 0.36, 0)];
    const L = Array.from({ length: 61 }, (_, i) => { const q = i / 60, p = 1 - q, k = [p * p * p, 3 * p * p * q, 3 * p * q * q, q * q * q]; return [0, 1, 2].map((r) => P.reduce((v, c, n) => v + c[r] * k[n], 0)); });
    const D = [0]; for (let i = 1; i < 61; i++) D.push(D[i - 1] + Math.hypot(...sub(L[i], L[i - 1]))); let j = 1; // stejně dlouhé články, ať jsou závity všude stejně husté
    return Array.from({ length: CORD + 1 }, (_, i) => { const w = D[60] * i / CORD; while (j < 60 && D[j] < w) j++; const q = (w - D[j - 1]) / (D[j] - D[j - 1]); return L[j].map((v, r) => L[j - 1][r] + (v - L[j - 1][r]) * q); });
  };
  const cord = (i) => () => { if (!i || !bow) bow = bend(); const a = bow[i], d = sub(bow[i + 1], a), s = t.plan.ps, y = norm(d), x = norm(cross(y, [0.2, 0.1, 1])), z = cross(x, y); return new Float32Array([...x.map((v) => v * s), 0, ...d.map((v) => v * 1.02), 0, ...z.map((v) => v * s), 0, ...a, 1]); };
  const wire = (on) => { for (let i = 0; i < CORD; i++) { th['snura' + i].link = cord(i); th['snura' + i].hide = !on; } };
  return {
    els: [el], focus: el.querySelector('.knoflik'), cam, pins: () => [{ el, at: () => t.face.spojeni.T, w: RADIO.w, h: RADIO.h, W: RADIO.w * K, H: RADIO.h * K }],
    layout(dur, first) { el.classList.toggle('uzky', !!t.plan.N); if (t.flat) return; if (!first) { th.rafika.move = trans(AT[at] + 2.3, 0, 0); th.knoflik.move = rot(turned, 0, 0, 1); flick(0, true); flick(1, true); slip(stop()); } // po otočení telefonu je místnost nová
      const c = cam(), N = t.plan.N, s = t.plan.ps, low = t.h < 520, len = N ? t.h * 0.43 : t.h * (low ? 0.98 : 0.9), a0 = 0.72; // sluchátko visí svisle u levého okraje: nahoře ucho, dole ústa, rukojeť je zpola mimo obraz
      const hold = t.hold(c, N ? t.w * 0.05 : t.h * 0.035, N ? 92 + len / 2 : t.h * (low ? 0.5 : 0.55), len, 3.8 * s, mul(new Float32Array([0, 1, 0, 0, -Math.cos(a0), 0, -Math.sin(a0), 0, -Math.sin(a0), 0, Math.cos(a0), 0, 0, 0, 0, 1]), scale(s)));
      wire(true); t.carry('sluchatko', hold, dur, 0.6); const a = th.stupnice.lit; t.tween(dur || 1, (q) => { th.stupnice.lit = a + (1 - a) * q; }); if (dur) app.sound.play('sluchatko'); },
    stop() { if (!dead) { friend?.close(); other?.close(); } dead = true; mm?.stop(); },
    leave(dur) { if (t.flat) return; t.carry('sluchatko', null, dur * 0.8, 0.4).then(() => { if (app.place !== 'spojeni') wire(false); }); app.sound.play('zaveseno', dur / 1400); for (const i of [0, 1]) th['packa' + i].move = null; th.rafika.move = null; th.posuvnik.move = null; th.stupnice.lit = 0.25; },
  };
}
