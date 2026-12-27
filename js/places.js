// Místa v krytu: každé vrací papír, který se objeví před kamerou, když doletí k věci.
import { PEOPLE } from './people.js?v=1';
import { ICONS, svgIcon } from './icons.js?v=1';
import { TITLE, plain, rounds } from './play.js?v=1';
import { LESSONS } from './lessons.js?v=1';
import { phone } from './online.js?v=1';
import { SIDE } from './hud.js?v=1';
import * as store from './store.js?v=1';

const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
export const LEVELS = ['Lehká', 'Střední', 'Těžká', 'Nejtěžší'];
const group = (name, list, now, set) => { const g = el('div', 'volba', list.map(([v, t]) => `<button type="button" aria-pressed="${v === now}" data-v="${v}">${t}</button>`).join('')); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); g.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; for (const x of g.children) x.setAttribute('aria-pressed', x === b); const v = list.find(([k]) => String(k) === b.dataset.v)[0]; set(v); }; return g; };

// ---------- obrázky do předpisů ----------
const paths = (n) => ICONS[n].map((d) => `<path d="${d}"/>`).join('');
const face = (n, o, x, y, r, fill) => { const m = [x[0] * r / 100, x[1] * r / 100, y[0] * r / 100, y[1] * r / 100, o[0], o[1]].map((v) => v.toFixed(3)).join(' '); return `<g transform="matrix(${m})"><rect width="100" height="100" rx="13" fill="${fill}"/><g transform="translate(17 17) scale(.66)" fill="#1c2421" fill-rule="evenodd">${paths(n)}</g></g>`; };
export const cube = (cx, cy, r, [top, front, side]) => { const c = 0.866, L = [cx - c * r, cy - r / 2]; return face(top, L, [c, -0.5], [c, 0.5], r, '#fffaea') + face(front, L, [c, 0.5], [0, 1], r, '#e6dcc0') + face(side, [cx, cy], [c, -0.5], [0, 1], r, '#cdbf98'); };
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = (d) => `${(x2 - 11 * Math.cos(a + d)).toFixed(1)} ${(y2 - 11 * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${h(0.5)}L${x2} ${y2}L${h(-0.5)}" fill="none" stroke="#c8321f" stroke-width="3.5"/>`; };
const T = (x, y, t, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${more}>${t}</text>`;
const mini = (fn, k = 26) => { let h = ''; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = r * 8 + f, z = r === 2 || r === 3 ? 'w' : r === 4 || r === 5 ? 'b' : ''; h += `<rect x="${f * k}" y="${(7 - r) * k}" width="${k}" height="${k}" fill="${z === 'w' ? ((r + f) & 1 ? '#a9c4d6' : '#86a9c0') : z === 'b' ? ((r + f) & 1 ? '#e7b3a4' : '#d68f7d') : (r + f) & 1 ? '#f1e8cf' : '#cbbf9c'}"/>${fn(s, f * k, (7 - r) * k, k) || ''}`; } return h + `<rect x="-3" y="${4 * k - 2.5}" width="${8 * k + 6}" height="5" fill="#1c2421"/>`; };
const ic = (n, x, y, s, c = '#1c2421') => `<g transform="translate(${x} ${y}) scale(${s / 100})" fill="${c}" fill-rule="evenodd">${paths(n)}</g>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" class="obr" font-family="Barlow Condensed,sans-serif" font-weight="600" font-size="17" fill="#1c2421" aria-hidden="true">${body}</svg>`;
const FIG = {
  1: () => svg(320, 236, `<g transform="translate(56 4)">${mini((s, x, y, k) => (s === 24 ? ic('tezba', x + 3, y + 3, k - 6) : s === 19 ? ic('obohaceni', x + 3, y + 3, k - 6) : s === 29 ? ic('vyzkum', x + 3, y + 3, k - 6) : ''))}</g>${T(28, 64, 'Východ')}${T(28, 158, 'Západ')}${T(292, 110, 'opona')}<text x="160" y="231" text-anchor="middle">Příklad: důl a4, rafinerie d3, středisko f4</text>`),
  2: () => svg(320, 118, `${cube(56, 44, 30, ['tezba', 'vyzkum', 'obohaceni'])}${arrow(20, 88, 92, 88)}${T(56, 112, 'táhnout')}<circle cx="160" cy="42" r="26" fill="none" stroke="#c8321f" stroke-width="4"/><path d="M160 6V24M160 60V78M124 42H142M178 42H196" stroke="#c8321f" stroke-width="4"/>${T(160, 112, 'vypálit')}<path d="M240 82V52C240 30 288 30 288 52V82Z" fill="#6d7872"/><path d="M252 82V50C254 22 274 22 276 50V82Z" fill="#c8321f"/>${T(264, 112, 'nabít')}`),
  3: () => svg(330, 250, `${cube(165, 40, 36, ['tezba', 'vyzkum', 'obohaceni'])}${T(165, 98, 'výchozí poloha')}${arrow(130, 108, 72, 140)}${arrow(165, 108, 165, 140)}${arrow(200, 108, 258, 140)}${cube(54, 184, 32, ['vyzkum', 'tezba', 'obohaceni'])}${cube(165, 184, 32, ['tezba', 'vyzkum', 'obohaceni'])}${cube(276, 184, 32, ['obohaceni', 'vyzkum', 'tezba'])}${T(54, 236, 'krok: Výzkum')}${T(165, 236, 'skok o dvě: Těžba')}${T(276, 236, 'úkrok: Obohacení')}`),
  4: () => svg(330, 190, `${ic('tezba', 10, 14, 58)}${ic('obohaceni', 118, 14, 58)}${ic('vyzkum', 118, 112, 58)}${T(39, 92, 'důl')}${T(147, 92, 'rafinerie')}${T(147, 186, 'středisko')}${arrow(74, 43, 112, 43)}${arrow(182, 50, 232, 82)}${arrow(182, 134, 232, 108)}<path d="M252 130V84C254 46 288 46 290 84V130Z" fill="#c8321f"/><path d="M246 130H296V140H246Z" fill="#6d7872"/>${T(271, 162, 'hlavice')}`),
  5: () => svg(320, 236, `<g transform="translate(56 4)">${mini((s, x, y, k) => { const f = s & 7, r = s >> 3, q = Math.abs(f - 2) <= 1 && Math.abs(r - 4) <= 1, b = r > 3 && r < 6 && (f - 7 === -(r - 1) || f - 7 === r - 1); return (q ? `<rect x="${x}" y="${y}" width="${k}" height="${k}" fill="#e9b62b" opacity=".6"/>` : '') + (b ? `<circle cx="${x + k / 2}" cy="${y + k / 2}" r="8" fill="none" stroke="#a82a19" stroke-width="3"/>` : '') + (s === 34 ? T(x + k / 2, y + 20, 'D', 'font-size="21" font-weight="700"') : s === 15 ? T(x + k / 2, y + 20, 'S', 'font-size="21" font-weight="700"') : ''); })}</g><text x="160" y="231" text-anchor="middle">Dáma slyší své okolí, střelec vidí po úhlopříčkách</text>`),
  6: () => svg(320, 176, `<circle cx="160" cy="82" r="76" fill="#20302a"/><circle cx="160" cy="82" r="69" fill="#fffaea"/><path d="M160 82L160 18A64 64 0 0 0 117.200 34.400Z" fill="#c8321f"/>${Array.from({ length: 12 }, (_, i) => `<rect x="158" y="17" width="4" height="11" transform="rotate(${i * 30} 160 82)"/>`).join('')}<path d="M160 82L117.200 34.400" stroke="#1c2421" stroke-width="5"/><circle cx="160" cy="82" r="7"/>${T(160, 172, 'sedm minut do půlnoci')}`),
  7: () => svg(330, 190, `<g font-size="16">${T(196, 16, 'soupeř klíč nechal')}${T(288, 16, 'otočil')}<rect x="140" y="26" width="104" height="70" fill="#2f5d50"/><rect x="248" y="26" width="78" height="70" fill="#8f2013"/><rect x="140" y="100" width="104" height="70" fill="#8f2013"/><rect x="248" y="100" width="78" height="70" fill="#8f2013"/><g fill="#fff">${T(192, 58, 'společné', 'fill="#fff"')}${T(192, 77, 'vítězství', 'fill="#fff"')}${T(287, 67, 'zánik', 'fill="#fff"')}${T(192, 141, 'zánik', 'fill="#fff"')}${T(287, 141, 'zánik', 'fill="#fff"')}</g><text x="4" y="64">nechám klíč být</text><text x="4" y="140">otočím klíčem</text></g>${T(165, 188, 'Oba mají ostrou hlavici, která umí odpovědět')}`),
  8: () => svg(320, 120, `<g font-size="54" font-weight="700">${T(64, 60, '3 : 0', 'fill="#1f4138"')}${T(160, 60, '2 : 2', 'fill="#2b5f8f"')}${T(256, 60, '0 : 0', 'fill="#8f2013"')}</g>${T(64, 90, 'úder nebo mat')}${T(160, 90, 'společné vítězství')}${T(256, 90, 'zánik')}`),
  9: () => svg(320, 150, `<g transform="rotate(-4 160 75)"><rect x="70" y="8" width="180" height="134" fill="#fffaea" stroke="#1c2421" stroke-width="2"/><g font-family="Courier Prime,monospace" font-size="14" font-weight="400"><text x="84" y="36">4. +1 uran</text><text x="84" y="60">7. obohaceno</text><text x="84" y="84">9. výzkum hotov</text><text x="84" y="108">11. a1: OSTRÁ</text></g></g>`),
};
// Malý překladač PRAVIDLA.md: jediný zdroj pravidel pro web i pro čtení
const inline = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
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
const chapters = async () => { if (book) return book; const t = await (await fetch('PRAVIDLA.md?v=1')).text(), [intro, ...rest] = t.replace(/\r/g, '').split('\n## '); return (book = [{ n: 0, name: 'O co jde', html: md(intro.split('\n').slice(1).join('\n')) }, ...rest.map((c) => { const [h, ...b] = c.split('\n'), m = h.match(/^(\d+)\. (.*)/); return { n: +m[1], name: m[2], html: md(b.join('\n')) }; })]); };

// ---------- jednotlivá místa ----------
export const places = {
  hrat(app) {
    const s = store.get('hra', { style: 'vyvazeny', level: 1, side: 0 }), a = el('div', 'arch siroky hrac'); const keep = () => store.set('hra', s);
    a.innerHTML = '<h2>Proti komu</h2><p class="uvod">Na druhém konci linky sedí šest velitelů.</p><div class="spisy" role="group" aria-label="Soupeř"></div><p class="popis">' + PEOPLE[s.style].text + '</p><h3>Obtížnost</h3>';
    const list = a.querySelector('.spisy'); for (const [k, p] of Object.entries(PEOPLE)) { const b = el('button', 'spis', `<span class="tvar">${p.art}</span><span><b>${p.name}</b><span>${p.text}</span></span>`); b.type = 'button'; b.setAttribute('aria-pressed', s.style === k); b.onclick = () => { s.style = k; keep(); app.sound.play('vyber'); for (const x of list.children) x.setAttribute('aria-pressed', x === b); a.querySelector('.popis').textContent = p.text; }; list.append(b); }
    a.append(group('Obtížnost', LEVELS.map((t, i) => [i, t]), s.level, (v) => { s.level = v; keep(); }), el('h3', '', 'Vaše strana'), group('Strana', [[0, 'Západ, začíná'], [1, 'Východ'], ['los', 'Losem']], s.side, (v) => { s.side = v; keep(); }));
    const r = el('div', 'rada'), go = el('button', 'tlac cervene', 'Začít partii'), hot = el('button', 'tlac svetle', 'Hrát ve dvou u stolu'); go.onclick = () => app.play({ mode: 'ai', ...s }); hot.onclick = () => app.play({ mode: 'hot', side: 0 }); r.append(go, hot); a.append(r); return a;
  },
  spojeni: (app) => phone(app),
  vycvik(app) {
    const done = store.get('vycvik', []), a = el('div', 'nastenka'); a.innerHTML = '<h2>Výcvik</h2><p>Šest krátkých lekcí. Každá učí jednu věc rovnou na stole.</p>'; const g = el('div', 'listky');
    LESSONS.forEach((l, i) => { const b = el('button', 'listek' + (done.includes(i) ? ' splneno' : ''), `<i>${i + 1}</i><b>${l.name}</b><span>${l.text}</span>${done.includes(i) ? '<u>splněno</u>' : ''}`); b.onclick = () => app.lesson(i); g.append(b); }); a.append(g); return a;
  },
  predpisy() {
    const b = el('div', 'kniha', '<div class="strana leva"><h2>Předpisy</h2><nav aria-label="Kapitoly"></nav><div class="obrazek"></div></div><div class="strana prava" tabindex="0"><p>Listuji…</p></div>'), nav = b.querySelector('nav'), right = b.querySelector('.prava'), fig = b.querySelector('.obrazek');
    chapters().then((C) => { let at = 0; const show = (i) => { at = i; const c = C[i]; right.innerHTML = `<h3>${c.name}</h3>${c.html}<div class="listovat">${i ? '<button class="tlac svetle" data-d="-1">Předchozí</button>' : '<span></span>'}${i < C.length - 1 ? `<button class="tlac" data-d="1">${C[i + 1].name}</button>` : ''}</div>`; right.scrollTop = 0; fig.innerHTML = FIG[c.n] ? FIG[c.n]() : FIG[1](); [...nav.children].forEach((x, k) => x.setAttribute('aria-current', k === i)); };
      C.forEach((c, i) => { const x = el('button', '', c.name); x.onclick = () => show(i); nav.append(x); }); right.onclick = (e) => { const d = e.target.closest('[data-d]'); if (d) show(at + +d.dataset.d); }; b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && C[at + d]) show(at + d); }; show(0); }).catch(() => { right.innerHTML = '<p>Předpisy se nepodařilo načíst. Zkuste stránku obnovit.</p>'; });
    return b;
  },
  archiv(app) {
    const a = el('div', 'arch siroky'), draw = () => {
      const L = store.archive.list(); a.innerHTML = `<h2>Archiv</h2><p class="uvod">${L.length ? 'Dohrané partie se odtajňují hned. Při přehrávání vidíte oba trezory.' : 'Zatím tu nic neleží. První spis přibude, až dohrajete partii.'}</p>`; const t = el('div', 'slozky');
      for (const g of L) { const s = g.over.score, w = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1, b = el('div', 'slozka', `<button class="otevrit"><b>${g.title}</b><span>${new Date(g.date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long' })}, ${rounds(g.ply)}</span><em>${TITLE[g.over.kind] || `${SIDE[w]} vyhrál`}</em></button><button class="smazat" aria-label="Smazat partii">Smazat</button>`); b.children[0].title = plain[g.over.kind]?.[0] || ''; b.children[0].onclick = () => app.replay(g); b.children[1].onclick = () => { store.archive.remove(g.id); draw(); }; t.append(b); } a.append(t);
    }; draw(); return a;
  },
  vzduch(app) {
    const a = el('div', 'arch vlevo'), row = (t, d, on, set) => { const b = el('button', 'packa', `<span><b>${t}</b><small>${d}</small></span><i></i>`); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.onclick = () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); set(v); }; return b; };
    a.innerHTML = '<h2>Větrání</h2><p class="uvod">Co je v krytu slyšet a s čím vám pomáhá štáb.</p>';
    a.append(row('Zvuky', 'kostky, sila, hlášení a siréna', app.sound.on, (v) => app.sound.set(v)), row('Hukot větrání', 'tichý šum v pozadí', app.sound.air, (v) => app.sound.setAir(v)), row('Odhady štábu', 'počítá, co může být v silech a kde soupeř nic nemá', store.get('stab', true), (v) => { store.set('stab', v); app.sound.play('klik'); }), row('Pohled shora', 'deska jako na mapě', store.get('shora', false), (v) => { store.set('shora', v); app.sound.play('klik'); })); return a;
  },
};
