// Počítačový velitel. Vidí jen to, co by viděl člověk na jeho místě: desku, veřejná hlášení a vlastní tajný list.
// Skládá tři pohledy: šachy (alfa-beta), zbrojení (kolik tahů chybí k hlavici) a úsudek o soupeři (belief.js).
import { P, N, B, R, Q, K, JOB, ROLL, ROLL2, STEP, BACK, RIGHT, LEFT, FWD, CASTLE, PROMO, STRIKE, LOAD, MINE, REF, LAB, Pos } from './pos.js?v=1';
import { RULES, zone, inZone, corners, near, work, fits } from './game.js?v=1';
import { Belief, TUNE } from './belief.js?v=1';

// ---------- vzdálenost kostky k práci ----------
const ST = 64 * 24;
export const FAR = []; // FAR[objekt][pole objektu − 16][pole kostky * 24 + orientace] = nejméně tahů do příchodu na objekt správným znakem nahoru (z pohledu Západu)
{
  const next = Array.from({ length: ST }, () => []), prev = Array.from({ length: ST }, () => []);
  for (let s = 8; s < 56; s++) for (let o = 0; o < 24; o++) {
    const a = s * 24 + o, add = (to, w) => { next[a].push(to * 24 + w); prev[to * 24 + w].push(a); };
    for (let d = 0; d < 4; d++) { if (d === RIGHT && (s & 7) === 7 || d === LEFT && !(s & 7)) continue; const to = s + STEP[0][d]; if (to >= 8 && to < 56) add(to, ROLL[o * 4 + d]); }
    if (s < 16) add(s + 16, ROLL2[o]);
  }
  for (let i = 0; i < 3; i++) FAR.push(Array.from({ length: 16 }, (_, f) => {
    const d = new Uint8Array(ST).fill(99), q = []; for (let o = 0; o < 24; o++) if (JOB[o] === i) { d[(16 + f) * 24 + o] = 0; q.push((16 + f) * 24 + o); }
    for (let k = 0; k < q.length; k++) for (const a of prev[q[k]]) if (d[a] === 99) { d[a] = d[q[k]] + 1; q.push(a); }
    const out = new Uint8Array(ST).fill(99); for (let a = 0; a < ST; a++) for (const b of next[a]) if (d[b] + 1 < out[a]) out[a] = d[b] + 1;
    return out;
  }));
}
const own = (side, s) => (side ? 63 - s : s);
export const dice = (p, side) => { const o = [], c = P | side << 3; for (let s = 0; s < 64; s++) if (p.b[s] === c) o.push(own(side, s) * 24 + p.o[s]); return o; };

// Kolik vlastních tahů chybí do hotové hlavice (bez nabití); X = { site: [důl, rafinerie, výzkum], raw, enr, res }, b = deska (kdo stojí na objektu, ten překáží)
const A = [new Uint8Array(16), new Uint8Array(16), new Uint8Array(16)];
export function tempi(D, side, X, R0, b = null) {
  const nV = Math.max(0, R0.res - X.res), nO = Math.max(0, R0.enr - X.enr), nU = Math.max(0, nO - X.raw), n = D.length, need = [nU, nO, nV], use = [];
  if (!nV && !nO) return 0; if (!n) return 60;
  let T = 0;
  for (let i = 0; i < 3; i++) {
    if (!need[i]) continue; use.push(i); T += 2 * (need[i] - 1); const at = X.site[i], a = A[i];
    if (at >= 0) { const w = own(side, at), F = FAR[i][w - 16], on = b ? b[at] : 0, pen = !on ? 0 : on === (P | side << 3) ? 1 : on >> 3 === side ? 1 : 2; for (let k = 0; k < n; k++) a[k] = F[D[k]] + (pen && (D[k] / 24 | 0) !== w ? pen : 0); }
    else for (let k = 0; k < n; k++) { let x = 0; const f0 = R0.deep ? 0 : 8; for (let f = f0; f < 16; f++) x += Math.min(12, FAR[i][f][D[k]]); a[k] = x / (16 - f0); }
  }
  // každé práci jiná kostka, nejlevnější přiřazení; tatáž kostka smí po dolu rovnou do rafinerie
  let best = 99; const [i, j, l] = use;
  const u = X.site[0], v = X.site[1], hop = use[0] === 0 && use[1] === 1 && u >= 0 && v >= 0 ? Math.abs((u & 7) - (v & 7)) + Math.abs((u >> 3) - (v >> 3)) : 99, chain = u >> 3 === v >> 3 && hop & 1 ? hop : hop + 2;
  for (let x = 0; x < n; x++) {
    const a = A[i][x]; if (a >= best) continue; if (use.length === 1) { best = a; continue; }
    for (let y = 0; y < n; y++) {
      const b = a + (y === x ? (hop < 9 ? chain : 99) : A[j][y]); if (b >= best) continue; if (use.length === 2) { best = b; continue; }
      for (let z = 0; z < n; z++) if (z !== x && z !== y) { const c = b + A[l][z]; if (c < best) best = c; }
    }
  }
  return T + Math.min(best, 40);
}

