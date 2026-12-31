// Počítačový velitel. Vidí jen to, co by viděl člověk na jeho místě: desku, veřejná hlášení a vlastní tajný list.
// Oceňuje postavení (zbrojení, sila, Špióni, rakety, hlídky, Vůdce) a k němu úsudek o soupeři (belief.js); zkouší všechny své pohyby.
import { P, N, B, R, Q, K, C, JOB, KJ, NJ, RAY, ROLL, ROLL2, SPIN, STEP, RIGHT, LEFT, STRIKE, LOAD, TURN, PASS, ARM, LANE, Pos, mv, half } from './pos.js?v=16';
import { RULES, zone, inZone, near, work, fits, stock, haul, begin } from './game.js?v=16';
import { Belief, TUNE } from './belief.js?v=16';

// ---------- vzdálenost kostky k práci ----------
const ST = 64 * 24;
const FARS = {}; // sloupec zavřený kostkám (−1 = žádný, v očích Západu) → tabulka
const far = (shut) => { if (FARS[shut]) return FARS[shut]; const FAR = FARS[shut] = []; // FAR[objekt][pole objektu − 16][pole kostky * 24 + orientace] = nejméně pohybů, než kostka stojí na objektu správným znakem nahoru (0 = už pracuje) (z pohledu Západu)
  const next = Array.from({ length: ST }, () => []), prev = Array.from({ length: ST }, () => []);
  for (let s = 8; s < 32; s++) if ((s & 7) !== shut) for (let o = 0; o < 24; o++) { // kostky žijí na 2.–4. řadě a smějí se otočit na místě
    const a = s * 24 + o, add = (to, w) => { next[a].push(to * 24 + w); prev[to * 24 + w].push(a); };
    for (let d = 0; d < 4; d++) { if (d === RIGHT && (s & 7) === 7 || d === LEFT && !(s & 7)) continue; const to = s + STEP[0][d]; if (to >= 8 && to < 32 && (to & 7) !== shut) add(to, ROLL[o * 4 + d]); }
    for (const w of SPIN[o]) add(s, w);
    if (s < 16) add(s + 16, ROLL2[o]);
  }
  for (let i = 0; i < 3; i++) FAR.push(Array.from({ length: 16 }, (_, f) => {
    const d = new Uint8Array(ST).fill(99), q = []; for (let o = 0; o < 24; o++) if (JOB[o] === i) { d[(16 + f) * 24 + o] = 0; q.push((16 + f) * 24 + o); }
    for (let k = 0; k < q.length; k++) for (const a of prev[q[k]]) if (d[a] === 99) { d[a] = d[q[k]] + 1; q.push(a); }
    return d;
  }));
  return FAR;
};
const shut = (side, R0) => (R0.lane ? (side ? 7 - LANE : LANE) : -1);
const own = (side, s) => (side ? 63 - s : s);
export const dice = (p, side) => { const o = [], c = P | side << 3; for (let s = 0; s < 64; s++) { if (p.b[s] === c) o.push(own(side, s) * 24 + p.o[s]); else if (p.u[s] && p.b[s] === (N | side << 3)) o.push(ST + own(side, s) * 24 + p.u[s] - 1); } return o; }; // + ST = stojí na ní Kontrarozvědčík: pracuje, ale napřed musí odskočit

