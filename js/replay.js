// Odtajněná partie: krok za krokem, s oběma trezory otevřenými.
import { Match } from './play.js?v=15';
import { Game, stock } from './game.js?v=15';
import { Hud } from './hud.js?v=15';
import { mv, PASS } from './pos.js?v=15';
const HOLD = mv(0, 0, PASS);
const $ = (s) => document.querySelector(s);

export class Replay extends Match {
  constructor(app, g) { super(app, { mode: 'replay', side: g.side ?? 0, bomb: g.bomb ?? 4, r: g.r ?? 4, mix: g.mix ?? null, sites: g.sites, id: g.id, title: g.title }); this.all = g.events; this.end_ = g.over; this.open = true; this.task = true; this.n = 0;
    this.held = new Set(); const t = new Game(this.sites, this.R); this.all.forEach((e, i) => { if (e.build) t.rebuild(...e.build); else if (e.night) t.strike12(e.keys, {}); else { if (t.frozen()) this.held.add(i); t.act(e.m, e.live, { roll: e.rep?.roll }, e.job ?? -1); } }); // místa, kde ten, kdo nabil, jen čeká; při přehrávání se přeskočí
  }
  men() { return false; } save() {}
  async start() { const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode('replay'); this.listen(); this.jump(0); this.layout(); this.turnTable(this.yaw, 0); this.land(760); this.bar(); addEventListener('keydown', (e) => this.keys(e), { signal: this.hear.signal, capture: true }); }
  keys(e) { // šipky posouvají partii, mezerník ji přehrává
    const N = this.all.length, k = e.key; if (e.altKey || e.ctrlKey || e.metaKey || !$('#okno').hidden) return; if (k === ' ' && document.activeElement?.tagName === 'BUTTON') return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -N, End: N, ' ': 0 }[k]; if (d === undefined) return; e.preventDefault(); e.stopPropagation();
    if (d === 0) { if (this.n < N || this.auto) { this.auto = !this.auto; this.bar(); this.run(); } return; } this.auto = false; if (this.busy) { if (!e.repeat) this.queue = d; return; } this.go(d);
  }
  async go(d) { const N = this.all.length; if (d === 1) await this.forward(); else { this.jump(Math.max(0, Math.min(N, this.n + d))); this.bar(); } const q = this.queue; this.queue = 0; if (q && !this.dead) this.go(q); }
  jump(n, dir = n < this.n ? -1 : 1) { // postaví stav po n krocích bez pohybu
    while (this.held.has(n)) n += dir;
    this.g = new Game(this.sites, this.R); this.eye = [null, null]; this.events = []; this.hud.wipe(); for (const e of this.all.slice(0, n)) this.record({ ...e }, true); this.n = n; if (n === this.all.length && !this.g.over && this.end_) this.g.over = this.end_; this.deal(); this.refresh(); this.words();
  }
  async forward() { // další krok s pohybem na stole
    if (this.busy || this.n >= this.all.length) return false; this.busy = true; const e = { ...this.all[this.n] }, at = this.g.midnight ? [0, 1].flatMap((i) => this.g.loaded(i)) : [], { rep, b } = this.record(e, true); this.n++;
    if (e.m !== undefined) await this.show(e.m, rep, b); else if (e.night && this.g.over?.kind !== 'mir' && !e.rep.fire.some(Boolean)) await Promise.all(at.map((s) => this.app.table.arm(this.at.get(s), false))); if (this.dead) return false; while (this.held.has(this.n)) this.record({ ...this.all[this.n++] }, true); if (this.n === this.all.length && !this.g.over && this.end_) this.g.over = this.end_; this.check(); this.refresh(); this.words(); this.busy = false; this.bar(); return this.n < this.all.length;
  }
  words() { const e = [...this.events].reverse().find((x) => !(x.m === HOLD && this.held.has(this.events.indexOf(x)))), g = this.g; let t = 'Začátek partie. Základny obou stran jsou odkryté.'; if (e?.build) t = 'Základna stojí na novém místě.'; else if (e?.night) t = 'Půlnoc: ' + [0, 1].map((i) => `${i ? 'Východ' : 'Západ'} ${e.rep.had[i] ? (e.rep.live[i] ? 'bomba' : 'maketa') : 'bez nabití'}`).join(', ') + '.'; else if (e) { const b = this.last.at(-1).b, S = g.sec[b.me], h = b.had, k = e.m >> 12 & 15; t = `${b.n}. kolo, ${b.me ? 'Východ' : 'Západ'}. ` + (e.m === HOLD ? 'Vyčkává.' : e.rep.fled ? 'Vůdce utíká z dosahu sila.' : b.cap === 6 ? 'Kontrarozvědčík chytil Vůdce, bomby i rakety jsou pryč.' : b.cap ? 'Kontrarozvědčík chytil Špióna.' : k === 7 ? 'Rampa dostala novou raketu.' : b.sab ? 'Špión sabotuje kostku.' : k === 4 ? (e.live ? 'Nabíjí bombu.' : 'Nabíjí maketu.') : b.ph && g.R.build && e.job === 3 ? 'Staví se bomba.' : S.raw > h.raw ? 'Důl těží.' : stock(S, g.R) > h.enr && !e.rep.fled ? 'Rafinerie dodává další díl.' : S.res > h.res ? 'Stanice pokročila ve výzkumu.' : b.saw?.some((x) => x && x.was === null) ? 'Vůdce překročil oponu.' : e.rep.saved !== undefined ? 'Raketa zasáhla, ale zásoby zachránila Civilní obrana.' : e.rep.clean !== undefined ? 'Civilní obrana uklidila spáleniště.' : e.rep.hit ? 'Raketa zasáhla základnu.' : h.st && S.st.some((x, j) => x > h.st[j]) ? 'Skladiště převzalo zásoby.' : b.ph && g.R.build && (e.job ?? -1) < 0 ? 'Tichá noc.' : ''); } this.hud.say(t); }
  bar() { // magnetofon: klapky posouvají záznam
    const N = this.all.length, go = (n) => { this.auto = false; if (!this.busy) { this.jump(Math.max(0, Math.min(N, n))); this.bar(); } }, ic = (d) => `<svg viewBox="0 0 40 30" aria-hidden="true"><path d="${d}"/></svg>`;
    this.hud.job([{ t: 'Na začátek', html: ic('M8 6H12V24H8ZM30 6V24L14 15Z'), off: !this.n, go: () => go(0) }, { t: 'Zpět', html: ic('M27 5V25L11 15Z'), off: !this.n, go: () => go(this.n - 1) }, { t: this.auto ? 'Zastavit' : 'Přehrát', html: this.auto ? ic('M11 6H29V24H11Z') : ic('M12 4V26L32 15Z'), off: this.n >= N, go: () => { this.auto = !this.auto; this.bar(); this.run(); } }, { t: 'O krok dál', html: ic('M10 5V25L24 15ZM26 5H30V25H26Z'), off: this.n >= N, go: () => { this.auto = false; this.forward(); } }, { t: 'Na konec', html: ic('M10 6V24L26 15ZM28 6H32V24H28Z'), off: this.n >= N, go: () => go(N) }], this.auto ? 2 : 1);
  }
  async run() { while (this.auto && !this.dead && !this.busy) { const more = await this.forward(); if (!more) { this.auto = false; if (!this.dead) this.bar(); return; } await new Promise((r) => setTimeout(r, 700)); } }
}
