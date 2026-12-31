// Výcvik: dvanáct lekcí přímo na stole, od toho, o co se hraje, až po půlnoc. Každý krok má úkol; když se nepovede, postaví se pozice znovu.
import { Match } from './play.js?v=15';
import { Pos, ROLL, FWD, RIGHT, JOB, sq, LOAD, TURN, ARM, B, R, C } from './pos.js?v=15';
import { Game, forge } from './game.js?v=15';
import { Hud } from './hud.js?v=15';
import * as store from './store.js?v=15';
const $ = (s) => document.querySelector(s);
const TOPS = { t: 0, v: ROLL[FWD], o: ROLL[RIGHT] }; // kostka s daným znakem nahoře

// 'Ke1 Ra1 c2 d3v' → figury jedné strany; kostka smí mít za polem t, v, o = co má nahoře
function board(w, b) { const p = new Pos(); p.b.fill(0); [w, b].forEach((L, c) => { for (const x of L.split(' ')) { const big = /^[KQRBNC]/.test(x), s = sq(big ? x.slice(1) : x); if (p.b[s]) p.u[s] = 1 + p.o[s], p.o[s] = 0; /* cizí Špión na kostce */ p.b[s] = (big ? ' PNBRQKC'.indexOf(x[0]) : 1) | c << 3; if (big && x[0] === 'K') p.k[c] = s; if (!big) p.o[s] = TOPS[x[2] || 't']; } }); return p; }
const top = (g, m) => JOB[g.pos.o[m >> 6 & 63]];

