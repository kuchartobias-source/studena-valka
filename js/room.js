// Místnost krytu: stěny, světla, nábytek a věci, které něco dělají. Stejné jednotky jako stůl (1 = pole šachovnice).
import { Mesh, lathe, roundBox, cyl, ball, rod, trans, rot, scale, mul } from './shapes.js?v=1';
import { chain } from './mat.js?v=1';

export const RM = { WALL: 32, WALL2: 33, CEIL: 34, FLOOR: 35, FLOOR2: 36, DECAL: 37, TUBE: 38, BULB: 39, RED: 40, DOOR: 41, IRON: 42, WOOD: 43, ENAMEL: 44, BAKELITE: 45, BRASS: 46, GREEN: 47, PHONE: 48, PAPER: 49, CREAM: 50, GREY: 51, OLIVE: 52, STEEL: 53, RUBBER: 54 };
export const RMATS = { // barva, drsnost, kov, lak
  32: ['#64856d', 0.4, 0, 0], 33: ['#d9d2b6', 0.8, 0, 0], 34: ['#b2ae9e', 0.95, 0, 0], 35: ['#8f9788', 0.4, 0, 0], 36: ['#56625a', 0.4, 0, 0], 37: ['#ffffff', 0.5, 0, 0], 38: ['#ffffff', 0.4, 0, 0], 39: ['#ffffff', 0.4, 0, 0],
  40: ['#a8321f', 0.38, 0, 0.5], 41: ['#7d958e', 0.46, 0, 0.35], 42: ['#4b514d', 0.5, 0.3, 0], 43: ['#7c5a37', 0.55, 0, 0.3], 44: ['#e8e4d4', 0.25, 0, 0.8], 45: ['#191816', 0.25, 0, 0.9], 46: ['#b98d42', 0.32, 0.9, 0], 47: ['#587563', 0.44, 0, 0.5],
  48: ['#b3241a', 0.22, 0, 1], 49: ['#e6dec4', 0.9, 0, 0], 50: ['#d3c9a6', 0.4, 0, 0.5], 51: ['#98a196', 0.5, 0.1, 0.2], 52: ['#7a8058', 0.6, 0, 0.1], 53: ['#a4aaa4', 0.32, 0.9, 0], 54: ['#1b1d1b', 0.85, 0, 0],
};
export const ROOM = { lo: [-19, -7, -17], hi: [19, 14, 22] };

const quad = (g, o, u, v, n, m, uv = [0, 0, 1, 1]) => { // o + u·s + v·t
  const p = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t], a = (s, t) => [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t];
  g.quad(g.vert(p(0, 0), n, a(0, 0), m), g.vert(p(1, 0), n, a(1, 0), m), g.vert(p(1, 1), n, a(1, 1), m), g.vert(p(0, 1), n, a(0, 1), m));
};
export function shell() {
  const g = new Mesh(), [x0, y0, z0] = ROOM.lo, [x1, y1, z1] = ROOM.hi, W = x1 - x0, H = y1 - y0, D = z1 - z0;
  quad(g, [x0, y0, z0], [W, 0, 0], [0, H, 0], [0, 0, 1], RM.WALL); quad(g, [x1, y0, z1], [-W, 0, 0], [0, H, 0], [0, 0, -1], RM.WALL);
  quad(g, [x0, y0, z1], [0, 0, -D], [0, H, 0], [1, 0, 0], RM.WALL); quad(g, [x1, y0, z0], [0, 0, D], [0, H, 0], [-1, 0, 0], RM.WALL);
  quad(g, [x0, y0, z1], [W, 0, 0], [0, 0, -D], [0, 1, 0], RM.FLOOR); quad(g, [x0, y1, z0], [W, 0, 0], [0, 0, D], [0, -1, 0], RM.CEIL);
  return g;
}
const at = (x, y, z, ry = 0) => mul(trans(x, y, z), rot(ry, 0, 1, 0));
const box = (g, w, h, d, m, T, r = 0.06) => g.add(roundBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01), { mat: m, n: 2 }), T);

