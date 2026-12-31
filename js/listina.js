// Konec partie: na stole leží listina, kterou už druhá strana podepsala. Můj podpis vrací hráče do krytu, příloha přehraje odtajněný záznam, razítko si vynutí odvetu.
import { signature, path, line, write } from './ink.js?v=15';
import { zasobnik } from './veci.js?v=15';
const SIDE = ['Západ', 'Východ'], GEN = ['Západu', 'Východu'], wait = (ms) => new Promise((r) => setTimeout(r, ms)), half = (v) => String(v).replace('.5', '½').replace('-', '−');
const sign = (side) => `<svg viewBox="0 0 300 108" class="rukou" aria-hidden="true">${signature(side).map((d) => path(d, 'podpisovy psano')).join('')}</svg>`;
const znak = '<svg class="znak" viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="30" cy="30" r="27" stroke-width="2.4"/><circle cx="30" cy="30" r="22.500" stroke-width="1"/></g><g fill="currentColor"><path d="M30 12L34 24H47L36.500 31.500L40.500 44L30 36.500L19.500 44L23.500 31.500L13 24H26Z"/></g></svg>';
const TEXT = {
  kapitulace: (a, b) => ['Listina o kapitulaci', `Velitelství ${GEN[a]} uznává porážku a ke dni podpisu skládá zbraně do rukou ${GEN[b]}. Zbylá sila se zapečetí a klíče se odevzdají na vrátnici.`, 'přijato'],
  ustup: (a, b, x) => ['Protokol o ústupu', `Velitelství ${GEN[a]} ustupuje před nabitým Silem ${GEN[b]}. Obě strany mají kam se vrátit a co v Silu bylo, se zapíše ${x ? 'až po poslední partii série' : 'teprve teď'}.`, 'přijato'],
  maketa: (a, b) => ['Zápis o nálezu makety', `Komise otevřela Silo ${GEN[a]} a našla v něm maketu. Velitelství ${GEN[b]} neuhnulo a mělo pravdu. Maketa se vrací do skladu rekvizit.`, 'zjištěno'],
  mir: () => ['Mírová smlouva', 'Obě strany měly ruku na klíči a obě ji zase stáhly. Sila zůstanou zavřená a telefon mezi kryty zapojený.', 'mír'],
  zanik: () => ['Poslední hlášení', 'Obě strany splnily rozkaz do písmene. Není, kdo by kapituloval, a není, kdo by kapitulaci přijal.', 'zničeno'],
  primeri: () => ['Dohoda o příměří', 'Strany se shodly, že pokračovat nemá smysl, a rozcházejí se bez vítěze. Každá si nechá, co má v trezoru.', 'uzavřeno'],
};
// d = { kind, win, me (strana hráče), foe (jméno soupeře), score, why, after, again, record, prize }
export function listina(app, hud, d) {
  const o = document.getElementById('okno'), foe = d.me ^ 1, type = d.win !== null ? TEXT[d.kind] ? d.kind : 'kapitulace' : d.kind === 'mir' || d.kind === 'zanik' ? d.kind : 'primeri', [head, text, stamp] = d.win !== null ? TEXT[type](d.win ^ 1, d.win, d.secret) : TEXT[type](), S = app.sound; let done = false;
  o.innerHTML = `<div class="listina ${type} ${d.win === null ? '' : d.win === d.me ? 'vyhra' : 'prohra'}" role="dialog" aria-label="${head}">
    ${d.record ? '<button class="priloha" data-k="archiv"><i class="spona"></i><b>Příloha č. 1</b><span>odtajněný záznam partie</span><u>přehrát</u></button>' : ''}
    <div class="arch"><header>${znak}<p>Kryt č. 11<br>č. j. ${String(d.no).padStart(4, '0')}/TAJ</p><p class="datum">${new Date().toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })}</p></header>
      <h2>${head}</h2><p>${text}</p><dl><dt>Odůvodnění</dt><dd>${d.why}</dd><dt>Výsledek</dt><dd class="vysledek">Západ <b>${half(d.score[0])} : ${half(d.score[1])}</b> Východ</dd><dt>Průběh</dt><dd>${d.after}</dd>${d.serie ? `<dt>Série</dt><dd>${d.serie.text}</dd>` : ''}</dl>
      ${d.prize ? '<p class="nalez-l"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="#c4a05c"/><circle cx="30" cy="30" r="22" fill="#1b1a18"/><path d="M30 5C38 14 38 46 30 55C22 46 22 14 30 5Z" fill="#35322d"/><path d="M29 10H31V21H29Z" fill="#efe8d3"/><circle cx="30" cy="30" r="3" fill="#c4a05c"/></svg><span>K listině byl přiložen jeden jistič.</span></p>' : ''}
      <div class="podpisy"><div class="druha">${sign(foe)}<svg viewBox="0 0 300 8" class="linka-p" aria-hidden="true">${path(line(300, 7), 'psano tenky')}</svg><span>za ${SIDE[foe]}${d.foe ? `<small>${d.foe}</small>` : ''}</span></div><button class="moje" data-k="kryt" aria-label="Podepsat za ${SIDE[d.me]} a vrátit se do krytu"><svg viewBox="0 0 300 108" class="rukou" aria-hidden="true"></svg><svg viewBox="0 0 300 8" class="linka-p" aria-hidden="true">${path(line(300, 3), 'psano tenky')}</svg><span>za ${SIDE[d.me]}<small>zde podepište</small></span></button></div>
      <i class="otisk konecny">${stamp}</i><i class="otisk odvetny">${d.serie ? 'další' : 'odveta'}</i></div>
    ${d.again ? '<button class="razitko-r" data-k="znovu" aria-label="' + (d.serie ? 'Orazítkovat a hrát další partii série' : 'Orazítkovat odvetu a hrát znovu') + '"><svg viewBox="0 0 90 120" aria-hidden="true"><ellipse cx="45" cy="18" rx="17" ry="16" fill="#6b3a1c"/><ellipse cx="40" cy="12" rx="6" ry="5" fill="#a8693c"/><path d="M37 30H53L51 62H39Z" fill="#7d4522"/><path d="M41 30H44L43 62H41Z" fill="#a8693c"/><path d="M18 62H72L78 84H12Z" fill="#5c3016"/><path d="M18 62H72L73 67H17Z" fill="#8c5229"/><path d="M10 84H80V94H10Z" fill="#a82a19"/></svg><b>' + (d.serie ? 'další partie' : 'odveta') + '</b></button>' : ''}
    <button class="odlozit" data-k="stul">${zasobnik()}<b>odložit stranou</b></button></div>`;
  o.classList.add('se-listinou'); o.classList.remove('odlozeno'); o.hidden = false; S.play('papir'); const L = o.firstChild, $ = (q) => L.querySelector(q); $('.moje').focus({ preventScroll: true });
  return new Promise((ok) => {
    const end = hud.close_ = (v) => { if (hud.close_ !== end) return; hud.close_ = null; o.onclick = null; o.hidden = true; o.classList.remove('se-listinou', 'odlozeno'); o.replaceChildren(); ok(v); };
    o.onclick = async (e) => {
      if (done) return; if (o.classList.contains('odlozeno')) { if (e.target.closest('.listina')) { o.classList.remove('odlozeno'); S.play('papir'); } return; }
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; if (k === 'stul') { o.classList.add('odlozeno'); S.play('papir'); return; } done = true;
      if (k === 'archiv') { S.play('papir'); L.classList.add('vytazeno'); await wait(app.reduced ? 0 : 320); return end(k); }
      if (k === 'znovu') { L.classList.add('razitkuje'); await wait(app.reduced ? 0 : 260); S.play('razitko'); L.classList.add('odvetou'); await wait(app.reduced ? 250 : 760); return end(k); }
      const r = $('.moje .rukou'); r.innerHTML = signature(d.me).map((p) => path(p, 'podpisovy')).join(''); S.play('pero'); for (const [i, p] of [...r.children].entries()) await write(p, [760, 380, 240][i], i ? 50 : 0); await wait(120); S.play('razitko'); L.classList.add('podepsano'); await wait(app.reduced ? 250 : 720); end(k);
    };
  });
}
