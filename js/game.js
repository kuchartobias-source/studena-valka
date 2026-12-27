// Pravidla Studené války nad šachovou pozicí: tajné objekty, zásoby, sila, hodiny, půlnoc a konce partie.
// Každá strana má svůj tajný list (sec). Kdo ho nezná, má místo něj null a hlášení soupeře dostane zvenku (given).
import { Pos, P, N, B, R, Q, K, JOB, KJ, RAY, mv, cheb, half, STRIKE, LOAD, TURN, PASS, name } from './pos.js?v=5';

export const RULES = {
  enr: 1,          // kolik obohaceného uranu potřebuje hlavice
  res: 1,          // kolik úrovní výzkumu
  range: 3,        // dosah sila na všechny strany
  far: 2,          // kolikátý dokončený výzkum prodlouží dosah sil o jedno pole (0 = žádný)
  fuse: 3,         // kolik tahů po sobě má soupeř, než odbije půlnoc
  keep: true,      // vrátí se ostrá hlavice po útěku krále do skladu?
  face: 3,         // kolik vyhraných krizí rozhodne partii
  cap: 'homelone', // koho jde vyhostit
  still: true,     // v krizi kostky stojí a rakety střelců mlčí
  quiet: 100,      // tolik tahů bez krize znamená remízu
};
// Pásmo strany: dvě řady před pěšci až k oponě uprostřed desky
const ZONES = [[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]];
export const zone = (side) => ZONES[side];
export const inZone = (side, s) => { const r = s >> 3; return side ? r === 4 || r === 5 : r === 2 || r === 3; };
export const near = (a, b) => Math.abs((a & 7) - (b & 7)) <= 1 && Math.abs((a >> 3) - (b >> 3)) <= 1;
// Objekty jedné strany nesmějí ležet hned vedle sebe (rohem se dotýkat mohou); -1 = objekt, který zrovna nestojí
export const fits = (site, s) => site.every((x) => x < 0 || Math.abs((x & 7) - (s & 7)) + Math.abs((x >> 3) - (s >> 3)) > 1);
export const newSecret = (site) => ({ site: [...site], raw: 0, enr: 0, res: 0, silo: {} }); // site: důl, rafinerie, výzkum; silo[pole] = je v něm ostrá hlavice?
export const work = (S, j, R0) => { // práce na objektu j; vrací, zda vůbec něco vzniklo
  if (j === 0) { S.raw++; return true; }
  if (j === 1) { if (!S.raw) return false; S.raw--; S.enr++; return true; }
  if (S.res >= Math.max(R0.res, R0.far)) return false; S.res++; return true;
};
export const wipe = (S, j) => { if (j === 0) S.raw = 0; else if (j === 1) S.enr = 0; else S.res = 0; };
export const SCORE = { uder: 3, tvar: 3, vzdal: 3, cas: 3, podvod: 3, mir: 2, opakovani: 1, dohoda: 1, klid: 1, zanik: 0 };

