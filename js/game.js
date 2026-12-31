// Pravidla hry DEFCON nad šachovou pozicí: tajné objekty, zásoby, sila, hodiny, půlnoc a konce partie.
// Každá strana má svůj tajný list (sec). Kdo ho nezná, má místo něj null a hlášení soupeře dostane zvenku (given).
import { Pos, P, B, R, Q, K, C, JOB, KJ, RAY, mv, half, LOOK, STRIKE, LOAD, TURN, PASS, ARM, LANE, name } from './pos.js?v=15';

export const RULES = {
  enr: 4,      // kolik rafinovaného uranu potřebuje hlavice
  res: 4,      // kolik dokončených výzkumů
  range: 4,    // kolik řad před silo bomba doletí; do stran nemá omezení
  back: 0,     // a kolik řad za něj (0 = jen dopředu a po vlastní řadě)
  fuse: 3,     // kolik tahů po sobě má soupeř, než odbije půlnoc
  quiet: 100,  // tolik tahů bez krize znamená remízu
  forge: true, // čtyři urany a čtyři výzkumy se samy promění v hotovou bombu ve skladu (do konce roku 2026 ležel uran v rafinerii až do nabití)
  lane: true,  // sloupec h patří jen silům, ta jezdí po koleji; Lidu je sedm a Špión smí sabotovat kostku
  open: true,  // odhalená maketa partii nekončí, hraje se dál
  shot: 3,     // jak daleko šikmo dostřelí rampa
  ramp: true,  // Kontrarozvědčík stojí i na vlastní kostce a chytá i Vůdce, chycení se vracejí domů, zasaženou kostkou se hodí, prázdná rampa se nabije i na místě a uran v bombě už se nepočítá
  depot: true, // místo Civilní obrany je Skladiště: co do sebe převezme, je v bezpečí; spáleniště nejsou
  build: true, // bomba nevznikne sama, staví se jako jedna ze směn (3), a směnu si majitel po obou pohybech vždy volí sám, i tichou noc (−1)
  key: true,   // vyletí jen bomba, ke které majitel otočil klíčem; sama neodpoví a mír je 1 : 1
  doom: true,  // zánik je horší než prohra: -1 : -1
  dice: false, // náhodný mód: zasaženou kostkou se hodí
  mix: null,   // a na začátku se hodilo všemi kostkami: polohy kostek Západu a–g, pak Východu a–g
  co: true,    // místo druhého sila stojí Civilní obrana (partie zapsané do konce roku 2026 měly sila dvě)
};
export const old = (n, r, mix = null) => ({ ...RULES, depot: r > 8, build: r > 8, dice: r === 8 || r > 8 && !!mix, mix: r > 8 ? mix : null, enr: n, res: n, co: r > 4, forge: r > 5, lane: r > 6, open: r > 6, ramp: r > 7, key: r > 9, doom: r > 10 }); // pravidla, podle kterých se hrála uložená partie: r < 5 = dvě sila, r < 6 = hotová bomba nemá vlastní místo, r < 7 = šachové rozestavění, odhalená maketa prohrává, r < 8 = chycený Špión z partie mizí a na vlastní kostku nesmí nikdo, r < 9 = Civilní obrana, spáleniště a bomba, která vznikne sama, r < 10 = mír 2 : 2 a bomba, která po cizím úderu odpoví sama, r < 11 = zánik 0 : 0, mix = hody ze začátku partie v náhodném módu, n = 3 je zrušená krátká partie
export const roll14 = (rnd = Math.random) => Array.from({ length: 14 }, () => Math.floor(rnd() * 24)); // hod všemi kostkami
export const begin = (R0) => { const p = Pos.start(R0.lane, R0.ramp); if (R0.mix) for (let f = 0; f < 7; f++) { p.o[8 + f] = R0.mix[f]; p.o[48 + f] = R0.mix[7 + f]; } return p; }; // postavení na začátku partie
// Pásmo strany: dvě řady před pěšci až k oponě uprostřed desky
const ZONES = [[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]];
const NARROW = ZONES.map((Z) => Z.filter((s) => (s & 7) !== LANE)); // bez sloupce sil
export const zone = (side, R0 = RULES) => (R0.lane ? NARROW : ZONES)[side];
export const inZone = (side, s, R0 = RULES) => { if (R0.lane && (s & 7) === LANE) return false; const r = s >> 3; return side ? r === 4 || r === 5 : r === 2 || r === 3; };
export const near = (a, b) => Math.abs((a & 7) - (b & 7)) <= 1 && Math.abs((a >> 3) - (b >> 3)) <= 1;
// Objekty jedné strany nesmějí ležet hned vedle sebe (rohem se dotýkat mohou); -1 = objekt, který zrovna nestojí
export const fits = (site, s) => site.every((x) => x < 0 || Math.abs((x & 7) - (s & 7)) + Math.abs((x >> 3) - (s >> 3)) > 1);
// Kam jde zničenou základnu postavit znovu: nikam, kam dopadla raketa. Nezbude-li pole stranou od ostatních základen, smí i vedle nich
export const sites = (site, side, burnt, R0 = RULES) => { const L = zone(side, R0).filter((s) => !burnt.has(s) && !site.includes(s)), F = L.filter((s) => fits(site, s)); return F.length ? F : L; };
export const newSecret = (site) => ({ site: [...site], raw: 0, enr: 0, res: 0, bomb: 0, silo: {}, st: [0, 0, 0] }); // st = kolik z uranu, rafinovaného uranu a výzkumu už je ve Skladišti; site: důl, rafinerie, výzkum; silo[pole] = je v něm ostrá hlavice?
const spend = (S) => { S.st[0] = Math.min(S.st[0], S.raw); S.st[1] = Math.min(S.st[1], S.enr); }; // nejdřív se spotřebuje to, co ve Skladišti není
export const buildable = (S, R0) => S.enr >= R0.enr && S.res >= R0.res;
export const haul = (S, at) => { let n = 0; for (let j = 0; j < 3; j++) { const s = S.site[j], a = j ? j === 1 ? S.enr : S.res : S.raw; if (s >= 0 && near(s, at) && S.st[j] < a) { n += a - S.st[j]; S.st[j] = a; } } return n; }; // Skladiště došlo na pole at: převezme zásoby základen, u kterých stojí
export const work = (S, j, R0) => { // práce na objektu j; vrací, zda vůbec něco vzniklo
  if (j === 0) { S.raw++; return true; }
  if (j === 1) { if (!S.raw) return false; S.raw--; S.enr++; spend(S); return true; }
  if (j === 3) { if (!buildable(S, R0)) return false; S.enr -= R0.enr; S.bomb++; spend(S); return true; }
  if (S.res >= R0.res) return false; S.res++; return true;
};
export const forge = (S, R0) => { if (R0.forge && !R0.build) while (S.enr >= R0.enr && S.res >= R0.res) { S.enr -= R0.enr; S.bomb = (S.bomb || 0) + 1; } return S; }; // je-li z čeho, bomba se hned postaví a uran z rafinerie zmizí
export const stock = (S, R0) => S.enr + (S.bomb || 0) * R0.enr; // všechen rafinovaný uran ve skladu, i ten v hotových bombách
export const wipe = (S, j) => { const n = S.st[j]; if (j === 0) S.raw = n; else if (j === 1) S.enr = n; else S.res = n; }; // zůstane jen to, co je ve Skladišti
// Body vítěze a druhé strany. Ustoupit nebo být přistižen s maketou stojí míň než schytat hlavici, proto se vyplatí blafovat i věřit. Mír měl do pravidel r < 10 body 2 : 2, zánik do pravidel r < 11 body 0 : 0. Od té doby je horší než prohra, takže o půlnoci má i držitel bomby důvod nechat klíč být.
export const SCORE = { uder: [3, 0], vzdal: [3, 0], cas: [3, 0], podvod: [3, 0], ustup: [2, 1], maketa: [2, 1], mir: [1, 1], opakovani: [1, 1], dohoda: [1, 1], klid: [1, 1], zanik: [-1, -1] };

