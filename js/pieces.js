// Figury a stůl jako trojrozměrná tělesa. Jednotka = strana pole; figura stojí na výšce 0, výška nahoru.
import { Mesh, lathe, roundBox, cyl, ball, rod, trans, rot, scale, mul } from './shapes.js?v=13';
import { chain, cross, norm } from './mat.js?v=13';

// Materiály (čísla se posílají do shaderu)
export const M = { BODY: 0, ACCENT: 1, STEEL: 2, DARK: 3, LAMP: 4, WHITE: 5, RED: 6, CONCRETE: 7, BRASS: 8, INNER: 9, FACE: 10, /* 10–15 strany kostky */
  RIM: 16, BOARD: 17, TRIM: 18, PLATE: 19, GLASS: 20, PIN: 21 };

export const DIE = 0.56;            // hrana kostky
export const HEIGHT = { K: 1.22, Q: 1.0, R: 0.74, B: 0.98, N: 0.92, C: 0.9, P: DIE };

const base = (r = 0.37) => [[0, 0], [r - 0.015, 0, M.DARK, 1], [r, 0.02, M.DARK], [r, 0.05, M.DARK, 1], [r, 0.05, M.BODY, 1], [r - 0.006, 0.085], [r - 0.045, 0.115, M.BODY, 1],
  [r - 0.045, 0.115, M.ACCENT, 1], [r - 0.045, 0.145, M.ACCENT, 1], [r - 0.045, 0.145, M.BODY, 1], [r - 0.075, 0.165]];

function king() {
  const g = new Mesh();
  g.add(lathe([...base(), [0.2, 0.2], [0.165, 0.27], [0.142, 0.4], [0.135, 0.52], [0.15, 0.6, M.BODY, 1],
    [0.215, 0.615], [0.225, 0.635], [0.215, 0.655, M.BODY, 1], [0.165, 0.665, M.BODY, 1], [0.165, 0.665, M.ACCENT, 1], [0.165, 0.69, M.ACCENT, 1], [0.165, 0.69, M.BODY, 1],
    [0.2, 0.8], [0.205, 0.825, M.BODY, 1], [0.17, 0.85], [0.07, 0.88, M.BODY, 1], [0, 0.885]], { seg: 48 }));
  // stožár s anténou: dvě ráhna dávají dohromady kříž, podle kterého se král pozná
  g.add(cyl(0.03, 0.3, { mat: M.ACCENT, seg: 14 }), trans(0, 0.87, 0));
  g.add(rod([-0.135, 1.045, 0], [0.135, 1.045, 0], 0.028, { mat: M.ACCENT, seg: 14 }));
  for (const s of [-1, 1]) g.add(ball(0.036, { mat: M.BRASS, seg: 16 }), trans(s * 0.14, 1.045, 0));
  g.add(ball(0.044, { mat: M.BRASS, seg: 18 }), trans(0, 1.185, 0));
  return g;
}

function queen() {
  const g = new Mesh();
  g.add(lathe([...base(), [0.19, 0.2], [0.15, 0.28], [0.122, 0.42], [0.118, 0.54], [0.135, 0.6, M.BODY, 1],
    [0.19, 0.612], [0.2, 0.63], [0.19, 0.648, M.BODY, 1], [0.12, 0.655, M.BODY, 1], [0.12, 0.655, M.ACCENT, 1], [0.12, 0.68, M.ACCENT, 1], [0.12, 0.68, M.BODY, 1], [0.1, 0.71], [0.06, 0.73, M.BODY, 1], [0, 0.735]], { seg: 48 }));
  g.add(cyl(0.035, 0.07, { mat: M.STEEL, seg: 16 }), trans(0, 0.72, 0));
  return g;
}
// Parabola dámy je zvlášť, aby se při odposlechu mohla otáčet
function dish() {
  const g = new Mesh(), T = chain(trans(0, 0.8, 0), rot(-0.3, 1, 0, 0));
  const R = 0.25, d = 0.1, P = (r) => d * (r / R) * (r / R);
  const out = [], inn = [];
  for (let k = 0; k <= 9; k++) { const r = R * k / 9; out.push([r, P(r) - 0.018, M.BODY]); inn.unshift([r, P(r), M.INNER]); }
  g.add(lathe([...out, [R + 0.006, d - 0.006, M.STEEL, 1], [R + 0.004, d + 0.008, M.STEEL], [R - 0.008, d + 0.004, M.INNER, 1], ...inn], { seg: 44 }), T);
  const tip = [0, 0.19, 0];
  for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; g.add(rod([Math.cos(a) * R * 0.86, P(R * 0.86), Math.sin(a) * R * 0.86], tip, 0.0075, { mat: M.STEEL, seg: 8 }), T); }
  g.add(cyl(0.026, 0.045, { mat: M.RED, seg: 14 }), mul(T, trans(0, 0.168, 0)));
  g.add(rod([0, 0.735, 0], [0, 0.8, 0], 0.03, { mat: M.STEEL, seg: 12 }));
  return g;
}