const FULL = { w: 'Kd1 Qe1 Ca1 Nb1 Nc1 Bf1 Bg1 Rh1 a2 b2 c2 d2 e2 f2 g2', b: 'Kd8 Qe8 Ca8 Nb8 Nc8 Bf8 Bg8 Rh8 a7 b7 c7 d7 e7 f7 g7' };
const to = (m) => m >> 6 & 63, kind = (m) => m >> 12 & 15, row = (...r) => r.flatMap((y) => Array.from({ length: 7 }, (_, x) => (y - 1) * 8 + x)), S = (...L) => L.map(sq);
const Z0 = ['a4', 'e3', 'c3']; // důl, rafinerie, stanice v lekcích
// ph = kterým pohybem tahu se cvičí: 0 Lid, 1 figura; bez ph se hraje celý tah po pořádku
export const LESSONS = [
  { id: 'cil3', name: 'O co se hraje', text: 'Dvě strany a jedna otázka.', ...FULL, steps: [
    { text: 'Vítejte v krytu. Velíte <b>Západu</b>, tedy bílým figurám blíž k vám. Naproti stojí <b>Východ</b>. Střídáte se po jednom tahu a začíná Západ.', show: [...row(1, 2), 7], next: true },
    { text: 'Místo pěšců máte <b>Lid</b>, sedm kostek. V tajných základnách těží uran, rafinují ho a dělají výzkum. Z toho se pak postaví <b>jaderná bomba</b>.', show: row(2), next: true },
    { text: 'Bombu odpaluje <b>Silo</b>. Má celý krajní sloupec pro sebe a bomba z něj doletí o <b>čtyři řady</b> dopředu. Čím blíž je k prostředku desky, tím dál dostřelí.', show: S('h1', 'h2', 'h3', 'h4'), next: true },
    { set: { ...FULL, w: FULL.w.replace('Rh1', 'Rh4') }, text: 'Jakmile má na dosah soupeřova <b>Vůdce</b>, můžete ho nabít: bombou, nebo <b>maketou</b>. Soupeř uvidí, že je nabito, ale ne čím.', show: S('h4', 'd8'), next: true },
    { text: 'Nabitím začíná <b>krize</b>. Vy čekáte a soupeř má tři tahy po sobě. Pak odbije půlnoc a Silo se otevře. Byla v něm bomba? <b>Vyhráli jste.</b> Byla v něm maketa? Nic se nestalo a hraje se dál.', before: (M) => { M.g.pos.o[31] = 1; M.g.fuse = { by: 0, left: 3 }; M.app.table.arm(M.at.get(31)); M.app.sound.play('silo'); }, next: true },
    { text: 'Do půlnoci může soupeř <b>ustoupit</b>, utéct s Vůdcem z dosahu, nebo nabít vlastní Silo. Ústup je pro něj menší prohra než bomba, a proto se vyplatí i blafovat.', next: true },
    { text: 'Stavte tedy bombu, hledejte soupeřovy základny a odhadujte, <b>kdo blafuje</b>. Šach ani mat se tu nedává. Jak na to, ukážou další lekce.', next: true }] },
  { id: 'tah3', name: 'Dva pohyby', text: 'Nejdřív Lid, potom figura.', w: 'Kg1 Bf1 c2', b: 'Kg8', steps: [
    { ph: 0, text: 'Kostka má tři znaky, vždy na dvou protějších stranách: <b>Těžbu</b>, <b>Rafinaci</b> a <b>Výzkum</b>. Každým krokem se převalí.', task: 'Táhněte kostkou c2 o jedno pole dopředu.', ok: (g, m) => to(m) === sq('c3') },
    { ph: 0, text: 'Vpředu měla Výzkum, a ten je teď nahoře. Krok do strany ukáže znak, který má z boku.', task: 'Krokem do strany dostaňte nahoru Rafinaci.', ok: (g, m) => top(g, m) === 1 && kind(m) === 0 },
    { ph: 0, text: 'Kostky umějí i couvat. Na poli před sebou vždycky vidíte, který znak bude nahoře.', task: 'Dostaňte nahoru zase Těžbu.', ok: (g, m) => top(g, m) === 0, tries: 3 },
    { ph: 0, set: { w: 'Kg1 Bf1 e2', b: 'Kg8' }, text: 'Z výchozí řady smí kostka i <b>o dvě pole</b> najednou. Převalí se dvakrát, takže nahoře zůstane Těžba. Dál už ne: <b>přes železnou oponu Lid nesmí</b>.', task: 'Skočte kostkou e2 na e4.', ok: (g, m) => to(m) === sq('e4') },
    { ph: 1, text: 'To byl první pohyb. Druhým hýbe <b>jedna z ostatních figur</b> a tím váš tah končí.', task: 'Dokončete tah: krok Vůdcem na f2.', ok: (g, m) => to(m) === sq('f2') }] },
  { id: 'otocka3', name: 'Otočka na místě', text: 'Znak si vyberete sami.', w: 'Kg1 d3v', b: 'Kg8', sites: ['d3', 'b4', 'f4'], steps: [
    { ph: 0, text: 'Vybranou kostku na místě převracíte <b>' + (matchMedia('(pointer: coarse)').matches ? 'přejetím prstu' : 'šipkami na klávesnici') + '</b>, kolikrát chcete. Teprve <b>Potvrdit</b> stojí jeden pohyb, Zrušit ji vrátí zpátky.', task: 'Klepněte na kostku d3, otočte ji Rafinací nahoru a potvrďte.', ok: (g, m) => kind(m) === TURN && top(g, m) === 1 },
    { ph: 1, text: 'Otočením smíte nahradit <b>kterýkoli z obou pohybů</b>. Záleží i na tom, co zůstane vpředu a z boku: podle toho se kostka příště převalí. Na d3 máte důl a ten chce Těžbu.', task: 'Otočte kostku na d3 Těžbou nahoru.', ok: (g) => g.sec[0].raw === 1 }] },
  { id: 'figury3', name: 'Jak chodí figury', text: 'Pro toho, kdo šachy nehrál.', w: 'Kd1 Rh1', b: 'Kd8 a7', steps: [
    { ph: 1, text: '<b>Silo</b> jezdí jen ve svém sloupci, vždy o jedno pole dopředu nebo zpátky, a jen na své půlce. Nikdo jiný do sloupce h nesmí.', task: 'Klepněte na Silo a pak na pole h2.', ok: (g, m) => to(m) === sq('h2') && (g.pos.b[to(m)] & 7) === R },
    { ph: 1, set: { w: 'Kd1 Ca1 a2', b: 'Kd8 a7' }, text: '<b>Skladiště</b> je hala s roletou a stojí na opačném kraji než Silo. Chodí o jedno pole kterýmkoli směrem, jen po své půlce.', task: 'Dojděte Skladištěm na b2.', ok: (g, m) => to(m) === sq('b2') && (g.pos.b[to(m)] & 7) === C },
    { ph: 1, set: { w: 'Kd1 Bf1 e2', b: 'Kd8 e7' }, text: '<b>Odpalovací rampa</b>, tedy střelec, chodí šikmo a nejvýš o tři pole. <b>Vlastními kostkami projde</b>, přes figury neskáče a na druhou půlku nesmí.', task: 'Dojděte rampou na c4.', ok: (g, m) => to(m) === sq('c4') },
    { ph: 1, set: { w: 'Kd1 Nb1 a2 b2 c2 d2', b: 'Kd8 g6' }, text: '<b>Kontrarozvědčík</b> skáče jako jezdec: dvě pole rovně a jedno stranou, i přes ostatní figury. Přes oponu ale nesmí.', task: 'Přeskočte vlastní kostky na c3.', ok: (g, m) => to(m) === sq('c3') && (g.pos.b[sq('c3')] & 7) === 2 },
    { ph: 1, set: { w: 'Kd1 Qe1 d2', b: 'Kd8 f7' }, text: '<b>Špión</b> je dáma. Chodí rovně i šikmo, jak daleko chce, vlastní kostky mu nevadí a smí <b>přes železnou oponu</b>.', task: 'Pošlete Špióna jedním tahem na a5.', ok: (g, m) => to(m) === sq('a5') },
    { ph: 1, set: { w: 'Kd1', b: 'Kd8' }, text: '<b>Vůdce</b> je král. Chodí o jedno pole a oponu smí překročit také. Doma je pro něj nebezpečné jen nabité Silo, za oponou i cizí Kontrarozvědčík.', task: 'Udělejte Vůdcem krok na c2.', ok: (g, m) => to(m) === sq('c2') }] },
  { id: 'zakladny3', name: 'Tři tajná místa', text: 'Důl, rafinerie a stanice.', ...FULL, steps: [
    { text: 'Uprostřed desky vede <b>železná opona</b>. Dvě řady před ní jsou na každé straně <b>pásmo</b>. Vaše je třetí a čtvrtá řada.', show: row(3, 4), next: true },
    { text: 'V pásmu má každý tři ukryté základny: <b>důl</b> na uran, <b>rafinerii</b> a <b>výzkumnou stanici</b>. Kde je máte, neví nikdo než vy.', show: row(3, 4), next: true },
    { text: 'Rozmístíte je sami před prvním tahem. Hned vedle sebe ležet nesmějí, rohem se dotýkat mohou. Vyberte místa, kam kostka dojde rychle.', task: 'Klepněte postupně na tři pole svého pásma.', setup: true },
    { text: 'Takhle začíná každá partie. Soupeř dělá totéž ve svém pásmu, v páté a šesté řadě. Najít jeho základny je polovina úspěchu.', show: row(5, 6), next: true }] },
  { id: 'bomba3', name: 'První bomba', text: 'Uran, rafinace, výzkum a Silo.', w: 'Kd1 Rh1 a2 b2 c2 d2 e2 f2 g2', b: 'Kd8', sites: Z0, steps: [
    { text: 'Na a4 máte <b>důl</b>. Kostka v něm pracuje, když tam na konci tahu stojí <b>Těžbou nahoru</b>. Skok o dvě pole ji nechá nahoře.', task: 'Skočte kostkou a2 na a4 a tah dokončete kteroukoli figurou.', ok: (g) => g.sec[0].raw === 1, tries: 2 },
    { text: 'Na c3 stojí <b>výzkumná stanice</b>. Krok dopředu ukáže Výzkum. Důl by mohl pracovat dál, ale <b>každý tah má jen jednu směnu</b>. Vybíráte ji až po figuře a soupeř se nedozví, která to byla. Smíte vybrat i <b>ticho</b>, a pak nepracuje nikdo.', task: 'Pošlete kostku na c3, táhněte figurou a na směnu vyberte stanici.', ok: (g) => g.sec[0].res === 1, tries: 2 },
    { text: 'Rafinerie na e3 chce nahoře <b>Rafinaci</b>. Tu má kostka z boku: přijde ze strany, nebo se na místě otočí. Z jednoho uranu udělá jeden rafinovaný.', task: 'Vyrobte rafinovaný uran. Stačí dva tahy.', ok: (g) => g.sec[0].enr === 1, tries: 4 },
    { ph: 1, set: { w: 'Kd1 Rh3 a2 b2 c2 g2', b: 'Kd8 e7 f7 g7', sites: Z0, stock0: [0, 4, 4] }, text: 'Bomba potřebuje <b>čtyři rafinované urany a čtyři výzkumy</b>, dohromady dvanáct prací. Tady už je máte, bomba se ale sama nepostaví. Poslední směna je <b>konstrukce</b>. Nikdo k ní nemusí stát na svém místě a zvenku vypadá jako ticho.', task: 'Posuňte Silo až k oponě a na směnu vyberte konstrukci.', ok: (g, m) => (g.pos.b[to(m)] & 7) === R && g.aims(to(m), 0) && g.sec[0].bomb === 1, bad: (g) => (g.sec[0].bomb ? null : 'Bomba ještě nestojí. Vyberte na směnu konstrukci.') },
    { ph: 1, text: 'Vůdce na d8 je v dosahu a Silo jde nabít. Soupeř uvidí, že jste nabili, ale ne čím.', task: 'Klepněte na Silo a nabijte bombu.', ok: (g, m, e) => kind(m) === LOAD && e.live, bad: (g, m) => (kind(m) === LOAD ? 'To byla maketa. Tady už máte opravdovou bombu.' : null) },
    { text: 'Krize začala. Soupeř má <b>tři tahy po sobě</b> a vy čekáte, co udělá. Neuhne-li, o půlnoci jste vyhráli 3 : 0.', next: true }] },
  { id: 'spion3', name: 'Špión naslouchá', text: 'A kdo ho umí chytit.', w: 'Kg1 Qd1 a2 g2', b: 'Kb8 Rh8 c7 f7', sites: [null, ['c5', 'f6', 'e5']], steps: [
    { ph: 1, text: 'Když váš Špión stojí <b>za oponou</b> a na některém z polí kolem něj soupeř pracuje, musí přiznat <b>činnost</b>. Neřekne kde ani co. Vybere-li si ticho nebo konstrukci, neuslyšíte nic.', task: 'Postavte Špióna na d5.', ok: (g, m) => to(m) === sq('d5'), reply: [['c7', 'c5'], ['h8', 'h7']] },
    { text: 'Špión hlásí činnost. V jeho okolí je jediná kostka a nahoře má Těžbu.', task: 'Klepněte na pole, kde má soupeř důl.', pick: (s) => s === sq('c5') },
    { ph: 1, text: 'Teď ten důl zastavíte. Špión smí na cizí kostku <b>stoupnout</b>, a to je sabotáž: dokud na ní stojí, kostka nepracuje, nepřevalí se ani neotočí.', task: 'Stoupněte Špiónem na kostku na c5.', ok: (g, m) => to(m) === sq('c5') },
    { ph: 1, set: { w: 'Kg1 Nb1 a2 g2 c3', b: 'Kb8 Qc3' }, text: 'Cizí Špión dělá u vás totéž. Zbaví vás ho jedině <b>Kontrarozvědčík</b>. Skočí po něm a Špión se musí vrátit na svou první řadu.', task: 'Chyťte Špióna na c3.', ok: (g, m, e) => to(m) === sq('c3') },
    { text: 'Kontrarozvědčík teď stojí na vaší kostce a <b>chrání ji</b>: cizí Špión na ni nesmí. Kostka pod ním dál pracuje, jen se nepřevalí, dokud neodskočí. Nikdo jiný z vašich na kostkách stát nemůže.', show: S('c3'), next: true },
    { text: 'Pozor tedy na pole, kam doskočí soupeřovi Kontrarozvědčíci. A na vlastní půlce Špión neslyší nic, <b>do Sila nevidí nikdy</b>.', next: true }] },
  { id: 'raketa3', name: 'Rampa a raketa', text: 'Co s místem, které znáte.', w: 'Kg1 Bf3 a2 g2', b: 'Kg8 f7 g6 d5o c7', sites: [null, ['g5', 'd5', 'f6']], stock: [1, 2, 1], steps: [
    { ph: 1, text: 'Na d5 se podle Špióna pracuje. Z rampy můžete místo pohybu <b>odpálit raketu</b> na kterékoli pole soupeřova pásma, šikmo a nejvýš tři pole daleko. Figury v cestě nevadí.', task: 'Zasáhněte základnu na d5.', ok: (g, m, e) => !!e.rep.hit },
    { ph: 1, text: 'Co jste zasáhli, soupeř neřekne. My to víme: stála tu rafinerie, přišel o <b>všechen rafinovaný uran</b>, který v ní ležel, a musí ji hned postavit jinde. Časem se sem ale vrátit může. V <b>náhodném módu</b> by se navíc hodilo s kostkou, která tu stojí.', next: true },
    { ph: 1, text: 'Rampa je teď prázdná a novou raketu dostane, jakmile přijde na <b>svou první řadu</b>.', task: 'Dojděte rampou pro novou raketu.', ok: (g, m) => (g.pos.b[to(m)] & 7) === B && !g.pos.o[to(m)], tries: 2 },
    { ph: 1, set: { w: 'Kg1 Bf1 a2 g2', b: 'Kg8 f7 c7', empty: ['f1'] }, text: 'Stojí-li rampa na první řadě už prázdná, nikam nemusí. Nabije se na místě a stojí to váš pohyb figurou.', task: 'Klepněte na rampu a nabijte ji.', ok: (g, m) => kind(m) === ARM },
    { ph: 1, set: { w: 'Kg1 Bf3 a2 g2', b: 'Kg8 Ce6 f7 g6o c7', sites: [null, ['g5', 'd5', 'f6']], stock: [1, 2, 1], stored1: [0, 2, 0] }, text: 'Stejná rána, ale zásoby už odvezlo cizí <b>Skladiště</b>. Raketa zboří jen prázdnou rafinerii a vy se to ani nedozvíte. Kudy Skladiště chodí, tam tedy bývá co chránit.', task: 'Zasáhněte základnu na d5.', ok: (g, m, e) => !!e.rep.hit },
    { ph: 1, set: { w: 'Kg1 Ca2 a4 b2 g2', b: 'Kg8 g7', sites: Z0, stock0: [2, 1, 1] }, text: 'Totéž umí i to vaše. Zastaví-li na základně nebo <b>na poli hned vedle ní</b>, i rohem, převezme všechno, co v ní leží: uran, rafinovaný uran i plány z výzkumu. Dál s nimi pracujete jako dřív.', task: 'Dojděte Skladištěm na a3 a převezměte uran.', ok: (g) => g.sec[0].st[0] > 0 }] },
  { id: 'vudce3', name: 'Vůdce za oponou', text: 'Kolik má soupeř uranu?', w: 'Kd4 a2 g2', b: 'Kg8 Rh5 b7 g7', sites: [null, ['b5', 'f6', 'd5']], stock: [1, 2, 3], steps: [
    { ph: 1, text: 'Dokud je váš <b>Vůdce za oponou</b>, vidí soupeři do rafinerie. Pořád přesně víte, kolik má rafinovaného uranu.', task: 'Udělejte Vůdcem krok přes oponu.', ok: (g, m, e) => e.rep.count?.[0] != null },
    { text: 'Dva díly. Číslo se vám mění před očima, dokud Vůdce zůstane tady. Uran, ze kterého už je bomba, se ale <b>nepočítá</b>. Když tedy čtyři díly naráz zmizí a raketa to nebyla, má soupeř bombu hotovou.', next: true },
    { text: 'Cesta má ještě jednu výhodu. Bomba letí jen dopředu, takže <b>za zády soupeřova Sila</b> je Vůdce v bezpečí. Tady by to byla šestá řada.', show: row(6), next: true },
    { ph: 1, set: { w: 'Kg1 Nb1 a2 g2', b: 'Kc3 Nb8 Bf8 Rh5 b7 g7', armed: ['h5'], fuse: 2 }, text: 'Má to i háček. Vůdce za oponou může chytit <b>Kontrarozvědčík</b>. Vrátí se domů a jeho strana je <b>odzbrojená</b>: přijde o všechny rakety i bomby, i o tu v nabitém Silu.', task: 'Soupeř právě nabil. Chyťte mu Vůdce na c3.', ok: (g, m, e) => !!e.rep.disarm }] },
  { id: 'krize3', name: 'Tři tahy do půlnoci', text: 'Co dělat, když nabije soupeř.', w: 'Ke5 Bc1 a2 g2', b: 'Kb8 Rh5 c7', armed: ['h5'], fuse: 3, steps: [
    { ph: 1, text: 'Soupeř nabil Silo a váš Vůdce stojí na červených polích. Soupeř teď jen čeká, vy máte <b>tři tahy po sobě</b>. Kdo stojí tak blízko, může Silu utéct za záda.', task: 'Odveďte Vůdce z dosahu Sila. Stačí jeden krok.', ok: (g, m, e) => !!e.rep.fled, note: () => 'Krize pominula. Co v Silu bylo, soupeř neprozradí.' },
    { set: { w: 'Kg1 Bc1 a2 g2', b: 'Kb8 Rh5 c7', armed: ['h5'], fuse: 3 }, text: 'Z domova Vůdce utéct nestihne. Když soupeři <b>nevěříte</b>, zůstaňte a hrajte dál. Byla-li to maketa, krize pomine, hraje se dál a vy máte tři tahy k dobru. Byla-li to bomba, prohráli jste 0 : 3.', next: true },
    { text: 'Když mu věříte, <b>ustupte</b>. Soupeř dostane dva body, ale jeden zůstane vám. V partii k tomu slouží červený telefon vlevo dole.', task: 'Zvedněte telefon a ustupte.', push: { k: 'telefon', t: 'ustoupit' } },
    { ph: 1, set: { w: 'Kb1 Rh4 a2 b2', b: 'Kd8 Rh5 f7 g7', sites: Z0, stock0: [0, 0, 4], bomb0: 1, armed: ['h5'], fuse: 3 }, text: 'Poslední možnost je <b>odpovědět</b>. I vaše Silo má soupeřova Vůdce na dosah. Když ho nabijete, odbije půlnoc hned a rozhodnou klíče.', task: 'Nabijte bombu do Sila h4.', ok: (g, m, e) => kind(m) === LOAD && e.live, bad: (g, m) => (kind(m) === LOAD ? 'I maketa může soupeře od klíče odradit. Vy ale máte bombu, tak ji použijte.' : null) }] },
  { id: 'maketa3', name: 'Umění blafovat', text: 'Maketa stojí jen čas.', w: 'Kb1 Rh4 a2 b2 c2', b: 'Kd8 e7 f7 g7', sites: Z0, steps: [
    { ph: 1, text: 'Bombu nemáte, ale Silo má Vůdce na dosah. Nabít můžete <b>maketu</b>. Díly na ni nepotřebujete a soupeř vidí přesně totéž, co při bombě.', task: 'Nabijte maketu do Sila h4.', ok: (g, m, e) => kind(m) === LOAD && !e.live },
    { text: 'Teď musí soupeř hádat. <b>Ustoupí-li</b>, vyhráli jste 2 : 1, i když v Silu nic nebylo. <b>Zůstane-li</b>, maketa se o půlnoci ukáže a hraje se dál. Body nikdo nedostane, ale soupeř odehrál tři tahy po sobě.', next: true },
    { text: 'Kdy blafovat? Bomba je dvanáct prací a jedna konstrukce, takže <b>před čtrnáctým kolem</b> vám ji nikdo neuvěří. A neblafujte, dokud vám cizí Vůdce počítá uran.', next: true },
    { text: 'Maketou se dá i <b>odpovědět</b>. Soupeř neví, co ve vašem Silu je, a když nechá klíč být, skončí partie <b>mírem 1 : 1</b>. Otočí-li, prohráli jste, protože maketu odpálit nejde.', next: true }] },
  { id: 'pulnoc3', name: 'Půlnoc', text: 'Kdy otočit klíčem a kdy ne.', w: 'Kc1 Rh4 a2 b2 c2', b: 'Kd8 Rh5 e7 f7 g7', sites: Z0, armed: ['h4', 'h5'], hot: 'h4', steps: [
    { text: 'Nabil-li jen jeden, Silo se o půlnoci otevře samo: bomba vyhrává, po maketě se hraje dál. Nabili-li <b>oba</b>, rozhodují klíče: každý tajně zvolí, zda otočí. Bomba letí, jen když její majitel otočil. Zkuste si tři takové půlnoci.', next: true },
    { key: 'Soupeř nabil už v sedmém kole.', right: 1, good: 'Bomba je dvanáct prací, takže v sedmém kole mohl nabít jedině maketu. Úder rozhodl a máte 3 : 0.', wrong: 'Bomba je dvanáct prací, takže v sedmém kole mohl nabít jedině maketu. Úder by vyhrál 3 : 0.' },
    { key: 'Tentokrát je ve vašem Silu jen maketa.', live: false, right: 0, good: 'S maketou se otočit nedá. Soupeř měl bombu, ale zalekl se odpovědi a klíč nechal být: mír 1 : 1. Kdyby otočil, prohráli byste 0 : 3.', wrong: '' },
    { key: 'Váš Vůdce je za oponou celou partii. Viděl, jak soupeři čtyři díly rafinovaného uranu naráz zmizely, a žádná raketa to nebyla. V jeho Silu je bomba.', any: true, good: 'Otočil i soupeř a je zánik −1 : −1, tedy hůř než prohra. Kdyby klíč nechal být, vyhráli byste 3 : 0.', wrong: 'Klíč nechal být i soupeř a je mír 1 : 1. Kdyby otočil, prohráli byste 0 : 3. I to je ale pro vás lepší než zánik −1 : −1.' }] },
];

