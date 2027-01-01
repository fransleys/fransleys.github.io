// De ruiter te voet. De modellen zitten in rijhouding; hier krijgen ze een skelet, zodat ze kunnen staan, stappen en lopen.
import * as T from 'three';
import { riders, kleed } from './unicorn.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
// gewrichten in het model: schouder, elleboog, hand, heup, knie, enkel (x vooruit, y omhoog, z opzij)
const LIJF = {
  ridder: [[0.01, 0.01, 0.14], [0.085, -0.1, 0.155], [0.21, -0.14, 0.075], [0.02, -0.24, 0.06], [0.12, -0.32, 0.105], [0.065, -0.44, 0.165]],
  ninja: [[0.02, 0.05, 0.135], [0.12, -0.05, 0.155], [0.29, -0.04, 0.045], [0.02, -0.225, 0.07], [0.185, -0.27, 0.165], [0.1, -0.405, 0.18]],
  astronaut: [[-0.01, 0.03, 0.155], [0.05, -0.07, 0.235], [0.2, -0.05, 0.12], [-0.015, -0.2, 0.08], [0.1, -0.285, 0.165], [0.03, -0.405, 0.24]],
  piraat: [[0.03, 0.06, 0.14], [0.11, -0.04, 0.17], [0.27, -0.03, 0.05], [0.015, -0.245, 0.07], [0.175, -0.28, 0.165], [0.1, -0.41, 0.2]],
};
const klaar = {}, p = V(), a = V(), b = V();
const afstand = (q, u, v) => { a.subVectors(v, u); const t = Math.min(1, Math.max(0, b.subVectors(q, u).dot(a) / a.lengthSq())); return b.copy(u).addScaledVector(a, t).distanceTo(q); };
function skelet(n) {
  if (klaar[n]) return klaar[n];
  const geo = riders[n].raw.clone(), [sch, elb, hand, heup, knie, enkel] = LIJF[n].map(q => V(...q)), P = geo.attributes.position, N = P.count, B = 12, W = new Float32Array(N * B), sp = (q, k) => V(q.x, q.y, q.z * k);
  // botten: 0 romp, 1 hoofd, dan per kant bovenarm, onderarm, bovenbeen, onderbeen, voet
  const delen = [[0, V(heup.x, heup.y + 0.03, 0), V(sch.x, sch.y + 0.03, 0), 0.115, 0], [1, V(sch.x, sch.y + 0.19, 0), V(sch.x, 0.42, 0), 0.17, 0]];
  for (const [i, k] of [[2, 1], [7, -1]]) delen.push([i, sp(sch, k), sp(elb, k), 0.045, k], [i + 1, sp(elb, k), sp(hand, k), 0.05, k], [i + 2, sp(heup, k), sp(knie, k), 0.06, k], [i + 3, sp(knie, k), sp(enkel, k), 0.05, k], [i + 4, V(enkel.x - 0.02, enkel.y - 0.025, enkel.z * k), V(enkel.x + 0.09, enkel.y - 0.05, enkel.z * k), 0.045, k]);
  for (let i = 0; i < N; i++) { p.fromBufferAttribute(P, i); let som = 0; for (const [j, u, v, r, k] of delen) { if (k && p.z * k < -0.004) continue; const w = Math.pow(Math.max(0, afstand(p, u, v) - r) + 0.006, -4); if (w > W[i * B + j]) W[i * B + j] = w; } for (let j = 0; j < B; j++) som += W[i * B + j]; for (let j = 0; j < B; j++) W[i * B + j] /= som; }
  // handen die in het model aan elkaar vastzitten, worden losgeknipt
  const arm = i => { let b = 0; for (let j = 1; j < B; j++) if (W[i * B + j] > W[i * B + b]) b = j; return b === 2 || b === 3 ? 1 : b === 7 || b === 8 ? -1 : 0; }, oud = geo.index.array, los = []; for (let i = 0; i < oud.length; i += 3) { const u = [arm(oud[i]), arm(oud[i + 1]), arm(oud[i + 2])]; if (!(u.includes(1) && u.includes(-1))) los.push(oud[i], oud[i + 1], oud[i + 2]); } geo.setIndex(los);
  // uitvloeien langs het oppervlak, met punten op dezelfde plek samengenomen
  const ids = new Map(), van = new Int32Array(N); for (let i = 0; i < N; i++) { const s = `${Math.round(P.getX(i) * 2500)},${Math.round(P.getY(i) * 2500)},${Math.round(P.getZ(i) * 2500)}`; if (!ids.has(s)) ids.set(s, ids.size); van[i] = ids.get(s); }
  const M = ids.size; let A = new Float32Array(M * B), C = new Float32Array(M * B); const buur = Array.from({ length: M }, () => new Set()); for (let i = 0; i < N; i++) for (let j = 0; j < B; j++) A[van[i] * B + j] = W[i * B + j];
  const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const x = van[ix[i]], y = van[ix[i + 1]], z = van[ix[i + 2]]; buur[x].add(y).add(z); buur[y].add(x).add(z); buur[z].add(x).add(y); }
  for (let r = 0; r < 7; r++) { for (let m = 0; m < M; m++) { const s = buur[m], k = 1 / (s.size + 1); for (let j = 0; j < B; j++) { let t = A[m * B + j]; for (const o of s) t += A[o * B + j]; C[m * B + j] = t * k; } } [A, C] = [C, A]; }
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = []; for (let j = 0; j < B; j++) l.push([A[van[i] * B + j], j]); l.sort((x, y) => y[0] - x[0]); const t = l[0][0] + l[1][0] + l[2][0] + l[3][0]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = l[k][1]; sw[i * 4 + k] = l[k][0] / t; } }
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  // de voet vlak leggen: zoek de draaiing waarbij hiel en tenen, en binnen- en buitenkant, even laag komen
  const pts = []; for (let i = 0; i < N; i++) if (A[van[i] * B + 6] > 0.6) pts.push(V(P.getX(i) - enkel.x, P.getY(i) - enkel.y, P.getZ(i) - enkel.z)); const vlak = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'ZXY'); let hz = 0, hx = 0, zool = 0, teen = 0, hiel = 0;
  const laag = () => { vlak.setFromEuler(e.set(hx, 0, hz)); const L = pts.map(q => q.clone().applyQuaternion(vlak)); let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const q of L) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } const m = (f) => Math.min(...L.filter(f).map(q => q.y)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; zool = -Math.min(...L.map(q => q.y)); teen = x1; hiel = x0; return [Math.atan2(m(q => q.x > xm + (x1 - xm) * 0.3) - m(q => q.x < xm - (xm - x0) * 0.3), (x1 - x0) * 0.65), Math.atan2(m(q => q.z > zm) - m(q => q.z < zm), (z1 - z0) * 0.6)]; };
  for (let k = 0; k < 14; k++) { const [a1, a2] = laag(); hz -= a1 * 0.6; hx += a2 * 0.6; } laag();
  const L1 = heup.distanceTo(knie), L2 = knie.distanceTo(enkel); return klaar[n] = { geo, sch, elb, hand, heup, knie, enkel, L1, L2, vlak: [new T.Quaternion().setFromEuler(new T.Euler(hx, 0, hz, 'ZXY')), new T.Quaternion().setFromEuler(new T.Euler(-hx, 0, hz, 'ZXY'))], zool, bal: teen * 0.8, hiel: hiel * 0.8 };
}
const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), q4 = new T.Quaternion(), rust = V(), doel = V(), ZZ = V(0, 0, 1), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, mix = (u, v, t) => u + (v - u) * t;
export class Loper {
  constructor(n) { this.root = new T.Group(); this.root.userData.beweegt = 1; this.f = Math.random() * 6; this.t = Math.random() * 9; this.w = 0; this.r = 0; this.zwaai = 0; this.zet(n); }
  zet(n) {
    if (this.n === n) return; if (this.mesh) { this.mesh.removeFromParent(); this.mesh.skeleton.dispose(); this.mat.dispose(); }
    const s = this.s = skelet(n), r = riders[n], bot = (ouder, o, x, y, z) => { const c = new T.Bone(); c.position.set(x - o.x, y - o.y, z - o.z); ouder?.add(c); c.r = V(x, y, z); return c; }; this.n = n;
    this.mat = new T.MeshStandardMaterial({ map: r.map, metalnessMap: r.mr, roughnessMap: r.mr, normalMap: r.nm, metalness: 0.7, roughness: 1, side: T.DoubleSide }); kleed(this.mat, n, this.eigen);
    const O = V(), romp = bot(null, O, s.heup.x, s.heup.y, 0), hoofd = bot(romp, romp.r, s.sch.x, s.sch.y + 0.09, 0), l = [romp, hoofd];
    for (const k of [1, -1]) { const ba = bot(romp, romp.r, s.sch.x, s.sch.y, s.sch.z * k), oa = bot(ba, ba.r, s.elb.x, s.elb.y, s.elb.z * k), bb = bot(romp, romp.r, s.heup.x, s.heup.y, s.heup.z * k), ob = bot(bb, bb.r, s.knie.x, s.knie.y, s.knie.z * k), vt = bot(ob, ob.r, s.enkel.x, s.enkel.y, s.enkel.z * k); l.push(ba, oa, bb, ob, vt); }
    this.b = l; const m = this.mesh = new T.SkinnedMesh(s.geo, this.mat); m.add(romp); m.updateMatrixWorld(true); m.bind(new T.Skeleton(l)); m.castShadow = true; m.frustumCulled = false; m.scale.setScalar(1.6); this.root.add(m); this.update(0, 0);
  }
  // je eigen ruiter draagt het pak dat je koos
  pak() { this.eigen = true; kleed(this.mat, this.n, true); }
  donker(v) { this.mat.color.set(v ? '#43306e' : '#ffffff'); this.mat.metalness = v ? 0 : 0.7; }
  // laat een ledemaat (twee botten) in twee richtingen wijzen
  _lid(i, k, r0, r1, r2, h1, h2, z1, z2) {
    const [x, y] = [this.b[i], this.b[i + 1]];
    rust.subVectors(r1, r0).setZ((r1.z - r0.z) * k).normalize(); doel.set(Math.sin(h1), -Math.cos(h1), z1 * k).normalize(); q1.setFromUnitVectors(rust, doel); x.quaternion.copy(q0.copy(this.b[0].quaternion).invert()).multiply(q1);
    rust.subVectors(r2, r1).setZ((r2.z - r1.z) * k).normalize(); doel.set(Math.sin(h2), -Math.cos(h2), z2 * k).normalize(); q2.setFromUnitVectors(rust, doel); y.quaternion.copy(q1.invert()).multiply(q2);
  }
  // Waar is een voet op moment p van de stap (0 tot 1)? Tijdens de steun schuift hij precies even snel naar achteren als het lichaam vooruitgaat,
  // zodat hij op de grond blijft staan. Geeft enkel (x, y boven de grond) en hoek van de voet.
  _voet(p, S, duty, r) {
    const s = this.s, einde = mix(0.75, 1.0, r), neer = mix(0.3, 0.08, r), voor = S * mix(0.5, 0.42, r);
    const steun = t => { const x = voor - S * t; let h = 0, om = 0; if (t < 0.2) { h = neer * (1 - sm(t / 0.2)); om = s.hiel; } else { h = -einde * sm((t - mix(0.55, 0.4, r)) / mix(0.45, 0.6, r)); om = s.bal; } const c = Math.cos(h), n = Math.sin(h); return [x + om - om * c - s.zool * n, s.zool * c - om * n, h]; };
    if (p < duty) return steun(p / duty); const a = steun(1), b = steun(0), u = (p - duty) / (1 - duty), k = u * u * (3 - 2 * u), hoog = (s.L1 + s.L2) * mix(0.16, 0.5, r); return [mix(a[0], b[0], k), mix(a[1], b[1], k) + hoog * Math.sin(Math.PI * Math.pow(u, mix(0.9, 0.75, r))), mix(a[2], b[2], sm(u * 1.15)) - 0.35 * r * Math.sin(Math.PI * u) * (1 - u)];
  }
  update(dt, v, lucht = 0) {
    const s = this.s, L = s.L1 + s.L2, SC = 1.6; this.t += dt; this.w += ((v > 0.25 ? 1 : 0) - this.w) * Math.min(1, dt * 11); this.r += (Math.min(1, Math.max(0, (v - 1.7) / 2)) - this.r) * Math.min(1, dt * 8); const w = this.w, r = this.r, adem = Math.sin(this.t * 2.1);
    // staplengte groeit met de snelheid; het ritme volgt uit de afstand, dus de voeten schuiven nooit
    const S = L * mix(0.55 + 0.35 * Math.min(1, v / 1.8), 1.3, r), duty = mix(0.6, 0.3, r); this.f = (this.f + dt * v / SC / (S / duty)) % 1; const F = this.f * 2 * Math.PI;
    const [romp, hoofd] = this.b, veer = Math.cos(2 * F + (r > 0.5 ? 2.6 : Math.PI)), heupY = s.zool + L * mix(0.975, mix(0.93, 0.86, r), w) + L * w * mix(0.018, 0.05, r) * veer + (lucht ? 0.02 : 0) + adem * 0.002 * (1 - w);
    romp.rotation.set(0, -Math.cos(F) * 0.16 * w, -mix(0.05, 0.2, r) * w); hoofd.rotation.set(0, Math.cos(F) * 0.13 * w + (1 - w) * Math.sin(this.t * 0.7) * 0.18, mix(0.04, 0.15, r) * w + adem * 0.015 * (1 - w)); romp.position.y = heupY; this.mesh.position.y = 0; if (this.zwaai > 0) this.zwaai -= dt; q3.copy(romp.quaternion).invert();
    for (const [i, k] of [[2, 1], [7, -1]]) {
      const p = (this.f + (k > 0 ? 0 : 0.5)) % 1; let [x, y, h] = this._voet(p, S, duty, r); x *= w; y = mix(s.zool, y, w); h *= w; if (lucht) { x = k > 0 ? 0.1 : -0.09; y = s.zool + (k > 0 ? 0.11 : 0.05); h = -0.45; }
      // knie berekenen uit heup en enkel
      const z1 = 0.08, a = s.L1 / Math.hypot(1, z1), b = s.L2 / Math.hypot(1, z1), hz = V(0, 0, s.heup.z * k).applyQuaternion(romp.quaternion), dx = x - hz.x, dy = y - heupY - hz.y, D = Math.min((a + b) * 0.998, Math.max(0.05, Math.hypot(dx, dy))), al = Math.atan2(dx, -dy), A1 = Math.acos(Math.min(1, Math.max(-1, (a * a + D * D - b * b) / (2 * a * D)))), h1 = al + A1, kx = a * Math.sin(h1), ky = -a * Math.cos(h1), h2 = Math.atan2(D * Math.sin(al) - kx, D * Math.cos(al) + ky);
      this._lid(i + 2, k, s.heup, s.knie, s.enkel, h1, h2, z1, z1); q0.copy(this.b[i + 2].quaternion).multiply(this.b[i + 3].quaternion); this.b[i + 4].quaternion.copy(q4.copy(romp.quaternion).multiply(q0).invert()).multiply(q2.setFromAxisAngle(ZZ, h)).multiply(s.vlak[k > 0 ? 0 : 1]);
      const arm = -mix(0.5, 0.95, r) * Math.cos(2 * Math.PI * p) * w + 0.06, zw = k > 0 && this.zwaai > 0;
      if (zw) this._lid(i, k, s.sch, s.elb, s.hand, 2.4, 2.9 + 0.3 * Math.sin(this.t * 12), 0.9, 0.2 + 0.5 * Math.sin(this.t * 12)); else this._lid(i, k, s.sch, s.elb, s.hand, lucht ? 1.2 : arm, lucht ? 1.7 : arm + 0.35 + mix(0.15, 1.05, r) * w, lucht ? 0.9 : 0.42 - 0.12 * w, lucht ? 0.7 : 0.12);
    }
  }
}
