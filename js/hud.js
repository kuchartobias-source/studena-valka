// Pult velitele: trezor se zásobami, zápisník rozvědky, dálnopis, hodiny a světelná tabule. Jen kreslí to, co mu partie řekne.
import { svgIcon, JOBS } from './icons.js?v=6';
import { Blok } from './blok.js?v=6';
import { name } from './pos.js?v=6';
import { zone } from './game.js?v=6';

export const SIDE = ['Západ', 'Východ'], SIDE2 = ['Západu', 'Východu'], OBJ = ['důl', 'rafinerie', 'středisko'], OBJ4 = ['důl', 'rafinerii', 'výzkumné středisko'], SIGN = ['Těžba', 'Obohacení', 'Výzkum'];
export const WORDS = [[0.01, 'vyloučeno'], [0.35, 'spíš maketa'], [0.65, 'nejisté'], [0.985, 'spíš ostré'], [2, 'jistě ostré']];
export const word = (p) => WORDS.find((w) => p < w[0])[1];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const gauge = (p) => { const a = (-78 + 156 * p) * Math.PI / 180, x = 50 + 36 * Math.sin(a), y = 50 - 36 * Math.cos(a); return `<svg class="rucka" viewBox="0 0 100 58" aria-hidden="true"><path d="M8 50A42 42 0 0 1 36.6 10.2" stroke="#2f5d50"/><path d="M39.6 9.3A42 42 0 0 1 60.4 9.3" stroke="#a89a6c"/><path d="M63.4 10.2A42 42 0 0 1 92 50" stroke="#c8321f"/><line x1="50" y1="50" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><circle cx="50" cy="50" r="5"/></svg>`; };
const LUMP = '<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M5 25L11 9L22 4L34 11L37 24L28 31L12 31Z" fill="#b9a536"/><path d="M11 9L22 4L25 15L15 19Z" fill="#e2d264"/><path d="M25 15L34 11L37 24L28 31Z" fill="#8d7a22"/><path d="M15 19L25 15L28 31L12 31Z" fill="#a5922c"/></svg>';
const CAN = '<svg viewBox="0 0 34 46" aria-hidden="true"><rect x="4" y="7" width="26" height="36" rx="4" fill="#d8dcd2"/><rect x="4" y="7" width="8" height="36" rx="4" fill="#f3f4ec"/><rect x="7" y="2" width="20" height="7" rx="2" fill="#59645e"/><rect x="4" y="16" width="26" height="17" fill="#e9b62b"/><g transform="translate(9.6 17.2) scale(.148)" fill="#1c2421">' + svgIcon('obohaceni').replace(/<\/?svg[^>]*>/g, '') + '</g></svg>';

export class Hud {
  constructor(root, m) { // m = Match: poskytuje stav a přijímá povely
    this.root = root; this.m = m; this.lines = []; root.classList.remove('s-blokem', 'odtajneno');
    root.innerHTML = `
      <div id="tabule"><i></i><p id="hlas" role="status"></p></div>
      <div id="hodiny" class="prist"></div>
      <aside id="trezor" aria-label="Můj trezor"><div class="dvere"><h2>Trezor</h2><div class="police" id="zasoby"></div><p id="chybi"></p></div></aside>
      <aside id="rozvedka" aria-label="Průzkum"><h2></h2><div id="mrizka"></div><div id="odhad"></div></aside>
      <aside id="dalnopis" aria-label="Zápis partie"><ol id="zapis"></ol></aside>
      <button class="zpet" data-a="odejit" aria-label="Zpět"><svg viewBox="0 0 44 26" aria-hidden="true"><path d="M40 13.500C29 11.500 17 14.500 5 13M15.500 3.500C12 7.500 8.500 10.500 4.500 13C8.500 15.500 12 18.500 15 23"/></svg></button><button class="zvuk" data-a="zvuk" aria-label="Zvuk"><svg viewBox="0 0 44 34" aria-hidden="true"><path d="M5 12.500C8 12 11 12.500 13.500 12L22 5C22.500 13 22 21 22.500 29L13.500 22C11 22 8 22.500 5.500 22C5 19 5.500 15.500 5 12.500Z"/><path class="vlny" d="M28 11.500C30.500 15 30.500 19 28 22.500M33.500 7C38.500 13 38.500 21 33.500 27.500"/><path class="skrt" d="M29 11L40 23M40 11L29 23"/></svg></button>
      <div id="cudliky"><button data-a="remiza">Remíza</button><button data-a="vzdat">Vzdát</button></div>
      <div id="stitky"></div><div id="napovedy" aria-hidden="true"></div><div id="ukol" hidden></div><div id="volba" hidden></div>
      <div id="zalozky" role="tablist"><button data-t="trezor" aria-selected="true">Trezor</button><button data-t="rozvedka">Průzkum</button><button data-t="dalnopis">Zápis</button></div>`;
    this.$ = (s) => root.querySelector(s);
    for (const x of root.querySelectorAll('#cudliky, .zpet, .zvuk')) x.onclick = (e) => { const a = e.target.closest('button')?.dataset.a; if (a) m.command(a); };
    root.querySelector('#zalozky').onclick = (e) => { const t = e.target.closest('button')?.dataset.t; if (t) this.tab(t); };
    root.querySelector('#mrizka').onclick = (e) => { const c = e.target.closest('[data-sq]'); if (c) m.pencil(+c.dataset.sq); };
    root.querySelector('#mrizka').onpointerover = (e) => { const c = e.target.closest('[data-sq]'); m.point(c ? +c.dataset.sq : -1); }; root.querySelector('#mrizka').onpointerleave = () => m.point(-1);
    this.tab('trezor');
  }
  tab(t) { this.root.dataset.tab = t; for (const b of this.root.querySelectorAll('#zalozky button')) b.setAttribute('aria-selected', b.dataset.t === t); }
  say(text, tone = '') { const p = this.$('#hlas'); if (p.textContent === text && this.tone === tone) return; this.tone = tone; p.textContent = text; const t = this.$('#tabule'); t.dataset.ton = tone; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }

