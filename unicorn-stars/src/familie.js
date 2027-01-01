// Alles wat persoonlijk is, staat hier en nergens anders. De algemene versie gebruikt in de plaats daarvan algemeen/familie.js.
export const FAMILIE = true, OPSLAG = 'unicorn-stars-v1', POORTWOORD = 'JONAS', POORTRAND = 'ABCJOR';
// Wie speelt bepaalt welke mensen en namen je krijgt, in welke taal de dingen zijn, en hoe moeilijk het is (overgenomen uit Letterhelden).
export const MENSEN = ['jonas Jonas', 'bompa Bompa', 'omi Omi', 'mama Mama', 'papa Papa', 'otis Otis', 'ruben Ruben', 'opi Opi', 'jader Jader', 'mateo Mateo', 'meetje Meetje', 'nonkel-thomas Nonkel Thomas', 'sam Sam', 'auntie-sarah Auntie Sarah', 'peter Peter', 'peetje-pieter Peetje Pieter', 'peetje-ash Peetje Ash', 'mutti Mutti', 'tio-johan Tio Johan', 'frieda Frieda', 'meetje-ellen Meetje Ellen'].map(r => { const i = r.indexOf(' '); return [r.slice(0, i), r.slice(i + 1)]; });
const LATIJN = { weg: ['meetje-ellen', 'frieda', 'sam', 'nonkel-thomas', 'peetje-pieter', 'peetje-ash'], naam: { 'tio-johan': 'Papa', meetje: 'Mama', mama: 'Meetje Elien', papa: 'Peetje Frans' } };
export const SPELERS = [
  { id: 'jonas', naam: 'Jonas', taal: 0, moeilijk: true, papa: true }, { id: 'ruben', naam: 'Ruben', taal: 0, papa: true }, { id: 'otis', naam: 'Otis', taal: 0, papa: true },
  { id: 'sam', naam: 'Sam', taal: 1, moeilijk: true, weg: ['tio-johan', 'jader', 'mateo', 'peetje-pieter', 'peetje-ash', 'meetje', 'omi', 'opi', 'meetje-ellen'], anders: { 'auntie-sarah': 'Mama', 'nonkel-thomas': 'Papa', papa: 'Nonkel Frans', mama: 'Tante Elien' } },
  { id: 'jader', naam: 'Jader', taal: 2, moeilijk: true, weg: LATIJN.weg, anders: LATIJN.naam }, { id: 'mateo', naam: 'Mateo', taal: 2, moeilijk: true, weg: LATIJN.weg, anders: LATIJN.naam },
];
// Op het plein klinkt het lied van wie er speelt: de laatste keuze bij Letters, en anders de naam van de ruiter. Zonder eigen lied: het lied met de drie namen.
const LIED = { sam: 'lied-sam', jader: 'lied-jader-mateo', mateo: 'lied-jader-mateo' };
export const naamlied = (naam, keuze) => { const n = naam.trim().toLowerCase().replace('matteo', 'mateo').split(/[\s&+,]+/); return LIED[keuze || n.find(k => LIED[k])] || 'menu'; };
// het gezicht dat tips geeft en meeleeft, en de stem
export const GEZICHT = soort => `letters/avatar-${soort}.webp`, STEM = true, stemNr = id => id && !SPELERS.find(s => s.id === id)?.papa ? 5 : 8;