export class Game {
  constructor(sites = [null, null], rules = RULES) {
    this.R = { ...RULES, ...rules }; Pos.cap = this.R.cap; this.pos = Pos.start(); this.ply = 0; this.sec = sites.map((s) => s && newSecret(s));
    this.fuse = null;      // { by, left } = běžící krize: kdo nabil a kolik tahů zbývá soupeři
    this.face = [0, 0];    // kolik krizí strana vyhrála
    this.crises = 0; this.midnight = false; this.wait = [-1, -1]; // wait[strana] = pole zásahu, dokud si strana nepostaví objekt jinde
    this.over = null; this.log = []; this.seen = new Map(); this.quiet = 0;
  }
  get turn() { return this.pos.turn; }
  minutes() { return this.fuse ? this.fuse.left : 7; }
  silos(side) { const o = [], b = this.pos.b; for (let s = 0; s < 64; s++) if (b[s] === (R | side << 3)) o.push(s); return o; }
  loaded(side) { return this.silos(side).filter((s) => this.pos.o[s]); }
  reach(side) { const s = this.sec[side]; return this.R.range + (this.R.far && (!s || s.res >= this.R.far) ? 1 : 0); } // dosah sil; u cizí strany nejvyšší možný
  aims(s, side, r = this.reach(side)) { return cheb(s, this.pos.k[side ^ 1]) <= r; }                        // dosáhne silo strany side z pole s na cizího krále?
  ready(side) { const s = this.sec[side]; return !!s && s.enr >= this.R.enr && s.res >= this.R.res; }     // má hotovou hlavici ve skladu
  live(side) { const s = this.sec[side]; return !!s && this.loaded(side).some((x) => s.silo[x]); }          // má ostré silo
  queenNear(side, s) { const b = this.pos.b, q = Q | side << 3; if (b[s] === q) return true; const j = KJ[s]; for (let i = 0; i < j.length; i++) if (b[j[i]] === q) return true; return false; }
  around(side, s) { let n = 0; for (const x of this.sec[side].site) if (x >= 0 && near(x, s)) n++; return n; } // kolik objektů strany leží na poli a kolem něj

  // ---------- co smím ----------
  frozen() { return !!this.fuse && this.fuse.by === this.turn; }
  chess() { // tahy; kdo nabil, jen čeká, a soupeř v krizi hýbe jen figurami (nebo také čeká)
    if (this.frozen()) return [mv(0, 0, PASS)]; const L = this.pos.gen([], !(this.fuse && this.R.still)); if (this.fuse) L.push(mv(0, 0, PASS)); return L.filter((m) => !(this.fuse && this.R.still && (this.pos.b[m & 63] & 7) === P));
  }
  orders() { // rozkazy místo tahu: raketa střelce a nabití sila, které dosáhne na krále
    const p = this.pos, me = p.turn, out = [], b = p.b, c = me << 3; if (this.frozen()) return out;
    if (!this.fuse) for (let s = 0; s < 64; s++) if (b[s] === (B | c) && !p.o[s]) for (let i = 4; i < 8; i++) for (const t of RAY[s][i]) if (inZone(me ^ 1, t)) out.push(mv(s, t, STRIKE));
    for (const s of this.silos(me)) if (!p.o[s] && this.aims(s, me)) out.push(mv(s, s, LOAD));
    return out;
  }

