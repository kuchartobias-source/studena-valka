// Výcvik: dvanáct lekcí přímo na stole, od toho, o co se hraje a jak chodí figury, až po půlnoc. Každý krok má úkol; když se nepovede, postaví se pozice znovu.
import { Match } from './play.js?v=3';
import { Pos, ROLL, FWD, RIGHT, JOB, sq, LOAD, PROMO, B, Q } from './pos.js?v=3';
import { Game } from './game.js?v=3';
import { Hud } from './hud.js?v=3';
import * as store from './store.js?v=3';
const $ = (s) => document.querySelector(s);
const TOPS = { t: 0, v: ROLL[FWD], o: ROLL[RIGHT] }; // kostka s daným znakem nahoře

// 'Ke1 Ra1 c2 d3v' → figury jedné strany; kostka smí mít za polem t, v, o = co má nahoře
function board(w, b) { const p = new Pos(); p.b.fill(0); p.castle = 0; [w, b].forEach((L, c) => { for (const x of L.split(' ')) { const big = /^[KQRBN]/.test(x), s = sq(big ? x.slice(1) : x); p.b[s] = (big ? ' PNBRQK'.indexOf(x[0]) : 1) | c << 3; if (big && x[0] === 'K') p.k[c] = s; if (!big) p.o[s] = TOPS[x[2] || 't']; } }); return p; }
const top = (g, m) => JOB[g.pos.o[m >> 6 & 63]];

