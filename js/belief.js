// Dedukce: co všechno může soupeř tajit, když vidím jen veřejné tahy a hlášení. Žádné hádání, jen výčet možností s vahami.
import { JOB, LOAD, PASS } from './pos.js?v=12';
import { Game, zone, wipe, fits, sites, stock } from './game.js?v=12';

// Zvyklosti hráčů: idle = jak uvěřitelný je tah, ve kterém by podle této možnosti nemohlo pracovat nic; bluff = jak ochotně nabije ten, kdo bombu nemá, reply = a jak ochotně tím odpoví; sure = kolikrát častěji je bomba hotová, než by vyšlo z prostého výčtu (změřeno na partiích); prior = jak moc lidé staví tam, kam to mají kostky blízko; shy = jak neradi pracují vedle cizího Špióna
export const TUNE = { idle: 0.1, waste: 0.1, bluff: 0.15, prior: 0.5, shy: 0.4, reply: 0.3, sure: 7 };
const TRUE = 0.94;  // kdo hlavici má, skoro vždy ji taky použije
const CAP = 9000;

export class Belief {
  constructor(side, rules, ease = null) { // side = čí tajemství odhaduji; ease(site) = kolik tahů stojí hlavice s tímto rozmístěním
    this.side = side; this.g = new Game([null, null], rules); this.H = []; this.Z = zone(side, this.g.R);
    for (const a of this.Z) for (const b of this.Z) if (fits([a], b)) for (const c of this.Z) if (fits([a, b], c)) this.H.push({ site: [a, b, c], raw: 0, enr: 0, res: 0, bomb: 0, l: 0, w: ease && TUNE.prior ? Math.exp(-ease([a, b, c]) * TUNE.prior) : 1 }); // bomb = hotové ve skladu, l = ostrá hlavice v nabitém silu
    let z = 0; for (const h of this.H) z += h.w; for (const h of this.H) h.w /= z;
  }
  count(h) { const R0 = this.g.R; return R0.ramp ? h.enr : stock(h, R0) + (h.l ? R0.enr : 0); } // co by viděl cizí Vůdce
  hot(h) { const R0 = this.g.R; return R0.forge ? h.bomb > 0 : h.enr >= R0.enr && h.res >= R0.res; }
  made(h) { const R0 = this.g.R; if (R0.forge) while (h.enr >= R0.enr && h.res >= R0.res) { h.enr -= R0.enr; h.bomb++; } return h; } // s velkou zásobou uranu vzniknou i dvě naráz
  see(m, rep) { // jeden veřejný tah a jeho hlášení
    const g = this.g, p = g.pos, O = this.side, R0 = g.R; let H = this.H;
    if (m === -1) { H = H.filter((h) => !rep.had[O] || !!h.l === rep.live[O]); for (const h of H) h.l = 0; g.strike12(rep.fire, rep); } // půlnoc bez konce: silo se otevřelo
    else {
      const me = p.turn, kind = m >> 12 & 15, from = m & 63, to = m >> 6 & 63, t = kind === PASS ? 0 : p.b[from] & 7; const answer = !!g.fuse; g.act(m, false, rep); g.wait[0] = g.wait[1] = -1;
      if (me === O) {
        if (kind === LOAD) { const out = []; for (const h of H) { if (this.hot(h)) { out.push({ ...h, enr: h.enr - (R0.forge ? 0 : R0.enr), bomb: h.bomb - (R0.forge ? 1 : 0), l: 1, w: h.w * TRUE * TUNE.sure }); h.w *= 1 - TRUE; } else h.w *= answer ? TUNE.reply : TUNE.bluff; out.push(h); } H = out; }
        if (!p.ph && kind !== PASS) { // konec tahu: něco z toho, co mohlo pracovat, pracovalo
          const M = new Map(), add = (h, w) => { const k = (h.site[0] & 63 | (h.site[1] & 63) << 6 | (h.site[2] & 63) << 12 | h.raw << 18 | h.enr << 22 | h.res << 26 | h.l << 29) + h.bomb * 2 ** 30 + (h.site.includes(-1) ? 2 ** 40 : 0), x = M.get(k); if (x) x.w += w; else { h.w = w; M.set(k, h); } }, q = [], hear = new Map();
          const can = new Int8Array(64).fill(-1); for (const s of this.Z) if (p.works(O, s) >= 0) { can[s] = JOB[p.works(O, s)]; hear.set(s, g.spyNear(O ^ 1, s)); }
          for (const h of H) { q.length = 0; let z = 0, use = false; const live = (h.l ? R0.enr : 0) + h.bomb * R0.enr; for (let j = 0; j < 3; j++) { const s = h.site[j]; if (s < 0 || can[s] !== j || (j === 1 && !h.raw) || (j === 2 && h.res >= R0.res)) continue; const need = j === 0 ? (h.raw + h.enr + live < R0.enr ? 1 : 0.25) : j === 1 ? (h.enr + live < R0.enr ? 1.3 : 0.3) : 1, w = need * (hear.get(s) ? TUNE.shy : 1); if (need >= 1) use = true; q.push(j, w); z += w; }
            if (!q.length) { if (!rep.heard) add(h, h.w * TUNE.idle); continue; } if (!use) h.w *= TUNE.waste; for (let i = 0; i < q.length; i += 2) { const j = q[i]; if (hear.get(h.site[j]) !== !!rep.heard) continue; const x = { ...h }; if (j === 0) x.raw = Math.min(15, x.raw + 1); else if (j === 1) { x.raw--; x.enr = Math.min(15, x.enr + 1); } else x.res++; add(this.made(x), h.w * q[i + 1] / z); } }
          H = [...M.values()];
        }
      } else {
        if (rep.hit === false) H = H.filter((h) => !h.site.includes(to));
        else if (rep.hit) { const out = []; for (const h of H) { const j = h.site.indexOf(to); if (j < 0) continue; if (rep.saved === undefined) wipe(h, j); h.site = [...h.site]; h.site[j] = -1; /* pole sdílí víc možností */ const F = sites(h.site, O, g.burnt, R0); if (!F.length) out.push(h); for (const s of F) { const site = [...h.site]; site[j] = s; out.push({ ...h, site }); } } H = out; }
      }
      if (rep.disarm && me !== O) for (const h of H) { h.bomb = 0; h.l = 0; } // chytil jsem mu Vůdce: bomby jsou pryč
      const n = rep.count?.[O ^ 1]; if (n !== undefined && n !== null) H = H.filter((h) => this.count(h) === n); // cizí Vůdce je za oponou a vidí
      if (rep.fled) for (const h of H) if (h.l) { h.l = 0; if (R0.forge) h.bomb++; else h.enr += R0.enr; } // hlavice se vrátila do skladu a nikdo neví, zda tam byla
    }
    if (H.length > CAP) { H.sort((a, b) => b.w - a.w); H.length = CAP; }
    let z = 0; for (const h of H) z += h.w; if (z > 0) for (const h of H) h.w /= z; else this.lost = true; this.H = H;
  }
  sum(fn) { let x = 0; for (const h of this.H) x += h.w * fn(h); return x; }
  pLive() { return this.sum((h) => h.l); }                    // pravděpodobnost, že je nabité silo ostré
  canLive() { return this.H.some((h) => h.l); }               // je to vůbec možné?
  pHot() { const a = this.sum((h) => (this.hot(h) ? 1 : 0)) * TUNE.sure; return a / (a + 1 - a / TUNE.sure); }   // má hotovou hlavici ve skladu
  sites() { const o = new Map(this.Z.map((s) => [s, [0, 0, 0]])); for (const h of this.H) h.site.forEach((x, i) => { if (x >= 0) o.get(x)[i] += h.w; }); return o; } // pole → pravděpodobnost dolu, rafinerie, výzkumu
}