  // ---------- provedení ----------
  // live = tajná volba při nabití (ostrá, nebo maketa); given = hlášení zvenku tam, kde něčí tajný list neznám. Vrací veřejné hlášení; to stačí komukoli k přehrání partie bez tajností.
  act(m, live = false, given = {}) {
    const p = this.pos, me = p.turn, foe = me ^ 1, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, S = this.sec[me], E = this.sec[foe], rep = {}, t = p.b[from] & 7; this.quiet++;
    if (kind === PASS) p.make(m);
    else if (kind === STRIKE) {
      p.make(m); p.o[from] = 1; const h = E ? E.site.indexOf(to) : given.hit ? 9 : -1; rep.hit = h >= 0;
      if (E && h >= 0) { wipe(E, h); E.site[h] = -1; } if (rep.hit) this.wait[foe] = to;
    } else if (kind === LOAD) {
      if (S) { if (live && this.ready(me)) { S.enr -= this.R.enr; S.silo = { [from]: true }; } else S.silo = { [from]: false }; }
      p.make(m); p.o[from] = 1; this.quiet = 0; const far = !!this.R.far && (S ? S.res >= this.R.far : !!given.far || !this.aims(from, me, this.R.range)); if (far) rep.far = true; // nabité silo svůj dosah ukáže
      if (!this.fuse) this.fuse = { by: me, left: this.R.fuse, range: this.R.range + (far ? 1 : 0), new: true }; else this.fuse.left = 0;
    } else {
      p.make(m);
      if (t === P) { if (S) { const j = JOB[p.o[to]]; if (S.site[j] === to && work(S, j, this.R) && this.queenNear(foe, to)) rep.heard = true; } else if (given.heard) rep.heard = true; }
      else if (t === N && half(foe, to)) rep.spot = E ? this.around(foe, to) : given.spot | 0;
    }
    for (const i of [0, 1]) { const q = this.loaded(i).filter((s) => this.queenNear(i ^ 1, s)); if (q.length) rep['see' + i] = this.sec[i] ? q.some((s) => this.sec[i].silo[s]) : !!given['see' + i]; } // dáma u nabitého sila vidí dovnitř
    this.log.push({ m, rep }); this.ply++; const f = this.fuse;
    if (f && !f.new && me !== f.by && kind !== LOAD) {
      f.left--; if (!this.loaded(f.by).some((s) => this.aims(s, f.by, f.range))) { rep.fled = true; this.calm(f.by, this.R.keep); } // král utekl z dosahu: krize končí a obsah sila zůstane tajemstvím
    }
    if (f) f.new = false; this.judge(); if (!this.over && this.fuse && this.fuse.left <= 0) this.midnight = true;
    return rep;
  }
  calm(win, keep = false) { // konec krize: sila se vyprázdní, vítěz si připíše bod; keep = ostrá hlavice se vrátí do skladu
    for (const i of [0, 1]) { const S = this.sec[i]; for (const s of this.loaded(i)) { if (S && S.silo[s] && keep) S.enr += this.R.enr; this.pos.o[s] = 0; } if (S) S.silo = {}; }
    this.fuse = null; this.midnight = false; this.crises++; if (win >= 0) this.face[win]++; if (win >= 0 && this.face[win] >= this.R.face) this.end('tvar', win);
  }
  // Po zásahu si majitel tajně postaví objekt na jiném poli
  rebuild(side, sq) { const S = this.sec[side]; if (S) S.site[S.site.indexOf(-1)] = sq; this.wait[side] = -1; }
  freeSites(side) { const S = this.sec[side]; return zone(side).filter((s) => s !== this.wait[side] && fits(S.site, s)); }

  // Půlnoc. Nabil-li jen jeden, silo se otevře: ostrá vyhrává, maketa prohrává krizi. Nabili-li oba, rozhodují klíče: turn = [otočil Západ?, otočil Východ?]
  strike12(turn = [false, false], given = {}) {
    const had = [0, 1].map((i) => this.loaded(i).length > 0), live = [0, 1].map((i) => (this.sec[i] ? this.live(i) : !!(given.live && given.live[i]))), solo = had[0] !== had[1], fire = [0, 1].map((i) => live[i] && (solo || !!turn[i])), rep = { night: true, live, fire, had, solo };
    this.midnight = false; this.log.push({ m: -1, rep }); const a = fire[0] ? 0 : 1;
    if (fire[0] || fire[1]) { if (live[a ^ 1]) this.end('zanik', a); else this.end('uder', a); }
    else if (live[0] && live[1]) this.end('mir');
    else this.calm(solo ? (had[0] ? 1 : 0) : live[0] ? 0 : live[1] ? 1 : -1);
    return rep;
  }
  judge() {
    if (this.over) return; const k = this.pos.look(), n = (this.seen.get(k) || 0) + 1; if (this.fuse) return; this.seen.set(k, n);
    if (n >= 3) this.end('opakovani'); else if (this.quiet >= this.R.quiet) this.end('klid');
  }
  end(kind, by = 0) { const v = SCORE[kind]; this.over = { kind, by, score: v === 3 ? (by === 0 ? [3, 0] : [0, 3]) : [v, v] }; }
}
export const notate = (g, m) => { // krátký zápis pro výpisy
  const k = m >> 12 & 15, f = m & 63, t = m >> 6 & 63, p = g.pos.b[f] & 7;
  return k === PASS ? '--' : k === STRIKE ? `S${name(f)}*${name(t)}` : k === LOAD ? `${name(f)}^` : k === TURN ? `${name(f)}~` : ' JSVDK'[p - 1].trim() + name(f) + (g.pos.b[t] ? 'x' : '-') + name(t);
};