export class Game {
  constructor(sites = [null, null], rules = RULES) {
    this.R = { ...RULES, ...rules }; this.pos = begin(this.R); this.rnd = Math.random; if (!this.R.co) { this.pos.b[7] = R; this.pos.b[63] = R | 8; } this.ply = 0; this.t = 0; // ply = pohyby, t = celé tahy
    this.sec = sites.map((s) => s && newSecret(s));
    this.fuse = null;      // { by, left } = běžící krize: kdo nabil a kolik tahů zbývá soupeři
    this.crises = 0; this.midnight = false; this.burnt = new Set(); /* pole, kam dopadla raketa: tam už se nestaví */ this.wait = [-1, -1]; // wait[strana] = pole zásahu, dokud si strana nepostaví objekt jinde
    this.over = null; this.log = []; this.seen = new Map(); this.quiet = 0;
  }
  get turn() { return this.pos.turn; }
  get ph() { return this.pos.ph; }
  minutes() { return this.fuse ? this.fuse.left : 7; }
  silos(side) { const o = [], b = this.pos.b; for (let s = 0; s < 64; s++) if (b[s] === (R | side << 3)) o.push(s); return o; }
  loaded(side) { return this.silos(side).filter((s) => this.pos.o[s]); }
  reach(s, q, side) { const d = ((q >> 3) - (s >> 3)) * (side ? -1 : 1); return d >= -this.R.back && d <= this.R.range; } // doletí bomba strany side ze sila na poli s na pole q? Počítají se jen řady.
  aims(s, side) { return this.reach(s, this.pos.k[side ^ 1], side); }
  ready(side) { const s = this.sec[side]; return !!s && (this.R.forge ? s.bomb > 0 : s.enr >= this.R.enr && s.res >= this.R.res); }     // má hotovou hlavici ve skladu
  live(side) { const s = this.sec[side]; return !!s && this.loaded(side).some((x) => s.silo[x]); }          // má ostré silo
  guard(side, s) { if (this.R.depot) return -1; const c = C | side << 3, b = this.pos.b, o = this.pos.o; if (b[s] === c && !o[s]) return s; const j = KJ[s]; for (let i = 0; i < j.length; i++) if (b[j[i]] === c && !o[j[i]]) return j[i]; return -1; } // odkud Civilní obrana strany side zachrání zásoby základny na poli s? Stojí na něm nebo hned vedle
  spyNear(side, s) { const b = this.pos.b, q = Q | side << 3, me = side ^ 1; if (b[s] === q) return half(me, s); const j = KJ[s]; for (let i = 0; i < j.length; i++) if (b[j[i]] === q && half(me, j[i])) return true; return false; } // Špión poslouchá jen za oponou