// Kolik pohybů zhruba chybí do hotové hlavice: každá práce je jeden tah (dva pohyby), k tomu cesta kostek na místa
const A = [new Uint8Array(16), new Uint8Array(16), new Uint8Array(16)];
export function tempi(D, side, X, R0, b = null) {
  if (X.bomb > 0) return 0;
  const nV = Math.max(0, R0.res - X.res), nO = Math.max(0, R0.enr - X.enr), nU = Math.max(0, nO - X.raw), n = D.length, need = [nU, nO, nV], use = [];
  const make = R0.build ? 2 : 0; /* nakonec ještě směna, ve které se bomba staví */ if (!nV && !nO) return make; if (!n) return 60;
  let T = make + 2 * (nU + nO + nV); const no = shut(side, R0), FAR = far(no), wide = no < 0 ? 16 : 14;
  for (let i = 0; i < 3; i++) {
    if (!need[i]) continue; use.push(i); const at = X.site[i], a = A[i];
    if (at >= 0) { const w = own(side, at), F = FAR[i][w - 16], on = b ? b[at] : 0, pen = !on ? 0 : on >> 3 === side ? 1 : 2; for (let k = 0; k < n; k++) { const d = D[k] % ST, f = F[d]; a[k] = f + (pen && (d / 24 | 0) !== w ? pen : 0) + (f && d !== D[k] ? 1 : 0); } }
    else for (let k = 0; k < n; k++) { let x = 0; for (let f = 0; f < 16; f++) if ((f & 7) !== no) x += Math.min(12, FAR[i][f][D[k] % ST]); a[k] = x / wide; }
  }
  // každé práci jiná kostka, nejlevnější přiřazení
  let best = 99; const [i, j, l] = use;
  for (let x = 0; x < n; x++) {
    const a = A[i][x]; if (a >= best) continue; if (use.length === 1) { best = a; continue; }
    for (let y = 0; y < n; y++) {
      if (y === x) continue; const b = a + A[j][y]; if (b >= best) continue; if (use.length === 2) { best = b; continue; }
      for (let z = 0; z < n; z++) if (z !== x && z !== y) { const c = b + A[l][z]; if (c < best) best = c; }
    }
  }
  return T + 0.9 * Math.min(best, 40);
}

// ---------- povahy ----------
const EVEN = { econ: 1, spy: 1, rocket: 1, guard: 1, scout: 1, bluff: 0, risk: 0, nerv: 0 };
// econ = zbrojení, spy = Špión, rocket = Rakety, guard = kontrarozvědka, scout = zvědavost Vůdce, bluff = chuť blafovat, risk = klíč, nerv = kdy neustoupit;
// rush = Vůdce hned za oponu, burn = palba i naslepo, mist = víc kostek s Rafinací proti cizímu Vůdci, shy = Vůdce mimo dostřel, shield = Skladiště u základen, sab = chuť sabotovat
export const STYLES = {
  vyvazeny: { ...EVEN, shield: 2, guard: 1.6, scout: 0, shy: 1, bluff: 0.1, mir: 0.3 },                                    // pevnost
  sachista: { ...EVEN, spy: 2, sab: 2, rocket: 1.8, econ: 0.8, scout: 0.5, bluff: -0.1, mir: 0.15 },                    // Špión najde, Raketa zničí
  zbrojar: { econ: 1.6, spy: 0, rocket: 0, guard: 0.3, scout: 0, bluff: -0.3, risk: 0.1, nerv: 0 },  // už neslouží, jen ve starých partiích
  blafar: { ...EVEN, mist: 1, bluff: 0.35, risk: 0.1, nerv: 0.1, mir: 0.15 },                                   // klamání
  holubice: { ...EVEN, rush: 4, spy: 0.8, bluff: -0.1, risk: -0.5, nerv: -0.1, mir: 0.75 },                     // Vůdce hned za oponu
  hazarder: { ...EVEN, burn: 0.7, rocket: 1.5, scout: 0, bluff: 0.2, risk: 0.4, nerv: 0.2 },                     // plošná palba
};
const sig = (x) => 1 / (1 + Math.exp(-x));
const STEP1 = 10, QV = 45, AMMO = 18, STAY = 10; // cena jednoho pohybu, Špióna a rakety
const kin = (side, s) => (side ? 7 - (s >> 3) : s >> 3); // řada z pohledu majitele (0 = domácí)

// Kolik pohybů stojí první díl z daného rozmístění na začátku partie
export const ease = (side, R0) => { const D = dice(begin(R0), side), one = { lane: R0.lane, enr: 1, res: 1 }; return (site) => tempi(D, side, { site, raw: 0, enr: 0, res: 0 }, one); };

