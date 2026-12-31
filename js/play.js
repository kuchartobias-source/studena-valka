// Řízení partie: kdo je na tahu, co smí kdo vidět, co se odehraje na stole a co se napíše na pultu.
import { P, N, B, R, Q, K, C, ORI, ROLL, ROLL2, STEP, FWD, BACK, RIGHT, LEFT, JOB, KJ, STRIKE, LOAD, TURN, PASS, ARM, LOOK, spinPath, Pos, mv, half as onHalf, name } from './pos.js?v=16';
import { Game, old, zone, inZone, near, fits, stock, roll14 } from './game.js?v=16';
import { Belief } from './belief.js?v=16';
import { Brain, ease } from './ai.js?v=16';
import { MARK } from './table.js?v=16';
import { MARK_ICON, JOBS, FACE_ORDER, svgIcon } from './icons.js?v=16';
import { Hud, SIDE, SIDE2, OBJ, OBJ4, SIGN, word } from './hud.js?v=16';
import { person, telegram } from './people.js?v=16';
import { listina } from './listina.js?v=16';
import { award, meet } from './tajemstvi.js?v=16';
import * as store from './store.js?v=16';
import { Wire, series } from './online.js?v=16';

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LET = ' PNBRQKC', CZ = ['', '', 'K', 'R', 'S', 'Š', 'V', 'C'], WHO = ['', 'Lid', 'Kontrarozvědčík', 'Rampa', 'Silo', 'Špión', 'Vůdce', 'Skladiště'];
const HAVE = ['raw', 'enr', 'res'], WHAT = ['uran', 'rafinovaný uran', 'výzkum'];
const lost = (S, j) => { const a = S[HAVE[j]], n = a - S.st[j]; return !a ? 'Nic v zásobě tu nebylo.' : !n ? 'Zásoby jsou ve Skladišti, o nic jste nepřišli.' : LOST[j] + (S.st[j] ? ` Zbylo jen to, co je ve Skladišti: ${S.st[j]}.` : ''); }; // co raketa vezme ze základny j
const LOST = ['Přišli jste o všechen nerafinovaný uran.', 'Přišli jste o všechen rafinovaný uran.', 'Přišli jste o celý dosavadní výzkum.'], HIT = ['váš důl', 'vaši rafinerii', 'vaši výzkumnou stanici'];
export const parts = (n) => (n ? `${n} ${n === 1 ? 'díl' : n < 5 ? 'díly' : 'dílů'} rafinovaného uranu` : 'žádný rafinovaný uran');
const turns3 = (n) => (n === 1 ? 'Poslední tah' : `Zbývají ${n} tahy`);
const flip = ([t, b, n, s, e, w]) => [t, b, s, n, w, e];
export const worldOri = (side, o) => (side ? flip(ORI[o]) : ORI[o]); // orientace z očí majitele → jak kostka stojí na stole
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
export const rounds = (t) => { const n = Math.ceil(t / 2); return `${n} ${n === 1 ? 'kolo' : n < 5 && n ? 'kola' : 'kol'}`; }; // t = celé tahy obou stran
export const plain = { // co znamená konec partie, očima vítěze a poraženého
  uder: ['Bomba dopadla na soupeře a zpátky žádná neletěla.', 'Bomba dopadla na vás a zpátky žádná neletěla.'],
  ustup: ['Soupeř před nabitým silem ustoupil.', 'Před nabitým silem jste ustoupili. Nic nedopadlo, ale soupeř dostal, co chtěl.'],
  maketa: ['Soupeř nabil maketu a vy jste neuhnuli.', 'Nabili jste maketu a soupeř neuhnul.'],
  vzdal: ['Soupeř se vzdal.', 'Vzdali jste se.'], cas: ['Soupeř už se nevrátil.', 'Vypršel vám čas.'], podvod: ['Soupeřovy zápisy nesouhlasí s tím, co hlásil.', 'Zápisy nesouhlasí s hlášením.'],
  mir: ['Nabito měli oba a nikdo neotočil klíčem.'], zanik: ['Klíčem otočili oba a vzlétly obě bomby. Není komu gratulovat.'],
  dohoda: ['Dohodli jste se na remíze.'], opakovani: ['Potřetí stejná pozice.'], klid: ['Padesát kol bez jediné krize.'],
};
const minus = (n) => String(n).replace('-', '−');
export const TITLE = { mir: 'Mír', zanik: 'Zánik', dohoda: 'Remíza', opakovani: 'Remíza', klid: 'Remíza' };
const HOLD = mv(0, 0, PASS), COARSE = matchMedia('(pointer: coarse)').matches;