  // ---------- co smím ----------
  frozen() { return !!this.fuse && this.fuse.by === this.turn; }
  chess() { return this.frozen() ? [mv(0, 0, PASS)] : this.pos.gen(); } // kdo nabil, jen čeká
  orders() { // rozkazy místo pohybu figurou: odpálit raketu, nabít silo
    const p = this.pos, me = p.turn, out = [], b = p.b, c = me << 3; if (this.frozen() || !p.ph) return out;
    for (let s = 0; s < 64; s++) if (b[s] === (B | c) && !p.o[s]) for (let i = 4; i < 8; i++) { const l = RAY[s][i]; for (let n = 0; n < l.length && n < this.R.shot; n++) if (inZone(me ^ 1, l[n], this.R) && !this.burnt.has(l[n])) out.push(mv(s, l[n], STRIKE)); }
    if (this.R.ramp) for (let s = me ? 56 : 0, n = s + 7; s < n; s++) if (b[s] === (B | c) && p.o[s]) out.push(mv(s, s, ARM)); // prázdná rampa na své první řadě
    for (const s of this.silos(me)) if (!p.o[s] && this.aims(s, me)) out.push(mv(s, s, LOAD));
    return out;
  }

  // Je to dovolený pohyb? Otočení se posuzuje podle toho, co je na kostce vidět, ne podle toho, kudy se dotočila
  may(m) { const s = m & 63, w = m >> 16; if ((m >> 12 & 15) === TURN) return !this.frozen() && this.pos.b[s] === (P | this.turn << 3) && (m >> 6 & 63) === s && w >= 0 && w < 24 && LOOK[w] !== LOOK[this.pos.o[s]]; return this.chess().includes(m) || this.orders().includes(m); }

