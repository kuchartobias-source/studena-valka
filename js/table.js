// Stůl: trojrozměrná šachovnice s figurami, kostkami a sily. Kreslí se jen tehdy, když se něco mění.
import * as store from './store.js?v=17';
import { ident, mul, trans, rot, scale, chain, perspective, lookAt, invert, project, mix, clamp, norm, sub, cross, split, between } from './mat.js?v=17';
import { Mesh, roundBox } from './shapes.js?v=17';
import { buildMeshes, M, DIE, HEIGHT } from './pieces.js?v=17';
import { program, mesh, unmesh, draw, texture, tune, sharp, layers, depthTarget, colorTarget } from './gl.js?v=17';
import * as SH from './shaders.js?v=17';
import { paintBoard, HALF } from './board.js?v=17';
import { faceCanvas, FACE_ORDER } from './icons.js?v=17';
import { cislo } from './stetec.js?v=17';
import { build, grain, atlas, plan, RMATS, CAB } from './room.js?v=17';
import { signs, label } from './signs.js?v=17';

// Otisk čísel (FNV): h(pole) přidává, h() vrátí výsledek
const F1 = new Float32Array(1), I1 = new Int32Array(F1.buffer);
const hash = () => { let a = 0x811c9dc5 | 0; return (v) => { if (!v) return a; for (let i = 0; i < v.length; i++) { F1[0] = v[i]; a = Math.imul(a ^ I1[0], 0x01000193); a ^= a >>> 15; } }; };
const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
export const ease = { io: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t * t, sine: (t) => 0.5 - Math.cos(t * Math.PI) / 2, lin: (t) => t, back: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) };

export const SIDES = {
  w: { body: lin('#ece4cd'), accent: lin('#2f5d8c'), paint: lin('#1f4a78') },
  b: { body: lin('#2b2a2c'), accent: lin('#a63524'), paint: lin('#e0563c') },
};
const MATS = { // barva, drsnost, kov, lak
  [M.BODY]: ['#ffffff', 0.34, 0, 0.8], [M.ACCENT]: ['#ffffff', 0.34, 0, 0.7], [M.STEEL]: ['#b9bcb6', 0.28, 0.95, 0], [M.DARK]: ['#141614', 0.62, 0, 0.1], [M.LAMP]: ['#401008', 0.2, 0, 1],
  [M.WHITE]: ['#e9e6da', 0.36, 0, 0.6], [M.RED]: ['#b32a1c', 0.36, 0, 0.7], [M.CONCRETE]: ['#8f8c80', 0.9, 0, 0], [M.BRASS]: ['#c79a4a', 0.26, 0.95, 0], [M.INNER]: ['#59605a', 0.6, 0.1, 0],
  [M.RIM]: ['#38493f', 0.42, 0, 0.5], [M.BOARD]: ['#ffffff', 0.4, 0, 0.35], [M.TRIM]: ['#a9ada6', 0.3, 0.95, 0], [M.PLATE]: ['#1d2320', 0.5, 0, 0.3], [M.GLASS]: ['#a0b0a8', 0.05, 0, 1], [M.PIN]: ['#ffffff', 0.25, 0, 0.9],
};
for (let i = 0; i < 6; i++) MATS[M.FACE + i] = ['#ffffff', 0.34, 0, 0.8];

export const MARK = { SEL: 1, MOVE: 2, TAKE: 4, LAST: 8, BLAST: 16, LISTEN: 32, AIM: 64, CHECK: 128 };
const UP = 0.8; // na kostce stojí Špión o něco menší, aby se na ni vešel
const sqX = (s) => (s & 7) - 3.5, sqZ = (s) => 3.5 - (s >> 3);

// Orientace kostky: pole šesti stran na místech [nahoře, dole, vpředu, vzadu, vpravo, vlevo] (vpředu = směrem k 8. řadě)
const DIRS = [[0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0]];
export function oriMatrix(o) { // tělesové osy: strana f míří ve výchozí poloze směrem DIRS[f]
  const m = ident(); m.fill(0); m[15] = 1;
  for (const p of [0, 2, 4]) { const b = DIRS[o[p]], w = DIRS[p]; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] += w[r] * b[c]; }
  return m;
}

