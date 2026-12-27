// Shadery stolu. Světlo: lampa nad stolem (se stínem) + odraz místnosti s dvěma zářivkami na stropě.
export const VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in float aMat; layout(location=4) in float aAo;
uniform mat4 uVP, uM, uSM;
out vec3 vP, vN; out vec2 vUv; flat out int vMat; out vec4 vS; out float vAo;
void main() {
  vec4 p = uM * vec4(aPos, 1.);
  vP = p.xyz; vN = mat3(uM) * aNor; vUv = aUv; vMat = int(aMat + .5); vAo = aAo; vS = uSM * p;
  gl_Position = uVP * p;
}`;

export const FS = `
in vec3 vP, vN; in vec2 vUv; flat in int vMat; in vec4 vS; in float vAo;
uniform vec3 uEye, uLamp, uLampCol, uBody, uAccent, uPaint, uGlowCol, uSignal;
uniform vec4 uA[64];            // barva (lineárně) + drsnost
uniform vec4 uB[64];            // kov, lak, svit, –
uniform sampler2D uGrain, uDecal; uniform vec4 uBox[24]; uniform int uBoxN; uniform float uTube, uRed, uTx, uGas, uNum; uniform vec4 uNumP; uniform vec3 uNumE; uniform vec3 uLo, uHi;
uniform float uGlow, uAlpha, uLit, uDim, uTime, uFlash, uExpo;
uniform vec4 uHz; // ústí lampy a jeho poloměr; 0 = lampa není vidět
uniform sampler2DArray uFaces; uniform sampler2D uBoard, uBoardN, uAO, uMarks; uniform sampler2DShadow uShadow;
uniform int uFaceMap[6];
out vec4 oC;
const float PI = 3.14159265;

