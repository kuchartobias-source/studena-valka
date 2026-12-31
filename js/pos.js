// Šachová pozice s kostkami místo pěšců. Jen veřejná část hry: žádná tajemství, žádné DOM. Rychlá pole kvůli počítačovému soupeři.
// Pole 0–63 = a1…h8. Kód figury: druh | strana << 3; strana 0 = Západ (bílé, dole), 1 = Východ (černé).
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, C = 7; // C = Skladiště (do r = 8 Civilní obrana)
export const TYPES = ' PNBRQKC';
export const sq = (n) => 'abcdefgh'.indexOf(n[0]) + 8 * (n[1] - 1);
export const name = (s) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);

// ---------- kostka ----------
// Orientace v očích majitele: [nahoře, dole, vpředu, vzadu, vpravo, vlevo]; čísla stran podle výchozí polohy.
const TIP = [ // vpřed, vzad, vpravo, vlevo
  ([t, b, n, s, e, w]) => [s, n, t, b, e, w], ([t, b, n, s, e, w]) => [n, s, b, t, e, w],
  ([t, b, n, s, e, w]) => [w, e, n, s, t, b], ([t, b, n, s, e, w]) => [e, w, n, s, b, t]];
export const FWD = 0, BACK = 1, RIGHT = 2, LEFT = 3;
export const ORI = [[0, 1, 2, 3, 4, 5]];
export const ROLL = []; // ROLL[orientace * 4 + směr] = nová orientace
{
  const id = new Map([[ORI[0].join(''), 0]]);
  for (let i = 0; i < ORI.length; i++) for (let d = 0; d < 4; d++) {
    const o = TIP[d](ORI[i]), k = o.join('');
    if (!id.has(k)) { id.set(k, ORI.length); ORI.push(o); }
    ROLL[i * 4 + d] = id.get(k);
  }
}
export const TOP = Uint8Array.from(ORI, (o) => o[0]); // která strana je nahoře
// Směr pohybu kostky na desce podle strany majitele
export const STEP = [[8, -8, 1, -1], [-8, 8, -1, 1]];