// ---------- šachové ohodnocení ----------
const VAL = [0, 95, 320, 325, 490, 920, 0];
const mir = (a) => { const o = new Int8Array(64); for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) o[r * 8 + f] = a[r][f < 4 ? f : 7 - f]; return o; };
const T_N = mir([[-45, -28, -20, -18], [-26, -8, 2, 6], [-14, 6, 14, 18], [-8, 10, 20, 26], [-4, 14, 24, 30], [-6, 12, 20, 24], [-20, -4, 6, 8], [-46, -24, -14, -10]]);
const T_B = mir([[-14, -8, -10, -6], [0, 12, 4, 6], [4, 10, 12, 10], [4, 10, 14, 18], [4, 12, 14, 18], [2, 8, 10, 12], [-6, 4, 2, 4], [-12, -8, -6, -4]]);
const T_R = mir([[-2, 0, 6, 10], [-8, -2, 0, 4], [-6, 0, 2, 4], [-6, 0, 2, 4], [-4, 0, 4, 6], [0, 4, 6, 8], [12, 16, 18, 18], [6, 8, 8, 10]]);
const T_Q = mir([[-12, -6, -4, 0], [-6, 0, 4, 4], [-4, 4, 5, 5], [-2, 4, 7, 8], [-2, 4, 8, 10], [-2, 4, 6, 8], [-6, 0, 4, 4], [-10, -4, -2, 0]]);
const T_K = mir([[24, 32, 8, 0], [14, 10, -8, -14], [-12, -20, -26, -32], [-30, -36, -44, -50], [-40, -46, -54, -60], [-50, -56, -60, -66], [-60, -60, -66, -70], [-70, -70, -76, -80]]);
const T_P = mir([[0, 0, 0, 0], [0, 0, -4, -8], [0, 2, 4, 6], [2, 4, 8, 12], [6, 8, 14, 18], [22, 24, 28, 30], [60, 62, 66, 66], [0, 0, 0, 0]]);
const TAB = [null, T_P, T_N, T_B, T_R, T_Q, T_K];