float shadow() {
  vec3 s = vS.xyz / vS.w * .5 + .5; s.z -= .0009;
  if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.;
  float k = 0., r = 1.6 / 2048.;
  k += texture(uShadow, s) * 2.;
  k += texture(uShadow, s + vec3(r, r * .4, 0.)); k += texture(uShadow, s + vec3(-r, -r * .4, 0.));
  k += texture(uShadow, s + vec3(-r * .4, r, 0.)); k += texture(uShadow, s + vec3(r * .4, -r, 0.));
  return k / 6.;
}
// Zářivka jako úsečka: nejbližší bod + útlum
vec3 tube(vec3 p, vec3 n, vec3 v, float ro, vec3 a, vec3 b, out float sp) {
  vec3 ab = b - a, L = a + ab * clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.) - p; float d = length(L); L /= d;
  float nl = max(dot(n, L), 0.) * .72 + .28 * max(0., dot(n, L) * .5 + .5), at = 1. / (1. + d * d * .011);
  vec3 R = reflect(-v, n), Lr = a - p; float k = clamp((dot(R, Lr) * dot(R, ab) - dot(Lr, ab)) / max(dot(ab, ab) - dot(R, ab) * dot(R, ab), .001), 0., 1.);
  vec3 q = Lr + ab * k; float dd = length(cross(R, q)) , w = .22 + ro * ro * length(q) * 1.4; sp = (dot(R, q) > 0. ? exp(-dd * dd / (w * w)) : 0.) * at;
  return vec3(.80, .98, .90) * nl * at;
}
float sdBox(vec3 p, vec3 c, vec3 h) { vec3 q = abs(p - c) - h; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float corners(vec3 p, vec3 n) {
  vec3 a = max(p - uLo, 0.), b = uHi - p; float k = 1.;
  k *= 1. - .42 * exp(-a.x * .34) * (1. - abs(n.x)); k *= 1. - .42 * exp(-b.x * .34) * (1. - abs(n.x));
  k *= 1. - .42 * exp(-a.z * .34) * (1. - abs(n.z)); k *= 1. - .42 * exp(-b.z * .34) * (1. - abs(n.z));
  k *= 1. - .50 * exp(-a.y * .34) * (1. - abs(n.y)); k *= 1. - .30 * exp(-b.y * .34) * (1. - abs(n.y));
  for (int i = 0; i < uBoxN; i++) { float d = sdBox(p, uBox[i * 2].xyz, uBox[i * 2 + 1].xyz); k *= 1. - .62 * exp(-max(d, 0.) * .85); }
  return k;
}
// Místnost: kvádr s nízkým stropem, dole zelená olejová barva, nahoře krémová, na stropě dvě zářivky
vec3 room(vec3 p, vec3 d, float r) {
  vec3 lo = vec3(-9., -3., -8.), hi = vec3(9., 6.2, 9.), t = max((lo - p) / d, (hi - p) / d);
  float k = min(min(t.x, t.y), t.z); vec3 h = p + d * k, c;
  float b = .12 + r * 2.6;
  if (t.y <= t.x && t.y <= t.z) {
    if (d.y > 0.) {
      c = vec3(.30, .30, .26);
      float w = (smoothstep(b, -b, abs(abs(h.x) - 3.1) - .28)) * smoothstep(b, -b, abs(h.z + .5) - 4.6);
      c += vec3(.86, 1., .93) * w * mix(4.2, 1.5, clamp(r * 1.8, 0., 1.));
      float l = smoothstep(b, -b, length(h.xz - uLamp.xz * 1.02) - .75);
      c += uLampCol * l * mix(.34, .1, clamp(r * 1.8, 0., 1.));
    } else c = vec3(.055, .06, .055);
  } else {
    c = mix(vec3(.05, .085, .068), vec3(.25, .24, .19), smoothstep(-b, b, h.y - .9));
    c *= .75 + .25 * smoothstep(-3., 5., h.y);
  }
  return c * uDim;
}
vec3 amb(vec3 n) { return mix(vec3(.075, .083, .074), vec3(.36, .37, .335), n.y * .5 + .5) * uDim; }

// Vyfrézovaná značka: normála se pohne podle sklonu výšky
vec3 bump(vec3 n, float h, float k) {
  vec3 dx = dFdx(vP), dy = dFdy(vP); float hx = dFdx(h), hy = dFdy(h);
  vec3 a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a);
  return normalize(abs(det) * n - sign(det) * (hx * a + hy * b) * k);
}
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
// Číslo 1137 přes zadní stěnu a všechno, co na ní je; p v násobcích výšky číslice
float cislo(vec2 p) {
  float i = clamp(floor((p.x + 1.6) / .8), 0., 3.); p.x -= -1.5 + i * .8;
  if (i < 1.5) return min(seg(p, vec2(.34, -.5), vec2(.34, .5)), seg(p, vec2(.34, .5), vec2(.08, .24)));
  if (i > 2.5) return min(seg(p, vec2(.04, .5), vec2(.58, .5)), seg(p, vec2(.58, .5), vec2(.22, -.5)));
  vec2 q = p - vec2(.27, -.2); float a = atan(q.y, q.x), r = a > 1.45 || a < -2.6 ? min(length(q - vec2(.036, .298)), length(q - vec2(-.257, -.155))) : abs(length(q) - .3);
  return min(r, min(seg(p, vec2(.04, .5), vec2(.54, .5)), seg(p, vec2(.54, .5), vec2(.27, .1))));
}
float box(vec2 q, vec2 b) { vec2 d = abs(q) - b; return max(d.x, d.y); }
float cov(float d) { float w = fwidth(d); return clamp(.5 - d / max(w, 1e-5), 0., 1.); }

