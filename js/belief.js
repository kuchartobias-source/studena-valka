// Dedukce: co všechno může soupeř tajit, když vidím jen veřejné tahy a hlášení. Žádné hádání, jen výčet možností s vahami.
import { P, N, R, JOB, STEP, FWD, STRIKE, LOAD, PROMO, CASTLE } from './pos.js?v=3';
import { Game, RULES, zone, inZone, work, wipe, corners, fits } from './game.js?v=3';

// Zvyklosti hráčů, odměřené na odehraných partiích: lure = kolikrát pravděpodobnější je návštěva, která něco vyrobí, než klamná
// (na = při kroku vpřed, který by hráč udělal i kvůli šachům; lure = při kroku stranou, zpět nebo braní);
// bluff = jak ochotně nabije ten, kdo hlavici nemá, proti tomu, kdo ji má; prior = jak moc lidé staví tam, kam to mají kostky blízko
export const TUNE = { na: 12, lure: 60, bluff: 0.3, prior: 0.8 };
const TRUE = 0.94;  // kdo hlavici má, skoro vždy ji taky použije
const CAP = 6000;

export class Belief {
  constructor(side, rules, ease = null) { // side = čí tajemství odhaduji; ease(site) = kolik tahů stojí hlavice s tímto rozmístěním
    this.side = side; this.g = new Game([null, null], rules); this.H = [];
    this.Z = zone(side, { ...RULES, ...rules });
    for (const a of this.Z) for (const b of this.Z) if (fits([a], b)) for (const c of this.Z) if (fits([a, b], c)) this.H.push({ site: [a, b, c], raw: 0, enr: 0, res: 0, l: [0, 0], w: ease && TUNE.prior ? Math.exp(-ease([a, b, c]) * TUNE.prior) : 1 }); // l = ostrá hlavice v levém a pravém rohu
    let z = 0; for (const h of this.H) z += h.w; for (const h of this.H) h.w /= z;
  }
  hot(h) { const R0 = this.g.R; return h.enr >= R0.enr && h.res >= R0.res; }
  see(m, rep) { // jeden veřejný tah a jeho hlášení
    const g = this.g, p = g.pos, O = this.side, R0 = g.R, C = corners(O); let H = this.H;
    const strip = (c) => { for (const h of H) if (h.l[c]) { h.l = [...h.l]; h.l[c] = 0; } };
    if (m === -1) { // půlnoc bez konce: sila se otevřela
      H = H.filter((h) => !rep.had[O] || !!(h.l[0] || h.l[1]) === rep.live[O]); strip(0); strip(1); g.strike12([false, false], rep);
    } else {
      const me = p.turn, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, t = p.b[from] & 7;
      g.act(m, false, rep); if (g.wait[O] >= 0) g.wait[O] = -1; if (g.wait[O ^ 1] >= 0) g.wait[O ^ 1] = -1;
      if (me === O) {
        if (kind === LOAD) { const c = C.indexOf(from), out = []; for (const h of H) { if (this.hot(h)) { const l = [...h.l]; l[c] = 1; out.push({ ...h, enr: h.enr - R0.enr, l, w: h.w * TRUE }); h.w *= 1 - TRUE; } else h.w *= TUNE.bluff; out.push(h); } H = out; }
        else if (t === R && C.includes(from)) strip(C.indexOf(from)); else if (kind === CASTLE) strip(to > from ? 1 : 0);
        if (t === P && kind < PROMO && inZone(O, to, R0)) {
          const j = JOB[p.o[to]], q = g.queenNear(O ^ 1, to), out = [], d = to - from, f = STEP[O][FWD], lure = d === f || d === 2 * f ? TUNE.na : TUNE.lure;
          for (const h of H) { const made = h.site[j] === to && work(h, j, R0); if (q && made !== !!rep.heard) continue; if (made) h.w *= lure; out.push(h); }
          H = out;
        }
      } else {
        if (rep.spot !== undefined) H = H.filter((h) => h.site.includes(to) === rep.spot);
        if (rep.hit === false) H = H.filter((h) => !h.site.includes(to));
        else if (rep.hit) { const out = []; for (const h of H) { const j = h.site.indexOf(to); if (j < 0) continue; wipe(h, j); for (const s of this.Z) { const site = [...h.site]; site[j] = -1; if (s === to || !fits(site, s)) continue; site[j] = s; out.push({ ...h, site, w: h.w }); } } H = out; }
        if (rep.booty !== undefined) { const c = C.indexOf(to); H = H.filter((h) => !!h.l[c] === rep.booty); strip(c); }
      }
      if (rep['see' + O] !== undefined) { const q = C.map((s) => g.loaded(O).includes(s) && g.queenNear(O ^ 1, s)); H = H.filter((h) => !!((q[0] && h.l[0]) || (q[1] && h.l[1])) === rep['see' + O]); }
    }
    if (H.length > CAP) { H.sort((a, b) => b.w - a.w); H.length = CAP; }
    let z = 0; for (const h of H) z += h.w; if (z > 0) for (const h of H) h.w /= z; else this.lost = true;
    this.H = H;
  }
  sum(fn) { let x = 0; for (const h of this.H) x += h.w * fn(h); return x; }
  pLive(c = -1) { return this.sum((h) => (c < 0 ? h.l[0] || h.l[1] : h.l[c]) ? 1 : 0); }   // pravděpodobnost ostrého sila (v rohu c, nebo kdekoli)
  canLive(c = -1) { return this.H.some((h) => (c < 0 ? h.l[0] || h.l[1] : h.l[c])); }      // je to vůbec možné?
  pHot() { return this.sum((h) => (this.hot(h) ? 1 : 0)); }                                // má hotovou hlavici ve skladu
  sites() { const o = new Map(this.Z.map((s) => [s, [0, 0, 0]])); for (const h of this.H) h.site.forEach((x, i) => { if (x >= 0) o.get(x)[i] += h.w; }); return o; } // pole → pravděpodobnost dolu, rafinerie, výzkumu
}
