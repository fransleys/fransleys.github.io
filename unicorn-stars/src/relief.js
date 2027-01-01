// Reliëf: kasseien met echte diepte (parallax), dakpannen en bobbels in het gras. Alles wordt bij het laden berekend, zonder plaatjes.
import * as T from 'three';
const gok = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const zacht = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const plaat = (d, n, srgb = false) => { const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
// hoogtes (in meter) omzetten naar schuinte: rood en groen = helling, blauw = hoogte, alfa = tint
function helling(h, n, m, kracht) { const g = (x, y) => h[((y + n) % n) * n + (x + n) % n], k = n / m / 2, uit = new Float32Array(n * n * 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { uit[(y * n + x) * 2] = (g(x + 1, y) - g(x - 1, y)) * k * kracht; uit[(y * n + x) * 2 + 1] = (g(x, y + 1) - g(x, y - 1)) * k * kracht; } return uit; }

// ---------- kasseien ----------
const VAK = 8, DIEP = 0.1;                               // de tekening herhaalt om de 8 meter; voegen zijn 10 cm diep
let keiT = null;
function keien() {
  if (keiT) return keiT; const n = 1024, K = 8, Q = 10, h = new Float32Array(n * n), tint = new Float32Array(n * n), sw = VAK / K, sh = VAK / Q;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * VAK, Y = y / n * VAK, r = Math.floor(Y / sh), o = r % 2 ? sw / 2 : 0, c = Math.floor((X - o + VAK) / sw) % K, id = r * 17 + c, g = (i, s) => (gok(id + 3, i) - 0.5) * s;
    let u = X - o - c * sw; if (u < 0) u += VAK; u = u - sw / 2 - g(1, 0.035); const v = Y - r * sh - sh / 2 - g(2, 0.03), a = sw / 2 - 0.022 - gok(id, 3) * 0.03, b = sh / 2 - 0.02 - gok(id, 4) * 0.028, R = 0.17 + gok(id, 5) * 0.07;
    const wob = 0.018 * Math.sin(u * 9 + id) + 0.016 * Math.sin(v * 11 + id * 2.3), qx = Math.abs(u) - a + R, qy = Math.abs(v) - b + R, d = -(Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - R) + wob, bol = d <= 0 ? 0 : Math.sqrt(1 - (1 - Math.min(1, d / 0.17)) ** 2), p = y * n + x;
    h[p] = bol * (0.8 + g(6, 0.22) + u * g(7, 0.34) + v * g(8, 0.34)) + bol * 0.022 * (Math.sin(X * 14.137 + Y * 9.425 + id) + Math.sin(X * 21.99 - Y * 18.85)) + (1 - bol) * 0.03 * gok(x, y);
    tint[p] = Math.min(1, Math.max(0, 0.1 + 0.8 * gok(id, 9) + 0.16 * (gok(x >> 1, y >> 1) - 0.5) + 0.05 * Math.sin(u * 13 + v * 5 + id)));
  }
  const s = helling(h, n, VAK, DIEP), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = 127.5 + 63 * Math.max(-2, Math.min(2, s[i * 2])); d[i * 4 + 1] = 127.5 + 63 * Math.max(-2, Math.min(2, s[i * 2 + 1])); d[i * 4 + 2] = Math.max(0, Math.min(1, h[i])) * 255; d[i * 4 + 3] = tint[i] * 255; }
  const ruw = plaat(d, n); ruw.anisotropy = 1; const fijn = plaat(d, n); fijn.anisotropy = 4; return keiT = { fijn, ruw };
}
// Bestrating: 'masker' zegt waar er stenen liggen. De regenboog en de witte lijnen zijn verf op de stenen.
export function keiMateriaal(masker, zon, kleuren) {
  const m = new T.MeshStandardMaterial({ map: masker, transparent: true, roughness: 0.8, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = s => {
    s.uniforms.uKei = { value: keien().fijn }; s.uniforms.uRuw = { value: keien().ruw }; s.uniforms.uZon = { value: zon.clone().normalize() }; s.uniforms.uBoog = { value: kleuren.map(c => new T.Color(c)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPl; uniform sampler2D uKei, uRuw; uniform vec3 uZon; uniform vec3 uBoog[7]; float keiH; vec3 keiN;
      float streep(float r, float m, float b, float e){ return 1. - smoothstep(b - e, b + e, abs(r - m)); }
      float vlekH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float vlek(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(vlekH(i), vlekH(i + vec2(1., 0.)), f.x), mix(vlekH(i + vec2(0., 1.)), vlekH(i + 1.), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
      vec2 wp = vPl.xz, gx = dFdx(wp) / ${VAK}.0, gy = dFdy(wp) / ${VAK}.0; float ver = distance(cameraPosition, vPl), dicht = 1. - smoothstep(13., 22., ver); vec2 uk = wp / ${VAK}.0; float schaduw = 0.;
      if (dicht > 0.) { float lod = log2(max(min(length(gx), length(gy)) * 1024. * 1.5, 1.));
        vec3 kijk = normalize(cameraPosition - vPl); vec2 stap = -kijk.xz / max(kijk.y, .22) * ${DIEP} * dicht / ${VAK}.0 / 7.; float laag = 1., h0 = 1., h1 = textureLod(uRuw, uk, lod).b;
        for (int i = 0; i < 7; i++) { if (h1 >= laag) break; laag -= 1. / 7.; uk += stap; h0 = h1; h1 = textureLod(uRuw, uk, lod).b; }
        float na = h1 - laag, voor = laag + 1. / 7. - h0; uk -= stap * clamp(na / max(na + voor, .001), 0., 1.);
        float hh = textureLod(uRuw, uk, lod).b; vec2 zs = uZon.xz / max(uZon.y, .2) * ${DIEP} / ${VAK}.0; for (int i = 1; i < 3; i++) { float t = float(i) * .4; schaduw = max(schaduw, textureLod(uRuw, uk + zs * t, lod).b - hh - t * .9); } schaduw = clamp(schaduw * 3., 0., 1.) * dicht;
      }
      vec4 kei = textureGrad(uKei, uk, gx, gy); wp = uk * ${VAK}.0; keiH = kei.b; keiN = normalize(vec3(-(kei.r - .5) * 4.05, 1., -(kei.g - .5) * 4.05));
      float steen = smoothstep(.1, .5, keiH), grof = vlek(wp * .17), fijn = vlek(wp * .9 + 7.);
      vec3 kl = mix(vec3(.70, .54, .36), vec3(.99, .87, .67), kei.a); kl = mix(kl, vec3(.92, .66, .55), smoothstep(.6, .95, fract(kei.a * 3.7 + .2)) * .45); kl = mix(kl, vec3(.70, .70, .70), smoothstep(.62, .95, fract(kei.a * 5.3 + .5)) * .35); kl *= .84 + .3 * grof;
      float r = length(wp), e = fwidth(r) * .7 + .015, verf = .8 * (1. - smoothstep(2.17 - e, 2.17 + e, abs(r - 9.06))); int nr = clamp(int((r - 6.89) / .62), 0, 6); vec3 vk = uBoog[nr]; if (nr < 6) vk = mix(vk, uBoog[nr + 1], smoothstep(1. - min(.5, e), 1., fract((r - 6.89) / .62)));
      kl = mix(kl, vk * (.82 + .3 * kei.a), verf * mix(.9, 1., steen)); float wit = max(streep(r, 6.7, .17, e), max(streep(r, 11.4, .17, e), streep(r, 25.4, .17, e))); kl = mix(kl, vec3(.95, .92, .85), wit * .9 * mix(.4, 1., steen));
      vec3 voeg = mix(vec3(.47, .35, .21), vec3(.30, .40, .13), smoothstep(.52, .74, fijn) * .7); kl = mix(mix(voeg, kl * .62, max(.25, max(verf, wit) * .95)), kl, steen); kl *= mix(.72, 1.04, smoothstep(.2, .85, keiH)) * (1. - .36 * schaduw);
      float rand = texture2D(map, vMapUv).a; diffuseColor.rgb = kl; diffuseColor.a *= smoothstep(.38, .5, rand + (keiH - .5) * .45 * step(.01, rand) * step(rand, .995));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.98, .58 + .25 * kei.a, steen);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(keiN, 0.)).xyz);');
  };
  return m;
}

// ---------- dakpannen ----------
let panT = null; const PV = 4;                            // vier op vier pannen per tekening
function pannen() {
  if (panT) return panT; const n = 512, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), N = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const U = x / n * PV, V = y / n * PV, rij = r => { const q = U + (((r % 2) + 2) % 2) * 0.5, c = Math.floor(q), u = (q - c) * 2 - 1; return { c: ((c % PV) + PV) % PV, u, b: r + 0.5 * (1 - Math.sqrt(Math.max(0, 1 - u * u * 0.96))) }; };
    let r = Math.floor(V), p = rij(r), boven; if (V < p.b) { boven = p; r--; p = rij(r); } else boven = rij(r + 1);
    const w = V - p.b, id = (((r % PV) + PV) % PV) * 7 + p.c, naad = zacht(1, 0.86, Math.abs(p.u)), onder = zacht(0, 0.3, boven.b - V), i = y * n + x;
    h[i] = 1 - 0.55 * w + 0.3 * (1 - p.u * p.u) * naad - 0.12 * (1 - zacht(0, 0.07, w)) + 0.02 * Math.sin(U * 12.57 + V * 6.28);
    const t = (0.7 + 0.3 * gok(id, 2)) * (0.5 + 0.5 * onder) * (0.72 + 0.28 * naad) * (1 + 0.14 * (1 - zacht(0, 0.13, w))) + 0.05 * (gok(x, y) - 0.5), warm = gok(id, 5) * 0.12; for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(1, t * (1 + (k - 1) * (warm - 0.06)))) * 255; d[i * 4 + 3] = 255;
  }
  const s = helling(h, n, PV, 0.62); for (let i = 0; i < n * n; i++) { const a = -s[i * 2], b = -s[i * 2 + 1], l = Math.hypot(a, b, 1); N[i * 4] = (a / l * 0.5 + 0.5) * 255; N[i * 4 + 1] = (b / l * 0.5 + 0.5) * 255; N[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; N[i * 4 + 3] = 255; }
  return panT = { kleur: plaat(d, n, true), schuin: plaat(N, n) };
}
export const pannenMateriaal = (o = {}) => { const p = pannen(); return new T.MeshStandardMaterial({ color: '#1d9db0', roughness: 0.5, emissive: '#0a5f78', emissiveIntensity: 0.14, envMapIntensity: 0.8, map: p.kleur, normalMap: p.schuin, ...o }); };
// Kegeldak: pannen in ringen, met de maten in meter
export function kegelPan(geo, r, h) { const a = geo.attributes.uv, n = Math.max(2, Math.round(2 * Math.PI * r / 1.05 / PV)), v = Math.hypot(r, h) / 0.8 / PV; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * n, a.getY(i) * v); return geo; }
// Zadeldak uit een geëxtrudeerde vorm: voorkant plat, zijkanten volgen de helling
export function zadelPan(geo) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, q = g.attributes.normal, a = g.attributes.uv; for (let i = 0; i < p.count; i++) { const voor = Math.abs(q.getZ(i)) > 0.7; a.setXY(i, (voor ? p.getX(i) : p.getZ(i)) / 1.0 / PV, (voor ? p.getY(i) : p.getY(i) - Math.abs(p.getX(i)) * 0.5) / 0.8 / PV); } return g; }
// Dakvlak van losse, bolle pannen: b breed (x), l lang (z, onderrand bij +z). Elke pan krijgt zijn eigen tint.
export function pannendak(b, l, pb = 0.82, steek = 0.56) {
  const K = 6, L = steek * 1.55, pos = [], nor = [], col = [], kols = Math.round(b / pb), w = b / kols, rijen = Math.ceil(l / steek), c = new T.Color(), g = new T.BufferGeometry(), P = [], ix = [];
  const rij = [0, 0.55, 1]; for (const t of rij) for (let i = 0; i <= K; i++) { const u = i / K * 2 - 1, e = L - w * 0.42 * (1 - Math.sqrt(1 - u * u * 0.97)); P.push(u * w * 0.492, 0.09 * (1 - u * u) + 0.05 + t * 0.13, t * e); } for (let i = 0; i <= K; i++) { const k = (K + 1) * 2 + i; P.push(P[k * 3], P[k * 3 + 1] - 0.15, P[k * 3 + 2] - 0.015); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < K; i++) { const q = r * (K + 1) + i, s = q + K + 1; ix.push(q, s, q + 1, q + 1, s, s + 1); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const v = g.toNonIndexed(), vp = v.attributes.position, vn = v.attributes.normal;
  for (let r = 0; r < rijen; r++) for (let k = 0; k <= kols; k++) { const odd = r % 2, x = -b / 2 + (k + (odd ? 0 : 0.5)) * w; if (!odd && k === kols) continue; const z = l / 2 - L + 0.12 - r * steek, id = r * 41 + k, t = 0.74 + 0.36 * gok(id, 1), dr = (gok(id, 2) - 0.5) * 0.05, dy = gok(id, 3) * 0.03; c.setRGB(t * (0.92 + 0.16 * gok(id, 4)), t, t * (0.95 + 0.1 * gok(id, 5)));
    for (let i = 0; i < vp.count; i++) { let px = vp.getX(i); const pz = vp.getZ(i); px = Math.max(-b / 2, Math.min(b / 2, x + px + pz * dr)); const d = 0.6 + 0.4 * Math.min(1, pz / (L * 0.62)); pos.push(px, vp.getY(i) + dy, Math.max(-l / 2, z + pz)); nor.push(vn.getX(i), vn.getY(i), vn.getZ(i)); col.push(c.r * d, c.g * d, c.b * d); } }
  const u = new T.BufferGeometry(); u.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); u.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); u.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return u;
}
// ---------- stoffen: muur, hout, steen ... ----------
// Ruis, en 'bult': kantelt het licht volgens een hoogte h in meter.
const BULT = `vec3 bult(vec3 N, float h){ vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), a = cross(sy, N), b = cross(N, sx); float det = dot(sx, a); return normalize(abs(det) * N - sign(det) * (dFdx(h) * a + dFdy(h) * b) + N * 1e-9); }`;
const RUIS3 = `float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }`;
const SOORT = {
  // pleister met hier en daar een blok natuursteen dat eruit steekt, onderaan iets donkerder
  muur: `float a = n3(vO * .35), b = n3(vO * 2.3); sK *= .90 + .16 * a + .07 * (b - .5); sH = b * .035 + n3(vO * 9.) * .008 * sD;
    if (abs(vOn.y) < .5) { vec2 m = vec2(1.5, .72), q = vec2(abs(vOn.x) > abs(vOn.z) ? vO.z : vO.x, vO.y) / m; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), e = (.5 - abs(fract(q) - .5)) * m; float z = h3(vec3(id, 4.)), r = min(e.x, e.y) - .035 - .03 * b, aan = step(.60, n3(vec3(id * vec2(.42, .27), 9.)) * .75 + z * .25);
      float blok = aan * smoothstep(0., .05, r); sH += blok * .07; sK = mix(sK, sK * mix(vec3(.84, .80, .80), vec3(1.0, .93, .88), z), blok); sK *= 1. - .30 * aan * sD * (1. - smoothstep(0., .045, abs(r))); }
    sK *= mix(.84, 1., smoothstep(-.5, 3.5, vO.y + a));`,
  steen: `float a = n3(vO * .8), b = n3(vO * 3.1), c = n3(vO * 11.); sK *= .86 + .2 * a + .1 * (b - .5) + .12 * (c - .5) * sD; sH = b * .03 + c * .012 * sD;`,
  lijst: `float a = n3(vO * 1.1), b = n3(vO * 5.); sK *= .92 + .1 * a + .04 * (b - .5) * sD; sH = a * .03 + b * .008 * sD;`,
  rots: `float a = n3(vO * .22), b = n3(vO * vec3(.7, 1.9, .7)), c = n3(vO * 3.4); sK *= .68 + .42 * a + .24 * (b - .5) + .14 * (c - .5); sH = b * .34 + c * .09;`,
  gras: `float a = n3(vO * .16), b = n3(vO * 1.4), c = n3(vO * 5.5); sK *= .8 + .3 * a + .2 * (b - .5) + .2 * (c - .5) * sD; sH = b * .16 + c * .05 * sD;`,
  // kerkervloer: platte stenen van 2 meter, elk net anders, met voegen
  plavei: `vec2 q = vO.xz / 2.; vec2 id = floor(q), e = (.5 - abs(fract(q) - .5)) * 2.; float z = h3(vec3(id, 3.)); if (z > .62) { vec2 f = fract(q); e.x = min(e.x, abs(f.x - .5) * 2.); } else if (z < .2) { vec2 f = fract(q); e.y = min(e.y, abs(f.y - .5) * 2.); } float r = min(e.x, e.y) + .03 * (n3(vO * 3.) - .5), a = n3(vO * .7), b = n3(vO * 6.); sK *= .84 + .24 * h3(vec3(id, 8.)) + .14 * (a - .5) + .08 * (b - .5) * sD; sK *= mix(.5, 1., smoothstep(.01, .1, r)); sH = .07 * smoothstep(0., .16, r) + b * .012 * sD;`,
  // tegels van 3 bij 3 meter met een voeg en zachte aders
  vloer: `vec2 q = vO.xz / 3.; vec2 e = (.5 - abs(fract(q) - .5)) * 3.; float r = min(e.x, e.y), z = h3(vec3(floor(q), 2.)), v = abs(n3(vO * 1.3 + z * 20.) + .5 * n3(vO * 3.1) - .75); sK *= .9 + .14 * z; sK *= 1. - .16 * (1. - smoothstep(0., .07, v)); sK *= mix(.55, 1., smoothstep(.0, .07, r)); sH = .05 * smoothstep(.0, .14, r);`,
  hout: `vec3 l = vLok; float w = n3(l * vec3(.7, 3., 3.)), d = n3(l * vec3(1.1, 15., 15.) + w * 2.), e = n3(l * vec3(2., 42., 42.)); sK *= .70 + .30 * w + .34 * d + .14 * (e - .5) * sD; sH = d * .035 + e * .01 * sD;`,
  hooi: `vec3 l = vLok; float d = n3(l * vec3(1.6, 22., 22.)), e = n3(l * vec3(3., 46., 46.) + 5.); sK *= .62 + .46 * d + .3 * e; sH = (d + e) * .03;`,
  paal: `vec3 l = vO * vec3(1., .12, 1.); float d = n3(l * 9.), e = n3(l * 24.); sK *= .72 + .32 * d + .2 * e; sH = d * .04 + e * .015;`,
  blad: `float a = n3(vO * 2.2), b = n3(vO * 7.); sK *= .74 + .3 * a + .3 * b; sH = a * .1 + b * .06;`,
};
export function geefRelief(mat, soort) {
  const lok = soort === 'hout' || soort === 'hooi'; mat.userData.lok = lok; mat.customProgramCacheKey = () => 'stof-' + soort;
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO, vOn;${lok ? ' attribute vec3 lok; varying vec3 vLok;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO = position; vOn = normal;${lok ? ' vLok = lok;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO, vOn;${lok ? ' varying vec3 vLok;' : ''} vec3 sK; float sH, sD, sV; ${BULT} ${RUIS3}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float ver = length(vViewPosition); sD = 1. - smoothstep(9., 26., ver); sV = 1. - smoothstep(35., 90., ver); sK = vec3(1.); sH = 0.; ${SOORT[soort]} diffuseColor.rgb *= sK; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bult(normal, sH * sV);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= sK;');
  };
  return mat;
}
// Voor hout en hooi: plek binnen het stuk, met de langste kant als x, zodat de nerf altijd in de lengte loopt
export function lokaal(g, schaal = 1) {
  const p = g.attributes.position, s = typeof schaal === 'number' ? [schaal, schaal, schaal] : schaal; g.computeBoundingBox(); const b = g.boundingBox, m = [(b.max.x - b.min.x) * s[0], (b.max.y - b.min.y) * s[1], (b.max.z - b.min.z) * s[2]], as = m.indexOf(Math.max(...m)), r = [as, (as + 1) % 3, (as + 2) % 3], o = [0, 1, 2].map(() => Math.random() * 20), uit = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) uit[i * 3 + k] = p.getComponent(i, r[k]) * s[r[k]] + o[k]; g.setAttribute('lok', new T.BufferAttribute(uit, 3)); return g;
}
// Welke gegevens een materiaal nodig heeft van de vorm
export const houd = mat => new Set(['position', 'normal', ...(mat.normalMap ? ['uv'] : []), ...(mat.vertexColors ? ['color'] : []), ...(mat.userData.lok ? ['lok'] : [])]);

