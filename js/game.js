// Pravidla Studené války nad šachovou pozicí: tajné objekty, zásoby, sila, hodiny, půlnoc a konce partie.
// Každá strana má svůj tajný list (sec). Kdo ho nezná, má místo něj null a hlášení soupeře dostane zvenku (given).
import { Pos, P, N, B, R, Q, JOB, KJ, RAY, mv, CASTLE, PROMO, STRIKE, LOAD, name } from './pos.js?v=2';

export const RULES = {
  enr: 1,       // kolik obohaceného uranu potřebuje hlavice
  res: 1,       // kolik úrovní výzkumu
  fuse: 7,      // kolik odpovědí má soupeř, než odbije půlnoc
  shrink: 2,    // o kolik minut blíž začne každá další krize
  minFuse: 3,
  mix: false,   // kostky na sloupcích b, d, f, h stojí pootočené
  deep: true,   // pásmo má dvě řady (3.–4. a 5.–6.), jinak jen tu u opony
};
// Pásmo strany: dvě řady před pěšci až k oponě uprostřed desky
const ZONES = [[[24, 25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37, 38, 39]], [[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]]];
export const zone = (side, R0) => ZONES[R0.deep ? 1 : 0][side];
export const inZone = (side, s, R0) => { const r = s >> 3; return side ? r === 4 || (R0.deep && r === 5) : r === 3 || (R0.deep && r === 2); };
export const corners = (side) => (side ? [56, 63] : [0, 7]);
export const near = (a, b) => Math.abs((a & 7) - (b & 7)) <= 1 && Math.abs((a >> 3) - (b >> 3)) <= 1;
// Objekty jedné strany nesmějí ležet hned vedle sebe (rohem se dotýkat mohou); -1 = objekt, který zrovna nestojí
export const fits = (site, s) => site.every((x) => x < 0 || Math.abs((x & 7) - (s & 7)) + Math.abs((x >> 3) - (s >> 3)) > 1);
export const newSecret = (site) => ({ site: [...site], raw: 0, enr: 0, res: 0, silo: {} }); // site: důl, rafinerie, výzkum; silo[roh] = je v něm ostrá hlavice?
export const work = (S, j, R0) => { // práce na objektu j; vrací, zda vůbec něco vzniklo
  if (j === 0) { S.raw++; return true; }
  if (j === 1) { if (!S.raw) return false; S.raw--; S.enr++; return true; }
  if (S.res >= R0.res) return false; S.res++; return true;
};
export const wipe = (S, j) => { if (j === 0) S.raw = 0; else if (j === 1) S.enr = 0; else S.res = 0; };
export const SCORE = { mat: 3, uder: 3, vzdal: 3, cas: 3, podvod: 3, mir: 2, pat: 1, opakovani: 1, dohoda: 1, material: 1, zanik: 0, ruka: 0 };

export class Game {
  constructor(sites = [null, null], rules = RULES) {
    this.R = { ...RULES, ...rules }; this.pos = Pos.start(this.R.mix); this.ply = 0; this.sec = sites.map((s) => s && newSecret(s));
    this.fuse = null;      // { by, left } = běžící odpočet
    this.crises = 0; this.midnight = false; this.wait = [-1, -1]; // wait[strana] = pole zásahu, dokud si strana nepostaví objekt jinde
    this.over = null; this.log = []; this.seen = new Map(); this.quiet = 0;
  }
  get turn() { return this.pos.turn; }
  minutes() { return this.fuse ? this.fuse.left : Math.max(this.R.minFuse, this.R.fuse - this.crises * this.R.shrink); }
  loaded(side) { const p = this.pos; return corners(side).filter((s) => p.b[s] === (R | side << 3) && p.o[s]); }
  ready(side) { const s = this.sec[side]; return !!s && s.enr >= this.R.enr && s.res >= this.R.res; }     // má hotovou hlavici ve skladu
  live(side) { const s = this.sec[side]; return !!s && this.loaded(side).some((x) => s.silo[x]); }          // má ostré silo
  back(side) { const s = this.sec[side], k = this.pos.k[side]; return !!s && this.loaded(side).some((x) => s.silo[x] && !near(x, k)); } // umí odpovědět: ostré silo mimo okolí vlastního krále
  queenNear(side, s) { const b = this.pos.b, q = Q | side << 3; if (b[s] === q) return true; const j = KJ[s]; for (let i = 0; i < j.length; i++) if (b[j[i]] === q) return true; return false; }

  // ---------- co smím ----------
  chess() { return this.pos.legal(); }
  orders() { // rozkazy místo tahu: úder střelce a nabití sila (v šachu ne, nejdřív se kryje král)
    const p = this.pos, me = p.turn, out = [], b = p.b, c = me << 3; if (p.inCheck(me)) return out;
    for (let s = 0; s < 64; s++) if (b[s] === (B | c) && !p.o[s]) for (let i = 4; i < 8; i++) for (const t of RAY[s][i]) if (inZone(me ^ 1, t, this.R)) out.push(mv(s, t, STRIKE));
    for (const s of corners(me)) if (b[s] === (R | c) && !p.o[s]) out.push(mv(s, s, LOAD));
    return out;
  }