const MATE = 9000;
export class Search {
  constructor(pos) { this.p = pos; this.extra = new Int16Array(64); this.mate = [MATE, MATE]; this.nodes = 0; this.kill = new Int32Array(64); this.hist = new Int32Array(4096); this.stop = Infinity; }
  eval() {
    const b = this.p.b, o = this.p.o; let v = 0;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p) continue; const t = p & 7, w = p < 8, i = w ? s : 63 - s; let x = VAL[t] + TAB[t][i];
      if (t === B) { if (o[s]) x -= 25; } else if (t === R) x += this.extra[s];
      v += w ? x : -x;
    }
    return (this.p.turn ? -v : v) + 8;
  }
  order(list, tt) {
    const b = this.p.b, sc = list.map((m) => { const c = b[m >> 6 & 63]; return m === tt ? 1e9 : c ? 1e6 + VAL[c & 7] * 16 - VAL[b[m & 63] & 7] : (m >> 12 & 15) === PROMO ? 9e5 + (m >> 16) : m === this.kill[this.d] ? 8e5 : this.hist[m & 4095]; });
    const ix = list.map((_, i) => i).sort((x, y) => sc[y] - sc[x]); return ix.map((i) => list[i]);
  }
  quiet(al, be, d = 0) {
    this.nodes++; const st = this.eval(); if (st >= be) return st; if (st > al) al = st; if (d > 7) return st;
    const p = this.p, me = p.turn; let best = st;
    for (const m of this.order(p.gen([], true))) {
      const c = p.b[m >> 6 & 63]; if (c && st + VAL[c & 7] + 160 < al && (m >> 12 & 15) !== PROMO) continue;
      p.make(m); if (p.attacked(p.k[me], me ^ 1)) { p.undo(); continue; }
      const v = -this.quiet(-be, -al, d + 1); p.undo();
      if (v > best) { best = v; if (v > al) al = v; if (v >= be) break; }
    }
    return best;
  }
  go(depth, al, be, ply = 1) {
    const p = this.p, me = p.turn, chk = p.attacked(p.k[me], me ^ 1);
    if (chk && ply < 12) depth++;
    if (depth <= 0) return this.quiet(al, be);
    if ((++this.nodes & 1023) === 0 && performance.now() > this.stop) this.out = true; if (this.out) return 0;
    this.d = ply; let best = -1e9, n = 0;
    for (const m of this.order(p.gen())) {
      p.make(m); if (p.attacked(p.k[me], me ^ 1)) { p.undo(); continue; }
      n++; let v;
      if (n > 5 && depth > 1 && !chk && !p.b[m >> 6 & 63]) { v = -this.go(depth - 2, -al - 1, -al, ply + 1); if (v > al) v = -this.go(depth - 1, -be, -al, ply + 1); } else v = -this.go(depth - 1, -be, -al, ply + 1);
      this.d = ply; p.undo(); if (this.out) return 0;
      if (v > best) { best = v; if (v > al) al = v; if (v >= be) { if (!p.b[m >> 6 & 63]) { this.kill[ply] = m; this.hist[m & 4095] += depth * depth; } break; } }
    }
    return n ? best : chk ? -this.mate[me] + ply * 10 : 0;
  }
}

// ---------- povahy ----------
export const STYLES = {
  vyvazeny: { econ: 1, bluff: 0, info: 1, risk: 0 },
  sachista: { econ: 0.3, bluff: 0, info: 0.5, risk: 0 },      // hraje hlavně šachy
  zbrojar: { econ: 2, bluff: 0, info: 0.4, risk: 0.1 },       // závod o bombu
  blafar: { econ: 0.7, bluff: 1, info: 0.8, risk: 0.1 },      // nabíjí i naprázdno
  holubice: { econ: 1.2, bluff: 0, info: 1, risk: -0.5 },     // o půlnoci raději nechá klíč být
  hazarder: { econ: 1, bluff: 0.4, info: 0.6, risk: 0.6 },    // o půlnoci raději otočí
};
const cpOf = (pts) => { const x = Math.min(2.95, Math.max(0.05, pts)); return 500 * Math.log10(x / (3 - x)); };
const mine = (slack) => (slack < 0 ? 0.03 : slack === 0 ? 0.7 : slack === 1 ? 0.84 : 0.94);                 // stihnu to já, když na tom budu dělat
const his = (slack, T) => (T === 0 ? 0.97 : slack < 0 ? 0.02 : Math.min(0.85, 0.4 + 0.12 * slack));          // stihne to soupeř?