// ---------- voetbalveld: gemaaide banen die het licht elk anders vangen ----------
export function veldGras(mat, baan, begin) {
  mat.customProgramCacheKey = () => 'veld'; mat.onBeforeCompile = s => {
    s.uniforms.uBaan = { value: new T.Vector2(baan, begin) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform vec2 uBaan; float gH; ${BULT} ${RUIS3}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float ver = 1. - smoothstep(14., 42., length(vViewPosition)); vec3 q = vec3(vO.x, 0., vO.z); float strook = mod(floor((vO.x - uBaan.y) / uBaan.x), 2.) * 2. - 1.; diffuseColor.rgb *= 1. - strook * .07; float a = n3(q * vec3(3.2, 1., 7.5)), b = n3(q * vec3(8., 1., 17.) + 3.), c = n3(q * .45); diffuseColor.rgb *= (.88 + .2 * c) * (1. + ver * (.30 * (a - .5) + .34 * (b - .5))); gH = ver * (a * .05 + b * .03); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float k = mod(floor((vO.x - uBaan.y) / uBaan.x), 2.) * 2. - 1.; normal = bult(normalize(normal + (viewMatrix * vec4(-k * .1, 0., 0., 0.)).xyz), gH); }');
  }; return mat;
}
export const BULTGL = BULT;