function rook() { // raketové silo: betonová šachta s ocelovým límcem, poklop je zvlášť
  const g = new Mesh();
  g.add(lathe([...base(), [0.275, 0.18], [0.268, 0.24], [0.262, 0.42, M.BODY, 1], [0.262, 0.42, M.CONCRETE, 1], [0.262, 0.46, M.CONCRETE, 1], [0.262, 0.46, M.BODY, 1], [0.262, 0.48], [0.305, 0.52, M.BODY, 1],
    [0.31, 0.53], [0.31, 0.63, M.BODY, 1], [0.298, 0.645, M.BODY, 1], [0.298, 0.645, M.STEEL, 1], [0.212, 0.645, M.STEEL, 1], [0.205, 0.638, M.INNER, 1], [0.205, 0.2, M.INNER, 1], [0, 0.2, M.INNER]], { seg: 48 }));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; g.add(roundBox(0.055, 0.075, 0.03, 0.008, { mat: M.ACCENT }), chain(rot(-a, 0, 1, 0), trans(0.311, 0.58, 0), rot(Math.PI / 2, 0, 1, 0))); }
  return g;
}
// Polovina poklopu; otočný závěs je na kraji (x = 0), poklop leží směrem k −x
function hatch() {
  const g = new Mesh(), n = 20, R = 0.232, h = 0.03;
  const top = [], c = [R, 0];
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + Math.PI * k / n; top.push([Math.cos(a) * R + 0, Math.sin(a) * R]); }
  // půlkruh se středem v (0,0), rovná hrana na x = 0; posunout tak, aby závěs byl na oblouku
  const put = (p) => [p[0], p[1]];
  const V = (p, y, nn, m) => g.vert([put(p)[0], y, put(p)[1]], nn, [p[0] / R + 1, p[1] / R / 2 + 0.5], m);
  const cu = V([-R * 0.42, 0], h, [0, 1, 0], M.STEEL), cd = V([-R * 0.42, 0], 0, [0, -1, 0], M.INNER);
  const u = top.map((p) => V(p, h, [0, 1, 0], M.STEEL)), d = top.map((p) => V(p, 0, [0, -1, 0], M.INNER));
  for (let k = 0; k < n; k++) { g.tri(cu, u[k + 1], u[k]); g.tri(cd, d[k], d[k + 1]); }
  g.tri(cu, u[0], u[n]); g.tri(cd, d[n], d[0]);
  for (let k = 0; k < n; k++) {
    const p = top[k], q = top[k + 1], np = [p[0] / R, 0, p[1] / R], nq = [q[0] / R, 0, q[1] / R];
    const a = V(p, 0, np, M.STEEL), b = V(p, h, np, M.STEEL), c2 = V(q, h, nq, M.STEEL), e = V(q, 0, nq, M.STEEL);
    g.quad(a, b, c2, e);
  }
  const a = V(top[0], 0, [1, 0, 0], M.RED), b = V(top[0], h, [1, 0, 0], M.RED), c3 = V(top[n], h, [1, 0, 0], M.RED), e = V(top[n], 0, [1, 0, 0], M.RED);
  g.quad(a, e, c3, b);
  g.add(roundBox(0.05, 0.02, 0.2, 0.006, { mat: M.ACCENT }), trans(-0.1, h + 0.008, 0));
  return g;
}