export class Brain {
  constructor(side, style = STYLES.vyvazeny, { noise = 6, rules, rnd = Math.random } = {}) {
    this.side = side; this.st = style; this.noise = noise; this.rnd = rnd; this.R = { ...RULES, ...rules };
    this.foe = new Belief(side ^ 1, this.R, ease(side ^ 1, this.R)); this.me = new Belief(side, this.R, ease(side, this.R)); this.n = 0; this.last = 0;
  }
  // Tajné rozmístění: spíš pohodlné, ale pokaždé jiné
  static layout(side, rnd = Math.random, R0 = RULES) {
    const E = ease(side, R0), Z = zone(side, R0), all = []; let z = 0;
    for (const a of Z) for (const b of Z) if (fits([a], b)) for (const c of Z) if (fits([a, b], c)) { const site = [a, b, c], w = Math.exp(-E(site) / 1.2); z += w; all.push([z, site]); }
    const r = rnd() * z; return all.find((x) => x[0] >= r)[1];
  }
  sync(log) { while (this.n < log.length) { const { m, rep } = log[this.n++]; this.foe.see(m, rep); this.me.see(m, rep); } }

  // Kam po zásahu přestavět objekt
  rebuild(g) {
    this.sync(g.log); const S = g.sec[this.side], j = S.site.indexOf(-1), D = dice(g.pos, this.side), b = g.pos.b; let best = -1e9, at = -1; const col = [0, 0];
    for (let s = 0; s < 64; s++) if (b[s] === (B | (this.side ^ 1) << 3)) col[(s ^ s >> 3) & 1] += g.pos.o[s] ? 0.4 : 1;
    for (const s of g.freeSites(this.side)) { const site = [...S.site]; site[j] = s; const v = -tempi(D, this.side, { ...S, site }, this.R) * 10 - col[(s ^ s >> 3) & 1] * 8 - (g.spyNear(this.side ^ 1, s) ? 14 : 0) + this.rnd() * 14; if (v > best) { best = v; at = s; } }
    return at;
  }
  // Půlnoc, nabili oba: otočit klíčem? Neotočí-li soupeř, získám 3 místo 1, otočí-li, ztratím -1 místo 0. Vyplatí se to, dokud otočí s pravděpodobností pod 2/3.
  // V rovnováze tedy otáčím ve 2/3 : q případů (q = jak moc věřím, že má bombu); povaha to posune, jen hazardér otočí vždycky. Do r < 11 byl zánik 0 : 0 a klíč nechávala jen povaha.
  rate(q) { const m = this.st.mir || 0; if (!this.R.doom) return 1 - m; return m || this.st === EVEN ? Math.max(0.1, Math.min(1, Math.min(1, 2 / (3 * q + 1e-9)) - (m ? (m - 0.15) * 0.6 : 0))) : 1; }
  midnight(g) { this.sync(g.log); if (!g.live(this.side)) return false; const q = this.q = this.foe.pLive(); if (this.R.key) return this.rnd() < this.rate(q); return (1 - q) * 3 + this.st.risk * 0.5 > 2 * (1 - q * this.turns(this.me.pLive())) + (this.rnd() - 0.5) * 0.02 * this.noise; }
  both() { if (this.R.doom) return 1 / 3; const a = 1 - (this.st.mir || 0); return 0.25 * (1 + 2 * a); } // co čekám, když mají bombu oba: soupeř otočí asi třikrát ze čtyř
  fires(q) { return 1 + 2 * this.rate(q); } // a když má soupeř maketu
  turns(q) { return sig((0.37 - q) / 0.07); } // jak pravděpodobně otočí ten, kdo má bombu a mému silu věří na q

