// Číslo na zadní stěně: pár tahů tlustým štětcem, kterému postupně dochází barva. Malba leží v červené složce, záře kolem ní v zelené.
export const SPAN = [3.5, 1.8]; // kolik výšek číslice obrázek zabírá na šířku a na výšku
const K = 430, W = 0.098, rnd = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAHY = [ // dráha [x, y, tlak], suchá část začíná v dílu sucho
  { p: [[-1.40, 0.50, 0.95], [-1.41, 0.18, 1.08], [-1.45, -0.18, 1], [-1.52, -0.52, 0.72]], sucho: 0.55 },
  { p: [[-0.80, 0.46, 1], [-0.80, 0.14, 1.05], [-0.84, -0.2, 1.05], [-0.87, -0.56, 0.7]], sucho: 0.68 },
  { p: [[-0.27, 0.35, 0.7], [-0.06, 0.49, 0.95], [0.18, 0.40, 1.05], [0.21, 0.20, 1], [0.05, 0.06, 0.85], [-0.10, 0.02, 0.6]], sucho: 0.7 },
  { p: [[-0.04, 0.05, 0.75], [0.20, 0.02, 1], [0.35, -0.16, 1.05], [0.28, -0.38, 1], [0.05, -0.50, 0.95], [-0.32, -0.42, 0.55]], sucho: 0.5 },
  { p: [[0.72, 0.38, 0.8], [1.02, 0.43, 1], [1.40, 0.47, 0.85]], sucho: 0.6 },
  { p: [[1.42, 0.50, 0.9], [1.29, 0.16, 1.05], [1.17, -0.18, 1], [1.06, -0.56, 0.62]], sucho: 0.45 },
];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); // hladká křivka body
function trace(P) { const L = []; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 40; k++) { const A = P[Math.max(0, i - 1)], B = P[i], C = P[i + 1], D = P[Math.min(P.length - 1, i + 2)]; L.push([0, 1, 2].map((q) => cr(A[q], B[q], C[q], D[q], k / 40))); } L.push(P[P.length - 1]); return L; }
export function cislo() {
  const c = document.createElement('canvas'); c.width = SPAN[0] * K; c.height = SPAN[1] * K; const x = c.getContext('2d'), X = (v) => (v + SPAN[0] / 2) * K, Y = (v) => (SPAN[1] / 2 - v) * K; x.strokeStyle = x.fillStyle = '#f00'; x.lineJoin = 'round';
  TAHY.forEach(({ p, sucho }, n) => {
    const R = rnd(1137 + n * 77), L = trace(p), N = 74, m = L.length - 1, nor = L.map((_, i) => { const a = L[Math.max(0, i - 2)], b = L[Math.min(m, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let j = 0; j < N; j++) { // každá štětina kreslí svou čáru a po čase začne vynechávat
      const s = (j + 0.5) / N * 2 - 1 + (R() - 0.5) * 0.03, edge = Math.abs(s), lean = R() < 0.16 ? 0.35 : 1, dry = (sucho + (R() - 0.35) * 0.6) * lean - edge ** 4 * 0.22, a0 = R() * 0.035 + edge * edge * 0.03, a1 = 1 - R() * 0.07 - edge ** 3 * 0.06, ph = R() * 9; let on = true, next = a0, open = false;
      x.lineWidth = 2 * W * K / N * (1.5 + R() * 0.9); x.beginPath();
      for (let i = 0; i <= m; i++) { const t = i / m; if (t < a0 || t > a1) { open = false; continue; } if (t >= next) { const q = Math.max(0, (t - dry) / Math.max(0.12, 1 - dry)); on = q <= 0 || R() > 0.22 + q * 0.62; next = t + (on ? 0.012 + R() * 0.07 * (1.3 - Math.min(1, q)) : 0.01 + R() * 0.05 * (0.5 + q)); } if (!on) { open = false; continue; }
        const r = s * W * L[i][2] * (1 + 0.05 * Math.sin(t * 7 + ph)), px = X(L[i][0] + nor[i][0] * r), py = Y(L[i][1] + nor[i][1] * r); open ? x.lineTo(px, py) : x.moveTo(px, py); open = true; }
      x.stroke(); }
    for (let k = 0; k < 16; k++) { const e = L[m], a = R() * 6.28, d = W * (0.7 + R() * 1.1); x.beginPath(); x.arc(X(e[0] + Math.cos(a) * d * 0.9), Y(e[1] + Math.sin(a) * d * 0.7), 0.6 + R() * 2.2, 0, 7); x.fill(); }
  });
  const small = (w) => { const q = document.createElement('canvas'); q.width = c.width / w; q.height = c.height / w; return q; }, a = small(12), b = small(36), ga = a.getContext('2d'), gb = b.getContext('2d'); // rozmazání zmenšením, filtry Safari neumí
  ga.drawImage(c, 0, 0, a.width, a.height); ga.globalCompositeOperation = 'source-in'; ga.fillStyle = '#0f0'; ga.fillRect(0, 0, a.width, a.height); gb.drawImage(a, 0, 0, b.width, b.height);
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.5; g.drawImage(a, 0, 0, o.width, o.height); g.drawImage(b, 0, 0, o.width, o.height); return o;
}
