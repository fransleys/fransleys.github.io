import * as T from 'three';
import { BULTGL, geefRelief } from './relief.js';
export const HALF = 5;                       // halve breedte van de baan
// Een plan: punten [x, y, z] van een gesloten baan, en loopings of schroeven op plek u (0 tot 1).
export const STANDAARD = { pts: [[0, 30, 0], [77, 31, -4], [138, 22, 20], [165, 5, 75], [130, 2, 123], [73, 17, 130], [37, 25, 101], [2, 13, 84], [-37, 2, 110], [-90, 14, 114], [-128, 31, 73], [-114, 37, 26], [-66, 32, 0]], stunts: [{ k: 'sprong', u: 0.1133 }, { k: 'looping', u: 0.33 }, { k: 'schroef', u: 0.59 }, { k: 'toren', u: 0.8233, kant: 1 }] };
export let LEN = 1, N = 1;
export let torens = [];                      // middelpunten van de spiraaltorens
export let gaten = [];                       // stukken zonder wegdek
let gat = [];
export const inGat = s => { s = ((s % LEN) + LEN) % LEN; return gaten.some(g => s > g[0] && s < g[1]); };
export let zones = [];                       // stukken met een stunt: { k, a, b } in meters langs de baan
let pos = [], tan = [], up = [], right = [], kr = [], paren = [], stunt = [];
const Y = new T.Vector3(0, 1, 0), glad = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
// Looping: de hoek loopt van 0 tot 360 graden, onderaan flauw en bovenaan krap, zoals een echte achtbaan.
const LOOP = 112, BREED = 17, LUS = []; { let x = 0, y = 0; const n = 160; for (let i = 0; i <= n; i++) { const a = i / n, h = Math.PI * 2 * a - 0.85 * Math.sin(Math.PI * 2 * a); LUS.push([x, y, h]); x += Math.cos(h) * LOOP / n; y += Math.sin(h) * LOOP / n; } }
// Toren: twee rondjes omhoog rond een kristal, en dan een duikvlucht terug naar beneden. Sprong: een schans, een gat in de baan, en een landing.
export const TR = 15, TH = 36;
export const STUNT = { looping: LUS[160][0], schroef: 92, toren: 84, sprong: 88 }, AANLOOP = 45, GAT = [21, 68];
const schans = x => x < 21 ? 6.3 * (x / 21) ** 2 : x < 68 ? 6.3 + 0.6 * (x - 21) - 0.01335 * (x - 21) ** 2 : 5 * ((88 - x) / 20) ** 2;
export const kromme = pts => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), true, 'centripetal'); c.arcLengthDivisions = 1600; return c; };
export function zetBaan(plan) {
  const c = kromme(plan.pts), L = c.getLength(), M = Math.round(L * 1.4), B = []; for (let i = 0; i < M; i++) B.push(c.getPointAt(i / M));
  const basis = (s, o) => { const f = ((s / L % 1) + 1) % 1 * M, i = Math.floor(f) % M; return o.lerpVectors(B[i], B[(i + 1) % M], f - Math.floor(f)); };
  const st = [...plan.stunts].sort((a, b) => a.u - b.u).map(q => ({ k: q.k, kant: q.kant || 1, a: q.u * L, b: q.u * L + STUNT[q.k], g: 1 }));
  // twee loopings kort na elkaar: de tweede gaat naar de andere kant, zodat de baan ertussen gewoon rechtdoor loopt
  { let v = null; for (const q of st) if (q.k === 'looping') { if (v && q.a - v.b < 80) q.g = -v.g; v = q; } }
  // zijwaartse uitwijking, zodat de in- en uitgang van de looping naast elkaar liggen
  const zij = s => { let w = 0; for (const q of st) if (q.k === 'looping') { if (s < q.a) w -= q.g * BREED / 2 * glad((s - q.a + AANLOOP) / AANLOOP); else if (s > q.b) w += q.g * BREED / 2 * glad((q.b + AANLOOP - s) / AANLOOP); } return w; };
  const A = new T.Vector3(), Q = new T.Vector3(), V = new T.Vector3(), R = new T.Vector3(), pad = [];
  const zet = (s, w, h, rol, soort) => {
    basis(s, A); basis(s + 0.8, Q); basis(s - 0.8, V); const t = Q.sub(V).normalize(), th = V.copy(t).setY(0).normalize(); R.crossVectors(th, Y).normalize(); const p = A.clone().addScaledVector(R, w); p.y += h;
    const u = soort === 'looping' ? th.clone().multiplyScalar(-Math.sin(rol)).addScaledVector(Y, Math.cos(rol)) : soort === 'schroef' ? R.clone().multiplyScalar(-Math.sin(rol)).addScaledVector(Y, Math.cos(rol)) : Y.clone(); pad.push({ p, u, s, z: soort });
  };
  let s = 0; const stap = 0.7; torens = [];
  for (const q of st) {
    for (; s < q.a - stap / 2; s += stap) zet(s, zij(s), 0, 0, '');
    if (q.k === 'looping') for (let i = 0; i <= 160; i++) { const [x, y, h] = LUS[i]; let w = 0; for (const o of st) if (o !== q && o.k === 'looping') { const v = q.a + x; if (v < o.a) w -= o.g * BREED / 2 * glad((v - o.a + AANLOOP) / AANLOOP); else w += o.g * BREED / 2 * glad((o.b + AANLOOP - v) / AANLOOP); } zet(q.a + x, w + q.g * BREED * (glad((i / 160 - 0.1) / 0.8) - 0.5), y, h, 'looping'); }
    else if (q.k === 'toren') {
      const s0 = q.a, w0 = zij(s0); basis(s0, A); basis(s0 + 0.8, Q); basis(s0 - 0.8, V); const m0 = (Q.y - V.y) / Math.max(0.1, Math.hypot(Q.x - V.x, Q.z - V.z)), th = Q.clone().sub(V).setY(0).normalize(), rr = new T.Vector3().crossVectors(th, Y).normalize().multiplyScalar(q.kant), o = A.clone().addScaledVector(rr, w0 * q.kant), n = 1100; let extra = 0;
      for (let i = 0; i <= n; i++) { const a = i / n, f = a * 4 * Math.PI, x = TR * f; extra = m0 * 18 * (1 - Math.exp(-x / 18) + Math.exp((x - TR * 4 * Math.PI) / 18)); const p = o.clone().addScaledVector(th, TR * Math.sin(f)).addScaledVector(rr, TR * (1 - Math.cos(f))); p.y += TH * (a - 0.5 * Math.sin(2 * Math.PI * a) / (2 * Math.PI)) + extra; const h = 0.6 * glad(a * 12) * glad((1 - a) * 12), naar = th.clone().multiplyScalar(-Math.sin(f)).addScaledVector(rr, Math.cos(f)); pad.push({ p, u: Y.clone().multiplyScalar(Math.cos(h)).addScaledVector(naar, Math.sin(h)), s: s0, z: 'toren' }); }
      const spil = o.clone().addScaledVector(rr, TR); spil.y += TH / 2; torens.push(spil);
      for (let v = s0 + stap; v <= q.b; v += stap) zet(v, zij(v), (TH + extra) * (1 - glad((v - s0) / STUNT.toren)), 0, 'toren');
    }
    else if (q.k === 'sprong') for (let x = 0; x <= STUNT.sprong; x += stap) { zet(q.a + x, zij(q.a + x), schans(x), 0, 'sprong'); pad[pad.length - 1].gat = x > GAT[0] && x < GAT[1]; }
    else for (let i = 0; i <= 150; i++) { const a = i / 150, h = Math.PI * 2 * a - Math.sin(Math.PI * 2 * a), v = q.a + a * STUNT.schroef; zet(v, zij(v) + 5 * Math.sin(h), 5 * (1 - Math.cos(h)), h, 'schroef'); }
    s = q.b + stap;
  }
  for (; s < L - stap / 2; s += stap) zet(s, zij(s), 0, 0, '');
  // gelijkmatig verdelen over de echte lengte
  const cum = [0]; for (let i = 1; i <= pad.length; i++) cum.push(cum[i - 1] + pad[i % pad.length].p.distanceTo(pad[i - 1].p));
  LEN = cum[pad.length]; N = Math.round(LEN / 0.72); pos = []; tan = []; up = []; right = []; kr = []; zones = []; paren = []; gat = []; gaten = []; const ref = [], zone = [];
  for (let i = 0, k = 0; i < N; i++) { const d = i / N * LEN; while (cum[k + 1] < d) k++; const a = pad[k], b = pad[(k + 1) % pad.length], f = (d - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]); pos.push(a.p.clone().lerp(b.p, f)); ref.push(a.u.clone().lerp(b.u, f).normalize()); zone.push(a.z); gat.push(!!a.gat); }
  for (let k = 0; k < pad.length; k++) { if (!pad[k].z) paren.push([pad[k].s, cum[k]]); const w = pad[k - 1]?.z || ''; if (pad[k].z && !w) zones.push({ k: pad[k].z, a: cum[k], b: cum[k] }); if (pad[k].z) zones[zones.length - 1].b = cum[k]; if (pad[k].gat) { if (!pad[k - 1].gat) gaten.push([cum[k], cum[k]]); gaten[gaten.length - 1][1] = cum[k]; } }
  for (let i = 0; i < N; i++) tan.push(pos[(i + 1) % N].clone().sub(pos[(i + N - 1) % N]).normalize());
  stunt = zone.map(Boolean);
  const raw = tan.map((t, i) => { if (zone[i]) return 0; const a = tan[(i + N - 6) % N], b = tan[(i + 6) % N]; return a.x * b.z - a.z * b.x; });
  for (let i = 0; i < N; i++) {
    let m = 0; for (let k = -14; k <= 14; k++) m += raw[(i + k + N) % N]; m /= 29;
    const r = new T.Vector3().crossVectors(tan[i], ref[i]).normalize(); if (!zone[i]) r.applyAxisAngle(tan[i], T.MathUtils.clamp(m * 2.3, -0.62, 0.62)); right.push(r);
  }
  // overgangen tussen gewone baan en stunt vloeiend maken
  for (let ronde = 0; ronde < 6; ronde++) { const o = right.map(r => r.clone()); for (let i = 0; i < N; i++) right[i].add(o[(i + 1) % N]).add(o[(i + N - 1) % N]).addScaledVector(tan[i], -right[i].dot(tan[i])).normalize(); }
  for (let i = 0; i < N; i++) up.push(new T.Vector3().crossVectors(right[i], tan[i]).normalize());
  for (let i = 0; i < N; i++) kr.push(right[(i + 1) % N].clone().sub(right[(i + N - 1) % N]).dot(tan[i]) / (2 * LEN / N));
  zoekKasteel();
}
// De kasteelschool staat vlak na de start, als de baan daar recht genoeg is en er niets anders doorheen loopt.
export let kasteel = null;
function zoekKasteel() {
  kasteel = null; const a = 25, b = 73, A = frame(), B = frame(), C = frame(); if (zones.some(z => z.a < b + 8 && z.k !== 'kasteel')) return; at(a, A); at(b, B); const r = B.p.clone().sub(A.p), l = Math.hypot(r.x, r.z), tx = r.x / l, tz = r.z / l; let mn = 1e9, wm = 0;
  for (let s = a - 4; s <= b + 4; s += 2) { at(s, C); const w = -(C.p.x - A.p.x) * tz + (C.p.z - A.p.z) * tx; wm = Math.max(wm, Math.abs(w)); mn = Math.min(mn, C.p.y); if (Math.abs(C.p.y - A.p.y) > 4.5 || C.u.y < 0.93) return; }
  if (wm > 4.6 || l < 44) return; const p = new T.Vector3((A.p.x + B.p.x) / 2, mn, (A.p.z + B.p.z) / 2);
  for (let s = b + 14; s < LEN + a - 14; s += 3) { at(s, C); const dx = C.p.x - p.x, dz = C.p.z - p.z, u = Math.abs(dx * tx + dz * tz), v = Math.abs(-dx * tz + dz * tx); if (u < 34 && v < 36) return; }
  kasteel = { p, hoek: -Math.atan2(tz, tx), tx, tz, a, b }; zones.unshift({ k: 'kasteel', a, b });
}
export const inZone = (s, voor = 0, na = 0) => { s = ((s % LEN) + LEN) % LEN; return zones.find(z => s > z.a - voor && s < z.b + na) || null; };
// van plek op het getekende plan (0 tot 1) naar meters op de echte baan
export function plekOpBaan(u) { const L = paren.length ? paren[paren.length - 1][0] : 1, s = u * L; let k = paren.findIndex(p => p[0] >= s); if (k < 0) k = paren.length - 1; return paren[k][1]; }
export function at(s, o) {
  const f = (((s % LEN) + LEN) % LEN) / LEN * N, i = Math.floor(f) % N, j = (i + 1) % N, k = f - Math.floor(f);
  o.p.lerpVectors(pos[i], pos[j], k); o.t.lerpVectors(tan[i], tan[j], k).normalize(); o.u.lerpVectors(up[i], up[j], k).normalize(); o.r.lerpVectors(right[i], right[j], k).normalize(); o.k = kr[i] + (kr[j] - kr[i]) * k; return o;
}
export const frame = () => ({ p: new T.Vector3(), t: new T.Vector3(), u: new T.Vector3(), r: new T.Vector3(), k: 0 });
const F = frame(), M = new T.Matrix4();
// Zet een object op de baan: +X vooruit, +Y omhoog
export function place(obj, s, d, y = 0, yaw = 0, roll = 0) {
  at(s, F); M.makeBasis(F.t, F.u, F.r); obj.quaternion.setFromRotationMatrix(M);
  if (yaw) obj.rotateY(yaw); if (roll) obj.rotateX(roll);
  obj.position.copy(F.p).addScaledVector(F.r, d).addScaledVector(F.u, y);
}
const RAINBOW = ['#ff4d6d', '#ff8a3d', '#ffc933', '#4fcf6b', '#22b8dc', '#4a6cff', '#9b55ff'];
export const roadTime = { value: 0 };
export function buildTrack(wei) {
  const g = new T.Group(), v = [], n = [], rt = [], ru = [], rz = [], ix = [], q = new T.Vector3(), K = 7;
  for (let i = 0; i <= N; i++) { const k = i % N; for (let c = 0; c <= K; c++) { const u = c / K; q.copy(pos[k]).addScaledVector(right[k], (u * 2 - 1) * HALF); v.push(q.x, q.y, q.z); n.push(up[k].x, up[k].y, up[k].z); rt.push(right[k].x, right[k].y, right[k].z); ru.push(u, i / N * LEN); rz.push(stunt[k] ? 1 : 0); } }
  for (let i = 0; i < N; i++) if (!gat[i]) for (let c = 0; c < K; c++) { const o = i * (K + 1) + c; ix.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1); }
  const geo = new T.BufferGeometry(), F3 = (a, k) => new T.Float32BufferAttribute(a, k); geo.setAttribute('position', F3(v, 3)); geo.setAttribute('normal', F3(n, 3)); geo.setAttribute('rt', F3(rt, 3)); geo.setAttribute('ru', F3(ru, 2)); geo.setAttribute('rz', F3(rz, 1)); geo.setIndex(ix);
  // Zeven glazen banen: elke baan is licht bol, spiegelt de lucht, glittert en laat lichtpulsen voorbijkomen.
  const mat = new T.MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 1.5, side: T.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uT = roadTime; s.uniforms.uC = { value: RAINBOW.map(h => new T.Color(h)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rt; attribute vec2 ru; varying vec2 vR; varying vec3 vRt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = ru; vRt = normalize(normalMatrix * rt);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vR; varying vec3 vRt; uniform float uT; uniform vec3 uC[7]; vec3 rCol; float rF, rB, rSeam, rFar;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { float u = clamp(vR.x, 0., .99999) * 7.; rB = floor(u); rF = u - rB; int b = int(rB); float aa = max(fwidth(u), .004);
        rFar = 1. - smoothstep(.05, .35, fwidth(vR.y)); vec3 c = uC[b], l = uC[max(b - 1, 0)], r = uC[min(b + 1, 6)];
        c = mix(c, r, .5 * smoothstep(.72, 1., rF)); c = mix(c, l, .5 * smoothstep(.28, 0., rF));
        float e = min(rF, 1. - rF); rSeam = (1. - smoothstep(.022, .022 + aa * 1.5, e)) * step(.02, vR.x) * step(vR.x, .98) * mix(.35, 1., rFar);
        vec2 t = vec2(vR.y / 2.6 + rB * .5, rB); float d = abs(fract(t.x) - .5) * 2.; float k = h21(floor(t)), k2 = h21(floor(t + vec2(d * .5, 7.)));
        c *= 1. + rFar * ((k - .5) * .16 + (k2 - .5) * .10 + .10 * (1. - smoothstep(0., .05, abs(fract(t.x + (rF - .5) * .55) - .5))));
        rCol = c; diffuseColor.rgb = mix(c, vec3(1.), rSeam * .55); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + vRt * (rF - .5) * .62 * mix(.4, 1., rFar) + vRt * .02 * sin(vR.y * 1.7 + rB));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float mid = exp(-pow((rF - .5) * 3.4, 2.)), puls = pow(max(0., sin((vR.y - uT * 26.) * .055 + rB * 2.4)), 40.);
        vec2 g = vec2(vR.y * 3.4, vR.x * 34.), id = floor(g), o = fract(g) - .5; float z = h21(id + 3.7), tw = pow(max(0., sin(uT * (1.5 + z * 3.) + z * 40.)), 6.);
        float st = max(0., 1. - (abs(o.x) + abs(o.y)) * 3.2) + .5 * max(0., 1. - abs(o.x) * 9.) * max(0., 1. - abs(o.y) * 2.4) + .5 * max(0., 1. - abs(o.y) * 9.) * max(0., 1. - abs(o.x) * 2.4);
        totalEmissiveRadiance += rCol * (.10 + .9 * puls * mid) + vec3(1.) * (puls * mid * .22 + step(.86, z) * tw * st * 1.1 * rFar + rSeam * .12); }`);
  };
  // Groene wereld: een zandpad met hoefafdrukken en gras langs de rand, en houten planken op de stunts.
  if (wei) {
    mat.roughness = 0.9; mat.envMapIntensity = 0.5;
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ru; attribute float rz; varying vec2 vR; varying float vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = ru; vZ = rz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vR; varying float vZ; float pH; ${BULTGL} float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 p = vec2((vR.x - .5) * 10., vR.y); float ver = 1. - smoothstep(.03, .25, fwidth(vR.y));
          vec3 zand = mix(vec3(.80, .60, .36), vec3(.90, .73, .47), vn(p * .35)); zand *= .93 + .14 * vn(p * 2.2) * ver + .10 * (vn(p * 9.) - .5) * ver;
          for (int i = 0; i < 2; i++) { float o = i == 0 ? -1.5 : 1.5; zand *= 1. - .13 * smoothstep(.75, .15, abs(p.x - o + .35 * (vn(vec2(vR.y * .12, o)) - .5))); }
          vec2 c = vec2(p.x * 1.1, p.y * .8), id = floor(c), f = fract(c) - .5; float z = h21(id); f -= vec2(h21(id + 3.) - .5, z - .5) * .5; zand *= 1. - .16 * step(.72, z) * smoothstep(.05, .0, abs(length(f * vec2(1., .8)) - .16)) * step(f.y, .08) * ver;
          float rand = abs(p.x) + 1.1 * (vn(vec2(vR.y * .9, sign(p.x) * 7.)) - .5) + .5 * (vn(p * 3.) - .5); vec3 gras = mix(vec3(.24, .50, .13), vec3(.42, .68, .22), vn(p * 1.6)); zand = mix(zand, gras, smoothstep(3.95, 4.45, rand));
          float b = vR.y / 1.15, pl = floor(b), pf = fract(b); vec3 hout = mix(vec3(.60, .36, .17), vec3(.78, .52, .27), h21(vec2(pl, 3.))); hout *= .9 + .2 * vn(vec2(p.x * 1.2 + pl * 9., pf * 9. + pl)) * ver; hout *= mix(1., smoothstep(0., .07, min(pf, 1. - pf)) * .5 + .5, ver); hout *= 1. - .5 * ver * smoothstep(.09, .04, length(vec2(abs(p.x) - 4.4, (pf - .5) * 1.15)));
          diffuseColor.rgb = mix(zand, hout, step(.5, vZ)); float spoor = smoothstep(.75, .15, min(abs(p.x - 1.5), abs(p.x + 1.5)));
          pH = ver * mix(vn(p * 2.2) * .07 + vn(p * 9.) * .02 - spoor * .09 + smoothstep(3.9, 4.6, rand) * .14, .05 * smoothstep(0., .09, min(pf, 1. - pf)) + .02 * vn(vec2(p.x * 1.2 + pl * 9., pf * 9. + pl)), step(.5, vZ)); }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bult(normal, pH);');
    };
  }
  const road = new T.Mesh(geo, mat); road.receiveShadow = true; g.add(road);
  // randen en onderkant
  const edge = wei ? geefRelief(new T.MeshStandardMaterial({ color: '#b98350', roughness: 0.9, envMapIntensity: 0.6 }), 'rots') : new T.MeshStandardMaterial({ color: '#fff6ff', roughness: 0.25, emissive: '#c9a6ff', emissiveIntensity: 0.18 });
  const prof = side => {
    const pts = [[HALF - 0.05, 0], [HALF + 0.05, 0.42], [HALF + 0.55, 0.42], [HALF + 0.65, -0.55], [0, -1.15]], vv = [], ii = [], m = pts.length, zk = [];
    for (let i = 0; i <= N; i++) for (const [x, y] of pts) { const k = i % N; q.copy(pos[k]).addScaledVector(right[k], side * x).addScaledVector(up[k], y); vv.push(q.x, q.y, q.z); if (wei) zk.push(i / N * LEN, y > 0.1 ? 1 : 0, 0); }
    for (let i = 0; i < N; i++) if (!gat[i]) for (let a = 0; a < m - 1; a++) { const o = i * m + a; side > 0 ? ii.push(o, o + 1, o + m, o + 1, o + m + 1, o + m) : ii.push(o, o + m, o + 1, o + 1, o + m, o + m + 1); }
    let e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(vv, 3)); if (wei) e.setAttribute('zk', new T.Float32BufferAttribute(zk, 3)); e.setIndex(ii); e = e.toNonIndexed(); e.computeVertexNormals(); const o = new T.Mesh(e, edge); o.userData.kant = side; return o;
  };
  g.add(prof(1), prof(-1)); return g;
}

// In de wei ligt de houten boord plat waar je het gras in kan. 'is(s, kant)' zegt of het daar open is.
export function openBoord(groep, is) {
  for (const o of groep.children) { const z = o.geometry.attributes.zk, k = o.userData.kant; if (!z) continue; const p = o.geometry.attributes.position, M2 = 210, t = Array.from({ length: M2 }, (_, i) => is(i / M2 * LEN, k) ? 1 : 0), F2 = frame();
    for (let i = 0; i < p.count; i++) { if (!z.getY(i)) continue; const f = z.getX(i) / LEN * M2, a = Math.floor(f), w = f - a, v = j => t[((a + j) % M2 + M2) % M2], laag = Math.min(1, Math.max(0, (v(0) * (1 - w) + v(1) * w))); if (laag <= 0) continue; at(z.getX(i), F2); p.setXYZ(i, p.getX(i) - F2.u.x * 0.95 * laag, p.getY(i) - F2.u.y * 0.95 * laag, p.getZ(i) - F2.u.z * 0.95 * laag); }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); }
}
