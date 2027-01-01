// Ontsnappen: de regels van het sluipspel, zonder beeld, zodat ze los te testen zijn. Het beeld zit in sluip.js.
// Je bent te voet, zoekt de sleutel, bevrijdt je unicorn en rijdt de poort uit. Betoverde harnassen lopen rondes met een lantaarn.
export const C = 2, KB = 11, KH = 9, NX = KB * 3 + 1, NZ = KH * 3 + 1;   // vakjes van 2 meter; negen kamers van 10 bij 8 vakjes
export const VLOER = 0, MUUR = 1, HOOI = 2, KRAT = 3, TON = 4, TRALIE = 5, POORT = 6, AARDE = 7;
const DICHT = [0, 1, 0, 1, 1, 1, 1, 1], BLIND = [0, 1, 0, 1, 1, 0, 1, 1], hyp = Math.hypot, klem = (x, a, b) => Math.min(b, Math.max(a, x)), draai = a => Math.atan2(Math.sin(a), Math.cos(a));
export const WACHT = 20, APPELS = 3, ZICHT = 8, HOEK = 0.56;
// kamers: # muur, h hooi, o krat, t ton, 1-4 ronde van een harnas, I plek voor een kooitje of de sleutel
const KAMERS = [
  ['..........', '.1......2.', '..##..##..', '..#h..h#..', '..#hI.h#..', '..##..##..', '.4......3.', '..........'],
  ['hh......hI', 'h..1..2..h', '....##....', '..o.##.o..', '..o.##.o..', '....##....', 'h..4..3..h', 'hh......hh'],
  ['I.........', '.##.12.##.', '.#h....h#.', '..........', '..........', '.#h....h#.', '.##.43.##.', '..........'],
  ['.........I', '.oo.1..oo.', '.hh....hh.', '....tt....', '....tt....', '.hh....hh.', '.oo..2.oo.', '..........'],
  ['hhh.....I.', '#####.1.#.', '......hh..', '.2........', '..........', '..hh...3..', '.#...#####', '.....4.hhh'],
  ['.h......h.', '.1.#..#.2.', '...#hh#...', '..........', '..........', '...#hh#...', '.4.#..#.3.', 'Ih......h.'],
  ['..........', '.t.1..2.t.', '.t.hhhh.t.', '....I.....', '..........', '.t.hhhh.t.', '.t.4..3.t.', '..........'],
  ['I.o....o..', '..o.1..o..', '..ohh..h..', '..........', '..........', '..h..hho..', '..o..2.o..', '..o....o..'],
];
const START = ['hh......hh', 'h........h', '..o....o..', '....P.....', '..........', '..o....o..', 'h........h', 'hh......hh'];
const STAL = ['..........', '.1.#..#.2.', '.h.#UU#.h.', '.h..UU..h.', '..........', '..........', '.4.h..h.3.', '..........'];
const UITGANG = ['..........', '.t......t.', '.t.1..2.t.', '...hhhh...', '...hhhh...', '.t.4..3.t.', '.t......t.', '..........'];
const hussel = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function toeval(zaad) { let z = zaad >>> 0 || 1; return () => { z |= 0; z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Kerker bouwen: negen kamers, verbonden als een doolhof met twee extra doorgangen.
export function maakKerker(r, wachters) {
  const g = new Uint8Array(NX * NZ).fill(MUUR), K = { g, kamers: [], wacht: [], baby: [], sleutel: null, start: null, kooi: null, poort: null };
  const buur = [[1, 0], [-1, 0], [0, 1], [0, -1]], nr = (a, b) => b * 3 + a, binnen = (a, b) => a >= 0 && b >= 0 && a < 3 && b < 3, rand = new Set(), sleutel = (p, q) => p < q ? p * 9 + q : q * 9 + p;
  const gezien = new Set([4]), stapel = [4]; while (stapel.length) { const k = stapel[stapel.length - 1], a = k % 3, b = (k - a) / 3, v = hussel(buur.filter(([x, z]) => binnen(a + x, b + z) && !gezien.has(nr(a + x, b + z))), r)[0]; if (!v) { stapel.pop(); continue; } const m = nr(a + v[0], b + v[1]); gezien.add(m); rand.add(sleutel(k, m)); stapel.push(m); }
  const rest = []; for (let k = 0; k < 9; k++) for (const [x, z] of [[1, 0], [0, 1]]) { const a = k % 3 + x, b = Math.floor(k / 3) + z; if (binnen(a, b) && !rand.has(sleutel(k, nr(a, b)))) rest.push(sleutel(k, nr(a, b))); } hussel(rest, r).slice(0, 2).forEach(s => rand.add(s));
  const naast = k => [...rand].map(s => [Math.floor(s / 9), s % 9]).filter(p => p.includes(k)).map(p => p[0] === k ? p[1] : p[0]), ver = k => { const d = Array(9).fill(99), q = [k]; d[k] = 0; while (q.length) { const c = q.shift(); for (const n of naast(c)) if (d[n] === 99) { d[n] = d[c] + 1; q.push(n); } } return d; };
  // rollen: start aan de rand, uitgang zo ver mogelijk, sleutel en unicorn ertussen
  const af = [...Array(9).keys()].map(ver), buiten = [0, 1, 2, 3, 5, 6, 7, 8]; let top = null; for (let n = 0; n < 60; n++) { const S = buiten[Math.floor(r() * 8)], E = buiten[Math.floor(r() * 8)], [SL, U] = hussel([...Array(9).keys()].filter(k => k !== S && k !== E), r); if (S === E) continue; const l = af[S][SL] + af[SL][U] + af[U][E] + r() * 1.5; if (!top || l > top.l) top = { l, S, E, SL, U }; }
  const { S, E, SL, U } = top, los = hussel([...Array(9).keys()].filter(k => ![S, E, SL, U].includes(k)), r), B = los.slice(0, 3);
  const vorm = hussel(KAMERS.map((_, i) => i), r); let vn = 0;
  for (let k = 0; k < 9; k++) {
    const a = k % 3, b = (k - a) / 3, i0 = a * KB + 1, j0 = b * KH + 1, rol = k === S ? 'start' : k === E ? 'uitgang' : k === U ? 'unicorn' : k === SL ? 'sleutel' : B.includes(k) ? 'baby' : 'gewoon', m = rol === 'start' ? START : rol === 'uitgang' ? UITGANG : rol === 'unicorn' ? STAL : KAMERS[vorm[vn++ % vorm.length]], sx = r() < 0.5, sz = rol !== 'unicorn' && r() < 0.5, punt = {}; let plek = null;
    for (let z = 0; z < 8; z++) for (let x = 0; x < 10; x++) { const c = m[z][x], i = i0 + (sx ? 9 - x : x), j = j0 + (sz ? 7 - z : z), q = { '#': MUUR, h: HOOI, o: KRAT, t: TON }[c] || VLOER; g[j * NX + i] = q; if (c >= '1' && c <= '4') punt[c] = [(i + 0.5) * C, (j + 0.5) * C]; if (c === 'I') plek = [i, j]; if (c === 'P') K.start = [(i + 0.5) * C, (j + 0.5) * C]; if (c === 'U') { g[j * NX + i] = TRALIE; K.kooi ||= [i, j]; K.kooi[0] = Math.min(K.kooi[0], i); K.kooi[1] = Math.min(K.kooi[1], j); } }
    K.kamers.push({ k, rol, i0, j0, x: (i0 + 5) * C, z: (j0 + 4) * C, plek, ronde: Object.keys(punt).sort().map(n => punt[n]) });
  }
  const gat = (p, q) => { const a = p % 3, b = (p - a) / 3; if (q === p + 1) for (const j of [3, 4]) g[(b * KH + 1 + j) * NX + (a + 1) * KB] = VLOER; else for (const i of [4, 5]) g[(b + 1) * KH * NX + a * KB + 1 + i] = VLOER; };
  for (const s of rand) gat(Math.floor(s / 9), s % 9);
  { const e = K.kamers[E], a = E % 3, b = (E - a) / 3, kant = hussel([a === 0 && 'w', a === 2 && 'o', b === 0 && 'n', b === 2 && 'z'].filter(Boolean), r)[0], v = kant === 'w' ? [[0, e.j0 + 3], [0, e.j0 + 4]] : kant === 'o' ? [[NX - 1, e.j0 + 3], [NX - 1, e.j0 + 4]] : kant === 'n' ? [[e.i0 + 4, 0], [e.i0 + 5, 0]] : [[e.i0 + 4, NZ - 1], [e.i0 + 5, NZ - 1]]; for (const [i, j] of v) g[j * NX + i] = POORT; K.poort = { vak: v, kant, x: (v[0][0] + v[1][0] + 1) / 2 * C, z: (v[0][1] + v[1][1] + 1) / 2 * C, dx: { w: -1, o: 1 }[kant] || 0, dz: { n: -1, z: 1 }[kant] || 0 }; }
  const mid = ([i, j]) => ({ x: (i + 0.5) * C, z: (j + 0.5) * C }); K.sleutel = mid(K.kamers[SL].plek); for (const k of B) { const p = K.kamers[k].plek; g[p[1] * NX + p[0]] = TRALIE; K.baby.push({ ...mid(p), vak: p, kamer: k }); }
  K.kooi = { vak: K.kooi, x: (K.kooi[0] + 1) * C, z: (K.kooi[1] + 1) * C }; const orde = [SL, U, ...B, E, ...los.slice(3)]; K.wacht = orde.slice(0, wachters).map(k => ({ kamer: k, ronde: K.kamers[k].ronde })); if (wachters > orde.length) for (const k of orde.slice(0, wachters - orde.length)) if (K.kamers[k].ronde.length > 2) K.wacht.push({ kamer: k, ronde: [...K.kamers[k].ronde].reverse(), half: true });
  K.rol = { S, E, U, SL, B }; K.deur = rand; return K;
}

export class Sluip {
  // o: { zaad, druk (-1 tot 1), soort (kracht), niveau, meld(naam, gegevens) }
  constructor(o) {
    this.r = toeval(o.zaad || Math.floor(Math.random() * 1e9)); this.druk = o.druk || 0; this.soort = o.soort; this.niveau = o.niveau || 1; this.meld = o.meld || (() => {});
    this.K = maakKerker(this.r, Math.round(klem(7 + this.druk * 3, 4, 10))); this.g = this.K.g; this.t = 0; this.fase = 'spel'; this.doel = 'sleutel';
    this.p = { x: this.K.start[0], z: this.K.start[1], vx: 0, vz: 0, yaw: Math.PI, op: false, in: false, veilig: 2, sprint: 0, stil: 0 }; this.terug = { x: this.p.x, z: this.p.z }; this.kamer = this.K.rol.S;
    this.appel = APPELS; this.appelT = 0; this.vlucht = []; this.kracht = 0; this.krachtT = 0; this.spoor = []; this.babys = this.K.baby.map((b, i) => ({ i, thuis: { x: b.x, z: b.z }, vak: b.vak, x: b.x, z: b.z, yaw: 0, v: 0, staat: 'kooi', open: 0 })); this.rij = []; this.open = 0; this.hendel = 0; this.klok = 0; this.gepakt = 0; this.gezien = 0; this.opTijd = true; this.muren = []; this.pad = null; this.padT = 0;
    this.w = this.K.wacht.map((w, i) => { const q = w.ronde, n = w.half ? 1 % q.length : 0; return { i, kamer: w.kamer, ronde: q, n, x: q[n][0], z: q[n][1], yaw: this.r() * 6.28, v: 0, staat: 'rond', wacht: 0.5, m: 0, pad: [], zag: 9, stuk: 0, ijs: 0, blind: 0, zweef: 0, kijk: 0, doel: null }; });
    for (const w of this.w) this._thuis(w);
  }
  vak(x, z) { const i = Math.floor(x / C), j = Math.floor(z / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? MUUR : this.g[j * NX + i]; }
  vrij(x, z) { return !DICHT[this.vak(x, z)]; }
  // rechte lijn: hoe ver kan je kijken, tot hoogstens d
  straal(x, z, dx, dz, d) { let i = Math.floor(x / C), j = Math.floor(z / C); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(C / (dx || 1e-9)), az = Math.abs(C / (dz || 1e-9)); let tx = ((dx > 0 ? (i + 1) * C : i * C) - x) / (dx || 1e-9), tz = ((dz > 0 ? (j + 1) * C : j * C) - z) / (dz || 1e-9), t = 0; for (let n = 0; n < 40; n++) { if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; } if (t >= d) return d; if (i < 0 || j < 0 || i >= NX || j >= NZ || BLIND[this.g[j * NX + i]]) return t; } return d; }
  ziet(a, x, z) { const dx = x - a.x, dz = z - a.z, d = hyp(dx, dz) || 1e-6; return this.straal(a.x, a.z, dx / d, dz / d, d) >= d - 1e-3; }
  // kortste weg over de vakjes; geeft punten terug
  route(x0, z0, x1, z1, max = 2000) {
    const a = Math.floor(z0 / C) * NX + Math.floor(x0 / C); let b = Math.floor(z1 / C) * NX + Math.floor(x1 / C); if (a === b) return [[x1, z1]]; const van = new Int32Array(NX * NZ).fill(-1), q = [b]; van[b] = b; let n = 0, ok = false;
    while (n < q.length && n < max) { const c = q[n++]; if (c === a) { ok = true; break; } const i = c % NX, j = (c - i) / NX; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + x, v = j + z, e = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NZ || van[e] >= 0 || DICHT[this.g[e]] && e !== a) continue; if (x && z && (DICHT[this.g[j * NX + u]] || DICHT[this.g[v * NX + i]])) continue; van[e] = c; q.push(e); } }
    if (!ok) return null; const uit = []; let c = a; while (c !== b) { c = van[c]; uit.push([(c % NX + 0.5) * C, (Math.floor(c / NX) + 0.5) * C]); } if (!DICHT[this.vak(x1, z1)]) uit[uit.length - 1] = [x1, z1]; return uit;
  }
  _schuif(o, r) { for (let k = 0; k < 2; k++) { const i0 = Math.floor((o.x - r) / C), i1 = Math.floor((o.x + r) / C), j0 = Math.floor((o.z - r) / C), j1 = Math.floor((o.z + r) / C); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (i >= 0 && j >= 0 && i < NX && j < NZ && !DICHT[this.g[j * NX + i]]) continue; if ((i < 0 || j < 0 || i >= NX || j >= NZ) && this._poortOpen() && o === this.p) continue; const qx = klem(o.x, i * C, (i + 1) * C), qz = klem(o.z, j * C, (j + 1) * C), dx = o.x - qx, dz = o.z - qz, d = hyp(dx, dz); if (d >= r) continue; if (d > 1e-6) { o.x = qx + dx / d * r; o.z = qz + dz / d * r; } else { const l = [[o.x - i * C, -1, 0], [(i + 1) * C - o.x, 1, 0], [o.z - j * C, 0, -1], [(j + 1) * C - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += l[1] * (l[0] + r); o.z += l[2] * (l[0] + r); } } } }
  _poortOpen() { const [i, j] = this.K.poort.vak[0]; return this.g[j * NX + i] !== POORT; }
  _poort(open) { for (const [i, j] of this.K.poort.vak) this.g[j * NX + i] = open ? VLOER : POORT; }
  kamerVan(x, z) { const a = klem(Math.floor((x / C - 0.5) / KB), 0, 2), b = klem(Math.floor((z / C - 0.5) / KH), 0, 2); return b * 3 + a; }
  // ---------- jij ----------
  gooi(dx, dz, ver) {
    if (this.fase !== 'spel' || this.appel < 1) return false; const p = this.p; if (!dx && !dz) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); ver = 7; } const l = hyp(dx, dz); dx /= l; dz /= l; ver = klem(ver, 2, 12); let d = ver; while (d > 1 && DICHT[this.vak(p.x + dx * d, p.z + dz * d)]) d -= 0.25; this.appel--; if (this.appel === APPELS - 1) this.appelT = 0; p.yaw = Math.atan2(dx, dz);
    this.vlucht.push({ x0: p.x, z0: p.z, x1: p.x + dx * d, z1: p.z + dz * d, t: 0, T: 0.25 + d * 0.045, x: p.x, z: p.z, y: 1.2 }); this.meld('gooi'); return true;
  }
  geluid(x, z, r) { let n = 0; for (const w of this.w) { if (this._uit(w) || w.staat === 'jaag' || hyp(w.x - x, w.z - z) > r) continue; const pad = this.route(w.x, w.z, x, z, 500); if (!pad) continue; w.staat = 'hoor'; w.pad = pad; w.doel = [x, z]; w.wacht = 0.45; n++; this.meld('hoort', w); } return n; }
  _uit(w) { return w.stuk > 0 || w.ijs > 0 || w.zweef > 0; }
  doeKracht() {
    const p = this.p, k = this.soort, f = 1 + 0.03 * (this.niveau - 1); if (this.fase !== 'spel' || !p.op || this.kracht > 0) return false; const dicht = r => this.w.filter(w => hyp(w.x - p.x, w.z - p.z) < r), ga = d => { this.kracht = WACHT; this.meld('kracht', { k, ...d }); return true; };
    if (k === 'ijs') { const l = dicht(11); for (const w of l) { w.ijs = 4 * f; w.m = 0; w.staat = 'zoek'; } return ga({ l }); }
    if (k === 'licht') { const l = dicht(13); for (const w of l) { w.blind = 5.5 * f; w.m = 0; if (w.staat === 'jaag') { w.staat = 'zoek'; w.wacht = 2; } } return ga({ l }); }
    if (k === 'telekinese') { const l = dicht(9.5); for (const w of l) { w.zweef = 4 * f; w.m = 0; w.staat = 'zoek'; } const b = this.babys.filter(b => b.staat === 'kooi' && hyp(b.x - p.x, b.z - p.z) < 11).sort((a, c) => hyp(a.x - p.x, a.z - p.z) - hyp(c.x - p.x, c.z - p.z))[0]; if (b) this._bevrijd(b); return ga({ l, b }); }
    if (k === 'vuur') { p.sprint = 4.5 * f; return ga({}); }
    if (k === 'teleport') { const dx = Math.sin(p.yaw), dz = Math.cos(p.yaw); for (let d = 8.5; d > 2.5; d -= 0.25) { const x = p.x + dx * d, z = p.z + dz * d; if (x < C || z < C || x > (NX - 1) * C || z > (NZ - 1) * C) continue; if ([[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].some(([a, b]) => !this.vrij(x + a, z + b))) continue; const van = { x: p.x, z: p.z }; p.x = x; p.z = z; this.spoor = []; p.veilig = Math.max(p.veilig, 0.8); for (const b of this.rij) { b.x = x - dx; b.z = z - dz; } return ga({ van, naar: { x, z } }); } return false; }
    if (k === 'aarde') { const a = p.yaw, h = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a)), i0 = Math.floor(p.x / C) + (h ? Math.sign(Math.sin(a)) * -2 : 0), j0 = Math.floor(p.z / C) + (h ? 0 : Math.sign(Math.cos(a)) * -2), v = []; for (let n = -3; n <= 3; n++) { const i = i0 + (h ? 0 : n), j = j0 + (h ? n : 0), e = j * NX + i; if (i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1 || DICHT[this.g[e]] || this.w.some(w => Math.floor(w.x / C) === i && Math.floor(w.z / C) === j)) continue; v.push({ e, was: this.g[e], x: (i + 0.5) * C, z: (j + 0.5) * C }); } if (!v.length) return false; for (const m of v) { this.g[m.e] = AARDE; } for (const b of this.rij) { b.x = p.x; b.z = p.z; } this.spoor = []; this.muren.push({ v, t: 9 * f }); for (const w of this.w) if (w.pad.length && w.staat !== 'jaag') w.pad = []; return ga({ v }); }
    return false;
  }
  _bevrijd(b) { b.staat = 'mee'; this.g[b.vak[1] * NX + b.vak[0]] = VLOER; this.rij.push(b); this.meld('baby', b); }
  _doelplek() { const K = this.K; return this.doel === 'sleutel' ? K.sleutel : this.doel === 'unicorn' ? K.kooi : { x: K.poort.x - K.poort.dx * 1.2, z: K.poort.z - K.poort.dz * 1.2 }; }
  speler(dt, ix, iz) {
    const p = this.p, l = Math.min(1, hyp(ix, iz)), snel = (p.op ? 7.4 : 4.9) * (p.sprint > 0 ? 1.55 : 1); p.sprint = Math.max(0, p.sprint - dt); p.veilig = Math.max(0, p.veilig - dt);
    const k = Math.min(1, dt * 12); p.vx += ((l ? ix / hyp(ix, iz) * l * snel : 0) - p.vx) * k; p.vz += ((l ? iz / hyp(ix, iz) * l * snel : 0) - p.vz) * k; p.v = hyp(p.vx, p.vz); if (l > 0.05) p.yaw += draai(Math.atan2(ix, iz) - p.yaw) * Math.min(1, dt * (p.op ? 11 : 16));
    if (p.sprint > 0) for (const [a, b] of [[0, 1.3], [0.9, 0.9], [-0.9, 0.9]]) { const x = p.x + Math.sin(p.yaw) * b + Math.cos(p.yaw) * a, z = p.z + Math.cos(p.yaw) * b - Math.sin(p.yaw) * a, e = Math.floor(z / C) * NX + Math.floor(x / C); if (this.g[e] === KRAT || this.g[e] === TON) { this.g[e] = VLOER; this.meld('brand', { e, x: (e % NX + 0.5) * C, z: (Math.floor(e / NX) + 0.5) * C }); } }
    p.x += p.vx * dt; p.z += p.vz * dt; this._schuif(p, p.op ? 0.78 : 0.5); const was = p.in; p.in = this.vak(p.x, p.z) === HOOI; if (p.in && !was) this.meld('hooi');
    // hoeven op volle snelheid hoor je van dichtbij
    if (p.op && p.v > 5.2 && (p.stil -= dt) < 0) { p.stil = 0.5; this.geluid(p.x, p.z, 4.2); }
    const s = this.spoor; if (!s.length || hyp(s[0][0] - p.x, s[0][1] - p.z) > 0.22) { s.unshift([p.x, p.z]); if (s.length > 60) s.pop(); }
    this.rij.forEach((b, i) => { let rest = (p.op ? 2.1 : 1.3) + i * 1.25, x = p.x, z = p.z; for (const q of s) { const d = hyp(q[0] - x, q[1] - z); if (d >= rest) { x += (q[0] - x) * rest / d; z += (q[1] - z) * rest / d; rest = 0; break; } rest -= d; [x, z] = q; } const d = hyp(x - b.x, z - b.z), m = Math.min(d, dt * Math.max(8, d * 5)); if (d > 0.02) { b.x += (x - b.x) / d * m; b.z += (z - b.z) / d * m; if (m / dt > 0.5) b.yaw += draai(Math.atan2(x - b.x, z - b.z) - b.yaw) * Math.min(1, dt * 12); } b.v += (m / dt - b.v) * Math.min(1, dt * 10); });
    // nieuwe kamer: vanaf hier mag je opnieuw beginnen
    const n = this.kamerVan(p.x, p.z), q = this.K.kamers[n]; if (n !== this.kamer && p.x > q.i0 * C + 0.9 && p.x < (q.i0 + 10) * C - 0.9 && p.z > q.j0 * C + 0.9 && p.z < (q.j0 + 8) * C - 0.9) { this.kamer = n; if (!this.w.some(w => w.staat === 'jaag')) this.terug = { x: p.x, z: p.z }; }
    // dingen dichtbij
    const d = o => hyp(o.x - p.x, o.z - p.z), K = this.K;
    if (this.doel === 'sleutel' && d(K.sleutel) < 1.4) { this.doel = 'unicorn'; this.padT = 0; this.meld('sleutel'); }
    if (this.doel === 'unicorn' && Math.max(Math.abs(p.x - K.kooi.x), Math.abs(p.z - K.kooi.z)) < C + 1.15) { this.open += dt; if (this.open > 0.9) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) this.g[(K.kooi.vak[1] + b) * NX + K.kooi.vak[0] + a] = VLOER; p.op = true; p.x = K.kooi.x; p.z = K.kooi.z; p.veilig = 2.2; this.spoor = []; this.doel = 'poort'; this.padT = 0; this._poort(true); const r = this.route(p.x, p.z, K.poort.x - K.poort.dx * 2, K.poort.z - K.poort.dz * 2) || []; this.klok = this.klok0 = Math.round(38 + r.length * C / 5 - this.druk * 8); this.meld('alarm'); } } else this.open = Math.max(0, this.open - dt * 2);
    for (const b of this.babys) if (b.staat === 'kooi') { if (d(b) < C * 0.5 + 1.25) { b.open += dt; if (b.open > 1) this._bevrijd(b); } else b.open = Math.max(0, b.open - dt * 2); }
    if (this.doel === 'poort') {
      if (this.klok > 0) { const a = Math.ceil(this.klok); this.klok -= dt; if (this.klok <= 10 && Math.ceil(this.klok) < a) this.meld('tik', Math.ceil(this.klok)); if (this.klok <= 0) { this.klok = 0; if (d(K.poort) < 2.2) this.klok = 1; else { this._poort(false); this.opTijd = false; this.meld('dicht'); } } }
      else if (!this._poortOpen()) { if (d(K.poort) < 3) { this.hendel += dt; if (this.hendel > 2.2) { this.hendel = 0; this._poort(true); this.klok = 14; this.meld('open'); this.geluid(p.x, p.z, 15); } } else this.hendel = Math.max(0, this.hendel - dt); }
      if (this._poortOpen() && (p.x - K.poort.x) * K.poort.dx + (p.z - K.poort.z) * K.poort.dz > -0.2) { this.fase = 'einde'; this.meld('einde', this); }
    }
  }
  // ---------- harnassen ----------
  _thuis(w) { w.staat = 'rond'; let bd = 1e9; w.ronde.forEach((q, i) => { const d = hyp(q[0] - w.x, q[1] - w.z); if (d < bd) { bd = d; w.n = i; } }); w.pad = this.route(w.x, w.z, ...w.ronde[w.n]) || []; w.wacht = 0; }
  _loop(w, dt, snel, bocht) { if (!w.pad.length) { w.v = 0; return true; } const q = w.pad[0], dx = q[0] - w.x, dz = q[1] - w.z, d = hyp(dx, dz), m = draai(Math.atan2(dx, dz) - w.yaw); w.yaw += klem(m, -bocht * dt, bocht * dt); const v = snel * klem(1.25 - Math.abs(m) * 0.9, 0.05, 1); w.v = v; if (d < 0.18 || d <= v * dt) { w.x = q[0]; w.z = q[1]; w.pad.shift(); return !w.pad.length; } const x = w.x + dx / d * v * dt, z = w.z + dz / d * v * dt; if (DICHT[this.vak(x, z)]) { w.pad = []; return true; } w.x = x; w.z = z; return false; }
  wachter(w, dt) {
    for (const k of ['stuk', 'ijs', 'zweef', 'blind']) w[k] = Math.max(0, w[k] - dt); if (this._uit(w)) { w.v = 0; w.m = 0; return; }
    const p = this.p, druk = this.druk, alarm = this.doel === 'poort'; let zie = 0, dp = hyp(p.x - w.x, p.z - w.z); w.zag += dt;
    if (!w.blind && !p.veilig) for (const o of [p, ...this.rij]) {
      const dx = o.x - w.x, dz = o.z - w.z, d = hyp(dx, dz), ver = ZICHT + druk * 0.8 + (w.staat === 'jaag' ? 2.5 : 0); if (d > ver) continue; const a = Math.abs(draai(Math.atan2(dx, dz) - w.yaw)), jij = o === p, hooi = this.vak(o.x, o.z) === HOOI;
      if (a > HOEK * (w.staat === 'jaag' ? 1.7 : 1) && !(d < 1.5 && jij)) continue; if (hooi && !(d < 1.5) && !(w.staat === 'jaag' && w.zag < 0.6 && d < 4)) continue; if (!this.ziet(w, o.x, o.z)) continue;
      zie += (0.8 + 2 * klem(1 - (d - 2) / (ver - 2), 0, 1)) * (1 + druk * 0.3) * (jij ? (p.op ? 1.2 : 1) : 0.55);
    }
    if (zie) { w.m = Math.min(1, w.m + zie * dt); w.zag = 0; w.laatst = [p.x, p.z]; } else w.m = Math.max(0, w.m - dt * (w.staat === 'jaag' ? 0.25 : 0.5));
    if (w.staat !== 'jaag' && w.m >= 1) { w.staat = 'jaag'; w.padT = 0; this.gezien++; this.meld('gezien', w); }
    const sj = 5.25 + druk * 0.45 + (p.op ? 1.7 : 0);
    if (w.staat === 'jaag') {
      const kam = this.K.kamers[w.kamer]; if ((w.padT -= dt) < 0) { w.padT = 0.3; const q = w.zag < 0.9 ? [p.x, p.z] : w.laatst; w.pad = this.route(w.x, w.z, q[0], q[1]) || []; if (w.zag < 0.3 && dp < 5 && this.ziet(w, p.x, p.z)) w.pad = [[p.x, p.z]]; }
      const er = this._loop(w, dt, sj, 7); if (dp < (p.op ? 1.35 : 1.05) && !p.veilig && w.zag < 1) { this._pak(w); return; } if (w.zag > 0.9 && er || w.zag > 5 || hyp(w.x - kam.x, w.z - kam.z) > 30) { w.staat = 'zoek'; w.wacht = 2.8; w.kijk = w.yaw; this.meld('kwijt', w); } return;
    }
    if (w.m > 0.3 && zie && w.staat !== 'hoor') { w.v = 0; w.yaw += klem(draai(Math.atan2(p.x - w.x, p.z - w.z) - w.yaw), -2 * dt, 2 * dt); if (w.staat === 'rond') { w.staat = 'zoek'; w.wacht = 1.6; w.kijk = w.yaw; } return; }
    if (w.staat === 'hoor') { if (w.wacht > 0) { w.wacht -= dt; w.v = 0; w.yaw += klem(draai(Math.atan2(w.doel[0] - w.x, w.doel[1] - w.z) - w.yaw), -5 * dt, 5 * dt); return; } if (this._loop(w, dt, 2.9, 5)) { w.staat = 'zoek'; w.wacht = 3; w.kijk = w.yaw; } return; }
    if (w.staat === 'zoek') { w.v = 0; w.wacht -= dt; w.yaw += klem(draai(w.kijk + Math.sin(w.wacht * 2.1) * 1.1 - w.yaw), -3 * dt, 3 * dt); if (w.wacht <= 0) this._thuis(w); return; }
    if (w.wacht > 0) { w.wacht -= dt; w.v = 0; w.yaw += klem(draai(w.kijk + Math.sin((1.5 - w.wacht) * 3) * 0.55 - w.yaw), -2.4 * dt, 2.4 * dt); if (w.wacht <= 0) { w.n = (w.n + 1) % w.ronde.length; w.pad = this.route(w.x, w.z, ...w.ronde[w.n]) || []; } return; }
    if (this._loop(w, dt, (1.75 + druk * 0.25) * (alarm ? 1.25 : 1), 2.8)) { w.wacht = 1.3; w.kijk = w.yaw; }
  }
  _pak(w) { this.gepakt++; this.fase = 'gepakt'; this.faseT = 1.7; this.p.vx = this.p.vz = this.p.v = 0; this.meld('gepakt', w); }
  _opnieuw() {
    const p = this.p; for (const b of this.rij) { b.staat = 'kooi'; b.open = 0; b.x = b.thuis.x; b.z = b.thuis.z; b.v = 0; this.g[b.vak[1] * NX + b.vak[0]] = TRALIE; } const kwijt = this.rij.length; this.rij = []; Object.assign(p, { x: this.terug.x, z: this.terug.z, vx: 0, vz: 0, v: 0, veilig: 2.5, sprint: 0 }); this._schuif(p, p.op ? 0.78 : 0.5); this.spoor = [];
    for (const w of this.w) { w.m = 0; w.zag = 9; w.stuk = w.ijs = w.zweef = w.blind = 0; const n = w.ronde.map((q, i) => [hyp(q[0] - p.x, q[1] - p.z), i]).sort((a, b) => b[0] - a[0])[0][1]; [w.x, w.z] = w.ronde[n]; this._thuis(w); w.wacht = 1; w.kijk = w.yaw = Math.atan2(w.x - p.x, w.z - p.z); } this.fase = 'spel'; if (this.doel === 'poort' && this.klok > 0) this.klok = Math.max(this.klok, 15); this.meld('opnieuw', kwijt);
  }
  stap(dt, ix = 0, iz = 0) {
    this.t += dt; if (this.fase === 'einde') return; if (this.fase === 'gepakt') { if ((this.faseT -= dt) <= 0) this._opnieuw(); return; }
    this.kracht = Math.max(0, this.kracht - dt); if (this.appel < APPELS && (this.appelT += dt) > 5.5) { this.appelT = 0; this.appel++; this.meld('appel'); }
    for (let i = this.muren.length - 1; i >= 0; i--) { const m = this.muren[i]; if ((m.t -= dt) <= 0) { for (const v of m.v) this.g[v.e] = v.was; this.muren.splice(i, 1); this.meld('muurweg', m); } }
    this.speler(dt, ix, iz); if (this.fase !== 'spel') return;
    for (let i = this.vlucht.length - 1; i >= 0; i--) { const a = this.vlucht[i]; a.t += dt; const f = Math.min(1, a.t / a.T); a.x = a.x0 + (a.x1 - a.x0) * f; a.z = a.z0 + (a.z1 - a.z0) * f; a.y = 1.2 * (1 - f) + 0.2 * f + Math.sin(f * Math.PI) * (1 + a.T * 3); const raak = f > 0.35 && a.y < 2.3 && this.w.find(w => !this._uit(w) && hyp(w.x - a.x, w.z - a.z) < 0.85); if (raak) { raak.stuk = 2.2; raak.m = 0; raak.staat = 'zoek'; raak.wacht = 2; raak.kijk = raak.yaw; this.meld('raak', raak); this.vlucht.splice(i, 1); } else if (f >= 1) { this.meld('plof', a); this.geluid(a.x, a.z, 9.5); this.vlucht.splice(i, 1); } }
    for (const w of this.w) { this.wachter(w, dt); if (this.fase !== 'spel') return; }
    if ((this.padT -= dt) < 0) { this.padT = 0.25; const q = this._doelplek(); this.pad = this.route(this.p.x, this.p.z, q.x, q.z); if (!this.pad && this.doel === 'unicorn') this.pad = this.route(this.p.x, this.p.z, q.x, q.z + C * 1.5); }
  }
  get spanning() { let m = 0; for (const w of this.w) m = Math.max(m, w.staat === 'jaag' ? 1 : w.m * 0.8); return m; }
  punten() { const mee = this.rij.length; return 16 + mee * 4 + (this.gepakt === 0 ? 4 : 0) + (this.opTijd ? 2 : 0); }
}
