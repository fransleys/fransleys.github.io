// Letters: je ziet een foto uit Letterhelden en rijdt letter per letter door de juiste poort tot het woord er staat.
import { LEN, inZone } from './track.js';
import { poorten, hussel, BAAN } from './tafels.js';
// Wie speelt bepaalt welke mensen en namen je krijgt, in welke taal de dingen zijn, en hoe moeilijk het is (overgenomen uit Letterhelden).
const F = ['jonas Jonas', 'bompa Bompa', 'omi Omi', 'mama Mama', 'papa Papa', 'otis Otis', 'ruben Ruben', 'opi Opi', 'jader Jader', 'mateo Mateo', 'meetje Meetje', 'nonkel-thomas Nonkel Thomas', 'sam Sam', 'auntie-sarah Auntie Sarah', 'peter Peter', 'peetje-pieter Peetje Pieter', 'peetje-ash Peetje Ash', 'mutti Mutti', 'tio-johan Tio Johan', 'frieda Frieda', 'meetje-ellen Meetje Ellen'].map(r => { const i = r.indexOf(' '); return [r.slice(0, i), r.slice(i + 1)]; });
const LATIJN = { weg: ['meetje-ellen', 'frieda', 'sam', 'nonkel-thomas', 'peetje-pieter', 'peetje-ash'], naam: { 'tio-johan': 'Papa', meetje: 'Mama', mama: 'Meetje Elien', papa: 'Peetje Frans' } };
export const SPELERS = [
  { id: 'jonas', naam: 'Jonas', taal: 0, moeilijk: true, papa: true }, { id: 'ruben', naam: 'Ruben', taal: 0, papa: true }, { id: 'otis', naam: 'Otis', taal: 0, papa: true },
  { id: 'sam', naam: 'Sam', taal: 1, moeilijk: true, weg: ['tio-johan', 'jader', 'mateo', 'peetje-pieter', 'peetje-ash', 'meetje', 'omi', 'opi', 'meetje-ellen'], anders: { 'auntie-sarah': 'Mama', 'nonkel-thomas': 'Papa', papa: 'Nonkel Frans', mama: 'Tante Elien' } },
  { id: 'jader', naam: 'Jader', taal: 2, moeilijk: true, weg: LATIJN.weg, anders: LATIJN.naam }, { id: 'mateo', naam: 'Mateo', taal: 2, moeilijk: true, weg: LATIJN.weg, anders: LATIJN.naam },
];
const D = 'Hond|Dog|Perro|🐕,Kat|Cat|Gato|🐈,Vis|Fish|Pez|🐟,Koe|Cow|Vaca|🐄,Paard|Horse|Caballo|🐎,Schaap|Sheep|Oveja|🐑,Aap|Monkey|Mono|🐒,Beer|Bear|Oso|🐻,Kikker|Frog|Rana|🐸,Stoel|Chair|Silla|🪑,Bed|Bed|Cama|🛏️,Lamp|Lamp|Lámpara|💡,Klok|Clock|Reloj|🕰️,Boek|Book|Libro|📕,Sleutel|Key|Llave|🔑,Emmer|Bucket|Cubo|🪣,Kaars|Candle|Vela|🕯️,Appel|Apple|Manzana|🍎,Banaan|Banana|Plátano|🍌,Peer|Pear|Pera|🍐,Brood|Bread|Pan|🍞,Kaas|Cheese|Queso|🧀,Melk|Milk|Leche|🥛,Wortel|Carrot|Zanahoria|🥕,Ei|Egg|Huevo|🥚,Boom|Tree|Árbol|🌳,Bloem|Flower|Flor|🌼,Zon|Sun|Sol|☀️,Wolk|Cloud|Nube|☁️,Huis|House|Casa|🏠,Boot|Boat|Barco|⛵,Fiets|Bicycle|Bicicleta|🚲,Auto|Car|Coche|🚗,Schoen|Shoe|Zapato|👟,Jas|Coat|Chaqueta|🧥,Hand|Hand|Mano|✋'.split(',').map(r => r.split('|'));
const maak = (id, naam, o) => ({ id, naam, ...o, letters: [...naam.toUpperCase().replace(/ /g, '')], delen: naam.toUpperCase().split(' ') });
export const mensen = s => F.filter(([id]) => !s.weg?.includes(id)).map(([id, n]) => maak(id, s.anders?.[id] || n, { foto: `letters/${id}.jpg` }));
export const dingen = s => D.map(r => maak(r[0], r[s.taal], { emoji: r[3] }));
export const TEGELS = ['#ef5b56', '#f2a71f', '#3fae55', '#2f9ad6', '#8f57d6', '#e0569a'];
// Drie woorden: twee mensen en één dier of ding. Rustig oefenen = kortere woorden.
export function kiesWoorden(s, vorige = []) { const M = mensen(s), O = dingen(s), [van, tot] = s.moeilijk ? [11, 19] : [8, 13]; for (let i = 0; i < 400; i++) { const a = hussel(M), l = hussel([a[0], a[1], hussel(O)[0]]), n = l.reduce((t, w) => t + w.letters.length, 0); if (n >= van && n <= tot && l.every(w => s.moeilijk || w.letters.length <= 6) && (i > 200 || !l.some(w => vorige.includes(w.id)))) return l; } return [M[0], M[1]]; }
// Foute letters. Extra uitdaging: één letter die niet in het woord zit. Rustig oefenen: enkel letters uit het woord zelf, zoals in Letterhelden.
export function letterOpties(w, k, moeilijk) { const g = w.letters[k], eigen = l => hussel([...new Set(l.filter(x => x !== g))]), later = eigen(w.letters.slice(k + 1)), al = eigen(w.letters), los = hussel([...'ABDEFGHIJKLMNOPRSTUVWZ'].filter(l => !w.letters.includes(l))); return hussel(moeilijk ? [g, later[0] || los[1], los[0]] : [g, ...[...new Set([...later, ...al, ...los])].slice(0, 2)]); }