void main() {
  int m = vMat;
  vec4 A = uA[m], B = uB[m];
  vec3 col = A.rgb, N = normalize(vN), emi = vec3(0.);
  float ro = A.a, me = B.x, coat = B.y, ao = vAo; vec4 mk = vec4(0.);
  vec3 V = normalize(uEye - vP);
#ifdef ROOM
  if (m == 38) { emi = vec3(.86, 1., .93) * 1.4 * uTube * uGas * mix(vec3(1.), vec3(1.2, .06, .03), uRed); } else if (m == 39) emi = uLit > .5 ? vec3(2.1, 1.7, 1.15) : uLampCol * 2.2; // kontrolky svítí i bez lustru
#else
  if (m == 0) col = uBody; else if (m == 1) col = uAccent; else if (m == 21) col = uAccent;
  else if (m == 4) { emi = uSignal * uLit; col = mix(uSignal * .16, uSignal * .5, uLit); }
  else if (m >= 10 && m <= 15) {
    vec4 t = texture(uFaces, vec3(vUv, float(uFaceMap[m - 10])));
    col = mix(uBody, uPaint, t.r); ro = mix(ro, .62, t.r); coat = mix(coat, .25, t.r);
    N = bump(N, t.b * .016, 1.);
  } else if (m == 17) {
    vec4 t = texture(uBoard, vUv), q = texture(uBoardN, vUv);
    col = pow(t.rgb, vec3(2.2)); ro = q.b; vec2 e = q.rg * 2. - 1.; N = normalize(vec3(e.x, 1., -e.y)); me = q.a < .5 ? .85 : 0.;
    ao *= texture(uAO, vUv).r;
    vec2 g = vec2(vP.x + 4., 4. - vP.z); // souřadnice pole: x sloupec, y řada
    if (g.x > 0. && g.y > 0. && g.x < 8. && g.y < 8.) {
      vec4 k = texelFetch(uMarks, ivec2(g), 0); int f = int(k.r * 255. + .5); float s = k.a; vec2 u = fract(g) * 2. - 1.;
      float pulse = .82 + .18 * sin(uTime * 5.);
      #define INK(C, W) { float w_ = clamp((W) * s, 0., 1.); mk = vec4(mk.rgb * (1. - w_) + (C) * w_, mk.a + (1. - mk.a) * w_); }
      if ((f & 8) != 0) INK(vec3(.62, .40, .08), (cov(box(u, vec2(.97))) - cov(box(u, vec2(.87)))) * .75 + .12)
      if ((f & 32) != 0) INK(mix(vec3(.02, .22, .52), vec3(.72, .05, .02), step(.2, uRed)), cov(abs(fract((u.x + u.y) * 4.) - .5) - .14) * .5 + .16)
      if ((f & 16) != 0) INK(vec3(.85, .035, .015), (cov(abs(fract((u.x - u.y) * 3.) - .5) - .22) * .6 + .18) * pulse)
      if ((f & 128) != 0) INK(vec3(.95, .03, .015), (.35 + .5 * smoothstep(1.3, .2, length(u))) * pulse)
      if ((f & 1) != 0) INK(vec3(1.1, .52, .05), (cov(box(u, vec2(.96))) - cov(box(u, vec2(.82)))) * step(.42, min(abs(u.x), abs(u.y))) + .26 * cov(box(u, vec2(.96))))
      if ((f & 4) != 0) INK(vec3(1.05, .07, .02), (cov(box(u, vec2(.96))) - cov(box(u, vec2(.80)))) * step(.38, min(abs(u.x), abs(u.y))) + .2 * cov(box(u, vec2(.96))))
      if ((f & 64) != 0) INK(vec3(1.05, .07, .02), min(cov(abs(length(u) - .62) - .055) + cov(box(u, vec2(.04, .86))) + cov(box(u, vec2(.86, .04))), 1.))
      int ic = int(k.g * 255. + .5), ik = int(k.b * 255. + .5);
      if ((f & 2) != 0 && ic == 0) INK(vec3(.03, .30, .17), cov(length(u) - .2) * .92)
      if (ic > 0) {
        vec2 w = u / .64 * .5 + .5; float a = 0.;
        if (uEye.z < 0.) w = 1. - w;
        if (w.x > 0. && w.y > 0. && w.x < 1. && w.y < 1.) a = texture(uFaces, vec3((w - .5) * .7 + .5, float(ic - 1))).r;
        if (ik == 4) { INK(vec3(1.35, .72, .10), cov(abs(length(u) - .80) - .055)) INK(vec3(.02, .23, .13), a) } // na mém objektu zůstane žlutý kroužek
        else if (ik == 0) INK(vec3(.02, .23, .13), a)                                   // možný tah kostky: co přijde nahoru
        else if (ik == 1) { INK(vec3(.03, .035, .03), cov(length(u) - .62) * .72) INK(vec3(1.5, .82, .16), a) }   // vlastní objekt
        else if (ik == 2) { INK(vec3(.02, .06, .16), cov(length(u) - .62) * .78) INK(vec3(.42, .82, 1.6), a) }    // odhalený objekt soupeře
        else { INK(vec3(.02, .02, .02), cov(length(u) - .62) * .8) INK(vec3(.42, .40, .36), a) }                  // zničený objekt
      }
    }
  }
#endif
#ifdef ROOM
  {
    vec2 w = abs(N.x) > .5 ? vP.zy : abs(N.y) > .5 ? vP.xz : vP.xy;
    vec4 g1 = texture(uGrain, w * .031), g2 = texture(uGrain, w * .17 + .37), g3 = texture(uGrain, w * .63);
    float bl = g1.g * .6 + g2.g * .4, fine = g3.r;
    if (m == 32) { // stěna: dole olejový nátěr, nahoře vápno
      float y = vP.y + (g2.g - .5) * .03, band = smoothstep(-.02, .02, y - 3.6), line = smoothstep(.02, 0., abs(y - 3.6) - .09);
      vec3 lowc = uA[32].rgb * (.82 + .36 * bl), hic = uA[33].rgb * (.80 + .34 * bl);
      float seam = min(abs(fract(vP.y / 5.6 + .1) - .5), min(abs(fract((abs(N.x) > .5 ? vP.z : vP.x) / 12.5 + .5) - .5), 1.)); // spáry bednění
      hic *= 1. - .16 * smoothstep(.006, 0., seam); hic *= mix(1., .8, smoothstep(.62, .9, g1.b) * .7);
      col = mix(lowc, hic, band); col = mix(col, vec3(.035, .05, .042), line * .85);
      float chip = smoothstep(.80, .84, g2.b * .6 + g1.b * .55) * (1. - smoothstep(-6.6, -1., vP.y)); col = mix(col, vec3(.27, .25, .21), chip * (1. - band));
      col *= 1. - .35 * smoothstep(-4., -7., vP.y) * (.4 + bl);
      ro = mix(.30 + .22 * fine, .86, max(band, chip)); coat = 0.; N = bump(N, (g3.a * .4 + g2.a * .6) * mix(.022, .034, band), 1.);
    } else if (m == 34) { // strop: beton s otiskem prken
      float pl = fract(vP.z / 1.7), e = smoothstep(.03, 0., min(pl, 1. - pl)); col = uA[34].rgb * (.72 + .5 * bl) * (1. - .25 * e) * (.9 + .2 * fract(floor(vP.z / 1.7) * .618)); ro = .95;
      N = bump(N, (g3.a + g2.a) * .08 - e * .05, 1.);
    } else if (m == 35) { // podlaha: staré dlaždice
      vec2 t = vP.xz / 2.6, id = floor(t), f = fract(t); float ck = mod(id.x + id.y, 2.), gr = smoothstep(.022, .008, min(min(f.x, f.y), min(1. - f.x, 1. - f.y)));
      vec3 a = uA[35].rgb, b = uA[36].rgb; col = mix(a, b, ck) * (.74 + .5 * bl) * (.93 + .14 * fract(sin(dot(id, vec2(12.9, 78.2))) * 4375.5)); col = mix(col, vec3(.03, .032, .028), gr * .8);
      float worn = smoothstep(.55, .8, g1.b); ro = mix(.34, .62, worn) + .12 * fine; col *= mix(1., 1.12, worn); N = bump(N, g3.a * .02 - gr * .02, 1.);
    } else if (m == 37 || m == 58) { vec4 t = texture(uDecal, vUv); col = pow(t.rgb / max(t.a, .001), vec3(2.2)); if (t.a < .5) discard; ro = .5; col *= .9 + .2 * bl; if (m == 58) { ro = .3; emi = col * vec3(1., .8, .5) * .2 * uLit; } }
    else if (m == 55) { float k = texture(uGrain, w * 1.7).r * .6 + g3.g * .4; col *= .62 + .75 * smoothstep(.3, .75, k) - .25 * step(.8, g3.b); N = bump(N, g3.a * .03, 1.); }
    else if (m == 24) { col *= .45 + .75 * smoothstep(-.3, .6, sin(vUv.x * 190.) * sin(vUv.y * 90.)) * (.6 + .6 * g3.r); }
    else if (m == 28) { emi = vec3(.012, .20, .045); }
    else if (m == 29) { col *= .74 + .5 * smoothstep(.35, .7, texture(uGrain, w * 1.3).b); N = bump(N, texture(uGrain, w * 1.3).b * .05, 1.); }
    else if (m == 49 || m == 57 || m >= 60) { col *= .95 + .1 * g3.r; }
    else { col *= .88 + .24 * bl; ro = clamp(ro + (fine - .5) * .16, .05, 1.); }
    ao *= corners(vP, normalize(vN));
  }
#endif
  float nv = max(dot(N, V), .02), sh = shadow();
  vec3 F0 = mix(vec3(.04), col, me), dif = col * (1. - me);
  vec3 L = uLamp - vP; float d2 = dot(L, L); L /= sqrt(d2);
  float cone = smoothstep(.55, .86, L.y), nl = max(dot(N, L), 0.);
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.);
  float a = max(ro * ro, .012), a2 = a * a, dn = nh * nh * (a2 - 1.) + 1., D = a2 / (PI * dn * dn), kk = a * .5 + .04;
  float G = .25 / ((nv * (1. - kk) + kk) * (nl * (1. - kk) + kk));
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.);
  vec3 lit = uLampCol * cone * sh * nl * 38. / d2;
  vec3 c = dif * lit / PI * 2.2 + lit * min(D * G, 14.) * F;
  // lak: druhý, ostrý odraz
  float ca = .035, cd = nh * nh * (ca * ca - 1.) + 1.; float cs = ca * ca / (PI * cd * cd);
  float fc = (.04 + .96 * pow(1. - vh, 5.)) * coat;
  c += lit * min(cs * .25, 10.) * fc;
  vec3 R = reflect(-V, N); float so = clamp(pow(nv + ao, exp2(-16. * ro - 1.)) - 1. + ao, 0., 1.);
  vec3 Fr = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.);
