// Zelf een parcours tekenen: van een vingerlijn naar een baan waar je echt op kan racen.
import * as T from 'three';
import { kromme, STUNT, TR } from './track.js';
const M = 240, mod = (i, n) => ((i % n) + n) % n, KRAP = 18, HOOG = 9.5;
const lengte = p => p.reduce((a, q, i) => a + Math.hypot(q[0] - p[mod(i + 1, p.length)][0], q[1] - p[mod(i + 1, p.length)][1]), 0);
function verdeel(p, n) {                     // n punten op gelijke afstand langs een gesloten lijn
  const L = lengte(p), uit = []; let i = 0, af = 0, seg = 0; const d = k => { const a = p[mod(k, p.length)], b = p[mod(k + 1, p.length)]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }; seg = d(0);
  for (let k = 0; k < n; k++) { const doel = k / n * L; while (af + seg < doel && i < p.length) { af += seg; seg = d(++i); } const a = p[mod(i, p.length)], b = p[mod(i + 1, p.length)], f = seg ? (doel - af) / seg : 0; uit.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  return uit;
}
const glad = (p, k = 0.5) => p.map((q, i) => { const a = p[mod(i - 1, p.length)], b = p[mod(i + 1, p.length)]; return [q[0] + ((a[0] + b[0]) / 2 - q[0]) * k, q[1] + ((a[1] + b[1]) / 2 - q[1]) * k]; });
function bochten(p, w = 3) {                 // kromming per punt: 1 / straal
  const n = p.length; return p.map((q, i) => { const a = p[mod(i - w, n)], b = p[mod(i + w, n)], h1 = Math.atan2(q[1] - a[1], q[0] - a[0]), h2 = Math.atan2(b[1] - q[1], b[0] - q[0]); let d = h2 - h1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) / (Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])) * 2; });
}
const schaal = (p, L) => { const f = L / lengte(p), c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]); return p.map(q => [(q[0] - c[0]) * f, (q[1] - c[1]) * f]); };
// ruw: schermpunten. Geeft een plan, null als de tekening te klein is, of { fout } als de baan te vaak over zichzelf gaat.
export function maakPlan(ruw, breedte, groter = 1) {
  if (ruw.length < 8 || lengte(ruw) < breedte * 0.55) return null;
  let p = verdeel(ruw, M); for (let i = 0; i < 6; i++) p = glad(p);
  const L = T.MathUtils.clamp(lengte(p) / breedte * 330, 480, 820) * groter; p = schaal(verdeel(p, M), L);
  for (let i = 0; i < 900 && Math.max(...bochten(p)) > 1 / KRAP; i++) { const k = bochten(p); const w = k.map((_, a) => { let m = 0; for (let b = -6; b <= 6; b++) m = Math.max(m, k[mod(a + b, M)]); return m > 0.75 / KRAP ? 0.5 : 0.04; }); const g = glad(p, 1); p = p.map((q, a) => [q[0] + (g[a][0] - q[0]) * w[a], q[1] + (g[a][1] - q[1]) * w[a]]); if (i % 12 === 11) p = schaal(verdeel(p, M), L); }
  p = schaal(verdeel(p, M), L);
  // start op het rechtste stuk
  const k = bochten(p), n0 = Math.round(48 / L * M); let best = 0, bw = 1e9; for (let i = 0; i < M; i++) { let m = 0; for (let j = -Math.round(n0 / 3); j < n0; j++) m = Math.max(m, k[mod(i + j, M)]); if (m < bw) { bw = m; best = i; } } p = [...p.slice(best), ...p.slice(0, best)];
  const h = hoogtes(p, L); if (!h) return groter < 1.6 ? maakPlan(ruw, breedte, groter * 1.25) : { fout: true };
  return p.filter((_, i) => i % 4 === 0).map((q, i) => [+q[0].toFixed(1), +h[i * 4].toFixed(1), +q[1].toFixed(1)]);
}
// Hoogte: grote heuvels, en waar de baan zichzelf kruist gaat het latere stuk erover. Geeft null als dat niet lukt.
const glad3 = x => x * x * (3 - 2 * x);
function hoogtes(p, L) {
  const n = Math.max(2, Math.round(L / 210)), par = [];
  let h = p.map((_, i) => { const a = i / M * 2 * Math.PI; const s = i / M * L, vlak = s < 88 ? 0 : s < 170 ? glad3((s - 88) / 82) : s > L - 40 ? glad3((L - s) / 40) : 1; return (9 * (1 - Math.cos(a)) + 6.5 * (1 - Math.cos(a * n))) * vlak; });
  for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) { const bo = Math.min(j - i, M - j + i) / M * L; if (bo > 34 && Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 14.5) par.push([i, j]); }
  for (let r = 0; r < 420 && par.length; r++) { let ok = true; const dh = new Float64Array(M); for (const [i, j] of par) { const t = HOOG - (h[j] - h[i]); if (t > 0) { if (t > 0.6) ok = false; dh[i] = Math.min(dh[i], -t / 2); dh[j] = Math.max(dh[j], t / 2); } } for (let i = 0; i < M; i++) h[i] += dh[i] * 0.7; for (let q = 0; q < 5; q++) h = h.map((v, i) => v + ((h[mod(i - 1, M)] + h[mod(i + 1, M)]) / 2 - v) * 0.6); if (ok && r > 40) break; }
  let steil = 0, krap = 99; for (let i = 0; i < M; i++) steil = Math.max(steil, Math.abs(h[mod(i + 1, M)] - h[i]) / (L / M)); for (const [i, j] of par) if (Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 11.5) krap = Math.min(krap, Math.abs(h[j] - h[i]));
  if (steil > 0.62 || krap < 6.6) return null;
  const laag = Math.min(...h); return h.map(v => v - laag);
}
// Een parcours van voor de achtbaanversie krijgt dezelfde vorm, maar met heuvels.
export function metHeuvels(b) {
  if (b.hoog >= 2) return b; const l = bovenaan(b.pts, M).map(q => [q[0], q[1]]), h = hoogtes(l, lengte(l));
  return { ...b, hoog: 2, pts: h ? l.filter((_, i) => i % 4 === 0).map((q, i) => [+q[0].toFixed(1), +h[i * 4].toFixed(1), +q[1].toFixed(1)]) : b.pts };
}
// Lijn in bovenaanzicht: 300 punten [x, z, y]
export function bovenaan(pts, n = 300) { const c = kromme(pts), uit = []; for (let i = 0; i < n; i++) { const q = c.getPointAt(i / n); uit.push([q.x, q.z, q.y]); } uit.L = c.getLength(); return uit; }
// Beste plek voor een stunt vlak bij u: recht genoeg, vrij van andere stukken baan, start en stunts. Geeft null als het nergens past.
export function plekStunt(k, u, lijn, stunts, ver = 1) {
  const n = lijn.length, L = lijn.L, len = STUNT[k], kr = bochten(lijn.map(q => [q[0], q[1]]), 4), marge = { looping: 26, toren: 24 }[k] || 12, wijd = k === 'looping' ? 22 : 16; let best = null, bw = 1e9;
  for (let i = 0; i < n; i++) {
    const a = i / n * L, b = a + len; if (a < 62 || b > L - (k === 'looping' ? 50 : 34)) continue; const hg = s => lijn[mod(Math.round(s / L * n), n)][2]; if (k === 'looping' && Math.abs(hg(b) - hg(a)) > 4.5 || k === 'toren' && (Math.abs(hg(a) - hg(a - 22)) > 4 || Math.abs(hg(a + 22) - hg(a)) > 4)) continue; const af = Math.abs((a + len / 2) / L - u); if (af > ver) continue;
    if (stunts.some(q => { const m = [k, q.k].includes('toren') && [k, q.k].includes('looping') ? 48 : 34; return a < q.u * L + STUNT[q.k] + m && b > q.u * L - m; })) continue;
    let m = 0; const i0 = Math.floor((a - marge) / L * n), i1 = Math.ceil((b + marge) / L * n); for (let j = i0; j <= i1; j++) m = Math.max(m, kr[mod(j, n)]); if (m > (k === 'looping' ? 0.03 : 0.036)) continue; let kant = 1;
    if (k === 'toren') { const q = lijn[i], r = lijn[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, past = z => { const cx = q[0] - (r[1] - q[1]) / l * TR * z, cy = q[1] + (r[0] - q[0]) / l * TR * z; for (let g = 0; g < n; g++) { const bo = Math.abs(i - g), boog = Math.min(bo, n - bo) / n * L; if (boog > 23 && Math.hypot(lijn[g][0] - cx, lijn[g][1] - cy) < TR + 11) return false; } return true; }; kant = past(1) ? 1 : past(-1) ? -1 : 0; if (!kant) continue; }
    let vrij = true; for (let j = Math.floor(a / L * n); vrij && j <= Math.ceil(b / L * n); j += 3) { const q = lijn[mod(j, n)]; for (let g = 0; g < n; g += 2) { const bo = Math.abs(mod(j, n) - g), boog = Math.min(bo, n - bo) / n * L; if (boog > 46 && Math.hypot(q[0] - lijn[g][0], q[1] - lijn[g][1]) < wijd) { vrij = false; break; } } } if (!vrij) continue;
    const w = af * 3 + m * 12; if (w < bw) { bw = w; best = { k, u: +(a / L).toFixed(4), ...(k === 'toren' ? { kant } : {}) }; }
  }
  return best;
}
// Een eerste vulling, die je daarna zelf kan aanpassen.
export function vulling(lijn) {
  const items = [], L = lijn.L; for (const [k, u] of [['toren', 0.5], ['looping', 0.3], ['sprong', 0.8], ['schroef', 0.65]]) { const p = plekStunt(k, u, lijn, items); if (p) items.push(p); }
  const vrij = u => u * L > 45 && u * L < L - 20 && !items.some(q => STUNT[q.k] && u * L > q.u * L - 24 && u * L < q.u * L + STUNT[q.k] + 14); let n = 0; const rij = ['hek', 'rots', 'boost', 'rots', 'hek', 'boost'];
  for (let s = 58; s < L - 24; s += 46) { const u = +(s / L).toFixed(4); if (!vrij(u)) continue; const k = rij[n % 6]; items.push(k === 'hek' ? { k, u } : { k, u, d: n % 4 < 2 ? 2.6 : -2.6 }); n++; }
  return items;
}

// ---------- tekenen ----------
const BOOG = ['#ff4d6d', '#ff8a3d', '#ffc933', '#4fcf6b', '#22b8dc', '#4a6cff', '#9b55ff'];
// Een baan van bovenaf, als regenbooglint. v zet wereldmaten om naar schermmaten.
export function kaartVan(x, lijn, v, dik) {
  const n = lijn.length, lint = (a, b, rand) => { for (let i = a; i < b; i++) { const q = lijn[mod(i, n)], r = lijn[mod(i + 1, n)], [x0, y0] = v(q), [x1, y1] = v(r), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, ex = (x1 - x0) / l * 0.6, ey = (y1 - y0) / l * 0.6;
    if (rand) { x.strokeStyle = '#fff'; x.lineWidth = dik * 1.3; x.lineCap = 'butt'; x.beginPath(); x.moveTo(x0 - ex, y0 - ey); x.lineTo(x1 + ex, y1 + ey); x.stroke(); }
    else for (let c = 0; c < 7; c++) { const o = (c - 3) / 7 * dik; x.strokeStyle = BOOG[c]; x.lineWidth = dik / 7 + 0.5; x.beginPath(); x.moveTo(x0 + nx * o - ex, y0 + ny * o - ey); x.lineTo(x1 + nx * o + ex, y1 + ny * o + ey); x.stroke(); } } };
  // laagste stukken eerst, zodat bruggen erbovenop liggen
  const st = 6, blok = []; for (let i = 0; i < n; i += st) blok.push(i); blok.sort((a, b) => lijn[a][2] - lijn[b][2]); const laag = Math.min(...lijn.map(q => q[2])), hoog = Math.max(...lijn.map(q => q[2]));
  if (hoog - laag < 7) { lint(0, n, true); lint(0, n, false); } else for (const i of blok) { lint(i, i + st, true); lint(i - 1, i + st + 1, false); }
}
export const inbeeld = (lijn, w, h, rand) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of lijn) { a = Math.min(a, q[0]); c = Math.max(c, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[1]); } const f = Math.min((w - 2 * rand) / (c - a), (h - 2 * rand) / (d - b)), ox = w / 2 - (a + c) / 2 * f, oy = h / 2 - (b + d) / 2 * f; const v = q => [q[0] * f + ox, q[1] * f + oy]; v.f = f; v.terug = (X, Y) => [(X - ox) / f, (Y - oy) / f]; return v; };
export function mini(c, pts, items) { const x = c.getContext('2d'), l = bovenaan(pts, 160), v = inbeeld(l, c.width, c.height, 16); x.clearRect(0, 0, c.width, c.height); kaartVan(x, l, v, 13); for (const q of items) if (STUNT[q.k]) icoon(x, q.k, ...v(l[Math.floor((q.u + STUNT[q.k] / 2 / l.L) % 1 * 160)]), 13); }
export function icoon(x, k, X, Y, r) {
  x.save(); x.translate(X, Y); x.scale(r / 20, r / 20); x.lineCap = x.lineJoin = 'round'; x.fillStyle = { looping: '#3a1a78', schroef: '#3a1a78', toren: '#3a1a78', sprong: '#3a1a78', boost: '#17c7ba', hek: '#fff', rots: '#6d5a86' }[k]; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 19, 0, 7); x.fill(); if (k === 'hek') x.strokeStyle = '#7a4be0'; x.stroke(); x.lineWidth = 4;
  if (k === 'looping') { x.strokeStyle = '#ffc93c'; x.beginPath(); x.moveTo(-12, 9); x.bezierCurveTo(6, 10, 11, 2, 9, -4); x.bezierCurveTo(6, -13, -6, -13, -9, -4); x.bezierCurveTo(-11, 2, -6, 10, 12, 9); x.stroke(); }
  if (k === 'schroef') { x.strokeStyle = '#ffc93c'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40; x.lineTo(-12 + a * 24, Math.sin(a * Math.PI * 4) * 7); } x.stroke(); x.strokeStyle = '#8ff0ff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40; x.lineTo(-12 + a * 24, -Math.sin(a * Math.PI * 4) * 7); } x.stroke(); }
  if (k === 'toren') { x.strokeStyle = '#ffc93c'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60; x.lineTo(Math.cos(a * Math.PI * 5) * (10 - a * 5), 11 - a * 21 + Math.sin(a * Math.PI * 5) * 3); } x.stroke(); }
  if (k === 'sprong') { x.strokeStyle = '#ffc93c'; x.beginPath(); x.moveTo(-13, 8); x.quadraticCurveTo(-7, 8, -5, 2); x.moveTo(13, 8); x.quadraticCurveTo(8, 8, 6, 3); x.stroke(); x.strokeStyle = '#8ff0ff'; x.setLineDash([1, 6]); x.beginPath(); x.moveTo(-4, -4); x.quadraticCurveTo(1, -14, 6, -3); x.stroke(); }
  if (k === 'boost') for (const o of [-7, 3]) { x.beginPath(); x.moveTo(o, -8); x.lineTo(o + 7, 0); x.lineTo(o, 8); x.stroke(); }
  if (k === 'hek') { x.beginPath(); x.moveTo(-10, -9); x.lineTo(-10, 9); x.moveTo(10, -9); x.lineTo(10, 9); x.moveTo(-10, -4); x.lineTo(10, -4); x.moveTo(-10, 3); x.lineTo(10, 3); x.stroke(); }
  if (k === 'rots') { x.fillStyle = '#cbbde0'; x.beginPath(); for (const [a, b] of [[-11, 7], [-9, -3], [-2, -9], [7, -6], [11, 3], [9, 8]]) x.lineTo(a, b); x.closePath(); x.fill(); x.fillStyle = '#4fcf6b'; x.beginPath(); for (const [a, b] of [[-8, -4], [-2, -9], [7, -6], [3, -3]]) x.lineTo(a, b); x.closePath(); x.fill(); }
  x.restore();
}
export const GEREED = [['looping', 'Looping'], ['schroef', 'Schroef'], ['toren', 'Toren'], ['sprong', 'Sprong'], ['boost', 'Boost'], ['hek', 'Hek'], ['rots', 'Rots']];
export class BaanTekenaar {
  constructor($, geluid) {
    this.$ = $; this.c = $('baandoek'); this.x = this.c.getContext('2d'); this.geluid = geluid; this.ruw = null; this.pts = null; this.items = []; this.gereed = 'looping'; let vinger = null;
    const plek = e => { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const neer = (id, e) => { vinger = id; if (this.pts) this.tik(...plek(e)); else { this.ruw = [plek(e)]; this.zeg(''); this.teken(); } };
    const beweeg = e => { if (this.pts || !this.ruw) return; const q = plek(e), l = this.ruw[this.ruw.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 5) { this.ruw.push(q); this.teken(); } };
    const op = () => { vinger = null; if (!this.pts && this.ruw) this.maak(); };
    this.c.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; if (vinger === null || ![...e.touches].some(q => q.identifier === vinger)) neer(t.identifier, t); }, { passive: false });
    this.c.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.touches) if (t.identifier === vinger) beweeg(t); }, { passive: false });
    for (const n of ['touchend', 'touchcancel']) this.c.addEventListener(n, e => { if (vinger !== null && ![...e.touches].some(q => q.identifier === vinger)) op(); });
    this.c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') neer('muis', e); }); addEventListener('pointermove', e => { if (vinger === 'muis') beweeg(e); }); addEventListener('pointerup', () => { if (vinger === 'muis') op(); });
    for (const [k, naam] of GEREED) { const b = document.createElement('button'), i = document.createElement('canvas'), t = document.createElement('span'); b.type = 'button'; b.dataset.k = k; i.width = i.height = 88; icoon(i.getContext('2d'), k, 44, 44, 40); t.textContent = naam; b.append(i, t); b.onclick = () => { this.gereed = k; this.knoppen(); this.zeg(`Tik op de baan om een ${naam.toLowerCase()} te zetten.`); this.geluid(); }; $('stukken').append(b); }
    new ResizeObserver(() => { if (this.open_) this.maat(); }).observe(this.c.parentElement);
  }
  zeg(t) { this.$('baantip').textContent = t; }
  open(b) { this.open_ = true; this.pts = b ? b.pts : null; this.items = b ? b.items.map(q => ({ ...q })) : []; this.ruw = null; this.lijn = this.pts && bovenaan(this.pts); this.maat(); this.zeg(this.pts ? 'Kies een stuk en tik op de baan. Tik op een stuk om het weg te halen.' : 'Teken met je vinger een groot rondje.'); this.knoppen(); }
  sluit() { this.open_ = false; }
  opnieuw() { this.pts = this.ruw = null; this.items = []; this.zeg('Teken met je vinger een groot rondje.'); this.knoppen(); this.teken(); }
  maat() { const r = this.c.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return; if (r.width !== this.w || r.height !== this.h) { this.c.width = r.width * d; this.c.height = r.height * d; this.d = d; this.w = r.width; this.h = r.height; } if (this.lijn) this.v = inbeeld(this.lijn, this.w, this.h, 46); this.teken(); }
  maak() {
    const p = maakPlan(this.ruw, this.w); this.ruw = null;
    if (!p) { this.zeg('Dat is te klein. Teken een groter rondje.'); this.teken(); return; } if (p.fout) { this.zeg('Je baan gaat te vaak over zichzelf. Probeer het iets eenvoudiger.'); this.teken(); return; }
    this.pts = p; this.lijn = bovenaan(p); this.v = inbeeld(this.lijn, this.w, this.h, 46); this.items = vulling(this.lijn); this.geluid('level'); this.zeg('Mooi! Kies een stuk en tik op de baan. Tik op een stuk om het weg te halen.'); this.knoppen(); this.teken();
  }
  knoppen() { for (const b of this.$('stukken').children) { b.classList.toggle('nu', b.dataset.k === this.gereed); b.disabled = !this.pts; } for (const i of ['baanracen', 'baanbewaar', 'baanopnieuw']) this.$(i).disabled = !this.pts; }
  waar(q) { const n = this.lijn.length, u = STUNT[q.k] ? q.u + STUNT[q.k] / 2 / this.lijn.L : q.u, i = Math.floor(mod(u, 1) * n), a = this.lijn[i], b = this.lijn[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = q.d || 0; return this.v([a[0] - (b[1] - a[1]) / l * d, a[1] + (b[0] - a[0]) / l * d]); }
  tik(X, Y) {
    let best = null, bd = 24; for (const q of this.items) { const [a, b] = this.waar(q), d = Math.hypot(a - X, b - Y); if (d < bd) { bd = d; best = q; } }
    if (best) { this.items.splice(this.items.indexOf(best), 1); this.geluid('bump'); this.zeg('Weg! Tik ergens anders om er een te zetten.'); this.teken(); return; }
    let bi = 0, md = 1e9; const n = this.lijn.length; this.lijn.forEach((q, i) => { const [a, b] = this.v(q), d = Math.hypot(a - X, b - Y); if (d < md) { md = d; bi = i; } }); if (md > 44) { this.zeg('Tik op de baan zelf.'); return; }
    const k = this.gereed, u = bi / n;
    if (STUNT[k]) {
      const st = this.items.filter(q => STUNT[q.k]); if (st.length >= 6) { this.zeg('Zes stunts is het maximum. Haal er eerst een weg.'); return; }
      const p = plekStunt(k, u, this.lijn, st, 0.16); if (!p) { this.zeg(plekStunt(k, u, this.lijn, [], 0.16) ? 'Een andere stunt staat in de weg. Tik erop om die eerst weg te halen.' : k === 'toren' ? 'Een toren heeft veel plaats nodig. Zoek een recht stuk met ruimte ernaast.' : 'Hier is te weinig plaats. Zoek een recht stuk.'); this.geluid('bump'); return; } this.items.push(p);
    } else {
      if (this.items.length >= 40) { this.zeg('Je baan zit vol. Haal eerst iets weg.'); return; } const m = u * this.lijn.L; if (m < 40 || m > this.lijn.L - 10) { this.zeg('Zo dicht bij de start kan niets staan.'); this.geluid('bump'); return; }
      const a = this.lijn[bi], b = this.lijn[(bi + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [wx, wy] = this.v.terug(X, Y), d = ((wx - a[0]) * -(b[1] - a[1]) + (wy - a[1]) * (b[0] - a[0])) / l; this.items.push(k === 'hek' ? { k, u: +u.toFixed(4) } : { k, u: +u.toFixed(4), d: +T.MathUtils.clamp(d, -3.2, 3.2).toFixed(1) });
    }
    this.geluid(); this.zeg(''); this.teken();
  }
  teken() {
    const x = this.x, d = this.d || 1; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, this.w, this.h);
    if (this.pts) {
      kaartVan(x, this.lijn, this.v, Math.max(17, 10 * this.v.f)); const n = this.lijn.length, i = Math.round(12 / this.lijn.L * n), a = this.v(this.lijn[i]), b = this.v(this.lijn[i + 1]);
      x.save(); x.translate(...a); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { x.fillStyle = (r + c) % 2 ? '#fff' : '#2b1a52'; x.fillRect(r * 6 - 6, c * 5 - 15, 6, 5); } x.fillStyle = '#fff'; x.beginPath(); x.moveTo(14, -8); x.lineTo(28, 0); x.lineTo(14, 8); x.fill(); x.restore();
      for (const q of this.items) icoon(x, q.k, ...this.waar(q), STUNT[q.k] ? 23 : 17);
    } else if (this.ruw) { x.lineCap = x.lineJoin = 'round'; for (const [w, c] of [[20, '#fff'], [13, '#a874ff']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); this.ruw.forEach(q => x.lineTo(...q)); x.stroke(); } }
    else { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 6; x.setLineDash([4, 18]); x.lineCap = 'round'; x.beginPath(); x.ellipse(this.w / 2, this.h / 2, this.w * 0.36, this.h * 0.34, 0, 0, 7); x.stroke(); x.setLineDash([]); }
  }
}
