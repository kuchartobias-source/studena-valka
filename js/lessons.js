// Výcvik: dvanáct lekcí přímo na stole, od toho, o co se hraje a jak chodí figury, až po půlnoc. Každý krok má úkol; když se nepovede, postaví se pozice znovu.
import { Match } from './play.js?v=4';
import { Pos, ROLL, FWD, RIGHT, JOB, sq, LOAD, TURN, B, R } from './pos.js?v=4';
import { Game } from './game.js?v=4';
import { Hud } from './hud.js?v=4';
import * as store from './store.js?v=4';
const $ = (s) => document.querySelector(s);
const TOPS = { t: 0, v: ROLL[FWD], o: ROLL[RIGHT] }; // kostka s daným znakem nahoře

// 'Ke1 Ra1 c2 d3v' → figury jedné strany; kostka smí mít za polem t, v, o = co má nahoře
function board(w, b) { const p = new Pos(); p.b.fill(0); [w, b].forEach((L, c) => { for (const x of L.split(' ')) { const big = /^[KQRBN]/.test(x), s = sq(big ? x.slice(1) : x); p.b[s] = (big ? ' PNBRQK'.indexOf(x[0]) : 1) | c << 3; if (big && x[0] === 'K') p.k[c] = s; if (!big) p.o[s] = TOPS[x[2] || 't']; } }); return p; }
const top = (g, m) => JOB[g.pos.o[m >> 6 & 63]];

