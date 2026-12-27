// Počítačový velitel. Vidí jen to, co by viděl člověk na jeho místě: desku, veřejná hlášení a vlastní tajný list.
// Skládá tři pohledy: šachy (alfa-beta), zbrojení (kolik tahů chybí k hlavici) a úsudek o soupeři (belief.js).
import { P, N, B, R, Q, K, JOB, KJ, ROLL, ROLL2, STEP, RIGHT, LEFT, FWD, STRIKE, LOAD, TURN, PASS, Pos, mv, cheb, half } from './pos.js?v=4';
import { RULES, zone, near, work, fits } from './game.js?v=4';
import { Belief, TUNE } from './belief.js?v=4';

// ---------- vzdálenost kostky k práci ----------
const ST = 64 * 24;
export const FAR = []; // FAR[objekt][pole objektu − 16][pole kostky * 24 + orientace] = nejméně tahů do příchodu na objekt správným znakem nahoru (z pohledu Západu)
{
  const next = Array.from({ length: ST }, () => []), prev = Array.from({ length: ST }, () => []);
  for (let s = 8; s < 32; s++) for (let o = 0; o < 24; o++) { // kostky žijí na 2.–4. řadě a smějí se otočit na místě
    const a = s * 24 + o, add = (to, w) => { next[a].push(to * 24 + w); prev[to * 24 + w].push(a); };
    for (let d = 0; d < 4; d++) { if (d === RIGHT && (s & 7) === 7 || d === LEFT && !(s & 7)) continue; const to = s + STEP[0][d]; if (to >= 8 && to < 32) add(to, ROLL[o * 4 + d]); }
    add(s, ROLL[o * 4 + FWD]); add(s, ROLL[o * 4 + RIGHT]);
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
    else for (let k = 0; k < n; k++) { let x = 0; for (let f = 0; f < 16; f++) x += Math.min(12, FAR[i][f][D[k]]); a[k] = x / 16; }
  }
  // každé práci jiná kostka, nejlevnější přiřazení; tatáž kostka smí po dolu rovnou do rafinerie
  let best = 99; const [i, j, l] = use;
  const u = X.site[0], v = X.site[1], hop = use[0] === 0 && use[1] === 1 && u >= 0 && v >= 0 ? Math.abs((u & 7) - (v & 7)) + Math.abs((u >> 3) - (v >> 3)) : 99, chain = u >> 3 === v >> 3 && hop & 1 ? hop : hop + 1;
  for (let x = 0; x < n; x++) {
    const a = A[i][x]; if (a >= best) continue; if (use.length === 1) { best = a; continue; }
    for (let y = 0; y < n; y++) {
      const b = a + (y === x ? (hop < 9 ? chain : 99) : A[j][y]); if (b >= best) continue; if (use.length === 2) { best = b; continue; }
      for (let z = 0; z < n; z++) if (z !== x && z !== y) { const c = b + A[l][z]; if (c < best) best = c; }
    }
  }
  return T + Math.min(best, 40);
}

// ---------- postavení figur ----------
const mir = (a) => { const o = new Int8Array(64); for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) o[r * 8 + f] = a[r][f < 4 ? f : 7 - f]; return o; };
const T_N = mir([[-18, -12, -8, -8], [-10, -2, 2, 4], [-4, 6, 8, 10], [0, 8, 12, 14], [2, 12, 18, 20], [2, 14, 20, 20], [-4, 6, 10, 10], [-14, -8, -6, -4]]);
const T_B = mir([[-4, -4, -6, -6], [0, 6, 4, 4], [2, 6, 8, 8], [2, 8, 10, 10], [0, 6, 8, 8], [0, 2, 4, 4], [-4, 0, 0, 0], [-6, -4, -4, -4]]);
const T_Q = mir([[-8, -4, -2, 0], [-4, 2, 4, 4], [0, 4, 6, 6], [2, 6, 10, 12], [2, 6, 12, 14], [0, 4, 8, 8], [-4, 0, 2, 2], [-8, -4, -4, -4]]);
const T_K = mir([[-10, -8, -4, 0], [-8, -4, 0, 4], [-8, -4, -2, 0], [-20, -16, -14, -12], [-40, -36, -34, -32], [-60, -56, -54, -52], [-80, -76, -74, -72], [-90, -90, -90, -90]]);
const TAB = [null, null, T_N, T_B, null, T_Q, T_K];

