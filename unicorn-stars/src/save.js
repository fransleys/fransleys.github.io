import { OPSLAG } from './familie.js';
// Voortgang: bewaard op het toestel, en als de pagina online staat ook bij de pagina zelf.
export const MAX_LEVEL = 14;
export const SKINS = [
  { id: 'violet', naam: 'Violet', hue: 0 },
  { id: 'zee', naam: 'Zee', hue: -1.25 },
  { id: 'kers', naam: 'Kers', hue: 1.35 },
  { id: 'bos', naam: 'Bos', hue: -2.2 },
  { id: 'zon', naam: 'Zon', hue: 2.35 },
  { id: 'nacht', naam: 'Nacht', hue: -0.5 },
];
export const RUITERS = [{ id: 'ridder', naam: 'Ridder' }, { id: 'ninja', naam: 'Ninja' }, { id: 'astronaut', naam: 'Astronaut' }, { id: 'piraat', naam: 'Piraat' }];
export const UNICORNS = [{ id: 'telekinese', naam: 'Telekinese', basis: [116, 70, 214] }, { id: 'aarde', naam: 'Aarde', basis: [168, 88, 42] }, { id: 'licht', naam: 'Licht', basis: [250, 176, 88] }, { id: 'teleport', naam: 'Teleport', basis: [150, 60, 170] }, { id: 'ijs', naam: 'IJs', basis: [150, 214, 245] }, { id: 'vuur', naam: 'Vuur', basis: [70, 40, 36] }];
// Een nieuwe speler kiest één unicorn en één ruiter uit allemaal. De rest gaat op slot en komt uit de box.
export const STARTERS = RUITERS.map(r => r.id);
const KEY = OPSLAG;
const start = () => ({ v: 2, rev: 0, gekozen: false, unicorns: [], geopend: 0, uniBij: 0, droog: false, naam: '', ruiterNaam: '', teken: {}, unicorn: 'telekinese', ruiter: '', ruiters: [], skin: 'violet', skins: ['violet'], punten: 0, levels: {}, gespeeld: 0, telt: {}, inBox: 0, boxen: 0, zeges: 0, druk: -0.02, geluid: true, banen: [], baan: -1, wereld: 'regenboog', speler: '', taal: '', gekeken: false, hulp: false, stuurUitleg: 0, voetdruk: -0.4, voetbal: 0, sluipdruk: -0.7, sluip: 0, kisten: null, kistUitleg: 0, talen: { ken: 0, leer: 1, lezen: true, kennis: {} }, tafels: { kies: [2, 5, 10], kennis: {}, tijd: 6.5 } });
export const state = start();
// Elke unicorn heeft zijn eigen level. state.level is altijd dat van de unicorn waar je nu mee speelt.
export const levelVan = id => Math.max(1, Math.min(MAX_LEVEL, state.levels[id] || 1));
Object.defineProperty(state, 'level', { get: () => levelVan(state.unicorn), set: l => { state.levels[state.unicorn] = l; }, enumerable: false });
function laad(oud) {
  const { level, ...rest } = oud; Object.assign(state, start(), rest); state.levels = { ...rest.levels };
  bijwerken();
  // Voortgang van toen het level nog voor alle unicorns samen gold: het gaat naar de telekinese-unicorn, of naar de eerste als je die niet hebt. De andere beginnen op 1.
  if (!rest.levels && level > 1) state.levels[!state.unicorns.length || state.unicorns.includes('telekinese') ? 'telekinese' : state.unicorns[0]] = level;
  return !rest.levels;
}
// Voortgang van voor de sloten: namen, punten, level en tekeningen blijven, unicorn en ruiter kies je opnieuw.
function bijwerken() {
  if (state.v >= 2) return;
  Object.assign(state, { v: 2, gekozen: false, unicorns: [], ruiters: [], skins: ['violet'], skin: 'violet', geopend: 0, droog: false });
  if (!STARTERS.includes(state.ruiter)) state.ruiter = '';
}
export const openUnicorn = id => state.gekozen ? state.unicorns.includes(id) : true;
export const openRuiter = id => state.gekozen ? state.ruiters.includes(id) : STARTERS.includes(id);
export function kiesStart() {
  if (state.gekozen) return;
  state.ruiter ||= STARTERS[0]; state.gekozen = true; state.unicorns = [state.unicorn]; state.ruiters = [state.ruiter];
}
try {
  const tekst = localStorage.getItem(KEY);
  if (tekst && laad(JSON.parse(tekst))) { localStorage.setItem(KEY + '-reserve', tekst); localStorage.setItem(KEY, JSON.stringify(state)); }
} catch { /* geen opslag */ }
let doc = null, busy = false, again = false;
export function save() {
  state.rev++;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* geen opslag */ }
  push();
}
async function push() {
  if (!doc) return;
  if (busy) { again = true; return; }
  busy = true;
  try { await doc.set(JSON.parse(JSON.stringify(state))); } catch { /* blijft op het toestel staan */ }
  busy = false;
  if (again) { again = false; push(); }
}
export async function sync(onChange) {
  try {
    const db = await window.claude?.use?.('db');
    if (!db) return;
    const d = db.doc('save/speler'), snap = await d.get();
    if (snap.exists && (snap.data().rev || 0) > state.rev) {
      laad(JSON.parse(JSON.stringify(snap.data())));
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* */ }
      onChange();
    }
    if (snap.metadata?.fromCache) return;
    doc = d;
    if (!snap.exists ? state.rev > 0 : state.rev > (snap.data().rev || 0)) push();
  } catch { /* alleen op het toestel */ }
}
export const upgradeKost = l => 20 + 15 * (l - 1);
export function upgrade() {
  const k = upgradeKost(state.level);
  if (state.level >= MAX_LEVEL || state.punten < k) return false;
  state.punten -= k; state.level++; save(); return true;
}
// Afwisselen loont: elk soort spel telt twee keer per box. Daarna levert het pas weer iets op als de box vol is, dus je hebt minstens drie soorten nodig.
// De drie races (regenboog, weide, eigen parcours) zijn samen één soort.
export const PER_BOX = 2, soortVan = id => ({ regenboog: 'race', wei: 'race', parcours: 'race' })[id] || id, teltNog = id => Math.max(0, PER_BOX - (state.telt[soortVan(id)] || 0));
function spelKlaar(p, soort) {
  state.gespeeld++; if (!teltNog(soort)) return 0;
  state.telt[soort] = (state.telt[soort] || 0) + 1; state.punten += p; state.inBox++; if (state.inBox >= 5) { state.inBox -= 5; state.boxen++; state.telt = {}; } return p;
}
// Rekentafels tellen even goed mee als een race: 14 punten, 1 extra per som die meteen juist was, en 6 extra voor alles juist.
export function oefenKlaar(meteen, aantal, tijd, soort) { let p = 14 + Math.round(10 * meteen / aantal) + (meteen === aantal ? 6 : 0); if (tijd) state.tafels.tijd = tijd; p = spelKlaar(p, soort); save(); return p; }
// Voetbal: winnen telt zoals een eerste plaats, en elk doelpunt geeft 2 punten extra. De tegenstander past zich aan.
export function voetbalKlaar(voor, tegen) {
  const p = spelKlaar((voor > tegen ? 26 : 14) + Math.min(5, voor) * 2, 'voetbal'); if (voor > tegen) state.zeges++;
  state.voetdruk = Math.max(-1, Math.min(1, state.voetdruk + (voor > tegen ? 0.1 + 0.03 * (voor - tegen) : -0.2 - 0.03 * (tegen - voor)))); save(); return p;
}
// Kisten: na elk spelletje staan er negen gevulde. Vijf op het plein en de laan, twee op wisselende plekken in het kasteel, en de twee grote van het kasteel zelf.
// Drie zijn leeg, maar nooit allebei de grote. Een is een mooie vondst.
const KISTVERSIE = 2;
export function kisten(plein, kasteel, vast) {
  if (state.kisten?.nr === state.gespeeld && state.kisten.v === KISTVERSIE) return state.kisten.l; const hus = n => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]), klein = () => 2 + Math.floor(Math.random() * 2), n = 7 + vast, w = [0, 0, 0, 8 + Math.floor(Math.random() * 3), ...Array.from({ length: n - 4 }, klein)], h = hus(n), v = h.map(i => w[i]);
  if (!v[n - 1] && !v[n - 2]) { const r = v.findIndex((x, i) => x && i < 7); [v[r], v[n - 1]] = [v[n - 1], v[r]]; }
  const oud = new Set(state.kisten?.v === KISTVERSIE ? state.kisten.l.map(k => k[0]) : []), vers = l => l.sort((a, b) => oud.has(a) - oud.has(b)), p = [...vers(hus(plein)).slice(0, 5), ...vers(hus(kasteel).map(i => plein + i)).slice(0, 2), ...Array.from({ length: vast }, (_, i) => plein + kasteel + i)]; state.kisten = { v: KISTVERSIE, nr: state.gespeeld, l: p.map((q, i) => [q, v[i], 0]) }; save(); return state.kisten.l;
}
export function kistOpen(i) { const k = state.kisten.l[i]; if (!k || k[2]) return; k[2] = 1; state.punten += k[1]; save(); }
// Ontsnappen: 16 punten, 4 per babyunicorn die meekomt, 4 als je nooit gepakt bent en 2 als je op tijd door de poort bent. De wachters passen zich aan.
export function sluipKlaar(p0, gepakt, baby) {
  const p = spelKlaar(p0, 'ontsnappen'); state.sluip++; state.sluipdruk = Math.max(-1, Math.min(1, state.sluipdruk + (gepakt === 0 ? 0.14 : gepakt < 3 ? 0.05 : gepakt < 5 ? -0.05 : -0.16) + 0.02 * baby)); save(); return p;
}
// Na elke race: punten erbij. Na 5 spelletjes ligt er een box klaar.
export function raceKlaar(plaats, kristallen, hulp = false) {
  const vol = [30, 22, 16, 12][plaats - 1] + Math.floor(kristallen / 12), p = spelKlaar(hulp ? Math.ceil(vol / 2) : vol, 'race');   // met stuurhulp: halve punten
  if (plaats === 1) state.zeges++;
  // De tegenstanders passen zich aan: iets sneller na winst, iets trager na een 3e of 4e plaats.
  state.druk = Math.max(-0.1, Math.min(0.06, state.druk + [0.01, 0, -0.015, -0.025][plaats - 1]));
  save(); return p;
}
// Box 1: altijd een ruiter. Een nieuwe unicorn is zeldzaam, maar de tweede zit ten laatste in box 3 en de derde in box 8. Licht komt eerst.
// Heb je de eerste drie, dan zit in de volgende box zeker een van de nieuwe (Teleport, IJs, Vuur), en daarna ten laatste om de drie boxen nog een.
// Verder in 3 van de 4 boxen een ruiter of kleur, en nooit twee keer na elkaar alleen punten.
export function openBox() {
  if (!state.boxen) return null;
  state.boxen--; state.geopend++;
  const uit = l => l[Math.floor(Math.random() * l.length)], n = state.geopend, punten = 60 + Math.floor(Math.random() * 61);
  const u = UNICORNS.filter(k => !state.unicorns.includes(k.id)), r = RUITERS.filter(k => !state.ruiters.includes(k.id)), s = SKINS.filter(k => !state.skins.includes(k.id));
  let prijs = null;
  if (n === 1 && r.length) prijs = { soort: 'ruiter', ...uit(r) };
  else if (u.length && (state.unicorns.length < 3 ? n >= 5 * state.unicorns.length - 2 || Math.random() < 0.08 : state.unicorns.length === 3 || n - state.uniBij >= 3 || Math.random() < 0.15)) { prijs = { soort: 'unicorn', ...(u.find(k => k.id === 'licht') || (state.unicorns.length < 3 ? u.find(k => k.id === 'telekinese' || k.id === 'aarde') : null) || uit(u)) }; state.uniBij = n; }
  else if ((r.length || s.length) && (state.droog || Math.random() < 0.75)) prijs = r.length && (!s.length || Math.random() < 0.4) ? { soort: 'ruiter', ...uit(r) } : { soort: 'kleur', ...uit(s) };
  if (prijs) ({ ruiter: state.ruiters, unicorn: state.unicorns, kleur: state.skins })[prijs.soort].push(prijs.id);
  state.droog = !prijs; state.punten += punten; save(); return { punten, prijs };
}
