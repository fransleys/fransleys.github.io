// Verstopte kisten op het plein en in het kasteel. Spring erop om ze te openen: brawlpunten, of niets.
// Na elk spelletje staan er negen: zeven op telkens andere plekken, en de twee grote van het kasteel (de keuze zelf gebeurt in save.js).
import * as T from 'three';
import { doek, letter, bij, STAL, TENT, VERF } from './pleinbouw.js';
const rond = (hoek, r) => ({ x: Math.sin(hoek * Math.PI / 180) * r, z: -Math.cos(hoek * Math.PI / 180) * r });
// Elke kist die je ziet, kan je openen. Er staat er nooit een achter een poort of een gebouw: je kan er altijd gewoon naartoe rijden.
// Zet een plek erbij of haal er een weg, en verhoog dan KISTVERSIE in save.js.
export const PLEKKEN = [rond(24, 30), rond(-24, 30), rond(43.5, 29.5), rond(-43.5, 29.5), rond(62.5, 30), rond(-62.5, 29.5), rond(84.5, 32), rond(-84.5, 32), bij(STAL, 11.9, 1.5), bij(STAL, -12.2, 1), bij(TENT, 10, 3), bij(TENT, -10.5, 2), bij(VERF, 5, -0.5), bij(VERF, -5, -0.5), { x: 31.5, z: 9.8 }, { x: 37.5, z: 2 }, { x: 8, z: 30 }, { x: -8, z: 31 }, { x: 7, z: 36.5 }, { x: -6.5, z: 42 }, { x: 12, z: 19 }, { x: -12, z: 19 }, { x: 6.2, z: -42 }, { x: -6.2, z: -50 }, { x: 6.2, z: -58 }, { x: -6.2, z: -66 }];
export const KASTEELPLEK = [{ x: 6.6, z: -87 }, { x: -6.6, z: -84 }, { x: -6.6, z: -99 }, { x: 6.8, z: -98 }, { x: -6.8, z: -107 }, { x: 2.5, z: -116 }, { x: -5.5, z: -117 }, { x: 0, z: -92 }, { x: 0, z: -110 }];
// de twee grote schatkisten van het kasteel: die staan er altijd, en zijn na elk spelletje opnieuw gevuld
export const VAST = [{ x: 8.2, z: -106.5, groot: 1 }, { x: 8.2, z: -81, groot: 1 }];
const ALLES = [...PLEKKEN, ...KASTEELPLEK, ...VAST];
export class Kisten {
  constructor(groep, W, G, roep) { this.groep = groep; this.W = W; this.G = G; this.roep = roep; this.k = []; this.t = 0; this.tekst = []; }
  // (opnieuw) neerzetten volgens de bewaarde toestand
  ververs() {
    const l = this.G.kisten(PLEKKEN.length, KASTEELPLEK.length, VAST.length); if (this.stand === l) return; this.stand = l; for (const k of this.k) k.g.removeFromParent(); const D = this.W.props.decor, deel = n => { const m = new T.Mesh(D.s[n].geo, D.m[1]); m.castShadow = m.receiveShadow = true; return m; };
    this.k = l.map(([p, punten, open], i) => { const q = ALLES[p], g = new T.Group(), d = new T.Group(), s = q.groot ? 1.2 : 0.92; g.userData.beweegt = 1; g.add(deel(punten ? 'kistgoud' : 'kistleeg')); d.add(deel('kistdeksel')); d.position.set(0, 0.5, -0.5649); g.add(d); g.position.set(q.x, 0, q.z); g.rotation.y = q.groot ? -Math.PI / 2 : Math.atan2(-q.x, (q.z < -72 ? -72 : q.z < -38 ? q.z : 0) - q.z) + Math.sin(p * 7) * 0.3; this.groep.add(g); d.rotation.x = open ? -1.9 : 0; return { i, g, d, s, h: 1.25 * s, m: 0.92 * s, x: q.x, z: q.z, punten, open, op: open ? 1 : 0, plat: 0 }; });
  }
  // houdt tegen zoals een echte kist, en gaat open als je er van boven op landt
  raak(p, r) {
    for (const k of this.k) { const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), m = k.m + r; if (d > m + 0.35) continue;
      if (!k.open && p.vy < 0 && p.y > 0.3 && p.y < k.h + 0.3 && d < m + 0.2) { this.openen(k, p); return; }
      if (p.y < k.h * 0.75 && d < m && d > 1e-4) { p.x = k.x + dx / d * m; p.z = k.z + dz / d * m; } }
  }
  openen(k, p) {
    k.open = 1; k.plat = 1; p.vy = 8; p.y = k.h; const w = this.G.kistOpen(k.i); this.roep.kist(k.punten, k, w); const n = w ? w.naam + '!' : k.punten ? `+${k.punten}` : 'Leeg!', s = new T.Sprite(new T.SpriteMaterial({ map: doek(w ? 512 : 256, 128, x => letter(x, n, w ? 256 : 128, 70, w ? 78 : k.punten ? 92 : 70, k.punten ? '#ffd84a' : '#e5dcff', 20)), transparent: true, depthTest: false, toneMapped: false })); s.scale.set(w ? 5.2 : 2.6, 1.3, 1); s.renderOrder = 9; s.t = 0; s.position.set(k.x, k.h + 0.6, k.z); this.groep.add(s); this.tekst.push(s);
    for (let i = 0; i < (k.punten ? 34 : 14); i++) this.W.spark(new T.Vector3(k.x, 1, k.z), w ? ['#ff6b81', '#ffe45c', '#6fe08a', '#4fd6ee', '#c78bff'][i % 5] : k.punten ? ['#ffd23c', '#fff3b0', '#ffab3e'][i % 3] : ['#d8c9a8', '#b9a98a'][i % 2], k.punten ? 5 : 2.4, 0.45, 0.9, k.punten ? 6 : 2);
  }
  stap(dt, p, hint) {
    this.t += dt; let bij = null; for (const k of this.k) { k.op += (k.open - k.op) * Math.min(1, dt * 11); k.d.rotation.x = -1.9 * k.op; k.plat *= Math.exp(-dt * 7); const s = Math.sin(k.plat * 9) * k.plat * 0.28; k.g.scale.set(k.s * (1 + s * 0.5), k.s * (1 - s), k.s * (1 + s * 0.5)); const d = Math.hypot(p.x - k.x, p.z - k.z); if (!k.open) { if (d < 3.4) bij = k; if (d < 22 && Math.random() < dt * 1.1) this.W.spark(new T.Vector3(k.x + (Math.random() - 0.5) * 1.2, 1.1, k.z + (Math.random() - 0.5)), '#ffe45c', 0.5, 0.5, 0.9, 0.7); } }
    if (bij && bij !== this.bij) hint(); this.bij = bij; for (let i = this.tekst.length - 1; i >= 0; i--) { const s = this.tekst[i]; s.t += dt; s.position.y += dt * 1.5; s.material.opacity = Math.min(1, (1.7 - s.t) * 2); if (s.t > 1.7) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); this.tekst.splice(i, 1); } }
  }
}