export class Search {
  constructor(pos, R0) { this.p = pos; this.R = R0; this.hot = [0, 0]; this.rng = [R0.range, R0.range]; this.nodes = 0; this.kill = new Int32Array(64); this.hist = new Int32Array(4096); this.stop = Infinity; }
  // Kolik tahů potřebuje král strany side, aby utekl silu na poli s
  flee(side, s, max = this.R.fuse, r = this.rng[side ^ 1]) { return this.p.path(this.p.k[side], (t) => cheb(t, s) > r, max); }
  eval() { // z pohledu toho, kdo je na tahu
    const b = this.p.b, o = this.p.o, tn = this.p.turn; let v = 0; const near1 = [99, 99], near2 = [99, 99];
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p) continue; const t = p & 7; if (t === P) continue; const c = p >> 3, i = c ? 63 - s : s; let x = TAB[t] ? TAB[t][i] : 0;
      if (t === B) { if (o[s]) x -= 12; } else if (t === R) {
        const d = Math.max(0, cheb(s, this.p.k[c ^ 1]) - this.rng[c]); if (d < near1[c]) { near2[c] = near1[c]; near1[c] = d; } else if (d < near2[c]) near2[c] = d;
        if (!half(c, s) && this.p.expel(s, c ^ 1) && this.p.attacked(s, c ^ 1)) x -= tn === c ? 8 : 30;
        else if (!d) { const h = this.hot[c]; x += this.flee(c ^ 1, s)[0] > this.R.fuse ? 40 + 280 * h : 24 + 80 * h; if (tn === c) x += 24 * h; }
      } else if (t === K) { const j = KJ[s]; let n = 0; for (let q = 0; q < j.length; q++) if (!b[j[q]]) n++; x += Math.min(n, 4) * 5; }
      if (c !== tn && t !== R && t !== K && !half(c, s) && this.p.expel(s, tn) && this.p.attacked(s, tn)) x -= 12;
      v += c ? -x : x;
    }
    for (const c of [0, 1]) v += (c ? 1 : -1) * (Math.min(6, near1[c]) * (22 + 10 * this.hot[c]) + Math.min(6, near2[c]) * 6);
    return tn ? -v : v;
  }
  go(depth, al, be, ply = 1) {
    if (depth <= 0) { this.nodes++; return this.eval(); } if ((++this.nodes & 511) === 0 && performance.now() > this.stop) this.out = true; if (this.out) return 0;
    const p = this.p, L = p.gen([], false), b = p.b, sc = new Map(L.map((m) => [m, b[m >> 6 & 63] ? 1e6 : m === this.kill[ply] ? 8e5 : (b[m & 63] & 7) === R ? 500 + this.hist[m & 4095] : this.hist[m & 4095]])); L.sort((x, y) => sc.get(y) - sc.get(x)); let best = this.eval() - 6; if (best > al) al = best; if (best >= be) return best; // místo tahu figurou se dá hýbat kostkou
    for (const m of L) { p.make(m); const v = -this.go(depth - 1, -be, -al, ply + 1); p.undo(); if (this.out) return 0; if (v > best) { best = v; if (v > al) al = v; if (v >= be) { this.kill[ply] = m; this.hist[m & 4095] += depth * depth; break; } } }
    return best;
  }
}

// ---------- povahy ----------
export const STYLES = { // econ = zbrojení, bluff = chuť blafovat, info = průzkum, risk = klíč, nerv = kdy neustoupit
  vyvazeny: { econ: 1, bluff: 0, info: 1, risk: 0, nerv: 0 },
  sachista: { econ: 0.7, bluff: -0.1, info: 0.6, risk: 0, nerv: 0 },     // hlavně hýbe figurami
  zbrojar: { econ: 1.5, bluff: -0.1, info: 0.5, risk: 0.1, nerv: 0 },    // závod o bombu
  blafar: { econ: 0.8, bluff: 0.25, info: 0.8, risk: 0.1, nerv: 0.05 },  // nabíjí i naprázdno
  holubice: { econ: 1.1, bluff: -0.12, info: 1, risk: -0.4, nerv: -0.15 }, // raději ustoupí
  hazarder: { econ: 1, bluff: 0.1, info: 0.6, risk: 0.5, nerv: 0.18 },   // neustoupí
};
// Hodnota stavu krizí a : b, hraje-li se do F (jako kdyby další byla padesát na padesát)
export const val = (a, b, F) => { if (a >= F) return 1; if (b >= F) return -1; return (val(a + 1, b, F) + val(a, b + 1, F)) / 2; };
const ZANIK = -0.6, MIR = 0.4, sig = (x) => 1 / (1 + Math.exp(-x));

