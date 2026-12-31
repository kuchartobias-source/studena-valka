// Co má hráč u sebe: kolo od dveří a nalezené jističe leží v pravém dolním rohu, dokud se nevrátí na své místo.
// Obrázky nejsou nakreslené, vyfotí se skutečné věci z krytu. Při partii je v rohu dálnopis, tam se nic neukazuje.
import { part, watch } from './tajemstvi.js?v=17';
import { rot, chain, scale } from './mat.js?v=17';

const THINGS = { // síť, jak je vysoká, jak je natočená k hráči a kolik z ní zabere obrázek
  kolo: { name: 'kolo od dveří', mesh: 'v_kolo', h: 2.5, R: chain(rot(-0.32, 1, 0, 0), rot(0.38, 0, 1, 0)), view: 2.8, alt: '<circle cx="50" cy="50" r="38" fill="none" stroke="#a8281a" stroke-width="8"/><path d="M50 50L84 61M50 50L24 76M50 50L42 13" stroke="#a8281a" stroke-width="7"/><circle cx="50" cy="50" r="10" fill="#a9ada6"/>' },
  lustr: { name: 'jistič', mesh: 'jistic', h: 0.92, R: chain(rot(0.5, 1, 0, 0), rot(-0.2, 0, 1, 0), rot(-0.6, 0, 0, 1)), view: 1.08, light: 3.2, alt: '<circle cx="50" cy="52" r="24" fill="#2a2826"/><path d="M50 10C63 28 63 72 50 90C37 72 37 28 50 10Z" fill="#1b1a18"/><path d="M48 20H52V44H48Z" fill="#efe8d3"/>' },
};
THINGS.zarivky = { ...THINGS.lustr, R: chain(rot(0.5, 1, 0, 0), rot(-0.2, 0, 1, 0), rot(0.4, 0, 0, 1)) };
const near = 2.6; // věc v ruce je kousek před očima, aby ji nezakryl nábytek

export class Pocket {
  constructor(app) { this.app = app; this.el = document.querySelector('#kapsa'); this.away = new Set(); watch(() => this.draw()); this.draw(); }
  picture(k) { const t = this.app.table, T = THINGS[k]; if (t.flat) return `<svg viewBox="0 0 100 100">${T.alt}</svg>`; const c = t.photo(T.mesh, T.R, T.view, 256, T.light); return c; }
  draw() {
    const has = Object.keys(THINGS).filter((k) => part(k) === 1), old = Object.fromEntries([...this.el.children].map((e) => [e.dataset.k, e]));
    this.el.replaceChildren(...has.map((k) => { let e = old[k]; if (!e) { e = document.createElement('span'); e.dataset.k = k; const p = this.picture(k); typeof p === 'string' ? e.innerHTML = p : e.append(p); } e.classList.toggle('pryc', this.away.has(k)); return e; }));
    this.el.setAttribute('aria-label', has.length ? `U sebe máte: ${has.map((k) => THINGS[k].name).join(', ')}` : ''); this.el.hidden = !has.length;
  }
  // Místo v rohu jako poloha ve světě, kde věc vypadá stejně velká a stejně natočená jako její obrázek
  at(k) {
    const t = this.app.table, e = this.el.querySelector(`[data-k="${k}"]`), r = e?.getBoundingClientRect(), T = THINGS[k], c = t.free; if (!r?.width || !c) return null;
    const px = r.width * T.h / T.view, s = near * 2 * Math.tan(c.fov / 2) * px / (T.h * t.h), b = t.cv.getBoundingClientRect(), X = r.left + r.width / 2 - b.left, Y = r.top + r.height / 2 - b.top;
    const tn = Math.tan(c.fov / 2), x = (X / t.w * 2 - 1 - (c.sx || 0)) * tn * t.w / t.h, y = (1 - 2 * Y / t.h - (c.sy || 0)) * tn; // v rohu se na věc kouká zboku, proto se k hráči natočí
    return t.hold(c, X, Y, px / Math.hypot(1, x, y), T.h * s, chain(rot(-Math.atan(x), 0, 1, 0), rot(Math.atan2(y, Math.hypot(1, x)), 1, 0, 0), T.R, scale(s)));
  }
  async take(k, thing, ms = 620) { // věc z ruky doletí do rohu
    const t = this.app.table; this.away.add(k); this.draw(); const to = this.at(k); if (to) await t.carry(thing, to, ms); this.away.delete(k); this.draw();
  }
}
