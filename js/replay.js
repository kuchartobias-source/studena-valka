// Odtajněná partie: krok za krokem, s oběma trezory otevřenými.
import { Match } from './play.js?v=1';
import { Game } from './game.js?v=1';
import { Hud } from './hud.js?v=1';
const $ = (s) => document.querySelector(s);

export class Replay extends Match {
  constructor(app, g) { super(app, { mode: 'replay', side: g.side ?? 0, sites: g.sites, id: g.id, title: g.title }); this.all = g.events; this.end_ = g.over; this.open = true; this.task = true; this.n = 0; }
  men() { return false; } save() {}
  async start() { const T = this.app.table; this.hud = new Hud($('#hra'), this); this.hud.mode('replay'); this.listen(); this.jump(0); this.layout(); this.turnTable(this.yaw, 0); this.land(760); this.bar(); }
  jump(n) { // postaví stav po n krocích bez pohybu
    this.g = new Game(this.sites); this.events = []; this.seeN = [null, null]; this.hud.wipe(); for (const e of this.all.slice(0, n)) this.record({ ...e }, true); this.n = n; if (n === this.all.length && !this.g.over && this.end_) this.g.over = this.end_; this.deal(); this.refresh(); this.words();
  }
  async forward() { // další krok s pohybem na stole
    if (this.busy || this.n >= this.all.length) return false; this.busy = true; const e = { ...this.all[this.n] }, at = this.g.midnight ? [0, 1].flatMap((i) => this.g.loaded(i)) : [], { rep, b } = this.record(e, true); this.n++;
    if (e.m !== undefined) await this.show(e.m, rep, b); else if (e.night && !this.g.over) await Promise.all(at.map((s) => this.app.table.arm(this.at.get(s), false))); if (this.dead) return false; if (this.n === this.all.length && !this.g.over && this.end_) this.g.over = this.end_; this.check(); this.refresh(); this.words(); this.busy = false; this.bar(); return this.n < this.all.length;
  }
  words() { const e = this.events.at(-1), g = this.g; let t = 'Začátek partie. Objekty obou stran jsou odkryté.'; if (e?.build) t = `Objekt přestavěn na jiné místo.`; else if (e?.night) t = 'Půlnoc: ' + [0, 1].map((i) => `${i ? 'Východ' : 'Západ'} ${e.rep.had[i] ? (e.rep.live[i] ? 'ostrá' : 'maketa') : 'bez nabití'}`).join(', ') + '.'; else if (e) { const S = g.sec[this.lastB.me], h = this.lastB.had, k = e.m >> 12 & 15; t = `${Math.ceil(g.ply / 2)}. kolo, ${this.lastB.me ? 'Východ' : 'Západ'}. ` + (k === 4 ? (e.live ? 'Nabíjí ostrou hlavici.' : 'Nabíjí maketu.') : S.raw > h.raw ? 'Těží uran.' : S.enr > h.enr ? 'Obohacuje uran.' : S.res > h.res ? 'Dokončuje výzkum.' : e.rep.hit ? 'Raketa zasáhla objekt.' : ''); } this.hud.say(t); }
  bar() { const N = this.all.length, go = (n) => { this.auto = false; if (!this.busy) { this.jump(Math.max(0, Math.min(N, n))); this.bar(); } }; this.hud.job([{ t: '⏮', html: '|&lt;', cls: 'svetle', label: 'Na začátek', off: !this.n, go: () => go(0) }, { t: 'Zpět', cls: 'svetle', off: !this.n, go: () => go(this.n - 1) }, { t: this.auto ? 'Zastavit' : 'Přehrát', off: this.n >= N, go: () => { this.auto = !this.auto; this.bar(); this.run(); } }, { t: 'Dál', cls: 'svetle', off: this.n >= N, go: () => { this.auto = false; this.forward(); } }, { t: 'Na konec', html: '&gt;|', cls: 'svetle', label: 'Na konec', off: this.n >= N, go: () => go(N) }, { t: 'Kryt', cls: 'svetle jen-uzky', label: 'Zpět do krytu', go: () => this.app.home() }]); }
  async run() { while (this.auto && !this.dead && !this.busy) { const more = await this.forward(); if (!more) { this.auto = false; if (!this.dead) this.bar(); return; } await new Promise((r) => setTimeout(r, 700)); } }
}
