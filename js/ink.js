// Inkoust: tahy, které vypadají jako od ruky, a jejich psaní na papír.
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = (v) => v.toFixed(1);
// Hladká čára body (každý tah = [[x, y], …])
export const smooth = (P) => { let d = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 0; i + 1 < P.length; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; } return d; };
// Zakroužkování: skoro dvakrát dokola, pokaždé trochu jinudy
export function ring(w, h, seed = 7) { const r = rnd(seed * 7919 + 13), P = [], a0 = -2.3 + r() * 0.5, n = 26, turn = 1.72 + r() * 0.2, k1 = r() * 6, k2 = r() * 6; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * turn * 6.2832, k = 0.955 + 0.05 * Math.sin(a * 2 + k1) + 0.045 * (t - 0.5) + (t > 0.94 ? 0.05 : 0); P.push([w / 2 + Math.cos(a) * w / 2 * k, h / 2 + Math.sin(a) * h / 2 * (0.955 + 0.05 * Math.sin(a * 2 + k2) + 0.05 * (0.5 - t))]); } return smooth(P); }
export const tick = (seed = 1) => { const r = rnd(seed * 331 + 5), j = () => (r() - 0.5) * 3; return smooth([[5 + j(), 17 + j()], [10 + j(), 23 + j()], [15, 31 + j()], [22 + j(), 17], [33 + j(), 2 + j()], [42 + j(), -7 + j()]]); };
export const square = (s, seed = 1) => { const r = rnd(seed * 71 + 3), j = () => (r() - 0.5) * 2.4; return smooth([[1 + j(), j()], [s / 2, j()], [s + j(), 1 + j()]]) + smooth([[s + j(), -1], [s + j(), s / 2], [s + j(), s + j()]]) + smooth([[s + 2, s + j()], [s / 2, s + j()], [j(), s + j()]]) + smooth([[j(), s + 2], [j(), s / 2], [j(), -2]]); };
export const line = (w, seed = 1, n = 6, k = 2.4) => { const r = rnd(seed * 97 + 11), P = []; for (let i = 0; i <= n; i++) P.push([w * i / n, 4 + (r() - 0.5) * k]); return smooth(P); };
// Podpisy: každá strana má svého velitele
const SIGN = [
  [[[14, 66], [30, 22], [43, 9], [41, 38], [29, 76], [18, 82], [15, 70], [40, 54], [64, 45], [77, 14], [82, 9], [74, 44], [66, 74], [80, 52], [91, 46], [93, 58], [87, 65], [99, 50], [110, 46], [112, 61], [120, 48], [131, 46], [128, 63], [137, 50], [148, 46], [147, 62], [160, 40], [174, 9], [180, 8], [170, 44], [166, 65], [180, 52], [192, 47], [198, 59], [214, 50], [238, 45], [266, 38], [292, 26]], [[58, 88], [140, 78], [262, 70], [214, 82], [150, 93]]],
  [[[12, 24], [34, 9], [52, 19], [41, 38], [27, 43], [51, 45], [58, 62], [39, 79], [15, 70]], [[70, 72], [85, 37], [93, 31], [97, 70], [109, 37], [117, 33], [119, 70], [131, 41], [139, 37], [141, 68], [155, 39], [161, 68], [173, 41], [179, 70], [192, 42], [198, 71], [216, 33], [225, 10], [218, 52], [206, 95], [195, 101], [201, 82], [232, 61], [286, 50]], [[62, 24], [150, 17], [292, 7]]],
];
export const signature = (side) => SIGN[side].map(smooth);

export const path = (d, cls = '') => `<path class="tah ${cls}" pathLength="1" d="${d}"/>`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Napíše tah (nebo víc tahů za sebou); vrací slib, že inkoust doschl
export async function write(list, ms = 600, delay = 0) {
  for (const p of [list].flat()) { p.classList.add('psano'); if (still()) continue; const a = p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms / [list].flat().length, delay, easing: 'cubic-bezier(.45, .05, .5, .95)', fill: 'backwards' }); delay = 0; await a.finished.catch(() => {}); }
}
export function wipe(list) { for (const p of [list].flat()) { if (!p.classList.contains('psano')) continue; p.getAnimations().forEach((a) => a.cancel()); if (!still()) p.animate([{ strokeDashoffset: 0, opacity: 1 }, { strokeDashoffset: -1, opacity: 0.3 }], { duration: 220 }); setTimeout(() => p.classList.remove('psano'), still() ? 0 : 200); } }

// Rámečky malých věcí: načmárnuté perem nebo tužkou. Styl si je bere z proměnných --pero, --tuzka, --cervena.
function frame(color, seed, twice, width = 3.4) {
  const r = rnd(seed), j = (k = 2.2) => (r() - 0.5) * k, side = () => [[[4 + j(), 8 + j()], [35, 7 + j()], [68, 8 + j()], [98 + j(), 6 + j()]], [[92 + j(), 3], [93 + j(), 36], [91 + j(), 67], [93 + j(), 97 + j()]], [[97, 92 + j()], [66, 93 + j()], [34, 91 + j()], [3 + j(), 93 + j()]], [[8 + j(), 98], [7 + j(), 66], [8 + j(), 33], [6 + j(), 3 + j()]]].map(smooth).join('');
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><g fill="none" stroke="${color}" stroke-linecap="round"><path stroke-width="${width}" d="${side()}"/>${twice ? `<path stroke-width="${width * 0.55}" opacity=".6" d="${side()}"/>` : ''}</g></svg>`; return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
}
export function frames() { const s = document.documentElement.style; s.setProperty('--pero', frame('#1e3c7a', 41, true)); s.setProperty('--pero2', frame('#1e3c7a', 977, false, 4)); s.setProperty('--tuzka', frame('#5a5a55', 1213, true, 2.6)); s.setProperty('--cervena', frame('#a82a19', 313, true, 4)); s.setProperty('--krida', frame('#e8e4d4', 555, true, 2.8)); s.setProperty('--zelena', frame('#2f6b4f', 733, true, 4)); s.setProperty('--zluta-t', frame('#ffd97a', 217, true, 3.6)); }