  // ---------- provedení ----------
  // live = tajná volba při nabití (ostrá, nebo maketa); given = hlášení zvenku tam, kde něčí tajný list neznám. Vrací veřejné hlášení; to stačí komukoli k přehrání partie bez tajností.
  // Všechen rafinovaný uran strany, i ten, který už je v bombě v silu
  uranium(side) { const S = this.sec[side]; if (this.R.ramp) return S.enr; /* co je v bombě, už rafinerie nemá */ return stock(S, this.R) + (this.live(side) ? this.R.enr : 0); }
  // Kdo může na konci tahu pracovat: kostka stojí na svém objektu, má nahoře jeho znak a je z čeho. Pracuje vždy právě jedna a soupeř se nedozví která.
  jobs(side) { const S = this.sec[side]; return S ? [0, 1, 2].filter((j) => { const s = S.site[j], w = s < 0 ? -1 : this.pos.works(side, s); return w >= 0 && JOB[w] === j && (j !== 1 || S.raw > 0) && (j !== 2 || S.res < this.R.res); }).concat(this.R.build && buildable(S, this.R) ? [3] : []) : []; } // 3 = konstrukce bomby: nepotřebuje kostku ani místo a nikdo ji neslyší
  act(m, live = false, given = {}, job = -1) {
    const p = this.pos, me = p.turn, foe = me ^ 1, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, S = this.sec[me], E = this.sec[foe], rep = {}, t = kind === PASS ? 0 : p.b[from] & 7;
    const cap = kind ? 0 : p.b[to] & 7; p.make(m);
    if (this.R.ramp && cap === K) { rep.disarm = true; if (E) { E.bomb = 0; E.silo = {}; } } // chycený Vůdce: jeho strana přijde o všechny bomby, i o tu v silu, a o rakety na rampách
    if (kind === STRIKE) { p.o[from] = 1; if (!this.R.depot) this.burnt.add(to); const h = E ? E.site.indexOf(to) : given.hit ? 9 : -1; rep.hit = h >= 0; const c = rep.hit ? this.guard(foe, to) : -1; if (c >= 0) { p.o[c] = 1; rep.saved = c; } if (E && h >= 0) { if (c < 0) wipe(E, h); E.site[h] = -1; } if (rep.hit) this.wait[foe] = to; if (this.R.dice && p.dieAt(to)) { const w = given.roll; p.toss(to, rep.roll = Number.isInteger(w) && w >= 0 && w < 24 ? w : Math.floor(this.rnd() * 24)); } }
    else if (kind === LOAD) {
      if (S) { if (live && this.ready(me)) { if (this.R.forge) S.bomb--; else S.enr -= this.R.enr; S.silo = { [from]: true }; } else S.silo = { [from]: false }; }
      p.o[from] = 1; this.quiet = 0; if (!this.fuse) this.fuse = { by: me, left: this.R.fuse, new: true }; else this.fuse.left = 0;
    }
    if (this.R.depot && t === C && !kind && S) this.took = haul(S, to); else this.took = 0;
    const f = this.fuse, done = !p.ph; this.did = -1; if (done && kind !== PASS) { if (S) { const L = this.jobs(me); if (L.length) { const j = this.did = L.includes(job) ? job : this.R.build ? -1 : L[0]; if (j >= 0) { work(S, j, this.R); forge(S, this.R); if (j < 3 && this.spyNear(foe, S.site[j])) rep.heard = true; } } } else if (given.heard) rep.heard = true; }
    if (done && kind !== PASS) for (const s of this.burnt) if (p.b[s] === (C | me << 3)) { this.burnt.delete(s); rep.clean = s; } // spáleniště, na kterém Civilní obrana končí tah, je uklizené
    this.log.push({ m, rep }); this.ply++; if (done) { this.t++; this.quiet++; }
    if (f && !f.new && me !== f.by && kind !== LOAD) { if (done) f.left--; if (!this.loaded(f.by).some((s) => this.aims(s, f.by))) { if (!rep.disarm) rep.fled = true; this.calm(); } } // Vůdce utekl z dosahu: krize pomine; po odzbrojení také
    if (done && (half(0, p.k[1]) || half(1, p.k[0]))) rep.count = [0, 1].map((v) => (!half(v ^ 1, p.k[v]) ? null : this.sec[v ^ 1] ? this.uranium(v ^ 1) : given.count?.[v] ?? null)); // Vůdce za oponou stále vidí, kolik je v cizí rafinerii: count[strana] = kolik vidí její Vůdce
    if (f) f.new = false; if (done) this.judge(); if (!this.over && this.fuse && this.fuse.left <= 0) this.midnight = true;
    return rep;
  }
  calm() { // krize pominula: sila se vyprázdní a ostrá hlavice se vrátí do skladu
    for (const i of [0, 1]) { const S = this.sec[i]; for (const s of this.loaded(i)) { if (S && S.silo[s]) { if (this.R.forge) S.bomb++; else S.enr += this.R.enr; } this.pos.o[s] = 0; } if (S) S.silo = {}; }
    this.fuse = null; this.midnight = false; this.crises++;
  }
  canYield(side) { return !!this.fuse && !this.over && !this.midnight && this.fuse.by !== side; }
  give(side) { if (this.canYield(side)) this.end('ustup', side ^ 1); } // ustoupit: soupeř dostane, co chce, ale hlavice nespadne
  // Po zásahu si majitel tajně postaví objekt na jiném poli
  rebuild(side, sq) { const S = this.sec[side]; if (S) S.site[S.site.indexOf(-1)] = sq; this.wait[side] = -1; }
  freeSites(side) { return sites(this.sec[side].site, side, this.R.depot ? new Set([this.wait[side]]) : this.burnt, this.R); } // znovu na totéž pole až příště