export class Letterspel {
  // bij: { woord(woord, aantal letters klaar, soort), ster(n), goed(), fout(), af(woord), klaar(meteen, woorden) }
  constructor(scene, bij) { this.bij = bij; this.sets = [poorten(scene), poorten(scene)]; this.w = 0; this.aan = false; this.vorige = []; }
  begin(speler) { this.speler = speler; this.woorden = kiesWoorden(speler, this.vorige); this.vorige = this.woorden.map(w => w.id); this.aantal = this.woorden.reduce((s, w) => s + w.letters.length, 0); this.i = this.k = this.meteen = this.fout = 0; this.wacht = 0; this.nu = null; this.nieuw = true; this.aan = true; this.sets.forEach(p => { p.g.visible = false; }); this.bij.ster(0); this.bij.woord(this.woorden[0], 0, ''); }
  stop() { this.aan = false; this.nu = null; this.sets.forEach(p => { p.g.visible = false; }); }
  volgende(s, v) {
    const w = this.woorden[this.i]; let z = s + Math.max(34, v * ((this.nieuw ? 5.2 : 3.3 + Math.min(2, this.fout) * 0.7) + (this.speler.moeilijk ? 0 : 1.2))); const q = inZone(z, 12, 12); if (q) z += q.b + 14 - ((z % LEN) + LEN) % LEN; this.nieuw = false;
    this.w ^= 1; const p = this.sets[this.w], op = letterOpties(w, this.k, this.speler.moeilijk); p.zet(z, op, op.map(l => TEGELS[(l.charCodeAt(0) * 5) % 6])); this.nu = { op, g: w.letters[this.k], poort: p }; this.bij.woord(w, this.k, this.fout > 1 ? 'hulp' : '');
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
