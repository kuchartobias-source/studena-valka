// Místnost krytu: stěny, světla, nábytek a věci, které něco dělají. Stejné jednotky jako stůl (1 = pole šachovnice).
import { Mesh, lathe, roundBox, cyl, ball, rod, trans, rot, scale, mul } from './shapes.js?v=3';
import { chain, cross, norm } from './mat.js?v=3';

export const RM = { WALL: 32, WALL2: 33, CEIL: 34, FLOOR: 35, FLOOR2: 36, DECAL: 37, TUBE: 38, BULB: 39, RED: 40, DOOR: 41, IRON: 42, WOOD: 43, ENAMEL: 44, BAKELITE: 45, BRASS: 46, GREEN: 47, PHONE: 48, PAPER: 49, CREAM: 50, GREY: 51, OLIVE: 52, STEEL: 53, RUBBER: 54, CORK: 55, BOARD: 56, KRAFT: 57, DIAL: 58, BLUE: 59, PAPER2: 60, PAPER3: 61, SLATE: 62, KRAFT2: 63 };
export const RMATS = { // barva, drsnost, kov, lak
  32: ['#64856d', 0.4, 0, 0], 33: ['#d9d2b6', 0.8, 0, 0], 34: ['#b2ae9e', 0.95, 0, 0], 35: ['#8f9788', 0.4, 0, 0], 36: ['#56625a', 0.4, 0, 0], 37: ['#ffffff', 0.5, 0, 0], 38: ['#ffffff', 0.4, 0, 0], 39: ['#ffffff', 0.4, 0, 0],
  40: ['#a8321f', 0.38, 0, 0.5], 41: ['#7d958e', 0.46, 0, 0.35], 42: ['#4b514d', 0.5, 0.3, 0], 43: ['#7c5a37', 0.55, 0, 0.3], 44: ['#e8e4d4', 0.25, 0, 0.8], 45: ['#191816', 0.25, 0, 0.9], 46: ['#c0924a', 0.36, 0.4, 0.2], 47: ['#587563', 0.44, 0, 0.5],
  48: ['#b3241a', 0.22, 0, 1], 49: ['#f6eaca', 0.92, 0, 0], 50: ['#d3c9a6', 0.4, 0, 0.5], 51: ['#98a196', 0.5, 0.1, 0.2], 52: ['#7a8058', 0.6, 0, 0.1], 53: ['#aab1ab', 0.36, 0.35, 0.3], 54: ['#1b1d1b', 0.85, 0, 0],
  55: ['#b0814c', 0.96, 0, 0], 56: ['#7d4c24', 0.5, 0, 0.25], 57: ['#d8b777', 0.9, 0, 0], 58: ['#ffffff', 0.3, 0, 0.3], 59: ['#2c5a8a', 0.34, 0, 0.6], 60: ['#f3e3ae', 0.92, 0, 0], 61: ['#dbe5e1', 0.92, 0, 0], 62: ['#3a4140', 0.55, 0, 0.2], 63: ['#c9a262', 0.9, 0, 0],
};

const quad = (g, o, u, v, n, m, uv = [0, 0, 1, 1]) => { // o + u·s + v·t
  const p = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t], a = (s, t) => [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t];
  g.quad(g.vert(p(0, 0), n, a(0, 0), m), g.vert(p(1, 0), n, a(1, 0), m), g.vert(p(1, 1), n, a(1, 1), m), g.vert(p(0, 1), n, a(0, 1), m));
};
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
// Kroucená šňůra délky 1 podél osy y; stůl ji natáhne mezi telefon a sluchátko
function coil(turns = 24, R = 0.13, r = 0.045, m = RM.PHONE) {
  const g = new Mesh(), n = turns * 14, k = 6; let row = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * 6.2832, c = [Math.cos(a), 0, Math.sin(a)], e = Math.min(1, t * 14, (1 - t) * 14), b = cross(norm([-Math.sin(a) * R * turns * 6.28, 0.5, Math.cos(a) * R * turns * 6.28]), c), now = []; for (let j = 0; j <= k; j++) { const q = j / k * 6.2832, N = [0, 1, 2].map((x) => c[x] * Math.cos(q) + b[x] * Math.sin(q)); now.push(g.vert([c[0] * R * e + N[0] * r, t + N[1] * r * 0.12, c[2] * R * e + N[2] * r], N, [0, 0], m)); } if (i) for (let j = 0; j < k; j++) g.quad(row[j], row[j + 1], now[j + 1], now[j]); row = now; }
  return g;
}

