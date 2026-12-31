// Letters: je ziet een foto uit Letterhelden en rijdt letter per letter door de juiste poort tot het woord er staat.
import { LEN, inZone } from './track.js';
import { poorten, hussel, BAAN } from './tafels.js';
const F = ['jonas Jonas', 'bompa Bompa', 'omi Omi', 'mama Mama', 'papa Papa', 'otis Otis', 'ruben Ruben', 'opi Opi', 'jader Jader', 'mateo Mateo', 'meetje Meetje', 'nonkel-thomas Nonkel Thomas', 'sam Sam', 'auntie-sarah Auntie Sarah', 'peter Peter', 'peetje-pieter Peetje Pieter', 'peetje-ash Peetje Ash', 'mutti Mutti', 'tio-johan Tio Johan', 'frieda Frieda', 'meetje-ellen Meetje Ellen'];
const D = 'Hond 🐕,Kat 🐈,Vis 🐟,Koe 🐄,Paard 🐎,Schaap 🐑,Aap 🐒,Beer 🐻,Kikker 🐸,Stoel 🪑,Bed 🛏️,Lamp 💡,Klok 🕰️,Boek 📕,Sleutel 🔑,Emmer 🪣,Kaars 🕯️,Appel 🍎,Banaan 🍌,Peer 🍐,Brood 🍞,Kaas 🧀,Melk 🥛,Wortel 🥕,Ei 🥚,Boom 🌳,Bloem 🌼,Zon ☀️,Wolk ☁️,Huis 🏠,Boot ⛵,Fiets 🚲,Auto 🚗,Schoen 👟,Jas 🧥,Hand ✋';
const maak = (id, naam, o) => ({ id, naam, ...o, letters: [...naam.toUpperCase().replace(/ /g, '')], delen: naam.toUpperCase().split(' ') });
export const FAMILIE = F.map(r => { const i = r.indexOf(' '); return maak(r.slice(0, i), r.slice(i + 1), { foto: `letters/${r.slice(0, i)}.jpg` }); }), DINGEN = D.split(',').map(r => { const [n, e] = r.split(' '); return maak(n, n, { emoji: e }); });
export const TEGELS = ['#ef5b56', '#f2a71f', '#3fae55', '#2f9ad6', '#8f57d6', '#e0569a'];
// Drie woorden: twee mensen en één dier of ding, samen hooguit 17 letters.
export function kiesWoorden(vorige = []) { for (let i = 0; i < 300; i++) { const a = hussel(FAMILIE), l = hussel([a[0], a[1], hussel(DINGEN)[0]]), n = l.reduce((s, w) => s + w.letters.length, 0); if (n >= 11 && n <= 17 && (i > 150 || !l.some(w => vorige.includes(w.id)))) return l; } return hussel(FAMILIE).slice(0, 2); }
// Twee foute letters: liefst een die later in het woord komt, en een die er niet in zit.
export function letterOpties(w, k) { const g = w.letters[k], rest = hussel([...new Set(w.letters.slice(k + 1).filter(l => l !== g))]), los = hussel([...'ABDEFGHIJKLMNOPRSTUVWZ'].filter(l => !w.letters.includes(l))); return hussel([g, rest[0] || los[1], los[0]]); }

export class Letterspel {
  // bij: { woord(woord, aantal letters klaar, soort), ster(n), goed(), fout(), af(woord), klaar(meteen, woorden) }
  constructor(scene, bij) { this.bij = bij; this.sets = [poorten(scene), poorten(scene)]; this.w = 0; this.aan = false; this.vorige = []; }
  begin() { this.woorden = kiesWoorden(this.vorige); this.vorige = this.woorden.map(w => w.id); this.aantal = this.woorden.reduce((s, w) => s + w.letters.length, 0); this.i = this.k = this.meteen = this.fout = 0; this.wacht = 0; this.nu = null; this.nieuw = true; this.aan = true; this.sets.forEach(p => { p.g.visible = false; }); this.bij.ster(0); this.bij.woord(this.woorden[0], 0, ''); }
  stop() { this.aan = false; this.nu = null; this.sets.forEach(p => { p.g.visible = false; }); }
  volgende(s, v) {
    const w = this.woorden[this.i]; let z = s + Math.max(34, v * (this.nieuw ? 5.2 : 3.3 + Math.min(2, this.fout) * 0.7)); const q = inZone(z, 12, 12); if (q) z += q.b + 14 - ((z % LEN) + LEN) % LEN; this.nieuw = false;
    this.w ^= 1; const p = this.sets[this.w], op = letterOpties(w, this.k); p.zet(z, op, op.map(l => TEGELS[(l.charCodeAt(0) * 5) % 6])); this.nu = { op, g: w.letters[this.k], poort: p }; this.bij.woord(w, this.k, this.fout > 1 ? 'hulp' : '');
  }
  stap(dt, s, d, v) {
    this.sets.forEach(p => p.tik(dt)); if (!this.aan) return; if (!this.nu) { if ((this.wacht -= dt) <= 0) this.volgende(s, v); return; }
    const q = this.nu, p = q.poort; if (s < p.s) return; const i = d < -BAAN / 2 ? 0 : d > BAAN / 2 ? 2 : 1, w = this.woorden[this.i], juist = q.op[i] === q.g; this.nu = null; p.toon(q.op.indexOf(q.g), q.g);
    if (!juist) { this.fout++; this.wacht = 1; this.bij.woord(w, this.k, 'fout'); this.bij.fout(); return; }
    if (!this.fout) this.meteen++; this.fout = 0; this.k++; if (this.k < w.letters.length) { this.wacht = 0.15; this.bij.woord(w, this.k, 'juist'); this.bij.goed(); return; }
    this.bij.woord(w, this.k, 'af'); this.bij.ster(this.i + 1); this.bij.af(w); this.k = 0; this.i++; this.nieuw = true; this.wacht = 2;
    if (this.i >= this.woorden.length) { this.aan = false; this.bij.klaar(this.meteen, this.woorden); } else setTimeout(() => { if (this.aan && this.k === 0) this.bij.woord(this.woorden[this.i], 0, ''); }, 1500);
  }
}