export class Brain {
  constructor(side, style = STYLES.vyvazeny, { depth = 2, noise = 8, rules, rnd = Math.random, time = 0 } = {}) {
    this.side = side; this.st = style; this.depth = depth; this.noise = noise; this.rnd = rnd; this.time = time; this.R = { ...RULES, ...rules };
    const D = [0, 1].map((i) => dice(Pos.start(), i)), ease = (i) => (site) => tempi(D[i], i, { site, raw: 0, enr: 0, res: 0 }, this.R);
    this.foe = new Belief(side ^ 1, this.R, ease(side ^ 1)); this.me = new Belief(side, this.R, ease(side)); this.last = 0; this.n = 0;
  }
  // Tajné rozmístění: spíš pohodlné, ale pokaždé jiné
  static layout(side, rnd = Math.random) {
    const D = dice(Pos.start(), side), Z = zone(side), all = []; let z = 0;
    for (const a of Z) for (const b of Z) if (fits([a], b)) for (const c of Z) if (fits([a, b], c)) { const site = [a, b, c], w = Math.exp(-tempi(D, side, { site, raw: 0, enr: 0, res: 0 }, { enr: 1, res: 1 }) / 1.2); z += w; all.push([z, site]); }
    const r = rnd() * z; return all.find((x) => x[0] >= r)[1];
  }
  sync(log) { while (this.n < log.length) { const { m, rep } = log[this.n++]; this.foe.see(m, rep); this.me.see(m, rep); } }

  // Kam po zásahu přestavět objekt
  rebuild(g) {
    this.sync(g.log); const S = g.sec[this.side], j = S.site.indexOf(-1), D = dice(g.pos, this.side), b = g.pos.b; let best = -1e9, at = -1; const col = [0, 0];
    for (let s = 0; s < 64; s++) if (b[s] === (B | (this.side ^ 1) << 3)) col[(s ^ s >> 3) & 1] = 1;
    for (const s of g.freeSites(this.side)) { const site = [...S.site]; site[j] = s; const v = -tempi(D, this.side, { ...S, site }, this.R) * 10 - col[(s ^ s >> 3) & 1] * 8 + this.rnd() * 14; if (v > best) { best = v; at = s; } }
    return at;
  }
  // Půlnoc, nabili oba: otočit klíčem?
  midnight(g) {
    this.sync(g.log); const me = this.side, F = this.R.face, [a, b] = [g.face[me], g.face[me ^ 1]]; if (!g.live(me)) return false;
    const q = this.q = this.foe.pLive(); return (1 - q) + q * ZANIK + this.st.risk * 0.4 > q * (0.7 * MIR + 0.3 * ZANIK) + (1 - q) * val(a + 1, b, F);
  }

  // Kolik tahů chybí straně side, než by mohla sama nabít na cizího krále (včetně nabití), a první krok
  answer(p, side, max, r = this.R.range) { const k = p.k[side ^ 1]; let best = [99, -1, -1]; for (let s = 0; s < 64; s++) if (p.b[s] === (R | side << 3) && !p.o[s]) { const x = p.path(s, (t) => cheb(t, k) <= r, max - 1); if (x[0] + 1 < best[0]) best = [x[0] + 1, x[1], s]; } return best; }
  peek(p, side, s, max) { let best = [99, -1, -1]; for (let q = 0; q < 64; q++) if (p.b[q] === (Q | side << 3)) { const x = p.path(q, (t) => near(t, s), max, true); if (x[0] < best[0]) best = [x[0], x[1], q]; } return best; }