  // ---------- provedení ----------
  // live = tajná volba při nabití (ostrá, nebo maketa); given = hlášení zvenku tam, kde něčí tajný list neznám. Vrací veřejné hlášení; to stačí komukoli k přehrání partie bez tajností.
  act(m, live = false, given = {}) {
    const p = this.pos, me = p.turn, foe = me ^ 1, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, S = this.sec[me], E = this.sec[foe], rep = {};
    const t = p.b[from] & 7; this.quiet++;
    if (kind === STRIKE) {
      p.make(m); p.o[from] = 1; const h = E ? E.site.indexOf(to) : given.hit ? 9 : -1; rep.hit = h >= 0;
      if (E && h >= 0) { wipe(E, h); E.site[h] = -1; } if (rep.hit) this.wait[foe] = to;
    } else if (kind === LOAD) {
      if (S) { if (live && this.ready(me)) { S.enr -= this.R.enr; S.silo[from] = true; } else S.silo[from] = false; }
      p.make(m); p.o[from] = 1; if (!this.fuse) this.fuse = { by: me, left: this.minutes() };
    } else {
      const cap = p.b[to]; if (cap) this.quiet = 0;
      if (cap === (R | foe << 3) && p.o[to]) { rep.booty = E ? !!E.silo[to] : !!given.booty; if (E) delete E.silo[to]; } // sebrané silo ukáže obsah
      p.make(m); if (t === R) { p.o[to] = 0; if (S) delete S.silo[from]; } // věž, která opustí silo, ho vyprázdní; hodiny se tím nezkrátí, to umí jen půlnoc
      if (kind === CASTLE) { p.o[to > from ? to - 1 : to + 1] = 0; if (S) delete S.silo[to > from ? to + 1 : to - 2]; }
      if (t === P && kind !== PROMO) {
        if (S) { const j = JOB[p.o[to]]; if (S.site[j] === to && work(S, j, this.R) && this.queenNear(foe, to)) rep.heard = true; } else if (given.heard) rep.heard = true;
      } else if (t === N && inZone(foe, to, this.R)) rep.spot = E ? E.site.includes(to) : !!given.spot;
    }
    for (const i of [0, 1]) { const q = this.loaded(i).filter((s) => this.queenNear(i ^ 1, s)); if (q.length) rep['see' + i] = this.sec[i] ? q.some((s) => this.sec[i].silo[s]) : !!given['see' + i]; } // dáma u nabitého sila vidí dovnitř
    this.log.push({ m, rep }); this.ply++;
    if (this.fuse) { if (me !== this.fuse.by) this.fuse.left--; if (!this.loaded(0).length && !this.loaded(1).length) this.fuse = null; }
    this.judge(rep, given);
    if (!this.over && this.fuse && this.fuse.left <= 0) this.midnight = true;
    return rep;
  }
  // Po zásahu si majitel tajně postaví objekt na jiném poli
  rebuild(side, sq) { const S = this.sec[side]; if (S) S.site[S.site.indexOf(-1)] = sq; this.wait[side] = -1; }
  freeSites(side) { const S = this.sec[side]; return zone(side, this.R).filter((s) => s !== this.wait[side] && fits(S.site, s)); }

  // Půlnoc: turn = [otočil Západ klíčem?, otočil Východ?]; given.live / given.back pro neznámé strany
  strike12(turn, given = {}) {
    const live = [0, 1].map((i) => (this.sec[i] ? this.live(i) : !!(given.live && given.live[i]))), back = [0, 1].map((i) => (this.sec[i] ? this.back(i) : !!(given.back && given.back[i])));
    const fire = [live[0] && turn[0], live[1] && turn[1]], rep = { night: true, live, back, fire, had: [this.loaded(0).length > 0, this.loaded(1).length > 0] };
    this.midnight = false; this.log.push({ m: -1, rep });
    if (fire[0] && fire[1]) this.end('zanik');
    else if (fire[0] || fire[1]) { const a = fire[0] ? 0 : 1; if (back[a ^ 1]) this.end('zanik', a); else this.end('uder', a); }
    else if (live[0] && live[1]) this.end('mir');
    else { // krize pominula: sila se otevřou a vyprázdní, ostrá hlavice se rozebere
      for (const i of [0, 1]) { for (const s of this.loaded(i)) this.pos.o[s] = 0; if (this.sec[i]) this.sec[i].silo = {}; }
      this.fuse = null; this.crises++;
    }
    return rep;
  }
  judge(rep, given) {
    const p = this.pos, me = p.turn;
    if (!this.chess().length) {
      if (p.inCheck(me)) { rep.hand = this.sec[me] ? this.back(me) : !!given.hand; this.end(rep.hand ? 'ruka' : 'mat', me ^ 1); return; }
      if (!this.orders().length) { this.end('pat'); return; }
    }
    const k = p.look(), n = (this.seen.get(k) || 0) + 1; this.seen.set(k, n);
    if (n >= 3 && !this.fuse) this.end('opakovani'); else if (this.quiet >= 100 && !this.fuse) this.end('material');
  }
  end(kind, by = 0) { const v = SCORE[kind]; this.over = { kind, by, score: v === 3 ? (by === 0 ? [3, 0] : [0, 3]) : [v, v] }; }
}
export const notate = (g, m) => { // krátký zápis pro výpisy
  const k = m >> 12 & 15, f = m & 63, t = m >> 6 & 63, p = g.pos.b[f] & 7;
  return k === STRIKE ? `S${name(f)}*${name(t)}` : k === LOAD ? `${name(f)}^` : k === CASTLE ? (t > f ? 'O-O' : 'O-O-O') : ' JSVDK'[p - 1].trim() + name(f) + (g.pos.b[t] ? 'x' : '-') + name(t) + (k === PROMO ? '=' + ' PJSVDK'[m >> 16] : '');
};