export class Brain {
  constructor(side, style = STYLES.vyvazeny, { depth = 2, noise = 12, rules, rnd = Math.random, time = 0 } = {}) {
    this.side = side; this.st = style; this.depth = depth; this.noise = noise; this.rnd = rnd; this.time = time; this.R = { ...RULES, ...rules };
    const D = [0, 1].map((i) => dice(Pos.start(this.R.mix), i)), ease = (i) => (site) => tempi(D[i], i, { site, raw: 0, enr: 0, res: 0 }, this.R);
    this.foe = new Belief(side ^ 1, this.R, ease(side ^ 1)); this.me = new Belief(side, this.R, ease(side)); this.last = 0; this.n = 0;
  }
  // Tajné rozmístění: spíš pohodlné, ale pokaždé jiné
  static layout(side, rnd = Math.random, rules = RULES) {
    const D = dice(Pos.start(rules.mix), side), Z = zone(side, rules), all = []; let z = 0;
    for (const a of Z) for (const b of Z) if (fits([a], b)) for (const c of Z) if (fits([a, b], c)) { const site = [a, b, c], w = Math.exp(-tempi(D, side, { site, raw: 0, enr: 0, res: 0 }, { enr: 1, res: 1, deep: rules.deep }) / 1.5); z += w; all.push([z, site]); }
    const r = rnd() * z; return all.find((x) => x[0] >= r)[1];
  }
  sync(log) { while (this.n < log.length) { const { m, rep } = log[this.n++]; this.foe.see(m, rep); this.me.see(m, rep); } }

  // Kam po zásahu přestavět objekt
  rebuild(g) {
    this.sync(g.log); const S = g.sec[this.side], j = S.site.indexOf(-1), D = dice(g.pos, this.side), b = g.pos.b; let best = -1e9, at = -1; const col = [0, 0];
    for (let s = 0; s < 64; s++) if (b[s] === (B | (this.side ^ 1) << 3)) col[(s ^ s >> 3) & 1] = 1;
    for (const s of g.freeSites(this.side)) { const site = [...S.site]; site[j] = s; const v = -tempi(D, this.side, { ...S, site }, this.R) * 10 - col[(s ^ s >> 3) & 1] * 12 + this.rnd() * 14; if (v > best) { best = v; at = s; } }
    return at;
  }
  // Půlnoc: otočit klíčem?
  midnight(g) {
    this.sync(g.log); const me = this.side, foe = me ^ 1; if (!g.live(me)) return false;
    if (g.loaded(foe).every((s) => near(s, g.pos.k[foe]))) return true; // nemá čím odpovědět
    const C = corners(foe), q = this.q = this.foe.sum((h) => (C.some((s, c) => h.l[c] && !near(s, g.pos.k[foe])) ? 1 : 0)); return 3 * (1 - q) + this.st.risk > q * 2 * 0.85 + (1 - q) * 1.35;
  }