  // Půlnoc. Nabil-li jen jeden, silo se otevře. Nabili-li oba, rozhodují klíče: turn = [otočil Západ?, otočil Východ?]
  strike12(turn = [false, false], given = {}) {
    const had = [0, 1].map((i) => this.loaded(i).length > 0), live = [0, 1].map((i) => (this.sec[i] ? this.live(i) : !!(given.live && given.live[i]))), solo = had[0] !== had[1], fire = [0, 1].map((i) => live[i] && (solo || !!turn[i])), rep = { night: true, live, fire, had, solo };
    this.midnight = false; this.log.push({ m: -1, rep }); const a = fire[0] ? 0 : 1;
    if (fire[0] || fire[1]) { if (this.R.key ? fire[a ^ 1] : live[a ^ 1]) this.end('zanik', a); else this.end('uder', a); }
    else if (solo && this.R.open) this.calm(); // v silu nic nebylo: soupeř neuhnul, měl tři tahy navíc a hraje se dál
    else if (solo) this.end('maketa', had[0] ? 1 : 0); // v silu nic nebylo a soupeř neuhnul
    else this.end('mir'); // nikdo neotočil: sila zůstanou zavřená a nikdo neví, jestli mír nehlídala maketa
    return rep;
  }
  judge() {
    if (this.over) return; const k = this.pos.look(), n = (this.seen.get(k) || 0) + 1; if (this.fuse) return; this.seen.set(k, n);
    if (n >= 3) this.end('opakovani'); else if (this.quiet >= this.R.quiet) this.end('klid');
  }
  end(kind, by = 0) { const v = kind === 'mir' && !this.R.key ? [2, 2] : kind === 'zanik' && !this.R.doom ? [0, 0] : SCORE[kind]; this.over = { kind, by, score: by ? [v[1], v[0]] : [...v] }; }
}
export const notate = (g, m) => { // krátký zápis pro výpisy
  const k = m >> 12 & 15, f = m & 63, t = m >> 6 & 63, p = g.pos.b[f] & 7;
  return k === PASS ? '--' : k === STRIKE ? `S${name(f)}*${name(t)}` : k === LOAD ? `${name(f)}^` : k === TURN ? `${name(f)}~` : k === ARM ? `${name(f)}+` : ['', 'K', 'R', 'S', 'Š', 'V', 'C'][p - 1] + name(f) + (g.pos.b[t] ? 'x' : '-') + name(t);
};