export class Lesson extends Match {
  constructor(app, i) { super(app, { mode: 'lekce', side: 0 }); this.no = i; this.l = LESSONS[i]; this.lesson = { end() {} }; this.k = 0; this.title = this.l.name; }
  men(v) { return v === 0; } save() {}
  text(s) { return `<p>${s.text || 'Rozhodněte se podle toho, co víte.'}</p>${s.task ? `<p class="ukol-t">${s.task}</p>` : ''}`; }
  paper() {} layout() { super.layout(); this.pad?.refit(); }
  status() { const s = this.l.steps[this.k]; if (this.news) this.hud.say(this.news.text, this.news.tone); else if (s) this.hud.say(s.task || this.l.name); }
  open0() {
    const l = this.l, S = (l.sites || [null, null]).length === 3 ? [l.sites, null] : l.sites || [null, null], g = new Game(S.map((x) => x && x.map(sq)), this.R); this.eye = [null, null]; g.pos = board(l.w, l.b);
    if (l.stock && g.sec[1]) [g.sec[1].raw, g.sec[1].enr, g.sec[1].res] = l.stock; if (l.stock0) [g.sec[0].raw, g.sec[0].enr, g.sec[0].res] = l.stock0; if (l.bomb0) g.sec[0].bomb = l.bomb0; if (l.stored1) g.sec[1].st = [...l.stored1]; for (const S of g.sec) if (S) forge(S, g.R); for (const n of l.armed || []) { const s = sq(n); g.pos.o[s] = 1; const o = g.sec[g.pos.b[s] >> 3]; if (o) o.silo = { [s]: n === l.hot }; } if (l.fuse) g.fuse = { by: 1, left: l.fuse }; for (const n of l.burnt || []) g.burnt.add(sq(n)); for (const n of l.empty || []) g.pos.o[sq(n)] = 1; return g;
  }
  snap() { const g = this.g, c = structuredClone({ sec: g.sec, fuse: g.fuse, wait: g.wait, burnt: g.burnt }), p = g.pos.clone(), eye = this.eye; return () => { this.eye = eye; Object.assign(g, structuredClone(c)); g.pos = p.clone(); this.hud.choice(null); g.over = null; g.midnight = false; g.seen.clear(); this.deal(); this.refresh(); }; }
  async start() {
    const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode('lekce'); this.pad = this.hud.notepad(this.app, this.l.name, this.no + 1); this.g = this.open0(); this.listen(); this.deal(); this.layout(); this.turnTable(0, 0); this.land(760);
    for (this.k = 0; this.k < this.l.steps.length; this.k++) { this.news = null; await this.step(this.l.steps[this.k]); if (this.dead) return; }
    const n = this.no + 1, A = this.app; this.k = this.l.steps.length; store.set('lekce', [...new Set([...store.get('lekce', []), LESSONS[this.no].id])]); A.sound.play('vyhra'); this.hud.say('Lekce splněna.');
    await this.pad.close([['na nástěnku', () => A.go('vycvik')], n < LESSONS.length ? [`další: ${LESSONS[n].name}`, () => A.lesson(n), true] : ['zahrát si naostro', () => A.go('hrat'), true]]);
  }
  async step(s) {
    this.pad.turn(this.text({ ...s, text: s.key ? 'Obě Sila jsou nabitá a ve vašem je bomba. ' + s.key : s.text }), this.k, this.l.steps.length);
    if (s.set) { this.l = { ...this.l, sites: undefined, stock: undefined, stock0: undefined, bomb0: undefined, stored1: undefined, armed: undefined, fuse: undefined, hot: undefined, burnt: undefined, empty: undefined, ...s.set }; this.g = this.open0(); this.deal(); this.app.sound.play('tah'); }
    if (s.next || s.setup) { s.before?.(this); this.show_ = s.show || null; this.refresh(); this.app.say(`${s.text.replace(/<[^>]+>/g, '')} ${s.task || ''}`); if (s.setup) { this.hud.note = () => {}; await this.setup(0); this.look = 0; } else await this.pad.ask(); if (this.dead) return; this.hud.job(null); this.show_ = null; this.refresh(); return; }
    if (s.before) s.before(this); const phase = () => { this.g.pos.turn = 0; if (s.ph !== undefined) this.g.pos.ph = s.ph; }; phase(); this.refresh(); this.app.say(`${(s.text || '').replace(/<[^>]+>/g, '')} ${s.task || ''}`); const back = this.snap(); let n = 0;
    if (s.key) { const t = await this.hud.keys({ live: s.live !== false, guess: '', from: 'Hlášení štábu', note: s.key }), yes = s.any ? t : t === !!s.right, ok = s.any || yes; this.app.sound.play(ok ? 'hlaseni' : 'prohra'); await this.pad.turn(`<p class="${ok ? 'dobre' : 'ukol-t'}">${s.any ? 'Tohle nemá správnou odpověď.' : ok ? 'Správně.' : 'Tentokrát ne.'}</p><p>${yes ? s.good : s.wrong}</p>`, this.k, this.l.steps.length); await this.pad.ask(); return; }
    if (s.push) { await new Promise((ok) => this.hud.job([{ ...s.push, go: ok }])); if (this.dead) return; this.hud.job(null); this.app.sound.play('klik'); return; }
    if (s.pick) { while (!this.dead) { const x = await new Promise((ok) => { this.picker = ok; }); this.picker = null; if (s.pick(x)) { this.app.sound.play('hlaseni'); return; } this.flash('Tady to není. Která kostka právě přišla k dámě?', 'pozor'); } return; }
    while (!this.dead) {
      const c = await this.input(); if (this.dead || c.stop) return; const e = { m: c.m, live: c.live, job: c.job }, { rep, b } = this.record(e, true); this.sel = -1; this.quietly = true; await this.show(c.m, rep, b); this.quietly = false; if (this.dead) return; this.check(); n++; const [t, tone] = this.tell(e, b); if (s.ok(this.g, c.m, e)) {
        this.app.sound.play('hlaseni'); if (this.g.wait[1] >= 0) this.g.rebuild(1, this.g.freeSites(1)[0]); if (s.reply) { this.g.pos.turn = 1; this.g.pos.ph = 0; await new Promise((r) => setTimeout(r, 500)); for (const [f, to] of s.reply) { const e2 = { m: sq(f) | sq(to) << 6, job: 0 }, q = this.record(e2, true); await this.show(e2.m, q.rep, q.b); if (this.dead) return; this.check(); const [t2, k2] = this.tell(e2, q.b); if (t2) this.flash(t2, k2, 6000); } await new Promise((r) => setTimeout(r, 900)); } this.g.pos.turn = 0; const say = s.note ? s.note(e) : t; if (say && !s.reply) { this.flash(say, tone, 5000); await new Promise((r) => setTimeout(r, this.app.reduced ? 300 : 1500)); } return; }
      phase(); this.refresh(); const why = s.bad?.(this.g, c.m, e); if (why || n >= (s.tries || 1)) { this.flash(why || 'Takhle ne, zkuste to ještě jednou.', 'pozor', 3600); await new Promise((r) => setTimeout(r, 900)); back(); n = 0; } else this.flash(t || (this.g.ph ? 'Teď druhý pohyb.' : 'Ještě to není ono, hrajte dál.'), tone);
    }
  }
}
