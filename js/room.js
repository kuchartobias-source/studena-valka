// Místnost krytu: stěny, světla, nábytek a věci, které něco dělají. Stejné jednotky jako stůl (1 = pole šachovnice).
import { Mesh, lathe, roundBox, cyl, ball, rod, trans, rot, scale, mul } from './shapes.js?v=17';
import { chain, cross, norm, sub } from './mat.js?v=17';

export const RM = { WALL: 32, WALL2: 33, CEIL: 34, FLOOR: 35, FLOOR2: 36, DECAL: 37, TUBE: 38, BULB: 39, RED: 40, DOOR: 41, IRON: 42, WOOD: 43, ENAMEL: 44, BAKELITE: 45, BRASS: 46, GREEN: 47, PHONE: 48, PAPER: 49, CREAM: 50, GREY: 51, OLIVE: 52, STEEL: 53, RUBBER: 54, CORK: 55, BOARD: 56, KRAFT: 57, DIAL: 58, BLUE: 59, PAPER2: 60, PAPER3: 61, SLATE: 62, KRAFT2: 63, CLOTH: 24, BROWN: 25, GOLD: 26, DARK: 27, EYE: 28, HAMMER: 29, IVORY: 30, ROCK: 31, GRAVEL: 23 };
export const RMATS = { // barva, drsnost, kov, lak
  32: ['#64856d', 0.4, 0, 0], 33: ['#d9d2b6', 0.8, 0, 0], 34: ['#b2ae9e', 0.95, 0, 0], 35: ['#8f9788', 0.4, 0, 0], 36: ['#56625a', 0.4, 0, 0], 37: ['#ffffff', 0.5, 0, 0], 38: ['#8b908b', 0.4, 0, 0.3], 39: ['#8f8c84', 0.4, 0, 0.3], // zhasnutá zářivka i žárovka jsou šedé, rozsvícené svítí samy
  31: ['#7f7c75', 0.92, 0, 0], 23: ['#6f6b64', 0.95, 0, 0], 24: ['#9a7a48', 0.95, 0, 0], 25: ['#3c2016', 0.2, 0, 1], 26: ['#d2ab5e', 0.34, 0.14, 0.5], 30: ['#ece2c4', 0.36, 0, 0.5], 27: ['#0b0d0b', 0.95, 0, 0], 28: ['#1d3a24', 0.12, 0, 1], 29: ['#5c6f62', 0.42, 0.1, 0.5],
  40: ['#a8321f', 0.38, 0, 0.5], 41: ['#7d958e', 0.46, 0, 0.35], 42: ['#4b514d', 0.5, 0.3, 0], 43: ['#7c5a37', 0.55, 0, 0.3], 44: ['#e8e4d4', 0.25, 0, 0.8], 45: ['#191816', 0.25, 0, 0.9], 46: ['#c0924a', 0.36, 0.4, 0.2], 47: ['#587563', 0.44, 0, 0.5],
  48: ['#b3241a', 0.22, 0, 1], 49: ['#f6eaca', 0.92, 0, 0], 50: ['#d3c9a6', 0.4, 0, 0.5], 51: ['#98a196', 0.5, 0.1, 0.2], 52: ['#7a8058', 0.6, 0, 0.1], 53: ['#aab1ab', 0.36, 0.35, 0.3], 54: ['#1b1d1b', 0.85, 0, 0],
  55: ['#b0814c', 0.96, 0, 0], 56: ['#7d4c24', 0.5, 0, 0.25], 57: ['#d8b777', 0.9, 0, 0], 58: ['#ffffff', 0.3, 0, 0.3], 59: ['#2c5a8a', 0.34, 0, 0.6], 60: ['#f3e3ae', 0.92, 0, 0], 61: ['#dbe5e1', 0.92, 0, 0], 62: ['#5d8a89', 0.5, 0, 0.35], 63: ['#c9a262', 0.9, 0, 0],
};

const quad = (g, o, u, v, n, m, uv = [0, 0, 1, 1]) => { // o + u·s + v·t
  const p = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t], a = (s, t) => [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t];
  g.quad(g.vert(p(0, 0), n, a(0, 0), m), g.vert(p(1, 0), n, a(1, 0), m), g.vert(p(1, 1), n, a(1, 1), m), g.vert(p(0, 1), n, a(0, 1), m));
};
// Plocha z řad bodů, každá řada je uzavřený prstenec (při pohledu proti ose po směru hodin); normály z okolních bodů
function skin(rows, m, caps = true) {
  const g = new Mesh(), n = rows.length, k = rows[0].length, P = (i, j) => rows[Math.max(0, Math.min(n - 1, i))][(j + k) % k], d = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const V = rows.map((r, i) => r.map((p, j) => g.vert(p, norm(cross(d(P(i + 1, j), P(i - 1, j)), d(P(i, j + 1), P(i, j - 1)))), [j / k, i / (n - 1)], m)));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < k; j++) { const q = (j + 1) % k; g.quad(V[i][j], V[i + 1][j], V[i + 1][q], V[i][q]); }
  if (caps) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const c = [0, 1, 2].map((a) => rows[i].reduce((x, p) => x + p[a], 0) / k), N = norm(cross(d(rows[i][1], c), d(rows[i][0], c))).map((v) => v * s), o = g.vert(c, N, [0, 0], m), W = rows[i].map((p) => g.vert(p, N, [0, 0], m)); for (let j = 0; j < k; j++) { const q = (j + 1) % k; s > 0 ? g.tri(o, W[q], W[j]) : g.tri(o, W[j], W[q]); } }
  return g;
}
const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const loft = (S, m, e = 0.42, seg = 44) => skin(S.map(([y, w, d, z = 0]) => Array.from({ length: seg }, (_, j) => { const t = j / seg * 6.2832; return [w / 2 * pow(Math.cos(t), e), y, z + d / 2 * pow(Math.sin(t), e)]; })), m); // zaoblené patro nad patrem
export const at = (x, y, z, ry = 0) => mul(trans(x, y, z), rot(ry, 0, 1, 0));
const box = (g, w, h, d, m, T, r = 0.06) => g.add(roundBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01), { mat: m, n: 2 }), T);
const toZ = rot(Math.PI / 2, 1, 0, 0); // soustružené těleso osou k divákovi
// Deska se zaoblenými rohy (karton, plech), čelem k +z
function slab(w, h, d, r, m, seg = 7) {
  const g = new Mesh(), P = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], q) => { for (let k = 0; k <= seg; k++) { const t = (q + k / seg) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t); P.push([a * (w / 2 - r) + c * r, b * (h / 2 - r) + s * r, c, s]); } });
  for (const s of [1, -1]) { const c = g.vert([0, 0, s * d / 2], [0, 0, s], [0.5, 0.5], m), b = P.map((p) => g.vert([p[0], p[1], s * d / 2], [0, 0, s], [p[0] / w + 0.5, p[1] / h + 0.5], m)); b.forEach((v, i) => { const n = b[(i + 1) % b.length]; s > 0 ? g.tri(c, v, n) : g.tri(c, n, v); }); }
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], v = (a, z) => g.vert([a[0], a[1], z], [a[2], a[3], 0], [0, 0], m); g.quad(v(p, -d / 2), v(q, -d / 2), v(q, d / 2), v(p, d / 2)); });
  return g;
}
// Kroucená šňůra: rovné články délky 1 podél osy y, rádio je naskládá za sebe po oblouku mezi telefonem a sluchátkem. a, b = zúžený začátek a konec
export const CORD = 10;
function coil(a, b, turns = 4, R = 0.13, r = 0.045, m = RM.PHONE) {
  const g = new Mesh(), n = turns * 14, k = 6; let row = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = t * turns * 6.2832, c = [Math.cos(w), 0, Math.sin(w)], e = Math.min(1, a ? 0.3 + t : 1, b ? 1.3 - t : 1), B = cross(norm([-Math.sin(w) * R * turns * 6.28, 0.5, Math.cos(w) * R * turns * 6.28]), c), now = []; for (let j = 0; j <= k; j++) { const q = j / k * 6.2832, N = [0, 1, 2].map((x) => c[x] * Math.cos(q) + B[x] * Math.sin(q)); now.push(g.vert([c[0] * R * e + N[0] * r, t + N[1] * r * 0.12, c[2] * R * e + N[2] * r], N, [0, 0], m)); } if (i) for (let j = 0; j < k; j++) g.quad(row[j], row[j + 1], now[j + 1], now[j]); row = now; }
  return g;
}

