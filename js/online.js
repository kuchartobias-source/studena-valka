// Hra na dálku. Žádný server partii nesoudí: každý prohlížeč drží svoje tajemství a hlásí za ně pravdu.
// Aby to šlo ověřit, posílá se předem otisk každého tajného rozhodnutí (rozmístění, směna, obsah sila, klíč) a po partii se vše odkryje.
// Spolehlivost: každá strana má číslovanou řadu svých zpráv a v pravidelném tepu říká, kolik jich od druhé má; co chybí, pošle se znovu.
import { Channel, newRoomId, clientId } from './net.js?v=15';
import { Game, zone, fits } from './game.js?v=15';
import { LOAD, STRIKE, name } from './pos.js?v=15';
import * as store from './store.js?v=15';

const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const seal = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).slice(0, 32);
const salt = () => hex(crypto.getRandomValues(new Uint8Array(12)));
// Hod kostkou zasaženou raketou: soupeř přidá číslo, které vzniklo až s výstřelem, majitel sůl, kterou zapečetil už před partií. Nikdo z nich tedy výsledek neovlivní a po partii jde přepočítat.
const dice = async (z, own) => parseInt((await seal(`hod|${z}|${own}`)).slice(0, 8), 16) % 24, shot = (m) => (m >> 12 & 15) === STRIKE, shotKey = (d) => seal(`vystrel|${d.salt}`);
const SIDEWAYS = new Set(['vzdal', 'remiza', 'ano', 'ne', 'cas']); // zprávy mimo pořadí tahů
const LOCAL = /[?&]zkouska/.test(location.search);          // zkouška ve dvou oknech bez internetu
const localLinks = (ch) => { const bc = new BroadcastChannel(ch.topic); const l = { ready: false, open() { if (l.ready) return; l.ready = true; setTimeout(() => ch.linkState(true), 10); }, publish(sub, body) { bc.postMessage(body); return true; }, close() { l.ready = false; bc.close(); } }; bc.onmessage = (e) => ch.incoming(e.data, false); return [l]; };

