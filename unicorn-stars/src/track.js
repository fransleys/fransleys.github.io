import * as T from 'three';
export const HALF = 5;                       // halve breedte van de baan
const P = [[0, 0, 0], [70, 0, -4], [125, 4, 18], [150, 9, 68], [118, 13, 112], [66, 11, 118], [34, 7, 92], [2, 5, 76], [-34, 8, 100], [-82, 12, 104], [-116, 9, 66], [-104, 4, 24], [-60, 0, 4]].map(p => new T.Vector3(...p));
const curve = new T.CatmullRomCurve3(P, true, 'centripetal'); curve.arcLengthDivisions = 1600;
export const LEN = curve.getLength(), N = 900;
const pos = [], tan = [], up = [], right = [], kr = [];
for (let i = 0; i < N; i++) { pos.push(curve.getPointAt(i / N)); tan.push(curve.getTangentAt(i / N).normalize()); }
const Y = new T.Vector3(0, 1, 0), raw = tan.map((t, i) => { const a = tan[(i + N - 6) % N], b = tan[(i + 6) % N]; return a.x * b.z - a.z * b.x; });
for (let i = 0; i < N; i++) {
  let s = 0; for (let k = -14; k <= 14; k++) s += raw[(i + k + N) % N]; s /= 29;
  const r = new T.Vector3().crossVectors(tan[i], Y).normalize(), a = T.MathUtils.clamp(s * 1.3, -0.3, 0.3);
  r.applyAxisAngle(tan[i], a); right.push(r); up.push(new T.Vector3().crossVectors(r, tan[i]).normalize());
}
for (let i = 0; i < N; i++) kr.push(right[(i + 1) % N].clone().sub(right[(i + N - 1) % N]).dot(tan[i]) / (2 * LEN / N));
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
export function buildTrack() {
  const g = new T.Group(), v = [], n = [], rt = [], ru = [], ix = [], q = new T.Vector3(), K = 2;
  for (let i = 0; i <= N; i++) { const k = i % N; for (let c = 0; c <= K; c++) { const u = c / K; q.copy(pos[k]).addScaledVector(right[k], (u * 2 - 1) * HALF); v.push(q.x, q.y, q.z); n.push(up[k].x, up[k].y, up[k].z); rt.push(right[k].x, right[k].y, right[k].z); ru.push(u, i / N * LEN); } }
  for (let i = 0; i < N; i++) for (let c = 0; c < K; c++) { const o = i * (K + 1) + c; ix.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1); }
  const geo = new T.BufferGeometry(), F3 = (a, k) => new T.Float32BufferAttribute(a, k); geo.setAttribute('position', F3(v, 3)); geo.setAttribute('normal', F3(n, 3)); geo.setAttribute('rt', F3(rt, 3)); geo.setAttribute('ru', F3(ru, 2)); geo.setIndex(ix);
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
  const road = new T.Mesh(geo, mat); road.receiveShadow = true; g.add(road);
  // randen en onderkant
  const edge = new T.MeshStandardMaterial({ color: '#fff6ff', roughness: 0.25, emissive: '#c9a6ff', emissiveIntensity: 0.18 });
  const prof = side => {
    const pts = [[HALF - 0.05, 0], [HALF + 0.05, 0.42], [HALF + 0.55, 0.42], [HALF + 0.65, -0.55], [0, -1.15]], vv = [], ii = [], m = pts.length;
    for (let i = 0; i <= N; i++) for (const [x, y] of pts) { const k = i % N; q.copy(pos[k]).addScaledVector(right[k], side * x).addScaledVector(up[k], y); vv.push(q.x, q.y, q.z); }
    for (let i = 0; i < N; i++) for (let a = 0; a < m - 1; a++) { const o = i * m + a; side > 0 ? ii.push(o, o + 1, o + m, o + 1, o + m + 1, o + m) : ii.push(o, o + m, o + 1, o + 1, o + m, o + m + 1); }
    let e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(vv, 3)); e.setIndex(ii); e = e.toNonIndexed(); e.computeVertexNormals(); return new T.Mesh(e, edge);
  };
  g.add(prof(1), prof(-1)); return g;
}