// ---------- rozvržení: široká obrazovka a telefon na výšku (tam je všechno na jedné stěně) ----------
export const SHEET = (N) => (N ? { w: 3.3, h: 6.1 } : { w: 3.7, h: 4.5 });       // papír na deskách
export const BOARD = () => ({ w: 8.4, h: 5.9, cols: 4, rows: 3 }); // nástěnka
export const notes = (N) => { // lístky na nástěnce: střed, rozměr a pootočení (stejná čísla používá korek i stránka)
  const B = BOARD(N), w = (B.w - 0.5) / B.cols, h = (B.h - 0.5) / B.rows, R = [-0.03, 0.022, -0.012, 0.034, 0.018, -0.026, 0.03, -0.016, -0.022, 0.028, -0.034, 0.014], L = [];
  for (let i = 0; i < B.cols * B.rows; i++) L.push({ x: -B.w / 2 + 0.25 + w * (i % B.cols + 0.5) + Math.sin(i * 7.1) * 0.05, y: B.h / 2 - 0.25 - h * ((i / B.cols | 0) + 0.5) + Math.cos(i * 4.3) * 0.04, w: w * 0.9, h: h * 0.89, r: R[i % 12] }); return L;
};
export const RADIO = { w: 6.4, h: 6, dial: { x: 0, y: 1.36, w: 5.1, h: 2.386 }, packy: [{ x: -1.36, y: -1.04, stops: [-0.92, 0, 0.92] }, { x: -1.94, y: -2.18, stops: [-0.56, 0.56] }], serie: { x: -0.13, y: -2.16, w: 1.2, stops: [-0.42, 0, 0.42] }, knob: { x: 1.86, y: -1.28, r: 0.84 } }; // packy = přepínač strany a módu (stops = kde nad ním stojí popisky), serie = posuvník s počtem partií
export const LEAN = 0.62; // o kolik se páčka nakloní do krajní polohy
export const BREAKERS = { w: 5.8, h: 4.2, at: [0, 1, 2, 3, 4, 5].map((i) => [(i - 2.5) * 0.93, 0.5]) };
export function plan(N) {
  return N
    ? { N, lo: [-14, -7, -17], hi: [14, 14, 33], tube: 7, desk: at(0.15, 4.95, -15.3), deskW: 8.7, rs: 0.62, ps: 0.66, cab: { x: -8.95, y: 0, z: -15.2, k: 1, go: 8.7 }, tunnel: [3.15, 2.0, 4.45, 3.25], board: [-8.95, 7.25], book: [3.35, 3.86, 0.86], door: [9.35, 1], clock: [0.15, 10.85, 0.82], fuse: at(9.35, 10.75, -16.5), title: [0, 0, 12.4], num: [0.1, 5.4, 8], open: 5 }
    : { N, lo: [-19, -7, -17], hi: [19, 14, 22], tube: 8.5, desk: at(-16.6, 0, -2.7, Math.PI / 2), deskW: 9.2, rs: 0.62, ps: 0.66, cab: { x: -13.35, y: 0, z: -15.2, k: 1, go: 8.7 }, tunnel: [3.15, 2.0, 4.45, 3.25], board: [-13.35, 7.25], book: [5.9, 2.0, 1], door: [13.4, 1], clock: [0, 7.1, 1], fuse: at(18.5, 2.3, -5.6, -Math.PI / 2), title: [0.35, -0.75, 16.6], num: [0.3, 4.1, 9.4], open: 5 };
} // rs, ps = zmenšení rádia a telefonu, aby odpovídaly dveřím (ty mají dva metry); go = o kolik odjede skříň; num = kde a jak velké je číslo na zadní stěně
export const CAB = { cols: 3, dx: 3.25, at: (i) => [((i >> 2) - 1) * 3.25, 2.1 - (i & 3) * 2.5, 1.7] }; // zásuvky číslované po sloupcích, souřadnice uvnitř skříně

// ---- vylámaná štola: klenba po krátkých záběrech, hrubé plošky, uprostřed pěšina, po stranách násyp a kamení ----
const hash = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
function facet(g, a, b, c, to, m, ao = 1) { let n = cross(sub(b, a), sub(c, a)); if (Math.hypot(...n) < 1e-7) return; n = norm(n); const d = to && sub(to, a); if (to && n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) { n = n.map((v) => -v); [b, c] = [c, b]; } const i = g.vert(a, n, [0, 0], m, ao); g.vert(b, n, [0, 0], m, ao); g.vert(c, n, [0, 0], m, ao); g.tri(i, i + 1, i + 2); }
const face4 = (g, a, b, c, d, to, m, ao) => { facet(g, a, b, c, to, m, ao); facet(g, a, c, d, to, m, ao); };
function cave(wall, P) { // do zdi přibude vylámaný okraj otvoru, vrací samotnou štolu
  const [w, top, W2, T2] = P.tunnel, cx = P.cab.x, y0 = P.lo[1], z0 = P.lo[2], H = top - y0, k = P.cab.k, n = 58, g = new Mesh();
  const raw = Array.from({ length: 401 }, (_, i) => { const t = Math.PI * (1 - i / 400), c = Math.cos(t), s = Math.max(0, Math.sin(t)); return [Math.sign(c) * Math.abs(c) ** 0.62 * w, s ** 0.62 * H]; }), len = [0]; for (let i = 1; i <= 400; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = Array.from({ length: n + 1 }, (_, i) => { const q = len[400] * i / n; let a = 1; while (a < 400 && len[a] < q) a++; const u = (q - len[a - 1]) / (len[a] - len[a - 1]), p = [0, 1].map((r) => raw[a - 1][r] + (raw[a][r] - raw[a - 1][r]) * u), d = norm([p[0] / (w * w), Math.max(0, p[1] / H - 0.45) / H, 0]); return [...p, d[0], d[1]]; }); // obrys klenby po stejných kouscích
  const arch = (i, d, z) => { const p = L[i]; return [cx + p[0] + p[2] * d, i % n ? y0 + p[1] + p[3] * d : y0 - 0.02, z]; };
  const rock = (i, z) => { const p = L[i], b = Math.round((z0 - z) / 2.1), y = p[1] + Math.sin(z * 0.5 + b) * 0.3 + p[0] * 0.12, l = Math.floor(y / (0.62 * k) + hash(b, 3)), e = p[0] < 0 ? 1 : 2; return ((hash(l, b, e) - 0.5) * 0.85 + (hash(l >> 1, b >> 1, e + 4) - 0.5) * 0.5 + (hash(i, Math.round(z * 9), 3) - 0.5) * 0.3 - 0.1 * ((z0 - z) / 2.1 - b)) * k; }; // skála se láme po vodorovných vrstvách a po záběrech
  const E = [], F = [], O = [], h = T2 - y0, q = Math.round(n * h / (2 * h + 2 * W2)); for (let i = 0; i <= n; i++) { E.push(arch(i, rock(i, z0 - 0.3) * 0.8, z0 - 0.3 - hash(i, 5) * 0.2)); F.push(arch(i, (0.44 + (hash(i >> 1, 2) - 0.3) * 0.5 + (hash(i, 14) - 0.5) * 0.22) * k, z0)); O.push(i <= q ? [cx - W2, y0 + h * i / q, z0] : i >= n - q ? [cx + W2, y0 + h * (n - i) / q, z0] : [cx - W2 + 2 * W2 * (i - q) / (n - 2 * q), T2, z0]); }
  for (let i = 0; i < n; i++) { face4(wall, F[i], F[i + 1], O[i + 1], O[i], null, RM.WALL); face4(g, E[i], E[i + 1], F[i + 1], F[i], null, RM.ROCK, 0.9); }
  let A = E, z = z0 - 0.4; const Z = [z0]; for (let j = 1; z > z0 - 34; j++) { z -= (0.26 + hash(j, 9) * 0.26) * (1 + j * 0.022); Z.push(z); const zz = z, B = E.map((_, i) => arch(i, rock(i, zz), zz + (hash(i, j, 6) - 0.5) * 0.22));
    for (let i = 0; i < n; i++) { const ao = 0.62 + 0.38 * Math.min(1, Math.max(0, 0.6 - rock(i, zz) / k)); hash(i, j, 7) < 0.5 ? face4(g, A[i], B[i], B[i + 1], A[i + 1], null, RM.ROCK, ao) : face4(g, A[i + 1], A[i], B[i], B[i + 1], null, RM.ROCK, ao); } A = B; }
  const X = [-1.12, -0.86, -0.66, -0.5, -0.43, -0.2, 0, 0.2, 0.43, 0.5, 0.66, 0.86, 1.12], Y = [1.15, 0.86, 0.72, 0.62, 0.06, 0.02, 0, 0.02, 0.06, 0.62, 0.72, 0.86, 1.15], row = (j) => X.map((v, i) => { const side = Math.abs(i - 6) > 2; return [cx + v * w + (side ? (hash(i, j, 11) - 0.5) * 0.24 * k : 0), y0 + 0.02 + (Y[i] * Math.min(1, j / 3.5) + (hash(i, j, 12) - 0.5) * (side ? 0.3 * Math.min(1, j / 2) : 0.07)) * k, Z[j]]; }); // pěšina a násypy
  for (let j = 0, a = row(0); j + 1 < Z.length; j++) { const b = row(j + 1); for (let i = 0; i + 1 < X.length; i++) face4(g, a[i], a[i + 1], b[i + 1], b[i], null, i > 3 && i < 8 ? RM.GRAVEL : RM.ROCK, 0.8 + 0.2 * hash(i, j, 13)); a = b; }
  for (let s = 0; s < 230; s++) { const path = s % 5 === 0, d = 0.7 + 24 * hash(s, 21) ** 2, e = hash(s, 22) < 0.5 ? -1 : 1, u = path ? (hash(s, 23) - 0.5) * 0.7 : e * (0.47 + hash(s, 23) * 0.5), r = (path ? 0.05 + hash(s, 24) * 0.1 : 0.1 + hash(s, 24) ** 2 * 0.36) * k, C = [cx + u * w, y0 + (path ? 0.05 : (0.6 + Math.max(0, Math.abs(u) - 0.5) * 0.9) * Math.min(1, d / 1.6)) * k + r * 0.4, z0 - d], t = hash(s, 25) * 3; // kameny
    const V = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => { const p = [b & 1 ? 1 : -1, b & 2 ? 0.7 : -0.7, b & 4 ? 1 : -1].map((v, a) => v * r * (0.55 + hash(s, b, a) * 0.75)); return [C[0] + p[0] * Math.cos(t) + p[2] * Math.sin(t), C[1] + p[1], C[2] - p[0] * Math.sin(t) + p[2] * Math.cos(t)]; });
    for (const Q of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) { const c = [0, 1, 2].map((a) => (V[Q[0]][a] + V[Q[1]][a] + V[Q[2]][a] + V[Q[3]][a]) / 4 * 2 - C[a]); face4(g, ...Q.map((v) => V[v]), c.map((v, a) => v + (v - C[a]) * 9), RM.ROCK, 1); } }
  quad(g, [cx - w * 2, y0 - 1, z + 0.4], [w * 4, 0, 0], [0, H + 4, 0], [0, 0, 1], RM.DARK); return g;
}
export function shell(P) {
  const g = new Mesh(), [x0, y0, z0] = P.lo, [x1, y1, z1] = P.hi, W = x1 - x0, H = y1 - y0, D = z1 - z0;
  { const [, , w, top] = P.tunnel, a = P.cab.x - w, b = P.cab.x + w; for (const [p, q, r] of [[x0, a, y0], [b, x1, y0], [a, b, top]]) quad(g, [p, r, z0], [q - p, 0, 0], [0, y1 - r, 0], [0, 0, 1], RM.WALL); } // za skříní je ve zdi otvor
  quad(g, [x1, y0, z1], [-W, 0, 0], [0, H, 0], [0, 0, -1], RM.WALL);
  quad(g, [x0, y0, z1], [0, 0, -D], [0, H, 0], [1, 0, 0], RM.WALL); quad(g, [x1, y0, z0], [0, 0, D], [0, H, 0], [-1, 0, 0], RM.WALL);
  quad(g, [x0, y0, z1], [W, 0, 0], [0, 0, -D], [0, 1, 0], RM.FLOOR); quad(g, [x0, y1, z0], [W, 0, 0], [0, 0, D], [0, -1, 0], RM.CEIL);
  return g;
}