const to = (m) => m >> 6 & 63, row = (...r) => r.flatMap((y) => Array.from({ length: 8 }, (_, x) => (y - 1) * 8 + x)), S = (...L) => L.map(sq);
export const LESSONS = [
  { id: 'cil', name: 'O co se hraje', text: 'Dvě strany, tři cesty k výhře.', w: 'Ke1 Qd1 Ra1 Rh1 Bc1 Bf1 Nb1 Ng1 a2 b2 c2 d2 e2 f2 g2 h2', b: 'Ke8 Qd8 Ra8 Rh8 Bc8 Bf8 Nb8 Ng8 a7 b7 c7 d7 e7 f7 g7 h7', steps: [
    { text: 'Vítejte v krytu. Velíte <b>Západu</b>, tedy bílým figurám blíž k vám. Naproti stojí <b>Východ</b>. Střídáte se po jednom tahu a začíná Západ.', show: row(1, 2), next: 'Rozumím' },
    { text: 'První cesta k výhře je šachová: <b>dát mat</b>. Napadnete soupeřova krále tak, že už nemá kam utéct. Svého krále musíte ze stejného důvodu chránit.', show: S('e8', 'e1'), next: true },
    { text: 'Druhá cesta je <b>jaderná hlavice</b>. Místo pěšců máte kostky, které v tajných dolech a dílnách těží, obohacují a zkoumají. Hotovou hlavici nabijete do věže v rohu. Té se tu říká <b>silo</b>.', show: S('a1', 'h1'), next: true },
    { text: 'Nabít ale smíte i <b>maketu</b>. Soupeř uvidí, že je silo nabité, ale ne čím. V tom je celá hra: poznat, kdo blafuje, a nedat najevo, že blafujete vy.', show: S('a1', 'h1', 'a8', 'h8'), next: true },
    { text: 'První nabité silo spustí <b>hodiny</b>. Podívejte se na ně: sedm minut a pak je půlnoc. Tehdy se oba tajně rozhodnete, jestli otočíte klíčem.', before: (M) => { M.g.pos.o[0] = 1; M.g.fuse = { by: 0, left: 7 }; M.app.table.arm(M.at.get(0)); M.app.sound.play('silo'); }, next: true },
    { text: 'Kdo vypálí a soupeř nemá čím odpovědět, <b>vyhrál</b>. Kdo vypálí proti ostré hlavici, <b>zničí oba</b>. A mají-li ostrou oba a klíčem neotočí ani jeden, <b>vyhráli společně</b>. To je třetí cesta.', next: true },
    { text: 'Váš úkol je tedy trojí: <b>uhlídat krále</b>, <b>postavit hlavici</b> a <b>odhadnout, co má v silu soupeř</b>. Jak na to, ukážou další lekce.', task: 'Na rozloučenou udělejte libovolný tah.', ok: () => true }] },
  { id: 'figury', name: 'Jak chodí figury', text: 'Pro toho, kdo šachy nehrál.', w: 'Ke1 Ra1', b: 'Kg8 a7', steps: [
    { text: '<b>Věž</b> chodí rovně, dopředu i do stran, jak daleko chce. Dojde-li na pole se soupeřovou figurou, sebere ji. Přes figury se neskáče.', task: 'Klepněte na věž a pak na kostku a7. Seberte ji.', ok: (g, m) => to(m) === sq('a7') },
    { set: { w: 'Ke1 Bd3', b: 'Kg8 h7 d7' }, text: '<b>Střelec</b> chodí šikmo, také jak daleko chce. Zůstává tak pořád na polích jedné barvy.', task: 'Seberte střelcem kostku na h7.', ok: (g, m) => to(m) === sq('h7') },
    { set: { w: 'Ke1 Qd1', b: 'Kg8 a4 b7' }, text: '<b>Dáma</b> umí obojí: rovně i šikmo. Je to nejsilnější figura.', task: 'Seberte dámou kostku na a4.', ok: (g, m) => to(m) === sq('a4') },
    { set: { w: 'Ke1 Nb1 a2 b2 c2 d2', b: 'Kg8 c3 h6' }, text: '<b>Jezdec</b> skáče do písmene L: dvě pole rovně a jedno stranou. Jako jediný smí přes ostatní figury.', task: 'Přeskočte vlastní kostky a seberte tu na c3.', ok: (g, m) => to(m) === sq('c3') && (g.pos.b[sq('c3')] & 7) === 2 },
    { set: { w: 'Ke1', b: 'Kg8 Ra2 d2 f2' }, text: '<b>Král</b> chodí jen o jedno pole, na všechny strany. Nikdy ale nesmí tam, kde by ho soupeř mohl vzít.', task: 'Jednu ze dvou kostek král sebrat smí, druhou hlídá věž. Vezměte tu pravou.', ok: (g, m) => to(m) === sq('f2') }] },
  { id: 'mat', name: 'Šach a mat', text: 'Jak se vyhrává po staru.', w: 'Kc1 Rh1', b: 'Ke8', steps: [
    { text: 'Napadnete-li soupeřova krále, je to <b>šach</b>. Soupeř ho musí hned odvrátit, nic jiného v tu chvíli dělat nesmí.', task: 'Dejte věží šach králi na e8.', ok: (g) => g.pos.inCheck(1), tries: 2 },
    { set: { w: 'Kg1 Ra1 f2 g2 h2', b: 'Kg8 Re1' }, text: 'Teď je v šachu váš král. Ubránit se dá trojím způsobem: uhnout, postavit něco do cesty, nebo útočníka sebrat.', task: 'Zbavte se šachu.', ok: (g, m) => to(m) === sq('e1') },
    { set: { w: 'Kg1 Ra1 g2 h2', b: 'Kg8 f7 g7 h7' }, text: 'Když už se šach odvrátit nedá, je to <b>mat</b> a partie končí. Soupeřův král tu stojí za vlastními kostkami, takže nemá kam ustoupit.', task: 'Dejte mat jedním tahem.', ok: (g, m) => to(m) === sq('a8') },
    { text: 'Mat má háček: má-li matovaný v silu <b>ostrou hlavici</b>, vypálí sama a zničí oba. Říká se tomu mrtvá ruka. A nemůže-li hráč udělat vůbec nic, i když v šachu není, je to <b>pat</b> a remíza.', next: 'Zapamatuji si' }] },
  { id: 'kostka', name: 'Kostka se převaluje', text: 'Co je nahoře, to kostka umí.', w: 'Ke1 c2', b: 'Kg8', steps: [
    { text: 'Kostka má tři znaky, každý na dvou protilehlých stranách: <b>Těžbu</b>, <b>Obohacení</b> a <b>Výzkum</b>. Každým krokem se převalí na sousední stranu.', task: 'Táhněte kostkou c2 o jedno pole dopředu.', ok: (g, m) => (m >> 6 & 63) === sq('c3') },
    { text: 'Vpředu měla Výzkum, a ten je teď nahoře. Krok do strany ukáže znak, který je vidět z boku.', task: 'Dostaňte nahoru Obohacení.', ok: (g, m) => top(g, m) === 1 },
    { text: 'Kostky umějí i couvat. Stačí tedy sledovat dvě strany: co je vpředu a co z boku.', task: 'Dostaňte nahoru zase Těžbu.', ok: (g, m) => top(g, m) === 0, tries: 3 }] },
  { id: 'brani', name: 'Kostka bere a mění se', text: 'Šikmo, a na konci v dámu.', w: 'Kg1 d4', b: 'Kg8 e5 d5', steps: [
    { text: 'Rovně před sebou kostka brát neumí, d5 jí tedy stojí v cestě. <b>Bere šikmo dopředu</b>. Přitom se nepřevaluje, jen se přenese, takže znak nahoře zůstane.', task: 'Seberte kostkou d4 kostku na e5.', ok: (g, m) => to(m) === sq('e5') },
    { set: { w: 'Kg1 e2', b: 'Kg8 h7' }, text: 'Z výchozí řady smí kostka i <b>o dvě pole</b> najednou. Převalí se přitom dvakrát, takže nahoře zůstane Těžba.', task: 'Skočte kostkou e2 na e4.', ok: (g, m) => to(m) === sq('e4') },
    { set: { w: 'Kg1 b7', b: 'Kh7 h6' }, text: 'Kostka, která dojde na poslední řadu, se <b>promění</b>. Nejčastěji v dámu, ale smí to být i věž, střelec nebo jezdec.', task: 'Dojděte na b8 a vyberte si dámu.', ok: (g, m) => (m >> 12 & 15) === PROMO && m >> 16 === Q, bad: (g, m) => ((m >> 12 & 15) === PROMO ? 'Dáma bude lepší. Zkuste to ještě jednou.' : null) }] },
  { id: 'objekty', name: 'Tři tajná místa', text: 'Důl, rafinerie a středisko.', w: 'Ke1 Qd1 Ra1 Rh1 Bc1 Bf1 Nb1 Ng1 a2 b2 c2 d2 e2 f2 g2 h2', b: 'Ke8 Qd8 Ra8 Rh8 Bc8 Bf8 Nb8 Ng8 a7 b7 c7 d7 e7 f7 g7 h7', steps: [
    { text: 'Uprostřed desky vede <b>železná opona</b>. Pás dvou řad před ní na každé straně je <b>pásmo</b>. Vaše je třetí a čtvrtá řada.', show: row(3, 4), next: true },
    { text: 'V pásmu má každý ukryté tři objekty: <b>důl</b> na uran, <b>rafinerii</b> na obohacení a <b>výzkumné středisko</b>. Kde je máte, neví nikdo než vy.', show: row(3, 4), next: true },
    { text: 'Rozmístíte je sami ještě před prvním tahem. Dva objekty nesmějí ležet hned vedle sebe, rohem se dotýkat mohou. Dobré místo je takové, kam kostka dojde rychle a se správným znakem nahoře.', task: 'Klepněte postupně na tři pole svého pásma.', setup: true },
    { text: 'Takhle začíná každá partie. Soupeř dělá totéž ve svém pásmu, v páté a šesté řadě. Najít jeho objekty je polovina úspěchu.', show: row(5, 6), next: true }] },
  { id: 'hlavice', name: 'První hlavice', text: 'Uran, obohacení, výzkum a silo.', w: 'Kg1 Ra1 a2 b2 c2 d2 e2 f2 g2 h2', b: 'Kg8', sites: ['a4', 'e3', 'c3'], steps: [
    { text: 'Na a4 máte <b>důl</b>. Kostka v něm vytěží uran, když na něj <b>přijde Těžbou nahoru</b>. Skok o dvě pole z výchozí řady převalí kostku dvakrát.', task: 'Vytěžte jedním tahem uran.', ok: (g) => g.sec[0].raw === 1 },
    { text: 'Na c3 stojí <b>výzkumné středisko</b>. Stačí ho navštívit jednou, Výzkumem nahoru.', task: 'Dokončete výzkum.', ok: (g) => g.sec[0].res === 1 },
    { text: 'Rafinerie je na e3 a chce mít nahoře <b>Obohacení</b>. To se ukáže až po úkroku, takže tam kostka musí přijít ze strany.', task: 'Obohaťte uran. Stačí dva tahy.', ok: (g) => g.sec[0].enr === 1, tries: 3 },
    { text: 'Výzkum je hotový a uran obohacený, <b>hlavice je připravená</b>. Věž v rohu je vaše silo. Soupeř uvidí, že jste nabili, ale ne čím.', task: 'Klepněte na věž a1 a nabijte ostrou.', ok: (g, m, e) => m >> 12 === LOAD && e.live }] },
  { id: 'uder', name: 'Průzkum a úder', text: 'Jezdec hledá, střelec boří.', w: 'Kg1 Nc3 Bg2 a2 h2', b: 'Kg8 f6v h6o c7', sites: [null, ['h5', 'd5', 'f6']], stock: [1, 1, 0], steps: [
    { text: 'Východ má objekt na <b>b5</b>, nebo na <b>d5</b>. Jezdec, který dopadne do cizího pásma, se dozví, zda pod ním něco je. Co to je, už ne.', task: 'Prozkoumejte jezdcem jedno z těch dvou polí.', ok: (g, m, e) => e.rep.spot !== undefined && [sq('b5'), sq('d5')].includes(m >> 6 & 63), note: (e) => (e.rep.spot ? 'Něco tu je.' : 'Tady nic není, takže zbývá d5.') },
    { text: 'Střelec může místo tahu vypálit na kterékoli pole soupeřova pásma, na které vidí po úhlopříčce. Figury v cestě nevadí.', task: 'Zasáhněte objekt na d5 střelcem z g2.', ok: (g, m, e) => !!e.rep.hit },
    { text: 'Rafinerie přišla o obohacený uran a soupeř ji musí postavit jinde. Střelec je teď bez rakety. Novou dostane, až <b>přijde na svou první řadu</b>.', task: 'Doplňte střelci raketu.', ok: (g, m) => (g.pos.b[m >> 6 & 63] & 7) === B && !g.pos.o[m >> 6 & 63], tries: 2 }] },
  { id: 'dama', name: 'Dáma naslouchá', text: 'Slyší práci a vidí do sil.', w: 'Kg1 Qd1 a2 h2', b: 'Kb8 Rh8 c7 f7', sites: [null, ['c5', 'f6', 'e5']], steps: [
    { text: 'Vyrobí-li soupeř něco na poli vedle vaší dámy, musí přiznat <b>činnost</b>. Neřekne kde ani co, ale kostky vidíte.', task: 'Postavte dámu doprostřed, na d4.', ok: (g, m) => (m >> 6 & 63) === sq('d4'), reply: [sq('c7'), sq('c5')] },
    { text: 'Dáma zachytila činnost. Do jejího okolí právě přišla jediná kostka a nahoře má Těžbu.', task: 'Klepněte na pole, kde má soupeř důl.', pick: (s) => s === sq('c5') },
    { text: 'Přesně tak, důl je na c5. Dáma umí ještě něco: <b>stojí-li vedle nabitého sila, vidí dovnitř</b>. Soupeř právě nabil h8.', task: 'Zjistěte, co v silu je.', before: (M) => { const g = M.g; g.pos.o[63] = 1; g.sec[1].silo[63] = false; g.fuse = { by: 1, left: 5 }; M.app.table.arm(M.at.get(63)); }, ok: (g, m, e) => e.rep.see1 !== undefined, note: () => 'Je to maketa. O půlnoci se nemáte čeho bát.' }] },
  { id: 'silo', name: 'Silo, které odpoví', text: 'Král nesmí stát vedle něj.', w: 'Kb1 Ra1 Rh1 a2 b2 c2 g2 h2', b: 'Kb8 Rh8 a7 b7 c7 h7', sites: ['a4', 'e3', 'c3'], stock0: [0, 1, 1], fuse: 4, armed: [63], steps: [
    { text: 'Soupeř nabil silo a do půlnoci zbývají minuty. Nevíte, co v něm má, ale hlavici máte hotovou. Rozhodující je, aby po úderu <b>uměla odpovědět</b>: raketa zasáhne krále i všechna pole kolem něj.', task: 'Nabijte ostrou do správného sila.', ok: (g, m, e) => m >> 12 === LOAD && e.live && g.back(0), bad: (g, m, e) => (m >> 12 === LOAD ? (e.live ? 'Silo a1 stojí hned vedle krále, po úderu by neodpovědělo.' : 'Maketa odpovědět neumí. Zkuste ostrou.') : null) },
    { text: 'Teď si soupeř úder rozmyslí: na ostrou odpověď doplatí i on. Hodiny ubírají minutu <b>po každém tahu toho, kdo je nespustil</b>.', task: 'Udělejte libovolný tah a sledujte hodiny.', ok: () => true }] },
  { id: 'maketa', name: 'Umění blafovat', text: 'Maketa nestojí nic.', w: 'Kb1 Ra1 Rh1 a2 b2 c2 g2', b: 'Kg8 Ra8 Rh8 a7 f7 g7 h7', sites: ['a4', 'e3', 'c3'], steps: [
    { text: 'Hlavici nemáte a dlouho mít nebudete. Nabít ale můžete <b>maketu</b>. Nestojí nic a soupeř uvidí přesně totéž, co při ostré.', task: 'Nabijte maketu do sila h1.', ok: (g, m, e) => m >> 12 === LOAD && !e.live && (m & 63) === 7, bad: (g, m) => (m >> 12 === LOAD ? 'Silo a1 stojí vedle krále. Blaf je tak na první pohled slabší.' : null) },
    { text: 'Hodiny běží a soupeř teď musí hádat. Pokud vám uvěří, bude hlídat krále a utrácet tahy za průzkum. Pokud ne a <b>má ostrou</b>, o půlnoci vypálí a maketa neodpoví.', next: true },
    { text: 'Blaf jde i prohlédnout. Dáma vedle sila vidí dovnitř, a sebere-li soupeř nabitou věž, náklad se odkryje. Kdo nabil dřív než pátým tahem, blafuje určitě: rychleji hlavici postavit nejde.', next: 'Jdu na půlnoc' }] },
  { id: 'pulnoc', name: 'Půlnoc', text: 'Kdy otočit klíčem a kdy ne.', w: 'Kc1 Rh1 a2 b2 c2', b: 'Kg8 Rh8 f7 g7 h7', sites: ['a4', 'e3', 'c3'], armed: [7, 63], hot: true, steps: [
    { key: 'V silu h1 máte ostrou hlavici. Soupeřovo silo h8 je nabité, ale jeho král stojí hned vedle na g8.', right: 1, good: 'Správně. Silo vedle vlastního krále po úderu odpovědět nestihne, takže je jedno, co v něm bylo.', wrong: 'Tady jste mohli vyhrát: silo vedle vlastního krále po úderu odpovědět nestihne.' },
    { key: 'Soupeřův král teď stojí daleko od sila. Vaše dáma před chvílí viděla dovnitř: hlavice je ostrá. Vy máte ostrou také.', right: 0, good: 'Správně. Odpověděl by sám od sebe a prohráli byste oba. Neotočí-li ani on, vyhráváte společně.', wrong: 'To by byl zánik: ostré silo po úderu odpoví samo.' },
    { key: 'Soupeř nabil silo už ve třetím kole. Vy máte ostrou.', right: 1, good: 'Správně. Nejrychlejší cesta k hlavici trvá čtyři tahy a pátým se nabíjí, takže ve třetím kole mohl nabít jedině maketu.', wrong: 'Přitom ve třetím kole mohl nabít jedině maketu: cesta k hlavici trvá nejméně čtyři tahy.' }] },
];