function rocket(r, h, { nose = 0.42, tip = M.RED, body = M.WHITE } = {}) { // špička ve výšce h
  const p = [[0, 0], [r * 0.62, 0, M.DARK, 1], [r * 0.7, h * 0.05, M.DARK, 1], [r * 0.7, h * 0.05, body, 1], [r, h * 0.12, body]];
  p.push([r, h * (1 - nose) * 0.7, body, 1], [r, h * (1 - nose) * 0.7, tip, 1], [r, h * (1 - nose) * 0.78, tip, 1], [r, h * (1 - nose) * 0.78, body, 1], [r, h * (1 - nose), body]);
  const n = 10;
  for (let k = 1; k <= n; k++) { const t = k / n, rr = r * Math.sqrt(Math.max(0, 1 - t * t * (0.35 + 0.65 * t))), y = h * (1 - nose) + h * nose * t, m = t > 0.62 ? tip : body; if (Math.abs(t - 0.6) < 0.06) p.push([rr, y, body, 1], [rr, y, tip, 1]); else p.push([k === n ? 0 : rr, y, m]); }
  return lathe(p, { seg: 32 });
}
function fins(g, r, y, w, h, m) {
  for (let k = 0; k < 4; k++) g.add(roundBox(w, h, 0.02, 0.006, { mat: m }), chain(rot(k * Math.PI / 2 + Math.PI / 4, 0, 1, 0), trans(r + w / 2 - 0.012, y + h / 2, 0)));
}

function bishop() { // odpalovací rampa; raketa je zvlášť, po úderu zmizí
  const g = new Mesh();
  g.add(lathe([...base(), [0.21, 0.19], [0.185, 0.22, M.BODY, 1], [0.185, 0.22, M.STEEL, 1], [0.1, 0.225, M.STEEL, 1], [0.09, 0.19, M.INNER, 1], [0, 0.19, M.INNER]], { seg: 44 }));
  for (let k = 0; k < 3; k++) {
    const a = k * 2.0944 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    g.add(rod([c * 0.2, 0.17, s * 0.2], [c * 0.155, 0.47, s * 0.155], 0.02, { mat: M.BODY, seg: 10, r2: 0.014 }));
    g.add(ball(0.022, { mat: M.ACCENT, seg: 12 }), trans(c * 0.155, 0.475, s * 0.155));
  }
  return g;
}
function bishopRocket() {
  const g = new Mesh();
  g.add(rocket(0.118, 0.76, { nose: 0.5, tip: M.ACCENT, body: M.BODY }), trans(0, 0.225, 0));
  fins(g, 0.1, 0.25, 0.1, 0.16, M.ACCENT);
  // šikmý zářez jako na střelcově mitře
  g.add(roundBox(0.02, 0.17, 0.17, 0.006, { mat: M.DARK }), chain(trans(0.075, 0.74, 0), rot(-0.5, 0, 0, 1)));
  return g;
}
function warhead() { // střela v sile
  const g = new Mesh();
  g.add(rocket(0.125, 0.62, { nose: 0.45 }), trans(0, 0.02, 0));
  fins(g, 0.11, 0.04, 0.06, 0.12, M.DARK);
  return g;
}