  // ---------- postavení z mého pohledu ----------
  siloSteps(p, side) { let n = 99; const k = p.k[side ^ 1] >> 3; for (let s = 0; s < 64; s++) if (p.b[s] === (R | side << 3)) { const h = (k - (s >> 3)) * (side ? -1 : 1), d = p.o[s] ? 0 : h > this.R.range ? h - this.R.range : Math.max(0, -this.R.back - h), r = Math.max(0, 3 - kin(side, s)); let pen = 0; if (d) { const f = s + (side ? -8 : 8), x = p.b[f]; if (x) pen = 0.6; } n = Math.min(n, d + pen + (d ? 0 : r * 0.05)); } return n; }
  // Kolik tahů potřebuje Vůdce strany side, aby zmizel z dosahu nabitého sila s? 99 = utéct nejde
  escape(p, side, s) {
    const k = p.k[side], F = side ^ 1, R0 = this.R, safe = (q) => { const d = ((q >> 3) - (s >> 3)) * (F ? -1 : 1); return d < -R0.back || d > R0.range; }; if (safe(k)) return 0; let L = [[k, -1]]; const seen = new Uint8Array(64); seen[k] = 1; this.way = -1;
    for (let n = 1; n <= R0.fuse; n++) { const M = []; for (const [q, f] of L) for (const y of KJ[q]) { if (seen[y] || p.b[y] || R0.lane && (y & 7) === LANE) continue; seen[y] = 1; const a = f < 0 ? y : f; if (safe(y)) { this.way = a; return n; } M.push([y, a]); } L = M; } return 99;
  }
  // Kolika skoky doskočí Kontrarozvědčík strany side na pole k? (na své půlce, nejvýš tři; 9 = nestihne to)
  leaps(p, side, k) {
    if (!half(side, k)) return 9; const c = N | side << 3, die = P | side << 3, seen = new Uint8Array(64); seen[k] = 1; let L = [k];
    for (let n = 1; n < 4; n++) { const M = []; for (const s of L) for (const y of NJ[s]) { if (seen[y] || !half(side, y)) continue; seen[y] = 1; if (p.b[y] === c) return n; if (!p.b[y] || p.b[y] === die) M.push(y); } L = M; } return 9;
  }
  place(g, p, X) { // X = můj tajný list po pohybu
    const me = this.side, foe = me ^ 1, st = this.st, b = p.b, D = dice(p, me), T = tempi(D, me, X, this.R, b), S = this.siloSteps(p, me), c = me << 3, F = foe << 3, inF = !!g.fuse; let v = -STEP1 * (st.econ * Math.min(T, 40) + Math.min(S, 5) * (inF ? 1.6 : 1.04));
    if (T <= 0) v -= 0; v += (X.raw > this.R.enr - X.enr ? -1 : 0);
    let spyF = false;
    for (let s = 0; s < 64; s++) {
      const x = b[s]; if (!x) continue; const t = x & 7;
      if (x === (Q | c)) {
        if (half(foe, s)) { let u = this.U[s]; for (const y of KJ[s]) u += this.U[y]; v += st.spy * 13 * Math.min(1.5, u); if (p.hunted(s, foe)) v -= this.R.ramp ? 18 * Math.max(0.6, st.spy) : QV; else { let h = 0; for (const y of KJ[s]) if (b[y] === (N | F)) h++; v -= h; } }
        else if (this.W) v += st.spy * 0.6 * kin(me, s); v += QV; if (p.u[s]) v += (st.sab ?? 1) * this.SB[s]; // stojí na cizí kostce
      } else if (x === (B | c)) {
        const home = me ? 56 : 0; if (!p.o[s]) { let hit = 0; for (let i = 4; i < 8; i++) { const l = RAY[s][i]; for (let n = 0; n < l.length && n < this.R.shot; n++) if (this.M[l[n]] > hit) hit = this.M[l[n]]; } v += AMMO * st.rocket + 0.3 * st.rocket * Math.max(0, hit) + 0.8 * kin(me, s); }
        else { let d = 3; const seen = [s], die = this.R.ramp ? P | c : -1; if (this.R.ramp && s >> 3 === home >> 3) d = 1; else for (let k = 1, L = [s]; k < 3 && d === 3; k++) { const Mx = []; for (const a of L) for (let i = 4; i < 8 && d === 3; i++) { const l = RAY[a][i]; for (let n = 0; n < l.length && n < this.R.shot && half(me, l[n]) && (!b[l[n]] || b[l[n]] === die); n++) { if (b[l[n]]) continue; if ((l[n] & 56) === home) { d = k; break; } if (!seen.includes(l[n])) { seen.push(l[n]); Mx.push(l[n]); } } } L = Mx; } v += AMMO * st.rocket * (1 - d * 0.32); }
      } else if (x === (N | c)) { let cov = 0; for (const y of NJ[s]) if (half(me, y)) { if (b[y] === (Q | F)) v += 9 * st.guard; else if (this.R.ramp && b[y] === (K | F)) v += 9 * st.guard + 20 * this.H; for (const z of X.site) if (z >= 0 && near(y, z)) { cov++; break; } } v += st.guard * Math.min(5, cov) * 1.1; if (p.u[s]) { const j = X.site.indexOf(s); v += j >= 0 && JOB[p.u[s] - 1] === j ? 3 * st.guard : -2; } }
      else if (x === (Q | F) && half(me, s)) { spyF = true; for (const z of X.site) if (z >= 0 && near(s, z)) v -= 7 * st.guard; }
    }
    // Vůdce: v dosahu cizích sil stát nechce, za oponu jde, jen když se mu hodí vědět, kolik je v cizí rafinerii
    const k = p.k[me]; let danger = 0; for (let s = 0; s < 64; s++) if (b[s] === (R | F) && g.reach(s, k, foe)) { const e = g.fuse ? 2 : this.escape(p, me, s); danger = Math.max(danger, e <= this.R.fuse ? 0.35 : 1); } v -= danger * (12 + 40 * this.H); v += st.scout * this.E * Math.max(0, 1 - g.quiet / 70) * Math.min(4, kin(me, k)) * (half(me, k) ? 2.6 : 0) + (half(me, k) ? 0 : st.scout * STAY * Math.max(0, 1 - g.quiet / 50)) - 0.4 * Math.abs((k & 7) - 4);
    if (this.R.ramp) { // Vůdce za oponou: chytí-li ho Kontrarozvědčík, jsou pryč bomby i rakety
      if (p.hunted(k, foe)) { let n = 0; for (let s = 0; s < 64; s++) if (b[s] === (B | c) && !p.o[s]) n++; v -= 14 + 45 * (X.bomb || 0) + 12 * n; } else if (X.bomb && this.leaps(p, foe, k) < 4) v -= 14;
      if (inF && g.fuse.by === foe && half(me, p.k[foe])) v += 26 * (4 - Math.min(4, this.leaps(p, me, p.k[foe]))); // chytit Vůdce ukončí krizi
    }
    if (this.R.co) for (let s = 0; s < 64; s++) if (b[s] === (C | c)) { // Civilní obrana: bez zásob domů, jinak k základně, kterou soupeř nejspíš zná a je o co přijít
      if (p.o[s]) { v -= 3 * kin(me, s); continue; }
      if (this.R.depot) { // Skladiště: co je venku, může raketa vzít; došlápnout k základně znamená mít její zásoby v bezpečí
        let far = 0, top = 0; for (let j = 0; j < 3; j++) { const z = X.site[j]; if (z < 0) continue; const e = ([X.raw, X.enr, X.res][j] - X.st[j]) * [1, 2, 1.2][j]; if (e <= 0) continue; const f = 0.12 + this.fog.get(z)[j]; v -= e * 5 * f * (st.shield ?? 1); if (e * f > top) { top = e * f; far = Math.max(0, Math.max(Math.abs((z & 7) - (s & 7)), Math.abs((z >> 3) - (s >> 3))) - 1); } } v -= Math.min(4, far) * Math.min(3, top) * 0.8; continue;
      }
      for (let j = 0; j < 3; j++) { const z = X.site[j]; if (z >= 0 && near(z, s)) v += [X.raw, X.enr * 2, X.res][j] * 9 * (st.shield ?? 1) * this.fog.get(z)[j]; }
      if (g.burnt.has(s)) v += 4; if (inZone(me, s, this.R)) v += 1;
    }
    if (st.rush) v += st.rush * Math.max(0, 1 - g.quiet / 80) * (half(me, k) ? 7 * kin(me, k) : 30);
    if (st.shy) v -= st.shy * danger * 40;
    if (st.burn) for (let s = 0; s < 64; s++) if (b[s] === (B | c) && !p.o[s]) { let n = 0; for (let i = 4; i < 8; i++) { const l = RAY[s][i]; for (let q = 0; q < l.length && q < this.R.shot; q++) if (inZone(foe, l[q], this.R) && !g.burnt.has(l[q])) n++; } v += st.burn * Math.min(3, n) * 2.5; } // palebné postavení
    if (this.veiled(X) && (this.eyes || kin(foe, p.k[foe]) >= 3)) v += st.mist * 20 * (1 - this.bare(p, X.site[1]));
    this.T1 = T; this.S1 = S; return v;
  }
  veiled(X) { return !!this.st.mist && X.site[1] >= 0 && this.fog.get(X.site[1])[1] < 0.8; } // má ještě smysl rafinerii skrývat?
  bare(p, site) { const f = this.fog.get(site)[1]; let z = f; for (const [s, q] of this.fog) if (s !== site && p.b[s] === (P | this.side << 3) && JOB[p.o[s]] === 1) z += q[1]; return z > 0 ? f / z : 1; } // s jakou jistotou by Vůdce po této rafinaci poznal, kde rafinerie je
  // Která kostka bude tento tah pracovat: co je nejvíc potřeba, a raději ne vedle cizího Špióna
  shift(g, m) {
    const S = g.sec[this.side], R0 = this.R, me = this.side, p = g.pos, u = stock(S, R0); p.make(m); const L = g.jobs(me), W = L.map((j) => (j === 0 ? (S.raw + u < R0.enr ? 10 : S.raw < 2 ? 2 : 0) : j === 1 ? (u < R0.enr ? 12 : 3) : 11) - (j < 3 && g.spyNear(me ^ 1, S.site[j]) ? 9 * this.st.guard : 0) + (j === 3 ? 20 : 0) - (j === 1 && this.eyes && this.veiled(S) ? 12 * this.st.mist * this.bare(p, S.site[1]) : 0) + this.rnd() * 4); p.undo();
    let b = -1; L.forEach((j, i) => { if (b < 0 || W[i] > W[b]) b = i; }); return b < 0 || R0.build && W[b] < (this.st.hush ?? -4) ? -1 : L[b]; // vedle cizího Špióna je někdy lepší tichá noc
  }
  prep(g) { // co si myslím o soupeři: U = neznámo, kde co má; M = očekávaná škoda po zásahu pole; H = pravděpodobnost, že už má hlavici; E = neznámo kolem jeho uranu
    const p = g.pos, me = this.side, foe = me ^ 1, R0 = this.R, DF = dice(p, foe), H = this.foe.H; this.U = new Float32Array(64); this.M = new Float32Array(64); let top = H;
    if (H.length > 36) { top = []; let c = 0, x = this.rnd() / 36, z = 0; for (const h of H) z += h.w; for (const h of H) { c += h.w / z; let k = 0; while (x < c) { k++; x += 1 / 36; } if (k) top.push({ ...h, w: k / 36 }); } }
    for (const [s, q] of this.foe.sites()) this.U[s] = q[0] * (1 - q[0]) + q[1] * (1 - q[1]) + q[2] * (1 - q[2]);
    this.TF = 0; this.H = 0; const cnt = {};
    for (const h of top) { const t = tempi(DF, foe, h, R0, p.b); this.TF += h.w * t; const u = this.foe.count(h); cnt[u] = (cnt[u] || 0) + h.w; if (t <= 0) this.H += h.w; h.site.forEach((x, j) => { if (x < 0) return; const site = [...h.site]; site[j] = -1; const t2 = tempi(DF, foe, g.guard(foe, x) >= 0 ? { ...h, site } : { ...h, site, raw: j === 0 ? h.st[0] : h.raw, enr: j === 1 ? h.st[1] : h.enr, res: j === 2 ? h.st[2] : h.res }, R0, p.b); this.M[x] += h.w * Math.max(1, t2 - t) * STEP1; }); }
    this.SB = new Float32Array(64); if (R0.lane) for (let s = 0; s < 64; s++) { const c = P | foe << 3, x = p.b[s]; if (x !== c && !p.u[s] || p.u[s] && x >> 3 !== me) continue; // o kolik pohybů soupeře zdrží, když mu Špión stojí na téhle kostce
      const keep = p.b[s], with_ = p.u[s] ? [...DF, own(foe, s) * 24 + p.u[s] - 1] : DF, less = p.u[s] ? DF : DF.filter((d) => d !== own(foe, s) * 24 + p.o[s]); let x1 = 0; for (const h of top.slice(0, 24)) { p.b[s] = c; const a = tempi(with_, foe, h, R0, p.b); p.b[s] = Q | me << 3; x1 += h.w * Math.min(6, tempi(less, foe, h, R0, p.b) - a); } p.b[s] = keep; this.SB[s] = Math.max(0, x1) * STEP1 * 0.6; }
    this.E = 0; for (const k in cnt) if (cnt[k] > 0) this.E -= cnt[k] * Math.log2(cnt[k]); this.SF = this.siloSteps(p, foe);
    this.W = true; this.fog = this.me.sites(); this.eyes = half(me, p.k[foe]); // fog = co o mých základnách může vědět soupeř, eyes = jeho Vůdce mi vidí do rafinerie
  }

