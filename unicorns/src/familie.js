export const FAMILIE = false, OPSLAG = 'unicorns-v1', POORTWOORD = 'WOORD', POORTRAND = 'ABCXYZ';
export const MENSEN = [];
export const SPELERS = [
  { id: 'rustig', naam: 'Rustig', taal: 0, plaat: 'models/kop-licht.jpg', uitleg: 'Korte woorden, met hulp' },
  { id: 'uitdaging', naam: 'Uitdaging', taal: 0, moeilijk: true, plaat: 'models/kop-vuur.jpg', uitleg: 'Langere woorden, zonder hulp' },
];
const ZOEK = {"7nxdbf": 1, "psm55j": 1, "1vk4cb2": 1, "wi8plj": 2, "1axw5sg": 3, "pd9nkm": 3, "b6qndy": 3}, som = t => { let x = 2166136261; for (const c of t) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
export const naamlied = naam => { for (const n of naam.trim().toLowerCase().split(/[\s&+,]+/)) { const k = ZOEK[som('ster-' + n)]; if (k) return 'verrassing-' + k; } return ''; };
export const GEZICHT = (soort, unicorn) => `models/kop-${unicorn || 'telekinese'}.jpg`, STEM = false, stemNr = () => 1;