// ---------- rozvržení: široká obrazovka a telefon na výšku (tam je všechno na jedné stěně) ----------
export const SHEET = (N) => (N ? { w: 3.3, h: 6.1 } : { w: 3.7, h: 4.5 });       // papír na deskách
export const BOARD = (N) => (N ? { w: 6, h: 8.1, cols: 3, rows: 4 } : { w: 8.4, h: 5.9, cols: 4, rows: 3 }); // nástěnka
export const notes = (N) => { // lístky na nástěnce: střed, rozměr a pootočení (stejná čísla používá korek i stránka)
  const B = BOARD(N), w = (B.w - 0.5) / B.cols, h = (B.h - 0.5) / B.rows, R = [-0.03, 0.022, -0.012, 0.034, 0.018, -0.026, 0.03, -0.016, -0.022, 0.028, -0.034, 0.014], L = [];
  for (let i = 0; i < B.cols * B.rows; i++) L.push({ x: -B.w / 2 + 0.25 + w * (i % B.cols + 0.5) + Math.sin(i * 7.1) * 0.05, y: B.h / 2 - 0.25 - h * ((i / B.cols | 0) + 0.5) + Math.cos(i * 4.3) * 0.04, w: w * 0.9, h: h * 0.89, r: R[i % 12] }); return L;
};
export const RADIO = { w: 6.4, h: 6, dial: { x: 0, y: 1.42, w: 5.6, h: 2.62 }, keys: [{ x: -2.03, y: -1.0, w: 1.5, h: 1.12 }, { x: -0.33, y: -1.0, w: 1.5, h: 1.12 }], knob: { x: 1.86, y: -1.28, r: 0.84 } };
export const FUSES = { w: 5.6, h: 6, at: [[-1.72, 1.0], [0, 1.0], [1.72, 1.0], [-1.72, -1.5], [0, -1.5], [1.72, -1.5]] };
export function plan(N) {
  return N
    ? { N, lo: [-10.4, -7, -17], hi: [10.4, 14, 23.5], tube: 5.4, desk: at(-1.6, 0, -14.4), deskW: 10.2, cab: [-8.6], board: [-6.85, 7.95], book: [0, 5.3, 0.85], door: [7, 0.74], clock: [0, 10.25, 0.72], fuse: at(6.95, 7.55, -16.5), title: [0, 0, 10.6], open: 1 }
    : { N, lo: [-19, -7, -17], hi: [19, 14, 22], tube: 8.5, desk: at(-16.6, 0, -5.6, Math.PI / 2), deskW: 11.4, cab: [-16.6, -13.35, -10.1], board: [-7.7, 7.2], book: [5.9, 2.0, 1], door: [13.4, 1], clock: [0, 7.1, 1], fuse: at(18.5, 2.3, -5.6, -Math.PI / 2), title: [0.35, -0.75, 16.6], open: 5 };
}