  // Kolik bodů čekám od nabití sila teď. hot = ostrá
  threat(g, hot, T) {
    const R0 = this.R, me = this.side, foe = me ^ 1, acts = 2 * R0.fuse; let ph = 0, z = 0; const DF = dice(g.pos, foe); for (const h of this.foe.H.slice(0, 60)) { const t = tempi(DF, foe, h, R0, g.pos.b); z += h.w; if (t + this.SF <= acts) ph += h.w * (t + this.SF <= acts - 2 ? 1 : 0.6); } ph = z ? ph / z : 0; this.ph_ = ph; // může stihnout odpovědět bombou
    const h = this.me.pHot(), t = h / (h + (1 - h) * TUNE.bluff + 1e-9), y = sig((t - (R0.open ? 0.4 : 0.5)) / 0.09); let flee = 1; for (const s of g.silos(me)) if (g.aims(s, me)) { if (this.escape(g.pos, foe, s) > R0.fuse) flee = 0; } if (R0.ramp && this.leaps(g.pos, foe, g.pos.k[me]) <= R0.fuse) flee = 1; // mého Vůdce stihnou chytit a krize pomine
    if (R0.key) { const r = sig((0.66 - t) / 0.09), rest = y * 2 + (1 - y) * (hot ? 2.8 : this.v0(T) - 0.35), v = ph * (r * (hot ? this.both() : 0.25) + (1 - r) * 2) + (1 - ph) * rest; return flee ? Math.min(v, this.v0(T)) - 0.3 : v; } // kdo má bombu, odpoví, jen když mi spíš nevěří
    const v = hot ? ph * 1.85 + (1 - ph) * (y * 2 + (1 - y) * 2.8) : ph * 2 * (1 - this.turns(t)) + (1 - ph) * (y * 2 + (1 - y) * (R0.open ? this.v0(T) - 0.35 : 1)); return flee ? Math.min(v, this.v0(T)) - 0.3 : v;
  }
  v0(T) { return Math.min(2.1, Math.max(0.75, (this.R.key ? 1.3 : 1.45) + 0.055 * ((this.TF + this.SF) - (T + this.S1)))); } // co čekám od další hry bez krize