// Trojúhelníky mnohoúhelníku (ořezávání uší), body proti směru hodin
function triangulate(P) {
  const idx = P.map((_, i) => i), out = [], area = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  let guard = 5000;
  while (idx.length > 3 && guard--) {
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (area(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0)) continue;
      out.push([a, b, c]); idx.splice(i, 1); break;
    }
  }
  out.push([idx[0], idx[1], idx[2]]);
  return out;
}
// Hladká křivka danými body; bod s třetí hodnotou 1 je ostrý roh
function smooth(P, k = 5) {
  const n = P.length, o = [];
  for (let i = 0; i < n; i++) {
    const p1 = P[i], p2 = P[(i + 1) % n], p0 = p1[2] ? p1 : P[(i + n - 1) % n], p3 = p2[2] ? p2 : P[(i + 2) % n];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  return o;
}
function plate(P, d, bevel, m, edge = m) { // deska v rovině xy, tloušťka d, sražené hrany
  const g = new Mesh(), n = P.length, T = triangulate(P);
  const nor = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], e = norm([b[1] - a[1], -(b[0] - a[0]), 0]); return e; });
  const I = P.map((p, i) => [p[0] - nor[i][0] * bevel, p[1] - nor[i][1] * bevel]);
  for (const s of [1, -1]) {
    const v = I.map((p) => g.vert([p[0], p[1], s * d / 2], [0, 0, s], [p[0] + 0.5, p[1]], m));
    for (const [a, b, c] of T) s > 0 ? g.tri(v[a], v[b], v[c]) : g.tri(v[a], v[c], v[b]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = (k, inner) => { const nn = norm([nor[k][0], nor[k][1], s]); return g.vert(inner ? [I[k][0], I[k][1], s * d / 2] : [P[k][0], P[k][1], s * (d / 2 - bevel)], nn, [0, 0], edge); };
      const a = q(i, 0), b = q(j, 0), c = q(j, 1), e = q(i, 1);
      s > 0 ? g.quad(a, b, c, e) : g.quad(a, e, c, b);
    }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, z = d / 2 - bevel;
    const a = g.vert([P[i][0], P[i][1], -z], nor[i], [0, 0], edge), b = g.vert([P[j][0], P[j][1], -z], nor[j], [0, 0], edge);
    const c = g.vert([P[j][0], P[j][1], z], nor[j], [0, 0], edge), e = g.vert([P[i][0], P[i][1], z], nor[i], [0, 0], edge);
    g.quad(a, b, c, e);
  }
  return g;
}

function knight() {
  const g = new Mesh();
  g.add(lathe([...base(), [0.25, 0.185, M.BODY, 1], [0, 0.19]], { seg: 44 }));
  // obrys hlavy proti směru hodin, čelem k +x
  const P = smooth([[-0.2, 0.17, 1], [0.21, 0.17, 1], [0.185, 0.25], [0.12, 0.35], [0.085, 0.43], [0.13, 0.465], [0.2, 0.44], [0.255, 0.4], [0.31, 0.405], [0.342, 0.45], [0.335, 0.52],
    [0.27, 0.61], [0.2, 0.71], [0.13, 0.79], [0.075, 0.84, 1], [0.05, 0.94, 1], [-0.005, 0.86, 1], [-0.1, 0.82], [-0.2, 0.7], [-0.262, 0.54], [-0.272, 0.36]], 5);
  g.add(plate(P, 0.17, 0.022, M.BODY));
  for (const s of [1, -1]) {
    // hříva z pěti lišt, oko a nozdra
    [[-0.075, 0.755, 0.62], [-0.145, 0.655, 0.35], [-0.185, 0.54, 0.12], [-0.195, 0.425, -0.05], [-0.18, 0.315, -0.2]].forEach(([x, y, a]) => g.add(roundBox(0.1, 0.034, 0.02, 0.008, { mat: M.ACCENT }), chain(trans(x, y, s * 0.086), rot(-a, 0, 0, 1))));
    g.add(cyl(0.026, 0.014, { mat: M.DARK, seg: 18 }), chain(trans(0.115, 0.675, s * 0.083), rot(s * Math.PI / 2, 1, 0, 0)));
    g.add(cyl(0.013, 0.012, { mat: M.DARK, seg: 12 }), chain(trans(0.292, 0.478, s * 0.083), rot(s * Math.PI / 2, 1, 0, 0)));
  }
  return g;
}

