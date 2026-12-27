// Řízení partie: kdo je na tahu, co smí kdo vidět, co se odehraje na stole a co se napíše na pultu.
import { P, N, B, R, Q, K, ORI, ROLL, ROLL2, STEP, FWD, BACK, RIGHT, LEFT, JOB, KJ, CASTLE, PROMO, STRIKE, LOAD, Pos, name } from './pos.js?v=3';
import { Game, RULES, zone, inZone, corners, near, fits } from './game.js?v=3';
import { Belief } from './belief.js?v=3';
import { Brain, tempi, dice } from './ai.js?v=3';
import { MARK } from './table.js?v=3';
import { MARK_ICON, JOBS, svgIcon } from './icons.js?v=3';
import { Hud, SIDE, SIDE2, OBJ, OBJ4, SIGN, word } from './hud.js?v=3';
import { person, telegram } from './people.js?v=3';
import * as store from './store.js?v=3';

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LET = ' PNBRQK', CZ = ['', '', 'J', 'S', 'V', 'D', 'K'], WHO = ['', 'kostka', 'jezdec', 'střelec', 'věž', 'dáma', 'král'], WHO4 = ['', 'kostku', 'jezdce', 'střelce', 'věž', 'dámu', 'krále'];
const flip = ([t, b, n, s, e, w]) => [t, b, s, n, w, e];
export const worldOri = (side, o) => (side ? flip(ORI[o]) : ORI[o]); // orientace z očí majitele → jak kostka stojí na stole
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const START = Pos.start(), DICE0 = [dice(START, 0), dice(START, 1)];
const ease = (side) => (site) => tempi(DICE0[side], side, { site, raw: 0, enr: 0, res: 0 }, RULES);
export const rounds = (ply) => { const n = Math.ceil(ply / 2); return `${n} ${n === 1 ? 'kolo' : n < 5 && n ? 'kola' : 'kol'}`; };
export const plain = { // co znamená konec partie, očima vítěze a poraženého
  mat: ['Mat. Král nemá kam ustoupit a jeho silo mlčí.', 'Mat. Váš král nemá kam ustoupit.'], uder: ['Raketa dopadla a odpověď nepřišla.', 'Raketa dopadla a vy jste neměli čím odpovědět.'],
  vzdal: ['Soupeř se vzdal.', 'Vzdali jste se.'], cas: ['Soupeř už se nevrátil.', 'Vypršel vám čas.'], podvod: ['Soupeřovy zápisy nesouhlasí s tím, co hlásil.', 'Zápisy nesouhlasí s hlášením.'],
  mir: ['O půlnoci stály proti sobě dvě ostré hlavice a nikdo neotočil klíčem.'], zanik: ['Vzlétly obě rakety. Není komu gratulovat.'], ruka: ['Král padl, ale jeho silo odpovědělo samo. Zapůsobila mrtvá ruka.'],
  pat: ['Pat. Na tahu už není co dělat.'], dohoda: ['Dohodli jste se na remíze.'], opakovani: ['Potřetí stejná pozice.'], material: ['Padesát kol nikdo nic nesebral.'],
};
export const TITLE = { mir: 'Společné vítězství', zanik: 'Zánik', ruka: 'Zánik', pat: 'Remíza', dohoda: 'Remíza', opakovani: 'Remíza', material: 'Remíza' };
const half = (x) => String(x).replace('0.5', '½');

