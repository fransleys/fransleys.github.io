// De ruiter te voet. De modellen zitten in rijhouding; hier krijgen ze een skelet, zodat ze kunnen staan, stappen en lopen.
import * as T from 'three';
import { riders } from './unicorn.js';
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
  const geo = riders[n].raw.clone(), [sch, elb, hand, heup, knie, enkel] = LIJF[n].map(q => V(...q)), P = geo.attributes.position, N = P.count, B = 10, W = new Float32Array(N * B), sp = (q, k) => V(q.x, q.y, q.z * k);
  // botten: 0 romp, 1 hoofd, dan per kant bovenarm, onderarm, bovenbeen, onderbeen
  const delen = [[0, V(heup.x, heup.y + 0.03, 0), V(sch.x, sch.y + 0.03, 0), 0.115, 0], [1, V(sch.x, sch.y + 0.19, 0), V(sch.x, 0.42, 0), 0.17, 0]];
  for (const [i, k] of [[2, 1], [6, -1]]) delen.push([i, sp(sch, k), sp(elb, k), 0.045, k], [i + 1, sp(elb, k), sp(hand, k), 0.05, k], [i + 2, sp(heup, k), sp(knie, k), 0.06, k], [i + 3, sp(knie, k), sp(enkel, k), 0.05, k], [i + 3, sp(enkel, k), V(enkel.x + 0.09, enkel.y - 0.04, enkel.z * k), 0.045, k]);
  for (let i = 0; i < N; i++) { p.fromBufferAttribute(P, i); let som = 0; for (const [j, u, v, r, k] of delen) { if (k && p.z * k < -0.004) continue; const w = Math.pow(Math.max(0, afstand(p, u, v) - r) + 0.006, -4); if (w > W[i * B + j]) W[i * B + j] = w; } for (let j = 0; j < B; j++) som += W[i * B + j]; for (let j = 0; j < B; j++) W[i * B + j] /= som; }
  // handen die in het model aan elkaar vastzitten, worden losgeknipt
  const arm = i => { let b = 0; for (let j = 1; j < B; j++) if (W[i * B + j] > W[i * B + b]) b = j; return b === 2 || b === 3 ? 1 : b === 6 || b === 7 ? -1 : 0; }, oud = geo.index.array, los = []; for (let i = 0; i < oud.length; i += 3) { const u = [arm(oud[i]), arm(oud[i + 1]), arm(oud[i + 2])]; if (!(u.includes(1) && u.includes(-1))) los.push(oud[i], oud[i + 1], oud[i + 2]); } geo.setIndex(los);
  // uitvloeien langs het oppervlak, met punten op dezelfde plek samengenomen
  const ids = new Map(), van = new Int32Array(N); for (let i = 0; i < N; i++) { const s = `${Math.round(P.getX(i) * 2500)},${Math.round(P.getY(i) * 2500)},${Math.round(P.getZ(i) * 2500)}`; if (!ids.has(s)) ids.set(s, ids.size); van[i] = ids.get(s); }
  const M = ids.size; let A = new Float32Array(M * B), C = new Float32Array(M * B); const buur = Array.from({ length: M }, () => new Set()); for (let i = 0; i < N; i++) for (let j = 0; j < B; j++) A[van[i] * B + j] = W[i * B + j];
  const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const x = van[ix[i]], y = van[ix[i + 1]], z = van[ix[i + 2]]; buur[x].add(y).add(z); buur[y].add(x).add(z); buur[z].add(x).add(y); }
  for (let r = 0; r < 7; r++) { for (let m = 0; m < M; m++) { const s = buur[m], k = 1 / (s.size + 1); for (let j = 0; j < B; j++) { let t = A[m * B + j]; for (const o of s) t += A[o * B + j]; C[m * B + j] = t * k; } } [A, C] = [C, A]; }
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const l = []; for (let j = 0; j < B; j++) l.push([A[van[i] * B + j], j]); l.sort((x, y) => y[0] - x[0]); const t = l[0][0] + l[1][0] + l[2][0] + l[3][0]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = l[k][1]; sw[i * 4 + k] = l[k][0] / t; } }
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  const been = heup.distanceTo(knie) + knie.distanceTo(enkel); return klaar[n] = { geo, sch, elb, hand, heup, knie, enkel, grond: heup.y - been * 0.985 - 0.07 };
}
const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), rust = V(), doel = V();
export class Loper {
  constructor(n) { this.root = new T.Group(); this.f = Math.random() * 6; this.t = Math.random() * 9; this.w = 0; this.zwaai = 0; this.zet(n); }
  zet(n) {
    if (this.n === n) return; if (this.mesh) { this.mesh.removeFromParent(); this.mesh.skeleton.dispose(); this.mat.dispose(); }
    const s = this.s = skelet(n), r = riders[n], bot = (ouder, o, x, y, z) => { const c = new T.Bone(); c.position.set(x - o.x, y - o.y, z - o.z); ouder?.add(c); c.r = V(x, y, z); return c; }; this.n = n;
    this.mat = new T.MeshStandardMaterial({ map: r.map, metalnessMap: r.mr, roughnessMap: r.mr, normalMap: r.nm, metalness: 0.7, roughness: 1, side: T.DoubleSide });
    const O = V(), romp = bot(null, O, s.heup.x, s.heup.y, 0), hoofd = bot(romp, romp.r, s.sch.x, s.sch.y + 0.09, 0), l = [romp, hoofd];
    for (const k of [1, -1]) { const ba = bot(romp, romp.r, s.sch.x, s.sch.y, s.sch.z * k), oa = bot(ba, ba.r, s.elb.x, s.elb.y, s.elb.z * k), bb = bot(romp, romp.r, s.heup.x, s.heup.y, s.heup.z * k), ob = bot(bb, bb.r, s.knie.x, s.knie.y, s.knie.z * k); l.push(ba, oa, bb, ob); }
    this.b = l; const m = this.mesh = new T.SkinnedMesh(s.geo, this.mat); m.add(romp); m.updateMatrixWorld(true); m.bind(new T.Skeleton(l)); m.castShadow = true; m.frustumCulled = false; m.scale.setScalar(1.6); m.position.y = -s.grond * 1.6; this.root.add(m);
  }
  donker(v) { this.mat.color.set(v ? '#43306e' : '#ffffff'); this.mat.metalness = v ? 0 : 0.7; }
  // laat een ledemaat (twee botten) in twee richtingen wijzen
  _lid(i, k, r0, r1, r2, h1, h2, z1, z2) {
    const [x, y] = [this.b[i], this.b[i + 1]];
    rust.subVectors(r1, r0).setZ((r1.z - r0.z) * k).normalize(); doel.set(Math.sin(h1), -Math.cos(h1), z1 * k).normalize(); q1.setFromUnitVectors(rust, doel); x.quaternion.copy(q0.copy(this.b[0].quaternion).invert()).multiply(q1);
    rust.subVectors(r2, r1).setZ((r2.z - r1.z) * k).normalize(); doel.set(Math.sin(h2), -Math.cos(h2), z2 * k).normalize(); q2.setFromUnitVectors(rust, doel); y.quaternion.copy(q1.invert()).multiply(q2);
  }
  update(dt, v, lucht = 0) {
    this.t += dt; const loopt = Math.min(1, v / 3), ren = Math.min(1, v / 6.5); this.w += (loopt - this.w) * Math.min(1, dt * 10); this.f += dt * (v > 0.2 ? 5 + v * 1.25 : 0); const w = this.w, s = this.s, adem = Math.sin(this.t * 2.1);
    const [romp, hoofd] = this.b; romp.rotation.set(0, Math.sin(this.f) * 0.12 * w, -0.13 * ren * w); hoofd.rotation.set(0, -Math.sin(this.f) * 0.1 * w + (1 - w) * Math.sin(this.t * 0.7) * 0.18, 0.09 * ren * w + adem * 0.015 * (1 - w));
    romp.position.y = s.heup.y + w * 0.018 * Math.abs(Math.cos(this.f)) + adem * 0.003 * (1 - w); if (this.zwaai > 0) this.zwaai -= dt;
    for (const [i, k] of [[2, 1], [6, -1]]) {
      const f = this.f + (k > 0 ? 0 : Math.PI), h = lucht ? (k > 0 ? 0.7 : -0.35) : 0.78 * Math.sin(f) * w * (0.6 + 0.4 * ren), buig = lucht ? 0.9 : 0.05 + 1.15 * w * Math.max(0, Math.cos(f - 0.35)) * (0.5 + 0.5 * ren), arm = -0.75 * Math.sin(f) * w + 0.06, zw = k > 0 && this.zwaai > 0 ? Math.min(1, this.zwaai * 4) : 0;
      this._lid(i + 2, k, s.heup, s.knie, s.enkel, h, h - buig, 0.09, 0.05);
      if (zw) this._lid(i, k, s.sch, s.elb, s.hand, 2.4, 2.9 + 0.3 * Math.sin(this.t * 12), 0.9, 0.2 + 0.5 * Math.sin(this.t * 12)); else this._lid(i, k, s.sch, s.elb, s.hand, lucht ? 1.2 : arm, lucht ? 1.7 : arm + 0.35 + 0.95 * w * (0.4 + 0.6 * ren), lucht ? 0.9 : 0.42 - 0.12 * w, lucht ? 0.7 : 0.12);
    }
  }
}
