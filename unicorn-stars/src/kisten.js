// Verstopte kisten op het plein en in het kasteel. Spring erop om ze te openen: brawlpunten, of niets.
// Na elk spelletje liggen er zeven nieuwe op andere plekken (de keuze zelf gebeurt in save.js).
import * as T from 'three';
import { Doos, kl, doek, letter, bij, STAL, TENT, VERF } from './pleinbouw.js';
import { geefRelief } from './relief.js';
const rond = (hoek, r) => ({ x: Math.sin(hoek * Math.PI / 180) * r, z: -Math.cos(hoek * Math.PI / 180) * r });
export const PLEKKEN = [bij(STAL, -6, -9.9), bij(STAL, 5.5, -9.9), bij(STAL, 11.6, -4), bij(TENT, -3.5, -13.4), bij(TENT, 5, -12.6), bij(VERF, 0.5, -5.2), { x: 20, z: 25 }, rond(43, 40.5), rond(-43, 40.5), rond(63, 41), rond(-63, 41), rond(25, 41), rond(-25, 41), { x: -15, z: 38 }, { x: 10, z: 38.5 }, { x: -29, z: 28 }, { x: 33, z: 24 }, { x: 40, z: 9 }];
export const KASTEELPLEK = [{ x: 6.6, z: -87 }, { x: -6.6, z: -91 }, { x: 6.8, z: -101 }, { x: -6.8, z: -106 }, { x: 5.5, z: -116 }, { x: -5.5, z: -117 }];
const ALLES = [...PLEKKEN, ...KASTEELPLEK], HOOG = 1.0; let vorm = null;
function bouw() {
  if (vorm) return vorm; const hout = geefRelief(kl('#b5733c'), 'hout'), donker = geefRelief(kl('#7c4c2a'), 'hout'), goud = kl('#ffc53a', { roughness: 0.3, metalness: 0.3, emissive: '#b86a00', emissiveIntensity: 0.18 }), a = new Doos(), b = new Doos();
  a.blok(hout, 0, 0.36, 0, 1.5, 0.66, 1.0); a.blok(donker, 0, 0.07, 0, 1.58, 0.14, 1.08); for (const x of [-0.56, 0.56]) a.blok(goud, x, 0.36, 0, 0.16, 0.7, 1.07); a.blok(donker, 0, 0.66, 0, 1.3, 0.03, 0.82);
  const half = (r, l) => new T.CylinderGeometry(r, r, l, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.72, 1); b.zet(hout, half(0.5, 1.5), 0, 0, 0.5); for (const x of [-0.56, 0.56]) b.zet(goud, half(0.545, 0.16), x, 0, 0.5); b.blok(goud, 0, 0.02, 1.02, 0.34, 0.34, 0.1); b.zet(donker, new T.CylinderGeometry(0.05, 0.05, 0.04, 10).rotateX(Math.PI / 2), 0, 0, 1.08);
  return vorm = { bak: a.klaar(), deksel: b.klaar() };
}
export class Kisten {
  constructor(groep, W, G, roep) { this.groep = groep; this.W = W; this.G = G; this.roep = roep; this.k = []; this.t = 0; this.tekst = []; }
  // (opnieuw) neerzetten volgens de bewaarde toestand
  ververs() {
    const l = this.G.kisten(PLEKKEN.length, KASTEELPLEK.length); if (this.stand === l) return; this.stand = l; for (const k of this.k) k.g.removeFromParent(); const v = bouw();
    this.k = l.map(([p, punten, open], i) => { const q = ALLES[p], g = new T.Group(), d = new T.Group(); g.userData.beweegt = 1; g.add(v.bak.clone()); d.add(v.deksel.clone()); d.position.set(0, 0.7, -0.5); g.add(d); g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(-q.x, (q.z < -72 ? -60 : 0) - q.z) + Math.sin(p * 7) * 0.4; this.groep.add(g); d.rotation.x = open ? -1.9 : 0; return { i, g, d, x: q.x, z: q.z, punten, open, op: open ? 1 : 0, plat: 0 }; });
  }
  // houdt tegen zoals een echte kist, en gaat open als je er van boven op landt
  raak(p, r) {
    for (const k of this.k) { const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), m = 0.85 + r; if (d > m + 0.35) continue;
      if (!k.open && p.vy < 0 && p.y > 0.3 && p.y < HOOG + 0.25 && d < m + 0.2) { this.openen(k, p); return; }
      if (p.y < 0.75 && d < m && d > 1e-4) { p.x = k.x + dx / d * m; p.z = k.z + dz / d * m; } }
  }
  openen(k, p) {
    k.open = 1; k.plat = 1; p.vy = 8; p.y = HOOG; this.G.kistOpen(k.i); this.roep.kist(k.punten, k); const n = k.punten ? `+${k.punten}` : 'Leeg!', s = new T.Sprite(new T.SpriteMaterial({ map: doek(256, 128, x => letter(x, n, 128, 70, k.punten ? 92 : 70, k.punten ? '#ffd84a' : '#e5dcff', 20)), transparent: true, depthTest: false, toneMapped: false })); s.scale.set(2.6, 1.3, 1); s.renderOrder = 9; s.t = 0; s.position.set(k.x, 1.6, k.z); this.groep.add(s); this.tekst.push(s);
    for (let i = 0; i < (k.punten ? 34 : 14); i++) this.W.spark(new T.Vector3(k.x, 1, k.z), k.punten ? ['#ffd23c', '#fff3b0', '#ffab3e'][i % 3] : ['#d8c9a8', '#b9a98a'][i % 2], k.punten ? 5 : 2.4, 0.45, 0.9, k.punten ? 6 : 2);
  }
  stap(dt, p, hint) {
    this.t += dt; let bij = null; for (const k of this.k) { k.op += (k.open - k.op) * Math.min(1, dt * 11); k.d.rotation.x = -1.9 * k.op; k.plat *= Math.exp(-dt * 7); const s = Math.sin(k.plat * 9) * k.plat * 0.28; k.g.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); const d = Math.hypot(p.x - k.x, p.z - k.z); if (!k.open) { if (d < 3.4) bij = k; if (d < 22 && Math.random() < dt * 1.1) this.W.spark(new T.Vector3(k.x + (Math.random() - 0.5) * 1.2, 1.1, k.z + (Math.random() - 0.5)), '#ffe45c', 0.5, 0.5, 0.9, 0.7); } }
    if (bij && bij !== this.bij) hint(); this.bij = bij; for (let i = this.tekst.length - 1; i >= 0; i--) { const s = this.tekst[i]; s.t += dt; s.position.y = 1.6 + s.t * 1.5; s.material.opacity = Math.min(1, (1.7 - s.t) * 2); if (s.t > 1.7) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); this.tekst.splice(i, 1); } }
  }
}