export function build(atlas, P) {
  const S = shell(P), N = P.N, items = {}, boxes = [], hits = [], face = {}, meshes = {};
  const occ = (c, h) => boxes.push([...c, 0], [...h, 0]);
  const hit = (to, a, b) => hits.push({ to, lo: a.map((v, i) => Math.min(v, b[i])), hi: a.map((v, i) => Math.max(v, b[i])) });
  const hitT = (to, T, a, b) => { const q = [a, b].map((p) => [0, 1, 2].map((r) => T[r] * p[0] + T[4 + r] * p[1] + T[8 + r] * p[2] + T[12 + r])); hit(to, q[0], q[1]); };
  const decal = (g, name, w, T, m = RM.DECAL) => { const r = atlas.uv[name], h = w * atlas.asp[name], q = new Mesh(); quad(q, [-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], [0, 0, 1], m, r); g.add(q, T); return h; };
  const one = (name, w, m) => { const q = new Mesh(); decal(q, name, w, trans(0, 0, 0), m); return q; };

  // ---- strop: dvě zářivky v plechových korytech, trubky ----
  for (const x of [-P.tube, P.tube]) for (const z of [-7, 6]) {
    box(S, 1.3, 0.35, 9.6, RM.CREAM, trans(x, 13.5, z), 0.08); box(S, 0.1, 0.5, 0.5, RM.IRON, trans(x, 13.9, z - 3)); box(S, 0.1, 0.5, 0.5, RM.IRON, trans(x, 13.9, z + 3));
    for (const s of [-1, 1]) { S.add(rod([x + s * 0.32, 13.12, z - 4.5], [x + s * 0.32, 13.12, z + 4.5], 0.16, { mat: RM.TUBE, seg: 12 })); for (const e of [-1, 1]) S.add(rod([x + s * 0.32, 13.12, z + e * 4.5], [x + s * 0.32, 13.12, z + e * 4.72], 0.18, { mat: RM.STEEL, seg: 12 })); }
  }
  if (!N) { // tři potrubí, každé ve své vrstvě: šedé pod stropem, pod ním červené, u zdi krémové; konce mizí ve zdi za přírubou
    const flange = (p, axis, r, m) => S.add(cyl(r, 0.22, { mat: m, seg: 24, bevel: 0.05 }), mul(trans(...p), axis === 'x' ? rot(-Math.PI / 2, 0, 0, 1) : toZ));
    S.add(rod([-19, 12, -15.45], [19, 12, -15.45], 0.42, { mat: RM.RED, seg: 18 })); flange([-19, 12, -15.45], 'x', 0.66, RM.RED); flange([18.78, 12, -15.45], 'x', 0.66, RM.RED);
    S.add(rod([-17.9, 13.2, 22], [-17.9, 13.2, -17], 0.48, { mat: RM.GREY, seg: 18 })); flange([-17.9, 13.2, -17], 'z', 0.72, RM.GREY);
    S.add(rod([-19, 10.85, -16.6], [7.6, 10.85, -16.6], 0.22, { mat: RM.CREAM, seg: 16 })); S.add(ball(0.26, { mat: RM.CREAM, seg: 16 }), trans(7.6, 10.85, -16.6)); S.add(rod([7.6, 10.85, -16.6], [7.6, 14, -16.6], 0.22, { mat: RM.CREAM, seg: 16 }));
    for (let x = -16; x <= 16; x += 6.4) { box(S, 0.26, 0.16, 1.5, RM.IRON, trans(x, 12, -16.4), 0.04); S.add(cyl(0.5, 0.26, { mat: RM.IRON, seg: 18 }), chain(trans(x - 0.13, 12, -15.45), rot(-Math.PI / 2, 0, 0, 1))); }
  }
  // ---- lampa nad stolem ----
  const lamp = new Mesh();
  lamp.add(rod([0, 11.8, 0], [0, 14, 0], 0.05, { mat: RM.RUBBER, seg: 8 }));
  lamp.add(lathe([[0, 9.2, RM.BULB], [0.66, 9.06, RM.BULB], [1.46, 8.52, RM.BULB], [2.03, 8.06, RM.ENAMEL, 1], [2.1, 8.06, RM.GREEN, 1], [2.06, 8.14], [1.5, 8.64], [0.7, 9.2], [0.42, 9.44], [0.36, 9.92], [0.2, 10.02], [0, 10.02]], { seg: 56, mat: RM.GREEN }), trans(0, 1.9, 0));
  lamp.add(ball(0.5, { mat: RM.BULB, seg: 20 }), trans(0, 10.12, 0));
  hit('lampa', N ? [-1.1, 12, -1.1] : [-2.2, 9.9, -2.2], N ? [1.1, 14, 1.1] : [2.2, 13.9, 2.2]);
  items.lampa = { meshData: lamp, T: N ? chain(trans(0, 7.1, 0), scale(0.5)) : trans(0, 0, 0), over: true }; // shora by zakrývala desku, proto ji stůl z výšky nekreslí
  // ---- stůl: ocelový podstavec ----
  box(S, 10.5, 0.5, 10.5, RM.GREEN, trans(0, -0.56, 0), 0.08); box(S, 8.6, 0.5, 8.6, RM.IRON, trans(0, -1.0, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(S, 0.7, 5.9, 0.7, RM.GREEN, trans(x * 4.1, -4, z * 4.1), 0.1); box(S, 1.1, 0.25, 1.1, RM.IRON, trans(x * 4.1, -6.88, z * 4.1), 0.05); }
  for (const s of [-1, 1]) { box(S, 7.6, 0.45, 0.3, RM.GREEN, trans(0, -5.2, s * 4.1), 0.06); box(S, 0.3, 0.45, 7.6, RM.GREEN, trans(s * 4.1, -5.2, 0), 0.06); }
  occ([0, -0.8, 0], [5.2, 0.5, 5.2]); hit('hrat', [-5.3, -0.9, -5.3], [5.3, 0.9, 5.3]);
  // ---- desky s papírem: leží mezi oběma vojsky ----
  { const p = SHEET(N), D = new Mesh(), W = p.w + 0.34, H = p.h + 0.62; D.add(slab(W, H, 0.09, 0.24, RM.BOARD), trans(0, 0.14, -0.08)); D.add(slab(p.w, p.h, 0.02, 0.015, RM.PAPER, 2), trans(0.02, 0, -0.012));
    const top = p.h / 2; D.add(slab(1.9, 0.5, 0.05, 0.08, RM.STEEL), trans(0, top + 0.12, 0.05)); box(D, 1.86, 0.1, 0.12, RM.STEEL, trans(0, top - 0.1, 0.05), 0.045); D.add(rod([-0.82, top + 0.3, 0.1], [0.82, top + 0.3, 0.1], 0.085, { mat: RM.STEEL, seg: 16 })); for (const s of [-1, 1]) { box(D, 0.24, 0.3, 0.13, RM.RUBBER, trans(s * 0.92, top - 0.02, 0.055), 0.05); D.add(cyl(0.05, 0.03, { mat: RM.IRON, seg: 12 }), chain(trans(s * 0.62, top + 0.12, 0.075), toZ)); }
    const lie = chain(trans(0.15, 0.13, -0.05), rot(0.07, 0, 1, 0), rot(-Math.PI / 2, 1, 0, 0), scale(N ? 0.66 : 0.8)); // telefonní papír je delší, tak leží menší
    items.desky = { meshData: D, T: lie, group: 'hrat' }; items.deskyInk = { meshData: one('papir', p.w), T: mul(lie, trans(0.02, 0, 0.002)), local: trans(0.02, 0, 0.002), rider: 'desky', group: 'hrat' };
    const pen = new Mesh(); pen.add(rod([-0.9, 0, 0], [0.72, 0, 0], 0.075, { mat: RM.BLUE, seg: 14 })); pen.add(rod([0.72, 0, 0], [0.95, 0, 0], 0.07, { mat: RM.STEEL, seg: 14, r2: 0.016 })); pen.add(rod([-0.98, 0, 0], [-0.9, 0, 0], 0.06, { mat: RM.STEEL, seg: 14 })); box(pen, 0.62, 0.03, 0.05, RM.STEEL, trans(-0.6, 0.095, 0), 0.01); items.pero = { meshData: pen, T: chain(trans(2.55, 0.17, 0.35), rot(1.15, 0, 1, 0)), group: 'hrat' }; }

  // ---- severní stěna: kartotéka; skříň je dutá, aby za vysunutou zásuvkou zela díra, a dá se s ní pohnout ----
  const drawer = new Mesh(); box(drawer, 2.86, 2.36, 0.16, RM.GREY, trans(0, 0, 0), 0.05); box(drawer, 0.9, 0.12, 0.3, RM.STEEL, trans(0, 0.12, 0.2), 0.04); box(drawer, 1.3, 0.55, 0.06, RM.STEEL, trans(0, 0.68, 0.09), 0.02); box(drawer, 1.18, 0.43, 0.04, RM.PAPER, trans(0, 0.68, 0.115), 0.01);
  for (const s of [-1, 1]) box(drawer, 0.07, 1.5, 2.9, RM.OLIVE, trans(s * 1.29, -0.35, -1.5), 0.02); box(drawer, 2.6, 0.07, 2.9, RM.OLIVE, trans(0, -1.06, -1.5), 0.02); box(drawer, 2.6, 1.5, 0.07, RM.OLIVE, trans(0, -0.35, -2.94), 0.02); meshes.drawer = drawer;
  { const C = P.cab, g = new Mesh(), w = CAB.dx * 2 + 3.15, T = chain(trans(C.x, C.y, C.z), scale(C.k));
    for (let c = -1; c <= 1; c++) { const x = c * CAB.dx; for (const s of [-1, 1]) { box(g, 0.14, 10.4, 3.3, RM.GREY, trans(x + s * 1.505, -1.75, 0), 0.05); box(g, 0.03, 10.2, 3.05, RM.DARK, trans(x + s * 1.42, -1.75, -0.02), 0.01); } box(g, 2.9, 10.3, 0.1, RM.DARK, trans(x, -1.75, -1.58), 0.02); box(g, 3.15, 0.2, 3.3, RM.GREY, trans(x, 3.36, 0), 0.06); box(g, 3.2, 0.3, 3.4, RM.IRON, trans(x, -6.9, 0), 0.04);
      for (let k = 0; k < 5; k++) { const y = 3.35 - k * 2.5; box(g, 2.9, 0.2, 0.16, RM.GREY, trans(x, y, 1.53), 0.03); box(g, 2.86, 0.12, 2.9, RM.DARK, trans(x, y, 0), 0.02); } }
    if (C.y > 0) { const h = (C.y - 6.95 * C.k + 7) / C.k; box(g, w - 0.5, h, 2.9, RM.IRON, trans(0, -6.95 - h / 2, 0), 0.05); } // na telefonu stojí na podstavci
    items.kartoteka = { meshData: g, T, group: 'archiv' }; meshes.stitek = new Mesh();
    for (let i = 0; i < 12; i++) { items['zasuvka' + i] = { mesh: 'drawer', T: trans(...CAB.at(i)), local: trans(...CAB.at(i)), rider: 'kartoteka', group: 'archiv' }; items['stitek' + i] = { meshData: one('stitek' + i, 1.12), local: trans(0, 0.68, 0.14), T: trans(0, 0, 0), rider: 'zasuvka' + i, group: 'archiv' }; }
    P.cabBox = boxes.length / 2; occ([C.x, C.y - 1.75 * C.k, C.z], [w / 2 * C.k, 5.2 * C.k, 1.65 * C.k]); hit('archiv', [C.x - w / 2 * C.k, C.y - 7 * C.k, -17], [C.x + w / 2 * C.k, C.y + 3.5 * C.k, C.z + 2 * C.k]);
    P.cabRest = [[C.x, (C.y + 3.45 * C.k - 9) / 2, C.z], [w / 2 * C.k - 0.07, (C.y + 3.45 * C.k + 9) / 2 - 0.07, 1.65 * C.k - 0.07]]; // místo, kde skříň stála, když se číslo malovalo
    items.tunel = { meshData: cave(S, P), T: trans(0, 0, 0), hide: true, group: 'stola' }; { const [w, top] = P.tunnel, x = P.cab.x, y0 = P.lo[1]; hit('stola', [x - w, y0, -17], [x + w, top, -16.6]); face.stola = { T: trans(x, (y0 + top) / 2, -17), w: 2 * w, h: top - y0 }; } }
  // spisy: zadní deska s ouškem, pár křivě založených papírů a z každého čouhá něco jiného; víko je zvlášť, protože se otvírá (hřbet dole)
  { const K = [RM.KRAFT, RM.KRAFT2], tabs = N ? [-0.6, 0.6] : [-0.82, 0, 0.82], out = ['mapa', 'noviny', 'obalka', 'telegram', 'plan', 'obalka'];
    for (let i = 0; i < 6; i++) { const g = new Mesh(), t = tabs[i % tabs.length], o = i % 2 ? -1 : 1, free = N ? -t : t > 0.4 ? -0.55 : t < -0.4 ? 0.6 : 0.78 * o; g.add(slab(2.42, 1.7, 0.03, 0.05, K[i % 2], 3), trans(0, 0, 0)); box(g, N ? 1.14 : 0.78, 0.5, 0.028, K[i % 2], trans(t, 1.0, 0), 0.012);
      decal(g, 'jmeno' + i, N ? 1.04 : 0.7, trans(t, 1.045, 0.0165));
      for (const [k, [x, y, r, m]] of [[0.05, 0.1, 0.05, RM.PAPER2], [-0.12, 0.13, -0.07, RM.PAPER], [0.1, 0.06, -0.025, RM.PAPER3]].entries()) g.add(slab(2.05, 1.5, 0.012, 0.012, m, 2), chain(trans(x * o, y - (i * 7 % 5) * 0.012, 0.024 + k * 0.012), rot(r * o * (0.7 + (i * 3 % 4) * 0.22), 0, 0, 1)));
      { const n = out[i], w = n === 'telegram' ? 0.72 : 1.0, T = chain(trans(free * 0.86, n === 'telegram' ? 0.76 : 0.74, 0.066), rot([0.09, -0.12, 0.16, -0.05, 0.1, -0.2][i], 0, 0, 1)), h = w * atlas.asp[n]; g.add(slab(w + 0.02, h + 0.02, 0.008, 0.01, RM.PAPER, 2), T); decal(g, n, w, mul(T, trans(0, 0, 0.0065))); }
      if (i % 3 === 0) box(g, 0.09, 0.34, 0.03, RM.STEEL, trans(free * 0.86 + 0.3, 1.0, 0.075), 0.012); // sponka
      g.add(slab(2.3, 1.52, 0.012, 0.012, RM.PAPER, 2), trans(0, 0, 0.082)); meshes['slozka' + i] = g; }
    const v = new Mesh(), F = (x, y, z) => new Float32Array([0, -1, 0, 0, -1, 0, 0, 0, 0, 0, -1, 0, x, y, z, 1]); v.add(slab(2.42, 1.64, 0.03, 0.05, RM.KRAFT, 3), trans(0, 0.82, 0)); v.add(slab(1.5, 1.24, 0.012, 0.012, RM.PAPER2, 2), trans(0.24, 0.8, -0.02)); decal(v, 'karta', 1.16, F(0.24, 0.8, -0.028)); decal(v, 'tajne', 1.05, chain(F(-0.82, 0.78, -0.018), rot(0.06, 0, 0, 1))); meshes.viko = v; }
  // ---- hodiny posledního soudu ----
  { const [cx, cy, k] = P.clock, C = (z) => chain(trans(cx, cy, z), scale(k)); S.add(lathe([[0, 0], [2.75, 0, RM.BAKELITE, 1], [2.75, 0.3], [2.6, 0.5], [2.42, 0.5, RM.BAKELITE, 1], [2.36, 0.3, RM.BAKELITE, 1], [0, 0.3, RM.ENAMEL]], { seg: 64, mat: RM.BAKELITE }), mul(C(-17), toZ)); decal(S, 'hodiny', 4.72, C(-17 + 0.32 * k));
    const hand = (l, w, m) => { const g = new Mesh(); box(g, w, l, 0.06, m, trans(0, l / 2 - 0.35, 0), 0.02); g.add(cyl(w * 1.3, 0.12, { mat: m, seg: 20 }), chain(trans(0, 0, -0.06), toZ)); return g; };
    items.rucicka_h = { meshData: hand(1.55, 0.2, RM.BAKELITE), T: C(-17 + 0.42 * k), clock: 'h', group: 'hodiny' }; items.rucicka_m = { meshData: hand(2.35, 0.13, RM.RED), T: C(-17 + 0.5 * k), clock: 'm', group: 'hodiny' }; face.hodiny = { T: trans(cx, cy, -17 + 0.5 * k), w: 5.5 * k, h: 5.5 * k }; hit('hodiny', [cx - 2.7 * k, cy - 2.7 * k, -17], [cx + 2.7 * k, cy + 2.7 * k, -16.3]); }
  // ---- nástěnka výcviku: korek v rámu a přišpendlené lístky ----
  { const B = BOARD(N), T = trans(P.board[0], P.board[1], -16.9), g = new Mesh(); box(g, B.w, B.h, 0.12, RM.CORK, trans(0, 0, 0), 0.02); for (const s of [-1, 1]) { box(g, B.w + 0.5, 0.26, 0.26, RM.WOOD, trans(0, s * (B.h / 2 + 0.12), 0.04), 0.05); box(g, 0.26, B.h + 0.5, 0.26, RM.WOOD, trans(s * (B.w / 2 + 0.12), 0, 0.04), 0.05); }
    notes(N).forEach((n, i) => { const L = chain(trans(n.x, n.y, 0.085), rot(n.r, 0, 0, 1)); g.add(slab(n.w, n.h, 0.02, 0.012, [RM.PAPER, RM.PAPER2, RM.PAPER3][(i * 5 + (i >> 2)) % 3], 2), L); g.add(ball(0.075, { mat: [1, 7, 10].includes(i) ? RM.RED : RM.BAKELITE, seg: 14 }), mul(L, trans(0, n.h / 2 - 0.12, 0.07))); });
    items.nastenka = { meshData: g, T, group: 'vycvik' }; items.listkyInk = { meshData: one('listky', B.w), T: mul(T, trans(0, 0, 0.104)), group: 'vycvik' }; face.vycvik = { T: mul(T, trans(0, 0, 0.1)), w: B.w, h: B.h }; hitT('vycvik', T, [-B.w / 2 - 0.3, -B.h / 2 - 0.3, -0.1], [B.w / 2 + 0.3, B.h / 2 + 0.3, 0.3]); }
  // ---- předpis na poličce ----
  { const [x, y, k] = P.book; if (!N) { box(S, 3.9 * k, 0.35 * k, 1.1, RM.WOOD, trans(x, y, -16.4), 0.05); for (const s of [-1, 1]) box(S, 0.16, 0.8 * k, 0.9, RM.IRON, trans(x + s * 1.6 * k, y - 0.55 * k, -16.5), 0.03); } // na telefonu stojí kniha na polici vedle rádia
    const b = new Mesh(); box(b, 2.3, 3.1, 0.07, RM.OLIVE, trans(0, 1.55, 0.2), 0.03); box(b, 2.3, 3.1, 0.07, RM.OLIVE, trans(0, 1.55, -0.2), 0.03); box(b, 0.09, 3.1, 0.46, RM.OLIVE, trans(-1.12, 1.55, 0), 0.03); box(b, 2.16, 2.94, 0.34, RM.PAPER, trans(0.02, 1.55, 0), 0.01); decal(b, 'kniha', 2.24, trans(0.02, 1.55, 0.238));
    items.predpis = { meshData: b, T: chain(trans(x, y + 0.18 * k, -16.35), rot(-0.12, 1, 0, 0), scale(k)), group: 'predpisy' }; hit('predpisy', [x - (N ? 1.2 : 2) * k, y - 0.9 * k, -17], [x + 2 * k, y + 3.6 * k, -15.4]); }
  // ---- tlakové dveře: zvenku zajištěné, kolem se dá jen lomcovat ----
  { const [x, k] = P.door, y0 = P.lo[1], T = chain(trans(x, y0, -16.6), scale(k, k, 1), trans(0, 6.9, 0)), D = new Mesh(); box(D, 7.2, 13.4, 0.9, RM.DOOR, trans(0, 0, 0), 0.5); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, 3.6, 0.55), 0.08); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, -3.6, 0.55), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(-2.2, 0, 0.5), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(2.2, 0, 0.5), 0.08);
    for (const y of [-4.6, 4.6]) { box(D, 1.7, 0.55, 0.5, RM.IRON, trans(-3.4, y, 0.4), 0.08); D.add(cyl(0.34, 1.3, { mat: RM.IRON, seg: 18 }), trans(-3.95, y - 0.65, 0.35)); }
    D.add(lathe([[0, 0], [0.62, 0, RM.IRON, 1], [0.6, 0.12], [0.36, 0.2], [0.3, 0.34, RM.STEEL, 1], [0, 0.34]], { seg: 32, mat: RM.IRON }), chain(trans(0, 0.3, 0.42), toZ)); box(D, 0.24, 0.24, 0.4, RM.STEEL, trans(0, 0.3, 0.86), 0.03); for (let i = 0; i < 6; i++) D.add(cyl(0.055, 0.05, { mat: RM.STEEL, seg: 6 }), chain(trans(Math.cos(i * 1.047) * 0.48, 0.3 + Math.sin(i * 1.047) * 0.48, 0.56), toZ));
    decal(D, 'dvere', 3.4, trans(0, 5.05, 0.47)); items.dvere = { meshData: D, T, group: 'vychod' };
    box(S, 8.6 * k, 0.8 * k, 0.8, RM.IRON, trans(x, y0 + 14.1 * k, -16.7), 0.1); for (const s of [-1, 1]) box(S, 0.8 * k, 14.2 * k, 0.8, RM.IRON, trans(x + s * 4 * k, y0 + 7 * k, -16.7), 0.1); occ([x, y0 + 7 * k, -16.8], [4.3 * k, 7.3 * k, 0.5]);
    const w = new Mesh(), R = 1.15; w.add(skin(Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 6.28319; return Array.from({ length: 14 }, (_, q) => { const b = -q / 14 * 6.28319, r = R + Math.cos(b) * 0.1; return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.1]; }); }), RM.RED, false)); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5; w.add(rod([0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.08, { mat: RM.RED, seg: 10 })); } w.add(cyl(0.26, 0.9, { mat: RM.STEEL, seg: 20 }), chain(trans(0, 0, -0.7), toZ));
    items.kolo = { meshData: w, T: chain(T, trans(0, 0.3, 1.0), scale(1.12)), group: 'vychod' }; { const c = new Mesh(), h = 1.9 * atlas.asp.zavycvik; c.add(slab(1.94, h + 0.04, 0.02, 0.02, RM.PAPER2, 2), trans(0, 0, 0)); decal(c, 'zavycvik', 1.9, trans(0, 0, 0.0125)); items.cedulka = { meshData: c, T: trans(0, 0, 0), local: chain(trans(0.06, -1.5, 0.12), rot(-0.05, 0, 0, 1)), rider: 'kolo', hide: true, group: 'vycvik' }; }
    hit('vychod', [x - 4 * k, y0, -17], [x + 4 * k, y0 + 14 * k, -15]); }
  // ---- stůl spojení: rádio a telefon (na telefonu police, pod kterou projede skříň) ----
  { const T0 = P.desk, g = new Mesh(), W = P.deskW, R = RADIO, rx = N ? 0.05 : 1.5, TR = chain(T0, trans(rx, -0.98 + (R.h / 2 + 0.2) * P.rs, N ? 0.55 : 0.5), scale(P.rs)); // TR = střed čelní desky rádia
    if (N) { box(g, W, 0.24, 3.2, RM.WOOD, trans(0, -1.12, -0.05), 0.06); for (const s of [-1, 1]) g.add(rod([s * (W / 2 - 0.12), -1.05, 1.4], [s * (W / 2 - 0.12), 1.3, -1.68], 0.06, { mat: RM.IRON, seg: 10 })); } else { box(g, W, 0.4, 4.6, RM.WOOD, trans(0, -1.2, 0), 0.08); for (const s of [-1, 1]) { box(g, 2.3, 5.4, 4.2, RM.GREY, trans(s * (W / 2 - 1.35), -4.2, 0), 0.08); for (const y of [-2.5, -4.1, -5.7]) { box(g, 1.96, 1.46, 0.1, RM.GREY, trans(s * (W / 2 - 1.35), y, 2.1), 0.04); box(g, 0.7, 0.1, 0.16, RM.STEEL, trans(s * (W / 2 - 1.35), y + 0.35, 2.2), 0.03); } } } S.add(g, T0);
    // skříňka: kladívkový lak, smetanové čelo s mosaznou linkou, látka před reproduktorem, magické oko
    const r = new Mesh(); r.add(roundBox(R.w + 0.34, R.h + 0.34, 2.6, 0.42, { mat: RM.HAMMER, n: 5 }), trans(0, 0, -1.36)); r.add(slab(R.w + 0.02, R.h + 0.02, 0.05, 0.36, RM.GOLD), trans(0, 0, -0.05)); r.add(slab(R.w - 0.08, R.h - 0.08, 0.05, 0.32, RM.IVORY), trans(0, 0, -0.02));
    r.add(slab(R.dial.w + 0.34, R.dial.h + 0.34, 0.12, 0.26, RM.GOLD), trans(R.dial.x, R.dial.y, 0.02)); r.add(slab(R.dial.w + 0.22, R.dial.h + 0.22, 0.12, 0.2, RM.BROWN), trans(R.dial.x, R.dial.y, 0.035));
    for (const k of R.packy) { // mosazný štítek s maticí, u každé polohy ryska k popisku
      const w = k.stops.length > 2 ? 1.5 : 1.16; r.add(slab(w + 0.1, 0.52, 0.04, 0.12, RM.GOLD), trans(k.x, k.y, 0.01)); r.add(slab(w, 0.42, 0.05, 0.09, RM.BROWN), trans(k.x, k.y, 0.02)); r.add(lathe([[0, 0], [0.2, 0, RM.STEEL, 1], [0.2, 0.09], [0.16, 0.11, RM.STEEL, 1], [0.15, 0.17], [0.1, 0.17, RM.DARK, 1], [0, 0.12]], { seg: 6, mat: RM.STEEL }), chain(trans(k.x, k.y, 0.05), toZ));
      for (const s of k.stops) { const a = Math.sign(s); box(r, 0.03, 0.12, 0.03, a ? RM.ENAMEL : RM.BROWN, chain(trans(k.x + a * (w / 2 - 0.12), k.y, 0.05), rot(-a * 0.5, 0, 0, 1), a ? trans(0, 0, 0) : trans(0, 0.32, -0.04)), 0.008); }
    }
    r.add(slab(3.42, 0.05, 0.05, 0.02, RM.GOLD, 2), trans(-1.19, -1.42, 0.01));
    { const k = R.serie; r.add(slab(k.w + 0.2, 0.36, 0.04, 0.17, RM.GOLD), trans(k.x, k.y, 0.01)); r.add(slab(k.w + 0.12, 0.28, 0.05, 0.13, RM.BROWN), trans(k.x, k.y, 0.02)); for (const s of k.stops) box(r, 0.03, 0.09, 0.03, RM.BROWN, trans(k.x + s, k.y - 0.26, 0.012), 0.008); const q = new Mesh(); q.add(roundBox(0.3, 0.46, 0.3, 0.07, { mat: RM.ENAMEL, n: 3 }), trans(0, 0, 0)); box(q, 0.05, 0.3, 0.03, RM.RED, trans(0, 0, 0.15), 0.01); items.posuvnik = { meshData: q, T: mul(TR, trans(k.x + k.stops[0], k.y, 0.17)), group: 'spojeni' }; }
    r.add(lathe([[0, 0], [0.27, 0, RM.GOLD, 1], [0.27, 0.07], [0.2, 0.1, RM.GOLD, 1], [0.19, 0.05, RM.EYE, 1], [0.1, 0.075], [0, 0.08]], { seg: 32, mat: RM.GOLD }), chain(trans(0.42, -0.6, 0), toZ)); r.add(lathe([[0, 0], [R.knob.r + 0.24, 0, RM.GOLD, 1], [R.knob.r + 0.22, 0.05], [R.knob.r + 0.14, 0.06, RM.BROWN, 1], [0, 0.06]], { seg: 52, mat: RM.GOLD }), chain(trans(R.knob.x, R.knob.y, 0), toZ));
    for (const a of [-1, 1]) for (const b of [-1, 1]) r.add(cyl(0.24, 0.2, { mat: RM.RUBBER, seg: 18 }), trans(a * 2.6, -R.h / 2 - 0.34, b * 0.8 - 1.36)); for (const s of [-1, 1]) box(r, 0.2, 0.22, 0.34, RM.GOLD, trans(s * 1.3, R.h / 2 + 0.24, -1.3), 0.06); r.add(rod([-1.3, R.h / 2 + 0.38, -1.3], [1.3, R.h / 2 + 0.38, -1.3], 0.1, { mat: RM.BROWN, seg: 14 }));
    items.radio = { meshData: r, T: TR, group: 'spojeni' }; items.stupnice = { meshData: one('stupnice', R.dial.w, RM.DIAL), T: mul(TR, trans(R.dial.x, R.dial.y, 0.1)), group: 'spojeni', lit: 0.25 };
    const nd = new Mesh(); box(nd, 0.045, R.dial.h * 0.36, 0.03, RM.RED, trans(0, 0, 0), 0.01); items.rafika = { meshData: nd, T: mul(TR, trans(R.dial.x - 2.3, R.dial.y + R.dial.h * 0.3, 0.13)), group: 'spojeni' };
    { const q = new Mesh(); q.add(lathe([[0, 0], [0.062, 0, RM.STEEL, 1], [0.062, 0.1], [0.075, 0.3], [0.115, 0.56], [0.125, 0.66], [0.105, 0.74], [0.06, 0.785], [0, 0.8]], { seg: 28, mat: RM.STEEL }), toZ); meshes.packa = q; R.packy.forEach((k, i) => { items['packa' + i] = { mesh: 'packa', T: mul(TR, trans(k.x, k.y, 0.14)), group: 'spojeni' }; }); }
    const kr = R.knob.r, kn = new Mesh(); kn.add(lathe([[0, 0], [kr, 0, RM.BROWN, 1], [kr, 0.1], [kr * 0.95, 0.2], [kr * 0.8, 0.26], [kr * 0.74, 0.3], [kr * 0.7, 0.62], [kr * 0.64, 0.7, RM.BROWN, 1], [kr * 0.5, 0.7, RM.GOLD, 1], [kr * 0.46, 0.74], [0, 0.78]], { seg: 52, mat: RM.BROWN }), toZ); for (let i = 0; i < 30; i++) { const c = Math.cos(i / 30 * 6.2832) * kr * 0.73, q = Math.sin(i / 30 * 6.2832) * kr * 0.73; kn.add(rod([c, q, 0.3], [c * 0.96, q * 0.96, 0.62], 0.035, { mat: RM.BROWN, seg: 8 })); } box(kn, 0.06, kr * 0.2, 0.03, RM.ENAMEL, trans(0, kr * 0.87, 0.24), 0.01);
    items.knoflik = { meshData: kn, T: mul(TR, trans(R.knob.x, R.knob.y, 0.06)), group: 'spojeni' }; face.spojeni = { T: mul(TR, trans(0, 0, 0.1)), w: R.w * P.rs, h: R.h * P.rs };
    // telefon: bakelitový hřbet se svažuje k číselníku, sluchátko leží ve vidlici
    const px = N ? -3.05 : -2.1, TP = chain(T0, trans(px, -1, N ? 0.35 : 0.5), scale(P.ps)), ph = loft([[0, 2.46, 2.26], [0.05, 2.56, 2.36], [0.14, 2.56, 2.36], [0.2, 2.48, 2.26], [0.36, 2.34, 2.06, -0.03], [0.6, 1.84, 1.6, -0.17], [0.82, 1.42, 1.18, -0.3], [1.0, 1.2, 0.92, -0.37], [1.2, 1.12, 0.74, -0.4], [1.36, 1.3, 0.72, -0.4], [1.42, 1.26, 0.68, -0.4]], RM.PHONE, 0.5);
    { const D = chain(trans(0, 0.61, 0.68), rot(0.58, 1, 0, 0)); ph.add(lathe([[0, 0], [0.64, 0, RM.GOLD, 1], [0.64, 0.06], [0.61, 0.09, RM.BAKELITE, 1], [0.58, 0.12], [0, 0.12]], { seg: 48, mat: RM.GOLD }), D); decal(ph, 'ciselnik', 1.14, chain(D, trans(0, 0.126, 0), rot(-Math.PI / 2, 1, 0, 0))); ph.add(lathe([[0, 0.1], [0.2, 0.12, RM.GOLD, 1], [0.18, 0.17], [0, 0.18]], { seg: 28, mat: RM.GOLD }), D); box(ph, 0.05, 0.05, 0.24, RM.STEEL, chain(D, trans(0.42, 0.16, 0.3), rot(0.9, 0, 1, 0)), 0.02); }
    for (const s of [-1, 1]) for (const z of [-1, 1]) ph.add(loft([[1.3, 0.34, 0.2, -0.4 + z * 0.3], [1.55, 0.3, 0.17, -0.4 + z * 0.33], [1.86, 0.22, 0.13, -0.4 + z * 0.36]], RM.PHONE, 0.7, 20), trans(s * 0.5, 0, 0));
    const hs = new Mesh(), Q = []; for (let i = 0; i <= 30; i++) { const x = (i / 15 - 1) * 1.42, k = Math.abs(x / 1.42), y = 0.66 - 0.22 * k * k, T = norm([1, -0.44 * x / 2.0164, 0]), U = cross(T, [0, 0, 1]), ru = 0.165 + 0.12 * k ** 5, rv = 0.215 + 0.08 * k ** 5; Q.push(Array.from({ length: 28 }, (_, j) => { const t = j / 28 * 6.2832, a = pow(Math.cos(t), 0.8) * ru, b = pow(Math.sin(t), 0.8) * rv; return [x + U[0] * a, y + U[1] * a, b]; })); } hs.add(skin(Q, RM.PHONE));
    for (const s of [-1, 1]) { const C = chain(trans(s * 1.32, 0.08, 0), rot(-s * 0.26, 0, 0, 1)); hs.add(lathe([[0, -0.3], [0.37, -0.3, RM.PHONE, 1], [0.41, -0.4], [0.47, -0.45], [0.55, -0.43], [0.59, -0.35], [0.59, -0.22], [0.55, -0.04], [0.45, 0.16], [0.33, 0.32], [0.24, 0.42], [0, 0.46]], { seg: 44, mat: RM.PHONE }), C); decal(hs, 'mrizka', 0.68, chain(C, trans(0, -0.305, 0), toZ)); }
    ph.add(lathe([[0, 0], [0.13, 0, RM.PHONE, 1], [0.12, 0.1], [0.075, 0.24], [0, 0.26]], { seg: 20, mat: RM.PHONE }), chain(trans(-1.12, 0.36, -0.35), rot(Math.PI / 2, 0, 0, 1))); // průchodka šňůry na levém boku
    items.telefon = { meshData: ph, T: TP, group: 'spojeni' }; items.sluchatko = { meshData: hs, T: mul(TP, trans(0, 1.02, -0.4)), group: 'spojeni' }; for (let i = 0; i < CORD; i++) items['snura' + i] = { meshData: coil(!i, i === CORD - 1), T: TP, hide: true };
    { const c = [0, 1, 2].map((r) => T0[12 + r]); if (!N) occ([-17, -3.6, c[2]], [2.2, 2.6, W / 2]); const q = [0, 1, 2].map((r) => TR[12 + r] - T0[8 + r] * 1.3 * P.rs), a = 3.3 * P.rs, b = 3.1 * P.rs, d = 1.3 * P.rs; occ(q, N ? [a, b, d] : [d, b, a]); }
    hitT('spojeni', T0, [-W / 2, -1.4, -2.2], [N ? 2.1 : W / 2, 0.6, 2.3]); hitT('spojeni', TR, [-3.4, -3.2, -2.6], [3.4, 3.4, 0.6]); }
  // ---- jističe: litinová skříň s dvířky, uvnitř řada šesti černých otočných páček; každá je jedno nastavení ----
  { const T0 = P.fuse, F = BREAKERS, g = new Mesh(), M = RM.SLATE, W = F.w + 0.4, H = F.h + 0.4, y1 = H / 2 + 0.12, top = 14 - T0[13];
    box(g, W + 0.3, H + 0.3, 0.6, M, trans(0, 0, -0.66), 0.14); for (const s of [-1, 1]) { box(g, W + 0.1, 0.24, 0.9, M, trans(0, s * H / 2, 0), 0.07); box(g, 0.24, H + 0.1, 0.9, M, trans(s * W / 2, 0, 0), 0.07); for (const b of [-1, 1]) { g.add(cyl(0.3, 0.5, { mat: M, seg: 20, bevel: 0.06 }), chain(trans(s * (W / 2 + 0.2), b * (H / 2 + 0.2), -0.72), toZ)); g.add(ball(0.12, { mat: RM.BRASS, seg: 12 }), trans(s * (W / 2 + 0.2), b * (H / 2 + 0.2), -0.22)); } }
    g.add(slab(F.w - 0.1, F.h - 0.1, 0.04, 0.12, RM.BROWN), trans(0, 0, -0.34)); for (const [x, y] of [[-2.7, 1.9], [2.7, 1.9], [-2.7, -1.9], [2.7, -1.9]]) g.add(cyl(0.09, 0.05, { mat: RM.GOLD, seg: 6 }), chain(trans(x, y, -0.33), toZ)); decal(g, 'vyrobce', 2.1, trans(0, -1.76, -0.312)); // pertinaxová deska, na ní šest litinových paketových vypínačů
    for (const [i, [x, y]] of F.at.entries()) { box(g, 0.86, 1.36, 0.26, M, trans(x, y, -0.28), 0.12); for (const b of [-1, 1]) g.add(cyl(0.05, 0.03, { mat: RM.GOLD, seg: 12 }), chain(trans(x + b * 0.32, y - b * 0.56, -0.15), toZ)); g.add(lathe([[0, 0], [0.43, 0, M, 1], [0.41, 0.07], [0.37, 0.1, RM.GOLD, 1], [0.35, 0.12], [0.33, 0.12, RM.ENAMEL, 1], [0, 0.12]], { seg: 40, mat: M }), chain(trans(x, y, -0.16), toZ)); decal(g, 'poloha', 0.68, trans(x, y, -0.036));
      g.add(cyl(0.17, 0.02, { mat: RM.DARK, seg: 24 }), chain(trans(x, y, -0.05), toZ)); box(g, 0.1, 0.1, 0.12, RM.GOLD, trans(x, y, -0.02), 0.02); for (const b of [-1, 1]) box(g, 0.05, 0.11, 0.05, RM.GOLD, trans(x + b * 0.11, y, -0.02), 0.01); // prázdná objímka, dokud je páčka na místě, není vidět
      g.add(slab(0.88, 0.62, 0.04, 0.05, RM.GOLD, 3), trans(x, y - 1.48, -0.31)); g.add(slab(0.8, 0.54, 0.05, 0.03, RM.ENAMEL, 3), trans(x, y - 1.48, -0.3)); }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.66, b = (i - 2.5) * 0.3, z = -0.5, r = { mat: RM.CREAM, seg: 12 }; g.add(cyl(0.19, 0.34, { mat: RM.BRASS, seg: 16, bevel: 0.03 }), trans(a, y1, z)); const Q = [[a, y1 + 0.3], [a, y1 + 0.8], [b, y1 + 1.9], [b, top]]; for (let k = 0; k < 3; k++) { g.add(rod([...Q[k], z], [...Q[k + 1], z], 0.12, r)); if (k) g.add(ball(0.122, r), trans(...Q[k], z)); } }
    box(g, 2.1, 0.26, 0.34, RM.CREAM, trans(0, y1 + 2.4, -0.44), 0.05); items.skrin = { meshData: g, T: T0, group: 'jistice' };
    const d = new Mesh(), c = W / 2; box(d, W + 0.16, H + 0.16, 0.18, M, trans(c, 0, 0), 0.08); d.add(slab(W - 0.6, H - 0.6, 0.1, 0.3, M), trans(c, 0, 0.12)); for (const y of [-1.25, 1.25]) { box(d, 1.0, 0.24, 0.2, M, trans(W - 0.35, y, 0.24), 0.08); d.add(cyl(0.17, 0.2, { mat: M, seg: 18 }), chain(trans(W - 0.12, y, 0.1), toZ)); d.add(rod([-0.02, y - 0.35, 0.02], [-0.02, y + 0.35, 0.02], 0.12, { mat: M, seg: 14 })); }
    decal(d, 'napeti', 2.7, trans(c, 0.75, 0.18)); d.add(slab(1.5, 0.72, 0.03, 0.03, RM.BAKELITE, 2), trans(c, -0.65, 0.18)); d.add(cyl(0.25, 0.02, { mat: RM.RED, seg: 24 }), chain(trans(c + 0.4, -0.65, 0.195), toZ)); for (const k of [0.16, 0, -0.16]) box(d, 0.6, 0.05, 0.01, RM.BRASS, trans(c - 0.32, -0.65 + k, 0.2), 0.004); decal(d, 'navod', 2.4, chain(trans(c, 0, -0.1), rot(Math.PI, 0, 1, 0)));
    items.dvirka = { meshData: d, T: mul(T0, trans(-W / 2, 0, 0.56)), group: 'jistice' };
    const k = new Mesh(); k.add(lathe([[0, 0], [0.25, 0, RM.BAKELITE, 1], [0.25, 0.06], [0.21, 0.12], [0, 0.12]], { seg: 32, mat: RM.BAKELITE }), toZ);
    k.add(skin([[0.1, 0.2, 0.86], [0.2, 0.22, 0.92], [0.36, 0.2, 0.9], [0.44, 0.15, 0.84], [0.47, 0.08, 0.76]].map(([z, w, h]) => Array.from({ length: 36 }, (_, j) => { const t = j / 36 * 6.2832; return [-w / 2 * pow(Math.cos(t), 0.9), h / 2 * pow(Math.sin(t), 0.75), z]; })), RM.BAKELITE)); box(k, 0.035, 0.24, 0.02, RM.ENAMEL, trans(0, 0.24, 0.468), 0.008); k.add(ball(0.05, { mat: RM.GOLD, seg: 14 }), trans(0, 0, 0.455)); meshes.jistic = k; const lp = new Mesh(); lp.add(ball(0.085, { mat: RM.BULB, seg: 16 }), trans(0, 0, 0)); meshes.kontrolka = lp;
    F.at.forEach(([x, y], i) => { items['jistic' + i] = { mesh: 'jistic', T: mul(T0, trans(x, y, -0.04)), group: 'jistice' }; g.add(lathe([[0, 0], [0.16, 0, RM.GOLD, 1], [0.16, 0.06], [0.11, 0.09, RM.GOLD, 1], [0, 0.05]], { seg: 24, mat: RM.GOLD }), chain(trans(x, y + 0.98, -0.33), toZ)); items['kontrolka' + i] = { mesh: 'kontrolka', T: mul(T0, trans(x, y + 0.98, -0.25)), lit: 1 }; });
    face.jistice = { T: mul(T0, trans(0, 0, 0.1)), w: F.w, h: F.h }; hitT('jistice', T0, [-W / 2 - 0.4, -H / 2 - 0.4, -0.9], [W / 2 + 0.4, H / 2 + 0.4, 0.9]); { const q = [0, 1, 2].map((r) => T0[12 + r]); occ(q, N ? [3.2, 2.4, 0.6] : [0.6, 2.4, 3.2]); } }
  // ---- lístek na hraně stolu: rozehraná partie ----
  { const t = new Mesh(); t.add(slab(2.9, 0.86, 0.02, 0.05, RM.PAPER2, 3), trans(0, 0, 0)); for (const s of [-1, 1]) box(t, 0.5, 0.2, 0.01, RM.PAPER, chain(trans(s * 1.36, 0.36, 0.014), rot(s * -0.5, 0, 0, 1)), 0.004); items.listek = { meshData: t, T: chain(trans(-2.7, -0.42, 5.29), rot(-0.03, 0, 0, 1)), group: 'zpatky', hide: true }; hit('zpatky', [-4.2, -0.9, 5.2], [-1.2, 0.05, 5.6]); face.listek = { T: chain(trans(-2.7, -0.42, 5.31), rot(-0.03, 0, 0, 1)), w: 2.9, h: 0.86 }; }
  decal(S, 'nazev', P.title[2], N ? chain(trans(0, -6.97, 7.5), rot(-Math.PI / 2, 1, 0, 0)) : trans(P.title[0], P.title[1], -16.95)); // na telefonu je název šablonou na podlaze, zeď je plná
  return { static: S, items, boxes, meshes, hits, face };
}