  clock(g) {
    const f = g.fuse, n = g.midnight ? 0 : g.minutes(), a = -n * 6, R = 84, arc = (from, to) => { const p = (d, r) => { const t = (d - 90) * Math.PI / 180; return `${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`; }; return `M${p(from, R)}A${R} ${R} 0 0 1 ${p(to, R)}L${p(to, 66)}A66 66 0 0 0 ${p(from, 66)}Z`; };
    if (!this.dial) {
      let ticks = ''; for (let i = 0; i < 60; i++) ticks += `<rect x="${i % 5 ? 99.2 : 98}" y="${i % 5 ? 18 : 17}" width="${i % 5 ? 1.6 : 4}" height="${i % 5 ? 6 : 11}" transform="rotate(${i * 6} 100 100)"/>`;
      this.$('#hodiny').innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#20302a"/><circle cx="100" cy="100" r="91" fill="#f1ead5"/><path d="${arc(-42, 0)}" fill="#c8321f"/><g fill="#1c2421">${ticks}</g><g font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="25" text-anchor="middle" fill="#1c2421"><text x="100" y="54">12</text><text x="152" y="109">3</text><text x="100" y="163">6</text><text x="48" y="109">9</text></g><g id="hod"><rect x="96" y="56" width="8" height="54" rx="3" fill="#1c2421"/></g><g id="min"><path d="M97.4 112L102.6 112L101.6 24L98.4 24Z" fill="#c8321f"/></g><circle cx="100" cy="100" r="8" fill="#1c2421"/></svg><p><b></b><small></small><span></span></p>`; this.dial = true;
    }
    const H = this.$('#hodiny'); H.querySelector('#min').style.transform = `rotate(${a}deg)`; H.querySelector('#hod').style.transform = `rotate(${a / 12}deg)`; H.dataset.beh = f ? (n <= 1 ? 'konec' : 'ano') : 'ne';
    H.querySelector('b').textContent = f ? (n === 1 ? '1 tah' : n ? n + ' tahy' : 'půlnoc') : 'klid'; const v = this.m.mode === 'hot' ? 0 : this.m.side ?? 0, w = g.face || [0, 0]; H.querySelector('small').textContent = w[0] + w[1] ? `krize ${w[v]} : ${w[v ^ 1]}` : '';
    H.querySelector('span').textContent = f ? (n ? 'do půlnoci' : '') : 'žádné silo není nabité';
  }
  mode(m) { const s = this.root.querySelector('[data-a="zvuk"]'); s.setAttribute('aria-pressed', this.m.app.sound.on); this.root.dataset.rezim = m; for (const a of ['remiza', 'vzdat']) this.root.querySelector(`[data-a="${a}"]`).hidden = m === 'replay' || m === 'lekce'; if (m === 'lekce') this.root.querySelector('#zalozky [data-t="rozvedka"]').textContent = 'Lekce'; }
  job(list) { const b = this.$('#ukol'); b.hidden = !list; b.replaceChildren(); if (!list) return; for (const o of list) { if (!o) continue; const e = document.createElement('button'); e.className = 'tlac ' + (o.cls || 'cervene'); e.innerHTML = o.html || esc(o.t); e.disabled = !!o.off; if (o.label) e.setAttribute('aria-label', o.label); e.onclick = () => o.go(); b.append(e); } }
  tips(list) { this.$('#napovedy').innerHTML = list.map((t) => `<span class="${t.on ? 'ano' : ''}" style="transform:translate(${Math.round(t.x)}px,${Math.round(t.y)}px) translate(-50%,-100%)">${t.text}</span>`).join(''); }
  // Okno s rozhodnutím; vrátí data-v tlačítka, na které se klepne
  shut() { this.close_?.(''); } // zavře otevřené okno, když partie mezitím skončila
  window(html) { const o = document.getElementById('okno'); o.innerHTML = html; o.hidden = false; const b = o.querySelector('button:not(:disabled)'); b?.focus({ preventScroll: true }); return new Promise((ok) => { this.close_ = (v) => { this.close_ = null; o.hidden = true; o.replaceChildren(); ok(v); }; o.onclick = (e) => { const t = e.target.closest('[data-v]'); if (!t || t.disabled) return; this.m.app.sound.play('klik'); this.close_(t.dataset.v); }; }); }
  // Rada při rozmisťování objektů
  note(v, site, n) {
    const box = this.$('#rozvedka'); box.classList.remove('zavreny'); box.classList.add('rada-list'); this.$('#rozvedka h2').textContent = 'Kam s nimi'; this.$('#mrizka').innerHTML = '';
    this.$('#odhad').innerHTML = `<p>Objekty patří na označená pole. Kostka v nich pracuje, jen když přijde správným znakem nahoru:</p><ul><li>${svgIcon(JOBS[2])}<span><b>krok</b> z výchozí řady ukáže Výzkum</span></li><li>${svgIcon(JOBS[0])}<span><b>skok o dvě</b> ukáže Těžbu</span></li><li>${svgIcon(JOBS[1])}<span><b>úkrok</b> ukáže Obohacení</span></li></ul><p class="zaver">${n ? `K hlavici odsud vede asi <b>${Math.round(n)} tahů</b>. Čím kratší cesta, tím snáz ji soupeř odhadne.` : 'Soupeř se polohu nedozví, dokud ji sám nezjistí.'}</p>`;
  }
  // Bloček výcviku nahradí list rozvědky
  notepad(app, name, no) { this.tab('rozvedka'); const box = this.$('#rozvedka'); this.root.classList.add('s-blokem'); return new Blok(box, name, no, app); }
  both(g, v) { // po odtajnění: vlevo můj trezor, vpravo soupeřův
    this.root.classList.add('odtajneno'); this.safe(g, v); const box = this.$('#rozvedka'), S = g.sec[v ^ 1]; box.classList.remove('zavreny', 'rada-list'); this.$('#trezor h2').textContent = `Trezor ${SIDE2[v]}`; this.$('#rozvedka h2').textContent = `Trezor ${SIDE2[v ^ 1]}`; this.$('#mrizka').innerHTML = ''; this.$('#odhad').innerHTML = S ? `<div class="police">${this.shelves(S)}</div>` : '<p>Tajný list se nepodařilo otevřít.</p>';
  }
  shelves(S) { const many = (n, s) => (n ? s.repeat(Math.min(n, 5)) + (n > 5 ? `<b>×${n}</b>` : '') : '<em>nic</em>'), at = (i) => (S.site[i] >= 0 ? name(S.site[i]) : '?'); return [['Uran', `důl ${at(0)}`, many(S.raw, LUMP), 0], ['Obohacený uran', `rafinerie ${at(1)}`, many(S.enr, CAN), 1], ['Výzkum', `středisko ${at(2)}`, S.res ? `<strong>hotovo</strong>${S.res > 1 ? '<em>dosah sil 4</em>' : ''}` : '<em>chybí</em>', 2]].map(([a, b, c, i]) => `<div class="polozka">${svgIcon(JOBS[i])}<h3>${a}</h3><small>${b}</small><div>${c}</div></div>`).join(''); }
  safe(g, v) {
    const box = this.$('#trezor'); box.classList.toggle('zavreny', v === null); if (v === null) { this.$('#zasoby').innerHTML = ''; this.$('#chybi').textContent = 'Zavřeno, dokud se u stolu střídáte.'; return; }
    const S = g.sec[v]; if (!S) return; this.$('#zasoby').innerHTML = this.shelves(S);
    const need = []; if (!S.res) need.push('výzkum'); if (!S.enr) need.push(S.raw ? 'uran jen obohatit' : 'obohacený uran'); const live = g.live(v);
    this.$('#chybi').innerHTML = g.ready(v) ? `<b>Hlavice je připravená.</b> Silo potřebuje krále na dosah.` : live ? '<b>Ostrá hlavice je v silu.</b>' : `K hlavici chybí ${need.join(' a ')}.`;
  }
  intel(g, v, know) { // know = { bel, notes, visits, known }
    const box = this.$('#rozvedka'); if (v === null || !know) { box.classList.add('zavreny'); return; } box.classList.remove('zavreny', 'rada-list'); const foe = v ^ 1, staff = this.m.staff ?? true, Z = zone(foe, g.R), rows = foe ? [5, 4] : [2, 3], cols = v ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    this.$('#rozvedka h2').textContent = `Pásmo ${SIDE2[foe]}`; const P = know.bel.sites();
    let h = '<span></span>' + cols.map((c) => `<span class="osa">${'abcdefgh'[c]}</span>`).join('');
    for (const r of rows) { h += `<span class="osa">${r + 1}</span>`; for (const c of cols) { const s = r * 8 + c, p = P.get(s), any = p[0] + p[1] + p[2], sure = staff ? p.findIndex((x) => x > 0.999) : -1, n = know.notes[s], vis = know.visits[s] || []; h += `<button data-sq="${s}" class="${any < 0.0005 ? 'nic' : sure >= 0 ? 'jiste' : any > 0.999 ? 'neco' : ''}" aria-label="${name(s)}${any < 0.0005 ? ', prázdné' : sure >= 0 ? ', ' + OBJ[sure] : any > 0.999 ? ', nějaký objekt' : ''}">${sure >= 0 ? svgIcon(JOBS[sure]) : ''}<i>${[...new Set(vis)].slice(-2).map((j) => svgIcon(JOBS[j])).join('')}</i>${n ? `<u>${n <= 3 ? svgIcon(JOBS[n - 1]) : n === 4 ? '?' : '×'}</u>` : ''}</button>`; } }
    this.$('#mrizka').innerHTML = h;
    const L = g.loaded(foe), hot = know.bel.pHot(); if (!staff) { this.$('#odhad').innerHTML = `<p class="zaver">${L.length ? `${L.length > 1 ? 'Sila' : 'Silo'} ${L.map(name).join(' a ')} ${L.length > 1 ? 'jsou nabitá' : 'je nabité'}. ` : ''}Klepnutím do mřížky si píšete tužkou.</p>`; return; }
    this.$('#odhad').innerHTML = L.length ? L.map((s) => { const p = know.bel.pLive(); return `<div>${gauge(p)}<p>Silo ${name(s)}<b>${word(p)}</b></p></div>`; }).join('') : `<div>${gauge(hot)}<p>Hlavice ve skladu<b>${hot < 0.01 ? 'vyloučeno' : hot < 0.35 ? 'málo pravděpodobné' : hot < 0.65 ? 'možné' : hot < 0.985 ? 'pravděpodobné' : 'jisté'}</b></p></div>`;
  }
  // Dálnopis: řádek = tah a hlášení k němu
  line({ n, side, html, tone = '' }) { const o = this.$('#zapis'), li = document.createElement('li'); li.className = `${side === null ? 'zprava' : side ? 'v' : 'z'} ${tone}`; li.innerHTML = side === null ? html : `<b>${n}${side ? '…' : '.'}</b> ${html}`; o.append(li); o.scrollTop = o.scrollHeight; }
  wipe() { this.$('#zapis').replaceChildren(); }