  choose(g) { // vrací { m, live, score }
    this.sync(g.log);
    const p = g.pos, me = this.side, foe = me ^ 1, S = g.sec[me], st = this.st, R0 = g.R, CM = corners(me), CF = corners(foe), Bf = this.foe, Bm = this.me;
    const D = dice(p, me), DF = dice(p, foe), T0 = tempi(D, me, S, R0, p.b), myL = g.loaded(me), foL = g.loaded(foe), freeM = CM.filter((s) => p.b[s] === (R | me << 3) && !p.o[s]).length, freeF = CF.filter((s) => p.b[s] === (R | foe << 3) && !p.o[s]).length;
    const pick = (H, n) => { // rovnoměrný výběr n možností podle vah
      if (H.length <= n) return H.map((h) => ({ ...h })); const out = []; let c = 0, x = this.rnd() / n; for (const h of H) { c += h.w; let k = 0; while (x < c) { k++; x += 1 / n; } if (k) out.push({ ...h, w: k / n }); } return out; };
    const top = pick(Bf.H, 50); for (const h of top) h.T = tempi(DF, foe, h, R0, p.b);
    const fuse = g.fuse, left = fuse ? fuse.left : 0, mLeft = fuse ? left - 1 : 0, fLeft = fuse ? (fuse.by === me ? left : left - 1) : 0; // kolik tahů zbývá po tom, co teď zahraju
    const foeAt = (H, lf) => { let x = 0; for (const h of H) x += h.w * (h.l[0] || h.l[1] ? 0.97 : freeF ? his(lf - h.T - 1, 1) : 0); return x; };
    const PF0 = foeAt(top, fLeft), pNow = Bf.pLive(), foeBack = foL.some((s) => !near(s, p.k[foe])) || !foL.length;
    const trust = (hot) => hot / (hot + (1 - hot) * TUNE.bluff + 1e-9), qNow = Bm.pLive(), qLoad = trust(Bm.pHot()); // nakolik mi soupeř věří, že mám ostrou
    // co čekám od půlnoci (v bodech): o = { live: mám ostré silo, any: mám nabito, free: volné rohy, T: chybějící tahy, ml: moje zbývající tahy, PF, back, q }
    const night = (o) => {
      const pm = o.live ? 0.97 : o.free ? mine(o.ml - o.T - 1) : 0, r = foeBack ? o.PF : 0, win = Math.max(3 * (1 - r), o.PF * 1.7 + (1 - o.PF) * 1.35);
      const det = o.any || (o.free && o.ml > 0), call = det ? Math.min(1, Math.max(0.05, (0.62 - o.q) / 0.3)) : 1, lose = o.PF * (1 - call) * 1.35 + (1 - o.PF) * 1.5;
      return cpOf(pm * (o.back ? win : 3 * (1 - o.PF) + 0.1) + (1 - pm) * lose);
    };
    const pot = (T) => st.econ * 36 * Math.max(0, 12 - T), backOf = (L, k) => !L.length || L.some((s) => !near(s, k));
    const sv = (T, L, k, free, PF = PF0) => { const live = L.some((s) => S.silo[s]); return pot(live ? 0 : T + 1) * (live || free ? 1 : 0.2) + (fuse ? night({ live, any: L.length > 0, free, T, ml: mLeft, PF, back: backOf(L, k), q: Math.max(qNow, free ? qLoad : 0) }) : 0); };
    const base = sv(T0, myL, p.k[me], freeM);

    const se = new Search(p.clone()); if (this.time) se.stop = performance.now() + this.time;
    for (const s of myL) se.extra[s] = S.silo[s] ? 420 : 90; CF.forEach((s, c) => { if (foL.includes(s)) se.extra[s] = 60 + 420 * Bf.pLive(c); });
    se.mate[foe] = foeBack && foL.length ? MATE * (1 - 1.35 * pNow) : MATE; se.mate[me] = g.back(me) ? MATE * 0.8 : MATE;

    const cand = [], add = (m, strat, live = false) => cand.push({ m, strat, live });
    const bits = (fn) => { let a = 0; for (const h of top) if (fn(h)) a += h.w; return a <= 0.001 || a >= 0.999 ? 0 : -a * Math.log2(a) - (1 - a) * Math.log2(1 - a); };
    const armed = [0, 0]; for (let s = 0; s < 64; s++) if (p.b[s] === (B | me << 3) && !p.o[s]) armed[(s ^ s >> 3) & 1]++;
    for (const m of g.chess()) {
      const from = m & 63, to = m >> 6 & 63, k = m >> 12 & 15, t = p.b[from] & 7; let v = 0, T1 = T0, L1 = myL, k1 = p.k[me], f1 = freeM;
      { // stav zbrojení po tahu: kostky jinde, práce hotová, pole uvolněná nebo zastavěná
        const q = se.p; q.make(m); let X1 = S;
        if (t === P && k !== PROMO) { const j = JOB[q.o[to]]; if (S.site[j] === to) { X1 = { ...S }; if (work(X1, j, R0) && g.queenNear(foe, to)) v -= 18 * st.info; } }
        T1 = tempi(t === P ? dice(q, me) : D, me, X1, R0, q.b); q.undo();
      }
      if (t === N && inZone(foe, to, R0)) v += 16 * st.info * bits((h) => h.site.includes(to)) * (armed[(to ^ to >> 3) & 1] ? 1.6 : 1);
      const gone = k === CASTLE ? (to > from ? to + 1 : to - 2) : t === R && CM.includes(from) ? from : -1; if (gone >= 0) { if (myL.includes(gone)) L1 = myL.filter((s) => s !== gone); else f1--; } if (t === R && CM.includes(to)) f1++; if (t === K) k1 = to;
      v += sv(T1, L1, k1, f1) - base;
      if (t === Q && foL.some((s) => near(s, to)) && pNow > 0.02 && pNow < 0.98) v += 45 * st.info;
      if (this.last && from === (this.last >> 6 & 63) && to === (this.last & 63)) v -= 16;
      add(m, v);
    }
    for (const m of g.orders()) {
      const to = m >> 6 & 63;
      if ((m >> 12 & 15) === STRIKE) {
        let hit = 0, dT = 0; const H2 = top.map((h) => { const j = h.site.indexOf(to); if (j < 0) return h; hit += h.w; const site = [...h.site]; site[j] = -1; const h2 = { ...h, site, l: h.l, raw: j === 0 ? 0 : h.raw, enr: j === 1 ? 0 : h.enr, res: j === 2 ? 0 : h.res }; h2.T = tempi(DF, foe, h2, R0, p.b); dT += h.w * Math.max(0, h2.T - h.T); return h2; });
        add(m, dT * 30 * st.info + (fuse ? sv(T0, myL, p.k[me], freeM, foeAt(H2, fLeft)) - base : 0) - 30);
      } else { // nabití: ostrá, nebo maketa
        const lf = fuse ? fLeft : g.minutes(), ml = fuse ? mLeft : g.minutes() - 1, L1 = [...myL, m & 63], PF = foeAt(top, lf), back = backOf(L1, p.k[me]), had = g.live(me);
        if (g.ready(me)) add(m, pot(0) + night({ live: true, any: true, free: freeM - 1, T: 9, ml, PF, back, q: 1 }) - base, true);
        else add(m, pot(had ? 0 : T0 + 1) * (freeM > 1 || had ? 1 : 0.5) + night({ live: had, any: true, free: freeM - 1, T: T0, ml, PF, back, q: Math.max(qNow, qLoad) }) - base - 20 + st.bluff * (40 + 160 * qLoad));
      }
    }
    // šachy rozhodnou mezi kandidáty
    for (const c of cand) { c.r = (this.rnd() - 0.5) * 2 * this.noise; c.pre = c.strat + (p.b[c.m >> 6 & 63] && (c.m >> 12 & 15) < STRIKE ? VAL[p.b[c.m >> 6 & 63] & 7] / 4 : 0); }
    cand.sort((a, b) => b.pre - a.pre);
    let best = null;
    for (let d = this.time ? 1 : this.depth; d <= this.depth; d++) {
      let top1 = null; if (best) { cand.splice(cand.indexOf(best), 1); cand.unshift(best); }
      for (const c of cand) {
        const al = top1 ? top1.v - c.strat - c.r : -1e8; se.p.make(c.m); if ((c.m >> 12 & 15) >= STRIKE) se.nodes++; let v = -se.go(d - 1, -1e8, -al, 1); se.p.undo(); if (se.out) break; v += c.strat + c.r;
        c.v = v; if (!top1 || v > top1.v) top1 = c;
      }
      if (se.out && best) break; best = top1;
    }
    this.last = best.m; this.nodes = se.nodes;
    return { m: best.m, live: best.live, score: best.v };
  }
}