// ---------- předpočítané skoky a paprsky ----------
const ok = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
const jumps = (list) => Array.from({ length: 64 }, (_, s) => Uint8Array.from(list.map(([a, b]) => [(s & 7) + a, (s >> 3) + b]).filter(([f, r]) => ok(f, r)).map(([f, r]) => r * 8 + f)));
export const NJ = jumps([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
export const KJ = jumps([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]);
const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // prvních 4 rovně, dalších 4 šikmo
export const RAY = Array.from({ length: 64 }, (_, s) => DIR8.map(([a, b]) => { const o = []; let f = (s & 7) + a, r = (s >> 3) + b; while (ok(f, r)) { o.push(r * 8 + f); f += a; r += b; } return Uint8Array.from(o); }));
export const NEAR = Array.from({ length: 64 }, (_, s) => { let m = 0n; for (const t of [s, ...KJ[s]]) m |= 1n << BigInt(t); return m; }); // okolí 3×3

// Tah = číslo: odkud | kam << 6 | druh << 12 | poloha kostky po otočení << 16
export const MOVE = 0, STRIKE = 3, LOAD = 4, TURN = 5, PASS = 6, ARM = 7; // ARM = nabít rampu na první řadě
export const mv = (from, to, kind = 0, extra = 0) => from | to << 6 | kind << 12 | extra << 16;
export const cheb = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
export const half = (side, s) => (side ? s > 31 : s < 32); // stojí pole na půlce strany side?

// Tři znaky, každý na dvou protilehlých stranách: nahoře a dole Těžba, vpředu a vzadu Výzkum, po stranách Obohacení.
// Krok dopředu nebo dozadu tedy ukáže znak zepředu, krok do strany znak z boku.
export const MINE = 0, REF = 1, LAB = 2;
export const FACES = Uint8Array.of(MINE, MINE, LAB, LAB, REF, REF);
export const JOB = Uint8Array.from(TOP, (f) => FACES[f]); // znak nahoře podle orientace
export const ROLL2 = Uint8Array.from(ORI, (_, o) => ROLL[ROLL[o * 4] * 4]); // dva převaly vpřed (dvojkrok)
export const LOOK = Uint8Array.from(ORI, (o) => 1 + FACES[o[0]] * 3 + FACES[o[2]]); // co je na kostce vidět: znak nahoře a vpředu (24 poloh vypadá jen 6 způsoby)
// Otočit na místě jde do kterékoli jiné polohy; SPIN[poloha] = po jedné z každého jiného vzhledu, vždy ta nejbližší
export const SPIN = ORI.map((_, o) => { const seen = new Set([LOOK[o]]), out = [], q = [o]; for (let i = 0; i < q.length && out.length < 5; i++) for (const d of [0, 2, 3, 1]) { const n = ROLL[q[i] * 4 + d]; if (q.includes(n)) continue; q.push(n); if (!seen.has(LOOK[n])) { seen.add(LOOK[n]); out.push(n); } } return out; });
// Kudy se z jedné polohy dostat převaly do druhé (směry, nejkratší cesta)
export const spinPath = (a, b) => { const from = new Map([[a, []]]), q = [a]; for (const o of q) { if (o === b) break; for (const d of [0, 2, 3, 1]) { const n = ROLL[o * 4 + d]; if (!from.has(n)) { from.set(n, [...from.get(o), d]); q.push(n); } } } return from.get(b); };
export const DIAG = 3; // Rampa chodí i střílí nejvýš tři pole šikmo

export const LANE = 7; // sloupec h patří jen silům (pravidla s lane)
export class Pos {
  constructor(lane = true, ramp = lane) {
    this.lane = lane; // sila mají vlastní sloupec h a Špión smí stoupnout na cizí kostku
    this.ramp = ramp; // r = 8: Kontrarozvědčík smí stát na vlastní kostce, chytá i Vůdce, chycení se vracejí domů, figury procházejí přes vlastní kostky a rampa se nabíjí i na místě
    this.u = new Uint8Array(64);   // kostka pod figurou: 1 + její orientace; pod cizím Špiónem nepracuje, pod vlastním Kontrarozvědčíkem ano, hnout se nemůže ani jedna
    this.b = new Uint8Array(64);   // figury
    this.o = new Uint8Array(64);   // kostka: orientace; silo: 1 = nabité; rampa: 1 = prázdná; civilní obrana: 1 = zásoby už vydala; Špión na kostce má o = 0, kostka pod ním je v u
    this.turn = 0; this.ph = 0; this.k = [4, 60]; this.hist = []; // ph = kolikátý pohyb tahu: 0 kostka, 1 figura
  }
  static start(lane = true, ramp = lane) {
    const p = new Pos(lane, ramp), back = lane ? [C, N, N, K, Q, B, B, R] : [R, N, B, Q, K, B, N, C];
    for (let f = 0; f < 8; f++) { p.b[f] = back[f]; p.b[56 + f] = back[f] | 8; if (!lane || f !== LANE) { p.b[8 + f] = P; p.b[48 + f] = P | 8; } }
    p.k = lane ? [3, 59] : [4, 60]; return p;
  }
  clone() { const p = new Pos(this.lane, this.ramp); p.b.set(this.b); p.o.set(this.o); p.u.set(this.u); p.turn = this.turn; p.ph = this.ph; p.k = [...this.k]; return p; }

  owner(s) { const p = this.b[s]; return (p & 7) === Q ? p >> 3 ^ 1 : p >> 3; } // čí je kostka pod figurou na poli s
  // Poloha kostky strany side, která na poli s může pracovat: volná, nebo pod vlastním Kontrarozvědčíkem; -1 = žádná taková tu není
  works(side, s) { const p = this.b[s]; return p === (P | side << 3) ? this.o[s] : this.u[s] && p === (N | side << 3) ? this.u[s] - 1 : -1; }
  toss(s, w) { if ((this.b[s] & 7) === P) this.o[s] = w; else if (this.u[s]) this.u[s] = w + 1; } // kostkou zasaženou raketou se hodí
  dieAt(s) { return (this.b[s] & 7) === P || this.u[s] > 0; }
  // Kam se vrací chycený: na své výchozí pole v první řadě, nebo na nejbližší volné (ze dvou stejně blízkých na to blíž k Silu)
  home(t, side) { const f = t === K ? 3 : 4; for (let r = 0; r < 4; r++) for (let d = 0; d < 7; d++) for (const x of d ? [f + d, f - d] : [f]) { if (x < 0 || x >= LANE) continue; const s = (side ? 7 - r : r) * 8 + x; if (!this.b[s]) return s; } return -1; }

  // Číhá na pole s kontrarozvědčík strany by? (jen na své půlce)
  hunted(s, by) { if (!half(by, s)) return false; const c = N | by << 3, j = NJ[s]; for (let i = 0; i < j.length; i++) if (this.b[j[i]] === c) return true; return false; }

  // Pohyby toho, kdo je na tahu: nejdřív Lid (kostky), potom figury. Otočit kostku na místě jde v obou.
  gen(out = [], ph = this.ph) {
    const b = this.b, me = this.turn, lane = this.lane;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== me) continue; const t = p & 7;
      if (t === P) {
        if (!ph) { const st = STEP[me], f = s & 7, r = me ? 7 - (s >> 3) : s >> 3; // řada z pohledu majitele: kostky žijí na 2.–4.
          for (let d = 0; d < 4; d++) { if ((d === FWD && r > 2) || (d === BACK && r < 2) || (d === RIGHT && f === (me ? 0 : lane ? 6 : 7)) || (d === LEFT && f === (me ? lane ? 6 : 7 : 0))) continue; const to = s + st[d]; if (b[to]) continue; out.push(mv(s, to)); if (d === FWD && r === 1 && !b[to + st[FWD]]) out.push(mv(s, to + st[FWD])); } }
        const z = SPIN[this.o[s]]; for (let i = 0; i < 5; i++) out.push(mv(s, s, TURN, z[i]));
      } else if (!ph) continue;
      else if (t === R && lane) { if (!this.o[s]) for (const x of [s + 8, s - 8]) if (x >= 0 && x < 64 && half(me, x) && !b[x]) out.push(mv(s, x)); } // silo jezdí jen po své koleji
      else if (t === N || t === K || t === R || t === C) {
        if (t === R && this.o[s]) continue; const j = t === N ? NJ[s] : KJ[s]; // přes oponu smí jen Vůdce a Špión
        for (let i = 0; i < j.length; i++) { const x = j[i]; if (t !== K && !half(me, x) || lane && (x & 7) === LANE) continue; if (!b[x] || (t === N && (b[x] === (Q | (me ^ 1) << 3) || this.ramp && (b[x] === (K | (me ^ 1) << 3) || b[x] === (P | me << 3))))) out.push(mv(s, x)); }
      } else { const y = RAY[s]; for (let i = t === B ? 4 : 0; i < 8; i++) { const l = y[i]; for (let n = 0; n < l.length && !(t === B && (n >= DIAG || !half(me, l[n]))) && !(lane && (l[n] & 7) === LANE); n++) { if (b[l[n]]) { if (this.ramp && b[l[n]] === (P | me << 3)) continue; /* přes vlastní kostky se prochází */ if (lane && t === Q && b[l[n]] === (P | (me ^ 1) << 3)) out.push(mv(s, l[n])); break; } out.push(mv(s, l[n])); } } } // Špión smí stoupnout na cizí kostku
    }
    return out;
  }

  make(m) {
    const from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o, p = b[from], me = this.turn, U = this.u, u = { m, cap: 0, ph: this.ph, bf: p, of: o[from], uf: U[from], bt: b[to], ot: o[to], ut: U[to] };
    this.hist.push(u); if (kind === PASS || this.ph) { this.turn ^= 1; this.ph = 0; } else this.ph = 1;
    if (kind === TURN) { o[from] = m >> 16; return u; } if (kind === ARM) { o[from] = 0; return u; } if (kind >= STRIKE) return u;
    if (this.ramp && (p & 7) !== P) return this.step(u, from, to, p, me);
    const t = p & 7, x = b[to]; if (t !== Q || (x & 7) !== P) u.cap = x; // na kostku Špión jen stoupne, nebere ji
    if (t === N && U[to]) { b[to] = P | me << 3; o[to] = U[to] - 1; U[to] = 0; return u; } // Špión chycený na kostce: kostka je volná a Kontrarozvědčík zůstává na svém poli
    if (t === Q && (x & 7) === P) { U[to] = 1 + o[to]; o[to] = 0; } else o[to] = o[from]; b[to] = p; b[from] = 0; o[from] = 0; if (U[from]) { b[from] = P | (me ^ 1) << 3; o[from] = U[from] - 1; U[from] = 0; } // slezl z kostky a ta je zase volná
    if (t === P) { const d = to - from, st = STEP[me]; o[to] = d === 2 * st[FWD] ? ROLL2[o[to]] : ROLL[o[to] * 4 + (d === st[BACK] ? BACK : d === st[RIGHT] ? RIGHT : d === st[LEFT] ? LEFT : FWD)]; }
    else if (t === K) this.k[me] = to; else if ((t === B || t === C) && o[to] && to >> 3 === (me ? 7 : 0)) o[to] = 0; // na první řadě se odpalovač znovu nabije a Civilní obrana doplní zásoby
    return u;
  }
  // Pohyb figurou podle r = 8. Chycený Špión i Vůdce se vracejí domů; s Vůdcem přijde jeho strana o všechny rakety a o nabité silo
  step(u, from, to, p, me) {
    const b = this.b, o = this.o, U = this.u, t = p & 7, x = b[to], die = (x & 7) === P, foe = me ^ 1; let w = o[from]; u.cap = die ? 0 : x;
    b[from] = 0; o[from] = 0; if (U[from]) { b[from] = P | (t === Q ? foe : me) << 3; o[from] = U[from] - 1; U[from] = 0; } // sestoupil z kostky
    if (die) U[to] = 1 + o[to]; b[to] = p; if ((t === B || t === C) && w && to >> 3 === (me ? 7 : 0)) w = 0; o[to] = w; if (t === K) this.k[me] = to;
    if (u.cap) { const h = u.home = this.home(x & 7, foe); if (h >= 0) { b[h] = x; o[h] = 0; } if ((x & 7) === K) { u.k = to; this.k[foe] = h; u.lost = []; for (let s = 0; s < 64; s++) { const y = b[s]; if (y === (B | foe << 3) && !o[s]) { u.lost.push(s, 0); o[s] = 1; } else if (y === (R | foe << 3) && o[s]) { u.lost.push(s, o[s]); o[s] = 0; } } } }
    return u;
  }
  undo() {
    const u = this.hist.pop(), m = u.m, from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o; if (kind === PASS || u.ph) this.turn ^= 1; this.ph = u.ph;
    if (u.home >= 0) { b[u.home] = 0; o[u.home] = 0; if (u.lost) { for (let i = 0; i < u.lost.length; i += 2) o[u.lost[i]] = u.lost[i + 1]; this.k[this.turn ^ 1] = u.k; } }
    if (kind === TURN || kind === ARM) { o[from] = u.of; return; } if (kind >= STRIKE) return;
    b[to] = u.bt; o[to] = u.ot; this.u[to] = u.ut; b[from] = u.bf; o[from] = u.of; this.u[from] = u.uf; if ((u.bf & 7) === K) this.k[this.turn] = from;
  }
  look() { const v = Array.from(this.o, (o, s) => ((this.b[s] & 7) === P ? LOOK[o] : o)); const w = Array.from(this.u, (x) => (x ? LOOK[x - 1] : 0)); return String.fromCharCode(...this.b, ...v, ...w) + this.turn + this.ph; } // jen to, co je vidět: podle toho se pozná stejná pozice

  // Kolik kroků potřebuje figura z pole a na pole, které vyhoví; vrací [počet, první krok] (jen volná pole, slide = chodí jako dáma)
  path(a, good, max = 3, slide = false) {
    if (good(a)) return [0, -1]; const b = this.b, seen = new Uint8Array(64); seen[a] = 1; let L = [[a, -1]];
    for (let n = 1; n <= max; n++) { const M = []; for (const [s, f] of L) for (const l of slide ? RAY[s] : [KJ[s]]) for (let i = 0; i < l.length; i++) { const t = l[i]; if (b[t]) { if (slide) break; continue; } if (seen[t]) continue; seen[t] = 1; const g = f < 0 ? t : f; if (good(t)) return [n, g]; M.push([t, g]); } L = M; }
    return [99, -1];
  }
}