const FULL = { w: 'Ke1 Qd1 Ra1 Rh1 Bc1 Bf1 Nb1 Ng1 a2 b2 c2 d2 e2 f2 g2 h2', b: 'Ke8 Qd8 Ra8 Rh8 Bc8 Bf8 Nb8 Ng8 a7 b7 c7 d7 e7 f7 g7 h7' };
const to = (m) => m >> 6 & 63, kind = (m) => m >> 12 & 15, row = (...r) => r.flatMap((y) => Array.from({ length: 8 }, (_, x) => (y - 1) * 8 + x)), S = (...L) => L.map(sq);
export const LESSONS = [
  { id: 'cil', name: 'O co se hraje', text: 'Dvě strany a jedna otázka.', ...FULL, steps: [
    { text: 'Vítejte v krytu. Velíte <b>Západu</b>, tedy bílým figurám blíž k vám. Naproti stojí <b>Východ</b>. Střídáte se po jednom tahu a začíná Západ.', show: row(1, 2), next: true },
    { text: 'Místo pěšců máte <b>kostky</b>. V tajných dolech a dílnách těží uran, obohacují ho a dělají výzkum. Z toho vznikne <b>jaderná hlavice</b>.', show: row(2), next: true },
    { text: 'Hlavici odpaluje <b>silo</b>. V šachu by to byla věž. Dostřelí jen <b>tři pole</b> daleko, takže s ním musíte za soupeřovým králem.', show: S('a1', 'h1'), next: true },
    { text: 'Jakmile má silo krále na dosah, můžete ho nabít: ostrou hlavicí, nebo <b>maketou</b>. Soupeř uvidí, že je nabito, ale ne čím.', show: S('a1', 'h1', 'e8'), next: true },
    { text: 'Nabitím začíná <b>krize</b>. Vy čekáte a soupeř má tři tahy po sobě. Pak odbije půlnoc a silo se otevře. Byla v něm ostrá? <b>Vyhráli jste.</b>', before: (M) => { M.g.pos.o[0] = 1; M.g.fuse = { by: 0, left: 3, range: 3 }; M.app.table.arm(M.at.get(0)); M.app.sound.play('silo'); }, next: true },
    { text: 'Soupeř může s králem utéct, nahlédnout do sila dámou, nebo nabít vlastní. Kdo uteče nebo byl přistižen s maketou, <b>prohrál krizi</b>. Kdo vyhraje tři krize, vyhrál partii.', next: true },
    { text: 'Hlídejte tedy krále, stavte hlavici a odhadujte, <b>kdo blafuje</b>. Šach ani mat se tu nedává a figury se neberou. Jak na to, ukážou další lekce.', next: true }] },
  { id: 'figury', name: 'Jak chodí figury', text: 'Pro toho, kdo šachy nehrál.', w: 'Ke1 Ra1', b: 'Kg8 a7', steps: [
    { text: '<b>Silo</b> vypadá jako věž, ale chodí jako král: o jedno pole, kterýmkoli směrem.', task: 'Klepněte na silo a pak na pole b2.', ok: (g, m) => to(m) === sq('b2') && (g.pos.b[to(m)] & 7) === R },
    { set: { w: 'Ke1 Bd3', b: 'Kg8 d7' }, text: '<b>Střelec</b> chodí šikmo, jak daleko chce. Zůstává tak pořád na polích jedné barvy. Přes figury se neskáče.', task: 'Dojděte střelcem na h7.', ok: (g, m) => to(m) === sq('h7') },
    { set: { w: 'Ke1 Qd1', b: 'Kg8 b7' }, text: '<b>Dáma</b> chodí rovně i šikmo, jak daleko chce.', task: 'Dojděte dámou jedním tahem na a4.', ok: (g, m) => to(m) === sq('a4') },
    { set: { w: 'Ke1 Nb1 a2 b2 c2 d2', b: 'Kg8 h6' }, text: '<b>Jezdec</b> skáče do písmene L: dvě pole rovně a jedno stranou. Jako jediný smí přes ostatní figury.', task: 'Přeskočte vlastní kostky na c3.', ok: (g, m) => to(m) === sq('c3') && (g.pos.b[sq('c3')] & 7) === 2 },
    { set: { w: 'Ke1', b: 'Kg8' }, text: '<b>Král</b> chodí o jedno pole, na všechny strany. Vzít ho nikdo nemůže, nebezpečné je pro něj jen nabité silo.', task: 'Udělejte králem krok na f2.', ok: (g, m) => to(m) === sq('f2') }] },
  { id: 'kostka', name: 'Kostka se převaluje', text: 'Co je nahoře, to kostka umí.', w: 'Ke1 c2', b: 'Kg8', steps: [
    { text: 'Kostka má tři znaky, vždy na dvou protějších stranách: <b>Těžbu</b>, <b>Obohacení</b> a <b>Výzkum</b>. Každým krokem se převalí.', task: 'Táhněte kostkou c2 o jedno pole dopředu.', ok: (g, m) => to(m) === sq('c3') },
    { text: 'Vpředu měla Výzkum, a ten je teď nahoře. Krok do strany ukáže znak, který má z boku.', task: 'Krokem do strany dostaňte nahoru Obohacení.', ok: (g, m) => top(g, m) === 1 && kind(m) === 0 },
    { text: 'Kostky umějí i couvat. Na své pole předem vidíte, který znak bude nahoře.', task: 'Dostaňte nahoru zase Těžbu.', ok: (g, m) => top(g, m) === 0, tries: 3 },
    { set: { w: 'Kg1 e2', b: 'Kg8' }, text: 'Z výchozí řady smí kostka i <b>o dvě pole</b> najednou. Převalí se dvakrát, takže nahoře zůstane Těžba. Dál už ne: <b>přes železnou oponu kostky nesmějí</b>.', task: 'Skočte kostkou e2 na e4.', ok: (g, m) => to(m) === sq('e4') }] },
  { id: 'otocka', name: 'Kostka v ruce', text: 'Prohlédnout a otočit na místě.', w: 'Kg1 d3v', b: 'Kg8', sites: ['d3', 'b4', 'f4'], steps: [
    { text: 'Klepnutím vezmete kostku do ruky. Tažením si ji prohlédnete ze všech stran, svou i soupeřovu.', task: 'Klepněte na kostku d3 a místo tahu ji otočte Obohacením nahoru.', ok: (g, m) => kind(m) === TURN && top(g, m) === 1 },
    { text: 'Otočení stojí celý tah, zato si znak vyberete. A stojí-li kostka na vašem objektu, <b>počítá se to jako práce</b>. Na d3 máte důl.', task: 'Otočte kostku na d3 Těžbou nahoru a vytěžte uran.', ok: (g) => g.sec[0].raw === 1 }] },
  { id: 'vyhosteni', name: 'Nežádoucí osoba', text: 'Figury se neberou, vyhošťují se.', w: 'Kg1 d3', b: 'Kg8 Ne4', steps: [
    { text: 'Vetřelce na <b>své půlce</b> můžete <b>vyhostit</b>: vstoupíte na jeho pole a on se vrátí domů do své první řady. Kostka vyhošťuje šikmo dopředu a přitom se nepřevaluje.', task: 'Vyhostěte jezdce na e4.', ok: (g, m) => to(m) === sq('e4') },
    { set: { w: 'Kg1 Qd1', b: 'Kg8 Nd4 Na4 Bg7' }, text: 'Nejde to, když vetřelce <b>kryje</b> jiná jeho figura. Potom je nedotknutelný, dokud krytí neodlákáte.', task: 'Jednoho z jezdců kryje střelec. Vyhostěte dámou toho druhého.', ok: (g, m) => to(m) === sq('a4') },
    { text: 'Král a nabité silo se vyhostit nedají nikdy. Na cizí půlce nemůžete vyhostit nikoho. Kostka na čtvrté řadě kryje šikmo i <b>přes oponu</b>, a tím chrání silo, které postupuje za králem.', next: true }] },
  { id: 'objekty', name: 'Tři tajná místa', text: 'Důl, rafinerie a středisko.', ...FULL, steps: [
    { text: 'Uprostřed desky vede <b>železná opona</b>. Pás dvou řad před ní na každé straně je <b>pásmo</b>. Vaše je třetí a čtvrtá řada.', show: row(3, 4), next: true },
    { text: 'V pásmu má každý ukryté tři objekty: <b>důl</b> na uran, <b>rafinerii</b> na obohacení a <b>výzkumné středisko</b>. Kde je máte, neví nikdo než vy.', show: row(3, 4), next: true },
    { text: 'Rozmístíte je sami před prvním tahem. Hned vedle sebe ležet nesmějí, rohem se dotýkat mohou. Vyberte místa, kam kostka dojde rychle.', task: 'Klepněte postupně na tři pole svého pásma.', setup: true },
    { text: 'Takhle začíná každá partie. Soupeř dělá totéž ve svém pásmu, v páté a šesté řadě. Najít jeho objekty je polovina úspěchu.', show: row(5, 6), next: true }] },
  { id: 'hlavice', name: 'První hlavice', text: 'Uran, obohacení, výzkum a silo.', w: 'Kg1 Ra1 a2 b2 c2 d2 e2 f2 g2 h2', b: 'Kg8', sites: ['a4', 'e3', 'c3'], steps: [
    { text: 'Na a4 máte <b>důl</b>. Kostka v něm vytěží uran, když na něj <b>přijde Těžbou nahoru</b>. Skok o dvě pole z výchozí řady převalí kostku dvakrát.', task: 'Vytěžte jedním tahem uran.', ok: (g) => g.sec[0].raw === 1 },
    { text: 'Na c3 stojí <b>výzkumné středisko</b>. Na první hlavici stačí jedna návštěva, Výzkumem nahoru.', task: 'Dokončete výzkum.', ok: (g) => g.sec[0].res === 1 },
    { text: 'Rafinerie je na e3 a chce mít nahoře <b>Obohacení</b>. To má kostka z boku: přijde ze strany, nebo se na místě otočí.', task: 'Obohaťte uran. Stačí dva tahy.', ok: (g) => g.sec[0].enr === 1, tries: 3 },
    { set: { w: 'Kg1 Rd4 a2 b2 c2 h2', b: 'Kg8 f7 g7 h7', sites: ['a4', 'e3', 'c3'], stock0: [0, 1, 1] }, text: 'Hlavice je připravená, teď k ní silo. Dostřelí <b>tři pole na všechny strany</b>, i šikmo. Když na ně klepnete, uvidíte kam.', task: 'Posuňte silo tak, aby dosáhlo na krále g8.', ok: (g, m) => (g.pos.b[to(m)] & 7) === R && g.aims(to(m), 0) },
    { text: 'Král je na dosah. Silo teď půjde nabít. Soupeř uvidí, že jste nabili, ale ne čím.', task: 'Klepněte na silo a nabijte ostrou.', ok: (g, m, e) => kind(m) === LOAD && e.live },
    { text: 'Krize začala a soupeř má tři tahy. Vaše střediska mohou pomoci ještě jednou: <b>druhý dokončený výzkum prodlouží dosah sil na čtyři pole</b>. Pak se před vámi král schovává mnohem hůř.', next: true }] },
  { id: 'uder', name: 'Průzkum a úder', text: 'Jezdec měří, střelec boří.', w: 'Kg1 Nc3 Bg2 a2 h2', b: 'Kg8 f6v h6o c7', sites: [null, ['h5', 'd5', 'f6']], stock: [1, 1, 0], steps: [
    { text: 'Jezdec má Geigerův počítač. Dopadne-li na cizí půlku, soupeř ohlásí, <b>kolik jeho objektů</b> leží na tom poli a na osmi polích kolem.', task: 'Skočte jezdcem na b5, nebo na d5.', ok: (g, m, e) => e.rep.spot !== undefined && [sq('b5'), sq('d5')].includes(to(m)), note: (e) => (e.rep.spot ? 'Jeden objekt. A dáma vám prozradila, že je přímo na d5.' : 'Nula, tady nic není. Dáma vám ale prozradila d5.') },
    { text: 'Střelec může místo tahu vypálit na kterékoli pole soupeřova pásma, na které vidí po úhlopříčce. Figury v cestě nevadí a nic se jim nestane.', task: 'Zasáhněte objekt na d5 střelcem z g2.', ok: (g, m, e) => !!e.rep.hit },
    { text: 'Rafinerie přišla o obohacený uran a soupeř ji musí postavit jinde. Střelec je teď bez rakety. Novou dostane, až <b>přijde na svou první řadu</b>.', task: 'Doplňte střelci raketu.', ok: (g, m) => (g.pos.b[to(m)] & 7) === B && !g.pos.o[to(m)], tries: 2 }] },
  { id: 'dama', name: 'Dáma naslouchá', text: 'Slyší práci a vidí do sil.', w: 'Kg1 Qd1 a2 h2', b: 'Kb8 Rh8 c7 f7', sites: [null, ['c5', 'f6', 'e5']], steps: [
    { text: 'Vyrobí-li soupeř něco na poli vedle vaší dámy, musí přiznat <b>činnost</b>. Neřekne kde ani co, ale kostky vidíte.', task: 'Postavte dámu doprostřed, na d4.', ok: (g, m) => to(m) === sq('d4'), reply: [sq('c7'), sq('c5')] },
    { text: 'Dáma zachytila činnost. Do jejího okolí právě přišla jediná kostka a nahoře má Těžbu.', task: 'Klepněte na pole, kde má soupeř důl.', pick: (s) => s === sq('c5') },
    { set: { w: 'Kg1 Qd1 a2 h2', b: 'Kb8 Rf4 c7 f7', sites: [null, ['c5', 'f6', 'e5']], armed: [29], fuse: 3 }, text: 'Dáma umí ještě něco: <b>stojí-li vedle nabitého sila, vidí dovnitř</b>. Soupeř právě nabil silo f4 a váš král je v jeho dosahu.', task: 'Postavte dámu vedle sila a zjistěte, co v něm je.', ok: (g, m, e) => e.rep.see1 !== undefined, note: () => 'Je to maketa. Král může v klidu zůstat a krizi vyhrajete.' }] },
  { id: 'krize', name: 'Tři tahy do půlnoci', text: 'Co dělat, když nabije soupeř.', w: 'Kg1 Bc1 a2 h2', b: 'Kb8 Rd4 c7', armed: [27], fuse: 3, steps: [
    { text: 'Soupeř nabil silo a váš král stojí na červených polích. Soupeř teď jen čeká, vy máte <b>tři tahy po sobě</b>. Nejjistější je odejít z dosahu.', task: 'Odveďte krále z dosahu sila. Stačí jeden krok.', ok: (g, m, e) => !!e.rep.fled, note: () => 'Krize skončila. Soupeř má bod a co v silu bylo, neprozradí.' },
    { text: 'Utíkat nemusíte. Když zůstanete a v silu byla <b>maketa</b>, krizi vyhrajete vy. Byla-li <b>ostrá</b>, je konec. V krizi přitom kostky stojí a rakety střelců mlčí, táhnout smíte jen figurami.', next: true },
    { set: { w: 'Kb1 Rf5 a2 b2', b: 'Kg8 Rd4 g7 h7', sites: ['a4', 'e3', 'c3'], stock0: [0, 1, 1], armed: [27], fuse: 3 }, text: 'Třetí možnost je <b>odpovědět</b>. Vaše silo má soupeřova krále také na dosah. Když ho nabijete, odbije půlnoc hned a rozhodnou klíče.', task: 'Nabijte ostrou do sila f5.', ok: (g, m, e) => kind(m) === LOAD && e.live, bad: (g, m) => (kind(m) === LOAD ? 'Maketa proti ostré nepomůže. Zkuste ostrou.' : null) }] },
  { id: 'maketa', name: 'Umění blafovat', text: 'Maketa nestojí nic.', w: 'Kb1 Re5 a2 b2 c2', b: 'Kg8 f7 g7 h7', sites: ['a4', 'e3', 'c3'], steps: [
    { text: 'Hlavici nemáte, ale silo má krále na dosah. Nabít můžete <b>maketu</b>. Nestojí nic a soupeř uvidí přesně totéž, co při ostré.', task: 'Nabijte do sila e5 maketu.', ok: (g, m, e) => kind(m) === LOAD && !e.live },
    { text: 'Teď musí soupeř hádat. <b>Uteče-li</b>, máte bod za krizi, i když v silu nic nebylo. <b>Zůstane-li</b>, maketa se o půlnoci ukáže a bod má on.', next: true },
    { text: 'Blaf jde prohlédnout. Dáma vedle sila vidí dovnitř. A pomáhá počítat: na hlavici jsou potřeba nejméně <b>čtyři tahy kostkami</b>. Kdo jich tolik neudělal, má v silu maketu.', next: true }] },
  { id: 'pulnoc', name: 'Půlnoc', text: 'Kdy otočit klíčem a kdy ne.', w: 'Kc1 Re5 a2 b2 c2', b: 'Kg8 Rd4 f7 g7 h7', sites: ['a4', 'e3', 'c3'], armed: [36, 27], hot: 36, steps: [
    { text: 'Nabije-li jen jeden, silo se o půlnoci otevře samo. Nabijí-li <b>oba</b>, rozhodují klíče: každý tajně zvolí, zda otočí. Zkuste si tři takové půlnoci.', next: true },
    { key: 'Obě sila jsou nabitá. Vy máte ostrou. Vaše dáma předtím viděla do soupeřova sila: je v něm maketa.', right: 1, good: 'Správně. Soupeř neměl čím odpovědět, úder rozhodl.', wrong: 'S jistotou, že má soupeř maketu, jste mohli vyhrát.' },
    { key: 'Vaše dáma viděla dovnitř: soupeř má ostrou. Vy máte ostrou také.', right: 0, good: 'Správně. Ostrá odpoví sama a prohráli byste oba. Neotočí-li ani on, vyhráváte společně.', wrong: 'To by byl zánik: ostré silo po úderu odpoví samo.' },
    { key: 'Vy máte ostrou. Soupeř zatím udělal jen tři tahy kostkami, jinak hýbal silem.', right: 1, good: 'Správně. Hlavice potřebuje nejméně čtyři tahy kostkami, takže mohl nabít jedině maketu.', wrong: 'Přitom mohl nabít jedině maketu: hlavice potřebuje nejméně čtyři tahy kostkami.' }] },
];

