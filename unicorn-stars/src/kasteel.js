// De kasteelschool: een grote zaal met torens, waar de baan door de open ramen dwars doorheen loopt.
// Lokale maten: x = rijrichting, y = omhoog, z = rechts. De vloer van de baan ligt op y = 0.
import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { geefRelief, lokaal, houd, pannenMateriaal, kegelPan, zadelPan } from './relief.js';
import { zachtBlok } from './pleinbouw.js';
export const LANG = 48;
const HL = LANG / 2, BR = 12, HO = 15.5, PO = 7.8, PH = 5.6;   // halve lengte, halve breedte, muurhoogte, halve poort, poort tot waar de boog begint
const boog = (p, hw, y0, y1, cx = 0) => { p.moveTo(cx - hw, y0); p.lineTo(cx - hw, y1); p.absarc(cx, y1, hw, Math.PI, 0, true); p.lineTo(cx + hw, y0); p.closePath(); return p; };

export function maakKasteel() {
  const kl = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.7, ...o });
  const M = { muur: geefRelief(kl('#ffd2b8', { emissive: '#ff9c78', emissiveIntensity: 0.05 }), 'muur'), lijst: geefRelief(kl('#fff6ea', { emissive: '#ffe3c4', emissiveIntensity: 0.06 }), 'lijst'), dak: pannenMateriaal(), goud: kl('#ffc53a', { roughness: 0.25, metalness: 0.35, emissive: '#b86a00', emissiveIntensity: 0.18 }), raam: kl('#ffe39a', { emissive: '#ffb53a', emissiveIntensity: 0.75, roughness: 0.3 }), glas: kl('#d8f6ff', { roughness: 0.05, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }), steen: geefRelief(kl('#c99f90', { roughness: 0.95 }), 'rots'), vloerA: geefRelief(kl('#fff1df', { roughness: 0.35 }), 'vloer'), vloerB: geefRelief(kl('#5bb7bd', { roughness: 0.35 }), 'vloer'), licht: kl('#fff3c4', { emissive: '#ffd45e', emissiveIntensity: 1.5 }), rots: geefRelief(kl('#7a5a78', { flatShading: true, roughness: 1 }), 'rots'), gras: geefRelief(kl('#5fbf8f', { roughness: 0.9 }), 'gras') };
  const VAAN = ['#ff4d6d', '#ff8a3d', '#ffc933', '#4fcf6b', '#22b8dc', '#4a6cff', '#9b55ff'].map(c => kl(c, { side: T.DoubleSide, roughness: 0.8 }));
  const bak = new Map(), mt = new T.Matrix4(), eu = new T.Euler(), q = new T.Quaternion();
  const zet = (mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mat.userData.lok) lokaal(g, s); const nodig = houd(mat); for (const n of Object.keys(g.attributes)) if (!nodig.has(n)) g.deleteAttribute(n); g.applyMatrix4(mt.compose(new T.Vector3(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s))); if (!bak.has(mat)) bak.set(mat, []); bak.get(mat).push(g); };
  const doos = (mat, x, y, z, a, b, c, ry = 0) => zet(mat, zachtBlok(a, b, c), x, y, z, 0, ry, 0);
  const plaat = (vorm, dik) => new T.ExtrudeGeometry(vorm, { depth: dik, bevelEnabled: false, curveSegments: 20 });
  const hoefijzer = r => { const v = new T.Shape(), a0 = -0.95, a1 = Math.PI + 0.95; v.absarc(0, 0, r, a0, a1, false); v.absarc(0, 0, r * 0.62, a1, a0, true); v.closePath(); return new T.ExtrudeGeometry(v, { depth: r * 0.26, bevelEnabled: true, bevelSize: r * 0.05, bevelThickness: r * 0.05, bevelSegments: 2, curveSegments: 24 }); };

  // gevels voor en achter, met een reusachtig open boograam
  for (const k of [-1, 1]) {
    const v = new T.Shape(); v.moveTo(-BR - 2, -1.2); v.lineTo(-BR - 2, HO + 1.5); v.quadraticCurveTo(-BR + 2, HO + 3, -7.5, HO + 8.5); v.quadraticCurveTo(-3.5, HO + 11, 0, HO + 15.5); v.quadraticCurveTo(3.5, HO + 11, 7.5, HO + 8.5); v.quadraticCurveTo(BR - 2, HO + 3, BR + 2, HO + 1.5); v.lineTo(BR + 2, -1.2); v.closePath(); v.holes.push(boog(new T.Path(), PO, -1, PH));
    zet(M.muur, plaat(v, 1.6), k * HL - 0.8, 0, 0, 0, Math.PI / 2);
    // witte lijst rond de poort en langs de geveltop
    const l = boog(new T.Shape(), PO + 1.15, -1.2, PH); l.holes.push(boog(new T.Path(), PO - 0.12, -1, PH)); zet(M.lijst, plaat(l, 0.7), k * HL + (k > 0 ? 0.55 : -1.25), 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI; zet(M.goud, new T.IcosahedronGeometry(0.42, 1), k * (HL + 1.35), PH + Math.sin(a) * (PO + 0.55), Math.cos(a) * (PO + 0.55)); }
    zet(M.goud, hoefijzer(2.5), k * (HL + 1), HO + 5.2, 0, 0, k * Math.PI / 2, Math.PI);
    // gevel: sierband, ramen, bloembakken en lange regenboogvaandels
    const bx = k * (HL + 0.95); doos(M.lijst, bx, HO + 0.9, 0, 0.5, 0.6, BR * 2 + 4); const kant = k > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (const z of [-5.6, 5.6]) { zet(M.raam, new T.ShapeGeometry(boog(new T.Shape(), 0.95, 0, 2.2)), bx + k * 0.05, HO + 2.6, z, 0, kant); const r = boog(new T.Shape(), 1.3, -0.3, 2.2); r.holes.push(boog(new T.Path(), 0.93, 0, 2.2)); zet(M.lijst, plaat(r, 0.35), k > 0 ? bx : bx, HO + 2.6, z, 0, kant); }
    for (const z of [-10.9, 10.9]) { zet(M.raam, new T.ShapeGeometry(boog(new T.Shape(), 0.8, 0, 2.4)), bx + k * 0.05, 2.6, z, 0, kant); const r = boog(new T.Shape(), 1.15, -0.3, 2.4); r.holes.push(boog(new T.Path(), 0.78, 0, 2.4)); zet(M.lijst, plaat(r, 0.35), bx, 2.6, z, 0, kant); doos(M.goud, bx + k * 0.35, 2.05, z, 0.8, 0.55, 2.4); for (let i = 0; i < 6; i++) zet(VAAN[(i * 3 + (z > 0 ? 1 : 0)) % 7], new T.IcosahedronGeometry(0.3, 1), bx + k * 0.35, 2.5, z - 1 + i * 0.4); }
    [-11.4, -9.9, 9.9, 11.4].forEach((z, i) => { const v = new T.Shape(); v.moveTo(-0.55, 0); v.lineTo(0.55, 0); v.lineTo(0.55, -6); v.lineTo(0, -6.8); v.lineTo(-0.55, -6); v.closePath(); zet(VAAN[[0, 2, 4, 6][i]], new T.ShapeGeometry(v), bx + k * 0.12, HO + 0.4, z, 0, kant); });
    // de open vensters: twee hoge halve bogen van glas die naar buiten zijn gedraaid
    for (const z of [-1, 1]) {
      const h = new T.Shape(); h.moveTo(0, -0.6); h.lineTo(PO - 0.3, -0.6); h.lineTo(PO - 0.3, PH + PO - 0.4); h.absarc(PO - 0.3, PH, PO - 0.4, Math.PI / 2, Math.PI, false); h.closePath();
      const g = h.clone(); const r = new T.Path(); r.moveTo(0.55, 0); r.lineTo(PO - 0.8, 0); r.lineTo(PO - 0.8, PH + PO - 1); r.absarc(PO - 0.3, PH, PO - 1, Math.PI / 2 + 0.07, Math.PI - 0.06, false); r.closePath(); h.holes.push(r);
      const ry = k > 0 ? (z > 0 ? -0.42 : 0.42) : (z > 0 ? Math.PI + 0.42 : Math.PI - 0.42), px = k * (HL + 1), pz = z * (PO + 0.5);
      zet(M.goud, plaat(h, 0.32), px, 0, pz, 0, ry); zet(M.glas, new T.ShapeGeometry(g, 16), px + Math.sin(ry) * 0.16, 0, pz + Math.cos(ry) * 0.16, 0, ry);
      for (const y of [2.6, 5.6, 8.6]) { const c = Math.cos(ry), s = -Math.sin(ry), m = PO / 2; zet(M.goud, new T.BoxGeometry(PO - 0.9, 0.2, 0.3), px + c * m, y, pz + s * m, 0, ry); }
    }
  }
  // zijmuren met hoge open ramen waar je het landschap door ziet
  const wand = new T.Shape(); wand.moveTo(-HL, -1.2); wand.lineTo(HL, -1.2); wand.lineTo(HL, HO); wand.lineTo(-HL, HO); wand.closePath(); const RX = [-17, -8.5, 0, 8.5, 17]; for (const x of RX) wand.holes.push(boog(new T.Path(), 2.5, 2.4, 9.4, x));
  for (const k of [-1, 1]) {
    zet(M.muur, plaat(wand, 1.3), 0, 0, k > 0 ? BR : -BR - 1.3); doos(M.lijst, 0, HO + 0.35, k * (BR + 0.65), LANG + 1, 0.9, 2.3); doos(M.lijst, 0, 1.7, k * (BR + 0.1), LANG - 2, 0.35, 0.5);
    for (const x of RX) { const l = boog(new T.Shape(), 3, 2.1, 9.4); l.holes.push(boog(new T.Path(), 2.4, 2.55, 9.4)); zet(M.lijst, plaat(l, 1.9), x, 0, k > 0 ? BR - 0.3 : -BR - 1.6); }
    for (const x of [-21.5, -12.75, -4.25, 4.25, 12.75, 21.5]) { zet(M.lijst, new T.CylinderGeometry(0.55, 0.65, HO - 0.6, 12), x, HO / 2 - 0.6, k * (BR - 0.75)); zet(M.goud, new T.CylinderGeometry(0.95, 0.6, 0.8, 12), x, HO - 1.1, k * (BR - 0.75)); }
    // regenboogvaandels tussen de ramen
    [-12.75, -4.25, 4.25, 12.75].forEach((x, i) => { const v = new T.Shape(); v.moveTo(-0.85, 0); v.lineTo(0.85, 0); v.lineTo(0.85, -5.4); v.lineTo(0, -6.3); v.lineTo(-0.85, -5.4); v.closePath(); zet(VAAN[(i * 2 + (k > 0 ? 1 : 0)) % 7], new T.ShapeGeometry(v), x, HO - 2, k * (BR - 1.55), 0, k > 0 ? Math.PI : 0); });
  }
  // dak: gouden spanten met glas ertussen, zodat het binnen licht blijft
  const RY = HO + 0.8, DH = 9.5, dakp = a => [Math.cos(a) * (BR + 1), RY + Math.sin(a) * DH];
  for (let i = 0; i <= 8; i++) { const c = new T.CatmullRomCurve3(Array.from({ length: 15 }, (_, j) => { const [z, y] = dakp(j / 14 * Math.PI); return new T.Vector3(0, y, z); })); zet(i % 4 ? M.goud : M.lijst, new T.TubeGeometry(c, 22, i % 4 ? 0.24 : 0.5, 6), -HL + 1 + i * (LANG - 2) / 8); }
  for (const a of [0.55, 1.05, Math.PI / 2, 2.09, 2.59]) { const [z, y] = dakp(a); doos(M.goud, 0, y, z, LANG - 1, 0.3, 0.3); }
  { const p = [], n = 18; for (let j = 0; j < n; j++) { const [z0, y0] = dakp(j / n * Math.PI), [z1, y1] = dakp((j + 1) / n * Math.PI); p.push(-HL, y0, z0, HL, y0, z0, -HL, y1, z1, HL, y0, z0, HL, y1, z1, -HL, y1, z1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); zet(M.glas, g); }
  // tegelvloer
  for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) doos((i + j) % 2 ? M.vloerA : M.vloerB, -HL + 1.5 + i * 3, -1.05, -10.5 + j * 3, 3, 0.3, 3);
  // kroonluchters
  for (const x of [-15, 0, 15]) { zet(M.goud, new T.TorusGeometry(2.6, 0.17, 8, 28), x, HO - 1.2, 0, Math.PI / 2); zet(M.goud, new T.TorusGeometry(1.5, 0.13, 8, 22), x, HO + 0.2, 0, Math.PI / 2); zet(M.goud, new T.CylinderGeometry(0.07, 0.07, 9, 6), x, HO + 4.6, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; zet(M.licht, new T.OctahedronGeometry(0.36).scale(0.8, 1.5, 0.8), x + Math.cos(a) * 2.6, HO - 1.7, Math.sin(a) * 2.6); } }

  // torens met spitse daken
  const toren = (x, z, r, h, dak, vlag, y0 = -1.2) => {
    zet(M.muur, new T.CylinderGeometry(r, r * 1.08, h - y0, 20), x, (h + y0) / 2, z); zet(M.lijst, new T.CylinderGeometry(r * 1.32, r * 1.02, 1.5, 20), x, h + 0.2, z); zet(M.lijst, new T.TorusGeometry(r * 1.06, 0.24, 6, 24), x, h * 0.55, z, Math.PI / 2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; doos(M.lijst, x + Math.cos(a) * r * 1.22, h + 1.5, z + Math.sin(a) * r * 1.22, 0.62, 1.1, 0.62, -a); }
    zet(M.dak, kegelPan(new T.ConeGeometry(r * 1.14, dak, 20), r * 1.14, dak), x, h + 0.9 + dak / 2, z); zet(M.dak, kegelPan(new T.CylinderGeometry(r * 1.13, r * 1.42, 0.9, 20), r * 1.3, 1.1), x, h + 1.2, z); zet(M.goud, new T.SphereGeometry(0.42, 12, 8), x, h + dak + 1.1, z); zet(M.goud, new T.CylinderGeometry(0.06, 0.06, 3, 5), x, h + dak + 2.6, z);
    const v = new T.Shape(); v.moveTo(0, 0); v.lineTo(-2.6, -0.65); v.lineTo(0, -1.3); v.closePath(); zet(VAAN[vlag], new T.ShapeGeometry(v), x, h + dak + 4, z, 0, 0.5);
    for (const [hh, a] of [[0.78, 0], [0.78, 2.1], [0.78, 4.2], [0.36, 1.05], [0.36, 3.14], [0.36, 5.2]]) zet(M.raam, new T.CapsuleGeometry(0.5, 1.5, 4, 10), x + Math.cos(a) * r * 1.01, h * hh, z + Math.sin(a) * r * 1.01, 0, -a, 0, [0.35, 1, 1]);
  };
  [[-HL, -BR - 4.2, 3.4, 27, 12, 0], [-HL, BR + 4.2, 3.4, 23, 11, 2], [HL, -BR - 4.2, 3.4, 23, 11, 4], [HL, BR + 4.2, 3.4, 27, 12, 6], [10, -BR - 11.5, 4.3, 33, 15, 5], [-7, BR + 13, 2.7, 17, 8, 1], [-19, BR + 13, 2.9, 22, 9, 3]].forEach(t => toren(...t));
  // zijvleugels
  for (const [x, z, a, b, h] of [[13, -BR - 6.4, 15, 10, 12], [-13, BR + 7, 15, 11, 10]]) {
    doos(M.muur, x, (h - 1.2) / 2, z, a, h + 1.2, b); doos(M.lijst, x, h + 0.2, z, a + 1.2, 0.7, b + 1.2);
    const d = new T.Shape(); d.moveTo(-b / 2 - 0.7, 0); d.quadraticCurveTo(-b * 0.18, 2.2, 0, 6.2); d.quadraticCurveTo(b * 0.18, 2.2, b / 2 + 0.7, 0); d.closePath(); zet(M.dak, zadelPan(plaat(d, a + 1)), x - (a + 1) / 2, h + 0.5, z, 0, Math.PI / 2); doos(M.goud, x, h + 6.7, z, a + 1.2, 0.3, 0.3);
    const k = Math.sign(z); for (let i = 0; i < 3; i++) for (const y of h > 11 ? [2.8, 7.6] : [4.6]) { const rx = x - a / 2 + (i + 0.5) * a / 3, v = boog(new T.Shape(), 0.95, 0, 2); zet(M.raam, new T.ShapeGeometry(v), rx, y, z + k * (b / 2 + 0.06), 0, k > 0 ? 0 : Math.PI); const l = boog(new T.Shape(), 1.25, -0.25, 2); l.holes.push(boog(new T.Path(), 0.93, 0, 2)); zet(M.lijst, plaat(l, 0.3), rx, y, z + k * (b / 2) - (k > 0 ? 0 : 0.3)); }
  }
  // sokkel tot in de grond
  const voet = (diep, mat) => { doos(mat, 0, -1.2 - diep / 2, 0, LANG + 3, diep, BR * 2 + 5); doos(mat, 13, -1.2 - diep / 2, -BR - 6.4, 17, diep, 12); doos(mat, -13, -1.2 - diep / 2, BR + 7, 17, diep, 13); for (const [x, z, r] of [[-HL, -BR - 4.2, 4], [-HL, BR + 4.2, 4], [HL, -BR - 4.2, 4], [HL, BR + 4.2, 4], [10, -BR - 11.5, 5], [-7, BR + 13, 3.2], [-19, BR + 13, 3.4]]) zet(mat, new T.CylinderGeometry(r, r * 1.1, diep, 18), x, -1.2 - diep / 2, z); };
  const klaar = () => { const g = new T.Group(); for (const [m, l] of bak) g.add(new T.Mesh(mergeGeometries(l), m)); bak.clear(); return g; };
  const huis = klaar(); huis.children.forEach(m => { m.receiveShadow = true; if (m.material === M.glas) m.renderOrder = 2; });
  voet(22, M.steen); const opGrond = klaar();
  // in de regenboogwereld zweeft het kasteel op zijn eigen eiland
  voet(1.6, M.steen); zet(M.gras, new T.CylinderGeometry(39, 37, 2.6, 26), 0, -3.6, 0); zet(M.rots, new T.ConeGeometry(37, 44, 13, 3).rotateX(Math.PI), 0, -26.5, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; zet(M.rots, new T.ConeGeometry(7 + (i % 3) * 3, 20 + (i % 4) * 6, 7).rotateX(Math.PI), Math.cos(a) * 21, -15.2 - (i % 4) * 3, Math.sin(a) * 21); }
  const eiland = klaar();
  const G = new T.Group(); G.add(huis, opGrond, eiland); G.zet = (p, hoek, groen) => { G.position.copy(p); G.rotation.set(0, hoek, 0); opGrond.visible = groen; eiland.visible = !groen; }; return G;
}