export class Lesson extends Match {
  constructor(app, i) { super(app, { mode: 'lekce', side: 0 }); this.no = i; this.l = LESSONS[i]; this.lesson = { end() {} }; this.k = 0; this.title = this.l.name; }
  men(v) { return v === 0; } save() {}
  paper(g, v) { const s = this.l.steps[this.k]; if (s) this.hud.lecture(this.l.name, `<p>${s.text || 'Rozhodněte se podle toho, co víte.'}</p>${s.task ? `<p class="ukol-t">${s.task}</p>` : ''}`, this.k, this.l.steps.length); }
  status() { const s = this.l.steps[this.k]; if (this.news) this.hud.say(this.news.text, this.news.tone); else if (s) this.hud.say(s.task || this.l.name); }
  open0() {
    const l = this.l, S = (l.sites || [null, null]).length === 3 ? [l.sites, null] : l.sites || [null, null], g = new Game(S.map((x) => x && x.map(sq))); g.pos = board(l.w, l.b);
    if (l.stock && g.sec[1]) [g.sec[1].raw, g.sec[1].enr, g.sec[1].res] = l.stock; if (l.stock0) [g.sec[0].raw, g.sec[0].enr, g.sec[0].res] = l.stock0; for (const s of l.armed || []) g.pos.o[s] = 1; if (l.fuse) g.fuse = { by: 1, left: l.fuse }; if (l.hot) { g.sec[0].silo[7] = true; g.sec[0].res = 1; } return g;
  }
  snap() { const g = this.g, c = structuredClone({ sec: g.sec, fuse: g.fuse, wait: g.wait }), p = g.pos.clone(); return () => { Object.assign(g, structuredClone(c)); g.pos = p.clone(); g.over = null; g.midnight = false; g.seen.clear(); this.deal(); this.refresh(); }; }
  async start() {
    const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode('lekce'); this.g = this.open0(); this.listen(); this.deal(); this.layout(); this.turnTable(0, 0); this.land(760);
    for (this.k = 0; this.k < this.l.steps.length; this.k++) { this.news = null; await this.step(this.l.steps[this.k]); if (this.dead) return; }
    this.k = this.l.steps.length; store.set('lekce', [...new Set([...store.get('lekce', []), this.l.id])]); this.app.sound.play('vyhra'); this.hud.say('Lekce splněna.'); const next = this.no + 1 < LESSONS.length;
    const r = await this.hud.window(`<div class="deska papir vyhra"><h2>Splněno</h2><p>${this.last || 'Lekce je za vámi.'}</p><div class="rada">${next ? `<button class="tlac cervene" data-v="dal">Další: ${LESSONS[this.no + 1].name}</button>` : '<button class="tlac cervene" data-v="hrat">Zahrát si naostro</button>'}<button class="tlac svetle" data-v="zpet">Na nástěnku</button></div></div>`); if (r === 'dal') this.app.lesson(this.no + 1); else this.app.go(r === 'hrat' ? 'hrat' : 'vycvik');
  }
  async step(s) {
    if (s.set) { this.l = { ...this.l, sites: undefined, stock: undefined, stock0: undefined, armed: undefined, fuse: undefined, ...s.set }; this.g = this.open0(); this.deal(); this.app.sound.play('tah'); }
    if (s.next || s.setup) { s.before?.(this); this.show_ = s.show || null; this.refresh(); this.app.say(`${s.text.replace(/<[^>]+>/g, '')} ${s.task || ''}`); if (s.setup) { this.hud.note = () => {}; await this.setup(0); this.look = 0; } else await new Promise((ok) => { this.hud.job([{ t: s.next === true ? 'Dál' : s.next, go: ok }]); }); if (this.dead) return; this.app.sound.play('klik'); this.hud.job(null); this.show_ = null; this.refresh(); return; }
    if (s.before) s.before(this); this.refresh(); this.app.say(`${(s.text || '').replace(/<[^>]+>/g, '')} ${s.task || ''}`); const back = this.snap(); let n = 0;
    if (s.key) { const t = await this.hud.window(`<div class="deska"><h2>Půlnoc</h2><p>${s.key}</p><div class="klice"><button class="klic odpal" data-v="1"><b>Otočit klíčem</b><span>Vypálit svou hlavici.</span></button><button class="klic" data-v="0"><b>Nechat klíč být</b><span>A doufat, že soupeř udělá totéž.</span></button></div></div>`); const ok = +t === s.right; this.app.sound.play(ok ? 'hlaseni' : 'prohra'); await this.hud.window(`<div class="deska papir ${ok ? 'vyhra' : ''}"><h2>${ok ? 'Správně' : 'Tentokrát ne'}</h2><p>${(ok ? s.good : s.wrong).replace(/^Správně\. /, '')}</p><div class="rada"><button class="tlac" data-v="1">Dál</button></div></div>`); return; }
    if (s.pick) { while (!this.dead) { const x = await new Promise((ok) => { this.picker = ok; }); this.picker = null; if (s.pick(x)) { this.app.sound.play('hlaseni'); return; } this.flash('Tady to není. Která kostka právě přišla k dámě?', 'pozor'); } return; }
    while (!this.dead) {
      const c = await this.input(); if (this.dead || c.stop) return; const e = { m: c.m, live: c.live }, { rep, b } = this.record(e, true); this.sel = -1; this.quietly = true; await this.show(c.m, rep, b); this.quietly = false; if (this.dead) return; this.check(); n++; this.refresh(); const [t, tone] = this.tell(e, b); if (s.ok(this.g, c.m, e)) {
        this.app.sound.play('hlaseni'); if (this.g.wait[1] >= 0) this.g.rebuild(1, this.g.freeSites(1)[0]); this.g.pos.turn = 1; if (s.reply) { await new Promise((r) => setTimeout(r, 500)); const [f, to] = s.reply, e2 = { m: f | to << 6 }, q = this.record(e2, true); await this.show(e2.m, q.rep, q.b); this.check(); const [t2, k2] = this.tell(e2, q.b); this.flash(t2, k2, 6000); await new Promise((r) => setTimeout(r, 900)); } this.g.pos.turn = 0; const say = s.note ? s.note(e) : t; this.last = say; if (say && !s.reply) { this.flash(say, tone, 5000); await new Promise((r) => setTimeout(r, this.app.reduced ? 300 : 1500)); } return; }
      this.g.pos.turn = 0; const why = s.bad?.(this.g, c.m, e); if (why || n >= (s.tries || 1)) { this.flash(why || 'Takhle ne, zkuste to ještě jednou.', 'pozor', 3600); await new Promise((r) => setTimeout(r, 900)); back(); n = 0; } else this.flash(t || 'Ještě tah.', tone);
    }
  }
}
