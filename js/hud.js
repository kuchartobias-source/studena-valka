// Pult velitele: všechno kolem desky je nějaká věc. Trezor se zásobami, notýsek rozvědky, fax, budík, monitor, horká linka, bílá vlajka. Kreslí jen to, co mu partie řekne.
import { svgIcon, JOBS } from './icons.js?v=16';
import { Blok } from './blok.js?v=16';
import { name } from './pos.js?v=16';
import { zone } from './game.js?v=16';
import { VECI, telefon, vlajka, reproduktor, smerovka, fax, cedulka, budik, ruda, barel, slozka, klic, magnetofon } from './veci.js?v=16';

export const SIDE = ['Západ', 'Východ'], SIDE2 = ['Západu', 'Východu'], OBJ = ['důl', 'rafinerie', 'výzkumná stanice'], OBJ4 = ['důl', 'rafinerii', 'výzkumnou stanici'], SIGN = ['Těžba', 'Rafinace', 'Výzkum'];
export const WORDS = [[0.01, 'jistě maketa'], [0.35, 'spíš maketa'], [0.65, 'nejisté'], [0.985, 'spíš bomba'], [2, 'jistě bomba']];
export const word = (p) => WORDS.find((w) => p < w[0])[1];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Tužkou nakreslená stupnice: šipka ukazuje, kam se štáb kloní
const scale = (p, a, b) => { const x = (12 + 176 * p).toFixed(1); return `<svg class="stupnice" viewBox="0 0 200 46" aria-hidden="true"><path d="M8 25C50 23 90 27.500 130 24.500S180 26 192 25M9 19L8.500 31M55 21L54.500 28M100 20L100.500 29M146 21L145.500 28M191.500 19L192 31"/><path class="sipka" d="M${x} 2L${+x + 0.6} 18M${+x - 5} 11L${+x + 0.6} 19L${+x + 6} 11.500"/><text x="2" y="44">${a}</text><text x="198" y="44" text-anchor="end">${b}</text></svg>`; };