export class Lesson extends Match {
  constructor(app, i) { super(app, { mode: 'lekce', side: 0 }); this.no = i; this.l = LESSONS[i]; this.lesson = { end() {} }; this.k = 0; this.title = this.l.name; }
  men(v) { return v === 0; } save() {}
  text(s) { return `<p>${s.text || 'Rozhodněte se podle toho, co víte.'}</p>${s.task ? `<p class="ukol-t">${s.task}</p>` : ''}`; }
  paper() {} layout() { super.layout(); this.pad?.refit(); }
  status() { const s = this.l.steps[this.k]; if (this.news) this.hud.say(this.news.text, this.news.tone); else if (s) this.hud.say(s.task || this.l.name); }
  open0() {
    const l = this.l, S = (l.sites || [null, null]).length === 3 ? [l.sites, null] : l.sites || [null, null], g = new Game(S.map((x) => x && x.map(sq))); g.pos = board(l.w, l.b);
    if (l.stock && g.sec[1]) [g.sec[1].raw, g.sec[1].enr, g.sec[1].res] = l.stock; if (l.stock0) [g.sec[0].raw, g.sec[0].enr, g.sec[0].res] = l.stock0; for (const s of l.armed || []) { g.pos.o[s] = 1; const o = g.sec[g.pos.b[s] >> 3]; if (o) o.silo = { [s]: s === l.hot }; } if (l.fuse) g.fuse = { by: 1, left: l.fuse, range: 3 }; return g;
  }
  snap() { const g = this.g, c = structuredClone({ sec: g.sec, fuse: g.fuse, wait: g.wait, face: g.face }), p = g.pos.clone(); return () => { Object.assign(g, structuredClone(c)); g.pos = p.clone(); this.hud.choice(null); g.over = null; g.midnight = false; g.seen.clear(); this.deal(); this.refresh(); }; }
  async start() {
    const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode('lekce'); this.pad = this.hud.notepad(this.app, this.l.name, this.no + 1); this.g = this.open0(); this.listen(); this.deal(); this.layout(); this.turnTable(0, 0); this.land(760);
    for (this.k = 0; this.k < this.l.steps.length; this.k++) { this.news = null; await this.step(this.l.steps[this.k]); if (this.dead) return; }
    const n = this.no + 1, A = this.app; this.k = this.l.steps.length; store.set('lekce', [...new Set([...store.get('lekce', []), this.l.id])]); A.sound.play('vyhra'); this.hud.say('Lekce splněna.');
    await this.pad.close([['na nástěnku', () => A.go('vycvik')], n < LESSONS.length ? [`další: ${LESSONS[n].name}`, () => A.lesson(n), true] : ['zahrát si naostro', () => A.go('hrat'), true]]);
  }
  async step(s) {
    this.pad.turn(this.text({ ...s, text: s.key ? s.key : s.text }), this.k, this.l.steps.length);
    if (s.set) { this.l = { ...this.l, sites: undefined, stock: undefined, stock0: undefined, armed: undefined, fuse: undefined, hot: undefined, ...s.set }; this.g = this.open0(); this.deal(); this.app.sound.play('tah'); }
    if (s.next || s.setup) { s.before?.(this); this.show_ = s.show || null; this.refresh(); this.app.say(`${s.text.replace(/<[^>]+>/g, '')} ${s.task || ''}`); if (s.setup) { this.hud.note = () => {}; await this.setup(0); this.look = 0; } else await this.pad.ask(); if (this.dead) return; this.hud.job(null); this.show_ = null; this.refresh(); return; }
    if (s.before) s.before(this); this.refresh(); this.app.say(`${(s.text || '').replace(/<[^>]+>/g, '')} ${s.task || ''}`); const back = this.snap(); let n = 0;
    if (s.key) { const t = await this.hud.window(`<div class="deska"><h2>Půlnoc</h2><p>${s.key}</p><div class="klice"><button class="klic odpal" data-v="1"><b>Otočit klíčem</b><span>Vypálit svou hlavici.</span></button><button class="klic" data-v="0"><b>Nechat klíč být</b><span>A doufat, že soupeř udělá totéž.</span></button></div></div>`); const ok = +t === s.right; this.app.sound.play(ok ? 'hlaseni' : 'prohra'); await this.pad.turn(`<p class="${ok ? 'dobre' : 'ukol-t'}">${ok ? 'Správně.' : 'Tentokrát ne.'}</p><p>${(ok ? s.good : s.wrong).replace(/^Správně\. /, '')}</p>`, this.k, this.l.steps.length); await this.pad.ask(); return; }
    if (s.pick) { while (!this.dead) { const x = await new Promise((ok) => { this.picker = ok; }); this.picker = null; if (s.pick(x)) { this.app.sound.play('hlaseni'); return; } this.flash('Tady to není. Která kostka právě přišla k dámě?', 'pozor'); } return; }
    while (!this.dead) {
      const c = await this.input(); if (this.dead || c.stop) return; const e = { m: c.m, live: c.live }, { rep, b } = this.record(e, true); this.sel = -1; this.quietly = true; await this.show(c.m, rep, b); this.quietly = false; if (this.dead) return; this.check(); n++; this.refresh(); const [t, tone] = this.tell(e, b); if (s.ok(this.g, c.m, e)) {
        this.app.sound.play('hlaseni'); if (this.g.wait[1] >= 0) this.g.rebuild(1, this.g.freeSites(1)[0]); this.g.pos.turn = 1; if (s.reply) { await new Promise((r) => setTimeout(r, 500)); const [f, to] = s.reply, e2 = { m: f | to << 6 }, q = this.record(e2, true); await this.show(e2.m, q.rep, q.b); this.check(); const [t2, k2] = this.tell(e2, q.b); this.flash(t2, k2, 6000); await new Promise((r) => setTimeout(r, 900)); } this.g.pos.turn = 0; const say = s.note ? s.note(e) : t; this.last = say; if (say && !s.reply) { this.flash(say, tone, 5000); await new Promise((r) => setTimeout(r, this.app.reduced ? 300 : 1500)); } return; }
      this.g.pos.turn = 0; const why = s.bad?.(this.g, c.m, e); if (why || n >= (s.tries || 1)) { this.flash(why || 'Takhle ne, zkuste to ještě jednou.', 'pozor', 3600); await new Promise((r) => setTimeout(r, 900)); back(); n = 0; } else this.flash(t || 'Ještě tah.', tone);
    }
  }
}