function shelter() { // Civilní obrana: sloup poplachové sirény; houkačka je zvlášť, po záchraně zmizí
  const g = new Mesh();
  g.add(lathe([...base(), [0.22, 0.195], [0.15, 0.27], [0.112, 0.38], [0.1, 0.5], [0.112, 0.57, M.BODY, 1], [0.18, 0.582], [0.19, 0.6], [0.18, 0.618, M.BODY, 1],
    [0.13, 0.624, M.BODY, 1], [0.13, 0.624, M.ACCENT, 1], [0.13, 0.645, M.ACCENT, 1], [0.13, 0.645, M.STEEL, 1], [0, 0.65, M.STEEL]], { seg: 48 }));
  return g;
}
function siren() { // dvě trouby proti sobě na motoru
  const g = new Mesh();
  g.add(lathe([[0.075, 0.64, M.STEEL, 1], [0.075, 0.67, M.STEEL, 1], [0.098, 0.68, M.BODY, 1], [0.1, 0.84, M.BODY], [0.085, 0.862, M.BODY, 1], [0.05, 0.866, M.ACCENT, 1], [0.045, 0.892, M.ACCENT], [0, 0.9, M.ACCENT]], { seg: 32 }));
  for (const s of [1, -1]) g.add(lathe([[0.05, 0], [0.062, 0.05], [0.09, 0.11], [0.135, 0.17], [0.15, 0.185, M.BODY, 1], [0.158, 0.188, M.ACCENT, 1], [0.162, 0.2, M.ACCENT], [0.155, 0.21, M.ACCENT, 1], [0.142, 0.205, M.INNER, 1], [0.085, 0.13, M.INNER], [0.05, 0.08, M.INNER], [0, 0.075, M.INNER]], { seg: 32 }), chain(trans(s * 0.075, 0.765, 0), rot(-s * Math.PI / 2, 0, 0, 1)));
  return g;
}

function depot() { // Skladiště: opevněná hala s roletou a mosazným závorovým kolem, na bocích bedny
  const g = new Mesh(); g.add(lathe([...base(), [0.27, 0.185, M.BODY, 1], [0, 0.19]], { seg: 48 }));
  g.add(roundBox(0.46, 0.34, 0.4, 0.03, { mat: M.BODY }), trans(0, 0.36, 0)); g.add(roundBox(0.5, 0.035, 0.44, 0.012, { mat: M.ACCENT }), trans(0, 0.21, 0)); g.add(roundBox(0.5, 0.035, 0.44, 0.012, { mat: M.ACCENT }), trans(0, 0.52, 0));
  g.add(cyl(0.225, 0.44, { mat: M.BODY, seg: 40 }), chain(trans(0.22, 0.535, 0), rot(Math.PI / 2, 0, 0, 1))); for (const s of [-0.16, 0, 0.16]) g.add(cyl(0.236, 0.03, { mat: M.ACCENT, seg: 40 }), chain(trans(s + 0.015, 0.535, 0), rot(Math.PI / 2, 0, 0, 1))); // klenutá střecha s žebry
  for (const s of [1, -1]) { for (let i = 0; i < 5; i++) g.add(roundBox(0.27, 0.042, 0.02, 0.008, { mat: M.STEEL }), trans(0, 0.26 + i * 0.05, s * 0.205)); g.add(cyl(0.05, 0.02, { mat: M.BRASS, seg: 22 }), chain(trans(0, 0.36, s * 0.205), rot(s * Math.PI / 2, 1, 0, 0))); }
  return g;
}

function die() { // strany: 0 nahoře, 1 dole, 2 vpředu, 3 vzadu, 4 vpravo, 5 vlevo; střed v počátku
  return roundBox(DIE, DIE, DIE, 0.055, { face: (f) => M.FACE + f, n: 4 });
}

const lamp = () => { const g = new Mesh(); g.add(cyl(0.03, 0.018, { mat: M.STEEL, seg: 16 })); g.add(ball(0.026, { mat: M.LAMP, seg: 16, from: 0.5 }), trans(0, 0.016, 0)); return g; };

function pin() { // špendlík na mapu
  const g = new Mesh();
  g.add(rod([0, 0, 0], [0, 0.26, 0], 0.008, { mat: M.STEEL, seg: 8 }));
  g.add(ball(0.055, { mat: M.PIN, seg: 20 }), trans(0, 0.29, 0));
  return g;
}

export function buildMeshes() {
  return { K: king(), Q: queen(), dish: dish(), R: rook(), hatch: hatch(), B: bishop(), rocket: bishopRocket(), warhead: warhead(), N: knight(), C: shelter(), depot: depot(), siren: siren(), P: die(), lamp: lamp(), pin: pin() };
}