export const series = (n) => (n === 4 || n === 6 ? { n, i: 0, b: [0, 0], hry: [] } : null); // série partií: kolik jich je, kolikátá se hraje, body podle toho, kdo teď vede Západ a Východ, a záznamy k odtajnění na konci
export class Wire {
  // s = { room, host, side, id, peer, out, inn, dec } (dá se uložit a po obnovení stránky pokračovat)
  constructor(s, { onPeer, onFull, onState } = {}) {
    this.s = { out: [], inn: [], dec: [], peer: null, id: LOCAL ? 'zk' + location.search.slice(-1) + newRoomId().slice(0, 5) : clientId(), side: null, ...s }; this.po = this.pi = this.pd = 0; this.wait = null; this.onPeer = onPeer; this.onFull = onFull; this.onState = onState || (() => {}); this.heard = 0; this.seals = {}; this.later = []; this.gap = this.s.seen ? Date.now() - this.s.seen : 0; // jak dlouho jsem byl pryč
    this.ch = new Channel(this.s.room, { id: this.s.id, onMessage: (m) => this.hear(m), onStatus: (st) => this.onState(st), links: LOCAL ? localLinks : null }); this.ch.connect(); this.beat = setInterval(() => this.tick(), 2500); setTimeout(() => this.pulse(), 300);
  }
  pulse() { this.ch.send({ k: 'tep', id: this.s.id, to: this.s.peer, host: this.s.host, have: this.s.inn.length, sent: this.s.out.length }); }
  push(n) { this.ch.send({ k: 'zpr', id: this.s.id, to: this.s.peer, host: this.s.host, n, b: this.s.out[n] }); }
  hear(m) {
    const s = this.s; if (!m.id || m.id === s.id || (m.to && m.to !== s.id)) return;
    if (m.k === 'gone') { if (m.id === s.peer) { this.heard = Math.min(this.heard, Date.now() - 9000); this.tick(); } return; } if (m.k === 'plno') { this.onFull?.(); return; } if (m.k !== 'tep' && m.k !== 'zpr') return;
    if (!s.peer) { if (!!m.host === !!s.host || (m.k === 'tep' && m.to && m.to !== s.id)) return; s.peer = m.id; if (s.host && !s.out.length) this.tx({ t: 'vitej', side: s.side ^ 1, mod: !!s.mod, serie: s.serie?.n || 0 }); this.pulse(); }
    if (m.id !== s.peer) { if (s.host && !m.host) this.ch.send({ k: 'plno', id: s.id, to: m.id }); return; }
    const was = this.heard; this.heard = Date.now(); if (was) this.gap = Math.max(this.gap, this.heard - was); if (this.lostNow) { this.lostNow = false; this.m?.hud?.job(null); this.m?.flash('Soupeř je zpátky na lince.'); } if (!was) this.pulse();
    if (m.k === 'tep') { if (s.host && this.onPeer && m.have > 0) { this.onPeer(); this.onPeer = null; } for (let n = m.have; n < Math.min(s.out.length, m.have + 12); n++) this.push(n); if (m.sent > s.inn.length) this.pulse(); return; }
    if (m.n === s.inn.length) { s.inn.push(m.b); this.save(); this.arrived(m.b); } else if (m.n > s.inn.length) this.pulse();
  }
  arrived(b) {
    if (b.t === 'vitej' && this.s.side === null) { this.s.side = b.side; this.s.mod = !!b.mod; this.s.serie = series(b.serie); this.save(); this.onPeer?.(); this.onPeer = null; this.pulse(); } else if (this.s.host && this.onPeer) { this.onPeer(); this.onPeer = null; }
    if (SIDEWAYS.has(b.t)) { this.aside(b); return; } if (this.wait) { const w = this.wait; this.wait = null; this.rx(w.t).then(w.ok); }
  }
  tx(b) { if (this.po < this.s.out.length) { this.po++; while (this.po < this.s.out.length && SIDEWAYS.has(this.s.out[this.po]?.t)) this.po++; return; } this.s.out.push(b); this.po++; this.save(); this.push(this.s.out.length - 1); }
  rx(t) { const L = this.s.inn; while (this.pi < L.length) { const b = L[this.pi]; if (b.t === 'odkryti' && b.t !== t) break; /* soupeř už skončil a jeho odkrytý list počká na konec partie i u mě */ this.pi++; if (b.t === t) return Promise.resolve(b); if (b.t !== 'vitej' && !SIDEWAYS.has(b.t)) console.warn('Nečekaná zpráva', b.t, 'místo', t); } if (this.m?.g.over && t !== 'odkryti') return Promise.resolve(null); this.since = Date.now(); return new Promise((ok) => { this.wait = { t, ok }; }); }
  behind() { return this.pd < this.s.dec.length || this.s.inn.slice(this.pi).some((b) => !SIDEWAYS.has(b.t) && b.t !== 'vitej' && b.t !== 'odkryti'); }
  async decide(fn) { const D = this.s.dec; if (this.pd < D.length) return D[this.pd++]; this.asked = Date.now(); const v = await fn(); this.asked = 0; this.warned = false; if (!v || v.stop) return v; v.salt = salt(); D.push(v); this.pd++; this.save(); return v; }
  save() { if (!this.done && this.m) store.set('sit11', { ...this.s, seen: Date.now(), title: 'Na dálku' }); }
  over() { this.done = true; store.del('sit11'); }
  // Další partie série: nová linka, jejíž číslo si obě strany spočítají samy, a prohozené strany
  async next_(serie) { const s = this.s, n = { room: (await seal(`serie|${s.room}|${serie.i}`)).slice(0, 12), host: !!s.host, side: s.side ^ 1, mod: !!s.mod, id: s.id, serie }; store.set('sit11', { ...n, title: 'Na dálku' }); return n; }
  close() { clearInterval(this.beat); this.ch.close(); }
  tick() {
    this.pulse(); if (!this.m || this.done) return; this.s.seen = Date.now(); this.save(); if (this.later.length && this.first && !this.behind()) this.aside(this.later.shift()); if (!this.heard) return; const away = Date.now() - this.heard;
    if (this.asked && Date.now() - this.asked > 480000 && !this.warned) { this.warned = true; this.m.flash('Přemýšlíte už osm minut. Po deseti může soupeř partii ukončit.', 'pozor', 9000); } if (away > 14000 && !this.lostNow) { this.lostNow = true; this.m.flash('Spojení se soupeřem vypadlo. Čeká se, až se vrátí.', 'pozor', 6000); }
    // Kdo se tři minuty nevrátí nebo deset minut netáhne, o partii může přijít
    const idle = this.wait ? Date.now() - this.since : 0, m = this.m; if (this.claim && !this.lostNow && idle < 600000) { this.claim = false; m.hud.job(null); }
    if (!this.claim && (away > 180000 || idle > 600000)) { this.claim = true; m.hud.job([this.first && !(this.gap > 150000 && idle < 600000) ? { t: 'Soupeř neodpovídá: ukončit výhrou', go: () => { if (!m.g.over) { this.tx({ t: 'cas' }); m.g.end('cas', this.s.side); m.stop(); } } } : { t: 'Soupeř už není na lince: zpět do krytu', go: () => { this.over(); m.app.home(); } }]); }
  }

