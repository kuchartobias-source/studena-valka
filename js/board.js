// Povrch stolu se maluje na plátno: smaltovaná ocelová deska s poklopy v pásmu a železnou oponou.
export const HALF = 4.6;          // deska sahá od −4.6 do 4.6 (pole ±4, zbytek okraj s popisem)

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function noise(size, cell, seed) { // hladký šum 0–255 v malém plátně, roztáhne se interpolací
  const n = Math.ceil(size / cell) + 1, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), d = x.createImageData(n, n), r = rng(seed);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  return c;
}

export const PAINT = {
  light: '#d3cbae', dark: '#6b8574', edge: '#33443b', ink: '#d9d0b0', zoneLight: '#c6bfa4', zoneDark: '#5f7868', steel: '#8b918c', yellow: '#d9a728', black: '#1c201d',
};

export function paintBoard(size = 2048, font = '"Barlow Condensed", Bahnschrift, "Arial Narrow", sans-serif', P = PAINT, lane = true) { // lane = sloupec h je kolej pro sila
  const S = size, k = S / (2 * HALF), X = (x) => (x + HALF) * k, r = rng(1962);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const C = mk(), H = mk(), c = C.getContext('2d'), h = H.getContext('2d', { willReadFrequently: true });
  // výška: šedá 128 = rovina; drsnost jde zvlášť do G kanálu výškového plátna: R = výška, G = drsnost, B = kov
  const both = (fn) => { fn(c); fn(h); };
  c.fillStyle = P.edge; c.fillRect(0, 0, S, S);
  h.fillStyle = 'rgb(128,96,0)'; h.fillRect(0, 0, S, S);
  // pole
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const light = (x + y) % 2 === 0, zone = y === 3 || y === 4;
    c.fillStyle = zone ? (light ? P.zoneLight : P.zoneDark) : (light ? P.light : P.dark);
    c.fillRect(X(x - 4), X(y - 4), k + 1, k + 1);
    const g = (r() - 0.5) * 0.05; c.fillStyle = g > 0 ? `rgba(255,250,230,${g})` : `rgba(10,20,15,${-g})`; c.fillRect(X(x - 4), X(y - 4), k + 1, k + 1);
  }
  // skvrny a zašlost
  c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.34; c.imageSmoothingQuality = 'high';
  c.drawImage(noise(S, S / 7, 11), 0, 0, S, S); c.globalAlpha = 0.26; c.drawImage(noise(S, S / 42, 12), 0, 0, S, S); c.globalAlpha = 0.18; c.drawImage(noise(S, 3, 13), 0, 0, S, S); c.restore();
  h.save(); h.globalCompositeOperation = 'soft-light'; h.globalAlpha = 0.35; h.drawImage(noise(S, S / 30, 14), 0, 0, S, S); h.globalAlpha = 0.16; h.drawImage(noise(S, 5, 15), 0, 0, S, S); h.restore();
  // drážky mezi poli
  for (let i = 0; i <= 8; i++) {
    const p = X(i - 4), w = k * 0.012;
    c.fillStyle = 'rgba(12,20,16,.62)'; c.fillRect(p - w, X(-4), 2 * w, 8 * k); c.fillRect(X(-4), p - w, 8 * k, 2 * w);
    h.fillStyle = 'rgb(84,150,0)'; h.fillRect(p - w * 1.2, X(-4), 2.4 * w, 8 * k); h.fillRect(X(-4), p - w * 1.2, 8 * k, 2.4 * w);
  }
  // poklopy v pásmu: 16 ocelových vík, pod kterými mohou být objekty
  for (let y = 2; y <= 5; y++) for (let x = 0; x < (lane ? 7 : 8); x++) { // poklopy: pásma obou stran
    const cx = X(x - 3.5), cy = X(y - 3.5), R = k * 0.375, a0 = r() * 6.28;
    both((q) => { q.save(); q.translate(cx, cy); });
    // límec
    h.fillStyle = 'rgb(150,92,0)'; h.beginPath(); h.arc(0, 0, R * 1.12, 0, 7); h.fill();
    c.fillStyle = 'rgba(20,30,25,.30)'; c.beginPath(); c.arc(0, 0, R * 1.14, 0, 7); c.fill();
    c.fillStyle = (x + y) % 2 === 0 ? '#aaa58e' : '#566c5f'; c.beginPath(); c.arc(0, 0, R * 1.09, 0, 7); c.fill();
    h.fillStyle = 'rgb(70,140,0)'; h.beginPath(); h.arc(0, 0, R, 0, 7); h.fill();
    c.fillStyle = 'rgba(8,14,11,.8)'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
    // víko z rýhovaného plechu
    h.fillStyle = 'rgb(140,88,200)'; h.beginPath(); h.arc(0, 0, R * 0.95, 0, 7); h.fill();
    const g = c.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R); g.addColorStop(0, '#a3a89f'); g.addColorStop(1, '#7d847d');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.95, 0, 7); c.fill();
    both((q) => { q.save(); q.beginPath(); q.arc(0, 0, R * 0.78, 0, 7); q.clip(); });
    const st = R * 0.21;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
      const px = i * st, py = j * st, ang = (i + j) % 2 ? Math.PI / 4 : -Math.PI / 4;
      both((q) => { q.save(); q.translate(px, py); q.rotate(ang); q.beginPath(); q.ellipse(0, 0, st * 0.42, st * 0.1, 0, 0, 7); q.fillStyle = q === h ? 'rgb(182,70,200)' : 'rgba(214,220,208,.5)'; q.fill(); q.restore(); });
    }
    both((q) => q.restore());
    // kroužek a šrouby
    c.strokeStyle = 'rgba(30,38,33,.6)'; c.lineWidth = R * 0.03; c.beginPath(); c.arc(0, 0, R * 0.8, 0, 7); c.stroke();
    h.strokeStyle = 'rgb(100,110,120)'; h.lineWidth = R * 0.04; h.beginPath(); h.arc(0, 0, R * 0.8, 0, 7); h.stroke();
    for (let i = 0; i < 6; i++) {
      const t = a0 + i * Math.PI / 3, px = Math.cos(t) * R * 0.875, py = Math.sin(t) * R * 0.875;
      h.fillStyle = 'rgb(205,80,220)'; h.beginPath(); h.arc(px, py, R * 0.055, 0, 7); h.fill();
      c.fillStyle = '#b9beb4'; c.beginPath(); c.arc(px, py, R * 0.055, 0, 7); c.fill(); c.strokeStyle = 'rgba(20,26,22,.7)'; c.lineWidth = R * 0.018; c.stroke();
    }
    both((q) => q.restore());
  }
  if (lane) { // kolej sil: ocelové koryto, dvě kolejnice a po stranách stupnice nebezpečí, u opony je nejhůř
    const x0 = X(3), w = k, warn = ['#3f7d56', '#d9a728', '#cc6a22', '#a82a19'];
    c.fillStyle = '#39423d'; c.fillRect(x0, X(-4), w, 8 * k); h.fillStyle = 'rgb(112,120,120)'; h.fillRect(x0, X(-4), w, 8 * k);
    c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.5; c.beginPath(); c.rect(x0, X(-4), w, 8 * k); c.clip(); c.drawImage(noise(S, S / 60, 21), 0, 0, S, S); c.restore();
    for (let y = 0; y < 8; y++) {
      const n = y > 3 ? 7 - y : y, top = X(y - 4), g = k * 0.03, dir = y > 3 ? -1 : 1; // n = kolik polí ujelo silo od domova
      for (const s of [0, 1]) { // klín stupnice se k oponě rozšiřuje
        const a = (0.055 + n * 0.028) * k, b = a + 0.028 * k, near = dir < 0 ? b : a, far = dir < 0 ? a : b, e = s ? x0 + w - g : x0 + g * 1.6, q = s ? -1 : 1;
        for (const [z, f] of [[c, warn[n]], [h, 'rgb(138,86,0)']]) { z.fillStyle = f; z.beginPath(); z.moveTo(e, top + g); z.lineTo(e + q * near, top + g); z.lineTo(e + q * far, top + k - g); z.lineTo(e, top + k - g); z.fill(); }
      }
      c.fillStyle = 'rgba(8,12,10,.72)'; c.fillRect(x0, top - k * 0.012, w, k * 0.024); h.fillStyle = 'rgb(84,150,0)'; h.fillRect(x0, top - k * 0.014, w, k * 0.028);
      for (let i = 0; i < 4; i++) { const yy = top + k * (0.06 + i * 0.25); c.fillStyle = '#23291f'; c.fillRect(x0 + k * 0.23, yy, k * 0.54, k * 0.1); h.fillStyle = 'rgb(126,150,0)'; h.fillRect(x0 + k * 0.23, yy, k * 0.54, k * 0.1); } // pražce
    }
    for (const f of [0.3, 0.66]) { c.fillStyle = 'rgba(6,10,8,.6)'; c.fillRect(x0 + k * (f - 0.012), X(-4), k * 0.064, 8 * k); c.fillStyle = '#aab0a8'; c.fillRect(x0 + k * f, X(-4), k * 0.04, 8 * k); h.fillStyle = 'rgb(196,62,235)'; h.fillRect(x0 + k * f, X(-4), k * 0.04, 8 * k); } // kolejnice
    c.fillStyle = '#1a211d'; c.fillRect(x0 - k * 0.028, X(-4), k * 0.056, 8 * k); c.fillStyle = '#8b918c'; c.fillRect(x0 - k * 0.01, X(-4), k * 0.02, 8 * k); h.fillStyle = 'rgb(60,150,0)'; h.fillRect(x0 - k * 0.028, X(-4), k * 0.056, 8 * k); h.fillStyle = 'rgb(176,80,220)'; h.fillRect(x0 - k * 0.01, X(-4), k * 0.02, 8 * k); // hrana mezi polem a kolejí
  }
  // železná opona: výstražný pás mezi 4. a 5. řadou
  const cw = k * 0.052, y0 = X(0) - cw;
  c.save(); c.beginPath(); c.rect(X(-4), y0, 8 * k, 2 * cw); c.clip(); c.fillStyle = P.yellow; c.fillRect(X(-4), y0, 8 * k, 2 * cw); c.fillStyle = P.black;
  for (let x = -4.2; x < 4.2; x += 0.16) { c.beginPath(); c.moveTo(X(x), y0 + 2 * cw); c.lineTo(X(x + 0.08), y0 + 2 * cw); c.lineTo(X(x + 0.16), y0); c.lineTo(X(x + 0.08), y0); c.fill(); }
  c.restore(); h.fillStyle = 'rgb(150,130,0)'; h.fillRect(X(-4), y0, 8 * k, 2 * cw);
  // rámeček a popis
  c.strokeStyle = P.ink; c.lineWidth = k * 0.02; c.strokeRect(X(-4.05), X(-4.05), 8.1 * k, 8.1 * k);
  c.fillStyle = P.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${k * 0.3}px ${font}`;
  h.fillStyle = 'rgb(140,120,0)'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.font = c.font;
  for (let i = 0; i < 8; i++) {
    const L = 'ABCDEFGH'[i], N = String(8 - i);
    both((q) => {
      q.fillText(L, X(i - 3.5), X(4.315)); q.fillText(N, X(-4.315), X(i - 3.5));
      q.save(); q.translate(X(i - 3.5), X(-4.315)); q.rotate(Math.PI); q.fillText(L, 0, 0); q.restore();
      q.save(); q.translate(X(4.315), X(i - 3.5)); q.rotate(Math.PI); q.fillText(N, 0, 0); q.restore();
    });
  }
  // škrábance: tenké světlé čáry a oprýskané rohy
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, a = r() * 6.28, l = k * (0.05 + r() * r() * 0.9), w = 0.5 + r() * 1.2;
    c.strokeStyle = r() < 0.6 ? `rgba(240,236,215,${0.05 + r() * 0.13})` : `rgba(20,28,24,${0.05 + r() * 0.12})`; c.lineWidth = w;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    h.strokeStyle = `rgba(110,170,0,${0.25 + r() * 0.3})`; h.lineWidth = w; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const x = X(Math.floor(r() * 9) - 4) + (r() - 0.5) * k * 0.1, y = X(Math.floor(r() * 9) - 4) + (r() - 0.5) * k * 0.1, R = k * (0.008 + r() * 0.022);
    both((q) => { q.fillStyle = q === h ? 'rgb(96,130,0)' : 'rgba(38,46,41,.75)'; q.beginPath(); for (let j = 0; j < 7; j++) { const t = j / 7 * 6.28, R2 = R * (0.6 + r() * 0.7); q.lineTo(x + Math.cos(t) * R2, y + Math.sin(t) * R2); } q.fill(); });
  }
  return { color: C, normal: normals(H, 2.2) };
}

// Z výškového plátna spočítá mapu normál: RG = sklon, B = drsnost, A = kov (menší než půl = kov)
export function normals(H, k) {
  const S = H.width, d = H.getContext('2d').getImageData(0, 0, S, S).data, o = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    const ym = (y ? y - 1 : 0) * S, yp = (y < S - 1 ? y + 1 : y) * S, yo = (S - 1 - y) * S; // řádky zdola nahoru jako ve WebGL
    for (let x = 0; x < S; x++) {
      const xm = x ? x - 1 : 0, xp = x < S - 1 ? x + 1 : x, i = (y * S + x) * 4, j = (yo + x) * 4;
      const dx = (d[(y * S + xm) * 4] - d[(y * S + xp) * 4]) / 255 * k, dy = (d[(yp + x) * 4] - d[(ym + x) * 4]) / 255 * k;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      o[j] = (dx * l * 0.5 + 0.5) * 255; o[j + 1] = (dy * l * 0.5 + 0.5) * 255; o[j + 2] = d[i + 1]; o[j + 3] = 255 - d[i + 2];
    }
  }
  return { data: o, size: S };
}
