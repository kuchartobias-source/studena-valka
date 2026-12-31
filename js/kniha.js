// Předpis DEFCON: kniha, která přiletí z poličky, otevře se a listuje se v ní opravdovými listy.
// Text je z PRAVIDLA.md, stránky se zalomí podle velikosti knihy; psací stroj je předpis, pero jsou poznámky předchozí služby.
import { ICONS } from './icons.js?v=17';
import { cover } from './signs.js?v=17';
import { line, path } from './ink.js?v=17';
import { mul, trans } from './mat.js?v=17';

// ---------- obrázky ----------
const paths = (n) => ICONS[n].map((d) => `<path d="${d}"/>`).join('');
const face = (n, o, x, y, r, fill) => { const m = [x[0] * r / 100, x[1] * r / 100, y[0] * r / 100, y[1] * r / 100, o[0], o[1]].map((v) => v.toFixed(3)).join(' '); return `<g transform="matrix(${m})"><rect width="100" height="100" rx="13" fill="${fill}"/><g transform="translate(17 17) scale(.66)" fill="#1c2421" fill-rule="evenodd">${paths(n)}</g></g>`; };
export const cube = (cx, cy, r, [top, front, side]) => { const c = 0.866, L = [cx - c * r, cy - r / 2]; return face(top, L, [c, -0.5], [c, 0.5], r, '#fffaea') + face(front, L, [c, 0.5], [0, 1], r, '#e6dcc0') + face(side, [cx, cy], [c, -0.5], [0, 1], r, '#cdbf98'); };
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = (d) => `${(x2 - 11 * Math.cos(a + d)).toFixed(1)} ${(y2 - 11 * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${h(0.5)}L${x2} ${y2}L${h(-0.5)}" fill="none" stroke="#c8321f" stroke-width="3.5"/>`; };
const T = (x, y, t, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${more}>${t}</text>`;
const mini = (fn, k = 26) => { let h = ''; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = r * 8 + f, z = f === 7 ? '' : r === 2 || r === 3 ? 'w' : r === 4 || r === 5 ? 'b' : ''; h += `<rect x="${f * k}" y="${(7 - r) * k}" width="${k}" height="${k}" fill="${z === 'w' ? ((r + f) & 1 ? '#a9c4d6' : '#86a9c0') : z === 'b' ? ((r + f) & 1 ? '#e7b3a4' : '#d68f7d') : (r + f) & 1 ? '#f1e8cf' : '#cbbf9c'}"/>${fn(s, f * k, (7 - r) * k, k) || ''}`; } return h + `<rect x="-3" y="${4 * k - 2.5}" width="${8 * k + 6}" height="5" fill="#1c2421"/>`; };
const ic = (n, x, y, s, c = '#1c2421') => `<g transform="translate(${x} ${y}) scale(${s / 100})" fill="${c}" fill-rule="evenodd">${paths(n)}</g>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" class="obr" font-family="Special Elite,Courier Prime,monospace" font-size="12.4" fill="#1c2421" aria-hidden="true">${body}</svg>`;
const FIG = {
  1: () => svg(320, 236, `<g transform="translate(56 4)">${mini((s, x, y, k) => (s === 24 ? ic('tezba', x + 3, y + 3, k - 6) : s === 19 ? ic('obohaceni', x + 3, y + 3, k - 6) : s === 29 ? ic('vyzkum', x + 3, y + 3, k - 6) : ''))}</g>${T(28, 64, 'Východ')}${T(28, 158, 'Západ')}${T(292, 110, 'opona')}<text x="160" y="231" text-anchor="middle">Příklad: důl a4, rafinerie d3, stanice f4</text>`),
  2: () => svg(330, 132, `${T(66, 14, '1. Lid')}${cube(66, 60, 27, ['tezba', 'vyzkum', 'obohaceni'])}${arrow(34, 102, 98, 102)}${T(66, 126, 'převalit')}${arrow(118, 60, 142, 60)}${T(236, 14, '2. figura')}<path d="M168 40L186 58M186 58V46M186 58H174" stroke="#c8321f" stroke-width="3.5" fill="none"/><path d="M160 88H196L190 76H166Z" fill="#6d7872"/>${T(178, 126, 'táhnout')}<circle cx="236" cy="60" r="21" fill="none" stroke="#c8321f" stroke-width="4"/><path d="M236 30V46M236 74V90M206 60H222M250 60H266" stroke="#c8321f" stroke-width="4"/>${T(236, 126, 'odpálit')}<path d="M276 90V62C276 42 318 42 318 62V90Z" fill="#6d7872"/><path d="M286 90V60C288 34 306 34 308 60V90Z" fill="#c8321f"/>${T(297, 126, 'nabít')}`),
  3: () => svg(330, 258, `${cube(165, 40, 36, ['tezba', 'vyzkum', 'obohaceni'])}${T(165, 98, 'výchozí poloha')}${arrow(130, 108, 72, 140)}${arrow(165, 108, 165, 140)}${arrow(200, 108, 258, 140)}${cube(54, 184, 32, ['vyzkum', 'tezba', 'obohaceni'])}${cube(165, 184, 32, ['tezba', 'vyzkum', 'obohaceni'])}${cube(276, 184, 32, ['obohaceni', 'vyzkum', 'tezba'])}${T(54, 234, 'krok:')}${T(54, 250, 'Výzkum')}${T(165, 234, 'skok o dvě:')}${T(165, 250, 'Těžba')}${T(276, 234, 'úkrok:')}${T(276, 250, 'Rafinace')}`),
  4: () => svg(330, 154, `${ic('tezba', 14, 6, 46)}${ic('obohaceni', 124, 6, 46)}${ic('vyzkum', 124, 86, 46)}${T(37, 68, 'důl')}${T(147, 68, 'rafinerie')}${T(147, 150, 'stanice')}${arrow(70, 29, 114, 29)}${arrow(178, 33, 208, 55)}${arrow(178, 107, 208, 87)}<g font-size="17" font-weight="700" fill="#a82a19">${T(208, 32, '4×', 'font-weight="700"')}${T(208, 122, '4×', 'font-weight="700"')}</g><path d="M252 108V62C254 24 288 24 290 62V108Z" fill="#c8321f"/><path d="M246 108H296V118H246Z" fill="#6d7872"/>${T(271, 140, 'bomba')}${ic('konstrukce', 214, 54, 33)}`),
  5: () => svg(320, 236, `<g transform="translate(56 4)">${mini((s, x, y, k) => { const f = s & 7, r = s >> 3, q = Math.abs(f - 2) <= 1 && Math.abs(r - 4) <= 1, b = f < 7 && r > 3 && r < 6 && Math.abs(f - 5) === r - 2; return (q ? `<rect x="${x}" y="${y}" width="${k}" height="${k}" fill="#e9b62b" opacity=".6"/>` : '') + (b ? `<circle cx="${x + k / 2}" cy="${y + k / 2}" r="8" fill="none" stroke="#a82a19" stroke-width="3"/>` : '') + (s === 34 ? T(x + k / 2, y + 20, 'Š', 'font-size="21" font-weight="700"') : s === 21 ? T(x + k / 2, y + 20, 'R', 'font-size="21" font-weight="700"') : ''); })}</g><text x="160" y="231" text-anchor="middle">Co slyší Špión a kam dostřelí rampa</text>`),
  6: () => svg(320, 236, `<g transform="translate(56 4)">${mini((s, x, y, k) => (s >> 3 > 2 && (s & 7) < 7 ? `<rect x="${x}" y="${y}" width="${k}" height="${k}" fill="#c8321f" opacity=".38"/>` : '') + (s === 31 ? `<path d="M${x + 5} ${y + 23}V${y + 13}C${x + 6} ${y + 1} ${x + 20} ${y + 1} ${x + 21} ${y + 13}V${y + 23}Z" fill="#1c2421"/>` : s === 59 ? T(x + k / 2, y + 20, 'V', 'font-size="21" font-weight="700"') : ''))}</g><text x="160" y="231" text-anchor="middle">Silo na h4 dostřelí na Vůdce až na d8</text>`),
  7: () => { const C = [['mír', 'prohra', 'mír'], ['výhra', 'zánik', 'výhra'], ['mír', 'prohra', 'mír']], F = { mír: '#2f5d50', výhra: '#2b5f8f', prohra: '#8f2013', zánik: '#26241d' }; return svg(330, 176, `<g font-size="12">${T(153, 14, 'klíč nechal')}${T(224, 14, 'otočil')}${T(293, 14, 'maketa')}${C.map((r, y) => r.map((w, x) => `<rect x="${120 + x * 70}" y="${22 + y * 44}" width="66" height="40" fill="${F[w]}"/>${T(153 + x * 70, 46 + y * 44, w, 'fill="#fff"')}`).join('')).join('')}<text x="4" y="46">klíč nechám</text><text x="4" y="90">otočím</text><text x="4" y="134">mám maketu</text></g>${T(165, 172, 'Nabili oba: vlevo já, nahoře soupeř')}`); },
  8: () => svg(330, 120, `<g font-size="31">${T(44, 56, '3 : 0', 'fill="#1f4138"')}${T(125, 56, '2 : 1', 'fill="#5b6236"')}${T(206, 56, '1 : 1', 'fill="#2b5f8f"')}${T(287, 56, '−1 : −1', 'fill="#8f2013" font-size="23"')}</g>${T(44, 84, 'úder')}${T(125, 84, 'ústup')}${T(206, 84, 'mír')}${T(287, 84, 'zánik')}`),
  9: () => svg(320, 150, `<g transform="rotate(-4 160 75)"><rect x="70" y="8" width="180" height="134" fill="#fffaea" stroke="#1c2421" stroke-width="2"/><g font-family="Courier Prime,monospace" font-size="14" font-weight="400"><text x="84" y="36">4. +1 uran</text><text x="84" y="60">7. rafinováno: 2</text><text x="84" y="84">9. tichá noc</text><text x="84" y="108">14. h4: MAKETA</text></g></g>`),
};
// Malý překladač PRAVIDLA.md: jediný zdroj pravidel pro web i pro čtení
const inline = (t) => t.replace(/&/g, '&amp;').replace(/(\d) : (?=\d)/g, '$1\u00a0:\u00a0').replace(/</g, '&lt;').replace(/−\d : −\d/g, (s) => `<span style="white-space:nowrap">${s.replace(/ /g, '\u00a0')}</span>`).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
function md(src) {
  const L = src.split('\n'), out = []; let i = 0;
  while (i < L.length) {
    const l = L[i]; if (!l.trim()) { i++; continue; }
    if (l.startsWith('- ')) { const a = []; while (i < L.length && L[i].startsWith('- ')) a.push(`<li>${inline(L[i++].slice(2))}</li>`); out.push(`<ul>${a.join('')}</ul>`); }
    else if (l.startsWith('|')) { const rows = []; while (i < L.length && L[i].startsWith('|')) rows.push(L[i++].slice(1, -1).split('|').map((c) => inline(c.trim()))); const [h, , ...b] = rows; out.push(`<table><thead><tr>${h.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((c, k) => (k && r.length > 2 ? `<td>${c}</td>` : k ? `<td class="body-t">${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table>`); }
    else { out.push(`<p>${inline(l)}</p>`); i++; }
  }
  return out.join('');
}
let book = null;
export const warm = () => chapters();
const chapters = async () => { if (book) return book; const t = await (await fetch('PRAVIDLA.md?v=17')).text(), [intro, ...rest] = t.replace(/\r/g, '').split('\n## '); return (book = [{ n: 0, name: 'O co jde', html: md(intro.split('\n').slice(1).join('\n')) }, ...rest.map((c) => { const [h, ...b] = c.split('\n'), m = h.match(/^(\d+)\. (.*)/); return { n: +m[1], name: m[2], html: md(b.join('\n')) }; })]); };

// ---------- poznámky perem: jen to, co z předpisu plyne ----------
const NOTE = { 0: 'Tak hlavně neuhnout dřív, než vím, co má on!', 1: 'rohem ano, hranou NE', 2: 'nejdřív kostka, pak figura!!', 3: 'krok = Výzkum, skok = Těžba, úkrok = Rafinace!', 4: 'nabil před čtrnáctým kolem = maketa', 5: 'chycený Vůdce = bomba v tahu!!', 6: 'z rohu se neutíká', 7: 'mám maketu → tvářit se klidně', 8: 'dvakrát ustoupit = pořád dva body', 9: 'propiska zase zmizela' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const elm = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

const scrib = (n) => { let d = 'M2 12', x = 2; for (let i = 0; i < 7 + n % 3; i++) { const a = Math.sin(i * 2.3 + n * 1.7), b = Math.cos(i * 1.9 + n); d += `C${x + 2} ${12 - 9 - a * 3} ${x + 5} ${12 - 8 + b * 3} ${x + 5} ${11 + a * 2}S${x + 7} ${14 + b * 2} ${x + 9} ${10 + a * 3}`; x += 8; } return `<svg viewBox="0 0 84 20" aria-hidden="true"><path d="${d}l9 -3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`; };
const LOANS = [['3. 9.', 'Vránová V.', '5. 9.', 'dobrý'], ['11. 9.', 'Sokol M.', '30. 9.', 'poznámky na okrajích'], ['2. 10.', 'Belmont A.', '', ''], ['14. 10.', 'Lind O.', '15. 10.', 'nečteno'], ['20. 10.', 'Buck G.', '4. 11.', 'propálená strana 7'], ['9. 12.', 'Vránová V.', '12. 12.', 'skvrna od kávy']];
const loans = () => `<div class="vypujcky"><table class="hlava"><tr><th>Název zapůjčené věci:</th><td>Předpis DEFCON</td></tr><tr><th>Evidenční číslo</th><td>1 / 1</td></tr></table><table><thead><tr><th>Datum vydání</th><th>Jméno a příjmení</th><th>Podpis</th><th>Datum vrácení</th><th>Stav při vrácení</th><th>Podpis</th></tr></thead><tbody>${[...LOANS, ...Array(9).fill(null)].map((r, i) => `<tr>${r ? `<td>${r[0]}</td><td>${r[1]}</td><td>${scrib(i)}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[2] ? scrib(9) : ''}</td>` : '<td></td>'.repeat(6)}</tr>`).join('')}</tbody></table></div>`;

export function rulebook(app) {
  const t = app.table, el = elm('svazek zavreny'), box = elm('knihovna'); box.append(el); let pages = [], starts = [], at = -1, one = false, pw = 0, ph = 0, busy = false, dead = false, C = null, opened = false;
  el.innerHTML = '<h2 class="skryt">Předpisy</h2><div class="vazba vl"></div><div class="vazba vp"></div><div class="rez rl"></div><div class="rez rp"></div><div class="misto-l"></div><div class="misto-p"></div><nav class="usi" aria-label="Kapitoly"></nav><button class="roh zpatky" aria-label="Předchozí strana"></button><button class="roh dal" aria-label="Další strana"></button>';
  const $ = (q) => el.querySelector(q), left = $('.misto-l'), right = $('.misto-p');
  const size = () => { const w = innerWidth, h = innerHeight; one = w < h * 1.05 || w < 720; ph = Math.min(h - (one ? 118 : 44), one ? w * 1.72 : 900); pw = ph * 0.715; const k = one ? (w - 34) / pw : (w * 0.955 - 40) / (2 * pw); if (one) pw = Math.min(w - 34, 560); else if (k < 1) { pw *= k; ph *= Math.max(k, 0.86); } pw = Math.round(pw); ph = Math.round(ph); el.classList.toggle('jedna', one); el.classList.toggle('nizka', ph < 480); el.classList.toggle('tesna', one && ph < 640); el.style.cssText = `--pw:${pw}px;--ph:${ph}px;font-size:${one ? Math.max(14.5, Math.min(17, pw / 23.5)) : Math.max(13.5, Math.min(pw / 30, ph / 40))}px`; };

  // Sazba: bloky se skládají na stránku, dokud se vejdou
  const leaf = (cls = '') => { const p = elm('list ' + cls, '<div class="sazba"></div>'); return p; };
  const typeset = () => {
    const probe = elm('zkouska-sazby'); probe.className = 'svazek mereni ' + (one ? 'jedna ' : '') + (ph < 480 ? 'nizka' : ''); probe.style.cssText = el.style.cssText; document.body.append(probe); pages = []; starts = [];
    const add = (cls) => { const p = leaf(cls); p.classList.add(one || pages.length % 2 ? 'pravy' : 'levy'); /* pravý list je u hřbetu užší, měřit se musí už tak */ probe.append(p); pages.push(p); return p.firstChild; }, room = (b) => b.scrollHeight <= b.clientHeight + 1;
    if (!one) pages.push(leaf('predsadka')), pages[0].firstChild.innerHTML = loans();
    const T = add('titul'); T.innerHTML = `<p class="kopie">Pro vnitřní potřebu krytu</p><h3>PŘEDPIS <br>DEFCON</h3><p>o vedení války <br>na šachovnici</p><ol>${C.map((c, i) => `<li><button data-k="${i}">${c.n ? c.n + '. ' : ''}${c.name}</button></li>`).join('')}</ol><p class="pero prip">Čti od začátku, vyplatí se to.</p><i class="tajne">TAJNÉ</i>`;
    C.forEach((c, i) => {
      const src = elm('', c.html), B = [...src.children]; if (FIG[c.n]) B.splice(B[0]?.tagName === 'UL' ? 0 : Math.min(1, B.length), 0, elm('obrazek', FIG[c.n]())); if (NOTE[c.n]) B.splice(Math.max(1, Math.ceil(B.length * 0.6)), 0, elm('pero', `<span>${NOTE[c.n]}</span><svg viewBox="0 0 200 9" preserveAspectRatio="none" aria-hidden="true">${path(line(200, i + 5), 'psano')}</svg>`));
      let b = add(); starts.push(pages.length - 1); b.innerHTML = `<h3>${c.n ? c.n + '. ' : ''}${c.name}</h3>`;
      const place = (n) => { b.append(n); if (room(b)) return; n.remove(); const list = n.tagName === 'UL' ? n : n.tagName === 'TABLE' ? n.tBodies[0] : null; if (list && list.children.length > 1) { const shell = () => { const s = n.cloneNode(true); (s.tBodies?.[0] || s).replaceChildren(); return s; }; let s = shell(), S = s.tBodies?.[0] || s; b.append(s); for (const x of [...list.children]) { S.append(x); if (room(b)) continue; x.remove(); if (!S.children.length) s.remove(); b = add(); s = shell(); S = s.tBodies?.[0] || s; b.append(s); S.append(x); } return; } b = add(); b.append(n); if (n.classList.contains('obrazek')) { const g = n.querySelector('svg'); while (!room(b) && g.clientHeight > 60) g.style.maxHeight = g.clientHeight * 0.85 + 'px'; } };
      B.forEach(place);
    });
    if (!one) { if (pages.length % 2 === 0) add('prazdny').innerHTML = '<p class="pero">poznámky:</p><p class="pero">nic, co by nebylo v předpisu</p>'; const e = leaf('predsadka zadni'); e.firstChild.innerHTML = '<div class="stitek"><p>Vraťte na poličku.</p></div>'; pages.push(e); }
    pages.forEach((p, i) => { if (!p.classList.contains('predsadka') && !p.classList.contains('titul')) p.insertAdjacentHTML('beforeend', `<span class="cislo">- ${i - (one ? 0 : 1)} -</span>`); if (i === (one ? 3 : 5)) p.classList.add('kava'); p.classList.add(i % 2 && !one ? 'pravy' : one ? 'pravy' : 'levy'); p.remove(); }); probe.remove();
    const nav = $('.usi'); nav.replaceChildren(...C.map((c, i) => { const b = elm('ucho', String(c.n || '§'), 'button'); b.title = c.name; b.setAttribute('aria-label', c.name); b.dataset.k = i; if (!i) { b.dataset.t = 1; b.title = 'Úvodní strana'; b.setAttribute('aria-label', 'Úvodní strana'); } b.style.setProperty('--i', i); return b; }));
  };
  const step = () => (one ? 1 : 2), last = () => pages.length - step(), base = (p) => (one ? p : p - p % 2);
  const show = (p) => { at = p; left.replaceChildren(...(one ? [] : [pages[p]])); right.replaceChildren(pages[one ? p : p + 1]); marks(p); };
  const marks = (p) => { const k = pages.length - 1, d = one ? 0 : 1; el.style.setProperty('--l', (p / k).toFixed(3)); el.style.setProperty('--r', (1 - p / k).toFixed(3)); let now = 0; starts.forEach((s, i) => { if (s <= p + d) now = i; }); for (const [i, b] of [...$('.usi').children].entries()) { b.classList.toggle('vlevo', !one && starts[i] < p); b.setAttribute('aria-current', i === now); } $('.zpatky').hidden = p <= 0; $('.dal').hidden = p >= last(); };
  // Otočení listu: list je rozříznutý na proužky, okraj předbíhá hřbet, takže se papír při otáčení prohne
  const flip = async (front, back, dir, ms, n = 7, riders = []) => {
    const s = elm('obrat' + (n === 1 ? ' tvrda' : '')), w = pw / n, parts = []; let host = s;
    for (let j = 0; j < n; j++) { const q = elm('dilek'); q.style.cssText = j ? `left:${w}px;width:${w}px` : `width:${w}px`; for (const [src, side] of [[front, 'lic'], [back, 'rub']]) { const f = elm(side), c = src.cloneNode(true), z = elm('stin'); c.style.left = (side === 'lic' ? -j * w : -(n - 1 - j) * w) + 'px'; f.append(c, z); q.append(f); } host.append(q); host = q; parts.push(q); }
    for (const b of riders) { const c = b.cloneNode(true); c.className = 'ucho jede'; c.style.setProperty('--i', b.dataset.k); c.style.left = w + 'px'; host.append(c); } // záložka sedí na listu, takže letí s ním
    el.append(s); const N = 16, ang = (j, u) => { const lag = n > 1 ? 0.3 * (1 - j / (n - 1)) : 0, v = Math.min(1, Math.max(0, (u - lag) / (1 - 0.3 * (n > 1)))); return -180 * (v < 0.5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v)); }, L = [];
    parts.forEach((q, j) => { const K = [], Z = []; for (let i = 0; i <= N; i++) { const u = dir > 0 ? i / N : 1 - i / N, a = ang(j, u), d = a - (j ? ang(j - 1, u) : 0); K.push({ transform: `rotateY(${d.toFixed(2)}deg)` }); Z.push({ opacity: (0.42 * Math.pow(Math.sin(-a * Math.PI / 180), 1.5)).toFixed(3) }); } L.push(q.animate(K, { duration: ms, fill: 'both' })); for (const z of q.querySelectorAll(':scope > .lic > .stin, :scope > .rub > .stin')) L.push(z.animate(Z, { duration: ms, fill: 'both' })); });
    await Promise.all(L.map((a) => a.finished.catch(() => {}))); return s;
  };
  const blank = () => leaf('rubovy');
  const turn = async (to) => {
    to = Math.max(0, Math.min(last(), base(to))); if (busy || !opened || to === at) return; const from = at, fwd = to > from; app.sound.play('list'); if (app.reduced) { show(to); return; } busy = true; let s; const ride = one ? [] : [...$('.usi').children].filter((b, i) => (starts[i] < from) !== (starts[i] < to)); for (const b of ride) b.style.visibility = 'hidden';
    if (one) { const f = fwd ? pages[from] : pages[to]; if (fwd) { const p = flip(f, blank(), 1, 620); right.replaceChildren(pages[to]); marks(to); s = await p; } else s = await flip(f, blank(), -1, 620); }
    else if (fwd) { const p = flip(pages[from + 1], pages[to], 1, 760, 7, ride); right.replaceChildren(pages[to + 1]); marks(to); s = await p; }
    else { const p = flip(pages[to + 1], pages[from], -1, 760, 7, ride); left.replaceChildren(pages[to]); marks(to); s = await p; }
    show(to); s.remove(); for (const b of ride) b.style.visibility = ''; busy = false;
  };
  const face = () => { const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = pw * d; c.height = ph * d; cover(c.getContext('2d'), c.width, c.height); const f = elm('list obalka'); f.append(c); return f; };
  const open = async () => { // tvrdé desky se otevřou jako jeden kus
    if (dead) return; show(0); el.classList.remove('zavreny'); app.sound.play('kniha'); if (app.reduced || one) { if (one && !app.reduced) { const f = face(), s = await openLeaf(f, blank()); s.remove(); } opened = true; el.classList.add('otevreny'); return; }
    const inner = pages[0]; left.replaceChildren(); const s = await openLeaf(face(), inner); show(0); s.remove(); opened = true; el.classList.add('otevreny');
  };
  let closing = null; const shut = () => closing ||= (async () => { // levá půlka se překlopí zpátky a kniha je zavřená
    if (!opened || busy) return; busy = true; const b = one ? blank() : pages[at]; app.sound.play('kniha'); el.classList.remove('otevreny'); left.replaceChildren(); el.style.transition = 'transform .62s cubic-bezier(.4, 0, .3, 1)'; if (!one) el.style.transform = 'translateX(calc(var(--pw) * -.5))'; await openLeaf(face(), b, -1, 620); })();
  const openLeaf = async (f, b, dir = 1, ms = 900) => { const cv = f.querySelector('canvas'), p = flip(f, b, dir, ms, 1), d = el.querySelector('.obrat .lic canvas'); d.width = cv.width; d.height = cv.height; d.getContext('2d').drawImage(cv, 0, 0); return p; };
  const load = chapters().then((c) => { C = c; if (dead) return false; size(); typeset(); return true; }).catch(() => { el.classList.add('chyba'); el.innerHTML = '<p>Předpisy se nepodařilo načíst. Zkuste stránku obnovit.</p>'; return false; });
  el.onclick = (e) => { const k = e.target.closest('[data-k]'); if (k) { turn(k.dataset.t ? 0 : starts[+k.dataset.k]); return; } if (swiped) { swiped = false; return; } if (e.target.closest('.dal') || e.target.closest('.misto-p')) turn(at + step()); else if (e.target.closest('.zpatky') || e.target.closest('.misto-l')) turn(at - step()); };
  let x0 = null, swiped = false; el.onpointerdown = (e) => { x0 = e.clientX; swiped = false; }; el.onpointerup = (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 44) { swiped = true; turn(at + (d < 0 ? step() : -step())); setTimeout(() => { swiped = false; }, 60); } };
  const keys = (e) => { const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d && el.isConnected) { e.preventDefault(); turn(at + d * step()); } }; addEventListener('keydown', keys);
  const cam = () => { const [x, y, k] = t.plan.book; return { eye: [x, y + 2.4 * k, t.plan.N ? -2 : -3.4], at: [x, y + 1.7 * k, -17], fov: 0.66 }; };
  const pose = () => { size(); return mul(t.hold(cam(), t.w / 2, t.h / 2, ph + 20, 3.1), trans(-0.02, -1.55, -0.24)); };
  return {
    els: [box], focus: el, cam, pins: () => [],
    async layout(ms, first) {
      if (!first) { if (!C) return; const k = starts.findLastIndex((s) => s <= at + (one ? 0 : 1)); size(); typeset(); show(base(starts[Math.max(0, k)] ?? 0)); return; }
      if (t.flat) { if (await load) open(); return; } const it = t.things.predpis; await Promise.all([t.carry('predpis', pose(), ms, 1), load]); if (dead) return; el.classList.add('je'); await wait(app.reduced ? 0 : 60); it.hide = true; t.need(); open();
    },
    shut, stop() { dead = true; removeEventListener('keydown', keys); },
    leave(ms) { const i = t.things.predpis; if (!i) return; i.hide = false; t.carry('predpis', null, ms, 0.8); },
  };
}