  // ---------- co potřebuje partie ----------
  join(m) { this.m = m; this.save(); }
  // Náhodný mód: kostky na začátku hodí oba společně. Každý přidá svoje číslo a nejdřív ukáže jen jeho otisk, takže si ho nikdo nepřizpůsobí tomu druhému.
  async mix() {
    const s = this.s, me = s.side; s.los ||= salt(); this.tx({ t: 'hod', h: await seal(`hod|${s.los}`) }); const a = await this.rx('hod'); this.tx({ t: 'hod2', z: s.los }); const b = await this.rx('hod2'); if (!a || !b) return null; if (a.h !== await seal(`hod|${b.z}`)) this.fault = 'hod na začátku';
    const both = me ? [b.z, s.los] : [s.los, b.z]; return Promise.all(Array.from({ length: 14 }, async (_, i) => parseInt((await seal(`kostka|${both.join('|')}|${i}`)).slice(0, 8), 16) % 24));
  }
  async ready() { const d = this.s.dec[0]; this.tx({ t: 'rozm', h: await seal(`rozm|${d.site.join()}|${d.salt}`) }); this.first = (await this.rx('rozm'))?.h; }
  fresh() { const m = this.m, g = new Game(m.sites, m.R); for (const e of m.events) { if (e.build) { if (g.sec[e.build[0]]) g.rebuild(...e.build); else g.wait[e.build[0]] = -1; } else if (e.night) g.strike12(e.keys, e.rep); else g.act(e.m, e.live, e.rep, e.job ?? -1); } return g; }
  retreat() { this.tx({ t: 'tah', y: 1 }); } // ústup jde ve stejné řadě jako tahy
  async send(m, live, job = -1) { // můj pohyb: pošlu ho s tím, co hlásím já (činnost, a je-li u mě cizí Vůdce, tak počet dílů), a počkám na soupeřovo hlášení (zásah, počet dílů)
    const me = this.s.side, d = this.s.dec[this.pd - 1], g = this.fresh(), last = g.ph === 1, r = g.act(m, live, {}, job), b = { t: 'tah', m, r: { ...(r.heard && { heard: true }), ...(r.count && { count: r.count }) } }; if (last) b.j = await seal(`smena|${job}|${d.salt}`); if ((m >> 12 & 15) === LOAD) { b.h = await seal(`silo|${live ? 1 : 0}|${d.salt}`); (this.mySilo ||= {})[m & 63] = d; } if (shot(m)) b.z = await shotKey(d);
    this.tx(b); return (await this.rx('hlas'))?.r;
  }
  async next() { const b = await this.rx('tah'), g = this.m.g; if (!b) return null; if (b.y) return { yield: true, from: true }; if (!g.may(b.m)) { this.fault = 'neplatný tah'; g.end('podvod', this.s.side); return null; } if (b.h) this.seals[b.m & 63] = b.h; return { m: b.m, live: false, given: shot(b.m) ? { ...b.r, roll: await dice(b.z, this.s.dec[0].salt) } : b.r, from: true }; }
  report(rep) { const r = {}; for (const k of ['hit', 'count', 'roll']) if (rep[k] !== undefined) r[k] = rep[k]; this.tx({ t: 'hlas', r }); }
  async rebuilt(sq) { const d = this.s.dec[this.pd - 1]; this.tx({ t: 'stavba', h: await seal(`stavba|${sq}|${d.salt}`) }); }
  async built() { return this.rx('stavba'); }
  async keys(turn) { // oba nejdřív otisk rozhodnutí, teprve potom rozhodnutí samo
    const me = this.s.side, foe = me ^ 1, g = this.m.g, d = this.s.dec[this.pd - 1]; this.tx({ t: 'klic', h: await seal(`klic|${turn ? 1 : 0}|${d.salt}`) }); const p = await this.rx('klic'); if (!p) return null;
    const silo = {}; for (const s of g.loaded(me)) silo[s] = [!!g.sec[me].silo[s], this.mySilo?.[s]?.salt]; this.tx({ t: 'klic2', k: !!turn, s: d.salt, silo }); const q = await this.rx('klic2'); if (!q) return null;
    if (p.h !== await seal(`klic|${q.k ? 1 : 0}|${q.s}`)) this.fault = 'klíč'; for (const s of g.loaded(foe)) { const x = q.silo[s]; if (!x || this.seals[s] !== await seal(`silo|${x[0] ? 1 : 0}|${x[1]}`)) this.fault = 'obsah sila ' + name(s); }
    const hot = g.loaded(foe).filter((s) => q.silo[s]?.[0]), L = [], K = [], two = (a, b) => (me ? [b, a] : [a, b]); return { keys: two(!!turn, !!q.k), rep: { live: two(g.live(me), hot.length > 0) } };
  }
  // Po partii: oba odkryjí všechna rozhodnutí a každý si celou partii přepočítá
  async reveal() {
    const m = this.m, me = this.s.side, foe = me ^ 1; this.tx({ t: 'odkryti', dec: this.s.dec }); const b = await Promise.race([this.rx('odkryti'), new Promise((r) => setTimeout(() => r(null), this.lostNow ? 1500 : 9000))]); if (!b) return;
    try {
      const D = [...b.dec], d0 = D.shift(), mine = this.s.out.filter((x) => x.t === 'tah' && !x.y); if (this.first !== await seal(`rozm|${d0.site.join()}|${d0.salt}`)) this.fault = 'rozmístění'; const Z = zone(foe, m.R); if (d0.site.length !== 3 || !d0.site.every((s, i) => Z.includes(s) && fits(d0.site.slice(0, i), s))) this.fault ||= 'nedovolené rozmístění'; const sites = [...m.sites]; sites[foe] = d0.site; const g = new Game(sites, m.R), all = [], sent = this.s.inn.filter((x) => x.t === 'tah' && !x.y);
      for (const e of m.events) {
        const x = { ...e }; if (e.build) { if (e.build[0] === foe) { x.build = [foe, D.shift().sq]; const F = g.freeSites(foe); if (F.length ? !F.includes(x.build[1]) : x.build[1] !== -1) this.fault ||= 'nedovolená přestavba'; } g.rebuild(...x.build); } else if (e.night) { D.shift(); const r = g.strike12(e.keys, {}); if (JSON.stringify(r.live) !== JSON.stringify(e.rep.live)) this.fault ||= 'obsah sila o půlnoci'; }
        else { const my = g.turn === me ? mine.shift() : null; if (my && e.rep.roll !== undefined && e.rep.roll !== await dice(my.z, d0.salt)) this.fault ||= 'hod kostkou'; if (g.turn === foe) { const q = D.shift(), w = sent.shift(); x.live = !!q.live; x.job = q.job ?? -1; if (q.m !== e.m) this.fault ||= 'zápis tahů'; if (g.ph && w?.j !== await seal(`smena|${x.job}|${q.salt}`)) this.fault ||= 'směna'; if (w?.h && w.h !== await seal(`silo|${x.live ? 1 : 0}|${q.salt}`)) this.fault ||= 'obsah sila'; } const n = (g.t >> 1) + 1, own = g.turn === foe, r = g.act(e.m, x.live, { roll: e.rep.roll }, x.job ?? -1); if (own && !g.ph && g.did !== x.job) this.fault ||= 'směna'; for (const k of ['hit', 'heard', 'count', 'fled', 'roll', 'disarm']) if (JSON.stringify(r[k] || 0) !== JSON.stringify(e.rep[k] || 0)) this.fault ||= `hlášení v ${n}. kole`; } all.push(x);
      }
      m.sites = sites; m.events = all; const o = m.g.over; m.g = g; g.over = o; if (this.fault) { console.warn('Nesouhlasí:', this.fault); g.end('podvod', me); } this.checked = true;
    } catch (e) { console.error('Odtajnění', e); }
  }
  // ---------- mimo pořadí: vzdání a remíza ----------
  resign() { this.tx({ t: 'vzdal' }); }
  offer() { this.tx({ t: 'remiza' }); }
  async aside(b) {
    const m = this.m, g = m?.g, me = this.s.side; if (g?.over) return; if (!g || !this.first || this.behind()) { this.later.push(b); return; }
    if (b.t === 'cas') { const mine = this.gap > 150000 || (this.asked && Date.now() - this.asked > 570000); g.end(mine ? 'cas' : 'vzdal', mine ? me ^ 1 : me); m.stop(); this.wake(); return; } // výhra na čas platí, jen když jsem opravdu byl pryč nebo dlouho netáhl
    if (b.t === 'vzdal') { g.end('vzdal', this.s.side); m.stop(); this.wake(); } else if (b.t === 'ano') { g.end('dohoda'); m.stop(); this.wake(); } else if (b.t === 'ne') m.flash('Soupeř remízu odmítl.', 'pozor');
    else if (b.t === 'remiza') { if (g.fuse) { this.tx({ t: 'ne' }); return; } const r = await m.hud.form('Remíza?', 'Soupeř telefonuje a navrhuje remízu.', ['Souhlasím', 'Hrát dál'], 'telefon'); if (g.over || m.dead) return; if (r === '1') { this.tx({ t: 'ano' }); g.end('dohoda'); m.stop(); this.wake(); } else this.tx({ t: 'ne' }); }
  }
  wake() { if (this.wait) { const w = this.wait; this.wait = null; w.ok(null); } } // partie skončila, nemá smysl čekat dál
}
