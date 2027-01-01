// Decorstukken van Kay Lousberg (KayKit Medieval Hexagon Pack en Dungeon Remastered, CC0), samengepakt in models/decor.glb.
import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { geefRelief } from './relief.js';
const MUUR = new Set(['vaanB', 'vaanR', 'drieG', 'schild']);   // hangt tegen een muur: de achterkant ligt op z = 0
// bolle wolk, dezelfde soort als in de regenboogwereld
export function wolkVorm(rnd) { const l = [], n = 7 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) { const u = n < 2 ? 0 : i / (n - 1) * 2 - 1, r = (1.15 - Math.abs(u) * 0.55) * (0.8 + rnd() * 0.4); l.push(new T.IcosahedronGeometry(r, 2).scale(1, 0.84, 1).translate(u * 2.5 + (rnd() - 0.5) * 0.5, r * 0.55 + rnd() * 0.25, (rnd() - 0.5) * 1.3)); } return mergeGeometries(l.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })); }
export class Decor {
  constructor(g) {
    this.s = {}; this.m = [];
    g.scene.traverse(o => { if (!o.isMesh) return; const k = o.material.name === 'zaal' ? 1 : 0; if (!this.m[k]) { const t = o.material.map; t.anisotropy = 4; this.m[k] = new T.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.09, envMapIntensity: 0.8 }); geefRelief(this.m[k], 'steen'); }
      const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[n], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(n, new T.BufferAttribute(f, a.itemSize)); } q.setIndex(o.geometry.index); q.computeBoundingBox(); const b = q.boundingBox;
      if (o.name === 'wieken') { this.as = b.getCenter(new T.Vector3()); q.translate(-this.as.x, -this.as.y, -this.as.z); } else if (o.name === 'kistdeksel') q.translate(0, -0.5, 0.5649); else if (o.name !== 'molen' && !o.name.startsWith('kistg') && o.name !== 'kistleeg') q.translate(-(b.min.x + b.max.x) / 2, -b.min.y, MUUR.has(o.name) ? -b.min.z : -(b.min.z + b.max.z) / 2); this.s[o.name] = { geo: q, k }; });
    this.lucht = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#e6eeff', emissiveIntensity: 0.6, fog: false });
    this.vuur = new T.MeshBasicMaterial({ color: '#ffb02e' }); this.vlam = new T.SphereGeometry(0.2, 8, 6); { const p = this.vlam.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setXYZ(i, p.getX(i) * (1 - y * 3.2), y * 2.6, p.getZ(i) * (1 - y * 3.2)); } }
  }
  // lijst van [naam, x, y, z, draaiing, schaal]: alles samen wordt hooguit twee vormen, dus licht om te tekenen
  bouw(lijst, schaduw = true) {
    const bak = [[], []], vlam = [], o = new T.Object3D(), G = new T.Group(); for (const [n, x, y, z, yaw = 0, s = 1] of lijst) { const q = this.s[n]; o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(s); o.updateMatrix(); bak[q.k].push(q.geo.clone().applyMatrix4(o.matrix)); if (n === 'fakkel') vlam.push(this.vlam.clone().translate(0, q.geo.boundingBox.max.y - q.geo.boundingBox.min.y - 0.12, 0).applyMatrix4(o.matrix)); }
    bak.forEach((l, k) => { if (!l.length) return; const m = new T.Mesh(mergeGeometries(l), this.m[k]); m.castShadow = schaduw; m.receiveShadow = true; G.add(m); }); if (vlam.length) G.add(new T.Mesh(mergeGeometries(vlam), this.vuur)); return G;
  }
  // wolken rondom, die traag ronddraaien
  wolken(rnd, n = 9) { const l = []; let z = 77; const eigen = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.6) / n * 6.283, r = 150 + rnd() * 90, s = 9 + rnd() * 11, g = wolkVorm(eigen); g.scale(s * 0.42, s * 0.42, s * 0.42); g.rotateY(rnd() * 6.283); g.translate(Math.sin(a) * r, 46 + rnd() * 46, Math.cos(a) * r); l.push(g); } const m = new T.Mesh(mergeGeometries(l), this.lucht); m.frustumCulled = false; return m; }
}
