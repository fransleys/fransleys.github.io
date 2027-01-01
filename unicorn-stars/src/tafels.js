// Rekentafels: drie poorten over de baan, rijd door het juiste antwoord. Geen tegenstanders, geen klok.
import * as T from 'three';
import { LEN, place, inZone } from './track.js';
export const TAFELS = [1, 2, 3, 4, 5, 6, 7, 10], SOMMEN = 10;
export const BAAN = 3.3; const KLEUR = ['#0fa79c', '#7a4be0', '#e0742a'], GOED = '#2fa84f';
export const hussel = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Foute antwoorden zijn vlakbij: een keer te veel of te weinig, of uit de tafel ernaast.
export function opties(n, t) {
  const g = n * t, ok = v => v > 0 && v !== g, uniek = l => [...new Set(l.filter(ok))], dicht = hussel(uniek([(n + 1) * t, (n - 1) * t, n * (t + 1), n * (t - 1)])), rest = hussel(uniek([g + 1, g + 2, g - 1, g + 10]));
  return hussel([g, ...uniek([...dicht, ...rest]).slice(0, 2)]);
}
// Tien sommen uit de gekozen tafels. Wat nog niet vlot gaat, komt eerst aan bod.
export function kiesSommen(kies, kennis) {
  const pot = []; for (const t of kies) for (let n = 1; n <= 10; n++) pot.push({ n, t, w: Math.min(2, kennis[`${n}x${t}`] || 0) + Math.random() * 1.6 + (n === 1 ? 1 : 0), fout: 0 });
  return hussel(pot.sort((a, b) => a.w - b.w).slice(0, SOMMEN));
}
export const voortgang = (t, kennis) => { let s = 0; for (let n = 1; n <= 10; n++) s += Math.min(2, kennis[`${n}x${t}`] || 0); return s / 20; };