  // Krize: soupeř nabil a já mám několik tahů po sobě. Poslední pohyb rozhodne: věřím, nevěřím, odpovím, nebo ustoupím.
  verdict(g) {
    const q = this.foe.pLive(), hot = g.ready(this.side), can = g.orders().filter((m) => (m >> 12 & 15) === LOAD)[0], jit = () => (this.rnd() - 0.5) * 0.02 * this.noise, s0 = g.loaded(this.side ^ 1)[0], e = s0 === undefined ? 99 : this.escape(g.pos, this.side, s0), L = [[(1 - q) * (this.R.open ? Math.min(2.1, this.v0(this.T1) + 0.15) : 2) + this.st.nerv + jit(), 'stay'], [1 + jit(), 'yield']]; if (e <= g.fuse.left && e > 0) L.push([1.3 + jit(), 'flee', mv(g.pos.k[this.side], this.way)]);
    if (can !== undefined && this.R.key) { if (hot) L.push([(1 - q) * this.fires(q) + q * this.both() + jit(), 'live', can]); L.push([1 - q * (this.R.doom ? 2 / 3 : 0.75) - 0.1 + this.st.bluff * 0.6 + jit(), 'dummy', can]); }
    else if (can !== undefined) { const h = this.me.pHot(), r = h / (h + (1 - h) * TUNE.reply + 1e-9), tp = this.turns(r); if (hot) L.push([Math.max((1 - q) * 3, 2 * (1 - q * tp)) + 0.3, 'live', can]); L.push([2 * (1 - q * tp) - 0.1 + this.st.bluff * 0.6 + jit(), 'dummy', can]); } return L.sort((a, b) => b[0] - a[0])[0];
  }