  // ---------- krize: soupeř nabil a já mám několik tahů po sobě ----------
  crisis(g) {
    const p = g.pos, me = this.side, foe = me ^ 1, F = this.R.face, a = g.face[me], b = g.face[foe], n = g.fuse.left, s = g.loaded(foe)[0], S = g.sec[me], q = this.foe.pLive(), se = new Search(p.clone(), this.R), pass = mv(0, 0, PASS);
    const f = se.flee(me, s, n, g.fuse.range), r = this.answer(p, me, n, g.reach(me)), l = q > 0.02 && q < 0.98 ? this.peek(p, me, s, n) : [99], hot = g.ready(me), jit = () => (this.rnd() - 0.5) * 0.004 * this.noise;
    const back = val(a, b + 1, F), hold = val(a + 1, b, F), stay = -q + (1 - q) * hold + this.st.nerv, O = [[stay + jit(), 'stay']];
    if (f[0] <= n) O.push([back + jit(), 'flee']);
    if (r[0] <= n) { if (hot) { const turn = (1 - q) + q * ZANIK, keep = q * (0.7 * MIR + 0.3 * ZANIK) + (1 - q) * hold; O.push([Math.max(turn, keep) + jit(), 'load', true]); } O.push([q * (0.45 * -1 + 0.55 * back) + jit() - 0.03 + this.st.bluff * 0.5, 'load', false]); }
    if (l[0] < n || (l[0] <= n && f[0] > n)) { const can = l[0] + f[0] <= n; O.push([q * (can ? back : -1) + (1 - q) * hold - 0.01 + jit(), 'look']); }
    O.sort((x, y) => y[0] - x[0]); const [v, what, live] = O[0]; this.plan = what; const go = (m, x = false) => ({ m, live: x, score: v });
    if (what === 'look') return go(mv(l[2], l[1])); if (what === 'load') return r[0] === 1 ? go(mv(r[2], r[2], LOAD), live) : go(mv(r[2], r[1]));
    if (what === 'flee' && f[0] >= n) return go(mv(p.k[me], f[1]));
    // ustoupit se dá i posledním tahem a kdo nehodlá ustoupit, má tahy zadarmo: zlepší postavení figur, krále ale nechá stát
    const base = se.eval(); let best = [base, pass]; for (const m of g.chess()) { if (m === pass || (p.b[m & 63] & 7) === K) continue; se.p.make(m); let y = -se.eval(); if (what === 'flee' && se.flee(me, s, n - 1, g.fuse.range)[0] > n - 1) y = -1e9; se.p.undo(); y += (this.rnd() - 0.5) * this.noise; if (y > best[0]) best = [y, m]; }
    return go(best[1]);
  }

  // Co čekám od toho, když teď nabiju silo na poli s (v bodech −1 až 1)
  threat(g, se, s, hot) {
    const p = g.pos, me = this.side, foe = me ^ 1, F = this.R.face, n = this.R.fuse, a = g.face[me], b = g.face[foe], h = this.me.pHot(), t = h / (h + (1 - h) * TUNE.bluff + 1e-9);
    const f = se.flee(foe, s, n)[0], look = this.peek(p, foe, s, n)[0], r = this.answer(p, foe, n, se.rng[foe])[0], win = val(a + 1, b, F), lose = val(a, b + 1, F);
    const uStay = -(t + (1 - t) * lose), uFlee = f <= n ? -win : -1.2; let c = f <= n ? sig((uStay - uFlee) / 0.16) : 1; const see = look <= n - 1 ? 0.75 : look <= n ? 0.35 : 0; // c = zůstane
    let v; if (hot) { v = c * 1 + (1 - c) * win; if (see && f <= n) v = v * (1 - see) + see * win; } else { v = c * lose + (1 - c) * win; v = v * (1 - see) + see * lose; }
    if (r <= n) { const ph = this.foe.pHot() * 0.8, w = hot ? MIR * 0.6 + ZANIK * 0.4 : -0.75; v = v * (1 - ph) + ph * w; } return v - 0.02 * n; // soupeř navíc dostane tahy zadarmo
  }