#ifdef ROOM
  { // zářivky na stropě místnosti
    float s1, s2; vec3 t1 = tube(vP, N, V, ro, vec3(-uTx, 13., -11.5), vec3(-uTx, 13., 10.5), s1), t2 = tube(vP, N, V, ro, vec3(uTx, 13., -11.5), vec3(uTx, 13., 10.5), s2);
    vec3 tc = mix(vec3(1.), vec3(1.6, .10, .05), uRed);
    c += dif * (t1 + t2) * tc * .98 * uTube * ao + (s1 + s2) * tc * vec3(.8, .98, .9) * uTube * (Fr + coat * .05) * mix(5., .7, clamp(ro * 1.6, 0., 1.)) * ao;
    c += dif * mix(vec3(.21, .225, .20), vec3(.20, .03, .02), uRed) * uTube * ao;
    if (uNum > 0.) { // svítivá barva: číslo leží na všem u zadní stěny a místnost po něm lehce zezelená
      float zz = vP.z - uLo.z; c += dif * vec3(.022, .092, .042) * uNum * (.4 + .6 * clamp(.5 - .5 * N.z, 0., 1.)) / (1. + max(zz, 0.) * .05) * ao;
      if (zz < 5. && zz > -.2 && N.z > -.5) { float n1 = texture(uGrain, vP.xy * .09).g, n2 = texture(uGrain, vP.xy * .5).r, d = cislo((uNumE.xy + (vP.xy - uNumE.xy) * (uLo.z - uNumE.z) / (vP.z - uNumE.z) - uNumP.xy) / uNumP.zw) + (n1 - .5) * .035; emi += vec3(.018, .105, .042) * uNum * smoothstep(.092, .068, d) * (.55 + .75 * n1) * (.8 + .35 * n2) + vec3(.0035, .020, .008) * uNum * smoothstep(.24, .05, d); }
    }
    if (vP.z < uLo.z - .02) { float deep = exp((vP.z - uLo.z) * .17); c *= deep; emi *= deep; } // chodba za zdí se ztrácí ve tmě
  }