  choose(g) { const r = this.pick(g); if (!r.yield && g.ph && !g.frozen()) r.job = this.shift(g, r.m); return r; }
  pick(g) { // vrací { m, live, score } nebo { yield: true }; choose k tomu přidá, kdo pracuje (job)
    this.sync(g.log); const p = g.pos, me = this.side, foe = me ^ 1, S = g.sec[me], st = this.st, R0 = this.R; if (g.frozen()) return { m: mv(0, 0, PASS), live: false, score: 0 };
    this.prep(g); const base = this.place(g, p, S), T0 = this.T1, cand = [], last = g.fuse && g.fuse.left === 1 && p.ph === 1; let ver = null;
    if (R0.ramp && g.fuse && p.ph) for (const m of g.chess()) if (!(m >> 12) && p.b[m >> 6 & 63] === (K | foe << 3)) return { m, live: false, score: 0 }; // chytit Vůdce toho, kdo nabil, je vždycky lepší než ustoupit
    if (g.fuse && p.ph) { ver = this.verdict(g); if (g.ready(me) && ver[1] === 'live') return { m: ver[2], live: true, score: 0 }; if (ver[1] === 'flee' && this.escape(p, me, g.loaded(foe)[0]) >= g.fuse.left) return { m: ver[2], live: false, score: 0 }; if (last) { this.plan = ver[1]; if (ver[1] === 'yield') return { yield: true }; if (ver[1] === 'live' || ver[1] === 'dummy') return { m: ver[2], live: ver[1] === 'live', score: 0 }; } }
    for (const m of g.chess()) {
      const from = m & 63, to = m >> 6 & 63, t = p.b[from] & 7; let ev = 0, X = S; if (t === C && R0.depot) { X = { ...S, st: [...S.st] }; haul(X, to); } p.make(m);
      if (t === P) { if (!p.ph) ev += 0; else if (inZone(me, to, R0)) ev += 1.5; } else if (t === N && half(me, to) && p.hist[p.hist.length - 1].cap) { const u = p.hist[p.hist.length - 1]; if (!R0.ramp) ev += 70; else if (!u.lost) ev += 18 * st.guard; else { ev += 24 + 45 * this.H + (g.fuse ? 400 : 0); for (let i = 0; i < u.lost.length; i += 2) if (!u.lost[i + 1]) ev += 10; } }
      if (t === K && half(me, from) && half(foe, to)) ev += st.scout * 16 * this.E * Math.max(0, 1 - g.quiet / 70);
      if (from === (this.last >> 6 & 63) && to === (this.last & 63) && t !== P) ev -= 7;
      const v = this.place(g, p, X) + ev; p.undo(); cand.push({ m, v });
    }
    for (const m of g.orders()) {
      const from = m & 63, to = m >> 6 & 63; if ((m >> 12 & 15) === ARM) { p.o[from] = 0; const v = this.place(g, p, S); p.o[from] = 1; cand.push({ m, v }); }
      else if ((m >> 12 & 15) === STRIKE) { p.o[from] = 1; const v = this.place(g, p, S); p.o[from] = 0; cand.push({ m, v: v + this.M[to] * 0.85 * st.rocket + (st.burn || 0) * 16 + (this.foe.sites().get(to).reduce((x, y) => x + y, 0) < 0.12 ? -12 : 0) }); }
      else if (!g.fuse) { const v0 = this.v0(T0), hot = g.ready(me); if (hot) cand.push({ m, v: base + (this.threat(g, true, T0) - v0) * 130 + 12, live: true }); cand.push({ m, v: base + (this.threat(g, false, T0) - v0 - 0.25 + st.bluff * 0.7 + (this.rnd() - 0.5) * 0.5) * 130, live: false }); }
    }
    for (const c of cand) c.v += (this.rnd() - 0.5) * 2 * this.noise; let best = cand[0]; for (const c of cand) if (c.v > best.v) best = c;
    if ((best.m >> 12 & 15) === 0 && (p.b[best.m & 63] & 7) !== P) this.last = best.m; return { m: best.m, live: !!best.live, score: best.v };
  }
}
