// Zelf een parcours tekenen: van een vingerlijn naar een baan waar je echt op kan racen.
import * as T from 'three';
import { kromme, STUNT, AANLOOP } from './track.js';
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
  // hoogte: zachte heuvels, en waar de baan zichzelf kruist gaat het latere stuk erover
  let h = p.map((_, i) => { const a = i / M * 2 * Math.PI; return 2.4 * (1 - Math.cos(a)) + 1.6 * Math.sin(a * 2) * Math.sin(a) ** 2; }); const par = [];
  for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) { const bo = Math.min(j - i, M - j + i) / M * L; if (bo > 34 && Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 14.5) par.push([i, j]); }
  for (let r = 0; r < 420 && par.length; r++) { let ok = true; const dh = new Float64Array(M); for (const [i, j] of par) { const t = HOOG - (h[j] - h[i]); if (t > 0) { if (t > 0.6) ok = false; dh[i] = Math.min(dh[i], -t / 2); dh[j] = Math.max(dh[j], t / 2); } } for (let i = 0; i < M; i++) h[i] += dh[i] * 0.7; for (let q = 0; q < 5; q++) h = h.map((v, i) => v + ((h[mod(i - 1, M)] + h[mod(i + 1, M)]) / 2 - v) * 0.6); if (ok && r > 40) break; }
  let steil = 0, krap = 99; for (let i = 0; i < M; i++) steil = Math.max(steil, Math.abs(h[mod(i + 1, M)] - h[i]) / (L / M)); for (const [i, j] of par) if (Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 11.5) krap = Math.min(krap, Math.abs(h[j] - h[i]));
  if (steil > 0.24 || krap < 6.6) return groter < 1.6 ? maakPlan(ruw, breedte, groter * 1.25) : { fout: true };
  const laag = Math.min(...h); return p.filter((_, i) => i % 4 === 0).map((q, i) => [+q[0].toFixed(1), +(h[i * 4] - laag).toFixed(1), +q[1].toFixed(1)]);
}
// Lijn in bovenaanzicht: 300 punten [x, z, y]
export function bovenaan(pts, n = 300) { const c = kromme(pts), uit = []; for (let i = 0; i < n; i++) { const q = c.getPointAt(i / n); uit.push([q.x, q.z, q.y]); } uit.L = c.getLength(); return uit; }
// Beste plek voor een stunt vlak bij u: recht genoeg, vrij van andere stukken baan, start en stunts. Geeft null als het nergens past.
export function plekStunt(k, u, lijn, stunts, ver = 1) {
  const n = lijn.length, L = lijn.L, len = STUNT[k], kr = bochten(lijn.map(q => [q[0], q[1]]), 4), marge = k === 'looping' ? 26 : 12, wijd = k === 'looping' ? 22 : 16; let best = null, bw = 1e9;
  for (let i = 0; i < n; i++) {
    const a = i / n * L, b = a + len; if (a < 62 || b > L - 34) continue; const af = Math.abs((a + len / 2) / L - u); if (af > ver) continue;
    if (stunts.some(q => a < q.u * L + STUNT[q.k] + 34 && b > q.u * L - 34)) continue;
    let m = 0; const i0 = Math.floor((a - marge) / L * n), i1 = Math.ceil((b + marge) / L * n); for (let j = i0; j <= i1; j++) m = Math.max(m, kr[mod(j, n)]); if (m > (k === 'looping' ? 0.03 : 0.036)) continue;
    let vrij = true; for (let j = Math.floor(a / L * n); vrij && j <= Math.ceil(b / L * n); j += 3) { const q = lijn[mod(j, n)]; for (let g = 0; g < n; g += 2) { const bo = Math.abs(mod(j, n) - g), boog = Math.min(bo, n - bo) / n * L; if (boog > 46 && Math.hypot(q[0] - lijn[g][0], q[1] - lijn[g][1]) < wijd) { vrij = false; break; } } } if (!vrij) continue;
    const w = af * 3 + m * 12; if (w < bw) { bw = w; best = +(a / L).toFixed(4); }
  }
  return best;
}
// Een eerste vulling, die je daarna zelf kan aanpassen.
export function vulling(lijn) {
  const items = [], L = lijn.L; for (const [k, u] of [['looping', 0.36], ['schroef', 0.7]]) { const p = plekStunt(k, u, lijn, items); if (p !== null) items.push({ k, u: p }); }
  const vrij = u => u * L > 45 && u * L < L - 20 && !items.some(q => STUNT[q.k] && u * L > q.u * L - 24 && u * L < q.u * L + STUNT[q.k] + 14); let n = 0; const rij = ['hek', 'rots', 'boost', 'rots', 'hek', 'boost'];
  for (let s = 58; s < L - 24; s += 46) { const u = +(s / L).toFixed(4); if (!vrij(u)) continue; const k = rij[n % 6]; items.push(k === 'hek' ? { k, u } : { k, u, d: n % 4 < 2 ? 2.6 : -2.6 }); n++; }
  return items;
}
