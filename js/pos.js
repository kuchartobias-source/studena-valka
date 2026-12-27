// Šachová pozice s kostkami místo pěšců. Jen veřejná část hry: žádná tajemství, žádné DOM. Rychlá pole kvůli počítačovému soupeři.
// Pole 0–63 = a1…h8. Kód figury: druh | strana << 3; strana 0 = Západ (bílé, dole), 1 = Východ (černé).
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const TYPES = ' PNBRQK';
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

// Tah = číslo: odkud | kam << 6 | druh << 12 | směr otočení << 16
export const MOVE = 0, STRIKE = 3, LOAD = 4, TURN = 5, PASS = 6;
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
const HOME = [[], [], [1, 6], [2, 5], [0, 7], [3], [4]]; // výchozí pole figur v první řadě

export class Pos {
  static cap = 'homelone';         // koho jde vyhostit: none = nikoho, home = kohokoli na své půlce, homelone = na své půlce jen nekrytého, lone = nekrytého kdekoli
  constructor() {
    this.b = new Uint8Array(64);   // figury
    this.o = new Uint8Array(64);   // kostka: orientace; silo: 1 = nabité; střelec: 1 = bez rakety
    this.turn = 0; this.k = [4, 60]; this.hist = [];
  }
  static start() {
    const p = new Pos(), back = [R, N, B, Q, K, B, N, R];
    for (let f = 0; f < 8; f++) { p.b[f] = back[f]; p.b[8 + f] = P; p.b[48 + f] = P | 8; p.b[56 + f] = back[f] | 8; }
    return p;
  }
  clone() { const p = new Pos(); p.b.set(this.b); p.o.set(this.o); p.turn = this.turn; p.k = [...this.k]; return p; }

  // Vidí strana by na pole s? (kryje svou figuru, nebo ohrožuje cizí)
  attacked(s, by) {
    const b = this.b, c = by << 3, j = NJ[s], k = KJ[s], r = RAY[s];
    for (let i = 0; i < j.length; i++) if (b[j[i]] === (N | c)) return true;
    for (let i = 0; i < k.length; i++) { const x = b[k[i]]; if (x === (K | c) || (x === (R | c) && !this.o[k[i]])) return true; }
    const f = s & 7, d = by ? 8 : -8; // kostka strany by stojí o řadu níž (z jejího pohledu) kryje i pole hned za oponou
    if (s + d >= 0 && s + d < 64 && ((f > 0 && b[s + d - 1] === (P | c)) || (f < 7 && b[s + d + 1] === (P | c)))) return true;
    for (let i = 0; i < 8; i++) { const y = r[i]; for (let n = 0; n < y.length; n++) { const p = b[y[n]]; if (!p) continue; if (p === (Q | c) || (i > 3 && p === (B | c))) return true; break; } }
    return false;
  }
  // Smí strana me vyhostit figuru, která stojí na s?
  expel(s, me) {
    const q = this.b[s], t = q & 7, m = Pos.cap; if (!q || q >> 3 === me || t === K || (t === R && this.o[s]) || m === 'none') return false;
    return (m === 'lone' || half(me, s)) && (m === 'home' || !this.attacked(s, me ^ 1));
  }
  // Kam se vyhoštěná figura vrátí: na své výchozí pole, jinak na nejbližší volné v první řadě (kostka ve druhé); střelec zůstává na své barvě
  homeFor(q, s) {
    const t = q & 7, c = q >> 3, f = s & 7, base = t === P ? (c ? 48 : 8) : c ? 56 : 0; let best = -1, bd = 1e9;
    for (let x = 0; x < 8; x++) { const y = base + x; if (this.b[y]) continue; const h = t === P ? Math.abs(x - f) : Math.min(...HOME[t].map((a) => Math.abs(a - x) * 10 + Math.abs(a - f) * 0.1)), d = h + (t === B && ((y ^ y >> 3 ^ s ^ s >> 3) & 1) ? 100 : 0); if (d < bd) { bd = d; best = y; } }
    if (best < 0) for (let y = 0; y < 64; y++) { const z = c ? 63 - y : y; if (!this.b[z]) { best = z; break; } }
    return best;
  }

