// Stavebnice těles pro stůl: vše se počítá, žádné soubory s modely.
// Vrchol = poloha (3) + normála (3) + souřadnice obrázku (2) + materiál (1) + zastínění (1)
import { mul, norm, cross, sub, rot, trans, scale } from './mat.js?v=13';

export const STRIDE = 10;

export class Mesh {
  constructor() { this.v = []; this.i = []; }
  get count() { return this.v.length / STRIDE; }
  vert(p, n, uv, m, ao = 1) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], m, ao); return this.count - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // Přidá jiné těleso posunuté a otočené maticí m
  add(g, m = null) {
    const base = this.count;
    for (let k = 0; k < g.v.length; k += STRIDE) {
      let x = g.v[k], y = g.v[k + 1], z = g.v[k + 2], nx = g.v[k + 3], ny = g.v[k + 4], nz = g.v[k + 5];
      if (m) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        // normály: inverze transponované části 3×3 (měřítko nemusí být stejné ve všech osách)
        const c0 = [m[0], m[1], m[2]], c1 = [m[4], m[5], m[6]], c2 = [m[8], m[9], m[10]];
        const a = cross(c1, c2), b = cross(c2, c0), c = cross(c0, c1), s = Math.sign(c0[0] * a[0] + c0[1] * a[1] + c0[2] * a[2]) || 1;
        const n = norm([(a[0] * nx + b[0] * ny + c[0] * nz) * s, (a[1] * nx + b[1] * ny + c[1] * nz) * s, (a[2] * nx + b[2] * ny + c[2] * nz) * s]);
        x = X; y = Y; z = Z; [nx, ny, nz] = n;
      }
      this.v.push(x, y, z, nx, ny, nz, g.v[k + 6], g.v[k + 7], g.v[k + 8], g.v[k + 9]);
    }
    for (const i of g.i) this.i.push(base + i);
    return this;
  }
}

// Soustružené těleso: profil = [[poloměr, výška, (materiál), (ostrá hrana?)], …] zdola nahoru
export function lathe(profile, { seg = 40, mat = 0, ao = null, from = 0, arc = Math.PI * 2 } = {}) {
  const g = new Mesh(), P = profile, n = P.length;
  const dir = []; // normála každého úseku v rovině (poloměr, výška)
  for (let k = 0; k < n - 1; k++) { const dr = P[k + 1][0] - P[k][0], dy = P[k + 1][1] - P[k][1], l = Math.hypot(dr, dy) || 1; dir.push([dy / l, -dr / l]); }
  for (let k = 0; k < n - 1; k++) {
    const m = P[k][2] ?? mat;
    const at = (j) => { // hladká normála v bodě j, pokud úhel sousedních úseků není ostrý
      const a = dir[k], b = dir[j === k ? k - 1 : k + 1];
      if (!b || P[j][3]) return a;
      const d = a[0] * b[0] + a[1] * b[1];
      if (d < 0.72) return a;
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    const na = at(k), nb = at(k + 1), base = g.count;
    for (let s = 0; s <= seg; s++) {
      const t = from + (s / seg) * arc, c = Math.cos(t), z = Math.sin(t);
      for (const [j, nn] of [[k, na], [k + 1, nb]]) {
        const [r, y] = P[j];
        g.vert([c * r, y, z * r], [c * nn[0], nn[1], z * nn[0]], [s / seg, j / (n - 1)], m, ao ? ao(y, r) : 1);
      }
    }
    for (let s = 0; s < seg; s++) { const a = base + s * 2; g.quad(a, a + 1, a + 3, a + 2); }
  }
  return g;
}

// Kvádr se zaoblenými hranami; stěny mají souřadnice 0–1, materiál stěny určí face(i): 0 nahoře, 1 dole, 2 vpředu (−z), 3 vzadu (+z), 4 vpravo (+x), 5 vlevo (−x)
export function roundBox(w, h, d, r, { mat = 0, face = null, n = 3 } = {}) {
  const g = new Mesh(), H = [w / 2, h / 2, d / 2], I = H.map((x) => x - r);
  const F = [ // osa u, osa v, normála
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]]];
  F.forEach(([U, V, N], fi) => {
    const hu = Math.abs(U[0]) * H[0] + Math.abs(U[1]) * H[1] + Math.abs(U[2]) * H[2], hv = Math.abs(V[0]) * H[0] + Math.abs(V[1]) * H[1] + Math.abs(V[2]) * H[2], hn = Math.abs(N[0]) * H[0] + Math.abs(N[1]) * H[1] + Math.abs(N[2]) * H[2];
    const steps = (half) => { const s = []; for (let k = 0; k <= n; k++) s.push(-half + r * (1 - Math.cos((k / n) * Math.PI / 2)) * 1); for (let k = n; k >= 0; k--) s.push(half - r * (1 - Math.cos((k / n) * Math.PI / 2))); return s; };
    const su = steps(hu), sv = steps(hv), base = g.count, m = face ? face(fi) : mat;
    for (const v of sv) for (const u of su) {
      const p = [0, 1, 2].map((a) => U[a] * u + V[a] * v + N[a] * hn);
      const c = p.map((x, a) => Math.max(-I[a], Math.min(I[a], x)));
      const q = norm(sub(p, c));
      g.vert([c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r], q, [(u / hu + 1) / 2, (v / hv + 1) / 2], m);
    }
    const W = su.length;
    for (let j = 0; j < sv.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = base + j * W + i; g.quad(a, a + 1, a + W + 1, a + W); }
  });
  return g;
}

export const cyl = (r, h, { r2 = r, mat = 0, seg = 28, bevel = 0 } = {}) => lathe(bevel
  ? [[0, 0], [r - bevel, 0, mat, 1], [r, bevel], [r2, h - bevel], [r2 - bevel, h, mat, 1], [0, h]]
  : [[0, 0], [r, 0, mat, 1], [r2, h, mat, 1], [0, h]], { seg, mat });

export function ball(r, { mat = 0, seg = 24, from = 0, to = 1 } = {}) {
  const p = [], n = Math.round(seg / 2);
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI * (from + (to - from) * (k / n)); p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]); }
  return lathe(p, { seg, mat });
}

// Válec mezi dvěma body (trubka, táhlo)
export function rod(a, b, r, { mat = 0, seg = 12, r2 = r } = {}) {
  const d = sub(b, a), l = Math.hypot(...d), u = [d[0] / l, d[1] / l, d[2] / l];
  const ax = cross([0, 1, 0], u), s = Math.hypot(...ax), ang = Math.atan2(s, u[1]);
  const R = s < 1e-6 ? (u[1] > 0 ? rot(0, 0, 1, 0) : rot(Math.PI, 1, 0, 0)) : rot(ang, ax[0] / s, ax[1] / s, ax[2] / s);
  const g = new Mesh();
  return g.add(cyl(r, l, { r2, mat, seg }), mul(trans(...a), R));
}

export { trans, rot, scale, mul };