export function shell(P) {
  const g = new Mesh(), [x0, y0, z0] = P.lo, [x1, y1, z1] = P.hi, W = x1 - x0, H = y1 - y0, D = z1 - z0;
  quad(g, [x0, y0, z0], [W, 0, 0], [0, H, 0], [0, 0, 1], RM.WALL); quad(g, [x1, y0, z1], [-W, 0, 0], [0, H, 0], [0, 0, -1], RM.WALL);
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
  lamp.add(lathe([[0, 9.2, RM.ENAMEL], [0.66, 9.06, RM.ENAMEL], [1.46, 8.52, RM.ENAMEL], [2.03, 8.06, RM.ENAMEL, 1], [2.1, 8.06, RM.GREEN, 1], [2.06, 8.14], [1.5, 8.64], [0.7, 9.2], [0.42, 9.44], [0.36, 9.92], [0.2, 10.02], [0, 10.02]], { seg: 56, mat: RM.GREEN }), trans(0, 1.9, 0));
  lamp.add(ball(0.42, { mat: RM.BULB, seg: 20 }), trans(0, 10.6, 0));
  items.lampa = { meshData: lamp, T: N ? chain(trans(0, 14 * 0.38, 0), scale(0.62)) : trans(0, 0, 0), over: true }; // shora by zakrývala desku, proto ji stůl z výšky nekreslí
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

  // ---- severní stěna: kartotéka ----
  const drawer = new Mesh(); box(drawer, 2.86, 2.36, 0.16, RM.GREY, trans(0, 0, 0), 0.05); box(drawer, 0.9, 0.12, 0.3, RM.STEEL, trans(0, 0.12, 0.2), 0.04); box(drawer, 1.3, 0.55, 0.06, RM.STEEL, trans(0, 0.68, 0.09), 0.02); box(drawer, 1.18, 0.43, 0.04, RM.PAPER, trans(0, 0.68, 0.115), 0.01);
  for (const s of [-1, 1]) box(drawer, 0.07, 1.5, 2.9, RM.OLIVE, trans(s * 1.29, -0.35, -1.5), 0.02); box(drawer, 2.6, 0.07, 2.9, RM.OLIVE, trans(0, -1.06, -1.5), 0.02); box(drawer, 2.6, 1.5, 0.07, RM.OLIVE, trans(0, -0.35, -2.94), 0.02); meshes.drawer = drawer;
  P.cab.forEach((x, i) => { box(S, 3.15, 10.4, 3.3, RM.GREY, trans(x, -1.75, -15.2), 0.08); box(S, 3.2, 0.3, 3.4, RM.IRON, trans(x, -6.9, -15.2), 0.04); for (let k = 0; k < 4; k++) items['zasuvka' + (i * 4 + k)] = { mesh: 'drawer', T: trans(x, 2.1 - k * 2.5, -13.5), group: 'archiv' }; });
  { const a = P.cab[0], b = P.cab.at(-1), c = (a + b) / 2; occ([c, -1.75, -15.2], [(b - a) / 2 + 1.6, 5.2, 1.65]); hit('archiv', [a - 1.6, -7, -17], [b + 1.6, 3.5, -13.2]); }
  // spisy v zásuvce: deska s ouškem vlevo, uprostřed nebo vpravo
  for (const [k, t] of (N ? [-0.62, 0.62] : [-0.82, 0, 0.82]).entries()) { const g = new Mesh(), tw = N ? 1.16 : 0.78; g.add(slab(2.42, 1.35, 0.035, 0.04, k % 2 ? RM.KRAFT2 : RM.KRAFT, 3), trans(0, 0, 0)); box(g, tw, 0.5, 0.034, k % 2 ? RM.KRAFT2 : RM.KRAFT, trans(t, 0.8, 0), 0.015); box(g, 2.3, 1.2, 0.05, RM.PAPER, trans(0.03, -0.02, -0.045), 0.01); meshes['slozka' + k] = g; }
  // ---- hodiny posledního soudu ----
  { const [cx, cy, k] = P.clock, C = (z) => chain(trans(cx, cy, z), scale(k)); S.add(lathe([[0, 0], [2.75, 0, RM.BAKELITE, 1], [2.75, 0.3], [2.6, 0.5], [2.42, 0.5, RM.BAKELITE, 1], [2.36, 0.3, RM.BAKELITE, 1], [0, 0.3, RM.ENAMEL]], { seg: 64, mat: RM.BAKELITE }), mul(C(-17), toZ)); decal(S, 'hodiny', 4.72, C(-17 + 0.32 * k));
    const hand = (l, w, m) => { const g = new Mesh(); box(g, w, l, 0.06, m, trans(0, l / 2 - 0.35, 0), 0.02); g.add(cyl(w * 1.3, 0.12, { mat: m, seg: 20 }), chain(trans(0, 0, -0.06), toZ)); return g; };
    items.rucicka_h = { meshData: hand(1.55, 0.2, RM.BAKELITE), T: C(-17 + 0.42 * k), clock: 'h' }; items.rucicka_m = { meshData: hand(2.35, 0.13, RM.RED), T: C(-17 + 0.5 * k), clock: 'm' }; }
  // ---- nástěnka výcviku: korek v rámu a přišpendlené lístky ----
  { const B = BOARD(N), T = trans(P.board[0], P.board[1], -16.9), g = new Mesh(); box(g, B.w, B.h, 0.12, RM.CORK, trans(0, 0, 0), 0.02); for (const s of [-1, 1]) { box(g, B.w + 0.5, 0.26, 0.26, RM.WOOD, trans(0, s * (B.h / 2 + 0.12), 0.04), 0.05); box(g, 0.26, B.h + 0.5, 0.26, RM.WOOD, trans(s * (B.w / 2 + 0.12), 0, 0.04), 0.05); }
    notes(N).forEach((n, i) => { const L = chain(trans(n.x, n.y, 0.085), rot(n.r, 0, 0, 1)); g.add(slab(n.w, n.h, 0.02, 0.012, [RM.PAPER, RM.PAPER2, RM.PAPER3][(i * 5 + (i >> 2)) % 3], 2), L); g.add(ball(0.075, { mat: [RM.RED, RM.BLUE, RM.RED][i % 3], seg: 14 }), mul(L, trans(0, n.h / 2 - 0.12, 0.07))); });
    items.nastenka = { meshData: g, T, group: 'vycvik' }; items.listkyInk = { meshData: one('listky', B.w), T: mul(T, trans(0, 0, 0.104)), group: 'vycvik' }; face.vycvik = { T: mul(T, trans(0, 0, 0.1)), w: B.w, h: B.h }; hitT('vycvik', T, [-B.w / 2 - 0.3, -B.h / 2 - 0.3, -0.1], [B.w / 2 + 0.3, B.h / 2 + 0.3, 0.3]); }
  // ---- předpis na poličce ----
  { const [x, y, k] = P.book; box(S, 3.9 * k, 0.35 * k, 1.1, RM.WOOD, trans(x, y, -16.4), 0.05); for (const s of [-1, 1]) box(S, 0.16, 0.8 * k, 0.9, RM.IRON, trans(x + s * 1.6 * k, y - 0.55 * k, -16.5), 0.03);
    const b = new Mesh(); box(b, 2.3, 3.1, 0.07, RM.OLIVE, trans(0, 1.55, 0.2), 0.03); box(b, 2.3, 3.1, 0.07, RM.OLIVE, trans(0, 1.55, -0.2), 0.03); box(b, 0.09, 3.1, 0.46, RM.OLIVE, trans(-1.12, 1.55, 0), 0.03); box(b, 2.16, 2.94, 0.34, RM.PAPER, trans(0.02, 1.55, 0), 0.01); decal(b, 'kniha', 2.24, trans(0.02, 1.55, 0.238));
    items.predpis = { meshData: b, T: chain(trans(x, y + 0.18 * k, -16.35), rot(-0.12, 1, 0, 0), scale(k)), group: 'predpisy' }; hit('predpisy', [x - 2 * k, y - 0.9 * k, -17], [x + 2 * k, y + 3.6 * k, -15.4]); }
  // ---- tlakové dveře: zvenku zajištěné, kolem se dá jen lomcovat ----
  { const [x, k] = P.door, y0 = P.lo[1], T = chain(trans(x, y0, -16.6), scale(k, k, 1), trans(0, 6.9, 0)), D = new Mesh(); box(D, 7.2, 13.4, 0.9, RM.DOOR, trans(0, 0, 0), 0.5); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, 3.6, 0.55), 0.08); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, -3.6, 0.55), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(-2.2, 0, 0.5), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(2.2, 0, 0.5), 0.08);
    for (const y of [-4.6, 4.6]) { box(D, 1.7, 0.55, 0.5, RM.IRON, trans(-3.4, y, 0.4), 0.08); D.add(cyl(0.34, 1.3, { mat: RM.IRON, seg: 18 }), trans(-3.95, y - 0.65, 0.35)); }
    decal(D, 'dvere', 3.4, trans(0, 5.05, 0.47)); items.dvere = { meshData: D, T, group: 'vychod' };
    box(S, 8.6 * k, 0.8 * k, 0.8, RM.IRON, trans(x, y0 + 14.1 * k, -16.7), 0.1); for (const s of [-1, 1]) box(S, 0.8 * k, 14.2 * k, 0.8, RM.IRON, trans(x + s * 4 * k, y0 + 7 * k, -16.7), 0.1); occ([x, y0 + 7 * k, -16.8], [4.3 * k, 7.3 * k, 0.5]);
    const w = new Mesh(), R = 1.15; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, b = (i + 1) / 40 * 6.2832; w.add(rod([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], 0.1, { mat: RM.RED, seg: 10 })); } for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5; w.add(rod([0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.08, { mat: RM.RED, seg: 10 })); } w.add(cyl(0.26, 0.9, { mat: RM.STEEL, seg: 20 }), chain(trans(0, 0, -0.7), toZ));
    items.kolo = { meshData: w, T: chain(T, trans(0, 0.3, 1.0), scale(1.12)), group: 'vychod' }; hit('vychod', [x - 4 * k, y0, -17], [x + 4 * k, y0 + 14 * k, -15]); }
  // ---- stůl spojení: rádio a telefon ----
  { const T0 = P.desk, g = new Mesh(), W = P.deskW, R = RADIO, rx = N ? 1.5 : 1.9, TR = mul(T0, trans(rx, 2.02, 0.4)); // TR = střed čelní desky rádia
    box(g, W, 0.4, 4.6, RM.WOOD, trans(0, -1.2, 0), 0.08); for (const s of [-1, 1]) box(g, 2.4, 5.4, 4.2, RM.GREY, trans(s * (W / 2 - 1.4), -4.2, 0), 0.08); S.add(g, T0);
    const r = new Mesh(); box(r, R.w, R.h, 2.6, RM.GREEN, trans(0, 0, -1.32), 0.16); r.add(slab(R.w - 0.3, R.h - 0.3, 0.05, 0.12, RM.GREY), trans(0, 0, 0)); r.add(slab(R.dial.w + 0.34, R.dial.h + 0.34, 0.07, 0.16, RM.STEEL), trans(R.dial.x, R.dial.y, 0.03)); r.add(slab(R.dial.w + 0.12, R.dial.h + 0.12, 0.05, 0.1, RM.RUBBER), trans(R.dial.x, R.dial.y, 0.05));
    for (const k of R.keys) r.add(slab(k.w + 0.16, k.h + 0.16, 0.05, 0.08, RM.RUBBER), trans(k.x, k.y, 0.02)); r.add(cyl(R.knob.r + 0.2, 0.05, { mat: RM.RUBBER, seg: 44 }), chain(trans(R.knob.x, R.knob.y, 0.01), toZ));
    for (let i = 0; i < 9; i++) r.add(slab(3.2, 0.07, 0.04, 0.03, RM.RUBBER, 2), trans(-1.19, -1.98 - i * 0.1, 0.02)); // mřížka reproduktoru
    for (const a of [-1, 1]) for (const b of [-1, 1]) r.add(ball(0.08, { mat: RM.STEEL, seg: 12 }), trans(a * (R.w / 2 - 0.3), b * (R.h / 2 - 0.3), 0.02)); for (const s of [-1, 1]) { box(r, 0.16, 0.16, 0.5, RM.STEEL, trans(s * 1.2, R.h / 2 + 0.2, -1.2), 0.04); } r.add(rod([-1.2, R.h / 2 + 0.3, -1.2], [1.2, R.h / 2 + 0.3, -1.2], 0.1, { mat: RM.RUBBER, seg: 12 }));
    items.radio = { meshData: r, T: TR, group: 'spojeni' }; items.stupnice = { meshData: one('stupnice', R.dial.w, RM.DIAL), T: mul(TR, trans(R.dial.x, R.dial.y, 0.08)), group: 'spojeni', lit: 0.25 };
    const nd = new Mesh(); box(nd, 0.045, R.dial.h * 0.36, 0.03, RM.RED, trans(0, 0, 0), 0.01); items.rafika = { meshData: nd, T: mul(TR, trans(R.dial.x - 2.3, R.dial.y + R.dial.h * 0.3, 0.11)), group: 'spojeni' };
    R.keys.forEach((k, i) => { const q = new Mesh(); q.add(slab(k.w, k.h, 0.34, 0.07, i ? RM.RED : RM.BLUE), trans(0, 0, 0)); decal(q, i ? 'vychod' : 'zapad', k.w * 0.92, trans(0, 0, 0.175)); items['klavesa' + i] = { meshData: q, T: mul(TR, trans(k.x, k.y, 0.17)), group: 'spojeni' }; });
    const kn = new Mesh(); kn.add(lathe([[0, 0], [R.knob.r, 0, RM.BAKELITE, 1], [R.knob.r, 0.3], [R.knob.r * 0.94, 0.4], [R.knob.r * 0.72, 0.42, RM.BAKELITE, 1], [R.knob.r * 0.66, 0.62], [R.knob.r * 0.6, 0.66, RM.STEEL, 1], [0, 0.66]], { seg: 48, mat: RM.BAKELITE }), toZ); for (let i = 0; i < 24; i++) kn.add(rod([Math.cos(i / 24 * 6.2832) * R.knob.r, Math.sin(i / 24 * 6.2832) * R.knob.r, 0.02], [Math.cos(i / 24 * 6.2832) * R.knob.r, Math.sin(i / 24 * 6.2832) * R.knob.r, 0.32], 0.035, { mat: RM.BAKELITE, seg: 8 })); box(kn, 0.07, R.knob.r * 0.42, 0.04, RM.ENAMEL, trans(0, R.knob.r * 0.8, 0.42), 0.015);
    items.knoflik = { meshData: kn, T: mul(TR, trans(R.knob.x, R.knob.y, 0.04)), group: 'spojeni' }; face.spojeni = { T: mul(TR, trans(0, 0, 0.1)), w: R.w, h: R.h };
    const px = N ? -3.55 : -3.65, ph = new Mesh(); box(ph, 2.5, 0.9, 2.2, RM.PHONE, trans(0, 0.45, 0), 0.34); ph.add(cyl(0.78, 0.2, { mat: RM.BAKELITE, seg: 32, bevel: 0.05 }), chain(trans(0, 0.88, 0.25), rot(0.35, 1, 0, 0))); ph.add(cyl(0.34, 0.24, { mat: RM.ENAMEL, seg: 24 }), chain(trans(0, 0.9, 0.26), rot(0.35, 1, 0, 0))); for (const s of [-1, 1]) box(ph, 0.5, 0.5, 0.5, RM.PHONE, trans(s * 0.62, 1.05, -0.6), 0.12);
    const hs = new Mesh(); hs.add(rod([-1.3, 0.1, 0], [1.3, 0.1, 0], 0.2, { mat: RM.PHONE, seg: 20 })); for (const s of [-1, 1]) { hs.add(lathe([[0, -0.36], [0.5, -0.36, RM.PHONE, 1], [0.52, -0.2], [0.34, 0.06], [0.2, 0.3], [0, 0.34]], { seg: 32, mat: RM.PHONE }), trans(s * 1.32, 0, 0)); decal(hs, 'mrizka', 0.78, chain(trans(s * 1.32, -0.365, 0), toZ)); }
    items.telefon = { meshData: ph, T: mul(T0, trans(px, -1, 0.6)), group: 'spojeni' }; items.sluchatko = { meshData: hs, T: mul(T0, trans(px, 0.36, 0)), group: 'spojeni' }; items.snura = { meshData: coil(), T: mul(T0, trans(px - 1.2, -0.6, 0.3)), hide: true };
    { const c = [0, 1, 2].map((r) => T0[12 + r]); N ? occ([c[0], -3.6, c[2]], [W / 2, 2.6, 2.3]) : occ([-17, -3.6, c[2]], [2.2, 2.6, W / 2]); const q = [0, 1, 2].map((r) => TR[12 + r] - TR[8 + r] * 1.3); occ(q, N ? [3.2, 3, 1.3] : [1.3, 3, 3.2]); }
    hitT('spojeni', T0, [-W / 2, -1.4, -2.2], [W / 2, 1.2, 2.3]); hitT('spojeni', TR, [-3.2, -3, -2.6], [3.2, 3.3, 0.6]); }
  // ---- pojistková skříň: šest porcelánových pojistek, každá je jedno nastavení ----
  { const T0 = P.fuse, F = FUSES, g = new Mesh(); box(g, F.w + 0.5, F.h + 0.5, 0.9, RM.GREY, trans(0, 0, -0.28), 0.08); box(g, F.w + 0.1, F.h + 0.1, 0.1, RM.SLATE, trans(0, 0, 0.16), 0.02); for (const s of [-1, 1]) { box(g, F.w + 0.6, 0.2, 0.36, RM.GREY, trans(0, s * (F.h / 2 + 0.2), 0.32), 0.04); box(g, 0.2, F.h + 0.6, 0.36, RM.GREY, trans(s * (F.w / 2 + 0.2), 0, 0.32), 0.04); }
    for (const [x, y] of F.at) { g.add(cyl(0.66, 0.24, { mat: RM.ENAMEL, seg: 32, bevel: 0.06 }), chain(trans(x, y, 0.2), toZ)); g.add(cyl(0.4, 0.05, { mat: RM.BRASS, seg: 24 }), chain(trans(x, y, 0.42), toZ)); g.add(slab(1.6, 0.66, 0.05, 0.06, RM.ENAMEL, 4), trans(x, y - 1.16, 0.23)); for (const s of [-1, 1]) g.add(ball(0.035, { mat: RM.IRON, seg: 8 }), trans(x + s * 0.72, y - 1.16, 0.26)); }
    for (const y of [2.05, -0.42]) box(g, F.w - 0.5, 0.05, 0.05, RM.BRASS, trans(0, y - 0.24, 0.22), 0.02); decal(g, 'napeti', 2.5, trans(0, 2.5, 0.225));
    for (const s of [-1, 0, 1]) { const top = N ? 14 - 7.55 : 14 - 2.3; g.add(rod([s * 1.1, F.h / 2 + 0.2, -0.2], [s * 1.1, top, -0.2], 0.13, { mat: RM.GREY, seg: 12 })); } items.skrin = { meshData: g, T: T0, group: 'pojistky' };
    if (!N) { const d = new Mesh(); box(d, 0.12, F.h + 0.5, F.w + 0.4, RM.GREY, trans(0, 0, F.w / 2 + 0.2), 0.04); decal(d, 'navod', 2.6, chain(trans(0.075, 0.7, F.w / 2 + 0.1), rot(Math.PI / 2, 0, 1, 0))); items.dvirka = { meshData: d, T: mul(T0, trans(-F.w / 2 - 0.35, 0, 0.3)), group: 'pojistky' }; }
    const fu = new Mesh(); fu.add(lathe([[0, 0], [0.36, 0, RM.BRASS, 1], [0.36, 0.12, RM.ENAMEL, 1], [0.56, 0.14], [0.6, 0.3], [0.56, 0.52], [0.44, 0.6, RM.ENAMEL, 1], [0.3, 0.6, RM.BRASS, 1], [0.27, 0.54, RM.BRASS, 1], [0, 0.54]], { seg: 36, mat: RM.ENAMEL }), toZ); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; fu.add(rod([Math.cos(a) * 0.565, Math.sin(a) * 0.565, 0.18], [Math.cos(a) * 0.565, Math.sin(a) * 0.565, 0.5], 0.05, { mat: RM.ENAMEL, seg: 8 })); } box(fu, 0.36, 0.05, 0.02, RM.RED, trans(0, 0, 0.56), 0.008); meshes.pojistka = fu;
    const lp = new Mesh(); lp.add(ball(0.1, { mat: RM.BULB, seg: 16 }), trans(0, 0, 0)); meshes.kontrolka = lp; F.at.forEach(([x, y], i) => { items['pojistka' + i] = { mesh: 'pojistka', T: mul(T0, trans(x, y, 0.44)), group: 'pojistky' }; g.add(cyl(0.15, 0.08, { mat: RM.BRASS, seg: 18 }), chain(trans(x + 0.72, y + 0.52, 0.2), toZ)); items['kontrolka' + i] = { mesh: 'kontrolka', T: mul(T0, trans(x + 0.72, y + 0.52, 0.3)) }; });
    face.pojistky = { T: mul(T0, trans(0, 0, 0.3)), w: F.w, h: F.h }; hitT('pojistky', T0, [-F.w / 2 - 0.4, -F.h / 2 - 0.4, -0.7], [F.w / 2 + 0.4, F.h / 2 + 0.4, 1.2]); if (!N) hitT('pojistky', T0, [-F.w / 2 - 0.6, -F.h / 2, 0.2], [-F.w / 2 - 0.1, F.h / 2, F.w]); { const c = [0, 1, 2].map((r) => T0[12 + r]); occ(c, N ? [3, 3.2, 0.7] : [0.7, 3.2, 3]); } }
  // ---- lístek na hraně stolu: rozehraná partie ----
  { const t = new Mesh(); t.add(slab(2.9, 0.86, 0.02, 0.05, RM.PAPER2, 3), trans(0, 0, 0)); for (const s of [-1, 1]) box(t, 0.5, 0.2, 0.01, RM.PAPER, chain(trans(s * 1.36, 0.36, 0.014), rot(s * -0.5, 0, 0, 1)), 0.004); items.listek = { meshData: t, T: chain(trans(-2.7, -0.42, 5.29), rot(-0.03, 0, 0, 1)), group: 'zpatky', hide: true }; hit('zpatky', [-4.2, -0.9, 5.2], [-1.2, 0.05, 5.6]); face.listek = { T: chain(trans(-2.7, -0.42, 5.31), rot(-0.03, 0, 0, 1)), w: 2.9, h: 0.86 }; }
  decal(S, 'nazev', P.title[2], N ? chain(trans(0, -6.97, 6.35), rot(-Math.PI / 2, 1, 0, 0)) : trans(P.title[0], P.title[1], -16.95)); // na telefonu je název šablonou na podlaze, zeď je plná
  return { static: S, items, boxes, meshes, hits, face };
}