const DRY = /^(spis|viko|nalez|snura|sluchatko|desky|pero|listek$|cedulka|tunel)/; // na čem malba není
export class Table {
  constructor(canvas, { reduced = false, wait = false } = {}) { // wait = deska se namaluje až s místností (čeká se na písmo), karta zatím překládá
    this.cv = canvas; this.reduced = reduced; this.wait = wait;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.pieces = new Map(); this.tweens = new Set(); this.fx = []; this.pins = [];
    this.cam = { yaw: 0, pitch: 0.98, dist: 14, shiftX: 0, shiftY: 0, fov: 0.42, shake: 0 };
    this.inset = { l: 0, t: 0, r: 0, b: 0 }; this.dim = 1; this.flash = 0; this.hover = null; this.time = 0; this.blink = false; this.pulse = false;
    this.far = 1; this.lamp = [-2.2, 7.4, -1.4]; /* o kolik je lampa právě vychýlená */ this.sway = [0, 0]; this.lampCol = [1, 0.86, 0.66];
    this.marksData = new Uint8Array(256); this.quality = Math.min(1, store.get('ostrost2', 1) / 0.87); /* při každé návštěvě zkusí o stupeň ostřejší obraz */ this.lampK = 1; this.pose = this.bgKey = this.lastKey = null; this.deals = 0;
    this.init();
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; const th = this.things; this.own = this.tDecal = this.tBoard = this.tNorm = this.bg = null; this.pose = this.bgKey = null; this.init(); if (this.roomOn) { this.furnish(this.plan.N); this.things = th; } this.raf = 0; this.resize(); this.need(); }); // místnost se postaví znovu, věci zůstanou, kde byly
    this.resize();
  }

  init() {
    const gl = this.gl;
    gl.getExtension('KHR_parallel_shader_compile'); sharp(gl, true); this.pN = program(gl, SH.VS_BG, SH.FS_N, 'sklon'); // nejdřív to, co bude potřeba první
    this.tNum = null; this.pMain = program(gl, SH.VS, SH.FS, 'main'); this.pRoom = program(gl, SH.VS, '#define ROOM\n' + SH.FS, 'room'); this.pZ = program(gl, SH.VS_Z, SH.FS_SH, 'hloubka'); this.pSh = program(gl, SH.VS_SH, SH.FS_SH, 'shadow');
    this.pAO = program(gl, SH.VS_AO, SH.FS_AO, 'ao'); this.pFx = program(gl, SH.VS_FX, SH.FS_FX, 'fx'); this.pBg = program(gl, SH.VS_BG, SH.FS_BG, 'pozadi');
    this.shadow = depthTarget(gl, 2048); this.ao = colorTarget(gl, 512);
    const g = buildMeshes(); this.m = {}; for (const k in g) this.m[k] = mesh(gl, g[k]);
    // rám stolu
    const f = new Mesh(), w = 0.62, o = HALF + w / 2, L = 2 * (HALF + w);
    for (const [x, z, a, b] of [[0, -o, L, w], [0, o, L, w], [-o, 0, w, 2 * HALF], [o, 0, w, 2 * HALF]]) f.add(roundBox(a, 0.42, b, 0.07, { mat: M.RIM }), trans(x, -0.13, z));
    for (const [x, z, a, b] of [[0, -HALF, 2 * HALF + 0.05, 0.05], [0, HALF, 2 * HALF + 0.05, 0.05], [-HALF, 0, 0.05, 2 * HALF], [HALF, 0, 0.05, 2 * HALF]]) f.add(roundBox(a, 0.05, b, 0.018, { mat: M.TRIM }), trans(x, 0.075, z));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [dx, dz] of [[0, 0]]) f.add(roundBox(0.3, 0.03, 0.3, 0.012, { mat: M.TRIM }), trans(sx * o + dx, 0.085, sz * o + dz));
    this.m.rim = mesh(gl, f);
    const b = new Mesh(), H = HALF;
    b.quad(b.vert([-H, 0, H], [0, 1, 0], [0, 0], M.BOARD), b.vert([H, 0, H], [0, 1, 0], [1, 0], M.BOARD), b.vert([H, 0, -H], [0, 1, 0], [1, 1], M.BOARD), b.vert([-H, 0, -H], [0, 1, 0], [0, 1], M.BOARD));
    this.m.board = mesh(gl, b);
    this.tFaces = layers(gl, FACE_ORDER.map((n) => faceCanvas(n, 256)), 256);
    this.lane = undefined; this.boards = null; this.tGrain = null;
    this.tMarks = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tMarks);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 8, 8); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, this.marksData);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const q = gl.createBuffer(); this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, q);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.uA = new Float32Array(256); this.uB = new Float32Array(256);
    for (const k in MATS) { const [c, r, m, ct] = MATS[k]; this.uA.set([...lin(c), r], k * 4); this.uB.set([m, ct, 0, 0], k * 4); }
    this.shadowDirty = true;
  }
  board(lane = true) { // staré partie mají poklopy i ve sloupci h
    if (this.lane === lane) return; this.lane = lane; const L = this.boards ||= {}; if (L[lane]) [this.tBoard, this.tNorm] = L[lane]; else { this.paint(); L[lane] = [this.tBoard, this.tNorm]; } this.need();
  }
  paint() {
    const gl = this.gl, N = 2048, { color, height } = paintBoard(N, undefined, undefined, this.lane);
    this.tBoard = texture(gl, color, { aniso: 16 });
    const H = gl.createTexture(), out = colorTarget(gl, N, true), P = this.pN; gl.bindTexture(gl.TEXTURE_2D, H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, height); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.useProgram(P.p); gl.uniform1i(P.u.uT, 0); gl.uniform1i(P.u.uN, N); this.full(out.f, N, N); // sklon povrchu z namalované výšky
    this.tNorm = out.t; gl.bindTexture(gl.TEXTURE_2D, out.t); tune(gl, gl.TEXTURE_2D, true, gl.CLAMP_TO_EDGE); gl.deleteFramebuffer(out.f); gl.deleteTexture(H);
  }
  full(f, w, h) { // jeden průchod přes celou plochu, bez hloubky
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }

  // ---------- kamera ----------
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    const W = Math.round(this.w * d), H = Math.round(this.h * d);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.fit(); this.need();
  }
  sizeOnly() { // jen počet bodů plátna, rozměr na stránce se nemění
    const d = Math.min(window.devicePixelRatio || 1, 2) * this.quality, W = Math.round(this.w * d), H = Math.round(this.h * d);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  }
  pace(t) { // rozlišení se při pohybu nemění, aby obraz neměknul; ubere se natrvalo jen tam, kde by to jinak bylo pod 30 snímků
    if (this.lastT) { this.slow = (this.slow || 0) * 0.92 + (t - this.lastT > 34 ? 0.08 : 0); if (this.slow > 0.8 && this.quality > 0.7) { this.quality = Math.max(0.7, this.quality * 0.87); this.slow = 0; store.set('ostrost2', this.quality); this.sizeOnly(); } }
    this.lastT = t;
  }
  drawer(px, py) { // která zásuvka kartotéky je pod kurzorem
    const [o, d] = this.ray(px, py), C = this.plan.cab, k = (C.z + 1.78 * C.k - o[2]) / d[2], x = (o[0] + d[0] * k - C.x - (this.slid || 0)) / C.k, y = (o[1] + d[1] * k - C.y) / C.k, n = (v, m) => Math.max(0, Math.min(m, Math.round(v))); return n(x / CAB.dx + 1, 2) * 4 + n((2.1 - y) / 2.5, 3);
  }
  setInset(i) { Object.assign(this.inset, i); this.fit(); this.need(); }
  // Najde vzdálenost a posun tak, aby se celý stůl vešel do volného místa mezi přístroji
  fit() {
    const c = this.cam, A = this.w / this.h, E = this.edge ?? HALF + 0.62, pts = [];
    for (const x of [-E, E]) for (const z of [-E, E]) for (const y of [0.05]) pts.push([x, y, z]);
    for (const x of [-4, 4]) for (const z of [-4, 4]) pts.push([x, 1.1, z]);
    const fw = (this.w - this.inset.l - this.inset.r) / this.w * 2, fh = (this.h - this.inset.t - this.inset.b) / this.h * 2;
    const ext = (d) => { c.dist = d; c.shiftX = c.shiftY = 0; const vp = this.viewProj(true); let a = 9, b = -9, e = 9, f = -9; for (const p of pts) { const q = project(vp, p); a = Math.min(a, q[0]); b = Math.max(b, q[0]); e = Math.min(e, q[1]); f = Math.max(f, q[1]); } return [a, b, e, f]; };
    let lo = 6, hi = 80;
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, [a, b, e, f] = ext(m); if (b - a > fw || f - e > fh) lo = m; else hi = m; }
    const [a, b, e, f] = ext(hi), cx = -1 + 2 * this.inset.l / this.w + fw / 2, cy = 1 - 2 * this.inset.t / this.h - fh / 2;
    c.shiftX = cx - (a + b) / 2; c.shiftY = cy - (e + f) / 2;
  }
  viewProj(raw) {
    const c = this.cam, s = raw ? 0 : c.shake, sh = [Math.sin(this.time * 61) * s, Math.sin(this.time * 47 + 1) * s, 0];
    if (this.free && !raw) {
      const f = this.free, P = perspective(f.fov, this.w / this.h, 0.6, 90); P[8] = -f.sx; P[9] = -f.sy; this.eye = f.eye;
      return mul(P, lookAt(f.eye.map((x, i) => x + sh[i]), f.at, f.up || [0, 1, 0]));
    }
    const eye = [Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, Math.sin(c.pitch) * c.dist, Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist];
    this.eye = eye;
    const up = c.pitch > 1.5 ? [-Math.sin(c.yaw), 0, -Math.cos(c.yaw)] : [0, 1, 0];
    const P = perspective(c.fov, this.w / this.h, Math.max(0.5, c.dist - 12), c.dist + 46);
    P[8] = -c.shiftX; P[9] = -c.shiftY;
    return mul(P, lookAt(eye.map((x, i) => x + sh[i]), [sh[0], sh[1], 0], up));
  }
  // Fotka jedné věci bez okolí, tak jak ji hráč drží v ruce: R = natočení, view = kolik z ní je na výšku vidět
  photo(name, R, view, px, light = 1.1) {
    const gl = this.gl, N = px * 2, C = colorTarget(gl, N), D = gl.createRenderbuffer(), P = this.pMain, u = P.u, buf = new Uint8Array(N * N * 4), c = document.createElement('canvas'), big = document.createElement('canvas'), d = 14, keep = { eye: this.eye, dim: this.dim, lampK: this.lampK, num: this.num, red: this.red, far: this.far, flash: this.flash, roomOn: this.roomOn, free: this.free, lamp: this.lamp, SM: this.SM };
    gl.bindFramebuffer(gl.FRAMEBUFFER, C.f); gl.bindRenderbuffer(gl.RENDERBUFFER, D); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, D);
    gl.viewport(0, 0, N, N); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const at = [0, 3.2, 0], n = norm([0, 0.8, 1]), eye = at.map((v, i) => v + n[i] * d), V = lookAt(eye, at, [0, 1, 0]), M = mul(new Float32Array([V[0], V[4], V[8], 0, V[1], V[5], V[9], 0, V[2], V[6], V[10], 0, ...at, 1]), R);
    Object.assign(this, { eye, dim: 1, lampK: light, num: 0, red: 0, far: 0, flash: 0, roomOn: false, free: null, lamp: [-3, 8.6, 5], SM: ident() }); this.common(P, mul(perspective(2 * Math.atan(view / 2 / d), 1, d - 4, d + 4), V)); gl.uniformMatrix4fv(u.uM, false, M); draw(gl, this.m[name]);
    gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, buf); Object.assign(this, keep); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(C.f); gl.deleteTexture(C.t); gl.deleteRenderbuffer(D);
    big.width = big.height = N; const x = big.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); x.putImageData(im, 0, 0);
    c.width = c.height = px; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, px, px); this.need(); return c;
  }
  // Drcnutí do lampy: zhoupne se na drátu, světlo i stíny jdou s ní a během pár vteřin se ustálí. x, z = kam ji to odneslo
  swing(x, z) {
    if (this.reduced || !this.things?.lampa) return; const L = this.pend ||= { a: [0, 0], v: [0, 0] }; L.v[0] = Math.max(-0.42, Math.min(0.42, L.v[0] + x)); L.v[1] = Math.max(-0.42, Math.min(0.42, L.v[1] + z)); if (L.on) return; L.on = true; let last = 0; const L0 = [-2.2, 7.4, -1.4];
    const step = (t) => {
      const i = this.things.lampa; let ms = last ? Math.min(60, t - last) : 16; last = t; for (; ms > 0; ms -= 8) { const h = Math.min(8, ms) / 1000; for (const k of [0, 1]) { L.v[k] += (-5.2 * L.a[k] - 0.62 * L.v[k]) * h; L.a[k] += L.v[k] * h; } }
      const still = Math.abs(L.a[0]) + Math.abs(L.a[1]) < 0.0012 && Math.abs(L.v[0]) + Math.abs(L.v[1]) < 0.003; if (still) { L.a = [0, 0]; L.v = [0, 0]; L.on = false; }
      if (i) i.move = still ? null : chain(trans(0, 14, 0), rot(L.a[0], 0, 0, 1), rot(-L.a[1], 1, 0, 0), trans(0, -14, 0)); this.sway = L.a.map((a) => a * 4.04); this.lamp = [L0[0] + this.sway[0], L0[1], L0[2] + this.sway[1]]; this.shadowDirty = true; this.need(); if (!still) requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  }
  // Stav kamery nad stolem ve stejném tvaru jako volný pohled
  tableCam() {
    const c = this.cam; return { eye: [Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, Math.sin(c.pitch) * c.dist, Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist], at: [0, 0, 0], fov: c.fov, sx: c.shiftX, sy: c.shiftY };
  }
  fly(to, dur = 800) { // to = { eye, at, fov, sx, sy } nebo null (zpátky ke stolu)
    const a = this.free || this.tableCam(), b = to ? { sx: 0, sy: 0, ...to } : this.tableCam();
    const d0 = this.far, d1 = to ? 1 : 0.34; if (this.reduced || !dur) { this.free = to ? b : null; this.far = d1; this.VP = null; this.need(); return Promise.resolve(); }
    const m3 = (x, y, k) => x.map((v, i) => mix(v, y[i], k));
    return this.tween(dur, (k) => { this.far = mix(d0, d1, k); this.free = { eye: m3(a.eye, b.eye, k), at: m3(a.at, b.at, k), fov: mix(a.fov, b.fov, k), sx: mix(a.sx, b.sx, k), sy: mix(a.sy, b.sy, k), expo: mix(a.expo ?? 1, b.expo ?? 1, k) }; }, ease.io).then(() => { this.free = to ? b : null; this.VP = null; this.need(); });
  }
  // ---------- místnost ----------
  furnish(N = false) { // N = telefon na výšku: všechno na jedné stěně
    const gl = this.gl; this.wait = false; if (this.lane === undefined) this.board(true); if (!this.tGrain) {
      const g = grain(512);
      for (const k in RMATS) { const [c, ro, m, ct] = RMATS[k]; this.uA.set([...lin(c), ro], k * 4); this.uB.set([m, ct, 0, 0], k * 4); }
      this.tGrain = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tGrain); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, g.size, g.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, g.data);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT);
    }
    const P = this.plan = plan(N), at = this.at = atlas(signs(N)), r = build(at, P); this.lab_ = ''; if (this.tDecal) gl.deleteTexture(this.tDecal); this.tDecal = texture(gl, at.canvas, { aniso: 8, pre: true });
    for (const k of this.own || []) { unmesh(gl, this.m[k]); delete this.m[k]; } this.own = ['room', ...Object.keys(r.meshes)]; // přestavba po otočení telefonu
    this.m.room = mesh(gl, r.static); for (const k in r.meshes) this.m[k] = mesh(gl, r.meshes[k]);
    this.things = {}; for (const k in r.items) { const i = r.items[k]; if (i.meshData) { this.m['v_' + k] = mesh(gl, i.meshData); this.own.push('v_' + k); } this.things[k] = { ...i, meshData: null, mesh: i.meshData ? 'v_' + k : i.mesh, glow: 0, move: null }; }
    this.hits = r.hits; this.face = r.face; this.uBox = new Float32Array(96); this.uBox.set(r.boxes.flat().slice(0, 96)); this.boxN = Math.min(12, r.boxes.length / 2); this.roomOn = true; this.tubes ??= 1; this.red ??= 0; this.minutes ??= 499; this.shade ??= 1; this.gas ??= 1; this.num ??= 0; this.ambK ??= 1; this.slid = 0; this.deals++; for (const k of ['pMain', 'pRoom', 'pZ', 'pSh', 'pAO', 'pFx', 'pBg']) this[k].u; /* chyba překladu se má ukázat už tady */ this.need();
  }
  labels(L) { // jmenovky na složkách: { jmeno0: [jméno, počet partií] }
    const s = JSON.stringify(L); if (s === this.lab_) return; this.lab_ = s; const x = this.at.canvas.getContext('2d'); for (const k in L) { const [X, Y, w, h] = this.at.px[k]; x.save(); x.translate(X, Y); label(x, w, h, L[k]); x.restore(); }
    this.gl.deleteTexture(this.tDecal); this.tDecal = texture(this.gl, this.at.canvas, { aniso: 8, pre: true }); this.deals++; this.need();
  }
  repaint() { // písma dorazila až po otevření krytu: deska a popisky se namalují znovu, nic jiného se nemění
    const gl = this.gl, lane = this.lane, L = this.lab_; if (this.lost || !this.roomOn) return;
    for (const q of Object.values(this.boards)) for (const t of q) gl.deleteTexture(t); this.boards = null; this.lane = undefined; this.board(lane);
    if (this.tNum) { gl.deleteTexture(this.tNum); this.tNum = null; }
    this.at = atlas(signs(this.plan.N)); this.lab_ = ''; this.labels(L ? JSON.parse(L) : {});
  }
  slide1(f) { // skříň s kartotékou odjede doprava o díl f a odkryje chodbu
    const C = this.plan.cab, i = this.things.kartoteka; if (!i) return; this.slid = f * C.go; i.move = f ? trans(this.slid / C.k, 0, 0) : null; this.things.tunel.hide = !f; this.uBox[this.plan.cabBox * 8] = C.x + this.slid; this.need();
  }
  // Co je právě v záběru a kde to stojí: [jméno, věc, matice, síť]
  placed(VP) {
    const row = (r, s) => { const p = [0, 1, 2, 3].map((c) => VP[c * 4 + 3] + s * VP[c * 4 + r]), l = Math.hypot(p[0], p[1], p[2]) || 1; return p.map((v) => v / l); }, F = [row(0, 1), row(0, -1), row(1, 1), row(1, -1), row(2, 1)], L = [], high = this.eye[1] > 9.9 && !this.free;
    for (const k in this.things) {
      const i = this.things[k]; if (i.hide || (i.over && high) || (i.rider && this.things[i.rider]?.hide)) continue; let T = this.where(k); const m = this.m[i.mesh], c = m.c;
      if (i.clock) T = mul(T, rot(i.clock === 'm' ? this.minutes / 30 * Math.PI : this.minutes / 360 * Math.PI, 0, 0, 1));
      const x = T[0] * c[0] + T[4] * c[1] + T[8] * c[2] + T[12], y = T[1] * c[0] + T[5] * c[1] + T[9] * c[2] + T[13], z = T[2] * c[0] + T[6] * c[1] + T[10] * c[2] + T[14], r = m.r * Math.max(Math.hypot(T[0], T[1], T[2]), Math.hypot(T[4], T[5], T[6]), Math.hypot(T[8], T[9], T[10]));
      if (F.every((p) => p[0] * x + p[1] * y + p[2] * z + p[3] > -r)) L.push([k, i, T, m]);
    }
    return L;
  }
  // Otisk všeho, na čem závisí obraz místnosti; dokud se nezmění, nemusí se počítat znovu
  roomKey(VP, L) {
    const h = hash(); h(VP); h(this.lamp); h(this.lampCol); h(this.sway); h(this.uBox); if (this.numEye) h(this.numEye); h([this.dim, this.far, this.lampK, this.tubes, this.shade, this.red, this.gas, this.num, this.ambK, this.flash, this.minutes, this.deals, this.cv.width, this.cv.height, L.length]);
    for (const [, i, T, m] of L) { h(T); h([i.glow, i.lit || 0, m.n]); } return h();
  }
  drawRoom(u, L) {
    const gl = this.gl; gl.uniform1f(u.uTube, this.tubes * this.shade); gl.uniform1f(u.uRed, this.red); gl.uniform1f(u.uGas, this.gas); gl.uniform3fv(u.uNumE, this.numEye || [0, 9.4, 20.8]); gl.uniform3fv(u.uCabC, this.plan.cabRest[0]); gl.uniform3fv(u.uCabH, this.plan.cabRest[1]);
    if (this.num && !this.tNum) this.tNum = texture(gl, cislo(), { aniso: 8 }); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.tNum || this.tGrain); gl.uniform1i(u.uNumT, 8); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4fv(u.uBox, this.uBox); gl.uniform1i(u.uBoxN, this.boxN); gl.uniform1f(u.uTx, this.plan.tube); gl.uniform3fv(u.uHi, this.plan.hi);
    const E = ident(), wall = { glow: 0 }, one = (k, i, T, m, a, b) => { // k = null: zdi a nábytek, které se nehýbou
      gl.uniformMatrix4fv(u.uM, false, T); gl.uniformMatrix4fv(u.uR, false, !k ? E : !this.num || i.clock ? T : this.rest(k)); gl.uniform1f(u.uNumK, k && DRY.test(k) ? 0 : 1); gl.uniform1f(u.uGlow, i.glow); gl.uniform1f(u.uLit, i.lit || 0); draw(gl, m, a, b);
    }, all = [...L, [null, wall, E, this.m.room]];
    gl.depthMask(false); for (const [k, i, T, m] of all) one(k, i, T, m, 0, m.solid); // hloubka už je hotová
    gl.depthMask(true); for (const [k, i, T, m] of all) if (m.n > m.solid) one(k, i, T, m, m.solid, m.n);
    gl.uniform1f(u.uGlow, 0); gl.uniform1f(u.uLit, 0);
  }
  // ---------- věci v místnosti: kde jsou, kam se nesou a na kterou ukazuje kurzor ----------
  rest(k) { const i = this.things[k]; return i.rider ? mul(this.rest(i.rider), i.local) : i.T; } // kde věc byla, když se malovalo
  where(k) { const i = this.things[k]; if (i.link && !i.hide) return i.link(); if (i.rider) { const B = mul(this.where(i.rider), i.local); return i.move ? mul(B, i.move) : B; } return i.W || (i.move ? mul(i.T, i.move) : i.T); }
  carry(k, to, dur = 800, arc = 0, e = ease.io, delay = 0) { // to = kam (matice ve světě), null = zpátky na své místo
    const i = this.things[k]; if (!i) return Promise.resolve(); const my = i.way = (i.way || 0) + 1, B = split(to || i.T); let A = null;
    return this.tween(dur || 1, (q) => { if (i.way !== my) return; A ||= split(this.where(k)); i.W = between(A, B, q, arc); }, e, delay).then(() => { if (i.way === my) { i.W = to || null; this.need(); } });
  }
  hit(px, py) { // věc pod kurzorem
    const [o, d] = this.ray(px, py); let best = null, bt = 1e9;
    for (const h of this.hits || []) { if (h.to === 'zpatky' && this.things.listek.hide || h.to === 'stola' && (this.slid || 0) < this.plan.cab.go * 0.99) continue; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { const e = !i && h.to === 'archiv' ? this.slid || 0 : 0, t1 = (h.lo[i] + e - o[i]) / d[i], t2 = (h.hi[i] + e - o[i]) / d[i]; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); } if (a < b && a < bt) { bt = a; best = h.to; } }
    return best;
  }
  glow(group, v) { for (const k in this.things) { const i = this.things[k]; if (i.group) i.glow = i.group === group ? v : 0; } this.need(); }
  // Kamera, která se na plochu T (střed, osy, čelem k +z) dívá zpříma; plocha w × h vyplní nejvýš díl fw × fh obrazu a její střed bude v bodě sx, sy
  facing({ T, w, h }, { fw = 0.94, fh = 0.88, sx = 0, sy = 0, fov = 0.62, lean = 0, turn = 0 } = {}) {
    const A = this.w / this.h, H = Math.max(h / fh, w / (fw * A)), d = H / 2 / Math.tan(fov / 2), c = [T[12], T[13], T[14]], q = split(T).s, X = [T[0] / q, T[1] / q, T[2] / q], Y = [T[4] / q, T[5] / q, T[6] / q], Z = [T[8] / q, T[9] / q, T[10] / q], n = norm([0, 1, 2].map((i) => Z[i] + Y[i] * Math.tan(lean) + X[i] * Math.tan(turn)));
    return { eye: c.map((v, i) => v + n[i] * d), at: c, fov, sx, sy, up: Math.abs(n[1]) > 0.96 ? Y : undefined };
  }
  // Místo ve světě, kde se věc vysoká `units` ukáže kameře v bodě X, Y (px) vysoká `px`; R = natočení vůči kameře
  hold(cam, X, Y, px, units, R = ident()) {
    const tn = Math.tan(cam.fov / 2), D = units * this.h / (2 * tn * px), f = norm(sub(cam.at, cam.eye)), r = norm(cross(f, cam.up || [0, 1, 0])), u = cross(r, f), x = (X / this.w * 2 - 1 - (cam.sx || 0)) * tn * this.w / this.h * D, y = (1 - 2 * Y / this.h - (cam.sy || 0)) * tn * D;
    const C = new Float32Array([...r, 0, ...u, 0, -f[0], -f[1], -f[2], 0, ...[0, 1, 2].map((i) => cam.eye[i] + f[i] * D + r[i] * x + u[i] * y), 1]); return mul(C, R);
  }
  view(to, dur = 700) { // plynulý přechod pohledu (strana, sklon)
    const c = this.cam, a = { yaw: c.yaw, pitch: c.pitch }, b = { ...a, ...to };
    if (this.reduced || !dur) { Object.assign(c, b); this.fit(); this.need(); return Promise.resolve(); }
    return this.tween(dur, (k) => { c.yaw = mix(a.yaw, b.yaw, k); c.pitch = mix(a.pitch, b.pitch, k); this.fit(); }, ease.io);
  }
  screen(s, y = 0, x = null) { // bod nad polem v souřadnicích plátna (CSS px)
    const p = project(this.VP || this.viewProj(), x || [sqX(s), y, sqZ(s)]);
    return { x: (p[0] + 1) / 2 * this.w, y: (1 - p[1]) / 2 * this.h };
  }
  ray(px, py) {
    const inv = invert(this.VP || this.viewProj()), nx = px / this.w * 2 - 1, ny = 1 - py / this.h * 2;
    const un = (z) => { const o = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) o[r] = inv[r] * nx + inv[4 + r] * ny + inv[8 + r] * z + inv[12 + r]; return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; };
    const a = un(-1), b = un(1); return [a, norm(sub(b, a))];
  }
  pick(px, py) { // pole pod kurzorem; figura má přednost před polem za ní
    const [o, d] = this.ray(px, py); let best = null, bt = 1e9;
    for (const p of this.pieces.values()) {
      if (p.sq < 0 || p.gone) continue;
      const r = p.type === 'P' ? DIE / 2 + 0.03 : 0.3, y0 = p.up || 0, h = HEIGHT[p.type] * (p.scale ?? 1), lo = [p.x - r, y0, p.z - r], hi = [p.x + r, y0 + h, p.z + r];
      let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { const t1 = (lo[i] - o[i]) / d[i], t2 = (hi[i] - o[i]) / d[i]; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); }
      if (a < b && a < bt) { bt = a; best = p.sq; }
    }
    if (best !== null) return best;
    const t = -o[1] / d[1], x = Math.floor(o[0] + d[0] * t + 4), y = Math.floor(4 - (o[2] + d[2] * t));
    return x >= 0 && y >= 0 && x < 8 && y < 8 ? y * 8 + x : null;
  }

  // ---------- figury ----------
  put(p) { // { id, type, side, sq, ori?, armed?, empty? }
    const q = this.pieces.get(p.id) || { id: p.id, y: 0, spin: 0, glow: 0, alpha: 1, tilt: 0, open: 0, rise: 0, lit: 0 };
    Object.assign(q, { type: p.type, depot: !!p.depot, side: p.side, sq: p.sq, x: sqX(p.sq), z: sqZ(p.sq), y: 0, gone: false, alpha: 1, tilt: 0, scale: p.up ? UP : 1, up: p.up ? DIE : 0 }); // up = stojí na kostce
    if (p.ori) q.R = oriMatrix(p.ori);
    q.open = q.rise = p.armed ? 1 : 0; q.lit = p.armed ? 1 : 0; q.rocket = !p.empty; q.roll = null;
    this.pieces.set(p.id, q); this.shadowDirty = true; this.need();
    return q;
  }
  clear() { this.pieces.clear(); this.fx.length = 0; this.shadowDirty = true; this.need(); }
  remove(id) { this.pieces.delete(id); this.shadowDirty = true; this.need(); }

  parts(p, fn) {
    if (p.icbm) fn(this.m.warhead, p.icbm);
    if (p.ghost) return;
    const yaw = p.side === 'b' ? Math.PI : 0, T = trans(p.x, p.y + (p.up || 0), p.z), s = p.scale ?? 1;
    let B = T;
    if (p.tilt) B = mul(B, chain(rot(p.tilt, ...(p.tiltAxis || [0, 0, 1]))));
    if (s !== 1) B = mul(B, scale(s));
    if (p.type === 'P') { let m = p.R || ident(); if (p.roll) m = mul(p.roll, m); fn(this.m.P, chain(B, trans(0, DIE / 2 + (p.lift || 0), 0), m)); return; }
    B = mul(B, rot(yaw + (p.spin || 0), 0, 1, 0));
    fn(this.m[p.depot ? 'depot' : p.type], B);
    if (p.type === 'Q') fn(this.m.dish, mul(B, rot(p.dish || 0, 0, 1, 0)));
    if (p.type === 'B' && p.rocket) fn(this.m.rocket, p.fly ? p.fly : B);
    if (p.type === 'C' && p.rocket && !p.depot) fn(this.m.siren, mul(B, rot(p.wail || 0, 0, 1, 0)));
    if (p.type === 'R') {
      for (const k of [0, 1]) fn(this.m.hatch, chain(B, trans(0, 0.645, 0), rot(k * Math.PI, 0, 1, 0), trans(-0.232, 0, 0), rot(-1.9 * p.open, 0, 0, 1), trans(0.232, 0, 0)));
      if (p.rise > 0.01 && !p.fired && !p.icbm) fn(this.m.warhead, mul(B, trans(0, 0.22 - 0.42 * (1 - p.rise), 0)));
      for (const k of [1, -1]) fn(this.m.lamp, mul(B, trans(0, 0.64, k * 0.257)), true);
    }
  }

  // ---------- pohyb ----------
  tween(dur, fn, e = ease.io, delay = 0) {
    if (this.reduced) { fn(1, 1); this.shadowDirty = true; this.need(); return Promise.resolve(); }
    return new Promise((done) => { this.tweens.add({ t0: null, dur, fn, e, delay, done }); this.need(); });
  }
  slide(id, to, { dur = 420, hop = 0.32, up = false } = {}) { // up = na poli stojí kostka a figura si stoupne na ni
    const p = this.pieces.get(id), a = [p.x, p.z], u0 = p.up || 0, u1 = up ? DIE : 0, s0 = p.scale ?? 1, s1 = up ? UP : 1; if (u0 || u1) hop = Math.max(hop, 0.5); const b = [sqX(to), sqZ(to)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); p.sq = to;
    return this.tween(dur + L * 34, (k, t) => { p.x = mix(a[0], b[0], k); p.z = mix(a[1], b[1], k); p.y = Math.sin(Math.PI * t) * hop * (p.type === 'N' ? 2.2 : 1); p.up = mix(u0, u1, k); p.scale = mix(s0, s1, k); }, ease.io).then(() => { p.y = 0; });
  }
  // Převalení kostky o čtvrt otáčky ve směru (dx, dz); ori = orientace po převalení
  roll(id, to, dir, ori, { dur = 460, hop = 0 } = {}) {
    const p = this.pieces.get(id), a = [p.x, p.z], b = [sqX(to), sqZ(to)], ax = [dir[1], 0, -dir[0]], h = DIE / 2; p.sq = to;
    return this.tween(dur, (k, t) => {
      const g = k * Math.PI / 2; p.x = mix(a[0], b[0], k); p.z = mix(a[1], b[1], k); p.roll = rot(g, ...ax);
      p.lift = h * (Math.abs(Math.cos(g)) + Math.abs(Math.sin(g))) - h + Math.sin(Math.PI * t) * hop;
    }, (t) => t < 0.86 ? ease.sine(t / 0.86) * 1.0 : 1).then(() => { p.roll = null; p.lift = 0; p.R = oriMatrix(ori); this.shadowDirty = true; this.need(); });
  }
  // Zásah raketou: kostka vyletí, zatočí se ve vzduchu a dopadne tak, jak padla; rider = figura, která na ní stojí
  toss(id, ori, rider = null, dur = 900) {
    const p = this.pieces.get(id); if (!p) return Promise.resolve(); const A = p.R || ident(), Z = oriMatrix(ori), D = mul(A, invert(Z)), q = rider && this.pieces.get(rider), c = clamp((D[0] + D[5] + D[10] - 1) / 2, -1, 1), th = Math.acos(c); p.R = Z;
    let ax = [D[6] - D[9], D[8] - D[2], D[1] - D[4]]; if (Math.hypot(...ax) < 1e-3) ax = th < 1 ? [0, 1, 0] : [Math.sqrt(Math.max(0, (D[0] + 1) / 2)), Math.sqrt(Math.max(0, (D[5] + 1) / 2)) * (D[1] + D[4] < -0.01 ? -1 : 1), Math.sqrt(Math.max(0, (D[10] + 1) / 2)) * (D[2] + D[8] < -0.01 ? -1 : 1)]; ax = norm(ax); const w = norm([0.8, 0.25, 0.55]);
    return this.tween(dur, (k, t) => { const u = Math.min(1, t / 0.8), v = 1 - u, h = t < 0.8 ? 4 * u * v * 1.15 : 4 * ((t - 0.8) / 0.2) * (1 - (t - 0.8) / 0.2) * 0.12; p.roll = mul(rot(v * 4 * Math.PI, ...w), rot(v * th, ...ax)); p.lift = h; if (q) q.y = h * 1.25 + (t < 0.8 ? Math.sin(Math.PI * u) * 0.18 : 0); }, ease.lin).then(() => { p.roll = null; p.lift = 0; if (q) q.y = 0; this.shadowDirty = true; this.need(); });
  }
  // Nová raketa se spustí na rampu
  reload(id, dur = 620) { const p = this.pieces.get(id); if (!p) return Promise.resolve(); p.rocket = true; const yaw = p.side === 'b' ? Math.PI : 0; return this.tween(dur, (k) => { p.fly = chain(trans(p.x, p.y + 1.1 * (1 - k), p.z), rot(yaw, 0, 1, 0)); }).then(() => { p.fly = null; this.shadowDirty = true; this.need(); }); }
  // Odzbrojení: raketa z rampy zmizí v obláčku kouře
  disarm(id) { const p = this.pieces.get(id); if (!p) return; p.rocket = false; this.shadowDirty = true; this.need(); if (!this.reduced) for (let i = 0; i < 5; i++) this.puff([p.x + (Math.random() - 0.5) * 0.2, 0.3 + i * 0.08, p.z + (Math.random() - 0.5) * 0.2], { life: 0.9, s0: 0.12, s1: 0.45, a: 0.6, rise: 0.4, delay: i * 0.04 }); }
  // Skok kostky o dvě pole: dva převaly za sebou; mid = orientace uprostřed
  async roll2(id, via, to, dir, mid, ori) { const p = this.pieces.get(id); await this.roll(id, via, dir, mid, { dur: 300 }); if (this.pieces.get(id) !== p) return; /* mezitím se od stolu odešlo */ return this.roll(id, to, dir, ori, { dur: 340 }); }
  // Vyhoštění kostkou: zvedne se a položí stejnou stranou nahoru
  lift(id, to, { dur = 420 } = {}) { return this.slide(id, to, { dur, hop: 0.62 }); }
  topple(id, dir = [0, -1], dur = 420) {
    const p = this.pieces.get(id); p.gone = true; const a = [p.x, p.z]; p.tiltAxis = [dir[1], 0, -dir[0]];
    return this.tween(dur, (k) => { p.tilt = k * 1.35; p.x = a[0] + dir[0] * 0.4 * k; p.z = a[1] + dir[1] * 0.4 * k; p.alpha = 1 - ease.in(k); p.scale = 1 - 0.25 * k; }, ease.in).then(() => this.remove(id));
  }
  arm(id, on = true, dur = 620) {
    const p = this.pieces.get(id), a = [p.open, p.rise], b = on ? 1 : 0;
    return this.tween(dur, (k, t) => { p.open = mix(a[0], b, ease.io(clamp(t * 1.8))); p.rise = mix(a[1], b, ease.io(clamp(t * 1.6 - 0.6))); p.lit = t > 0.4 ? b : 1 - b; }, ease.lin);
  }

  // ---------- rakety, kouř, výbuch ----------
  puff(p, { kind = 0, life = 1.1, s0 = 0.12, s1 = 0.5, col = [0.62, 0.6, 0.55], a = 0.55, rise = 0.5, drift = [0, 0, 0], delay = 0, fade = 1 } = {}) {
    const r0 = Math.random() * 6.28, dr = (Math.random() - 0.5) * 1.2;
    this.fx.push({ kind, life, delay, seed: Math.random() * 9, at: (k) => ({ p: [p[0] + drift[0] * k, p[1] + rise * ease.out(k) + drift[1] * k, p[2] + drift[2] * k], s: mix(s0, s1, ease.out(k)), r: r0 + dr * k, c: [...col, a * Math.pow(1 - k, fade)] }) });
    this.need();
  }
  boom(s, { size = 1 } = {}) {
    const p = [sqX(s), 0.08, sqZ(s)];
    if (this.reduced) return Promise.resolve();
    this.puff([p[0], 0.25, p[2]], { kind: 1, life: 0.42, s0: 0.5 * size, s1: 2.4 * size, col: [1, 0.72, 0.36], a: 1.5, rise: 0.1, fade: 1.6 });
    this.puff(p, { kind: 2, life: 0.5, s0: 0.1, s1: 1.5 * size, col: [1, 0.85, 0.6], a: 0.7, rise: 0 });
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + Math.random(), r = 0.12 + Math.random() * 0.22; this.puff([p[0] + Math.cos(a) * r, 0.1, p[2] + Math.sin(a) * r], { life: 0.9 + Math.random() * 0.7, s0: 0.12 * size, s1: (0.4 + Math.random() * 0.3) * size, col: i % 3 ? [0.33, 0.31, 0.28] : [0.75, 0.42, 0.2], a: 0.75, rise: 0.4 + Math.random() * 0.7, drift: [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35], delay: Math.random() * 0.06 }); }
    return this.tween(420, (k) => { this.cam.shake = 0.07 * size * (1 - k); this.flash = 0.5 * size * (1 - k); }, ease.lin).then(() => { this.cam.shake = 0; this.flash = 0; });
  }
  // Taktická střela střelce: vzlétne ze stojanu a dopadne na pole
  strike(id, to, { dur = 780 } = {}) {
    const p = this.pieces.get(id), a = [p.x, 0, p.z], b = [sqX(to), 0, sqZ(to)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 0.01, H = 1.7 + L * 0.28;
    if (this.reduced) { p.rocket = false; this.shadowDirty = true; this.need(); return Promise.resolve(); }
    let last = 0;
    return this.tween(dur + L * 45, (k, t) => {
      const e = t * t * (1.6 - 0.6 * t), q = (u) => [mix(a[0], b[0], u), 4 * H * u * (1 - u) + 0.225 * (1 - u) - 0.2 * u, mix(a[2], b[2], u)], c = q(e), n = q(Math.min(1, e + 0.01)), m = e > 0.99 ? sub(c, q(e - 0.01)) : sub(n, c), d = norm(m);
      const ax = cross([0, 1, 0], d), l = Math.hypot(...ax), M0 = l < 1e-4 ? ident() : rot(Math.atan2(l, d[1]), ax[0] / l, ax[1] / l, ax[2] / l);
      p.fly = chain(trans(...c), M0, trans(0, -0.225, 0));
      if (t - last > 0.035) { last = t; this.puff([c[0] - d[0] * 0.1, c[1] - d[1] * 0.1, c[2] - d[2] * 0.1], { life: 0.8, s0: 0.06, s1: 0.26, a: 0.6, rise: 0.05 }); this.puff(c, { kind: 1, life: 0.12, s0: 0.22, s1: 0.1, col: [1, 0.6, 0.25], a: 0.9, rise: 0 }); }
    }, ease.lin).then(() => { p.fly = null; p.rocket = false; this.shadowDirty = true; return this.boom(to); });
  }
  // Civilní obrana zachraňuje: houkačka se roztočí a zásoby z ní zmizí
  save(id, { dur = 1150 } = {}) {
    const p = this.pieces.get(id); if (!p) return Promise.resolve(); const done = () => { p.wail = 0; p.rocket = false; this.shadowDirty = true; this.need(); }; if (this.reduced) { done(); return Promise.resolve(); } let last = 0;
    return this.tween(dur, (k, t) => { p.wail = 15 * t * t; if (t - last > 0.16) { last = t; this.puff([p.x, 0.1, p.z], { kind: 2, life: 0.6, s0: 0.3, s1: 1.7, col: [1, 0.72, 0.25], a: 0.5, rise: 0 }); } }, ease.lin).then(done);
  }
  // Strategická střela: vyletí ze sila mimo obraz
  launch(id, { dur = 1500 } = {}) {
    const p = this.pieces.get(id); p.rise = 1; p.open = 1; if (this.reduced) { p.fired = true; this.need(); return Promise.resolve(); }
    let last = 0;
    return this.tween(dur, (k, t) => {
      const y = 0.22 + 0.25 * t + 13 * Math.pow(Math.max(0, t - 0.22) / 0.78, 2.4); p.icbm = trans(p.x, y, p.z); this.cam.shake = 0.045 * (1 - t);
      if (t - last > 0.02) {
        last = t; const a = Math.random() * 6.28;
        this.puff([p.x, Math.max(0.66, y - 0.1), p.z], { life: 1.3, s0: 0.16, s1: 0.7, a: 0.7, rise: -0.1, drift: [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25] });
        if (t < 0.5) this.puff([p.x, 0.66, p.z], { life: 1.2, s0: 0.2, s1: 0.8, a: 0.6, rise: 0.15, drift: [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1] });
        this.puff([p.x, y - 0.05, p.z], { kind: 1, life: 0.14, s0: 0.5, s1: 0.2, col: [1, 0.66, 0.3], a: 1.2, rise: 0 });
      }
    }, ease.lin).then(() => { p.icbm = null; p.fired = true; p.lit = 0; this.cam.shake = 0; this.need(); });
  }
  incoming(to, { dur = 420 } = {}) { // dopad na krále; závěrečné bílé světlo řeší stránka
    if (this.reduced) return Promise.resolve();
    const g = { id: '_in' + to, type: 'R', side: 'w', x: sqX(to), z: sqZ(to), sq: -1, y: 0, alpha: 1, ghost: true, open: 0, rise: 0, lit: 0, glow: 0 }; this.pieces.set(g.id, g);
    return this.tween(dur, (k, t) => { const y = 12 * (1 - t); g.icbm = chain(trans(g.x, y + 0.6, g.z), rot(Math.PI, 1, 0, 0)); }, ease.lin).then(() => { this.pieces.delete(g.id); return this.boom(to, { size: 2.4 }); });
  }

  marks(list) { // [{ sq, f: příznaky, icon: 0–6, ink: 0–2, s: síla }]
    const d = this.marksData; d.fill(0); let live = false;
    for (const m of list) { const i = m.sq * 4; d[i] |= m.f || 0; if (m.icon) { d[i + 1] = m.icon; d[i + 2] = m.ink || 0; } d[i + 3] = Math.max(d[i + 3], Math.round((m.s ?? 1) * 255)); if ((m.f || 0) & MARK.CHECK) live = true; }
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tMarks); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, d);
    this.pulse = live && !this.reduced; this.need();
  }

  // ---------- kreslení ----------
  need() { if (!this.raf && !this.lost) this.raf = requestAnimationFrame((t) => this.frame(t)); }
  frame(t) {
    this.raf = 0; if (this.lost) return;
    this.time = t / 1000;
    if (this.tweens.size) {
      for (const w of [...this.tweens]) {
        w.t0 ??= t; const k = clamp((t - w.t0 - w.delay) / w.dur);
        if (t - w.t0 < w.delay) continue;
        w.fn(w.e(k), k); if (k >= 1) { this.tweens.delete(w); w.done(); }
      }
    }
    const busy = this.tweens.size || this.fx.length;
    if (busy) this.pace(t);
    if (!busy) this.lastT = 0;
    this.render();
    if (busy || this.pulse) this.need();
  }
  render() {
    if (this.lane === undefined) { if (this.wait) return; this.board(true); }
    const gl = this.gl, t0 = performance.now(), men = [], h = hash(); h(this.lamp);
    for (const p of this.pieces.values()) { const L = []; this.parts(p, (m, M4, small) => { L.push([m, M4, small]); h(M4); }); h([p.alpha, L.length, p.x, p.y, p.z, p.up || 0, p.lift || 0]); men.push([p, L]); }
    const pose = h(); if (this.shadowDirty || pose !== this.pose) { this.drawShadow(men); this.drawAO(); this.shadowDirty = false; this.pose = pose; } // stín se přepočítá, jen když se něco na desce opravdu pohnulo
    const VP = this.VP = this.viewProj(), P = this.pMain, u = P.u, W = this.cv.width, H = this.cv.height, room = this.roomOn, still = room && !this.free && this.eye[1] > 9.9, L = room ? this.placed(VP) : null, key = still ? this.roomKey(VP, L) : null;
    const kept = still && this.bg && this.bgKey === key, grab = still && !kept && this.lastKey === key; this.lastKey = key; // při partii se místnost za stolem nehýbe: jednou se nakreslí a schová, pak už se kreslí jen stůl
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const inside = () => { const d = this.dim; this.dim = d * this.far; this.common(this.pRoom, VP); this.drawRoom(this.pRoom.u, L); this.dim = d; }; // při hře zůstává kryt v šeru za stolem
    if (kept) { const B = this.pBg; gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bg.t); gl.uniform1i(B.u.uT, 0); this.full(null, W, H); }
    else if (room) {
      const Z = this.pZ; gl.useProgram(Z.p); gl.uniformMatrix4fv(Z.u.uVP, false, VP); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, 2);
      for (const [, , T, m] of L) { gl.uniformMatrix4fv(Z.u.uM, false, T); draw(gl, m, 0, m.solid); } gl.uniformMatrix4fv(Z.u.uM, false, ident()); draw(gl, this.m.room, 0, this.m.room.solid); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
      if (grab) { inside(); this.keep(W, H, key); }
    }
    this.common(P, VP, this.ambK ?? 1);
    const fade = [];
    const one = ([p, L]) => {
      const s = SIDES[p.side]; gl.uniform3fv(u.uBody, s.body); gl.uniform3fv(u.uAccent, s.accent); gl.uniform3fv(u.uPaint, s.paint);
      gl.uniform1f(u.uGlow, p.glow); gl.uniform1f(u.uAlpha, p.alpha); gl.uniform1f(u.uLit, p.lit * (p.blink ?? 1));
      for (const [m, M4] of L) { gl.uniformMatrix4fv(u.uM, false, M4); draw(gl, m); }
    };
    for (const q of men) q[0].alpha < 0.999 ? fade.push(q) : one(q);
    gl.uniform1f(u.uGlow, 0); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uLit, 0); gl.uniformMatrix4fv(u.uM, false, ident()); draw(gl, this.m.rim); draw(gl, this.m.board); // odpředu dozadu: figury, deska, místnost
    if (room && !kept && !grab) { inside(); if (fade.length) this.common(P, VP, this.ambK ?? 1); }
    if (fade.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); fade.forEach(one); gl.disable(gl.BLEND); }
    if (this.fx.length) this.drawFx(VP);
    this.onframe?.(VP);
    this.last = performance.now() - t0;
  }
  keep(W, H, key) { // schová právě nakreslenou místnost
    const gl = this.gl; if (!this.bg || this.bg.W !== W || this.bg.H !== H) { if (this.bg) gl.deleteTexture(this.bg.t); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, W, H); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); this.bg = { t, W, H }; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bg.t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); this.bgKey = key;
  }
  common(P, VP, k = 1) {
    const gl = this.gl, u = P.u;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSM, false, this.SM); gl.uniform3fv(u.uEye, this.eye); gl.uniform3fv(u.uLamp, this.lamp); gl.uniform3fv(u.uLampCol, this.lampCol.map((x) => x * this.dim * this.lampK * (this.roomOn ? 1 + 0.55 * this.far : 1)));
    gl.uniform4fv(u.uA, this.uA); gl.uniform4fv(u.uB, this.uB); gl.uniform1f(u.uDim, this.dim * k); gl.uniform1f(u.uRed ?? null, this.red ?? 0); if (this.plan) { gl.uniform1f(u.uNum, this.num || 0); gl.uniform3fv(u.uNumP, this.plan.num); gl.uniform3fv(u.uLo, this.plan.lo); } gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uFlash, this.flash); gl.uniform1f(u.uExpo, this.free?.expo ?? 1); gl.uniform4fv(u.uHz, !this.roomOn || (this.eye[1] > 9.9 && !this.free) ? [0, 0, 0, 0] : this.plan.N ? [this.sway[0] * 0.63, 11.5, this.sway[1] * 0.63, 1.26] : [this.sway[0], 9.96, this.sway[1], 2.03]); gl.uniform1iv(u.uFaceMap, [0, 1, 2, 3, 4, 5]);
    [[this.tFaces, u.uFaces, gl.TEXTURE_2D_ARRAY], [this.tBoard, u.uBoard], [this.tNorm, u.uBoardN], [this.ao.t, u.uAO], [this.tMarks, u.uMarks], [this.shadow.t, u.uShadow], [this.tGrain, u.uGrain], [this.tDecal, u.uDecal]].forEach(([t, loc, k], i) => { if (!loc) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k || gl.TEXTURE_2D, t); gl.uniform1i(loc, i); });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(u.uGlow, 0); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uLit, 0); gl.uniform3f(u.uSignal, 1, 0.42, 0.08); gl.uniform3f(u.uGlowCol, 1, 0.75, 0.35);
  }
  drawShadow(men) {
    const gl = this.gl, L = this.lamp, P = this.pSh;
    this.SM = mul(perspective(1.52, 1, 3, 16), lookAt(L, [0, 0, 0], [0, 0, -1]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.f); gl.viewport(0, 0, this.shadow.size, this.shadow.size);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(false, false, false, false); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uSM, false, this.SM);
    gl.uniformMatrix4fv(P.u.uM, false, ident()); draw(gl, this.m.rim);
    for (const [p, L] of men) if (p.alpha > 0.4) for (const [m, M4, small] of L) { if (small) continue; gl.uniformMatrix4fv(P.u.uM, false, M4); draw(gl, m); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  drawAO() {
    const gl = this.gl, P = this.pAO, u = P.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ao.f); gl.viewport(0, 0, this.ao.size, this.ao.size); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    gl.useProgram(P.p); gl.bindVertexArray(this.quad);
    for (const p of this.pieces.values()) {
      const die = p.type === 'P', r = (die ? DIE / 2 : 0.37) * 2, y = p.y + (p.up || 0) + (p.lift || 0), k = clamp(1 - y * 1.6) * p.alpha * (die ? 0.78 : 0.72);
      gl.uniform4f(u.uQ, p.x / HALF, -p.z / HALF, r / HALF, r / HALF); gl.uniform2f(u.uC, 1, 0); gl.uniform1f(u.uK, k); gl.uniform1f(u.uSq, die ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  drawFx(VP) {
    const gl = this.gl, P = this.pFx, u = P.u, c = this.cam;
    gl.useProgram(P.p); gl.bindVertexArray(this.quad); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(u.uVP, false, VP);
    const z = norm(this.eye), x = norm(cross([0, 1, 0], z)), y = cross(z, x), now = this.time;
    for (const f of [...this.fx]) {
      f.t0 ??= now; const k = (now - f.t0 - (f.delay || 0)) / f.life; if (k < 0) continue; if (k >= 1) { this.fx.splice(this.fx.indexOf(f), 1); continue; }
      const o = f.at(k), flat = f.kind === 2;
      gl.uniform3fv(u.uO, o.p); gl.uniform3fv(u.uX, flat ? [1, 0, 0] : x); gl.uniform3fv(u.uY, flat ? [0, 0, -1] : y); gl.uniform1f(u.uS, o.s); gl.uniform1f(u.uRot, o.r || 0); gl.uniform4fv(u.uCol, o.c); gl.uniform1f(u.uKind, f.kind); gl.uniform1f(u.uSeed, f.seed || 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }
}
