// Promítne kus stránky přesně na plochu ve scéně: inkoust na papír, nápisy na stupnici, tlačítka na pojistky.
// pin = { el, at: () => matice plochy, w, h (jednotky scény), W, H (px stránky) }. Bez 3D se list jen vystředí.
import { mul } from './mat.js?v=11';
export class Pins {
  constructor(t) { this.t = t; this.list = []; t.onframe = (VP) => this.draw(VP); }
  set(list) { this.list = list || []; for (const p of this.list) { p.el.style.width = p.W + 'px'; p.el.style.height = p.H + 'px'; p.el.classList.add('pribito'); } this.draw(); }
  draw(VP) {
    if (!this.list.length) return; const t = this.t, w = t.w / 2, h = t.h / 2;
    if (t.flat) { for (const p of this.list) { const s = Math.min((t.w - 16) / p.W, (t.h - 74) / p.H, 1.15); p.el.style.transform = `translate(${w - p.W * s / 2}px, ${h + 28 - p.H * s / 2}px) scale(${s})`; } return; }
    VP ||= t.viewProj();
    for (const p of this.list) {
      const M = mul(VP, p.at()), a = p.w / p.W, b = p.h / p.H, c = (i) => [M[i * 4], M[i * 4 + 1], M[i * 4 + 3]], X = c(0), Y = c(1), O = c(3).map((v, i) => v - X[i] * p.w / 2 + Y[i] * p.h / 2), px = ([x, y, q]) => [w * (x + q), h * (q - y), q], A = px(X.map((v) => v * a)), B = px(Y.map((v) => -v * b)), C = px(O), k = C[2];
      p.el.style.visibility = k > 0.05 ? '' : 'hidden'; if (k <= 0.05) continue; const n = (v) => +(v / k).toFixed(6);
      p.el.style.transform = Math.abs(A[2] * p.W) + Math.abs(B[2] * p.H) < k * 1e-3 ? `matrix(${[A[0], A[1], B[0], B[1], C[0], C[1]].map(n)})` : `matrix3d(${[A[0], A[1], 0, A[2], B[0], B[1], 0, B[2], 0, 0, 1, 0, C[0], C[1], 0, C[2]].map(n)})`;
    }
  }
}