export function build(atlas) {
  const S = shell(), items = {}, boxes = [];
  const occ = (c, h) => boxes.push([...c, 0], [...h, 0]);
  const decal = (g, name, w, T) => { const r = atlas.uv[name], h = w * atlas.asp[name], q = new Mesh(); quad(q, [-w / 2, -h / 2, 0], [w, 0, 0], [0, h, 0], [0, 0, 1], RM.DECAL, r); g.add(q, T); return h; };

  // ---- strop: dvě zářivky v plechových korytech, trubky, rozvodka ----
  for (const x of [-8.5, 8.5]) for (const z of [-7, 6]) {
    box(S, 1.3, 0.35, 9.6, RM.CREAM, trans(x, 13.5, z), 0.08); box(S, 0.1, 0.5, 0.5, RM.IRON, trans(x, 13.9, z - 3)); box(S, 0.1, 0.5, 0.5, RM.IRON, trans(x, 13.9, z + 3));
    for (const s of [-1, 1]) { S.add(rod([x + s * 0.32, 13.12, z - 4.5], [x + s * 0.32, 13.12, z + 4.5], 0.16, { mat: RM.TUBE, seg: 12 })); for (const e of [-1, 1]) S.add(rod([x + s * 0.32, 13.12, z + e * 4.5], [x + s * 0.32, 13.12, z + e * 4.72], 0.18, { mat: RM.STEEL, seg: 12 })); }
  }
  const pipe = (pts, r, m) => { for (let i = 0; i + 1 < pts.length; i++) S.add(rod(pts[i], pts[i + 1], r, { mat: m, seg: 16 })); for (let i = 1; i + 1 < pts.length; i++) S.add(ball(r * 1.18, { mat: m, seg: 16 }), trans(...pts[i])); };
  pipe([[-19, 12.2, -15.9], [19, 12.2, -15.9]], 0.42, RM.RED); pipe([[-19, 11, -16.2], [7.6, 11, -16.2], [7.6, 13.9, -16.2]], 0.24, RM.CREAM);
  pipe([[-18, 12.6, 22], [-18, 12.6, -17]], 0.5, RM.GREY); pipe([[17.9, 12.9, 22], [17.9, 12.9, -10.5], [17.9, 3.6, -10.5]], 0.7, RM.CREAM);
  for (let x = -16; x <= 16; x += 6.4) { box(S, 0.3, 0.16, 1.15, RM.IRON, trans(x, 12.2, -16.3), 0.04); S.add(cyl(0.5, 0.26, { mat: RM.IRON, seg: 18 }), chain(trans(x - 0.13, 12.2, -15.9), rot(-Math.PI / 2, 0, 0, 1))); }
  // ---- lampa nad stolem ----
  const lamp = new Mesh();
  lamp.add(rod([0, 11.8, 0], [0, 14, 0], 0.05, { mat: RM.RUBBER, seg: 8 }));
  lamp.add(lathe([[0, 9.2, RM.ENAMEL], [0.66, 9.06, RM.ENAMEL], [1.46, 8.52, RM.ENAMEL], [2.03, 8.06, RM.ENAMEL, 1], [2.1, 8.06, RM.GREEN, 1], [2.06, 8.14], [1.5, 8.64], [0.7, 9.2], [0.42, 9.44], [0.36, 9.92], [0.2, 10.02], [0, 10.02]], { seg: 56, mat: RM.GREEN }), trans(0, 1.9, 0));
  lamp.add(ball(0.42, { mat: RM.BULB, seg: 20 }), trans(0, 10.6, 0));
  items.lampa = { meshData: lamp, T: trans(0, 0, 0), over: true }; // shora by zakrývala desku, proto ji stůl z výšky nekreslí
  // ---- stůl: ocelový podstavec ----
  box(S, 10.5, 0.5, 10.5, RM.GREEN, trans(0, -0.56, 0), 0.08); box(S, 8.6, 0.5, 8.6, RM.IRON, trans(0, -1.0, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(S, 0.7, 5.9, 0.7, RM.GREEN, trans(x * 4.1, -4, z * 4.1), 0.1); box(S, 1.1, 0.25, 1.1, RM.IRON, trans(x * 4.1, -6.88, z * 4.1), 0.05); }
  for (const s of [-1, 1]) { box(S, 7.6, 0.45, 0.3, RM.GREEN, trans(0, -5.2, s * 4.1), 0.06); box(S, 0.3, 0.45, 7.6, RM.GREEN, trans(s * 4.1, -5.2, 0), 0.06); }
  occ([0, -0.8, 0], [5.2, 0.5, 5.2]);

  // ---- severní stěna: kartotéka ----
  const drawer = new Mesh(); box(drawer, 2.86, 2.36, 0.16, RM.GREY, trans(0, 0, 0), 0.05); box(drawer, 0.9, 0.12, 0.3, RM.STEEL, trans(0, 0.12, 0.2), 0.04); box(drawer, 1.3, 0.55, 0.06, RM.STEEL, trans(0, 0.68, 0.09), 0.02); box(drawer, 1.18, 0.43, 0.04, RM.PAPER, trans(0, 0.68, 0.115), 0.01);
  box(drawer, 2.6, 2.0, 2.6, RM.OLIVE, trans(0, -0.1, -1.4), 0.03);
  for (let i = 0; i < 3; i++) { const x = -16.6 + i * 3.25; box(S, 3.15, 10.4, 3.3, RM.GREY, trans(x, -1.75, -15.2), 0.08); box(S, 3.2, 0.3, 3.4, RM.IRON, trans(x, -6.9, -15.2), 0.04); for (let k = 0; k < 4; k++) items['zasuvka' + (i * 4 + k)] = { mesh: 'drawer', T: trans(x, 2.1 - k * 2.5, -13.5), group: 'archiv' }; }
  occ([-13.35, -1.75, -15.2], [4.85, 5.2, 1.65]);
  // ---- hodiny posledního soudu ----
  S.add(lathe([[0, 0], [2.75, 0, RM.BAKELITE, 1], [2.75, 0.3], [2.6, 0.5], [2.42, 0.5, RM.BAKELITE, 1], [2.36, 0.3, RM.BAKELITE, 1], [0, 0.3, RM.ENAMEL]], { seg: 64, mat: RM.BAKELITE }), chain(trans(0, 7.1, -17), rot(Math.PI / 2, 1, 0, 0)));
  decal(S, 'hodiny', 4.72, trans(0, 7.1, -16.68));
  const hand = (l, w, m) => { const g = new Mesh(); box(g, w, l, 0.06, m, trans(0, l / 2 - 0.35, 0), 0.02); g.add(cyl(w * 1.3, 0.12, { mat: m, seg: 20 }), chain(trans(0, 0, -0.06), rot(Math.PI / 2, 1, 0, 0))); return g; };
  items.rucicka_h = { mesh: 'handH', T: trans(0, 7.1, -16.58), clock: 'h' }; items.rucicka_m = { mesh: 'handM', T: trans(0, 7.1, -16.5), clock: 'm' };
  // ---- nástěnka výcviku ----
  box(S, 5.2, 4.2, 0.2, RM.WOOD, trans(-6.3, 5.6, -16.9), 0.05); decal(S, 'vycvik', 4.9, trans(-6.3, 5.6, -16.77));
  // ---- předpis na řetízku ----
  box(S, 3.9, 0.35, 1.1, RM.WOOD, trans(5.9, 2.0, -16.4), 0.05); for (const s of [-1, 1]) box(S, 0.16, 0.9, 0.9, RM.IRON, trans(5.9 + s * 1.6, 1.45, -16.5), 0.03);
  const book = new Mesh(); box(book, 2.3, 3.1, 0.46, RM.OLIVE, trans(0, 1.55, 0), 0.06); box(book, 2.2, 2.95, 0.36, RM.PAPER, trans(0.08, 1.55, 0), 0.02); { const q = new Mesh(); decal(q, 'kniha', 2.2, trans(0, 1.55, 0.245)); book.add(q); }
  items.predpis = { mesh: 'book', T: chain(trans(5.9, 2.18, -16.35), rot(-0.12, 1, 0, 0)), group: 'predpisy' };
  // ---- tlakové dveře ----
  { const D = new Mesh(); box(D, 7.2, 13.4, 0.9, RM.DOOR, trans(0, 0, 0), 0.5); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, 3.6, 0.55), 0.08); box(D, 6.0, 0.5, 0.4, RM.DOOR, trans(0, -3.6, 0.55), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(-2.2, 0, 0.5), 0.08); box(D, 0.5, 11.6, 0.3, RM.DOOR, trans(2.2, 0, 0.5), 0.08);
    for (const y of [-4.6, 4.6]) { box(D, 1.7, 0.55, 0.5, RM.IRON, trans(-3.4, y, 0.4), 0.08); D.add(cyl(0.34, 1.3, { mat: RM.IRON, seg: 18 }), trans(-3.95, y - 0.65, 0.35)); }
    const q = new Mesh(); decal(q, 'dvere', 3.4, trans(0, 5.05, 0.47)); D.add(q); items.dvere = { meshData: D, T: trans(13.4, -0.1, -16.6), group: 'vychod' }; }
  box(S, 8.6, 0.8, 0.8, RM.IRON, trans(13.4, 7.1, -16.7), 0.1); for (const s of [-1, 1]) box(S, 0.8, 14.2, 0.8, RM.IRON, trans(13.4 + s * 4, 0, -16.7), 0.1); occ([13.4, 0, -16.8], [4.3, 7.3, 0.5]);
  { const w = new Mesh(); const R = 1.15; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832, b = (k + 1) / 40 * 6.2832; w.add(rod([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], 0.1, { mat: RM.RED, seg: 10 })); } for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; w.add(rod([0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 0.08, { mat: RM.RED, seg: 10 })); } w.add(cyl(0.26, 0.5, { mat: RM.STEEL, seg: 20 }), chain(trans(0, 0, -0.3), rot(Math.PI / 2, 1, 0, 0))); items.kolo = { meshData: w, T: trans(13.4, 0.2, -15.6), group: 'vychod', spin: 1 }; }
  // ---- západní stěna: stůl spojení s telefonem a vysílačkou ----
  { const T0 = at(-16.6, 0, -6.2, Math.PI / 2), a = (g, T) => S.add(g, mul(T0, T)), b = (w, h, d, m, T, r) => { const g = new Mesh(); box(g, w, h, d, m, T, r); a(g, trans(0, 0, 0)); };
    b(11, 0.4, 4.6, RM.WOOD, trans(0, -1.2, 0), 0.08); for (const s of [-1, 1]) b(2.4, 5.4, 4.2, RM.GREY, trans(s * 4.1, -4.2, 0), 0.08);
    b(5.4, 3.4, 2.4, RM.GREEN, trans(-2.4, 0.75, -0.9), 0.14); for (let i = 0; i < 3; i++) { const q = new Mesh(); q.add(cyl(0.46, 0.14, { mat: RM.BAKELITE, seg: 28, bevel: 0.04 }), chain(trans(-4.2 + i * 1.8, 0.1, 0.28), rot(Math.PI / 2, 1, 0, 0))); q.add(cyl(0.2, 0.3, { mat: RM.STEEL, seg: 18 }), chain(trans(-4.2 + i * 1.8, 0.1, 0.4), rot(Math.PI / 2, 1, 0, 0))); a(q, trans(0, 0, 0)); }
    { const q = new Mesh(); decal(q, 'stupnice', 4.7, trans(-2.4, 1.5, 0.33)); a(q, trans(0, 0, 0)); }
    occ([-17, -3.6, -6.2], [2.2, 2.6, 5.5]);
    const ph = new Mesh(); box(ph, 2.5, 0.9, 2.2, RM.PHONE, trans(0, 0.45, 0), 0.34); ph.add(cyl(0.78, 0.2, { mat: RM.BAKELITE, seg: 32, bevel: 0.05 }), chain(trans(0, 0.88, 0.25), rot(0.35, 1, 0, 0))); ph.add(cyl(0.34, 0.24, { mat: RM.ENAMEL, seg: 24 }), chain(trans(0, 0.9, 0.26), rot(0.35, 1, 0, 0)));
    for (const s of [-1, 1]) box(ph, 0.5, 0.5, 0.5, RM.PHONE, trans(s * 0.62, 1.05, -0.6), 0.12);
    const hs = new Mesh(); hs.add(rod([-1.3, 0.1, 0], [1.3, 0.1, 0], 0.2, { mat: RM.PHONE, seg: 16 })); for (const s of [-1, 1]) hs.add(lathe([[0, -0.36], [0.5, -0.36, RM.PHONE, 1], [0.52, -0.2], [0.34, 0.06], [0.2, 0.3], [0, 0.34]], { seg: 28, mat: RM.PHONE }), trans(s * 1.32, 0, 0));
    items.telefon = { meshData: ph, T: mul(T0, trans(2.9, -1, 0.4)), group: 'spojeni' }; items.sluchatko = { meshData: hs, T: mul(T0, trans(2.9, 0.36, -0.2)), group: 'spojeni' }; }
  // ---- východní stěna: filtroventilace s klikou ----
  { const T0 = at(16.9, 0, -7, -Math.PI / 2), a = (g) => S.add(g, T0), g = new Mesh();
    g.add(cyl(2.3, 1.7, { mat: RM.CREAM, seg: 44, bevel: 0.16 }), chain(trans(0, 0, -1.6), rot(Math.PI / 2, 1, 0, 0))); g.add(cyl(1.0, 0.5, { mat: RM.IRON, seg: 30, bevel: 0.06 }), chain(trans(0, 0, 0), rot(Math.PI / 2, 1, 0, 0))); box(g, 2.1, 3.6, 1.6, RM.CREAM, trans(3.1, 2.1, -0.8), 0.12); for (let i = 0; i < 3; i++) g.add(cyl(1.15, 3.1, { mat: RM.OLIVE, seg: 32, bevel: 0.14 }), trans(-4.1 - i * 0, -6.9 + i * 3.2, -0.4)); box(g, 3, 6.7, 2.2, RM.IRON, trans(0, -3.6, -1.2), 0.1);
    a(g);
    const c = new Mesh(); c.add(cyl(0.3, 0.7, { mat: RM.STEEL, seg: 20 }), chain(trans(0, 0, 0), rot(Math.PI / 2, 1, 0, 0))); box(c, 0.36, 2.5, 0.2, RM.RED, trans(0, -1.0, 0.62), 0.06); c.add(cyl(0.2, 1.3, { mat: RM.WOOD, seg: 18, bevel: 0.05 }), chain(trans(0, -2, 0.7), rot(Math.PI / 2, 1, 0, 0))); items.klika = { meshData: c, T: mul(T0, trans(0, 0, 0.4)), group: 'vzduch', spin: 1 }; occ([17.6, -1.5, -7], [1.4, 5.4, 4]); }
  decal(S, 'nazev', 16.6, trans(0.35, -0.75, -16.95));
  return { static: S, items, boxes, meshes: { drawer, handH: hand(1.55, 0.2, RM.BAKELITE), handM: hand(2.35, 0.13, RM.RED), book } };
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