// Een poort met een plaatje (één of twee emoji's, of een cijfer) of met een woord of zin, zo groot als past.
const tekens = t => typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(t)].map(q => q.segment) : Array.from(t.replace(/\ufe0f/g, ''));
function paneel(x, { beeld, tekst }) {
  const kleur = '#5b37a8';
  const schrijf = (t, y, m, k) => { x.font = `800 ${m}px "Baloo 2", system-ui, sans-serif`; x.lineJoin = 'round'; if (k) { x.lineWidth = m * 0.2; x.strokeStyle = k; x.strokeText(t, 161, y); } x.fillStyle = '#fff'; x.fillText(t, 161, y); }; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (beeld) {
    const v = x.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, '#fffdf5'); v.addColorStop(0.8, '#fff3d9'); v.addColorStop(1, '#f3dcae'); x.fillStyle = v; x.fillRect(0, 0, 322, 512);
    if (/^\d+$/.test(beeld)) { schrijf(beeld, 262, beeld.length > 1 ? 230 : 290, kleur); return; } x.fillStyle = '#26105a'; const l = tekens(beeld); l.forEach((e, i) => { const m = l.length > 1 ? 168 : 236; x.font = `${m}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.fillText(e, 161, l.length > 1 ? 168 + i * 188 : 268); }); return;
  }
  const v = x.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, kleur + 'e0'); v.addColorStop(0.75, kleur + 'f2'); v.addColorStop(1, kleur + '66'); x.fillStyle = v; x.fillRect(0, 0, 322, 512);
  const w = tekst.split(' '); let beste = { m: 0 }; for (let n = 1; n <= Math.min(5, w.length); n++) { const r = [], doel = tekst.length / n; let k = ''; for (const q of w) { if (k && (k + ' ' + q).length > doel + 2 && r.length < n - 1) { r.push(k); k = q; } else k = k ? k + ' ' + q : q; } r.push(k); x.font = '800 100px "Baloo 2", system-ui, sans-serif'; const m = Math.min(150, 29000 / Math.max(...r.map(q => x.measureText(q).width)), 370 / (r.length * 0.98)); if (m > beste.m) beste = { m, r }; }
  beste.r.forEach((q, i) => schrijf(q, 276 + (i - (beste.r.length - 1) / 2) * beste.m * 0.98, beste.m, '#26105a'));
}
// Zo'n poortvlak als kant-en-klaar plaatje. Het talenspel maakt ze allemaal voor de start, want tekenen tijdens het rijden geeft een hapering.
export function paneelPlaat(v) { const c = document.createElement('canvas'); c.width = 322; c.height = 512; paneel(c.getContext('2d'), v); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export function poorten(scene) {
  const g = new T.Group(), paal = new T.CylinderGeometry(0.17, 0.24, 3.1, 14).translate(0, 1.55, 0), bol = new T.SphereGeometry(0.34, 18, 12).translate(0, 3.2, 0), boog = new T.TorusGeometry(1.52, 0.17, 12, 28, Math.PI).rotateY(-Math.PI / 2).translate(0, 3.1, 0);
  const goud = new T.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.3, metalness: 0.25, emissive: '#a86400', emissiveIntensity: 0.35 }), wit = new T.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.45 });
  for (const z of [-1.5, -0.5, 0.5, 1.5]) { const a = new T.Mesh(paal, wit), b = new T.Mesh(bol, goud); a.position.z = b.position.z = z * BAAN; a.castShadow = true; g.add(a, b); }
  const v = new T.Shape(); v.moveTo(-1.42, 0.05); v.lineTo(1.42, 0.05); v.lineTo(1.42, 3.1); v.absarc(0, 3.1, 1.42, 0, Math.PI); v.closePath(); const vlak = new T.ShapeGeometry(v, 20), p = vlak.attributes.position, uv = vlak.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.84 + 0.5, p.getY(i) / 4.52); vlak.rotateY(-Math.PI / 2);
  const deuren = [-1, 0, 1].map((z, i) => {
    const b = new T.Mesh(boog, new T.MeshStandardMaterial({ color: KLEUR[i], roughness: 0.35, emissive: KLEUR[i], emissiveIntensity: 0.35 })); b.position.z = z * BAAN; b.castShadow = true;
    const c = document.createElement('canvas'); c.width = 322; c.height = 512; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const d = new T.Mesh(vlak, new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, toneMapped: false, fog: false, depthWrite: false })); d.position.z = z * BAAN; d.renderOrder = 2; g.add(b, d); return { b, d, c, tex };
  });
  g.visible = false; g.userData.poort = 1; scene.add(g);
  const verf = (i, getal, kleur) => { const { c, tex } = deuren[i], x = c.getContext('2d'); x.clearRect(0, 0, 322, 512); const v = x.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, kleur + 'e0'); v.addColorStop(0.75, kleur + 'f2'); v.addColorStop(1, kleur + '66'); x.fillStyle = v; x.fillRect(0, 0, 322, 512); x.font = `800 ${isNaN(getal) ? 330 : getal > 99 ? 178 : 240}px "Baloo 2", system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = '#26105a'; x.strokeText(getal, 161, 262); x.fillStyle = '#fff'; x.fillText(getal, 161, 262); tex.needsUpdate = true; }, boogkleur = (i, k) => { const m = deuren[i].b.material; m.color.set(k); m.emissive.set(k); };
  return { g, s: 0, t: 0, weg: 0, nog: [], zet(s, lijst, kl = KLEUR) { // een getal of letter wordt getekend, één poort per beeld; een plaatje ({ plaat }) is al klaar
      this.s = s; this.t = 0; this.weg = 0; this.nog = []; lijst.forEach((v, i) => { const m = deuren[i].d.material; boogkleur(i, kl[i]); m.opacity = 1; m.color.set('#ffffff'); if (v.plaat) m.map = v.plaat; else { m.map = deuren[i].tex; this.nog.push([i, v, kl[i]]); } }); place(g, s, 0, 0); g.visible = true; },
    toon(i) { boogkleur(i, GOED); deuren[i].d.material.color.set('#8dffa4'); this.weg = 0.001; this.goed = i; },
    tik(dt) { if (!g.visible) return; if (this.nog.length) verf(...this.nog.shift()); this.t += dt; const k = Math.min(1, this.t * 2.6), q = 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2; g.scale.set(1, Math.max(0.01, q), 1); if (this.weg) { this.weg += dt; deuren.forEach(({ d }) => { d.material.opacity = Math.max(0, 1 - this.weg * 3); }); if (this.weg > 1.6) g.visible = false; } } };
}

export class Rekenspel {
  // bij: { som(tekst, soort), goed(som, meteen), fout(som), ster(n), klaar(meteen, lastig) }
  constructor(scene, bij) { this.bij = bij; this.sets = [poorten(scene), poorten(scene)]; this.w = 0; this.aan = false; }
  begin(kies, kennis, tijd) { this.rij = kiesSommen(kies, kennis); this.aantal = this.rij.length; this.kennis = kennis; this.tijd = tijd; this.sterren = 0; this.meteen = 0; this.lastig = new Map(); this.wacht = 0; this.nu = null; this.aan = true; this.sets.forEach(p => { p.g.visible = false; }); this.bij.som('', ''); this.bij.ster(0); }
  stop() { this.aan = false; this.nu = null; this.sets.forEach(p => { p.g.visible = false; }); this.bij.som('', ''); }
  volgende(s, v) {
    const q = this.nu = this.rij.shift(); q.op = opties(q.n, q.t); let z = s + Math.max(48, v * this.tijd); const k = inZone(z, 12, 12); if (k) z += k.b + 14 - ((z % LEN) + LEN) % LEN;
    this.w ^= 1; const p = this.sets[this.w]; p.zet(z, q.op); q.poort = p; this.bij.som(`${q.n} × ${q.t} = ${q.fout > 1 ? q.n * q.t : "?"}`, "");
  }
  // s en d: waar de unicorn is. v: gewone snelheid, om de afstand tot de volgende poort te kiezen.
  stap(dt, s, d, v) {
    this.sets.forEach(p => p.tik(dt)); if (!this.aan) return;
    if (!this.nu) { if ((this.wacht -= dt) <= 0) this.volgende(s, v); return; }
    const q = this.nu, p = q.poort; if (s < p.s) return;
    const i = d < -BAAN / 2 ? 0 : d > BAAN / 2 ? 2 : 1, g = q.n * q.t, id = `${q.n}x${q.t}`, juist = q.op[i] === g; this.nu = null; p.toon(q.op.indexOf(g)); this.bij.som(`${q.n} × ${q.t} = ${g}`, juist ? 'juist' : 'fout');
    if (juist) { const eerste = !q.fout; this.sterren++; if (eerste) { this.meteen++; this.kennis[id] = Math.min(3, (this.kennis[id] || 0) + 1); this.tijd = Math.max(4.6, this.tijd * 0.975); } this.wacht = 0.8; this.bij.ster(this.sterren); this.bij.goed(q, eerste); if (!this.rij.length) { this.aan = false; this.bij.klaar(this.meteen, [...this.lastig.values()]); } }
    else { q.fout++; this.kennis[id] = 0; this.lastig.set(id, `${q.n} × ${q.t} = ${g}`); this.tijd = Math.min(9, this.tijd + 0.6); this.wacht = 2.1; this.rij.splice(Math.min(2, this.rij.length), 0, q); this.bij.fout(q); }
  }
}
