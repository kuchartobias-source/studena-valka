// Šachová pozice s kostkami místo pěšců. Jen veřejná část hry: žádná tajemství, žádné DOM. Rychlá pole kvůli počítačovému soupeři.
// Pole 0–63 = a1…h8. Kód figury: druh | strana << 3; strana 0 = Západ (bílé, dole), 1 = Východ (černé).
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const TYPES = ' PNBRQK';
export const sq = (n) => 'abcdefgh'.indexOf(n[0]) + 8 * (n[1] - 1);
export const name = (s) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);

// ---------- kostka ----------
// Orientace v očích majitele: [nahoře, dole, vpředu, vzadu, vpravo, vlevo]; čísla stran podle výchozí polohy.
const TURN = [ // vpřed, vzad, vpravo, vlevo
  ([t, b, n, s, e, w]) => [s, n, t, b, e, w], ([t, b, n, s, e, w]) => [n, s, b, t, e, w],
  ([t, b, n, s, e, w]) => [w, e, n, s, t, b], ([t, b, n, s, e, w]) => [e, w, n, s, b, t]];
export const FWD = 0, BACK = 1, RIGHT = 2, LEFT = 3;
export const ORI = [[0, 1, 2, 3, 4, 5]];
export const ROLL = []; // ROLL[orientace * 4 + směr] = nová orientace
{
  const id = new Map([[ORI[0].join(''), 0]]);
  for (let i = 0; i < ORI.length; i++) for (let d = 0; d < 4; d++) {
    const o = TURN[d](ORI[i]), k = o.join('');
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

// Tah = číslo: odkud | kam << 6 | druh << 12 | proměna << 16
export const MOVE = 0, CASTLE = 1, PROMO = 2, STRIKE = 3, LOAD = 4;
export const mv = (from, to, kind = 0, extra = 0) => from | to << 6 | kind << 12 | extra << 16;
export const mFrom = (m) => m & 63, mTo = (m) => m >> 6 & 63, mKind = (m) => m >> 12 & 15, mExtra = (m) => m >> 16;

// Tři znaky, každý na dvou protilehlých stranách: nahoře a dole Těžba, vpředu a vzadu Výzkum, po stranách Obohacení.
// Krok dopředu nebo dozadu tedy ukáže znak zepředu, krok do strany znak z boku.
export const MINE = 0, REF = 1, LAB = 2;
export const FACES = Uint8Array.of(MINE, MINE, LAB, LAB, REF, REF);
export const JOB = Uint8Array.from(TOP, (f) => FACES[f]); // znak nahoře podle orientace
export const ROLL2 = Uint8Array.from(ORI, (_, o) => ROLL[ROLL[o * 4] * 4]); // dva převaly vpřed (dvojkrok)
export const LOOK = Uint8Array.from(ORI, (o) => 1 + FACES[o[0]] * 3 + FACES[o[2]]); // co je na kostce vidět: znak nahoře a vpředu (24 poloh vypadá jen 6 způsoby)
export const TWIST = ORI.findIndex((o) => o[0] === 0 && FACES[o[2]] === REF); // výchozí poloha pootočená o čtvrt otáčky

export class Pos {
  constructor() {
    this.b = new Uint8Array(64);   // figury
    this.o = new Uint8Array(64);   // kostka: orientace; věž: 0 nic, jinak pohotovost; střelec: 1 = bez rakety
    this.castle = 0;               // bity: 1 bílá krátká, 2 bílá dlouhá, 4 černá krátká, 8 černá dlouhá
    this.turn = 0; this.k = [4, 60];
    this.hist = [];
  }
  static start(mix = false) { // mix = kostky na b, d, f, h stojí pootočené
    const p = new Pos(), back = [R, N, B, Q, K, B, N, R];
    for (let f = 0; f < 8; f++) { p.b[f] = back[f]; p.b[8 + f] = P; p.b[48 + f] = P | 8; if (mix && f & 1) p.o[8 + f] = p.o[55 - f] = TWIST; p.b[56 + f] = back[f] | 8; }
    p.castle = 15;
    return p;
  }
  clone() { const p = new Pos(); p.b.set(this.b); p.o.set(this.o); p.castle = this.castle; p.turn = this.turn; p.k = [...this.k]; return p; }

  // Útočí strana by na pole s?
  attacked(s, by) {
    const b = this.b, c = by << 3, j = NJ[s], k = KJ[s], r = RAY[s];
    for (let i = 0; i < j.length; i++) if (b[j[i]] === (N | c)) return true;
    for (let i = 0; i < k.length; i++) if (b[k[i]] === (K | c)) return true;
    const f = s & 7, d = by ? 8 : -8; // kostka strany by stojí o řadu níž (z jejího pohledu)
    if (s + d >= 0 && s + d < 64) {
      if (f > 0 && b[s + d - 1] === (P | c)) return true;
      if (f < 7 && b[s + d + 1] === (P | c)) return true;
    }
    for (let i = 0; i < 8; i++) {
      const y = r[i], w = i < 4 ? R : B;
      for (let n = 0; n < y.length; n++) { const p = b[y[n]]; if (!p) continue; if (p >> 3 === by) { const t = p & 7; if (t === Q || t === w) return true; } break; }
    }
    return false;
  }
  inCheck(side = this.turn) { return this.attacked(this.k[side], side ^ 1); }

  // Pseudolegální šachové tahy (král může zůstat v šachu); cap = jen braní a proměny
  gen(out = [], cap = false) {
    const b = this.b, me = this.turn, c = me << 3;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p >> 3 !== me) continue;
      const t = p & 7;
      if (t === P) {
        const st = STEP[me], f = s & 7, last = me ? 0 : 7, home = me ? 7 : 0;
        for (let d = 0; d < 4; d++) {
          if (d === RIGHT && f === (me ? 0 : 7) || d === LEFT && f === (me ? 7 : 0)) continue;
          const to = s + st[d]; if (to < 0 || to > 63 || b[to] || to >> 3 === home) continue;
          if (d === FWD && to >> 3 === last) for (const x of [Q, N, B, R]) out.push(mv(s, to, PROMO, x)); else if (!cap) { out.push(mv(s, to)); if (d === FWD && s >> 3 === (me ? 6 : 1) && !b[to + st[FWD]]) out.push(mv(s, to + st[FWD])); }
        }
        for (const df of [-1, 1]) {
          if (f + df < 0 || f + df > 7) continue;
          const to = s + st[FWD] + df; if (to < 0 || to > 63) continue;
          const q = b[to]; if (!q || q >> 3 === me) continue;
          if (to >> 3 === last) for (const x of [Q, N, B, R]) out.push(mv(s, to, PROMO, x)); else out.push(mv(s, to));
        }
      } else if (t === N || t === K) {
        const j = t === N ? NJ[s] : KJ[s];
        for (let i = 0; i < j.length; i++) { const q = b[j[i]]; if (q ? q >> 3 !== me : !cap) out.push(mv(s, j[i])); }
      } else {
        const y = RAY[s], a = t === B ? 4 : 0, z = t === R ? 4 : 8;
        for (let i = a; i < z; i++) { const l = y[i]; for (let n = 0; n < l.length; n++) { const q = b[l[n]]; if (!q) { if (!cap) out.push(mv(s, l[n])); continue; } if (q >> 3 !== me) out.push(mv(s, l[n])); break; } }
      }
    }
    if (!cap) {
      const r = me ? 56 : 0, w = this.castle >> (me * 2);
      if (w & 3 && this.k[me] === r + 4 && !this.attacked(r + 4, me ^ 1)) {
        if (w & 1 && !b[r + 5] && !b[r + 6] && b[r + 7] === (R | c) && !this.attacked(r + 5, me ^ 1)) out.push(mv(r + 4, r + 6, CASTLE));
        if (w & 2 && !b[r + 3] && !b[r + 2] && !b[r + 1] && b[r] === (R | c) && !this.attacked(r + 3, me ^ 1)) out.push(mv(r + 4, r + 2, CASTLE));
      }
    }
    return out;
  }

  // Provede šachový tah; vrátí záznam pro undo
  make(m) {
    const from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o, p = b[from], me = this.turn, u = { m, cap: b[to], co: o[to], fo: o[from], castle: this.castle };
    this.hist.push(u); this.turn ^= 1;
    if (kind >= STRIKE) return u;
    b[to] = p; o[to] = o[from]; b[from] = 0; o[from] = 0;
    const t = p & 7;
    if (t === P) {
      if (kind === PROMO) { b[to] = m >> 16 | me << 3; o[to] = 0; }
      else if (!u.cap) { const d = to - from, st = STEP[me]; o[to] = d === 2 * st[FWD] ? ROLL2[o[to]] : ROLL[o[to] * 4 + (d === st[BACK] ? BACK : d === st[RIGHT] ? RIGHT : d === st[LEFT] ? LEFT : FWD)]; } // při braní se kostka jen přenese
    } else if (t === K) {
      this.k[me] = to; this.castle &= me ? 3 : 12;
      if (kind === CASTLE) { const a = to > from ? to + 1 : to - 2, z = to > from ? to - 1 : to + 1; b[z] = b[a]; o[z] = o[a]; b[a] = 0; o[a] = 0; }
    } else if (t === B && o[to] && to >> 3 === (me ? 7 : 0)) o[to] = 0; // doma střelec dostane novou raketu
    if (from === 7 || to === 7) this.castle &= 14; if (from === 0 || to === 0) this.castle &= 13;
    if (from === 63 || to === 63) this.castle &= 11; if (from === 56 || to === 56) this.castle &= 7;
    return u;
  }
  undo() {
    const u = this.hist.pop(), m = u.m, from = m & 63, to = m >> 6 & 63, kind = m >> 12 & 15, b = this.b, o = this.o;
    this.turn ^= 1; const me = this.turn; this.castle = u.castle;
    if (kind >= STRIKE) return;
    if (kind === PROMO) b[from] = P | me << 3; else b[from] = b[to];
    o[from] = u.fo; b[to] = u.cap; o[to] = u.co;
    if ((b[from] & 7) === K) { this.k[me] = from; if (kind === CASTLE) { const a = to > from ? to + 1 : to - 2, z = to > from ? to - 1 : to + 1; b[a] = b[z]; o[a] = o[z]; b[z] = 0; o[z] = 0; } }
  }
  legal(list = this.gen()) {
    const me = this.turn;
    return list.filter((m) => { this.make(m); const bad = this.attacked(this.k[me], me ^ 1); this.undo(); return !bad; });
  }
  key() { return String.fromCharCode(...this.b) + String.fromCharCode(...this.o) + this.turn + this.castle; }
  look() { const v = Array.from(this.o, (o, s) => ((this.b[s] & 7) === P ? LOOK[o] : o)); return String.fromCharCode(...this.b, ...v) + this.turn + this.castle; } // jen to, co je vidět: podle toho se pozná stejná pozice
}