#else
  c += dif * amb(N) * ao + room(vP, R, ro) * Fr * so;
  if (coat > .01) c += room(vP, R, .03) * (.04 + .96 * pow(1. - nv, 5.)) * coat * so;
#endif
  c = c * (1. - mk.a) + mk.rgb * (.62 + .38 * min(1., sh * nl * 1.4));
  c += emi * 3.;
  c += uGlowCol * uGlow * (.16 + .9 * pow(1. - nv, 2.5));
  c += vec3(1., .8, .55) * uFlash * (dif * 2.5 + .1);
  if (uHz.w > 0.) { // kužel světla pod lampou: prach ve vzduchu podél pohledu
    vec3 d = vP - uEye; float len = length(d); d /= len; vec2 e = uEye.xz - uHz.xz; float t0 = clamp(-dot(e, d.xz) / max(dot(d.xz, d.xz), .001), 0., len), s = 0.;
    for (int i = 0; i < 14; i++) { float t = t0 + (float(i) - 6.5) * .95; if (t < 0. || t > len) continue; vec3 q = uEye + d * t; float h = uHz.y - q.y; if (h < 0. || h > 11.) continue; float R = uHz.w * .96 + h * .5; s += smoothstep(R, R * .35, length(q.xz - uHz.xz)) * exp(-h * .2); }
    c += uLampCol * s * (uHz.w < 1.5 ? .012 : .034);
  }
  c *= uExpo;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  oC = vec4(c * uAlpha, uAlpha);
}`;

export const VS_SH = `
layout(location=0) in vec3 aPos; uniform mat4 uSM, uM; void main() { gl_Position = uSM * uM * vec4(aPos, 1.); }`;
export const FS_SH = `void main() {}`;

// Měkké zatmavení pod figurami do malé textury (tvar: 0 kruh, 1 čtverec)
export const VS_AO = `
layout(location=0) in vec2 aP; uniform vec4 uQ; uniform vec2 uC; out vec2 vU;
void main() { vU = aP; vec2 r = vec2(aP.x * uC.x - aP.y * uC.y, aP.x * uC.y + aP.y * uC.x); gl_Position = vec4(uQ.xy + r * uQ.zw, 0., 1.); }`;
export const FS_AO = `
in vec2 vU; uniform float uK, uSq; out vec4 oC;
void main() { vec2 q = abs(vU) * 2.; float d = mix(length(q) - 1., length(max(q - 1., 0.)) + min(max(q.x, q.y) - 1., 0.), uSq); oC = vec4(vec3(1. - uK * smoothstep(1., -.35, d)), 1.); }`;

// Kouř, záblesky a stopy raket
export const VS_FX = `
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uO, uX, uY; uniform float uS, uRot; out vec2 vU;
void main() { vU = aP; float c = cos(uRot), s = sin(uRot); vec2 r = vec2(aP.x * c - aP.y * s, aP.x * s + aP.y * c) * uS; gl_Position = uVP * vec4(uO + uX * r.x + uY * r.y, 1.); }`;
export const FS_FX = `
in vec2 vU; uniform vec4 uCol; uniform float uKind, uSeed; out vec4 oC;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float r = length(vU), a;
  if (uKind < .5) { float k = n(vU * 2.6 + uSeed) * .6 + n(vU * 5.7 - uSeed) * .4; a = smoothstep(1., .15, r + (k - .5) * .9) * (.55 + .45 * k); }
  else if (uKind < 1.5) a = pow(max(0., 1. - r), 2.2);
  else a = smoothstep(1., .93, r) * smoothstep(.78, .92, r);
  oC = vec4(uCol.rgb * uCol.a * a, uKind > .5 && uKind < 1.5 ? 0. : uCol.a * a);
}`;