// ---------- plátna: šum a nápisy ----------
export function grain(size = 512) { // dlaždicový šum: R jemný, G skvrny, B flíčky, A výška
  const o = new Uint8Array(size * size * 4); let s = 7; const r = () => (s = Math.imul(s ^ (s >>> 15), s | 1) + 0x6D2B79F5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const lay = (n) => { const g = Float32Array.from({ length: n * n }, r), f = (x, y) => { const X = x / size * n, Y = y / size * n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, k) => g[(k % n) * n + p % n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; return f; };
  const a = lay(8), b = lay(17), c = lay(41), d = lay(97), e = lay(256), h1 = lay(6), h2 = lay(29), h3 = lay(75);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; o[i] = 255 * (d(x, y) * 0.45 + e(x, y) * 0.55); o[i + 1] = 255 * (a(x, y) * 0.5 + b(x, y) * 0.3 + c(x, y) * 0.2); o[i + 2] = 255 * (h1(x, y) * 0.35 + h2(x, y) * 0.4 + h3(x, y) * 0.25); o[i + 3] = 255 * (c(x, y) * 0.35 + d(x, y) * 0.4 + e(x, y) * 0.25); }
  return { data: o, size };
}

export function atlas(list, W = 2048, H = 2048) { // [{ n, w, h, draw(ctx, w, h) }]
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), uv = {}, asp = {};
  let X = 4, Y = 4, row = 0;
  for (const it of [...list].sort((a, b) => b.h - a.h)) {
    if (X + it.w + 4 > W) { X = 4; Y += row + 8; row = 0; }
    x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, it.w, it.h); x.clip(); it.draw(x, it.w, it.h); x.restore();
    uv[it.n] = [X / W, 1 - (Y + it.h) / H, (X + it.w) / W, 1 - Y / H]; asp[it.n] = it.h / it.w; X += it.w + 8; row = Math.max(row, it.h);
  }
  return { canvas: c, uv, asp };
}