export class Match {
  // opts: { mode: 'ai' | 'hot' | 'net', side, style, level, sites?, events?, notes?, link?, id?, title? }
  constructor(app, opts) {
    this.app = app; Object.assign(this, { mode: 'ai', side: 0, style: 'vyvazeny', level: 1, sites: [null, null], events: [], notes: [{}, {}], id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, opts);
    if (this.side === 'los') this.side = Math.random() < 0.5 ? 0 : 1;
    this.at = new Map(); this.uid = 0; this.g = new Game([null, null]); this.kn = [null, null]; this.sel = -1; this.look = this.mode === 'hot' ? null : this.side; this.yaw = this.mode === 'hot' ? 0 : this.side; this.top = store.get('shora', false); this.seeN = [null, null]; this.spots = []; this.open = false; this.jobs = new Map();
    this.title ||= this.mode === 'ai' ? person(this.style).name : this.mode === 'hot' ? 'U jednoho stolu' : 'Na dálku';
  }
  men(v) { return this.mode === 'hot' || v === this.side; }                         // sedí za stranou v člověk u tohoto zařízení?
  eyes() { return this.open ? this.side : this.look; }                                // čí tajemství smí být vidět
  // ---------- začátek ----------
  async start() {
    const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode(this.mode); this.listen(); this.deal(); this.layout(); this.turnTable(this.yaw, 0); this.refresh();
    this.land(this.saved ? 0 : 760); await wait(this.app.reduced ? 0 : 120);
    if (this.link) this.link.join(this);
    if (!this.saved) {
      for (const v of [0, 1]) { if (this.sites[v]) continue; if (this.mode === 'ai' && v !== this.side) this.sites[v] = Brain.layout(v); else if (this.men(v)) { if (this.mode === 'hot') await this.handover(v, 'Rozmístěte tajně své tři objekty.'); this.sites[v] = (await this.choose(async () => ({ site: await this.setup(v) }))).site; if (this.dead) return; } }
      if (this.link) { this.hud.say('Čeká se, až se rozmístí i soupeř.', 'ceka'); await this.link.ready(); }
    }
    if (this.dead) return; this.g = new Game(this.sites); this.known(); this.replay(this.events.splice(0)); this.deal(); if (this.mode === 'hot') this.look = null; this.save(); this.refresh(); this.loop();
  }
  choose(fn) { return this.link ? this.link.decide(fn) : fn(); } // tajné rozhodnutí; na dálku se k němu ukládá sůl pro otisk
  fast() { return !!this.link?.behind(); }                        // po obnovení stránky se dohání uložená partie bez pohybu
  // Přílet ke stolu; štítky nad deskou se ukážou, až kamera stojí
  land(dur) { const h = $('#hra'); h.classList.add('leti'); return this.app.table.fly(null, this.app.reduced ? 0 : dur).then(() => { h.classList.remove('leti'); if (!this.dead) this.place(); }); }
  known() { for (const v of [0, 1]) if (this.men(v)) this.kn[v] = { bel: new Belief(v ^ 1, RULES, ease(v ^ 1)), notes: this.notes[v], visits: {} }; }
  replay(list) { for (const e of list) this.record(e, true); }
  // Jeden krok partie: provede ho v pravidlech, zapíše a poučí úsudek. Vrací veřejné hlášení.
  record(e, quiet = false) {
    const g = this.g; let rep = e.rep, b = null;
    if (e.build) { const [v, s] = e.build; if (g.sec[v]) g.rebuild(v, s); else g.wait[v] = -1; }
    else if (e.night) { rep = g.strike12(e.keys, e.rep || {}); for (const k of this.kn) if (k && !g.over) k.bel.see(-1, rep); }
    else {
      const f = e.m & 63, t = e.m >> 6 & 63, me = g.turn, S = g.sec[me], E = g.sec[me ^ 1]; b = { me, n: (g.ply >> 1) + 1, t: g.pos.b[f] & 7, o: g.pos.o[f], cap: (e.m >> 12 & 15) < STRIKE ? g.pos.b[t] & 7 : 0, obj: E ? E.site.indexOf(t) : -1, had: S && { raw: S.raw, enr: S.enr, res: S.res }, fuse: !!g.fuse };
      rep = g.act(e.m, e.live, e.rep || {}); for (const k of this.kn) if (k) k.bel.see(e.m, rep);
      if (b.t === P && (e.m >> 12 & 15) === 0 && inZone(me, t, g.R) && this.kn[me ^ 1]) (this.kn[me ^ 1].visits[t] ||= []).push(JOB[g.pos.o[t]]);
    }
    if (b) this.lastB = b; e.rep = rep; this.events.push(e); this.write(e, b); if (!quiet) this.save(); return { rep, b };
  }
  async loop() {
    while (!this.dead) {
      const g = this.g; if (g.over) return this.finish(); const t = g.turn;
      if (g.midnight) await this.midnight(); else if (g.wait[t] >= 0) await this.build(t); else await this.turn(t);
    }
  }
  pack() { return { mode: this.mode, side: this.side, style: this.style, level: this.level, sites: this.sites, events: this.events, notes: this.notes, id: this.id, title: this.title }; }
  save() { if (this.mode !== 'net' && !this.lesson && !this.g.over) store.set('partie', this.pack()); this.link?.save(); }
  leave() { this.dead = true; this.hear?.abort(); this.worker?.terminate(); this.link?.close(); this.hud?.choice(null); $('#okno').hidden = true; $('#predani').hidden = true; $('#predani').className = ''; $('#hra').replaceChildren(); const T = this.app.table; T.marks([]); T.red = 0; T.tubes = 1; T.minutes = 7; T.cam.yaw = 0; T.cam.pitch = 0.98; T.edge = undefined; T.setInset({ l: 0, r: 0, t: 0, b: 0 }); }

  // ---------- stůl ----------
  deal() { // postaví figury podle pozice
    const T = this.app.table, p = this.g.pos; T.clear(); this.at.clear();
    for (let s = 0; s < 64; s++) if (p.b[s]) this.stand(s);
  }
  stand(s) { const p = this.g.pos, t = p.b[s] & 7, c = p.b[s] >> 3, id = 'f' + ++this.uid; this.at.set(s, id); this.app.table.put({ id, type: LET[t], side: c ? 'b' : 'w', sq: s, ori: t === P ? worldOri(c, p.o[s]) : undefined, armed: t === R && !!p.o[s], empty: t === B && !!p.o[s] }); return id; }
  check() { // po každém tahu: stojí na stole totéž co v pozici?
    const T = this.app.table, p = this.g.pos; let bad = T.pieces.size !== p.b.reduce((n, x) => n + (x ? 1 : 0), 0);
    for (let s = 0; s < 64 && !bad; s++) { const q = this.at.has(s) && T.pieces.get(this.at.get(s)); bad = p.b[s] ? !q || q.sq !== s || q.type !== LET[p.b[s] & 7] || (q.side === 'b') !== p.b[s] > 7 || (q.type === 'R' && !!q.open !== !!p.o[s]) || (q.type === 'B' && q.rocket === !!p.o[s]) : !!q; }
    if (bad) { this.fixed = (this.fixed || 0) + 1; this.deal(); }
  }
  layout() {
    const T = this.app.table, W = innerWidth, H = innerHeight, h = $('#hra'), n = this.narrow = W <= 1080, wide = n && W > H; h.classList.toggle('uzky', n); h.classList.toggle('lezato', wide);
    if (!n) T.setInset({ l: 296, r: 322, t: 76, b: 54 });
    else if (wide) { const w = Math.round(Math.min(W * 0.56, H * 1.2)); h.style.setProperty('--lev', w + 'px'); h.style.setProperty('--pod', '64px'); T.setInset({ l: 4, r: W - w + 4, t: 26, b: 26 }); }
    else { const top = 74, d = Math.round(Math.min(W * 0.99, H - top - 276)); h.style.setProperty('--lev', '0px'); h.style.setProperty('--pod', top + d + 26 + 'px'); T.setInset({ l: 3, r: 3, t: top + 6, b: H - top - d + 4 }); }
    T.edge = n ? 4.52 : undefined; T.cam.pitch = this.pitch(); T.fit(); T.need(); this.refresh();
  }
  pitch() { return this.top ? 1.5 : this.narrow ? 1.2 : 0.98; }
  turnTable(v, dur = 700) { this.yaw = v; const T = this.app.table; return T.view({ yaw: v ? Math.PI : 0, pitch: this.pitch() }, dur).then(() => { if (!this.dead) this.place(); }); }
  place() { // vše, co visí nad deskou: štítky sil, nápovědy, mřížka pro klávesnici
    const T = this.app.table; T.VP = null; this.hud.tags(this.g, this.eyes(), (s) => this.tagAt(s), this.canLoad(), this.open); this.hud.tips(this.spots.map((x) => ({ ...x, ...T.screen(x.sq, 0.1) })));
    const c = [[-4, 4], [4, 4], [-4, -4], [4, -4]].map(([x, z]) => T.screen(0, 0, [x, 0, z])), d = $('#deska'), x0 = Math.min(...c.map((p) => p.x)), y0 = Math.min(...c.map((p) => p.y)); d.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.max(...c.map((p) => p.x)) - x0}px;height:${Math.max(...c.map((p) => p.y)) - y0}px`;
  }
  tagAt(s) {
    const T = this.app.table, f = s & 7, r = s >> 3, left = this.yaw ? f === 7 : f === 0, close = this.yaw ? r === 7 : r === 0, X = f ? 4.5 : -4.5, Z = r ? -4.5 : 4.5;
    if (close || this.narrow) { const p = T.screen(0, 0, [X, 0, close ? Z : -4.06 * Math.sign(-Z)]); return { x: Math.round(Math.max(4, Math.min(T.w - 4, p.x))), y: Math.round(p.y + (close ? 5 : 0)), ax: left ? 0 : -100, ay: close ? 0 : -100 }; } // na telefonu leží štítek přímo na rámu desky
    const p = T.screen(0, 0, [f ? 4.62 : -4.62, 0, r ? -3.4 : 3.4]); return { x: Math.round(p.x + (left ? -8 : 8)), y: Math.round(p.y), ax: left ? -100 : 0, ay: -50 };
  }
  canLoad() { return this.give && this.men(this.g.turn) ? this.g.orders().filter((m) => m >> 12 === LOAD).map((m) => m & 63) : []; }

  // Pohyb na stole; b = co na poli stálo před tahem
  async show(m, rep, b) {
    const T = this.app.table, S = this.app.sound, f = m & 63, t = m >> 6 & 63, k = m >> 12 & 15, id = this.at.get(f), dx = (t & 7) - (f & 7), dz = (f >> 3) - (t >> 3), p = this.g.pos, D = this.app.reduced ? 0 : 1; this.spots = []; T.marks(this.own([{ sq: f, f: MARK.LAST }, { sq: t, f: MARK.LAST }])); this.hud.tips([]);
    if (k === STRIKE) { S.play('strela'); setTimeout(() => S.play('vybuch'), 850 * D); await T.strike(id, t); return; }
    if (k === LOAD) { S.play('silo'); if (!b.fuse) S.play('sirena', 0.7); await T.arm(id); return; }
    const dead = this.at.get(t), L = Math.hypot(dx, dz) || 1; this.at.delete(f); this.at.set(t, id);
    if (dead) setTimeout(() => { S.play('brani'); if (!this.dead && T.pieces.has(dead)) T.topple(dead, [dx / L, dz / L]); }, 240 * D);
    if (b.t === P && !b.cap) {
      S.play('kostka'); const st = STEP[b.me], d = t - f, dir = [Math.sign(dx), Math.sign(dz)];
      if (Math.abs(dz) === 2) { const mid = ROLL[b.o * 4 + FWD]; S.play('kostka', 0.3); await T.roll2(id, f + st[FWD], t, dir, worldOri(b.me, mid), worldOri(b.me, ROLL2[b.o])); }
      else await T.roll(id, t, dir, worldOri(b.me, ROLL[b.o * 4 + (d === st[BACK] ? BACK : d === st[RIGHT] ? RIGHT : d === st[LEFT] ? LEFT : FWD)]));
    } else { if (!dead) S.play('tah'); const w = [b.t === P ? T.lift(id, t) : T.slide(id, t)]; if (k === CASTLE) { const a = t > f ? t + 1 : t - 2, z = t > f ? t - 1 : t + 1, r = this.at.get(a); this.at.delete(a); this.at.set(z, r); w.push(T.slide(r, z, { hop: 0.5 })); if (T.pieces.get(r).open) w.push(T.arm(r, false)); } if (b.t === R && T.pieces.get(id).open) w.push(T.arm(id, false, 380)); await Promise.all(w); }
    if (this.dead) return; if (k === PROMO) { T.remove(id); this.stand(t); } if (b.t === B && !p.o[t]) T.pieces.get(this.at.get(t)).rocket = true; if (dead && T.pieces.has(dead)) await wait(260 * D);
  }

  // ---------- značky na desce ----------
  own(L = []) { // moje objekty (po partii i cizí)
    for (const v of [0, 1]) { const S = this.g.sec[v], mine = v === this.eyes(); if (S && (mine || this.open)) S.site.forEach((s, j) => { if (s >= 0) L.push({ sq: s, icon: MARK_ICON[j], ink: mine || this.mode === 'replay' ? 1 : 2, s: 1 }); }); } return L;
  }
  marks() {
    const g = this.g, p = g.pos, L = [], last = this.events.at(-1), v = this.eyes(); this.spots = [];
    if (last && last.m >= 0) for (const s of [last.m & 63, last.m >> 6 & 63]) L.push({ sq: s, f: MARK.LAST }); this.own(L);
    if (!g.over && p.inCheck(p.turn)) L.push({ sq: p.k[p.turn], f: MARK.CHECK });
    if (this.show_) for (const s of this.show_) L.push({ sq: s, f: MARK.SEL });
    if (this.hint) for (const s of this.hint) L.push({ sq: s, f: MARK.MOVE });
    if (this.point_ >= 0) L.push({ sq: this.point_, f: MARK.SEL }); if (this.cursor >= 0 && document.activeElement === $('#deska')) L.push({ sq: this.cursor, f: MARK.SEL });
    if (this.sel >= 0 && this.give) {
      const s = this.sel, t = p.b[s] & 7, S = g.sec[g.turn]; L.push({ sq: s, f: MARK.SEL });
      for (const m of this.legal) { if ((m & 63) !== s) continue; const to = m >> 6 & 63, x = { sq: to, f: p.b[to] ? MARK.TAKE : MARK.MOVE };
        if (t === P && (m >> 12 & 15) !== PROMO) { p.make(m); const j = JOB[p.o[to]]; p.undo(); const at = S ? S.site.indexOf(to) : -1; if (at < 0) Object.assign(x, { icon: p.b[to] ? 0 : MARK_ICON[j], ink: 0 }); else if (at === j) this.spots.push({ sq: to, text: j === 0 ? '+1 uran' : j === 1 ? (S.raw ? 'obohatí uran' : 'chybí uran') : S.res ? 'už hotovo' : 'dokončí výzkum', on: j === 0 || (j === 1 ? S.raw > 0 : !S.res) }); }
        else if (t === N && inZone(g.turn ^ 1, to, g.R)) x.f |= MARK.LISTEN; L.push(x); }
      for (const m of this.ord) if ((m & 63) === s && (m >> 12 & 15) === STRIKE) L.push({ sq: m >> 6 & 63, f: MARK.AIM });
      if (t === Q) for (const q of KJ[s]) L.push({ sq: q, f: MARK.LISTEN });
    }
    this.app.table.marks(L);
  }
  refresh() { if (this.dead || !this.hud) return; const g = this.g, v = this.eyes(), T = this.app.table; T.minutes = g.midnight ? 0 : g.minutes(); T.red = g.fuse ? (g.fuse.left <= 2 ? 1 : 0.45) : 0; T.tubes = g.fuse ? 0.72 : 1; this.hud.clock(g); if (this.open) this.hud.both(g, this.side); else { this.hud.safe(g, v); this.paper(g, v); } this.marks(); this.place(); this.status(); }
  paper(g, v) { this.staff = store.get('stab', true); this.hud.intel(g, v, v === null ? null : this.kn[v]); }
  status() { // co se právě děje, jednou větou
    const g = this.g, h = this.hud; if (this.task || g.over || this.quietly) return; const v = this.eyes(), t = g.turn, left = g.fuse ? ` Do půlnoci ${g.fuse.left === 1 ? 'zbývá minuta' : g.fuse.left < 5 ? `zbývají ${g.fuse.left} minuty` : `zbývá ${g.fuse.left} minut`}.` : '';
    if (this.news) { h.say(this.news.text, this.news.tone); return; }
    if (this.men(t) && this.give) { const s = this.sel >= 0 ? g.pos.b[this.sel] & 7 : 0, B0 = s === B && !g.pos.o[this.sel];
      if (g.pos.inCheck(t)) h.say('Šach! Kryjte krále.', 'zle'); else if (s === P) h.say('Znak na poli ukazuje, co bude po tahu nahoře.'); else if (B0) h.say('Zaměřená pole může střelec zasáhnout raketou místo tahu.'); else if (s === N) h.say('V cizím pásmu jezdec zjistí, zda pod ním něco je.'); else if (s === Q) h.say('Dáma slyší práci na polích kolem sebe.'); else if (s === R && corners(t).includes(this.sel) && !g.pos.o[this.sel]) h.say('Věž v rohu je silo. Můžete ho nabít.'); else h.say((this.mode === 'hot' ? SIDE[t] + ' je na tahu.' : 'Jste na tahu.') + left, g.fuse ? 'pozor' : ''); }
    else h.say(this.mode === 'ai' ? `${this.title} přemýšlí.` : 'Čeká se na soupeře.', 'ceka');
  }
  // Zpráva, která na tabuli chvíli zůstane, než ji vystřídá stav
  flash(text, tone = '', ms = 2600, loud = true) { if (!text) return; this.news = { text, tone }; this.hud.say(text, tone); if (loud) this.app.say(text); clearTimeout(this.newsT); this.newsT = setTimeout(() => { this.news = null; if (!this.dead) this.status(); }, ms); }

  // ---------- zápis a hlášení ----------
  write(e, b) {
    const h = this.hud, sg = (j) => svgIcon(JOBS[j]); if (!h) return;
    if (e.build) return; if (e.night) { const r = e.rep, d = (i) => (r.had[i] ? (r.live[i] ? 'ostrá' + (e.keys[i] ? ', klíč otočen' : ', klíč v klidu') : 'maketa') : 'prázdné'); h.line({ side: null, html: `PŮLNOC<br>Západ: ${d(0)}<br>Východ: ${d(1)}` }); return; }
    const m = e.m, r = e.rep, f = m & 63, t = m >> 6 & 63, k = m >> 12 & 15, g = this.g; let x = '', y = [];
    if (k === STRIKE) { x = `S${name(f)} raketa ${name(t)}`; y.push(r.hit ? 'zásah' : 'vedle'); } else if (k === LOAD) x = `silo ${name(f)} nabito`; else if (k === CASTLE) x = t > f ? 'O–O' : 'O–O–O';
    else x = `${CZ[b.t]}${name(f)}${b.cap ? '×' : '–'}${name(t)}${k === PROMO ? ' ' + CZ[m >> 16] : b.t === P ? ' ' + sg(JOB[g.pos.o[t]]) : ''}`;
    if (!g.over && g.pos.inCheck(g.turn)) x += '+'; if (r.spot !== undefined) y.push(r.spot ? 'něco tu je' : 'nic tu není'); if (r.heard) y.push('činnost'); if (r.booty !== undefined) y.push(r.booty ? 'silo bylo ostré' : 'v silu maketa');
    for (const i of [0, 1]) { const s = r['see' + i]; if (s !== undefined && this.seeN[i] !== s) y.push(`dáma vidí ${s ? 'ostrou' : 'maketu'}`); this.seeN[i] = s ?? null; }
    h.line({ n: b.n, side: b.me, html: x + (y.length ? `<em>${y.join(', ')}</em>` : '') }); if (k === LOAD && !b.fuse) h.line({ side: null, html: `Hodiny běží: ${g.fuse ? g.fuse.left : 0} minut` }); if (b.fuse && !g.fuse && !g.midnight && !g.over) h.line({ side: null, html: 'Hodiny stojí' });
  }
  aloud(e, b) { // soupeřův tah slovy, pro čtečku obrazovky
    const m = e.m, k = m >> 12 & 15, f = name(m & 63), t = name(m >> 6 & 63), w = `${SIDE[b.me]}: `; if (k === STRIKE) return `${w}střelec z ${f} pálí na ${t}`; if (k === LOAD) return `${w}nabito silo ${f}`; if (k === CASTLE) return `${w}rošáda`;
    return `${w}${WHO[b.t]} z ${f} na ${t}${b.cap ? ', bere ' + WHO4[b.cap] : ''}${b.t === P && k !== PROMO ? ', nahoře ' + SIGN[JOB[this.g.pos.o[m >> 6 & 63]]].toLowerCase() : ''}`;
  }
  tell(e, b) { // co z tahu plyne pro toho, kdo se dívá; vrací [text, tón]
    const m = e.m, r = e.rep, v = this.eyes(), k = m >> 12 & 15, t = name(m >> 6 & 63), mine = v === b.me, g = this.g, S = g.sec[v], o = b.obj >= 0 && v === (b.me ^ 1) ? OBJ[b.obj] : 'objekt', out = []; let tone = '';
    if (r.hit !== undefined) { if (mine) out.push(r.hit ? `Zásah! Na ${t} něco stálo.` : `Vedle. Na ${t} nic není.`); else if (r.hit) { out.push(`Raketa zasáhla ${b.obj >= 0 ? 'váš ' + (b.obj === 1 ? 'rafinerii' : o) : 'objekt'} na ${t}.`.replace('váš rafinerii', 'vaši rafinerii').replace('váš středisko', 'vaše středisko')); tone = 'zle'; } else out.push(`Raketa dopadla na ${t}, vedle.`); }
    if (r.spot !== undefined) { if (mine) out.push(r.spot ? `Jezdec hlásí: na ${t} něco je.` : `Jezdec hlásí: na ${t} nic není.`); else { out.push(r.spot ? `Cizí jezdec odhalil pole ${t}. ${b.obj >= 0 ? cap1(o) + ' je v ohrožení.' : ''}` : `Cizí jezdec na ${t} nic nenašel.`); if (r.spot) tone = 'pozor'; } }
    if (mine && b.had && S) { if (S.raw > b.had.raw) out.push('Kostka vytěžila uran.'); if (S.enr > b.had.enr) out.push('Uran je obohacený.'); if (S.res > b.had.res) out.push('Výzkum je hotový.'); if (g.ready(v) && k !== LOAD && (S.enr > b.had.enr || S.res > b.had.res)) out.push('Hlavice je připravená, nabijte silo.'); }
    if (r.heard) { out.push(mine ? 'Cizí dáma vás zaslechla.' : 'Dáma zachytila činnost ve svém okolí.'); tone = 'pozor'; }
    if (r.booty !== undefined) out.push(r.booty ? 'Sebrané silo bylo ostré.' : 'V sebraném silu byla maketa.');
    const s = r['see' + (v ^ 1)]; if (v !== null && s !== undefined && this.saw !== s) { out.push(s ? 'Dáma vidí do sila: hlavice je ostrá!' : 'Dáma vidí do sila: je to maketa.'); tone = s ? 'zle' : ''; } this.saw = s;
    if (k === LOAD) { out.push(mine ? 'Silo je v pohotovosti.' : 'Soupeř nabil silo. Ostrá, nebo maketa?'); tone = mine ? 'pozor' : 'zle'; } else if (b.fuse && !g.fuse && !g.midnight && !g.over) out.push('Žádné silo není nabité, hodiny se zastavily.');
    return [out.join(' '), tone];
  }

  // ---------- tah ----------
  async turn(t) {
    const g = this.g; let c;
    if (this.men(t)) { if (this.mode === 'hot' && this.look !== t) await this.handover(t); if (this.dead) return; c = await this.choose(() => this.input()); }
    else if (this.mode === 'ai') { this.refresh(); const t0 = performance.now(); c = await this.ask('move'); await wait(Math.max(0, 650 - (performance.now() - t0))); }
    else { this.refresh(); c = await this.link.next(); }
    if (this.dead || g.over || !c || c.stop) return; await this.perform(c.m, c.live, c.given, c);
  }
  async perform(m, live = false, given = null, c = null) {
    if (this.link && !c?.from) given = await this.link.send(m, live); if (this.dead || this.g.over) return;
    const e = { m, live, rep: given || undefined }, { rep, b } = this.record(e); if (this.link && c?.from) this.link.report(rep); if (this.fast()) { this.deal(); this.refresh(); return; } this.sel = -1; this.hud.choice(null); this.hud.clock(this.g); this.quietly = true;
    await this.show(m, rep, b); if (this.dead) return; this.check(); this.quietly = false; const [text, tone] = this.tell(e, b); this.news = null; if (!this.men(b.me)) this.app.say(this.aloud(e, b) + (text ? '. ' + text : '')); if (text) this.flash(text, tone, 3400, this.men(b.me)); if (text && /uran|Výzkum/.test(text) && this.eyes() === b.me) this.app.sound.play('prace'); else if (rep.spot !== undefined || rep.heard || rep.hit !== undefined) this.app.sound.play('hlaseni'); if (this.g.fuse) this.app.sound.play('tik', 0.25);
    this.refresh(); if (this.mode === 'hot' && text && !this.g.over) await wait(this.app.reduced ? 900 : 1500);
  }
  input() { const g = this.g; this.legal = g.chess(); this.ord = g.orders(); return new Promise((ok) => { this.give = (x) => { this.give = null; this.sel = -1; this.hud.choice(null); ok(x); }; this.refresh(); }); }
  pickSquare(s, drag) { // drag = figura byla na pole přetažená, takže je jasné, že se nevybírá jiná
    if (s === null || s === undefined) { this.select(-1); return; } if (this.picker) { this.picker(s); return; } if (!this.give) return; const g = this.g, p = g.pos;
    if (this.sel >= 0 && s !== this.sel) { const a = this.legal.filter((m) => (m & 63) === this.sel && (m >> 6 & 63) === s), x = this.ord.find((m) => (m & 63) === this.sel && (m >> 6 & 63) === s && (m >> 12 & 15) === STRIKE); if (a.length || x) { this.decide(a, x, s, drag); return; } }
    if (p.b[s] && p.b[s] >> 3 === g.turn && s !== this.sel) this.select(s); else this.select(-1);
  }
  aims(s) { return this.sel >= 0 && !!this.give && s !== this.sel && [...this.legal, ...this.ord].some((m) => (m & 63) === this.sel && (m >> 6 & 63) === s && (m >> 12 & 15) !== LOAD); } // smí vybraná figura na pole s táhnout, nebo na něj vypálit? (i na vlastní figuru)
  select(s) {
    this.sel = s; this.news = null; this.hud.choice(null); if (s >= 0) this.app.sound.play('vyber'); this.marks(); this.place(); this.status(); if (s < 0 || !this.give) return;
    const m = this.ord.find((x) => (x & 63) === s && x >> 12 === LOAD);
    if (m !== undefined) {
      const ok = this.g.ready(this.g.turn), at = this.app.table.screen(s, 0.9);
      this.hud.choice([{ t: 'Nabít ostrou', s: ok ? 'stojí jeden obohacený uran' : 'hlavice není hotová', cls: 'ostra', off: !ok, go: () => this.give({ m, live: true }) }, { t: 'Nabít maketu', s: 'nestojí nic', go: () => this.give({ m, live: false }) }], at);
    }
  }
  decide(a, x, s, drag) {
    const at = this.app.table.screen(s, 0.6), go = (m) => this.give({ m }), g = this.g;
    if (a.length > 1) return this.hud.choice([[Q, 'Dáma'], [R, 'Věž'], [B, 'Střelec'], [N, 'Jezdec']].map(([k, t]) => ({ t, go: () => go(a.find((m) => m >> 16 === k)) })), at);
    if (x) return this.hud.choice([{ t: `Vypálit na ${name(s)}`, s: 'zničí objekt, pokud tu je', cls: 'ostra', go: () => go(x) }, ...(a.length ? [{ t: 'Táhnout sem', s: g.pos.b[s] ? 'sebere ' + WHO4[g.pos.b[s] & 7] : 'raketa zůstane', go: () => go(a[0]) }] : !drag && g.pos.b[s] && g.pos.b[s] >> 3 === g.turn ? [{ t: 'Vybrat ' + WHO4[g.pos.b[s] & 7], s: 'místo střelce', go: () => this.select(s) }] : [])], at);
    if ((g.pos.b[a[0] & 63] & 7) === R && g.pos.o[a[0] & 63]) return this.hud.choice([{ t: 'Odjet ze sila', s: 'náklad propadne', go: () => go(a[0]) }, { t: 'Zůstat', go: () => this.select(-1) }], at);
    return go(a[0]);
  }

  // ---------- rozmístění a přestavba ----------
  setup(v) {
    const g = this.g, Z = zone(v, RULES), site = []; this.look = v; this.task = true;
    return new Promise((ok) => {
      const draw = () => {
        const j = site.length, full = j === 3; g.sec[v] = null; this.hint = full ? [] : Z.filter((s) => fits(site, s)); this.g.sec[v] = { site: [0, 1, 2].map((i) => site[i] ?? -1), raw: 0, enr: 0, res: 0, silo: {} };
        this.refresh(); this.hud.say(full ? this.lesson ? 'Objekty jsou ukryté.' : 'Objekty jsou ukryté. Můžeme začít?' : `Kam ukryjete ${OBJ4[j]}?`); this.hud.note(v, site, full ? ease(v)(site) : 0);
        this.hud.job([full && { t: this.lesson ? 'Hotovo' : 'Začít partii', go: done }, { t: 'Rozmístit za mě', cls: 'svetle', go: () => { const a = [0, 1, 2].map(() => Brain.layout(v)).sort((x, y) => ease(v)(x) - ease(v)(y)); site.splice(0, 3, ...a[0]); this.app.sound.play('klik'); draw(); } }, j > 0 && { t: 'Znovu', cls: 'svetle', go: () => { site.length = 0; draw(); } }]);
      };
      const done = () => { this.picker = null; this.hint = null; this.task = false; this.hud.job(null); this.app.sound.play('silo'); g.sec[v] = null; ok([...site]); };
      this.picker = (s) => { if (site.includes(s)) { site.splice(site.indexOf(s)); draw(); return; } if (site.length < 3 && this.hint.includes(s)) { site.push(s); this.app.sound.play('klik'); draw(); } else if (Z.includes(s) && site.length < 3) this.hud.say('Hned vedle jiného objektu to nejde. Rohem se dotýkat mohou.', 'pozor'); }; draw();
    });
  }
  async build(v) { // po zásahu: tajná přestavba
    const g = this.g; if (!this.men(v)) { if (this.mode === 'ai') { const r = await this.ask('rebuild'); if (!this.dead && !g.over) this.record({ build: [v, r.sq] }); } else { await this.link.built(); if (!this.dead && !g.over) this.record({ build: [v, -1] }); } return; }
    if (this.mode === 'hot' && this.look !== v) await this.handover(v); if (this.dead) return; const S = g.sec[v], j = S.site.indexOf(-1), at = name(g.wait[v]); this.task = true; this.news = null; this.hint = g.freeSites(v); this.refresh();
    this.hud.say(`Zasáhli vám ${OBJ4[j]} na ${at}. Kde ${j === 1 ? 'ji' : j === 2 ? 'ho' : 'ho'} postavíte znovu?`, 'zle'); const s = (await this.choose(() => new Promise((ok) => { this.picker = (x) => { if (this.hint.includes(x)) ok({ sq: x }); }; }))).sq;
    this.picker = null; this.hint = null; this.task = false; if (this.link) await this.link.rebuilt(s); this.app.sound.play('silo'); this.record({ build: [v, s] }); this.refresh();
  }

  // ---------- předání u jednoho stolu ----------
  async handover(v, text = '') {
    const c = $('#predani'), S = this.app.sound; this.sel = -1; c.dataset.kdo = v; c.innerHTML = `<div class="krid"><i></i></div><div class="krid"><i></i></div><div class="pas"><h2>${SIDE[v]}</h2><p>${text || 'Předejte zařízení. Tajný list uvidí jen ten, kdo dveře otevře.'}</p><button class="tlac cervene">Otevřít dveře</button></div>`; c.hidden = false; void c.offsetWidth; c.classList.add('zavreno'); S.play('silo'); await wait(this.app.reduced ? 0 : 520); if (this.dead) return;
    this.look = null; this.news = null; clearTimeout(this.newsT); this.turnTable(v, 0); this.refresh(); $('button', c).focus({ preventScroll: true }); await new Promise((r) => { $('button', c).onclick = r; }); if (this.dead) return;
    this.look = v; this.saw = undefined; const e = [...this.events].reverse().find((x) => x.m !== undefined); this.refresh(); c.classList.remove('zavreno'); S.play('silo'); await wait(this.app.reduced ? 0 : 480); c.hidden = true;
    if (e && this.lastB && this.lastB.me !== v) { const [t, tone] = this.tell(e, this.lastB); if (t) this.flash(t, tone, 4200); }
  }

  // ---------- počítač ----------
  ask(kind) {
    const v = this.side ^ 1, events = this.events.map((e) => (e.build ? { build: [e.build[0], e.build[0] === v ? e.build[1] : -1] } : e.night ? { night: true, rep: e.rep } : { m: e.m, rep: e.rep, live: this.mover(e) === v ? e.live : undefined }));
    if (!this.worker) { this.worker = new Worker(new URL('./ai.worker.js?v=3', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.(data); this.jobs.delete(data.id); }; this.worker.onerror = (e) => { console.error('Soupeř', e.message); this.worker = null; for (const [, ok] of this.jobs) ok(this.fallback(kind)); this.jobs.clear(); }; }
    return new Promise((ok) => { const id = ++this.uid; this.jobs.set(id, ok); this.worker.postMessage({ id, side: v, style: this.style, level: this.level, site: this.sites[v], rules: RULES, events, ask: kind }); });
  }
  mover(e) { let n = 0; for (const x of this.events) { if (x === e) break; if (x.m !== undefined) n++; } return n & 1; }
  fallback(kind) { const g = this.g; if (kind === 'midnight') return { turn: false, live: g.live(this.side ^ 1) }; if (kind === 'rebuild') return { sq: g.freeSites(this.side ^ 1)[0] }; const l = g.chess(); return { m: l[Math.floor(Math.random() * l.length)] || g.orders()[0], live: false }; }

  // ---------- půlnoc ----------
  async midnight() {
    const g = this.g, S = this.app.sound; this.news = null; this.sel = -1; this.refresh(); this.hud.say('Půlnoc.', 'zle'); S.play('pulnoc'); await wait(this.app.reduced ? 0 : 900); if (this.dead) return; let keys = [false, false], given = null, word0 = '';
    const has = [0, 1].map((i) => g.loaded(i).length > 0);
    if (this.mode === 'ai') { const v = this.side, a = await this.ask('midnight'); if (this.dead || g.over) return; keys[v ^ 1] = !!a.turn; if (has[v ^ 1]) word0 = telegram(this.style, a, has[v]); keys[v] = await this.key(v, word0); }
    else if (this.mode === 'hot') for (const v of [0, 1]) { if (!has[v]) continue; await this.handover(v, 'Rozhodněte se u klíče. Soupeř se dozví až výsledek.'); if (this.dead) return; keys[v] = await this.key(v); }
    else { keys[this.side] = (await this.choose(async () => ({ key: await this.key(this.side) }))).key; if (this.dead) return; this.hud.say('Čeká se na soupeřovo rozhodnutí.', 'ceka'); given = await this.link.keys(keys[this.side]); if (!given) return; keys = given.keys; } if (this.dead || g.over) return;
    const at = [0, 1].map((i) => g.loaded(i)), hot = [0, 1].map((i) => at[i].find((s) => g.sec[i]?.silo[s]) ?? at[i][0]); if (this.mode === 'hot') { this.look = null; } const e = { night: true, keys, rep: given ? given.rep : undefined }, { rep } = this.record(e); this.quietly = true; this.hud.clock({ ...g, fuse: { left: 0 }, midnight: true, minutes: () => 0 });
    const T = this.app.table, say = (i) => (rep.had[i] ? `${SIDE[i]} ${rep.live[i] ? 'měl ostrou' + (keys[i] ? ' a klíčem otočil' : ' a klíč nechal být') : 'měl maketu'}` : `${SIDE[i]} neměl nabito`); this.hud.say(`${say(0)}. ${say(1)}.`, 'pozor'); await wait(this.app.reduced ? 1200 : 2300); if (this.dead) return;
    const fly = async (i) => { const id = this.at.get(hot[i]); if (!id) return; S.play('start'); await T.launch(id); };
    if (rep.fire[0] || rep.fire[1]) {
      S.play('sirena'); const a = rep.fire[0] ? 0 : 1; if (rep.fire[0] && rep.fire[1]) await Promise.all([fly(0), fly(1)]); else { await fly(a); if (rep.back[a ^ 1]) { this.hud.say(`${SIDE[a ^ 1]} odpovídá.`, 'zle'); await fly(a ^ 1); } } if (this.dead) return;
      const hit = g.over.kind === 'zanik' ? [0, 1] : [a ^ 1]; await Promise.all(hit.map((i) => T.incoming(g.pos.k[i]))); S.play('vybuch'); const z = $('#zablesk'); if (!this.app.reduced) await z.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1500, easing: 'ease-out' }).finished;
    } else if (!g.over) { S.play('silo'); await Promise.all(at.flat().map((s) => T.arm(this.at.get(s), false))); this.quietly = false; this.flash('Krize pominula. Sila jsou otevřená a prázdná, hraje se dál.', '', 4000); }
    this.quietly = false; this.check(); this.refresh();
  }
  key(v, note = '') { // rozhodnutí u klíče
    const g = this.g, live = g.live(v), mine = g.loaded(v), foe = v ^ 1, L = g.loaded(foe), bel = this.kn[v].bel, C = corners(foe), back = L.filter((s) => !near(s, g.pos.k[foe])), help = store.get('stab', true), key = '<svg viewBox="0 0 74 34" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6"><circle cx="14" cy="17" r="10"/><path d="M24 17H70M56 17V28M66 17V26"/></g></svg>';
    const est = L.length ? `${L.length > 1 ? 'Sila' : 'Silo'} ${L.map(name).join(' a ')} ${L.length > 1 ? 'jsou nabitá' : 'je nabité'}. ${help ? `Štáb odhaduje: <b>${word(bel.pLive(L.length === 1 ? C.indexOf(L[0]) : -1))}</b>.` : ''}${!back.length ? ' Stojí ale vedle vlastního krále, takže po úderu neodpoví.' : ''}` : 'Soupeř nemá nabité žádné silo.';
    return this.hud.window(`<div class="deska"><h2>Půlnoc</h2><p>${!mine.length ? 'Nemáte nabito. Zbývá čekat, co udělá soupeř.' : live ? 'V silu máte <b>ostrou hlavici</b>.' : 'V silu máte jen <b>maketu</b>.'} ${est}</p>${note ? `<div class="telegram"><b>${this.title}</b>${note}</div>` : ''}<div class="klice"><button class="klic odpal" data-v="1" ${live ? '' : 'disabled'}>${key}<b>Otočit klíčem</b><span>${live ? 'Vyhrajete, pokud soupeř nemá čím odpovědět. Jinak zánik.' : 'Není co odpálit.'}</span></button><button class="klic" data-v="0">${key}<b>${mine.length ? 'Nechat klíč být' : 'Čekat'}</b><span>${live ? 'Má-li ostrou i soupeř a neotočí, vyhrajete oba.' : 'Pokud soupeř nevypálí, krize pomine.'}</span></button></div></div>`).then((x) => x === '1');
  }

  // ---------- konec ----------
  async finish() {
    const v = this.mode === 'hot' ? null : this.side; if (this.mode !== 'net') store.del('partie'); this.hud.job(null); if (this.link) { this.task = true; this.hud.say('Partie skončila. Odtajňují se oba trezory.', 'ceka'); await this.link.reveal(); this.link.over(); if (this.dead) return; } const g = this.g; this.open = true; if (this.mode === 'hot') this.side = this.yaw;
    const s = g.over.score, win = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1, kind = g.over.kind, S = this.app.sound; S.play(win === null ? (kind === 'mir' ? 'mir' : 'prohra') : v === null || win === v ? 'vyhra' : 'prohra'); this.task = true; this.refresh();
    const head = TITLE[kind] || (v === null ? `${SIDE[win]} vítězí` : win === v ? 'Vítězství' : 'Porážka'), why = plain[kind][win !== null && v !== null && win !== v ? 1 : 0] || plain[kind][0]; this.hud.say(`${head}. ${why}`, win !== null && v !== null && win !== v ? 'zle' : '');
    if (!this.lesson && g.sec[0] && g.sec[1]) { this.stored = { id: this.id, date: Date.now(), mode: this.mode, style: this.style, level: this.level, side: this.side, title: this.title, sites: this.sites, events: this.events, over: g.over, ply: g.ply }; store.archive.add(this.stored); } if (this.lesson) return this.lesson.end?.(g.over);
    await wait(this.app.reduced ? 0 : 1100); if (this.dead) return;
    const r = await this.hud.window(`<div class="deska papir ${win === v && v !== null ? 'vyhra' : ''}"><h2>${head}</h2><p>${why}</p><div class="body"><span>Západ</span><b>${half(s[0])} : ${half(s[1])}</b><span>Východ</span></div><p class="male">${this.after()}${this.link && kind !== 'podvod' ? (this.link.checked ? ' Hlášení obou stran souhlasí se zápisem.' : ' Soupeř svůj list neodkryl, takže jeho hlášení nešlo ověřit.') : ''}</p><div class="rada">${this.mode === 'net' ? '' : '<button class="tlac cervene" data-v="znovu">Odveta</button>'}${this.stored ? '<button class="tlac" data-v="archiv">Přehrát odtajněně</button>' : ''}<button class="tlac svetle" data-v="stul">Prohlédnout stůl</button><button class="tlac svetle" data-v="kryt">Do krytu</button></div></div>`);
    if (r === 'znovu') this.app.play({ mode: this.mode, side: this.mode === 'ai' ? this.side ^ 1 : 0, style: this.style, level: this.level }); else if (r === 'archiv') this.app.replay(this.stored); else if (r === 'kryt') this.app.home();
  }
  after() { // co se po odtajnění ukáže jako první
    const g = this.g, L = this.events.filter((e) => e.m !== undefined && (e.m >> 12 & 15) === LOAD), n = L.filter((e) => e.live).length, z = L.length - n; if (!L.length) return `Partie trvala ${rounds(g.ply)} a nikdo nenabil jediné silo.`;
    return `Partie trvala ${rounds(g.ply)}. Sila se nabíjela ${L.length === 1 ? 'jednou' : L.length + '×'}: ${n ? n + '× ostře' : ''}${n && z ? ' a ' : ''}${z ? z + '× naprázdno' : ''}.`;
  }

  // ---------- povely z pultu a ovládání ----------
  async command(a) {
    const g = this.g; this.app.sound.play('klik');
    if (a === 'odejit') return this.app.home(); if (a === 'shora') { this.top = !this.top; store.set('shora', this.top); return this.turnTable(this.yaw, 500); } if (a === 'zvuk') { this.app.sound.all(!this.app.sound.on); return this.hud.mode(this.mode); }
    if (g.over || this.task || !this.events) return; const v = this.mode === 'hot' ? g.turn : this.side;
    if (a === 'vzdat') { if (await this.hud.window(`<div class="deska"><h2>Vzdát se?</h2><p>Soupeř dostane tři body a archiv se odtajní.</p><div class="rada"><button class="tlac cervene" data-v="1">Vzdát se</button><button class="tlac svetle" data-v="">Hrát dál</button></div></div>`) !== '1' || g.over || this.dead) return; this.link?.resign(); g.end('vzdal', v ^ 1); this.stop(); }
    if (a === 'remiza') {
      if (this.mode === 'ai') { const ok = !g.fuse && g.ply >= 30 && !g.ready(this.side ^ 1) && this.calm(); if (ok) { g.end('dohoda'); this.stop(); } else this.flash(g.fuse ? 'O remíze se během krize nejedná.' : `${this.title} remízu odmítá.`, 'pozor'); return; }
      if (this.mode === 'net') { this.link.offer(); this.flash('Návrh remízy odeslán.'); return; } if (g.fuse) return this.flash('O remíze se během krize nejedná.', 'pozor');
      if (await this.hud.window(`<div class="deska"><h2>Remíza?</h2><p>${SIDE[v]} navrhuje remízu. Souhlasí i ${SIDE[v ^ 1]}?</p><div class="rada"><button class="tlac" data-v="1">Souhlasí oba</button><button class="tlac svetle" data-v="">Hrát dál</button></div></div>`) === '1' && !g.over && !this.dead) { g.end('dohoda'); this.stop(); }
    }
  }
  calm() { const p = this.g.pos, W = [0, 1, 3, 3, 5, 9, 0]; let d = 0; for (const x of p.b) if (x) d += W[x & 7] * (x >> 3 === this.side ? 1 : -1); return d >= -1; } // počítač přijme remízu, jen když nestojí výrazně líp
  stop() { // partie skončila mimo pořadí: pustí všechno, na co se zrovna čeká
    if (this.give) this.give({ stop: true }); if (!this.g.over) return; for (const [, ok] of this.jobs) ok(null); this.jobs.clear(); this.hud.shut(); this.link?.wake();
  }
  pencil(s) { const v = this.eyes(); if (v === null || this.open) return; const n = this.notes[v]; n[s] = ((n[s] || 0) + 1) % 6; if (!n[s]) delete n[s]; this.app.sound.play('vyber'); this.hud.intel(this.g, v, this.kn[v]); this.save(); }
  point(s) { if (this.point_ === s) return; this.point_ = s; this.marks(); }
  listen() {
    const cv = $('#stul'), T = this.app.table, d = $('#deska'); this.hear = new AbortController(); const o = { signal: this.hear.signal }; let down = -1, had = false, kept = '';
    const at = (e) => { const r = cv.getBoundingClientRect(); return T.pick(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', (e) => { if (e.button || !this.hud) return; const s = at(e); down = s; had = s !== null && s === this.sel; if (this.give && s !== null && !had && this.g.pos.b[s] && this.g.pos.b[s] >> 3 === this.g.turn && !this.aims(s)) this.select(s); }, o);
    cv.addEventListener('pointerup', (e) => { if (e.button) return; const s = at(e); if (s === down) { if (s === this.sel && !had) return; this.pickSquare(s); } else if (s !== null && this.give && down !== null && this.sel !== down && this.g.pos.b[down] && this.g.pos.b[down] >> 3 === this.g.turn) { this.select(down); if (this.aims(s)) this.pickSquare(s, true); } else if (s !== null && this.sel === down && this.sel >= 0) this.pickSquare(s, true); }, o);
    cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const s = at(e), g = this.g, c = s !== null && (this.picker ? this.hint?.includes(s) : this.give && (this.g.pos.b[s] && g.pos.b[s] >> 3 === g.turn || this.sel >= 0 && [...this.legal, ...this.ord].some((m) => (m & 63) === this.sel && (m >> 6 & 63) === s))) ? 'pointer' : ''; if (c !== kept) { kept = c; cv.style.cursor = c; } }, o);
    d.hidden = false; d.tabIndex = 0; this.cursor = this.side && this.mode !== 'hot' ? 52 : 12;
    d.addEventListener('keydown', (e) => { const w = { ArrowUp: 8, ArrowDown: -8, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (w) { e.preventDefault(); const q = this.yaw ? -w : w, f = this.cursor & 7; if (Math.abs(q) === 1 && (f + q < 0 || f + q > 7)) return; const n = this.cursor + q; if (n >= 0 && n < 64) this.cursor = n; const x = this.g.pos.b[this.cursor]; this.app.say(`${name(this.cursor)} ${x ? WHO[x & 7] + ' ' + SIDE2[x >> 3] : 'prázdné'}${(x & 7) === P ? ', nahoře ' + SIGN[JOB[this.g.pos.o[this.cursor]]].toLowerCase() : ''}`); this.marks(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pickSquare(this.cursor); } else if (e.key === 'Escape') this.select(-1); }, o);
    d.addEventListener('focus', () => this.marks(), o); d.addEventListener('blur', () => this.marks(), o); addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.sel >= 0) this.select(-1); }, o);
  }
}