  choose(g) { // vrací { m, live, score }
    this.sync(g.log); const p = g.pos, me = this.side, foe = me ^ 1, S = g.sec[me], st = this.st, R0 = g.R, F = R0.face; if (g.frozen()) return { m: mv(0, 0, PASS), live: false, score: 0 }; if (g.fuse) return this.crisis(g);
    const D = dice(p, me), DF = dice(p, foe), T0 = tempi(D, me, S, R0, p.b), Bf = this.foe;
    const pick = (H, n) => { if (H.length <= n) return H.map((h) => ({ ...h })); const out = []; let c = 0, x = this.rnd() / n; for (const h of H) { c += h.w; let k = 0; while (x < c) { k++; x += 1 / n; } if (k) out.push({ ...h, w: k / n }); } return out; }; // rovnoměrný výběr podle vah
    const top = pick(Bf.H, 40); for (const h of top) h.T = tempi(DF, foe, h, R0, p.b); const soon = top.reduce((x, h) => x + h.w * (h.T <= 0 ? 1 : h.T <= 2 ? 0.45 : h.T <= 4 ? 0.15 : 0), 0);
    const se = new Search(p.clone(), R0); if (this.time) se.stop = performance.now() + this.time; se.hot[me] = T0 <= 0 ? 1 : T0 <= 2 ? 0.45 : T0 <= 4 ? 0.15 : 0.05; se.hot[foe] = Math.max(0.05, soon); se.rng[me] = g.reach(me); se.rng[foe] = R0.range + (Bf.pFar() > 0.4 ? 1 : 0);
    const pot = (T, X, DD = D) => -st.econ * (17 * Math.min(T, 12) + (T <= 0 ? 5 * Math.min(10, tempi(DD, me, { ...X, enr: X.enr - 1 }, R0, null)) + (R0.far && X.res < R0.far ? 9 * Math.min(10, tempi(DD, me, X, { ...R0, res: R0.far, enr: 0 }, null)) : 0) : 140)), base = pot(T0, S), cand = [], add = (m, strat, live = false) => cand.push({ m, strat, live });
    const armed = [0, 0]; for (let s = 0; s < 64; s++) if (p.b[s] === (B | me << 3) && !p.o[s]) armed[(s ^ s >> 3) & 1]++;
    for (const m of g.chess()) {
      const from = m & 63, to = m >> 6 & 63, t = p.b[from] & 7; let v = 0; const q = se.p; q.make(m); let X = S;
      if (t === P) { const j = JOB[q.o[to]]; if (S.site[j] === to) { X = { ...S }; if (work(X, j, R0) && g.queenNear(foe, to)) v -= 14 * st.info; } const T1 = tempi(dice(q, me), me, X, R0, q.b); v += pot(T1, X, dice(q, me)) - base; if (X !== S && X.enr > S.enr && S.enr) v += 14 * st.econ; } else if (p.b[to] || S.site.includes(to) || S.site.includes(from)) v += pot(tempi(D, me, S, R0, q.b), S) - base; q.undo();
      if (t === N && half(foe, to)) { const c = [0, 0, 0, 0]; for (const h of top) c[h.site.reduce((n, x) => n + (x >= 0 && near(x, to) ? 1 : 0), 0)] += h.w; v += 14 * st.info * c.reduce((x, y) => x - (y > 0 ? y * Math.log2(y) : 0), 0); }
      if (this.last && from === (this.last >> 6 & 63) && to === (this.last & 63)) v -= 16; add(m, v);
    }
    for (const m of g.orders()) {
      const to = m >> 6 & 63; if ((m >> 12 & 15) === STRIKE) { let dT = 0; for (const h of top) { const j = h.site.indexOf(to); if (j < 0) continue; const site = [...h.site]; site[j] = -1; dT += h.w * Math.max(1, tempi(DF, foe, { ...h, site, raw: j === 0 ? 0 : h.raw, enr: j === 1 ? 0 : h.enr, res: j === 2 ? 0 : h.res }, R0, p.b) - h.T); } add(m, dT * 19 * st.info - 22); }
      else { const v0 = val(g.face[me], g.face[foe], F), hot = g.ready(me), gain = (x) => (x - v0) * 420 - 14; if (hot) add(m, gain(this.threat(g, se, to, true)) + 30, true); add(m, gain(this.threat(g, se, to, false) + 0.12 + st.bluff + (this.rnd() - 0.5) * 0.2), false); }
    }
    for (const c of cand) { c.r = (this.rnd() - 0.5) * 2 * this.noise; c.pre = c.strat + (p.b[c.m >> 6 & 63] && (c.m >> 12 & 15) === 0 ? 20 : 0); } cand.sort((x, y) => y.pre - x.pre); let best = null; const now = se.eval();
    for (let d = this.time ? 1 : this.depth; d <= this.depth; d++) {
      let top1 = null; if (best) { cand.splice(cand.indexOf(best), 1); cand.unshift(best); }
      for (const c of cand) { let v; if ((c.m >> 12 & 15) === LOAD) v = now + c.strat + c.r; else { const al = top1 ? top1.v - c.strat - c.r : -1e8; se.p.make(c.m); v = -se.go(d - 1, -1e8, -al, 1) + c.strat + c.r; se.p.undo(); if (se.out) break; } c.v = v; if (!top1 || v > top1.v) top1 = c; }
      if (se.out && best) break; best = top1;
    }
    this.last = (best.m >> 12 & 15) === 0 ? best.m : 0; this.nodes = se.nodes; return { m: best.m, live: best.live, score: best.v };
  }
}