// ---------- plátna: šum a nápisy ----------
export function grain(size = 512) { // dlaždicový šum: R jemný, G skvrny, B flíčky, A výška
  const o = new Uint8Array(size * size * 4); let s = 7; const r = () => (s = Math.imul(s ^ (s >>> 15), s | 1) + 0x6D2B79F5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const lay = (n, ...to) => { // vrstva hladkého šumu o n × n uzlech se rovnou přičte do kanálů: [kanál, váha]
    const g = Float32Array.from({ length: n * n }, r), I = new Int32Array(size), J = new Int32Array(size), A = new Float32Array(size), row = new Float32Array(n + 1), T = to.map(([c, k]) => [sum[c], k]);
    for (let x = 0; x < size; x++) { const X = x / size * n, i = Math.floor(X), u = X - i; I[x] = i; J[x] = (i + 1) % n; A[x] = u * u * (3 - 2 * u); }
    for (let y = 0; y < size; y++) { const p = I[y] * n, q = J[y] * n, b = A[y]; for (let i = 0; i < n; i++) row[i] = g[p + i] * (1 - b) + g[q + i] * b; for (let x = 0, k = y * size; x < size; x++, k++) { const v = row[I[x]], w = v + (row[J[x]] - v) * A[x]; for (let c = 0; c < T.length; c++) T[c][0][k] += w * T[c][1]; } }
  }, sum = [0, 1, 2, 3].map(() => new Float32Array(size * size));
  lay(8, [1, 0.5]); lay(17, [1, 0.3]); lay(41, [1, 0.2], [3, 0.35]); lay(97, [0, 0.45], [3, 0.4]); lay(256, [0, 0.55], [3, 0.25]); lay(6, [2, 0.35]); lay(29, [2, 0.4]); lay(75, [2, 0.25]);
  for (let c = 0; c < 4; c++) { const S = sum[c]; for (let k = 0; k < S.length; k++) o[k * 4 + c] = 255 * S[k]; }
  return { data: o, size };
}

export function atlas(list, W = 2048, H = 2304) { // [{ n, w, h, draw(ctx, w, h) }]
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), uv = {}, asp = {}, px = {};
  let X = 4, Y = 4, row = 0;
  for (const it of [...list].sort((a, b) => b.h - a.h)) {
    if (X + it.w + 4 > W) { X = 4; Y += row + 8; row = 0; }
    x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, it.w, it.h); x.clip(); it.draw(x, it.w, it.h); x.restore();
    if (Y + it.h > H) console.warn('Atlas je plný:', it.n); uv[it.n] = [X / W, 1 - (Y + it.h) / H, (X + it.w) / W, 1 - Y / H]; asp[it.n] = it.h / it.w; px[it.n] = [X, Y, it.w, it.h]; X += it.w + 8; row = Math.max(row, it.h);
  }
  return { canvas: c, uv, asp, px };
}