  // Tahy figur; full = i kostky (krok, skok, otočení na místě)
  gen(out = [], full = true) {
    const b = this.b, me = this.turn;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== me) continue; const t = p & 7;
      if (t === P) {
        const st = STEP[me], f = s & 7, r = me ? 7 - (s >> 3) : s >> 3; // řada z pohledu majitele: kostky žijí na 2.–4.
        if (full) {
          for (let d = 0; d < 4; d++) { if ((d === FWD && r > 2) || (d === BACK && r < 2) || (d === RIGHT && f === (me ? 0 : 7)) || (d === LEFT && f === (me ? 7 : 0))) continue; const to = s + st[d]; if (b[to]) continue; out.push(mv(s, to)); if (d === FWD && r === 1 && !b[to + st[FWD]]) out.push(mv(s, to + st[FWD])); }
          out.push(mv(s, s, TURN, FWD), mv(s, s, TURN, RIGHT));
        }
        if (r < 3) for (const df of [-1, 1]) if (f + df >= 0 && f + df < 8) { const to = s + st[FWD] + df; if (b[to] && this.expel(to, me)) out.push(mv(s, to)); }
      } else if (t === N || t === K || t === R) {
        if (t === R && this.o[s]) continue; const j = t === N ? NJ[s] : KJ[s];
        for (let i = 0; i < j.length; i++) if (!b[j[i]] || this.expel(j[i], me)) out.push(mv(s, j[i]));
      } else { const y = RAY[s]; for (let i = t === B ? 4 : 0; i < 8; i++) { const l = y[i]; for (let n = 0; n < l.length; n++) { if (!b[l[n]]) { out.push(mv(s, l[n])); continue; } if (this.expel(l[n], me)) out.push(mv(s, l[n])); break; } } }
    }
    return out;
  }

  make(m) {
    const from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o, p = b[from], me = this.turn, u = { m, cap: b[to], co: o[to], fo: o[from], back: -1 };
    this.hist.push(u); this.turn ^= 1;
    if (kind === TURN) { o[from] = ROLL[o[from] * 4 + (m >> 16)]; return u; } if (kind >= STRIKE) return u;
    b[to] = p; o[to] = o[from]; b[from] = 0; o[from] = 0; const t = p & 7;
    if (u.cap) { u.back = this.homeFor(u.cap, to); b[u.back] = u.cap; o[u.back] = 0; } // vyhoštěný stojí zase doma
    if (t === P) { if (!u.cap) { const d = to - from, st = STEP[me]; o[to] = d === 2 * st[FWD] ? ROLL2[o[to]] : ROLL[o[to] * 4 + (d === st[BACK] ? BACK : d === st[RIGHT] ? RIGHT : d === st[LEFT] ? LEFT : FWD)]; } } // při vyhošťování se kostka jen přenese
    else if (t === K) this.k[me] = to; else if (t === B && o[to] && to >> 3 === (me ? 7 : 0)) o[to] = 0; // doma střelec dostane novou raketu
    return u;
  }
  undo() {
    const u = this.hist.pop(), m = u.m, from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o; this.turn ^= 1;
    if (kind === TURN) { o[from] = u.fo; return; } if (kind >= STRIKE) return; if (u.back >= 0) { b[u.back] = 0; o[u.back] = 0; }
    const p = b[to]; b[to] = u.cap; o[to] = u.co; b[from] = p; o[from] = u.fo; if ((p & 7) === K) this.k[this.turn] = from;
  }
  look() { const v = Array.from(this.o, (o, s) => ((this.b[s] & 7) === P ? LOOK[o] : o)); return String.fromCharCode(...this.b, ...v) + this.turn; } // jen to, co je vidět: podle toho se pozná stejná pozice

  // Kolik kroků potřebuje figura z pole a na pole, které vyhoví; vrací [počet, první krok] (jen volná pole, slide = chodí jako dáma)
  path(a, good, max = 3, slide = false) {
    if (good(a)) return [0, -1]; const b = this.b, seen = new Uint8Array(64); seen[a] = 1; let L = [[a, -1]];
    for (let n = 1; n <= max; n++) { const M = []; for (const [s, f] of L) for (const l of slide ? RAY[s] : [KJ[s]]) for (let i = 0; i < l.length; i++) { const t = l[i]; if (b[t]) { if (slide) break; continue; } if (seen[t]) continue; seen[t] = 1; const g = f < 0 ? t : f; if (good(t)) return [n, g]; M.push([t, g]); } L = M; }
    return [99, -1];
  }
}