export class Match {
  // r = podle kterých pravidel se hraje (5 = Civilní obrana místo druhého Sila, 6 = hotová bomba leží ve skladu, 7 = Silo ve vlastním sloupci, sabotáž, maketa partii nekončí, 8 = chycení se vracejí domů, Vůdce jde odzbrojit, Kontrarozvědčík stojí i na vlastní kostce, 9 = Skladiště místo Civilní obrany, konstrukce bomby a tichá noc jako směny, dva módy, 10 = mír 1 : 1 a bomba letí, jen když její majitel otočí klíčem, 11 = zánik -1 : -1), mix = hody ze začátku partie v náhodném módu, bomb = za kolik dílů je bomba; obojí se liší jen v uložených partiích
  // serie = { n, i, b, hry }: hraje se i-tá z n partií, b jsou body dosavadních partií podle toho, kdo teď vede Západ a Východ
  // opts: { mode: 'ai' | 'hot' | 'net', side, style, level, sites?, events?, notes?, link?, id?, title? }
  constructor(app, opts) {
    this.app = app; Object.assign(this, { mode: 'ai', side: 0, style: 'vyvazeny', level: 1, bomb: 4, r: opts.saved ? 4 : 11, mix: null, serie: null, sites: [null, null], events: [], notes: [{}, {}], id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, opts);
    if (this.side === 'los') this.side = Math.random() < 0.5 ? 0 : 1;
    if (this.nahoda && !this.mix) this.mix = roll14(); // náhodný mód
    if (this.link) this.serie = this.link.s.serie || null; if (typeof this.serie === 'number') this.serie = series(this.serie);
    this.at = new Map(); this.low = new Map(); /* kostky pod figurami */ this.uid = 0; this.R = old(this.bomb, this.r, this.mix); this.g = new Game([null, null], this.R); this.eye = [null, null]; /* co právě vidí Vůdce za oponou */ this.kn = [null, null]; this.sel = -1; this.look = this.mode === 'hot' ? null : this.side; this.yaw = this.mode === 'hot' ? 0 : this.side; this.spots = []; this.open = false; this.jobs = new Map();
    this.title ||= this.mode === 'ai' ? person(this.style).name : this.mode === 'hot' ? 'U jednoho stolu' : 'Na dálku';
  }
  get secret() { return !!this.serie && this.serie.i < this.serie.n - 1; } // co bylo v silech a trezorech, se ukáže až po poslední partii série
  men(v) { return this.mode === 'hot' || v === this.side; }                         // sedí za stranou v člověk u tohoto zařízení?
  eyes() { return this.open ? this.side : this.look; }                                // čí tajemství smí být vidět
  // ---------- začátek ----------
  async start() {
    const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode(this.mode); this.listen(); this.deal(); this.layout(); this.turnTable(this.yaw, 0); this.refresh();
    this.land(this.saved ? 0 : 760); await wait(this.app.reduced ? 0 : 120);
    if (this.link) { this.link.join(this); if (this.link.s.mod) { this.hud.say('Hází se kostkami.', 'ceka'); this.mix = await this.link.mix(); if (this.dead) return; this.R = old(this.bomb, this.r, this.mix); this.g = new Game([null, null], this.R); if (this.fast()) this.deal(); } }
    if (this.mix && !this.saved && !this.fast()) await this.scatter(); if (this.dead) return;
    if (!this.saved) {
      for (const v of [0, 1]) { if (this.sites[v]) continue; if (this.mode === 'ai' && v !== this.side) this.sites[v] = Brain.layout(v, Math.random, this.R); else if (this.men(v)) { if (this.mode === 'hot') await this.handover(v, 'Rozmístěte tajně své tři základny.'); this.sites[v] = (await this.choose(async () => ({ site: await this.setup(v) }))).site; if (this.dead) return; } }
      if (this.link) { this.hud.say('Čeká se, až se rozmístí i soupeř.', 'ceka'); await this.link.ready(); }
    }
    if (this.dead) return; this.g = new Game(this.sites, this.R); this.eye = [null, null]; this.known(); if (this.mode === 'ai') meet(this.style); if (this.serie) this.hud.line({ side: null, html: `SÉRIE ${this.serie.i + 1}/${this.serie.n}<br>Západ ${minus(this.serie.b[0])} : ${minus(this.serie.b[1])} Východ` }); this.replay(this.events.splice(0)); this.deal(); if (this.mode === 'hot') this.look = null; this.save(); this.refresh(); this.loop();
  }
  async scatter() { // náhodný mód začíná hodem všemi kostkami
    const T = this.app.table, S = this.app.sound, g = this.g; this.hud.say('Náhodný mód: hází se všemi kostkami.', 'pozor'); if (!this.app.reduced) { for (const [s, id] of this.at) if ((g.pos.b[s] & 7) === P) { const p = T.pieces.get(id); T.remove(id); T.put({ id, type: 'P', side: p.side, sq: s, ori: worldOri(p.side === 'b' ? 1 : 0, 0) }); } await wait(700); for (const d of [620, 700, 790]) setTimeout(() => S.play('kostka'), d); }
    await Promise.all([...this.at].filter(([s]) => (g.pos.b[s] & 7) === P).map(async ([s, id]) => { await wait(this.app.reduced ? 0 : (s & 7) * 45); if (!this.dead) await T.toss(id, worldOri(g.pos.b[s] >> 3, g.pos.o[s])); })); if (!this.dead && !this.app.reduced) await wait(350);
  }
  choose(fn) { return this.link ? this.link.decide(fn) : fn(); } // tajné rozhodnutí; na dálku se k němu ukládá sůl pro otisk
  fast() { return !!this.link?.behind(); }                        // po obnovení stránky se dohání uložená partie bez pohybu
  // Přílet ke stolu; štítky nad deskou se ukážou, až kamera stojí
  land(dur) { const h = $('#hra'); h.classList.add('leti'); return this.app.table.fly(null, this.app.reduced ? 0 : dur).then(() => { h.classList.remove('leti'); if (!this.dead) this.place(); }); }
  known() { for (const v of [0, 1]) if (this.men(v)) this.kn[v] = { bel: new Belief(v ^ 1, this.R, ease(v ^ 1, this.R)), notes: this.notes[v], visits: {} }; }
  replay(list) { for (const e of list) this.record(e, true); }
  // Jeden krok partie: provede ho v pravidlech, zapíše a poučí úsudek. Vrací veřejné hlášení.
  record(e, quiet = false) {
    const g = this.g; let rep = e.rep, b = null;
    if (e.build) { const [v, s] = e.build; if (g.sec[v]) g.rebuild(v, s); else g.wait[v] = -1; }
    else if (e.night) { rep = g.strike12(e.keys, e.rep || {}); }
    else {
      const t = e.m >> 6 & 63, me = g.turn; b = this.before(e.m); if (g.R.depot && b.obj >= 0) b.loss = lost(g.sec[me ^ 1], b.obj);
      e.by = me; rep = g.act(e.m, e.live, e.rep || {}, e.job ?? -1); for (const k of this.kn) if (k) k.bel.see(e.m, rep); const foe = this.kn[me ^ 1]; if (!g.ph) { const w = this.eye, c = this.eye = rep.count || [null, null]; b.saw = [0, 1].map((v) => (c[v] === null || c[v] === w[v] ? null : { n: c[v], was: w[v] })); for (const v of [0, 1]) if (this.kn[v]) { if (c[v] !== null) this.kn[v].count = { n: c[v], at: b.n, now: true }; else if (this.kn[v].count) this.kn[v].count.now = false; } } // saw = co se Vůdce strany právě dozvěděl
      if (b.t === P && inZone(me, t, g.R) && foe) (foe.visits[t] ||= []).push(JOB[g.pos.o[t]]);
    }
    if (b) { this.lastB = b; if (!b.forced) { if (!b.ph || this.last?.[0]?.b.me !== b.me) this.last = []; this.last.push({ e, b }); } } e.rep = rep; this.events.push(e); this.write(e, b); if (!quiet) this.save(); return { rep, b };
  }
  before(m) { // co o pohybu platí, než se provede
    const g = this.g, f = m & 63, t = m >> 6 & 63, k = m >> 12 & 15, me = g.turn, S = g.sec[me], E = g.sec[me ^ 1];
    return { me, n: (g.t >> 1) + 1, ph: g.ph, t: k === PASS ? 0 : g.pos.b[f] & 7, o: g.pos.o[f], cap: k !== 0 || (g.pos.b[t] & 7) === P ? 0 : g.pos.b[t] & 7, onto: k === 0 && (g.pos.b[t] & 7) === P, sab: k === 0 && (g.pos.b[t] & 7) === P && (g.pos.b[f] & 7) === Q, back: k === 0 && g.R.ramp && [Q, K].includes(g.pos.b[t] & 7) ? g.pos.home(g.pos.b[t] & 7, me ^ 1) : -1, grip: k === 0 && f !== t && !!g.pos.u[t], free: k === 0 && !!g.pos.u[f], /* onto = figura stoupla na kostku, sab = byl to cizí Špión, back = kam se vrací chycený, grip = chycen na kostce, free = z kostky slezl */ forced: g.frozen(), armed: [0, 1].flatMap((i) => g.loaded(i)), obj: E ? E.site.indexOf(t) : -1, had: S && { raw: S.raw, enr: stock(S, g.R), res: S.res, bomb: S.bomb || 0, st: [...S.st || [0, 0, 0]] }, hadE: E ? stock(E, g.R) : 0, fuse: !!g.fuse };
  }
  async loop() {
    while (!this.dead) {
      const g = this.g; if (g.over) return this.finish(); const t = g.turn;
      if (g.midnight) await this.midnight(); else if (g.wait[t] >= 0) await this.build(t); else await this.turn(t);
    }
  }
  pack() { return { mode: this.mode, side: this.side, style: this.style, level: this.level, bomb: this.bomb, r: this.r, mix: this.mix, sites: this.sites, events: this.events, notes: this.notes, id: this.id, title: this.title, serie: this.serie }; }
  save() { if (this.mode !== 'net' && !this.lesson && !this.g.over) store.set('partie4', this.pack()); this.link?.save(); }
  leave() { this.dead = true; this.hear?.abort(); this.worker?.terminate(); this.link?.close(); this.hud?.choice(null); $('#okno').hidden = true; $('#okno').classList.remove('se-listinou', 'odlozeno'); $('#predani').hidden = true; $('#predani').className = ''; $('#hra').replaceChildren(); const T = this.app.table; T.marks([]); T.red = 0; T.tubes = 1; T.minutes = 7; T.cam.yaw = 0; T.cam.pitch = 0.98; T.edge = undefined; T.setInset({ l: 0, r: 0, t: 0, b: 0 }); }

  // ---------- stůl ----------
  deal() { // postaví figury podle pozice
    const T = this.app.table, p = this.g.pos; T.board(this.g.R.lane); T.clear(); this.at.clear(); this.low.clear();
    for (let s = 0; s < 64; s++) if (p.b[s]) this.stand(s);
  }
  stand(s) { const p = this.g.pos, t = p.b[s] & 7, c = p.b[s] >> 3, id = 'f' + ++this.uid; if (p.u[s]) { const d = 'f' + ++this.uid; this.low.set(s, d); this.app.table.put({ id: d, type: 'P', side: p.owner(s) ? 'b' : 'w', sq: s, ori: worldOri(p.owner(s), p.u[s] - 1) }); } this.at.set(s, id); this.app.table.put({ id, type: LET[t], side: c ? 'b' : 'w', sq: s, up: !!p.u[s], ori: t === P ? worldOri(c, p.o[s]) : undefined, armed: t === R && !!p.o[s], empty: (t === B || t === C) && !!p.o[s], depot: t === C && this.g.R.depot }); return id; }
  check() { // po každém tahu: stojí na stole totéž co v pozici?
    const T = this.app.table, p = this.g.pos; let bad = T.pieces.size !== p.b.reduce((n, x, s) => n + (x ? 1 : 0) + (p.u[s] ? 1 : 0), 0);
    for (let s = 0; s < 64 && !bad; s++) { const q = this.at.has(s) && T.pieces.get(this.at.get(s)); bad = p.b[s] ? !q || q.sq !== s || q.type !== LET[p.b[s] & 7] || (q.side === 'b') !== p.b[s] > 7 || !!q.up !== !!p.u[s] || this.low.has(s) !== !!p.u[s] || (q.type === 'R' && !!q.open !== !!p.o[s]) || ((q.type === 'B' || q.type === 'C') && q.rocket === !!p.o[s]) : !!q; }
    if (bad) { this.fixed = (this.fixed || 0) + 1; this.deal(); }
  }
  layout() {
    const T = this.app.table, W = innerWidth, H = innerHeight, h = $('#hra'), n = this.narrow = W <= 1080, wide = n && W > H; h.classList.toggle('uzky', n); h.classList.toggle('lezato', wide);
    if (!n) T.setInset({ l: 296, r: 322, t: 76, b: 54 });
    else if (wide) { const w = Math.round(Math.min(W * 0.56, H * 1.2)); h.style.setProperty('--lev', w + 'px'); h.style.setProperty('--pod', '64px'); T.setInset({ l: 4, r: W - w + 4, t: 26, b: 26 }); }
    else { const top = 96, d = Math.round(Math.min(W * 0.99, H - top - 266)); h.style.setProperty('--lev', '0px'); h.style.setProperty('--pod', top + d + 26 + 'px'); T.setInset({ l: 3, r: 3, t: top + 6, b: H - top - d + 4 }); }
    T.edge = n ? 4.52 : undefined; T.cam.pitch = this.pitch(); T.fit(); T.need(); this.refresh();
  }
  pitch() { return this.narrow ? 1.2 : 0.98; }
  turnTable(v, dur = 700) { this.yaw = v; const T = this.app.table; return T.view({ yaw: v ? Math.PI : 0, pitch: this.pitch() }, dur).then(() => { if (!this.dead) this.place(); }); }
  place() { // vše, co visí nad deskou: štítky sil, nápovědy, mřížka pro klávesnici
    const T = this.app.table; T.VP = null; this.hud.tags(this.g, this.eyes(), (s) => this.tagAt(s), this.open); this.hud.tips(this.spots.map((x) => ({ ...x, ...T.screen(x.sq, 0.1) }))); this.spinner();
    const c = [[-4, 4], [4, 4], [-4, -4], [4, -4]].map(([x, z]) => T.screen(0, 0, [x, 0, z])), d = $('#deska'), x0 = Math.min(...c.map((p) => p.x)), y0 = Math.min(...c.map((p) => p.y)); d.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.max(...c.map((p) => p.x)) - x0}px;height:${Math.max(...c.map((p) => p.y)) - y0}px`;
  }
  tagAt(s) { const T = this.app.table, p = T.screen(0, 0, [(s & 7) - 3.5, 0, 3.5 - (s >> 3) + (this.yaw ? -0.5 : 0.5)]); return { x: Math.round(p.x), y: Math.round(p.y) }; } // štítek leží na přední hraně pole

  // Pohyb na stole; b = co platilo před ním. Ukázat ho jde i dřív, než se provede v pravidlech (this.shown), aby se práce vybírala až po něm
  async show(m, rep, b) {
    const done = this.shown === m; this.shown = undefined; if (!done) await this.move(m, b); if (this.dead) return; if (rep.saved !== undefined) { this.app.sound.play('poplach'); await this.app.table.save(this.at.get(rep.saved)); } if (this.dead) return;
    if (rep.roll !== undefined) { const s = m >> 6 & 63, up = this.low.has(s), d = up ? this.low.get(s) : this.at.get(s); setTimeout(() => this.app.sound.play('kostka'), this.app.reduced ? 0 : 700); await this.app.table.toss(d, worldOri(b.me ^ 1, rep.roll), up ? this.at.get(s) : null); if (this.dead) return; }
    if (rep.disarm) { this.app.sound.play('poplach'); for (const [s, id] of this.at) if (this.g.pos.b[s] === (B | (b.me ^ 1) << 3)) this.app.table.disarm(id); }
    if (!rep.fled && !(rep.disarm && b.armed.length)) return; this.app.sound.play('silo'); await Promise.all(b.armed.map((s) => this.app.table.arm(this.at.get(s), false, 420)));
  }
  way(d, me) { return [[0, me ? 1 : -1], [0, me ? -1 : 1], [me ? -1 : 1, 0], [me ? 1 : -1, 0]][d]; } // směr z očí majitele → směr na stole
  async move(m, b) {
    const T = this.app.table, S = this.app.sound, f = m & 63, t = m >> 6 & 63, k = m >> 12 & 15, id = this.at.get(f), dx = (t & 7) - (f & 7), dz = (f >> 3) - (t >> 3), D = this.app.reduced ? 0 : 1; if (k === PASS) return;
    this.spots = []; T.marks(this.own([{ sq: f, f: MARK.LAST }, { sq: t, f: MARK.LAST }])); this.hud.tips([]);
    if (k === STRIKE) { S.play('strela'); setTimeout(() => S.play('vybuch'), 850 * D); await T.strike(id, t); T.marks(this.own([{ sq: f, f: MARK.LAST }, { sq: t, f: MARK.LAST | MARK.BLAST }])); return; }
    if (k === LOAD) { S.play('silo'); if (!b.fuse) S.play('sirena', 0.7); await T.arm(id); return; }
    if (k === ARM) { S.play('tah'); await T.reload(id); return; }
    if (k === TURN) { let o = b.o; for (const d of spinPath(o, m >> 16)) { o = ROLL[o * 4 + d]; S.play('kostka'); await T.roll(id, t, this.way(d, b.me), worldOri(b.me, o), { dur: 380, hop: 0.42 }); if (this.dead || !T.pieces.has(id)) return; } return; }
    if (b.back >= 0) { // chycený letí domů a Kontrarozvědčík zůstane na jeho místě, třeba i na kostce
      const v = this.at.get(t), die = b.grip; this.at.delete(f); if (b.free) { this.at.set(f, this.low.get(f)); this.low.delete(f); } this.at.set(t, id); this.at.set(b.back, v); S.play('tah'); setTimeout(() => S.play('brani'), 300 * D); const go = T.slide(id, t, { up: die }); await wait(230 * D); await Promise.all([go, T.pieces.has(v) && T.slide(v, b.back, { hop: 0.9 })]); return; }
    if (b.grip) { // Kontrarozvědčík stáhne Špióna z kostky a vrátí se na své pole
      S.play('tah'); await T.slide(id, t, { up: true }); if (this.dead) return; S.play('brani'); T.remove(this.at.get(t)); this.at.set(t, this.low.get(t)); this.low.delete(t); await T.slide(id, f); return; }
    const out = b.onto ? null : this.at.get(t); if (b.onto) this.low.set(t, this.at.get(t)); this.at.delete(f); if (b.free) { this.at.set(f, this.low.get(f)); this.low.delete(f); } this.at.set(t, id); if (out) setTimeout(() => { S.play('brani'); T.remove(out); }, 300 * D); // chycený Špión z desky mizí nadobro
    if (b.t === P) {
      S.play('kostka'); const st = STEP[b.me], d = t - f, dir = [Math.sign(dx), Math.sign(dz)];
      if (Math.abs(dz) === 2) { const mid = ROLL[b.o * 4 + FWD]; S.play('kostka', 0.3); await T.roll2(id, f + st[FWD], t, dir, worldOri(b.me, mid), worldOri(b.me, ROLL2[b.o])); }
      else await T.roll(id, t, dir, worldOri(b.me, ROLL[b.o * 4 + (d === st[BACK] ? BACK : d === st[RIGHT] ? RIGHT : d === st[LEFT] ? LEFT : FWD)]));
    } else { S.play('tah'); await T.slide(id, t, { up: b.onto }); if (b.onto) S.play('kostka'); }
    if (this.dead) return; if ((b.t === B || b.t === C) && t >> 3 === (b.me ? 7 : 0)) { T.pieces.get(id).rocket = true; T.shadowDirty = true; } // doma se rampa nabije (a Civilní obrana ve starých partiích doplní zásoby)
  }

  // ---------- značky na desce ----------
  own(L = []) { // moje základny (po partii i cizí)
    for (const s of this.g.burnt) L.push({ sq: s, f: MARK.BLAST }); for (const v of [0, 1]) { const S = this.g.sec[v], mine = v === this.eyes(); if (S && (mine || this.open)) S.site.forEach((s, j) => { if (s >= 0) L.push({ sq: s, icon: MARK_ICON[j], ink: mine || this.mode === 'replay' ? 1 : 2, s: 1 }); }); } return L;
  }
  inRange(q, s) { const x = this.g.pos.b[s]; return this.g.reach(s, q, x >> 3); }
  marks() {
    const g = this.g, p = g.pos, L = [], last = [...this.events].reverse().find((e) => e.m !== HOLD), v = this.eyes(); this.spots = [];
    if (last && last.m >= 0) for (const s of [last.m & 63, last.m >> 6 & 63]) L.push({ sq: s, f: MARK.LAST }); this.own(L);
    if (g.fuse && !g.over) { const by = g.fuse.by, s0 = g.loaded(by)[0], k = p.k[by ^ 1]; if (s0 !== undefined) { for (let s = 0; s < 64; s++) if (this.inRange(s, s0)) L.push({ sq: s, f: MARK.LISTEN }); if (this.inRange(k, s0)) L.push({ sq: k, f: MARK.CHECK }); } } // řady, kam dosáhne nabité silo
    if (this.show_) for (const s of this.show_) L.push({ sq: s, f: MARK.SEL });
    if (this.hint) for (const s of this.hint) L.push({ sq: s, f: MARK.MOVE });
    if (this.point_ >= 0) L.push({ sq: this.point_, f: MARK.SEL }); if (this.cursor >= 0 && document.activeElement === $('#deska')) L.push({ sq: this.cursor, f: MARK.SEL });
    if (this.twist) { const s = this.twist.s, j = JOB[this.twist.o], S = g.sec[g.turn], at = S ? S.site.indexOf(s) : -1; L.push({ sq: s, f: MARK.SEL }); if (at === j) this.spots.push({ sq: s, ...this.can(S, j) }); }
    else if (this.sel >= 0 && this.give) {
      const s = this.sel, t = p.b[s] & 7, S = g.sec[g.turn]; L.push({ sq: s, f: MARK.SEL });
      for (const m of this.legal) { if ((m & 63) !== s || (m >> 12 & 15) !== 0) continue; const to = m >> 6 & 63, x = { sq: to, f: p.b[to] && p.b[to] >> 3 !== g.turn ? MARK.TAKE : MARK.MOVE };
        if (t === P) { p.make(m); const j = JOB[p.o[to]]; p.undo(); const at = S ? S.site.indexOf(to) : -1; Object.assign(x, { icon: MARK_ICON[j], ink: at < 0 ? 0 : 4 }); if (at === j) this.spots.push({ sq: to, ...this.can(S, j) }); }
        else if (t === Q && onHalf(g.turn ^ 1, to)) x.f |= MARK.LISTEN; else if (t === C && g.R.depot && S) { const n = S.site.filter((q, j) => q >= 0 && near(q, to) && S[HAVE[j]] > S.st[j]).length; if (n) { x.f |= MARK.LISTEN; this.spots.push({ sq: to, on: true, text: 'převezme zásoby' }); } } L.push(x); }
      for (const m of this.ord) if ((m & 63) === s && (m >> 12 & 15) === STRIKE) L.push({ sq: m >> 6 & 63, f: MARK.AIM });
      if (t === R && !g.fuse) { const k = p.k[g.turn ^ 1]; for (let q = 0; q < 64; q++) if (q !== s && this.inRange(q, s)) L.push({ sq: q, f: MARK.LISTEN }); if (this.inRange(k, s)) L.push({ sq: k, f: MARK.AIM }); }
      if (t === C && !g.R.depot && !p.o[s]) for (const q of [s, ...KJ[s]]) if (inZone(g.turn, q, g.R)) L.push({ sq: q, f: MARK.LISTEN });
      if (t === Q && !g.fuse && onHalf(g.turn ^ 1, s)) for (const q of KJ[s]) if (inZone(g.turn ^ 1, q, g.R)) L.push({ sq: q, f: MARK.LISTEN });
    }
    this.app.table.marks(L);
  }
  can(S, j) { const on = j === 0 || (j === 1 ? S.raw > 0 : S.res < this.g.R.res); return { on, text: on ? ['může těžit', 'může rafinovat', 'může bádat'][j] : j === 1 ? 'chybí uran' : 'výzkum je hotový' }; }
  refresh() { if (this.dead || !this.hud) return; const g = this.g, v = this.eyes(), T = this.app.table; T.minutes = g.midnight ? 0 : g.minutes(); T.red = g.fuse ? (g.fuse.left <= 1 ? 1 : 0.5) : 0; T.tubes = g.fuse ? 0.72 : 1; this.hud.clock(g); if (this.open) this.hud.both(g, this.side); else { this.hud.safe(g, v); this.paper(g, v); } this.hud.foe(v, this.open || v === null ? null : this.seen(v)); this.marks(); this.place(); this.status(); }
  seen(v) { const n = this.eye[v], c = this.kn[v]?.count; return n !== null && n !== undefined ? { n, now: true } : c ? { n: c.n, at: c.at } : null; } // kolik rafinovaného uranu vidí, nebo naposledy viděl můj Vůdce za oponou
  paper(g, v) { this.staff = store.get('stab', false); this.hud.intel(g, v, v === null ? null : this.kn[v]); }
  status() { // co se právě děje, jednou větou
    const g = this.g, h = this.hud; if (this.task || g.over || this.quietly || g.midnight || g.frozen()) return; const t = g.turn, n = g.fuse?.left;
    if (this.news) { h.say(this.news.text, this.news.tone); return; }
    if (this.men(t) && this.give) {
      const s = this.sel >= 0 ? g.pos.b[this.sel] & 7 : 0, o = this.sel >= 0 && g.pos.o[this.sel], who = this.mode === 'hot' ? SIDE[t] + ': ' : '', up = (x) => (who ? who + x[0].toLowerCase() + x.slice(1) : x);
      if (this.twist) h.say(LOOK[this.twist.o] === LOOK[g.pos.o[this.twist.s]] ? 'Takhle kostka stála.' : `Nahoře ${SIGN[JOB[this.twist.o]]}. Potvrzení stojí jeden pohyb.`);
      else if (s > P && !g.ph) h.say('Nejdřív se hýbe Lidem, figury přijdou na řadu potom.', 'pozor');
      else if (s === P) h.say(g.ph ? 'Druhým pohybem jde kostku jen otočit na místě.' : 'Táhněte na pole, nebo kostku otočte na místě.');
      else if (s === B) h.say(o ? (g.R.ramp && this.sel >> 3 === (t ? 7 : 0) ? 'Rampa je prázdná. Tady ji můžete nabít.' : 'Rampa je prázdná. Novou raketu dostane v první řadě.') : 'Rampa popojde po své půlce, nebo odpálí raketu na některé ze zaměřených polí.');
      else if (s === C) h.say(g.R.depot ? 'Skladiště převezme zásoby základen, u kterých zastaví. Raketa je v něm nenajde.' : o ? 'Zásoby už vydala. Nové dostane doma v první řadě.' : 'Civilní obrana zachrání zásoby základny, u které stojí, a uklidí spáleniště pod sebou.');
      else if (s === N) h.say(!g.R.ramp ? 'Kontrarozvědčík chytá cizího Špióna na vaší půlce. Nic jiného neumí.' : g.pos.u[this.sel] ? `Chrání kostku, která má nahoře ${['Těžbu', 'Rafinaci', 'Výzkum'][JOB[g.pos.u[this.sel] - 1]]}. Ta pracuje dál a hne se, až odskočí.` : 'Kontrarozvědčík na vaší půlce chytá Špióna i Vůdce a chrání kostku, na které stojí.');
      else if (s === Q) h.say(g.R.lane ? (g.pos.u[this.sel] ? 'Kostka pod Špiónem nepracuje a nehne se.' : 'Za oponou Špión slyší práci kolem sebe a na cizí kostku smí stoupnout.') : 'Za oponou Špión slyší práci na polích kolem sebe.');
      else if (s === R) h.say(o ? 'Silo je nabité, hýbat se nemůže.' : g.aims(this.sel, t) ? 'Cizí Vůdce je v dosahu, silo můžete nabít.' : g.R.lane ? 'Čím blíž k oponě, tím dál Silo dostřelí. Cizí Vůdce je mimo.' : 'Silo dostřelí čtyři řady před sebe. Cizí Vůdce je mimo.');
      else if (s === K) h.say(g.fuse ? 'Červené řady jsou v dosahu sila.' : g.R.ramp ? 'Za oponou Vůdce vidí soupeřův rafinovaný uran. Kontrarozvědčík ho tam ale může chytit.' : 'Dokud je Vůdce za oponou, vidí, kolik má soupeř rafinovaného uranu.');
      else if (g.fuse) h.say(up(`Krize! ${turns3(n)} do půlnoci. ${g.ph ? 'Teď figura.' : 'Nejdřív Lid.'}`), 'zle');
      else h.say(g.ph ? up('Teď jedna figura, nebo otočte kostku.') : up('Nejdřív pohněte Lidem, nebo některou kostku otočte.'));
    }
    else h.say((this.mode === 'ai' ? `${this.title} přemýšlí.` : 'Čeká se na soupeře.') + (g.fuse ? ` Do půlnoci ${n === 1 ? 'zbývá poslední tah' : `zbývají ${n} tahy`}.` : ''), 'ceka');
  }
  // Zpráva, která na tabuli chvíli zůstane, než ji vystřídá stav
  flash(text, tone = '', ms = 2600, loud = true) { if (!text) return; this.news = { text, tone }; this.hud.say(text, tone); if (loud) this.app.say(text); clearTimeout(this.newsT); this.newsT = setTimeout(() => { this.news = null; if (!this.dead) this.status(); }, ms); }

  // ---------- zápis a hlášení ----------
  write(e, b) {
    const h = this.hud, sg = (j) => svgIcon(JOBS[j]); if (!h || e.build) return;
    if (e.night) { const r = e.rep, d = (i) => (r.had[i] ? this.secret && !r.solo && !r.fire[i] ? 'klíč v klidu' : (r.live[i] ? 'bomba' : 'maketa') + (r.solo ? '' : e.keys[i] ? ', klíč otočen' : ', klíč v klidu') : 'prázdné'); h.line({ side: null, html: this.g.over?.kind === 'mir' && !this.open ? 'PŮLNOC<br>nikdo neotočil klíčem' : `PŮLNOC<br>Západ: ${d(0)}<br>Východ: ${d(1)}` }); return; }
    if (b.forced) return; const m = e.m, r = e.rep, f = m & 63, t = m >> 6 & 63, k = m >> 12 & 15, g = this.g, y = []; let x;
    if (k === STRIKE) { x = `R${name(f)} pálí ${name(t)}`; y.push(r.saved !== undefined ? 'zásah, zásoby zachráněny' : r.hit ? 'zásah' : 'vedle'); } else if (k === LOAD) x = `S${name(f)} nabito`; else if (k === ARM) x = `R${name(f)} nabita`; else if (k === TURN) x = `${name(f)} otočka ${sg(JOB[g.pos.o[t]])}`; else x = `${CZ[b.t]}${name(f)}–${name(t)}${b.t === P ? ' ' + sg(JOB[g.pos.o[t]]) : ''}`;
    if (r.roll !== undefined) y.push('hod ' + sg(JOB[r.roll])); if (b.cap) y.push(b.cap === K ? 'Vůdce chycen, odzbrojení' : 'Špión chycen'); if (b.sab) y.push('sabotáž'); for (const v of [0, 1]) if (b.saw?.[v]) y.push(`${SIDE[v]} ${b.saw[v].n ? 'vidí' : 'nevidí'} ${parts(b.saw[v].n)}`); if (r.heard) y.push('činnost'); if (r.clean !== undefined) y.push(`uklizeno ${name(r.clean)}`);
    h.line({ n: b.n, side: b.me, add: b.ph === 1, html: x + (y.length ? `<em>${y.join(', ')}</em>` : '') }); if (k === LOAD && !b.fuse) h.line({ side: null, html: `KRIZE<br>${SIDE[b.me ^ 1]} má tři tahy` }); if (r.fled) h.line({ side: null, html: 'Vůdce je z dosahu, krize pominula' }); if (r.disarm && b.armed.length) h.line({ side: null, html: 'Silo je prázdné, krize pominula' });
  }
  aloud(e, b) { // soupeřův pohyb slovy, pro čtečku obrazovky
    const m = e.m, k = m >> 12 & 15, f = name(m & 63), t = name(m >> 6 & 63), w = `${SIDE[b.me]}: `; if (k === STRIKE) return `${w}raketa z ${f} letí na ${t}${this.lastB === b && e.rep?.roll !== undefined ? ', kostka padla: ' + SIGN[JOB[e.rep.roll]].toLowerCase() : ''}`; if (k === ARM) return `${w}rampa na ${f} je znovu nabitá`; if (k === LOAD) return `${w}nabito Silo ${f}`; const top = b.t === P ? ', nahoře ' + SIGN[JOB[this.g.pos.o[m >> 6 & 63]]].toLowerCase() : ''; if (k === TURN) return `${w}Lid ${f} se otočil${top}`;
    return `${w}${WHO[b.t]} z ${f} na ${t}${b.cap ? (b.cap === K ? ', chytil Vůdce' : ', chytil Špióna') : b.sab ? ', sabotuje kostku' : ''}${top}`;
  }
  kept(S, j) { return j && S?.bomb ? ' Hotová bomba zůstala ve skladu.' : ''; } // zásah rafinerie ani stanice hotovou bombu nevezme
  tell(e, b) { // co z pohybu plyne pro toho, kdo se dívá; vrací [text, tón]
    const r = e.rep, v = this.eyes(), k = e.m >> 12 & 15, t = name(e.m >> 6 & 63), mine = v === b.me, g = this.g, S = g.sec[v], u = S ? stock(S, g.R) : 0, out = []; let tone = '';
    const work = mine && b.had && S && g.R.build; if (work && b.had.st && S.st.some((x, j) => x > b.had.st[j])) out.push(`Skladiště převzalo ${S.st.map((x, j) => (x > b.had.st[j] ? WHAT[j] : '')).filter(Boolean).join(' a ')}.`);
    if (b.cap === K) { out.push(mine ? `Kontrarozvědčík chytil cizího Vůdce! Soupeř přišel o všechny rakety i bomby.${b.armed.length ? ' Krize pominula.' : ''}` : `Kontrarozvědčík na ${t} vám chytil Vůdce. Přišli jste o všechny rakety i bomby.${b.armed.length ? ' Krize pominula.' : ''}`); tone = mine ? '' : 'zle'; }
    else if (b.cap) { out.push(b.back >= 0 ? (mine ? `Kontrarozvědčík chytil Špióna. Soupeř nasazuje nového na ${name(b.back)}.` : `Kontrarozvědčík na ${t} vám chytil Špióna. Nového nasazujete na ${name(b.back)}.`) : mine ? 'Kontrarozvědčík chytil cizího Špióna. Soupeř teď poslouchat nemá kým.' : `Kontrarozvědčík na ${t} vám chytil Špióna.`); tone = mine ? '' : 'zle'; }
    if (k === ARM) out.push(mine ? `Rampa na ${t} má novou raketu.` : `Soupeř nabil rampu na ${t}.`);
    if (b.free && !mine && b.t === Q) out.push(`Kostka na ${name(e.m & 63)} je zase volná.`); if (b.sab) { out.push(mine ? `Špión sabotuje kostku na ${t}. Dokud na ní stojí, nepracuje a nehne se.` : `Cizí Špión sabotuje vaši kostku na ${t}. Zbaví vás ho Kontrarozvědčík.`); tone = mine ? '' : 'zle'; }
    if (r.hit !== undefined) { const sv = r.saved !== undefined; if (mine) out.push(sv ? `Zásah! Na ${t} něco stálo, ale zásoby zachránila Civilní obrana.` : r.hit ? `Zásah! Na ${t} něco stálo.` : `Vedle. Na ${t} nic není.`); else if (r.hit) { out.push(`Raketa zasáhla ${HIT[b.obj] || 'základnu'} na ${t}. ${sv ? 'Zásoby zachránila Civilní obrana.' : b.loss || (LOST[b.obj] || '') + this.kept(S, b.obj)}`); tone = 'zle'; } else out.push(`Raketa dopadla na ${t}, vedle.`); if (r.roll !== undefined) out.push(`Kostka padla: ${SIGN[JOB[r.roll]].toLowerCase()}.`); }
    if (mine && b.had && S) { if (S.raw > b.had.raw) out.push('Důl vytěžil uran.'); if (u > b.had.enr && !r.fled) out.push(`Rafinerie dodala ${S.enr || g.R.enr}. díl.`); if (S.res > b.had.res) out.push(`Výzkum pokročil: ${S.res} ze ${g.R.res}.`); if (work) { if (b.ph && !b.forced && (e.job ?? -1) < 0) out.push('Tichá noc, nikdo nepracuje.'); if (e.job === 3) out.push('Konstrukce je hotová. Bomba čeká ve Skladišti.'); } else if (g.ready(v) && k !== LOAD && !r.fled && (g.R.forge ? S.bomb > b.had.bomb : u > b.had.enr || S.res > b.had.res)) out.push(g.R.forge ? 'Bomba je hotová a uran z rafinerie je v ní.' : 'Bomba je hotová!'); }
    if (v !== null && b.saw) { const a = b.saw[v], c = b.saw[v ^ 1]; if (a) { out.push(a.was === null ? `Vůdce je za oponou a vidí, že soupeř má ${parts(a.n)}.` : a.n > a.was ? `Vůdce vidí, že soupeři přibyl uran. Má ${parts(a.n)}.` : a.n ? `Vůdce vidí, že soupeři zbylo jen ${parts(a.n)}.` : 'Vůdce vidí, že soupeř už nemá žádný rafinovaný uran.'); tone = 'pozor'; } if (c && c.was === null) { out.push('Cizí Vůdce je za oponou a vidí, kolik máte rafinovaného uranu.'); tone = 'pozor'; } }
    if (r.clean !== undefined) out.push(mine ? `Spáleniště na ${name(r.clean)} je uklizené, můžete tu zase stavět.` : `Soupeř uklidil spáleniště na ${name(r.clean)}.`);
    if (r.heard) { out.push(mine ? 'Cizí Špión to zaslechl.' : 'Špión hlásí: kolem něj se pracuje.'); tone = 'pozor'; }
    if (k === LOAD) { out.push(b.fuse ? (mine ? 'Odpověděli jste vlastním silem. Odbíjí půlnoc.' : 'Soupeř odpověděl vlastním silem. Odbíjí půlnoc.') : mine ? 'Krize! Soupeř má tři tahy, vy čekáte.' : 'Soupeř nabil silo! Máte tři tahy.'); tone = mine ? 'pozor' : 'zle'; }
    if (r.fled) { out.push(mine ? 'Váš Vůdce je z dosahu a krize pominula.' : 'Soupeřův Vůdce utekl z dosahu a krize pominula.' + (S && u > b.hadE ? g.R.depot ? ' Bomba je zpátky ve Skladišti.' : ' Bomba je zpátky ve skladu.' : '')); tone = mine ? '' : 'pozor'; }
    return [out.join(' '), tone];
  }

  // ---------- tah ----------
  async turn(t) {
    const g = this.g; let c;
    if (g.frozen() && (this.men(t) || this.mode === 'ai')) c = this.link ? await this.choose(async () => ({ m: HOLD })) : { m: HOLD }; // kdo nabil, čeká
    else if (this.men(t)) { if (this.mode === 'hot' && this.look !== t) await this.handover(t); if (this.dead) return; c = await this.choose(() => this.input()); }
    else if (this.mode === 'ai') { this.refresh(); const t0 = performance.now(); c = await this.ask('move'); await wait(Math.max(0, (g.ph ? 420 : 650) - (performance.now() - t0))); }
    else { this.refresh(); c = await this.link.next(); }
    if (this.dead || g.over || !c || c.stop) return; if (c.yield) return this.yielded(t); await this.perform(c.m, c.live, c.given, c);
  }
  async yielded(v) { // ústup: soupeř dostane, co chce, a silo se zase zavře
    const g = this.g, by = v ^ 1, at = g.loaded(by), known = !!g.sec[by] && !this.secret, l = g.live(by); if (!g.canYield(v)) return; if (this.link && this.men(v)) this.link.retreat(); g.give(v); this.hud.line({ side: null, html: `${SIDE[v]} USTOUPIL${known ? `<br>v silu byla ${l ? 'bomba' : 'maketa'}` : ''}` }); if (this.fast()) return;
    this.quietly = true; this.app.sound.play('silo'); this.hud.say(`${this.men(v) && this.mode !== 'hot' ? 'Ustoupili jste.' : this.mode === 'hot' ? `${SIDE[v]} ustoupil.` : 'Soupeř ustoupil.'}${known ? ` V silu byla ${l ? 'bomba' : 'maketa'}.` : ''}`, 'pozor'); this.hud.clock(g); await Promise.all(at.map((s) => this.app.table.arm(this.at.get(s), false))); await wait(this.app.reduced ? 600 : 1700); this.quietly = false;
  }
  async perform(m, live = false, given = null, c = null) {
    if (this.link && !c?.from) given = await this.link.send(m, live, c?.job ?? -1); if (this.dead || this.g.over) return;
    const e = { m, live, rep: given || undefined, job: c?.job ?? -1 }, { rep, b } = this.record(e); if (this.link && c?.from) this.link.report(rep); if (this.fast()) { this.deal(); this.refresh(); return; } if (b.forced) { this.refresh(); return; } this.sel = -1; this.hud.choice(null); this.hud.clock(this.g); this.quietly = true;
    await this.show(m, rep, b); if (this.dead) return; this.check(); this.quietly = false; const [text, tone] = this.tell(e, b); this.news = null; if (!this.men(b.me)) this.app.say(this.aloud(e, b) + (text ? '. ' + text : '')); if (text) this.flash(text, tone, 3400, this.men(b.me)); if (text && e.job >= 0 && this.eyes() === b.me && !(this.R.build && this.mode === 'hot')) this.app.sound.play('prace'); else if (b.saw?.some(Boolean) || rep.heard || rep.hit !== undefined) this.app.sound.play('hlaseni'); if (this.g.fuse) this.app.sound.play('tik', 0.25);
    this.refresh(); if (this.mode === 'hot' && text && b.ph && !this.g.over) await wait(this.app.reduced ? 900 : 1500);
  }
  input() {
    const g = this.g; this.legal = g.chess(); this.ord = g.orders();
    return new Promise((ok) => { this.give = async (x) => { this.give = null; this.sel = -1; this.hud.choice(null); this.hud.spinner(null); if (this.twist) { this.twist = null; if (this.shown === undefined) this.deal(); } if (x.m !== undefined && g.ph) x.job = await this.shift(x.m); ok(x); }; this.refresh(); });
  }
  async shift(m) { // co se bude na konci tahu dít; ptá se vždy, i když pracovat nemá kdo, aby ani prodleva nic neprozradila (ve starých partiích jen když bylo z čeho vybírat), a až když figura dojede
    const g = this.g, v = g.turn, p = g.pos; if (!g.sec[v]) return -1; p.make(m); const L = g.jobs(v), near = L.filter((j) => j < 3 && g.spyNear(v ^ 1, g.sec[v].site[j])), why = g.R.build ? this.idle(v, L) : null; p.undo(); if (g.R.build ? this.lesson && !L.length : L.length < 2) return L[0] ?? -1;
    this.quietly = true; if (this.shown !== m) { this.hud.clock(g); await this.move(m, this.before(m)); if (this.dead || g.over) return -1; this.shown = m; } this.hud.say(near.length ? 'Kdo bude pracovat? Cizí Špión je na doslech.' : g.R.build ? 'Vyberte tajnou směnu. Tou váš tah končí.' : 'Kdo bude pracovat? Za tah jen jedna kostka.', near.length ? 'pozor' : ''); const j = await this.hud.shift(L, near, g.sec[v], why); this.quietly = false; return j;
  }
  idle(v, L) { // proč která směna nejde
    const g = this.g, S = g.sec[v], R0 = g.R; return [0, 1, 2, 3].map((j) => { if (L.includes(j)) return ''; if (j === 3) return S.enr < R0.enr ? `uran ${S.enr} ze ${R0.enr}` : `výzkum ${S.res} ze ${R0.res}`; if (S.site[j] < 0) return 'nestojí'; if (j === 1 && !S.raw) return 'chybí uran'; if (j === 2 && S.res >= R0.res) return 'je hotový'; const w = g.pos.works(v, S.site[j]); return w < 0 ? (g.pos.u[S.site[j]] ? 'sabotáž' : 'chybí Lid') : 'jiný znak'; });
  }
  // Otáčení na místě: šipky na klávesnici nebo přejetí prstu kostku převracejí jen na oko, tah stojí až potvrzení a zrušení ji vrátí, jak byla
  turnable() { return !!this.give && this.sel >= 0 && (this.g.pos.b[this.sel] & 7) === P && !this.g.frozen() && $('#okno').hidden; }
  turnKey(e) { // vrací true, když klávesa patřila kostce
    if (e.altKey || e.ctrlKey || e.metaKey) return false; const d = { ArrowUp: 0, ArrowDown: 1, ArrowRight: 2, ArrowLeft: 3 }[e.key];
    if (d !== undefined && this.turnable()) { e.preventDefault(); this.spin(d); return true; }
    if (e.key === 'Enter' && this.twist && !e.target.closest?.('button')) { e.preventDefault(); this.settle(); return true; } return false;
  }
  spinner() {
    const g = this.g, s = this.sel, T = this.app.table; if (!this.hud) return; if (s < 0 || !this.give || (g.pos.b[s] & 7) !== P || g.frozen()) return this.hud.spinner(null);
    const f = this.yaw ? -1 : 1, x = (s & 7) - 3.5, z = 3.5 - (s >> 3), at = (a, b, y = 0) => T.screen(0, 0, [x + f * a, y, z + f * b]); this.hud.spinner({ touch: this.touch, low: at(0, this.twist ? 1.1 : 0.56), top: at(0, -1.05, 0.2), on: !!this.twist, off: !this.twist || LOOK[this.twist.o] === LOOK[g.pos.o[s]] });
  }
  async spin(d) {
    if (!this.give || this.sel < 0) return; if (this.rolling) { this.then = d; return; } const s = this.sel, me = this.g.turn, id = this.at.get(s), n = ROLL[(this.twist?.o ?? this.g.pos.o[s]) * 4 + d]; this.twist = { s, o: n }; this.rolling = true; this.then = -1; this.app.sound.play('kostka'); this.marks(); this.place(); this.status(); this.app.say(`Nahoře ${SIGN[JOB[n]]}`);
    await this.app.table.roll(id, s, this.way(d, me), worldOri(me, n), { dur: 260, hop: 0.3 }); this.rolling = false; if (this.dead || !this.twist) return; const go = this.sealed; this.sealed = false; if (this.then >= 0) this.spin(this.then); else if (go) this.settle();
  }
  async untwist() {
    const t = this.twist, me = this.g.turn; if (!t || this.rolling) return; const id = this.at.get(t.s), T = this.app.table; let o = t.o; this.twist = null; this.rolling = true; this.marks(); this.place(); this.status();
    for (const d of spinPath(o, this.g.pos.o[t.s])) { o = ROLL[o * 4 + d]; this.app.sound.play('kostka'); await T.roll(id, t.s, this.way(d, me), worldOri(me, o), { dur: 200, hop: 0.2 }); if (this.dead || !T.pieces.has(id)) break; } this.rolling = false;
  }
  settle() { const t = this.twist; if (t && this.rolling) { this.sealed = true; return; } if (!t || LOOK[t.o] === LOOK[this.g.pos.o[t.s]]) return; this.give({ m: this.shown = mv(t.s, t.s, TURN, t.o) }); }
  pickSquare(s, drag) { // drag = figura byla na pole přetažená, takže je jasné, že se nevybírá jiná
    if (this.rolling || this.twist) return;
    if (s === null || s === undefined) { this.select(-1); return; } if (this.picker) { this.picker(s); return; } if (!this.give) { this.inspect(s); return; } const g = this.g, p = g.pos;
    if (this.sel >= 0 && s !== this.sel) { const a = this.legal.filter((m) => (m & 63) === this.sel && (m >> 6 & 63) === s), x = this.ord.find((m) => (m & 63) === this.sel && (m >> 6 & 63) === s && (m >> 12 & 15) === STRIKE); if (a.length || x) { this.decide(a, x, s, drag); return; } }
    if (p.b[s] && p.b[s] >> 3 === g.turn && s !== this.sel) this.select(s); else { const again = s === this.sel; this.select(-1); if (!again) this.inspect(s); }
  }
  // Kostka zblízka: cizí kostku, nebo svou mimo tah, jde vzít do ruky a prohlédnout
  inspect(s) {
    const p = this.g.pos, u = p.u[s], x = u ? P | p.owner(s) << 3 : p.b[s], T = this.app.table; this.hud.choice(null); if ((x & 7) !== P) return; const c = x >> 3, w = worldOri(c, u ? u - 1 : p.o[s]), [a, b, n, z, e, l] = w.map((i) => FACE_ORDER[i]);
    this.hud.die({ faces: this.yaw ? [a, b, n, z, l, e] : [a, b, z, n, e, l], text: `Nahoře <b>${SIGN[JOBS.indexOf(a)]}</b>, vpředu ${SIGN[JOBS.indexOf(n)]}, z boku ${SIGN[JOBS.indexOf(e)]}.` }, T.screen(s, 0.9));
  }
  aims(s) { return this.sel >= 0 && !!this.give && s !== this.sel && [...this.legal, ...this.ord].some((m) => (m & 63) === this.sel && (m >> 6 & 63) === s && (m >> 12 & 15) !== LOAD && (m >> 12 & 15) !== ARM && m !== HOLD); } // smí vybraná figura na pole s táhnout, nebo na něj vypálit? (i na vlastní figuru)
  select(s) {
    this.sel = s; this.news = null; this.hud.choice(null); if (s >= 0) this.app.sound.play('vyber'); this.marks(); this.place(); this.status(); if (s < 0 || !this.give) return;
    const m = this.ord.find((x) => (x & 63) === s && (x >> 12 & 15) === LOAD);
    if (m !== undefined) {
      const ok = this.g.ready(this.g.turn), T = this.app.table, q = (d) => T.screen(0, 0, [(s & 7) - 3.5, 0, 3.5 - (s >> 3) + (this.yaw ? -d : d)]), at = { ...q(-1.6), low: q(1.7) };
      this.hud.choice([{ t: 'Nabít bombu', pic: 'bomba', s: ok ? (this.g.R.forge ? 'čeká ve Skladišti' : `spotřebuje ${this.g.R.enr} díly uranu`) : 'ještě není hotová', cls: 'ostra', off: !ok, go: () => this.give({ m, live: true }) }, { t: 'Nabít maketu', pic: 'maketa', s: 'nestojí nic', go: () => this.give({ m, live: false }) }], at);
    }
    const a = this.ord.find((x) => (x & 63) === s && (x >> 12 & 15) === ARM); if (a !== undefined) this.hud.choice([{ t: 'Nabít rampu', pic: 'raketa', s: 'stojí pohyb figurou', go: () => this.give({ m: a }) }], this.app.table.screen(s, 0.6));
  }
  decide(a, x, s) {
    if (x) return this.hud.choice([{ t: `Odpálit na ${name(s)}`, pic: 'raketa', s: this.g.R.dice && this.g.pos.dieAt(s) ? 'zničí základnu a hodí kostkou' : 'zničí základnu, pokud tu je', cls: 'ostra', go: () => this.give({ m: x }) }], this.app.table.screen(s, 0.6));
    return this.give({ m: a[0] });
  }

  // ---------- rozmístění a přestavba ----------
  setup(v) {
    const g = this.g, Z = zone(v, g.R), E = ease(v, g.R), site = []; this.look = v; this.task = true;
    return new Promise((ok) => {
      const draw = () => {
        const j = site.length, full = j === 3; g.sec[v] = null; this.hint = full ? [] : Z.filter((s) => fits(site, s)); this.g.sec[v] = { site: [0, 1, 2].map((i) => site[i] ?? -1), raw: 0, enr: 0, res: 0, bomb: 0, st: [0, 0, 0], silo: {} };
        this.refresh(); this.hud.say(full ? this.lesson ? 'Základny jsou ukryté.' : 'Základny jsou ukryté. Můžeme začít?' : `Kam ukryjete ${OBJ4[j]}?`); this.hud.note(v, site, full ? E(site) : 0);
        this.hud.job([full && { k: 'spinac', t: this.lesson ? 'Hotovo' : 'Začít partii', go: done }, { k: 'obalka', t: 'Rozmístit za mě', go: () => { const a = [0, 1, 2].map(() => Brain.layout(v, Math.random, g.R)).sort((x, y) => E(x) - E(y)); site.splice(0, 3, ...a[0]); this.app.sound.play('klik'); draw(); } }, j > 0 && { k: 'guma', t: 'Znovu', go: () => { site.length = 0; draw(); } }]);
      };
      const done = () => { this.picker = null; this.hint = null; this.task = false; this.hud.job(null); this.app.sound.play('silo'); g.sec[v] = null; ok([...site]); };
      this.picker = (s) => { if (site.includes(s)) { site.splice(site.indexOf(s)); draw(); return; } if (site.length < 3 && this.hint.includes(s)) { site.push(s); this.app.sound.play('klik'); draw(); } else if (Z.includes(s) && site.length < 3) this.hud.say('Hned vedle jiné základny to nejde. Rohem se dotýkat mohou.', 'pozor'); }; draw();
    });
  }
  async build(v) { // po zásahu: tajná přestavba
    const g = this.g; if (!this.men(v)) { if (this.mode === 'ai') { const r = await this.ask('rebuild'); if (!this.dead && !g.over) this.record({ build: [v, r.sq] }); } else { await this.link.built(); if (!this.dead && !g.over) this.record({ build: [v, -1] }); } return; }
    if (this.mode === 'hot' && this.look !== v) await this.handover(v); if (this.dead) return; const S = g.sec[v], j = S.site.indexOf(-1), at = name(g.wait[v]); this.task = true; this.news = null; this.hint = g.freeSites(v); this.refresh(); if (!this.hint.length) { this.hint = null; this.task = false; if (this.link) { await this.choose(async () => ({ sq: -1 })); await this.link.rebuilt(-1); } this.record({ build: [v, -1] }); this.flash('Na celém pásmu už není kam stavět. Základna je pryč nadobro.', 'zle', 5000); return; }
    const B9 = this.g.R.depot && [...this.last || []].reverse().find((x) => x.b.loss)?.b.loss; this.hud.say(`Zasáhli vám ${OBJ4[j]} na ${at}. ${B9 || LOST[j] + this.kept(S, j)} Kde ${j ? 'ji' : 'ho'} postavíte znovu?`, 'zle'); const s = (await this.choose(() => new Promise((ok) => { this.picker = (x) => { if (this.hint.includes(x)) ok({ sq: x }); }; }))).sq;
    this.picker = null; this.hint = null; this.task = false; if (this.link) await this.link.rebuilt(s); this.app.sound.play('silo'); this.record({ build: [v, s] }); this.refresh();
  }

  // ---------- předání u jednoho stolu ----------
  async handover(v, text = '') {
    const c = $('#predani'), S = this.app.sound; this.sel = -1; c.dataset.kdo = v; c.innerHTML = `<div class="krid"><i></i></div><div class="krid"><i></i></div><div class="pas"><h2>${SIDE[v]}</h2><p>${text || 'Předejte zařízení. Tajný list uvidí jen ten, kdo dveře otevře.'}</p><button class="tlac cervene">Otevřít dveře</button></div>`; c.hidden = false; void c.offsetWidth; c.classList.add('zavreno'); S.play('silo'); await wait(this.app.reduced ? 0 : 520); if (this.dead) return;
    this.look = null; this.news = null; clearTimeout(this.newsT); this.turnTable(v, 0); this.refresh(); $('button', c).focus({ preventScroll: true }); await new Promise((r) => { $('button', c).onclick = r; }); if (this.dead) return;
    this.look = v; const L = this.last || []; this.refresh(); c.classList.remove('zavreno'); S.play('silo'); await wait(this.app.reduced ? 0 : 480); c.hidden = true;
    const T = L.filter((x) => x.b.me !== v).map((x) => this.tell(x.e, x.b)).filter((x) => x[0]); if (T.length) this.flash(T.map((x) => x[0]).join(' '), T.find((x) => x[1] === 'zle')?.[1] || T.at(-1)[1], 4600);
  }

  // ---------- počítač ----------
  ask(kind) {
    const v = this.side ^ 1, events = this.events.map((e) => (e.build ? { build: [e.build[0], e.build[0] === v ? e.build[1] : -1] } : e.night ? { night: true, rep: e.rep } : { m: e.m, rep: e.rep, live: e.by === v ? e.live : undefined, job: e.by === v ? e.job : undefined }));
    if (!this.worker) { this.worker = new Worker(new URL('./ai.worker.js?v=16', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.(data); this.jobs.delete(data.id); }; this.worker.onerror = (e) => { console.error('Soupeř', e.message); this.worker = null; for (const [, ok] of this.jobs) ok(this.fallback(kind)); this.jobs.clear(); }; }
    return new Promise((ok) => { const id = ++this.uid; this.jobs.set(id, ok); this.worker.postMessage({ id, side: v, style: this.style, level: this.level, site: this.sites[v], rules: this.R, events, ask: kind }); });
  }
  fallback(kind) { const g = this.g; if (kind === 'midnight') return { turn: false, live: g.live(this.side ^ 1) }; if (kind === 'rebuild') return { sq: g.freeSites(this.side ^ 1)[0] }; const l = g.chess(); return { m: l[Math.floor(Math.random() * l.length)], live: false, job: -1 }; }

  // ---------- půlnoc ----------
  async midnight() {
    const g = this.g, S = this.app.sound; this.news = null; this.sel = -1; this.refresh(); this.hud.say('Půlnoc.', 'zle'); S.play('pulnoc'); await wait(this.app.reduced ? 0 : 900); if (this.dead) return; let keys = [false, false], given = null;
    const has = [0, 1].map((i) => g.loaded(i).length > 0), two = has[0] && has[1]; // klíčem se otáčí, jen když mají nabito oba; osamocené silo se prostě otevře
    if (this.mode === 'ai') { if (two) { const v = this.side, a = await this.ask('midnight'); if (this.dead || g.over) return; keys[v ^ 1] = !!a.turn; keys[v] = await this.key(v, telegram(this.style, a, true)); } }
    else if (this.mode === 'hot') { if (two) for (const v of [0, 1]) { await this.handover(v, 'Rozhodněte se u klíče. Soupeř se dozví až výsledek.'); if (this.dead) return; keys[v] = await this.key(v); } }
    else { keys[this.side] = (await this.choose(async () => ({ key: two && await this.key(this.side) }))).key; if (this.dead) return; if (two) this.hud.say('Čeká se na soupeřovo rozhodnutí.', 'ceka'); given = await this.link.keys(keys[this.side]); if (!given) return; keys = given.keys; } if (this.dead || g.over) return;
    const at = [0, 1].map((i) => g.loaded(i)); if (this.mode === 'hot') this.look = null; const e = { night: true, keys, rep: given ? given.rep : undefined }, { rep } = this.record(e); this.quietly = true; this.hud.clock({ fuse: { left: 0 }, midnight: true, minutes: () => 0 });
    const T = this.app.table, say = (i) => this.secret && !keys[i] ? `${SIDE[i]} klíč nechal být` : `${SIDE[i]} měl ${rep.live[i] ? 'bombu' : 'maketu'} a klíč${keys[i] ? 'em otočil' : ' nechal být'}`; this.hud.say(g.over?.kind === 'mir' ? 'Nikdo neotočil klíčem. Sila zůstávají zavřená.' : two ? `${say(0)}. ${say(1)}.` : `Silo se otevírá. Je v něm ${rep.live[has[0] ? 0 : 1] ? 'bomba' : 'maketa'}.`, rep.fire[0] || rep.fire[1] ? 'zle' : 'pozor'); await wait(this.app.reduced ? 1200 : 2300); if (this.dead) return; const kind = g.over?.kind;
    const fly = async (i) => { const id = this.at.get(at[i][0]); if (!id) return; S.play('start'); await T.launch(id); };
    if (rep.fire[0] || rep.fire[1]) {
      S.play('sirena'); const a = rep.fire[0] ? 0 : 1; if (rep.fire[0] && rep.fire[1]) await Promise.all([fly(0), fly(1)]); else { await fly(a); if (kind === 'zanik') { this.hud.say(`${SIDE[a ^ 1]} odpovídá.`, 'zle'); await fly(a ^ 1); } } if (this.dead) return;
      const hit = kind === 'zanik' ? [0, 1] : [a ^ 1]; await Promise.all(hit.map((i) => T.incoming(g.pos.k[i]))); S.play('vybuch'); const z = $('#zablesk'); if (!this.app.reduced) await z.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' }).finished;
    } else if (kind !== 'mir') { S.play('silo'); await Promise.all(at.flat().map((s) => T.arm(this.at.get(s), false))); }
    this.quietly = false; if (!g.over) { this.check(); const v = this.eyes(), by = has[0] ? 0 : 1; this.flash(v === null ? 'V silu byla maketa. Hraje se dál.' : v === by ? 'Soupeř neuhnul a maketu prokoukl. Hraje se dál.' : 'Byla to jen maketa. Hraje se dál.', 'pozor', 4200); } this.refresh(); // po konci zůstanou sila na stole tak, jak je půlnoc nechala
  }
  key(v, note = '') { // rozhodnutí u klíče: nabito mají oba
    const g = this.g, live = g.live(v), bel = this.kn[v].bel, help = store.get('stab', false); return this.hud.keys({ live, guess: help ? word(bel.pLive()) : '', from: this.title, note });
  }

  // ---------- konec ----------
  async finish() {
    if (this.shown !== undefined || this.twist) { this.shown = undefined; this.twist = null; this.deal(); } this.hud.spinner(null); const v = this.mode === 'hot' ? null : this.side; if (this.mode !== 'net') store.del('partie4'); this.hud.job(null); if (this.link) { this.task = true; this.hud.say('Partie skončila. Odtajňují se oba trezory.', 'ceka'); await this.link.reveal(); this.link.over(); if (this.dead) return; } const g = this.g; this.open = !this.secret; if (this.mode === 'hot') this.side = this.yaw;
    const s = g.over.score, win = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1, kind = g.over.kind, S = this.app.sound; S.play(win === null ? (kind === 'mir' ? 'mir' : 'prohra') : v === null || win === v ? 'vyhra' : 'prohra'); this.task = true; this.refresh();
    const head = TITLE[kind] || (v === null ? `${SIDE[win]} vítězí` : win === v ? 'Vítězství' : 'Porážka'), why = plain[kind][win !== null && v !== null && win !== v ? 1 : 0] || plain[kind][0]; this.hud.say(`${head}. ${why}`, win !== null && v !== null && win !== v ? 'zle' : '');
    if (!this.lesson && g.sec[0] && g.sec[1]) { this.stored = { id: this.id, date: Date.now(), mode: this.mode, style: this.style, level: this.level, bomb: this.bomb, r: this.r, mix: this.mix, side: this.side, title: this.title, sites: this.sites, events: this.events, over: g.over, ply: g.t }; if (!this.serie) store.archive.add(this.stored); } if (this.lesson) return this.lesson.end?.(g.over);
    const ser = this.serie && await this.count(s); // zapsat dřív, než někdo zavře okno
    await wait(this.app.reduced ? 0 : 1100); if (this.dead) return;
    const me = v ?? (win ?? 0), prize = this.mode === 'ai' && (win === v && win !== null || kind === 'mir') && award(this.style, this.level);
    const r = await listina(this.app, this.hud, { kind, win, me, foe: this.mode === 'ai' ? this.title : this.mode === 'net' ? 'velitel druhého krytu' : '', score: s, why, no: store.archive.list().length, after: this.after() + (this.link && kind !== 'podvod' ? (this.link.checked ? ' Hlášení obou stran souhlasí se zápisem.' : ' Soupeř svůj list neodkryl, takže jeho hlášení nešlo ověřit.') : ''), again: ser ? !!ser.next : this.mode !== 'net', serie: ser, secret: this.secret, record: !!this.stored && !this.secret, prize });
    if (r === 'znovu' && ser) this.app.play(this.link ? { mode: 'net', side: ser.next.side, link: new Wire(ser.next), title: this.title } : ser.next); else if (r === 'znovu') this.app.play({ mode: this.mode, side: this.mode === 'ai' ? this.side ^ 1 : 0, style: this.style, level: this.level, nahoda: !!this.mix }); else if (r === 'archiv') this.app.replay(this.stored); else if (r === 'kryt') this.app.home();
  }
  async count(score) { // body do série; vrátí, co se o ní napíše na listinu, a nastavení další partie
    const S = this.serie, b = S.b.map((x, i) => x + score[i]), last = !this.secret, hry = [...S.hry, ...(this.stored ? [this.stored] : [])], w = b[0] === b[1] ? null : b[0] > b[1] ? 0 : 1, hot = this.mode === 'hot', v = this.side;
    const sum = hot ? `hráč Západu ${minus(b[0])}, hráč Východu ${minus(b[1])}` : `vy ${minus(b[v])}, ${this.mode === 'ai' ? this.title : 'soupeř'} ${minus(b[v ^ 1])}`; let next = null;
    if (last) for (const h of hry) store.archive.add(h); else { const serie = { n: S.n, i: S.i + 1, b: [b[1], b[0]], hry }; if (this.link) next = await this.link.next_(serie); else store.set('partie4', next = { mode: this.mode, side: hot ? 0 : v ^ 1, style: this.style, level: this.level, nahoda: !!this.mix, title: this.title, serie, nova: true }); }
    return { next, text: last ? `Po ${S.n} partiích: ${sum}. ${w === null ? 'Série skončila nerozhodně.' : hot ? `Sérii vyhrál hráč ${w ? 'Východu' : 'Západu'}.` : w === v ? 'Sérii jste vyhráli.' : 'Sérii jste prohráli.'}` : `Po ${S.i + 1}. partii ze ${S.n}: ${sum}. Na další si vyměníte strany.` };
  }
  after() { // co se po odtajnění ukáže jako první
    const g = this.g, L = this.events.filter((e) => e.m !== undefined && (e.m >> 12 & 15) === LOAD); if (this.secret) return `Partie trvala ${rounds(g.t)}. Trezory a Sila se odtajní až po celé sérii.`; const n = L.filter((e) => e.live).length, z = L.length - n; if (!L.length) return `Partie trvala ${rounds(g.t)} a nikdo nenabil jediné Silo.`;
    return `Partie trvala ${rounds(g.t)}. Sila se nabíjela ${L.length === 1 ? 'jednou' : L.length + '×'}${n && z ? ':' : ''} ${!z ? 'bombou' : !n ? 'jen maketou' : `${n}× bombou a ${z}× maketou`}.`;
  }

  // ---------- povely z pultu a ovládání ----------
  async command(a) {
    const g = this.g; this.app.sound.play('klik');
    if (a === 'odejit') return this.lesson ? this.app.go('vycvik') : this.mode === 'replay' ? this.app.go('archiv') : this.app.home(); if (a === 'zvuk') { this.app.sound.all(!this.app.sound.on); return this.hud.mode(this.mode); }
    if (g.over || this.task || !this.events) return; const v = this.mode === 'hot' ? g.turn : this.side;
    if (a === 'ustoupit') { if (!this.give || !g.canYield(v)) return this.flash('Ustoupit můžete, až budete na tahu.', 'pozor'); if (await this.hud.form('Ustoupit?', 'Zavoláte na druhou stranu, že ustupujete. Bomba nespadne a partie skončí 2 : 1 pro soupeře.', ['Ustoupit', 'Ještě počkat'], 'telefon') === '1' && this.give && g.canYield(v)) this.give({ yield: true }); return; }
    if (a === 'vzdat') { if (await this.hud.form('Vzdát se?', `Partie skončí 3 : 0 pro soupeře${this.secret ? '' : ' a oba trezory se odtajní'}.`, ['Vzdát se', 'Hrát dál'], 'vlajka') !== '1' || g.over || this.dead) return; this.link?.resign(); g.end('vzdal', v ^ 1); this.stop(); }
    if (a === 'remiza') {
      if (this.mode === 'ai') { const ok = !g.fuse && g.t >= 24 && this.calm(); if (ok) { g.end('dohoda'); this.stop(); } else this.flash(g.fuse ? 'O remíze se během krize nejedná.' : `${this.title} remízu odmítá.`, 'pozor'); return; }
      if (this.mode === 'net') { this.link.offer(); this.flash('Návrh remízy odeslán.'); return; } if (g.fuse) return this.flash('O remíze se během krize nejedná.', 'pozor');
      if (await this.hud.form('Remíza?', `${SIDE[v]} navrhuje remízu. Souhlasí i ${SIDE[v ^ 1]}?`, ['Souhlasí oba', 'Hrát dál'], 'telefon') === '1' && !g.over && !this.dead) { g.end('dohoda'); this.stop(); }
    }
  }
  calm() { const a = this.side ^ 1, g = this.g, d = (v) => { const S = g.sec[v]; return S ? stock(S, g.R) + S.res + S.raw / 2 : 0; }; return !g.ready(a) && d(a) <= d(this.side) + 1; } // počítač přijme remízu, jen když ve zbrojení nevede
  stop() { // partie skončila mimo pořadí: pustí všechno, na co se zrovna čeká
    if (this.give) this.give({ stop: true }); if (!this.g.over) return; for (const [, ok] of this.jobs) ok(null); this.jobs.clear(); this.hud.shut(); this.link?.wake();
  }
  pencil(s) { const v = this.eyes(); if (v === null || this.open) return; const n = this.notes[v]; n[s] = ((n[s] || 0) + 1) % 6; if (!n[s]) delete n[s]; this.app.sound.play('vyber'); this.hud.intel(this.g, v, this.kn[v]); this.save(); }
  point(s) { if (this.point_ === s) return; this.point_ = s; this.marks(); }
  listen() {
    const cv = $('#stul'), T = this.app.table, d = $('#deska'); this.hear = new AbortController(); const o = { signal: this.hear.signal }; let down = -1, had = false, kept = '', swipe = null; this.touch ??= COARSE; // swipe = odkud prst přejíždí, aby otočil kostku
    const at = (e) => { const r = cv.getBoundingClientRect(); return T.pick(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', (e) => { if (e.button || !this.hud) return; const s = at(e); this.touch = e.pointerType !== 'mouse'; swipe = null; if (this.twist) { down = -1; if (this.touch) swipe = [e.clientX, e.clientY, s]; else if (s !== this.twist.s) this.untwist(); return; } if (this.rolling) { down = -1; return; } if (this.touch && this.turnable() && !(s !== null && s !== this.sel && this.g.pos.b[s] && this.g.pos.b[s] >> 3 === this.g.turn && !this.aims(s))) swipe = [e.clientX, e.clientY]; $('#hra').classList.add('drzi'); down = s; had = s !== null && s === this.sel; if (this.give && s !== null && !had && this.g.pos.b[s] && this.g.pos.b[s] >> 3 === this.g.turn && !this.aims(s)) this.select(s); }, o);
    cv.addEventListener('pointerup', (e) => { if (e.button) return; const s = at(e), w = swipe; swipe = null; if (w === true) return; if (w && this.twist) { if (w[2] !== this.twist.s) this.untwist(); return; } if (s === down) { if (s === this.sel && !had) return; this.pickSquare(s); } else if (s !== null && this.give && down !== null && this.sel !== down && this.g.pos.b[down] && this.g.pos.b[down] >> 3 === this.g.turn) { this.select(down); if (this.aims(s)) this.pickSquare(s, true); } else if (s !== null && this.sel === down && this.sel >= 0) this.pickSquare(s, true); }, o);
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => $('#hra').classList.remove('drzi'), o);
    cv.addEventListener('pointermove', (e) => { if (!Array.isArray(swipe) || e.pointerType === 'mouse') return; const x = e.clientX - swipe[0], y = e.clientY - swipe[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 24 || !this.turnable()) return; swipe = true; down = -1; this.spin(Math.abs(x) > Math.abs(y) ? (x > 0 ? 2 : 3) : y < 0 ? 0 : 1); }, o);
    cv.addEventListener('pointercancel', () => { swipe = null; down = -1; }, o);
    cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const s = at(e), g = this.g, c = s !== null && (this.picker ? this.hint?.includes(s) : this.give && (this.g.pos.b[s] && g.pos.b[s] >> 3 === g.turn || this.sel >= 0 && [...this.legal, ...this.ord].some((m) => (m & 63) === this.sel && (m >> 6 & 63) === s))) ? 'pointer' : ''; if (c !== kept) { kept = c; cv.style.cursor = c; } }, o);
    d.hidden = false; d.tabIndex = 0; this.cursor = this.side && this.mode !== 'hot' ? 52 : 12;
    d.addEventListener('keydown', (e) => { if ((e.shiftKey || this.twist) && this.turnKey(e)) return; const w = { ArrowUp: 8, ArrowDown: -8, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (w) { e.preventDefault(); const q = this.yaw ? -w : w, f = this.cursor & 7; if (Math.abs(q) === 1 && (f + q < 0 || f + q > 7)) return; const n = this.cursor + q; if (n >= 0 && n < 64) this.cursor = n; const x = this.g.pos.b[this.cursor]; this.app.say(`${name(this.cursor)} ${x ? WHO[x & 7] + ' ' + SIDE2[x >> 3] : 'prázdné'}${(x & 7) === P ? ', nahoře ' + SIGN[JOB[this.g.pos.o[this.cursor]]].toLowerCase() : ''}`); this.marks(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pickSquare(this.cursor); } else if (e.key === 'Escape') { if (this.twist) this.untwist(); else this.select(-1); } }, o);
    d.addEventListener('focus', () => this.marks(), o); d.addEventListener('blur', () => this.marks(), o); addEventListener('keydown', (e) => { if (e.target === d || this.turnKey(e) || e.key !== 'Escape') return; if (this.twist) this.untwist(); else if (this.sel >= 0) this.select(-1); }, o);
  }
}
