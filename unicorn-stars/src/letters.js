// Letters: je ziet een plaatje en rijdt letter per letter door de juiste poort tot het woord er staat.
import { LEN, inZone } from './track.js';
import { poorten, hussel, BAAN } from './tafels.js';
import { MENSEN as F, SPELERS } from './familie.js';
export { SPELERS };
const D = 'Hond|Dog|Perro|🐕,Kat|Cat|Gato|🐈,Vis|Fish|Pez|🐟,Koe|Cow|Vaca|🐄,Paard|Horse|Caballo|🐎,Schaap|Sheep|Oveja|🐑,Aap|Monkey|Mono|🐒,Beer|Bear|Oso|🐻,Kikker|Frog|Rana|🐸,Stoel|Chair|Silla|🪑,Bed|Bed|Cama|🛏️,Lamp|Lamp|Lámpara|💡,Klok|Clock|Reloj|🕰️,Boek|Book|Libro|📕,Sleutel|Key|Llave|🔑,Emmer|Bucket|Cubo|🪣,Kaars|Candle|Vela|🕯️,Appel|Apple|Manzana|🍎,Banaan|Banana|Plátano|🍌,Peer|Pear|Pera|🍐,Brood|Bread|Pan|🍞,Kaas|Cheese|Queso|🧀,Melk|Milk|Leche|🥛,Wortel|Carrot|Zanahoria|🥕,Ei|Egg|Huevo|🥚,Boom|Tree|Árbol|🌳,Bloem|Flower|Flor|🌼,Zon|Sun|Sol|☀️,Wolk|Cloud|Nube|☁️,Huis|House|Casa|🏠,Boot|Boat|Barco|⛵,Fiets|Bicycle|Bicicleta|🚲,Auto|Car|Coche|🚗,Schoen|Shoe|Zapato|👟,Jas|Coat|Chaqueta|🧥,Hand|Hand|Mano|✋,Leeuw|Lion|León|🦁,Tijger|Tiger|Tigre|🐅,Uil|Owl|Búho|🦉,Eend|Duck|Pato|🦆,Kip|Hen|Gallina|🐔,Varken|Pig|Cerdo|🐖,Muis|Mouse|Ratón|🐁,Slak|Snail|Caracol|🐌,Bij|Bee|Abeja|🐝,Spin|Spider|Araña|🕷️,Slang|Snake|Serpiente|🐍,Vos|Fox|Zorro|🦊,Egel|Hedgehog|Erizo|🦔,Pinguïn|Penguin|Pingüino|🐧,Walvis|Whale|Ballena|🐋,Draak|Dragon|Dragón|🐉,Citroen|Lemon|Limón|🍋,Kers|Cherry|Cereza|🍒,Druif|Grape|Uva|🍇,Taart|Cake|Tarta|🎂,Koek|Cookie|Galleta|🍪,IJs|Ice|Helado|🍦,Pizza|Pizza|Pizza|🍕,Maan|Moon|Luna|🌙,Ster|Star|Estrella|⭐,Regen|Rain|Lluvia|🌧️,Vuur|Fire|Fuego|🔥,Trein|Train|Tren|🚂,Bus|Bus|Bus|🚌,Raket|Rocket|Cohete|🚀,Bal|Ball|Pelota|⚽,Trommel|Drum|Tambor|🥁,Gitaar|Guitar|Guitarra|🎸,Kroon|Crown|Corona|👑,Hoed|Hat|Sombrero|🎩,Sok|Sock|Calcetín|🧦,Bril|Glasses|Gafas|👓,Tand|Tooth|Diente|🦷,Neus|Nose|Nariz|👃,Oor|Ear|Oreja|👂,Kasteel|Castle|Castillo|🏰,Robot|Robot|Robot|🤖'.split(',').map(r => r.split('|'));
// hoofdletters zonder accenten, behalve de Spaanse Ñ
const kaal = t => t.toUpperCase().replace(/[^Ñ]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const maak = (id, naam, o) => ({ id, naam, ...o, letters: [...kaal(naam).replace(/ /g, '')], delen: kaal(naam).split(' ') });
export const mensen = s => F.filter(([id]) => !s.weg?.includes(id)).map(([id, n]) => maak(id, s.anders?.[id] || n, { foto: `letters/${id}.jpg` }));
export const dingen = s => D.map(r => maak(r[0], r[s.taal], { emoji: r[3] }));
export const TEGELS = ['#ef5b56', '#f2a71f', '#3fae55', '#2f9ad6', '#8f57d6', '#e0569a'];
// Drie woorden: twee mensen en één dier of ding. Zonder mensen zijn het drie dieren of dingen. Rustig oefenen = kortere woorden.
export function kiesWoorden(s, vorige = []) { const M = mensen(s), O = dingen(s), [van, tot] = s.moeilijk ? [11, 19] : [8, 13]; for (let i = 0; i < 400; i++) { const a = hussel(M), o = hussel(O), l = M.length > 1 ? hussel([a[0], a[1], o[0]]) : o.slice(0, 3), n = l.reduce((t, w) => t + w.letters.length, 0); if (n >= van && n <= tot && l.every(w => s.moeilijk || w.letters.length <= 6) && (i > 200 || !l.some(w => vorige.includes(w.id)))) return l; } return M.length > 1 ? [M[0], M[1]] : hussel(O.filter(w => w.letters.length < 6)).slice(0, 3); }
// Foute letters. Extra uitdaging: één letter die niet in het woord zit. Rustig oefenen: enkel letters uit het woord zelf.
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
