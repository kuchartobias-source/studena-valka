// Tenká vrstva nad WebGL2: programy, síťe, textury, plátna mimo obraz.
export function program(gl, vs, fs, name = '') {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArray;\nprecision highp sampler2DShadow;\n' + src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram(), a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  let u = null; // na výsledek překladu se čeká až při prvním použití; do té doby se překládá souběžně a stránka zatím maluje
  return { p, get u() {
    if (u) return u;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`shader ${name}: ${gl.getShaderInfoLog(a) || ''} ${gl.getShaderInfoLog(b) || ''} ${gl.getProgramInfoLog(p) || ''}`);
    u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i), key = inf.name.replace(/\[0\]$/, ''); u[key] = gl.getUniformLocation(p, inf.name); }
    gl.deleteShader(a); gl.deleteShader(b); return u;
  } };
}

// Síť s vrcholy podle shapes.js: poloha 3, normála 3, obrázek 2, materiál 1, zastínění 1
export function mesh(gl, g) {
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
  let off = 0;
  [3, 3, 2, 1, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); off += n * 4; });
  const big = g.v.length / 10 > 65535, A = [], B = []; for (let k = 0; k < g.i.length; k += 3) { const m = g.v[g.i[k] * 10 + 8]; (m === 37 || m === 58 ? B : A).push(g.i[k], g.i[k + 1], g.i[k + 2]); } // nálepky s vystřiženým okrajem jsou až na konci
  const I = A.concat(B);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(I) : new Uint16Array(I), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < g.v.length; k += 10) for (let i = 0; i < 3; i++) { const v = g.v[k + i]; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; } // obalová koule: co je mimo záběr, se nekreslí
  return { vao, vb, ib, n: I.length, solid: A.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, c: lo.map((v, i) => (v + hi[i]) / 2), r: Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2 };
}
export function unmesh(gl, m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ib); }
export function draw(gl, m, a = 0, b = m.n) { if (b > a) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, b - a, m.type, a * (m.type === gl.UNSIGNED_INT ? 4 : 2)); } } // od a do b; 0–solid = celá tělesa, zbytek nálepky

export function texture(gl, src, { mip = true, wrap = gl.CLAMP_TO_EDGE, srgb = false, aniso = 8, pre = false } = {}) {
  const t = gl.createTexture(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  tune(gl, gl.TEXTURE_2D, mip, wrap, aniso);
  return t;
}
const CAP = new WeakMap(); // dotaz na kartu zdrží, proto jen jednou, a hned na začátku
export function sharp(gl, again) { let c = CAP.get(gl); if (!c || again) { /* po obnově grafiky je potřeba rozšíření zapnout znovu */ const e = gl.getExtension('EXT_texture_filter_anisotropic'); CAP.set(gl, c = { k: e?.TEXTURE_MAX_ANISOTROPY_EXT, max: e ? gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1 }); } return c; }
export function tune(gl, target, mip, wrap, aniso = 8) {
  if (mip) gl.generateMipmap(target);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
  const e = sharp(gl); if (e.k && mip) gl.texParameterf(target, e.k, Math.min(aniso, e.max));
}

// Vrstvy stejně velkých pláten v jedné textuře (strany kostek, nápisy)
export function layers(gl, list, size) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(size)) + 1, gl.RGBA8, size, size, list.length);
  // Převrácení při nahrávání u vrstvených textur zlobí, proto se plátna převrátí předem
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  list.forEach((cv, i) => {
    x.setTransform(1, 0, 0, -1, 0, size); x.clearRect(0, 0, size, size); x.drawImage(cv, 0, 0, size, size);
    const d = x.getImageData(0, 0, size, size);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.data.buffer));
  });
  tune(gl, gl.TEXTURE_2D_ARRAY, true, gl.CLAMP_TO_EDGE);
  return t;
}

export function depthTarget(gl, size) {
  const t = gl.createTexture(), f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, f, size };
}
export function colorTarget(gl, size, mips = false) {
  const t = gl.createTexture(), f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(size)) + 1 : 1, gl.RGBA8, size, size);
  tune(gl, gl.TEXTURE_2D, false, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, f, size };
}
