// Dedukce: co všechno může soupeř tajit, když vidím jen veřejné tahy a hlášení. Žádné hádání, jen výčet možností s vahami.
import { P, JOB, STEP, FWD, STRIKE, LOAD, TURN, PASS } from './pos.js?v=6';
import { Game, RULES, zone, inZone, work, wipe, fits, near } from './game.js?v=6';

// Zvyklosti hráčů, odměřené na odehraných partiích: kolikrát pravděpodobnější je pohyb kostky, který něco vyrobí, než klamný
// (na = krok vpřed, lure = krok stranou nebo zpět, spin = otočení na místě); bluff = jak ochotně nabije ten, kdo hlavici nemá; prior = jak moc lidé staví tam, kam to mají kostky blízko
export const TUNE = { na: 10, lure: 14, spin: 14, bluff: 0.5, prior: 0.8 };
const TRUE = 0.94;  // kdo hlavici má, skoro vždy ji taky použije
const CAP = 6000;

export class Belief {
  constructor(side, rules, ease = null) { // side = čí tajemství odhaduji; ease(site) = kolik tahů stojí hlavice s tímto rozmístěním
    this.side = side; this.g = new Game([null, null], rules); this.H = []; this.Z = zone(side);
    for (const a of this.Z) for (const b of this.Z) if (fits([a], b)) for (const c of this.Z) if (fits([a, b], c)) this.H.push({ site: [a, b, c], raw: 0, enr: 0, res: 0, l: 0, w: ease && TUNE.prior ? Math.exp(-ease([a, b, c]) * TUNE.prior) : 1 }); // l = ostrá hlavice v nabitém silu
    let z = 0; for (const h of this.H) z += h.w; for (const h of this.H) h.w /= z;
  }
  hot(h) { const R0 = this.g.R; return h.enr >= R0.enr && h.res >= R0.res; }
  see(m, rep) { // jeden veřejný tah a jeho hlášení
    const g = this.g, p = g.pos, O = this.side, R0 = g.R; let H = this.H;
    if (m === -1) { H = H.filter((h) => !rep.had[O] || !!h.l === rep.live[O]); for (const h of H) h.l = 0; g.strike12(rep.fire, rep); } // půlnoc bez konce: silo se otevřelo
    else {
      const me = p.turn, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, t = kind === PASS ? 0 : p.b[from] & 7; g.act(m, false, rep); g.wait[0] = g.wait[1] = -1;
      if (me === O) {
        if (kind === LOAD) { const out = []; if (R0.far) H = H.filter((h) => h.res >= R0.far === !!rep.far); for (const h of H) { if (this.hot(h)) { out.push({ ...h, enr: h.enr - R0.enr, l: 1, w: h.w * TRUE }); h.w *= 1 - TRUE; } else h.w *= TUNE.bluff; out.push(h); } H = out; }
        else if (t === P && inZone(O, to)) {
          const j = JOB[p.o[to]], q = g.queenNear(O ^ 1, to), out = [], d = to - from, f = STEP[O][FWD], lure = kind === TURN ? TUNE.spin : d === f || d === 2 * f ? TUNE.na : TUNE.lure;
          for (const h of H) { const made = h.site[j] === to && work(h, j, R0); if (q && made !== !!rep.heard) continue; if (made) h.w *= lure; out.push(h); } H = out;
        }
      } else {
        if (rep.spot !== undefined) H = H.filter((h) => h.site.reduce((n, x) => n + (x >= 0 && near(x, to) ? 1 : 0), 0) === rep.spot);
        if (rep.hit === false) H = H.filter((h) => !h.site.includes(to));
        else if (rep.hit) { const out = []; for (const h of H) { const j = h.site.indexOf(to); if (j < 0) continue; wipe(h, j); for (const s of this.Z) { const site = [...h.site]; site[j] = -1; if (s === to || !fits(site, s)) continue; site[j] = s; out.push({ ...h, site }); } } H = out; }
      }
      if (rep['see' + O] !== undefined) H = H.filter((h) => !!h.l === rep['see' + O]);
      if (rep.fled) for (const h of H) if (h.l) { h.l = 0; if (R0.keep) h.enr += R0.enr; } // hlavice se vrátila do skladu a nikdo neví, zda tam byla
    }
    if (H.length > CAP) { H.sort((a, b) => b.w - a.w); H.length = CAP; }
    let z = 0; for (const h of H) z += h.w; if (z > 0) for (const h of H) h.w /= z; else this.lost = true; this.H = H;
  }
  sum(fn) { let x = 0; for (const h of this.H) x += h.w * fn(h); return x; }
  pLive() { return this.sum((h) => h.l); }                    // pravděpodobnost, že je nabité silo ostré
  canLive() { return this.H.some((h) => h.l); }               // je to vůbec možné?
  pFar() { const f = this.g.R.far; return f ? this.sum((h) => (h.res >= f ? 1 : 0)) : 0; } // umí jeho sila dál?
  pHot() { return this.sum((h) => (this.hot(h) ? 1 : 0)); }   // má hotovou hlavici ve skladu
  sites() { const o = new Map(this.Z.map((s) => [s, [0, 0, 0]])); for (const h of this.H) h.site.forEach((x, i) => { if (x >= 0) o.get(x)[i] += h.w; }); return o; } // pole → pravděpodobnost dolu, rafinerie, výzkumu
}