  // Štítky u sil: nabitá obou stran a moje, která právě mají krále na dosah
  tags(g, v, pos, canLoad, open = false) {
    const box = this.$('#stitky'); let h = '';
    for (const i of [0, 1]) for (const s of g.silos(i)) {
      const on = g.pos.o[s], S = g.sec[i], mine = i === v, can = mine && canLoad.includes(s); if (!on && !can) continue; const p = pos(s), what = on && (mine || open) && S ? (S.silo[s] ? 'ostrá' : 'maketa') : '';
      h += `<div class="silo ${on ? 'nabito' : ''} ${mine ? 'moje' : ''}" data-sq="${s}" style="transform:translate(${p.x}px,${p.y}px) translate(-50%,-50%)">${on ? `<b>nabito</b>${what ? `<em>${what}</em>` : ''}` : '<span>král na dosah</span>'}</div>`;
    }
    box.innerHTML = h;
  }
  // Kostka v ruce: jde s ní otáčet tažením. turns = na co ji lze přetočit na stole místo tahu
  die({ faces, text, turns }, at, up) {
    const b = this.$('#volba'); b.replaceChildren(); b.hidden = false; b.className = 'prohlidka'; b.innerHTML = `<div class="kostka3" role="img" aria-label="${text.replace(/<[^>]+>/g, '')}"><div>${faces.map((n, i) => `<i class="s${i}">${svgIcon(n)}</i>`).join('')}</div></div><div class="k-popis"><p>${text}</p>${turns.length ? '<p class="k-misto">Místo tahu otočit nahoru:</p><div class="k-volby"></div>' : ''}</div>`;
    for (const t of turns) { const e = document.createElement('button'); e.innerHTML = `${svgIcon(t.icon)}<b>${t.t}</b>${t.s ? `<span>${t.s}</span>` : ''}`; e.onclick = () => t.go(); b.querySelector('.k-volby').append(e); }
    // Kostka jde za prstem, jako by byla ve skleněné kouli: uprostřed se kutálí, u kraje se stáčí dokola a po puštění doběhne
    const box = b.querySelector('.kostka3'), body = box.firstChild, X = (a, x, y, z = 0) => new DOMMatrix().rotateAxisAngle(x, y, z, a); let M = X(-28, 1, 0).multiply(X(-32, 0, 1)), g = null, spin = null, last = 0; const put = () => { body.style.transform = M.toString(); }; put();
    const ball = (e) => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width / 0.6, y = (e.clientY - r.top - r.height / 2) / r.width / 0.6, d = x * x + y * y, z = d < 0.5 ? Math.sqrt(1 - d) : 0.5 / Math.sqrt(d), l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
    const run = (t) => { if (!spin || g || !box.isConnected) return; const ms = Math.min(40, t - last || 16); last = t; M = X(spin.v * ms, ...spin.a).multiply(M); put(); spin.v *= Math.exp(-ms / 260); if (spin.v > 0.004) requestAnimationFrame(run); else spin = null; };
    box.onpointerdown = (e) => { e.preventDefault(); g = { p: ball(e), t: e.timeStamp }; spin = null; box.setPointerCapture(e.pointerId); };
    box.onpointermove = (e) => { if (!g) return; const p = ball(e), q = g.p, a = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]], w = Math.asin(Math.min(1, Math.hypot(...a))) * 57.3; if (w < 0.05) return; M = X(w * 1.35, ...a).multiply(M); spin = { a, v: Math.min(0.7, w * 1.35 / Math.max(4, e.timeStamp - g.t)) }; g = { p, t: e.timeStamp }; put(); };
    box.onpointerup = box.onpointercancel = (e) => { if (!g) return; const idle = e.timeStamp - g.t > 80; g = null; if (idle || this.m.app.reduced) spin = null; else { last = performance.now(); requestAnimationFrame(run); } };
    this.spot(at, up);
  }
  spot(at, up) { const b = this.$('#volba'), w = b.offsetWidth, h = b.offsetHeight, x = Math.min(innerWidth - w - 10, Math.max(10, at.x - w / 2)), hi = at.y - h - (up ? 10 : 18), y = hi > 60 ? hi : up ? Math.max(6, hi) : (at.low?.y ?? at.y) + (at.low ? 8 : 34); b.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.min(y, innerHeight - h - 6))}px)`; }
  choice(list, at) { // malá nabídka u figury: [{ t: nápis, s: podtitul, cls, go }]
    const b = this.$('#volba'); b.className = ''; if (!list) { b.hidden = true; b.replaceChildren(); return; } b.replaceChildren(); b.hidden = false;
    for (const o of list) { const e = document.createElement('button'); e.className = o.cls || ''; e.disabled = !!o.off; e.innerHTML = `<b>${esc(o.t)}</b>${o.s ? `<span>${esc(o.s)}</span>` : ''}`; if (o.on !== undefined) e.setAttribute('aria-pressed', o.on); e.onclick = () => o.go(); b.append(e); }
    this.spot(at);
  }
}