export class Hud {
  constructor(root, m) { // m = Match: poskytuje stav a přijímá povely
    this.root = root; this.m = m; root.classList.remove('s-blokem', 'odtajneno');
    root.innerHTML = `
      <div id="tabule"><i></i><div class="stinitko"><p id="hlas" role="status"></p></div><b class="tocitko" aria-hidden="true"></b><b class="tocitko" aria-hidden="true"></b></div>
      <div id="hodiny"></div>
      <aside id="trezor" aria-label="Můj trezor"><div class="dvere"><h2>Trezor</h2><div class="police" id="zasoby"></div><p id="chybi"></p></div><i class="zavora" aria-hidden="true"></i><section id="cizi" hidden><h2></h2><div class="police"></div><p></p></section></aside>
      <aside id="rozvedka" aria-label="Notýsek rozvědky"><div class="list-n"><h2></h2><div id="mrizka"></div><div id="odhad"></div></div><i class="tuzka" aria-hidden="true"></i></aside>
      <aside id="dalnopis" aria-label="Fax, zápis partie"><ol id="zapis"></ol><div class="fax" aria-hidden="true"><b></b>${fax()}</div></aside>
      <button class="zpet" data-a="odejit" aria-label="Odejít od stolu">${smerovka()}</button><button class="zvuk" data-a="zvuk" aria-label="Zvuk">${reproduktor()}</button>
      <div id="cudliky"><button data-a="remiza" class="linka">${telefon()}<b>nabídnout remízu</b></button><button data-a="vzdat">${vlajka()}<b>vzdát se</b></button></div>
      <div id="stitky"></div><div id="napovedy" aria-hidden="true"></div><div id="ukol" hidden></div><div id="volba" hidden></div>
      <div id="otoc" hidden><p class="navod"></p><div class="platit"><button data-p="1">${cedulka(1)}<b>Potvrdit</b></button><button data-p="0">${cedulka(0)}<b>Zrušit</b></button></div></div>
      <div id="zalozky" role="tablist"><button data-t="trezor" aria-selected="true">Trezor</button><button data-t="rozvedka">Notýsek</button><button data-t="dalnopis">Fax</button></div>`;
    this.$ = (s) => root.querySelector(s);
    for (const x of root.querySelectorAll('#cudliky, .zpet, .zvuk')) x.onclick = (e) => { const a = e.target.closest('button')?.dataset.a; if (a) m.command(a); };
    root.querySelector('#zalozky').onclick = (e) => { const t = e.target.closest('button')?.dataset.t; if (t) this.tab(t); };
    const M = root.querySelector('#mrizka'); M.onclick = (e) => { const c = e.target.closest('[data-sq]'); if (c) m.pencil(+c.dataset.sq); };
    M.onpointerover = (e) => { const c = e.target.closest('[data-sq]'); m.point(c ? +c.dataset.sq : -1); }; M.onpointerleave = () => m.point(-1);
    root.querySelector('#otoc').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.p === '1') m.settle(); else m.untwist(); };
    this.tab('trezor');
  }
  tab(t) { this.root.dataset.tab = t; for (const b of this.root.querySelectorAll('#zalozky button')) b.setAttribute('aria-selected', b.dataset.t === t); const o = this.$('#zapis'); if (t === 'dalnopis') o.scrollTop = o.scrollHeight; }
  say(text, tone = '') { const p = this.$('#hlas'); if (p.textContent === text && this.tone === tone) return; this.tone = tone; p.textContent = text; const t = this.$('#tabule'); t.dataset.ton = tone; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }

  clock(g) { // budík: jedna minuta = jeden tah do půlnoci
    const f = g.fuse, n = g.midnight ? 0 : g.minutes(), a = -n * 6, R = 84, arc = (from, to) => { const p = (d, r) => { const t = (d - 90) * Math.PI / 180; return `${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`; }; return `M${p(from, R)}A${R} ${R} 0 0 1 ${p(to, R)}L${p(to, 66)}A66 66 0 0 0 ${p(from, 66)}Z`; };
    if (!this.dial) {
      let ticks = ''; for (let i = 0; i < 60; i++) ticks += `<rect x="${i % 5 ? 99.2 : 98}" y="${i % 5 ? 18 : 17}" width="${i % 5 ? 1.6 : 4}" height="${i % 5 ? 6 : 11}" transform="rotate(${i * 6} 100 100)"/>`;
      this.$('#hodiny').innerHTML = `${budik(`<circle cx="100" cy="100" r="98" fill="#1f5c43"/><path d="M9 74A95 95 0 0 1 120 7" fill="none" stroke="#6fae90" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="100" r="89" fill="#f1ead5"/><path d="${arc(-42, 0)}" fill="#c8321f"/><g fill="#1c2421">${ticks}</g><g font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="25" text-anchor="middle" fill="#1c2421"><text x="100" y="54">12</text><text x="152" y="109">3</text><text x="100" y="163">6</text><text x="48" y="109">9</text></g><g class="hod" style="transform-origin:100px 100px"><rect x="96" y="56" width="8" height="54" rx="3" fill="#1c2421"/></g><g class="min" style="transform-origin:100px 100px"><path d="M97.4 112L102.6 112L101.6 24L98.4 24Z" fill="#c8321f"/></g><circle cx="100" cy="100" r="8" fill="#1c2421"/>`)}<p><b></b><span></span></p>`; this.dial = true;
    }
    const H = this.$('#hodiny'); H.querySelector('.min').style.transform = `rotate(${a}deg)`; H.querySelector('.hod').style.transform = `rotate(${a / 12}deg)`; H.dataset.beh = f ? (n <= 1 ? 'konec' : 'ano') : 'ne';
    const w = this.m.eyes?.(), threat = !f && !g.over && w !== null && w !== undefined && g.silos(w ^ 1).some((s) => g.aims(s, w ^ 1)); H.querySelector('b').textContent = f ? (n === 1 ? '1 tah' : n ? n + ' tahy' : 'půlnoc') : threat ? 'napětí' : 'klid'; H.querySelector('span').textContent = f ? (n ? 'do půlnoci' : 'odbíjí') : threat ? 'cizí silo na vás dostřelí' : 'žádné silo není nabité';
    const m = this.m, v = m.mode === 'hot' ? g.turn : m.side, tel = this.$('#cudliky .linka'), run = !!f && !g.over && !g.midnight && f.by !== v; tel.dataset.a = run ? 'ustoupit' : 'remiza'; tel.classList.toggle('zvoni', run); tel.querySelector('b').textContent = run ? 'ustoupit' : 'nabídnout remízu'; // za krize se telefonem ustupuje
  }
  mode(m) { const s = this.$('[data-a="zvuk"]'); s.setAttribute('aria-pressed', this.m.app.sound.on); this.root.dataset.rezim = m; this.$('#cudliky').hidden = m === 'replay' || m === 'lekce'; if (m === 'lekce') this.$('#zalozky [data-t="rozvedka"]').textContent = 'Lekce'; }
  // Věci k činu dole u stolu: [{ k: která věc, t: nápis, off, go }]; bez k = proužek papíru
  job(list, tape = false) {
    const b = this.$('#ukol'); b.hidden = !list; b.className = tape ? 'magnetofon' : ''; b.replaceChildren(); if (!list) return; if (tape) { b.insertAdjacentHTML('beforeend', magnetofon()); b.classList.toggle('bezi', tape === 2); }
    for (const o of list) { if (!o) continue; const e = document.createElement('button'); e.className = tape ? 'klapka' : o.k ? 'vecna v-' + o.k : 'prouzek'; e.innerHTML = tape ? o.html : (o.k ? VECI[o.k]() : '') + `<b>${esc(o.t)}</b>`; e.disabled = !!o.off; if (tape || o.label) e.setAttribute('aria-label', o.label || o.t); e.onclick = () => o.go(); b.append(e); }
  }
  // Nápis u kostky, kterou jde na místě otočit; on = už je pootočená, takže jde potvrdit, nebo zrušit
  spinner(p) {
    const b = this.$('#otoc'); b.hidden = !p; if (!p) return; const n = b.querySelector('.navod'); n.hidden = p.on; if (!p.on) { n.textContent = p.touch ? 'otočíte přejetím prstu' : 'otočíte šipkami na klávesnici'; const k = n.offsetWidth / 2 + 6; n.style.transform = `translate(${Math.round(Math.max(k, Math.min(innerWidth - k, p.low.x)))}px, ${Math.round(p.low.y)}px) translate(-50%, 0)`; }
    const c = b.querySelector('.platit'); c.hidden = !p.on; if (!p.on) return; c.firstChild.disabled = p.off; const w = c.offsetWidth, h = c.offsetHeight, y = p.low.y + 6 + h < innerHeight - 8 ? p.low.y + 6 : p.top.y - h - 6; c.style.transform = `translate(${Math.round(Math.max(6, Math.min(innerWidth - w - 6, p.low.x - w / 2)))}px, ${Math.round(y)}px)`;
  }
  // Volič směny: kdo bude na konci tahu pracovat. L = kdo může, near = koho by slyšel cizí Špión
  // why = proč která směna nejde (nová pravidla: pět směn, vždy všechny na očích); bez něj jen výčet těch, co jdou
  shift(L, near, S, why = null) {
    if (why) {
      const b = this.$('#ukol'), R0 = this.m.g.R, D = [['těžba', JOBS[0], '+1 uran'], ['rafinace', JOBS[1], '1 uran → 1 díl'], ['výzkum', JOBS[2], `${S.res + 1} ze ${R0.res}`], ['konstrukce', 'konstrukce', 'postaví bombu'], ['ticho', 'ticho', 'nikdo nepracuje']];
      b.hidden = false; b.className = 'smena pet'; b.innerHTML = `<h3>Směna</h3>${D.map(([n, ic, t], i) => { const j = i > 3 ? -1 : i, off = i < 4 && !L.includes(i); return `<button data-j="${j}"${off ? ' disabled' : ''}><i></i>${svgIcon(ic)}<b>${n}</b><span>${off ? why[i] : near.includes(i) ? 'Špión uslyší' : t}</span></button>`; }).join('')}`;
      return this.lever(b);
    }
    const b = this.$('#ukol'), T = ['+1 uran', '1 uran → 1 díl', `výzkum ${S.res + 1}`]; b.hidden = false; b.className = 'smena'; b.innerHTML = `<h3>Směna</h3>${L.map((j) => `<button data-j="${j}"><i></i>${svgIcon(JOBS[j])}<b>${OBJ[j].replace('výzkumná ', '')}</b><span>${near.includes(j) ? 'Špión uslyší' : T[j]}</span></button>`).join('')}`;
    return this.lever(b);
  }
  lever(b) { // páčka se překlopí a volba platí
    b.querySelector('button:not(:disabled)').focus({ preventScroll: true }); return new Promise((ok) => { const end = this.close_ = (v) => { if (this.close_ !== end) return; this.close_ = null; b.onclick = null; b.hidden = true; b.className = ''; b.replaceChildren(); ok(v === '' ? -1 : +v); }; b.onclick = (e) => { const t = e.target.closest('[data-j]'); if (!t || t.disabled || b.querySelector('.dole')) return; t.classList.add('dole'); this.m.app.sound.play('klik'); setTimeout(() => end(t.dataset.j), this.m.app.reduced ? 0 : 170); }; });
  }
  tips(list) { this.$('#napovedy').innerHTML = list.map((t) => `<span class="${t.on ? 'ano' : ''}" style="transform:translate(${Math.round(t.x)}px,${Math.round(t.y)}px) translate(-50%,-100%) rotate(-2deg)">${t.text}</span>`).join(''); }
  // Okno s rozhodnutím; vrátí data-v věci, na kterou se klepne
  shut() { this.close_?.(''); } // zavře otevřené okno, když partie mezitím skončila
  window(html) { const o = document.getElementById('okno'); o.innerHTML = html; o.hidden = false; const b = o.querySelector('button:not(:disabled)'); b?.focus({ preventScroll: true }); return new Promise((ok) => { this.close_ = (v) => { this.close_ = null; o.hidden = true; o.replaceChildren(); ok(v); }; o.onclick = (e) => { const t = e.target.closest('[data-v]'); if (!t || t.disabled) return; this.m.app.sound.play('klik'); this.close_(t.dataset.v); }; }); }
  // Služební lístek se dvěma okénky k zaškrtnutí; vrátí '1', když platí to první
  form(head, text, [yes, no], thing) { const box = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 5L26 4L27 26L3 27Z"/><path class="fajfka" d="M6 14L13 23L29 1"/></svg>'; return this.window(`<div class="listek-s" role="dialog" aria-label="${head}">${thing ? VECI[thing]() : ''}<p class="hlavicka">Kryt č. 11, služební lístek</p><h2>${head}</h2><p>${text}</p><div><button data-v="1">${box}${yes}</button><button data-v="">${box}${no}</button></div></div>`); }
  // Panel s klíčem: nabito mají oba
  keys({ live, guess, from, note }) {
    const K = this.m.R?.key !== false, D = this.m.R?.doom !== false; // podle starších pravidel odpovídala bomba sama a zánik byl 0 : 0
    return this.window(`<div class="panel" role="dialog" aria-label="Půlnoc"><i class="sr"></i><i class="sr"></i><i class="sr"></i><i class="sr"></i><h2>Půlnoc</h2><p>V silu máte <b>${live ? 'bombu' : 'jen maketu'}</b>. Nabito má i soupeř.${guess ? ` Štáb odhaduje: <b>${guess}</b>.` : ''}</p>${note ? `<div class="telegram"><b>${from}</b>${note}</div>` : ''}<div class="klice"><button class="klic odpal" data-v="1" ${live ? '' : 'disabled'}>${klic()}<b>Otočit klíčem</b><span>${!live ? 'S maketou není co odpálit.' : K ? 'Neotočí-li soupeř, vyhráli jste 3 : 0. Otočí-li také, je to zánik ' + (D ? '−1 : −1.' : '0 : 0.') : 'Má-li soupeř maketu, vyhráli jste. Má-li bombu, je to zánik.'}</span></button><button class="klic" data-v="0">${klic()}<b>Nechat klíč být</b><span>${K ? 'Neotočí-li ani soupeř, je mír 1 : 1. Otočí-li, prohráli jste 0 : 3.' : live ? 'Neotočí-li ani on, sila zůstanou zavřená a je mír.' : 'Uvěří-li soupeř, že máte bombu, je mír.'}</span></button></div></div>`).then((x) => x === '1');
  }
  // Rada při rozmisťování základen
  note(v, site, n) {
    const mix = !!this.m.R?.mix;
    const box = this.$('#rozvedka'); box.classList.remove('zavreny'); box.classList.add('rada-list'); this.$('#rozvedka h2').textContent = 'Kam s nimi?'; this.$('#mrizka').innerHTML = '';
    this.$('#odhad').innerHTML = `<p>Kostka na základně může pracovat, dokud má nahoře její znak. ${mix ? 'Kostky padly náhodně, prohlédněte si je. Krokem se nahoru dostane znak zepředu, úkrokem znak z boku.</p><ul hidden>' : 'Z výchozí řady:</p><ul>'}<li>${svgIcon(JOBS[2])}<span><b>krok</b> ukáže Výzkum</span></li><li>${svgIcon(JOBS[0])}<span><b>skok o dvě</b> ukáže Těžbu</span></li><li>${svgIcon(JOBS[1])}<span><b>úkrok</b> ukáže Rafinaci</span></li></ul><p class="zaver">${n ? `K bombě odsud asi <b>${Math.round(n / 2)} tahů</b>. Snadná místa ale soupeř snadno uhodne.` : 'Soupeř polohu nezná, dokud ji nezjistí.'}</p>`;
  }
  // Bloček výcviku nahradí notýsek rozvědky
  notepad(app, name, no) { this.tab('rozvedka'); const box = this.$('#rozvedka'); this.root.classList.add('s-blokem'); return new Blok(box, name, no, app); }
  both(g, v) { // po odtajnění: vlevo můj trezor, vpravo soupeřův
    this.root.classList.add('odtajneno'); this.safe(g, v); const box = this.$('#rozvedka'), S = g.sec[v ^ 1]; box.classList.remove('zavreny', 'rada-list'); this.$('#trezor h2').textContent = `Trezor ${SIDE2[v]}`; this.$('#rozvedka h2').textContent = `Trezor ${SIDE2[v ^ 1]}`; this.$('#mrizka').innerHTML = ''; this.$('#odhad').innerHTML = S ? `<div class="police">${this.shelves(S)}</div>${S.bomb ? `<p class="s-bombou">${VECI.bomba()}<b>hotová bomba${S.bomb > 1 ? ' ×' + S.bomb : ''}</b></p>` : ''}` : '<p>Tajný list se nepodařilo otevřít.</p>'; this.$('#zalozky [data-t="rozvedka"]').textContent = 'Soupeř';
  }
  shelves(S) { // police: ruda, sudy, složky; prázdná místa ukazují, kolik do bomby chybí
    const R0 = this.m.g.R, at = (i) => (S.site[i] >= 0 ? name(S.site[i]) : '?'), row = (n, max, art, in_ = 0) => { const L = Array.from({ length: Math.min(5, Math.max(max, n)) }, (_, i) => art(i < n)), k = Math.min(5, in_); return (k ? `<i class="bedna">${L.splice(0, k).join('')}</i>` : '') + L.join('') + (n > 5 ? `<strong>×${n}</strong>` : ''); }, st = S.st || [0, 0, 0], safe = (j) => (st[j] ? `, z toho ve Skladišti ${st[j]}` : ''); // bedna = co už je ve Skladišti
    return [['uran', `důl ${at(0)}`, row(S.raw, 1, ruda, st[0]), S.raw + safe(0)], ['rafinovaný', `rafinerie ${at(1)}`, row(S.enr, R0.enr, barel, st[1]), S.enr + safe(1)], ['výzkum', `stanice ${at(2)}`, row(S.res, R0.res, slozka, st[2]), S.res + safe(2)]].map(([a, b, c, n]) => `<div class="polozka" aria-label="${a}: ${n}"><h3>${a}</h3><small>${b}</small><div>${c}</div></div>`).join('');
  }
  safe(g, v) {
    const box = this.$('#trezor'); box.classList.toggle('zavreny', v === null); if (v === null) { this.$('#zasoby').innerHTML = ''; this.$('#chybi').textContent = 'Zavřeno, dokud se u stolu střídáte.'; return; }
    const S = g.sec[v]; if (!S) return; this.$('#zasoby').innerHTML = this.shelves(S);
    const e = g.R.enr - S.enr, r = g.R.res - S.res, need = []; if (e > 0) need.push(`${e} ${e > 1 ? 'díly' : 'díl'} uranu`); if (r > 0) need.push(`${r}× výzkum`);
    this.$('#chybi').classList.toggle('s-bombou', !g.live(v) && g.ready(v)); this.$('#chybi').innerHTML = g.live(v) ? '<b>Bomba je v silu.</b>' : g.ready(v) ? VECI.bomba() + '<span><b>Bomba je hotová!</b> Teď silo.</span>' : !need.length ? 'Všechno je pohromadě. Zbývá <b>konstrukce</b>.' : `K bombě chybí ${need.join(' a ')}.`;
  }
  // Co vidí můj Vůdce za oponou soupeři do rafinerie; stojí to pod mým trezorem. seen = { n, now?, at? }
  foe(v, seen) {
    const box = this.$('#cizi'); box.hidden = !seen; this.root.classList.toggle('s-cizim', !!seen); if (!seen) return; const { n, now, at } = seen, max = this.m.g.R.enr; box.classList.toggle('drive', !now); box.querySelector('h2').textContent = `Trezor ${SIDE2[v ^ 1]}`;
    box.querySelector('.police').innerHTML = `<div class="polozka" aria-label="rafinovaný uran: ${n}"><h3>rafinovaný</h3><small>${now ? 'Vůdce vidí' : `v ${at}. kole`}</small><div>${Array.from({ length: Math.min(5, Math.max(max, n)) }, (_, i) => barel(i < n)).join('')}${n > 5 ? `<strong>×${n}</strong>` : ''}</div></div>`;
    box.querySelector('p').textContent = !n ? (this.m.g.R.ramp ? (now ? 'Nemá nic. Hotová bomba se nepočítá.' : 'Neměl nic. Hotová bomba se nepočítá.') : now ? 'Nemá nic.' : 'Neměl nic.') : n < max ? `Na ${this.m.g.R.ramp ? 'další ' : ''}bombu ${now ? 'mu chybí' : 'mu chyběl' + (max - n === 1 ? '' : 'y')} ${max - n} ${max - n > 1 ? 'díly' : 'díl'}.` : `Na bombu ${now ? 'má' : 'měl'} uranu dost.`;
  }
  intel(g, v, know) { // know = { bel, notes, visits }
    const box = this.$('#rozvedka'); if (v === null || !know) { box.classList.add('zavreny'); return; } box.classList.remove('zavreny', 'rada-list'); const foe = v ^ 1, staff = this.m.staff ?? true, rows = foe ? [5, 4] : [2, 3], all = g.R.lane ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6, 7], cols = v ? all.reverse() : all; this.$('#mrizka').style.setProperty('--sl', cols.length);
    this.$('#rozvedka h2').textContent = `Pásmo ${SIDE2[foe]}`; const P = know.bel.sites();
    let h = '<span></span>' + cols.map((c) => `<span class="osa">${'abcdefgh'[c]}</span>`).join('');
    for (const r of rows) { h += `<span class="osa">${r + 1}</span>`; for (const c of cols) { const s = r * 8 + c, p = P.get(s), any = p[0] + p[1] + p[2], sure = staff ? p.findIndex((x) => x > 0.999) : -1, n = know.notes[s], vis = know.visits[s] || []; h += `<button data-sq="${s}" class="${any < 0.0005 ? 'nic' : sure >= 0 ? 'jiste' : any > 0.999 ? 'neco' : ''}" aria-label="${name(s)}${any < 0.0005 ? ', prázdné' : sure >= 0 ? ', ' + OBJ[sure] : any > 0.999 ? ', nějaká základna' : ''}">${sure >= 0 ? svgIcon(JOBS[sure]) : ''}<i>${[...new Set(vis)].slice(-2).map((j) => svgIcon(JOBS[j])).join('')}</i>${n ? `<u>${n <= 3 ? svgIcon(JOBS[n - 1]) : n === 4 ? '?' : '×'}</u>` : ''}</button>`; } }
    this.$('#mrizka').innerHTML = h;
    const L = g.loaded(foe), hot = know.bel.pHot(); if (!staff) { this.$('#odhad').innerHTML = `<p class="zaver">${L.length ? `Silo ${L.map(name).join(' a ')} je nabité. ` : ''}Klepnutím do mřížky si píšete.</p>`; return; }
    this.$('#odhad').innerHTML = L.length ? L.map((s) => { const p = know.bel.pLive(); return `<p>Silo ${name(s)}: <b>${word(p)}</b></p>${scale(p, 'maketa', 'bomba')}`; }).join('') : `<p>Hotová bomba: <b>${hot < 0.01 ? 'vyloučeno' : hot < 0.35 ? 'spíš ne' : hot < 0.65 ? 'možná' : hot < 0.985 ? 'spíš ano' : 'jistě'}</b></p>${scale(hot, 'nemá', 'má')}`;
  }
  // Fax: řádek = tah a hlášení k němu; add = druhý pohyb téhož tahu se připíše
  line({ n, side, html, add = false }) { const o = this.$('#zapis'); let li = o.lastElementChild; if (add && li && li.dataset.n === `${n}/${side}`) li.insertAdjacentHTML('beforeend', `<span>${html}</span>`); else { li = document.createElement('li'); li.className = side === null ? 'zprava' : side ? 'v' : 'z'; if (side !== null) li.dataset.n = `${n}/${side}`; li.innerHTML = side === null ? html : `<b>${n}${side ? '…' : '.'}</b><span>${html}</span>`; o.append(li); } o.scrollTop = o.scrollHeight; }
  wipe() { this.$('#zapis').replaceChildren(); }

  // Ražené štítky u nabitých sil obou stran
  tags(g, v, pos, open = false) {
    const box = this.$('#stitky'); let h = '';
    for (const i of [0, 1]) for (const s of g.silos(i)) {
      const on = g.pos.o[s], S = g.sec[i], mine = i === v; if (!on) continue; const p = pos(s), what = (mine || open) && S ? (S.silo[s] ? 'bomba' : 'maketa') : '';
      h += `<div class="silo nabito ${mine ? 'moje' : ''}" data-sq="${s}" style="transform:translate(${p.x}px,${p.y}px) translate(-50%,-50%)">${what || 'nabito'}</div>`;
    }
    box.innerHTML = h;
  }

  // Kostka v ruce: jde s ní otáčet tažením
  die({ faces, text }, at) {
    const b = this.$('#volba'); b.replaceChildren(); b.hidden = false; b.className = 'prohlidka'; b.innerHTML = `<div class="kostka3" role="img" aria-label="${text.replace(/<[^>]+>/g, '')}"><div>${faces.map((n, i) => `<i class="s${i}">${svgIcon(n)}</i>`).join('')}</div></div><div class="k-popis"><p>${text}</p></div>`;
    // Kostka jde za prstem, jako by byla ve skleněné kouli: uprostřed se kutálí, u kraje se stáčí dokola a po puštění doběhne
    const box = b.querySelector('.kostka3'), body = box.firstChild, X = (a, x, y, z = 0) => new DOMMatrix().rotateAxisAngle(x, y, z, a); let M = X(-28, 1, 0).multiply(X(-32, 0, 1)), g = null, spin = null, last = 0; const put = () => { body.style.transform = M.toString(); }; put();
    const ball = (e) => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width / 0.6, y = (e.clientY - r.top - r.height / 2) / r.width / 0.6, d = x * x + y * y, z = d < 0.5 ? Math.sqrt(1 - d) : 0.5 / Math.sqrt(d), l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
    const run = (t) => { if (!spin || g || !box.isConnected) return; const ms = Math.min(40, t - last || 16); last = t; M = X(spin.v * ms, ...spin.a).multiply(M); put(); spin.v *= Math.exp(-ms / 260); if (spin.v > 0.004) requestAnimationFrame(run); else spin = null; };
    box.onpointerdown = (e) => { e.preventDefault(); g = { p: ball(e), t: e.timeStamp }; spin = null; box.setPointerCapture(e.pointerId); };
    box.onpointermove = (e) => { if (!g) return; const p = ball(e), q = g.p, a = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]], w = Math.asin(Math.min(1, Math.hypot(...a))) * 57.3; if (w < 0.05) return; M = X(w * 1.35, ...a).multiply(M); spin = { a, v: Math.min(0.7, w * 1.35 / Math.max(4, e.timeStamp - g.t)) }; g = { p, t: e.timeStamp }; put(); };
    box.onpointerup = box.onpointercancel = (e) => { if (!g) return; const idle = e.timeStamp - g.t > 80; g = null; if (idle || this.m.app.reduced) spin = null; else { last = performance.now(); requestAnimationFrame(run); } };
    this.spot(at);
  }
  spot(at) { const b = this.$('#volba'), w = b.offsetWidth, h = b.offsetHeight, n = this.m.narrow, x = Math.min(innerWidth - w - (n ? 10 : 334), Math.max(n ? 10 : 306, at.x - w / 2)), hi = at.y - h - 18, top = n && !this.root.classList.contains('lezato') ? this.$('#tabule').getBoundingClientRect().bottom + 6 : 6, y = hi > Math.max(60, top) ? hi : (at.low?.y ?? at.y) + (at.low ? 8 : 34); b.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.min(Math.max(top, y), innerHeight - h - 6))}px)`; }
  choice(list, at) { // malá nabídka u figury: [{ t: nápis, s: podtitul, cls, go }]
    const b = this.$('#volba'); b.className = ''; if (!list) { b.hidden = true; b.replaceChildren(); return; } b.replaceChildren(); b.hidden = false;
    for (const o of list) { const e = document.createElement('button'); e.className = o.cls || ''; e.disabled = !!o.off; e.innerHTML = `${o.pic ? VECI[o.pic]() : ''}<b>${esc(o.t)}</b>${o.s ? `<span>${esc(o.s)}</span>` : ''}`; if (o.on !== undefined) e.setAttribute('aria-pressed', o.on); e.onclick = () => o.go(); b.append(e); }
    this.spot(at);
  }
}
