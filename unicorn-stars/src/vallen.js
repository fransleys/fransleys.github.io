// Van de regenboog vallen: een salto naar beneden, zacht landen op een wolk en via een trapje van wolkjes weer omhoog.
import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { at, frame, HALF } from './track.js';
const F = frame(), E = frame(), Y = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), R = new T.Vector3(), V = new T.Vector3(), D = new T.Vector3(), S = new T.Vector3();
export const VAL = { duik: 0.95, rust: 0.4, hup: 0.42 }, DUUR = VAL.duik + VAL.rust + VAL.hup * 4;
const plat = (v, o) => o.set(v.x, 0, v.z).normalize(), glij = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export class Vallen {
  constructor(scene) {
    const g = mergeGeometries([[0, 0, 0, 1], [1.05, -0.12, 0.15, 0.78], [-1.05, -0.1, -0.1, 0.8], [0.35, -0.08, 0.95, 0.7], [-0.3, -0.1, -0.95, 0.72], [1.7, -0.3, -0.25, 0.45], [-1.7, -0.3, 0.3, 0.46]].map(([x, y, z, r]) => new T.SphereGeometry(r, 14, 10).scale(1, 0.72, 1).translate(x, y - 0.62, z)));
    this.m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dfe6ff', emissiveIntensity: 0.45 }), 32); this.m.frustumCulled = false; this.m.count = 0; this.m.castShadow = false; this.m.receiveShadow = true; scene.add(this.m); this.w = [];
  }
  leeg() { this.w.length = 0; this.m.count = 0; }
  // r: wie er valt, k: aan welke kant (1 = rechts)
  start(r, k, dicht) {
    at(r.s, F); const ver = dicht(r.s + 7) ? 0.6 : 7, kant = plat(F.r, new T.Vector3()).multiplyScalar(k), voor = plat(F.t, new T.Vector3()), rand = F.p.clone().addScaledVector(F.r, k * (HALF + 0.3)); at(r.s + ver, E);
    const eind = E.p.clone().addScaledVector(E.r, k * (HALF - 2.1)), rand2 = E.p.clone().addScaledVector(E.r, k * (HALF + 0.3)), p0 = F.p.clone().addScaledVector(F.r, r.d).addScaledVector(F.u, r.y + r.base), zet = (f, uit, om) => rand.clone().lerp(rand2, f).addScaledVector(kant, uit).addScaledVector(Y, om);
    const st = [zet(0.35, 4.3, -6.4), zet(0.55, 3.7, -4.1), zet(0.72, 3.1, -1.9), zet(0.88, 2.6, 0.1)]; r.val = { t: 0, k, s0: r.s, s1: r.s + ver, pad: [p0, ...st, eind], voor, kant, tol: k * Math.PI * 2, stap: 0 }; r.h = 0; r.vd = 0; r.lat = 0; r.y = r.vy = 0; r.boost = 0; r.stun = 0; r.roll = r.rollV = 0;
    st.forEach((p, i) => this.w.push({ p: p.clone(), t: -0.25 - i * 0.16, r, n: i, duw: 0, weg: 0 }));
  }
  // Eén stap verder. Geeft 'land', 'hup' of 'klaar' terug als er iets gebeurt.
  stap(r, dt, root) {
    const v = r.val, a = v.t; v.t += dt; let w = ''; const d0 = VAL.duik, d1 = d0 + VAL.rust;
    if (v.t < d0) { const f = v.t / d0, A = v.pad[0], B = v.pad[1]; root.position.lerpVectors(A, B, f); root.position.y = A.y + 1.6 * f + (B.y - A.y - 1.6) * f * f; D.copy(v.voor); this.draai(root, D, v.tol * glij(f)); }
    else if (v.t < d1) { if (a < d0) { w = 'land'; this.duw(r, 0, 0.5); } const f = (v.t - d0) / VAL.rust; root.position.copy(v.pad[1]); root.position.y -= Math.sin(f * Math.PI) * 0.38; this.draai(root, D.copy(v.pad[2]).sub(v.pad[1]).setY(0).normalize().lerp(v.voor, 1 - f).normalize(), 0); }
    else { const g = (v.t - d1) / VAL.hup, i = Math.min(3, Math.floor(g)), f = Math.min(1, g - i), A = v.pad[i + 1], B = v.pad[i + 2]; if (i + 1 > v.stap) { v.stap = i + 1; w = 'hup'; this.duw(r, i, 0.3); } root.position.lerpVectors(A, B, f); root.position.y += Math.sin(f * Math.PI) * 1.15; r.s = v.s0 + (v.s1 - v.s0) * Math.min(1, g / 4); this.draai(root, D.copy(B).sub(A).setY(0).normalize().lerp(v.voor, 0.35 + 0.65 * glij(i + f - 3)).normalize(), 0); if (g >= 4) { r.s = v.s1; r.d = v.k * (HALF - 2.1); r.val = null; w = 'klaar'; } }
    return w;
  }
  duw(r, n, k) { for (const w of this.w) if (w.r === r && w.n === n && !w.weg) w.duw = k; }
  draai(root, voor, tol) { S.crossVectors(voor, Y).normalize(); V.crossVectors(S, voor).normalize(); m4.makeBasis(voor, V, S); root.quaternion.setFromRotationMatrix(m4); if (tol) { q2.setFromAxisAngle(R.set(1, 0, 0), tol); root.quaternion.multiply(q2); } }
  wolkjes(dt) {
    let n = 0; for (let i = this.w.length - 1; i >= 0; i--) { const w = this.w[i]; w.t += dt; w.duw *= Math.exp(-dt * 5); if (!w.r.val || w.r.val.stap > w.n + 1) w.weg += dt; if (w.weg > 0.7) { this.w.splice(i, 1); continue; } if (n >= 32) continue; const k = Math.max(0.001, glij(w.t / 0.3) * (1 - glij(w.weg / 0.7))) * (w.n ? 0.72 : 1); V.copy(w.p); V.y += Math.sin(w.t * 2 + w.n) * 0.06 - w.duw * 0.5; m4.compose(V, q.setFromAxisAngle(Y, w.n * 1.9), S.set(k * (1 + w.duw * 0.4), k * (1 - w.duw * 0.6), k * (1 + w.duw * 0.4))); this.m.setMatrixAt(n++, m4); }
    this.m.count = n; if (n) this.m.instanceMatrix.needsUpdate = true;
  }
}
