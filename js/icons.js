// Značky v mřížce 100×100. Tytéž cesty kreslí strany kostek (canvas) i přístroje na stránce (SVG).
// Každá značka = [cesta, …]; kladné výplně, pravidlo evenodd (díry se vykusují).
const orbit = (deg) => { // elipsa jako prstenec, natočená o úhel
  const a = deg * Math.PI / 180, P = (rx, ry, n = 48) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t); return [50 + x * Math.cos(a) - y * Math.sin(a), 50 + x * Math.sin(a) + y * Math.cos(a)]; });
  const s = (q) => 'M' + q.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
  return s(P(41, 15.5)) + s(P(35.5, 10));
};
const star = (cx, cy, R, r, n = 5, rot = -90) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; return `${(cx + q * Math.cos(a)).toFixed(2)} ${(cy + q * Math.sin(a)).toFixed(2)}`; }).join('L') + 'Z';
const disc = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Trojlístek záření: tři výseče a střed
const blade = (a) => { const p = (r, d) => { const t = (a + d) * Math.PI / 180; return `${(50 + r * Math.cos(t)).toFixed(2)} ${(52 + r * Math.sin(t)).toFixed(2)}`; }; return `M${p(14.5, -30)}L${p(45, -30)}A45 45 0 0 1 ${p(45, 30)}L${p(14.5, 30)}A14.5 14.5 0 0 0 ${p(14.5, -30)}Z`; };

export const ICONS = {
  // Voják: přilba s hvězdou a podbradníkem
  vojak: ['M10 62C10 34 27 17 50 17S90 34 90 62L95 67C96 71 94 73 90 73L10 73C6 73 4 71 5 67Z' + star(50, 45, 13.5, 5.6), 'M22 78L32 78C34 86 41 90 50 90S66 86 68 78L78 78C75 90 64 97 50 97S25 90 22 78Z'],
  // Horník: zkřížené mlátky (hornický znak)
  hornik: ['M14.5 93.5L6.5 85.5L58 34L66 42Z', 'M85.5 93.5L93.5 85.5L42 34L34 42Z', 'M50.5 26.5L69 8L92 31L73.5 49.5Z', 'M49.5 26.5L31 8C22 9 11 18 8 31L26.5 49.5Z'],
  // Chemik: baňka s hladinou
  chemik: ['M36 6L64 6L64 14L60 14L60 38L86 82C90 90 86 95 79 95L21 95C14 95 10 90 14 82L40 38L40 14L36 14ZM47 14L47 40L34.5 61L65.5 61L53 40L53 14Z' + disc(40, 76, 5.2) + disc(56, 84, 4) + disc(59, 70, 3.2)],
  // Tři znaky na kostkách: těžba (mlátky), rafinace (trojlístek), výzkum (atom)
  obohaceni: [blade(90), blade(210), blade(330), disc(50, 52, 9)],
  // Vědec: atom
  vedec: [orbit(90), orbit(30), orbit(150), disc(50, 50, 8)],
  // Agent: oko
  agent: ['M3 50C16 27 32 17 50 17S84 27 97 50C84 73 68 83 50 83S16 73 3 50ZM14 50C24 65 36 73 50 73S76 65 86 50C76 35 64 27 50 27S24 35 14 50Z', disc(50, 50, 16.5) + disc(56, 44, 5)],
  // Diplomat: holubice s ratolestí
  diplomat: ['M4 41L17 35C20 26 30 21 39 26C43 28 46 32 48 37C47 24 53 11 68 3C68 11 70 16 74 20L82 12C83 19 84 24 88 28L97 24C95 42 86 56 70 62L95 72L89 77L95 84L62 79C49 87 32 83 25 70C20 61 22 50 21 44Z' + disc(29.5, 34, 3)],
};
ICONS.obrana = [disc(50, 50, 46) + disc(50, 50, 38), 'M50 19L78 67H22Z']; // znak Civilní obrany: trojúhelník v kruhu
ICONS.sklad = ['M8 36L50 12L92 36V88H8ZM18 42V78H82V42L50 24Z', 'M26 46H74V53H26ZM26 58H74V65H26ZM26 70H74V78H26Z']; // Skladiště: hala s roletou
ICONS.konstrukce = ['M83 8L92 17L79 30L82 37L89 38L99 28C101 39 93 49 82 49C79 49 77 48.5 75 47.500L34 88.500C29 94 21 94 16 89C11 84 11 76 16.500 71L57.500 30C56.500 28 56 26 56 23C56 12 66 4 77 6L67 16L68 23L75 26ZM26 76a4 4 0 1 0 .01 0Z']; // montážní klíč
ICONS.ticho = ['M60 8C38 10 22 28 22 50C22 74 41 92 64 92C75 92 85 88 92 81C66 82 48 68 47 46C46.500 30 51 17 60 8Z', star(76, 32, 13, 5)]; // noc
ICONS.tezba = ICONS.hornik; ICONS.vyzkum = ICONS.vedec;
export const JOBS = ['tezba', 'obohaceni', 'vyzkum'];                 // pořadí jako v pos.js
export const FACE_ORDER = ['tezba', 'tezba', 'vyzkum', 'vyzkum', 'obohaceni', 'obohaceni']; // nahoře, dole, vpředu, vzadu, vpravo, vlevo
export const MARK_ICON = [1, 5, 3];                                    // znak práce → číslo značky na desce (table.marks)

export const svgIcon = (name, cls = '') => `<svg class="ik ${cls}" viewBox="0 0 100 100" aria-hidden="true">${ICONS[name].map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join('')}</svg>`;

// Plátno jedné strany kostky: R = barva značky, B = výška (značka je vyfrézovaná, proto rozmazané okraje)
export function faceCanvas(name, size = 256, part = 0.68) {
  const make = (blur) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (blur) x.filter = `blur(${blur}px)`;
    x.translate(size * (1 - part) / 2, size * (1 - part) / 2); x.scale(size * part / 100, size * part / 100);
    for (const d of ICONS[name]) x.fill(new Path2D(d), 'evenodd');
    return x.getImageData(0, 0, size, size).data;
  };
  const a = make(0), h = make(size / 110), c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), o = x.createImageData(size, size);
  for (let i = 0; i < a.length; i += 4) { o.data[i] = a[i + 3]; o.data[i + 1] = 0; o.data[i + 2] = 255 - h[i + 3]; o.data[i + 3] = 255; }
  x.putImageData(o, 0, 0);
  return c;
}
