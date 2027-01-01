// Tekenscherm: eigen teken voor de schouder en de bil van de unicorn.
import * as T from 'three';
export const MAAT = 256;
const LICHT = '#8ff0ff';
export const KLEUREN = ['#8ff0ff', '#ffffff', '#ffd23c', '#ff8a3d', '#ff4d6d', '#ff8fd0', '#9b6bff', '#3f7bff', '#3fd07a', '#1d1238'];
export const VORMEN = ['ster', 'bliksem', 'hart', 'maan', 'spiraal', 'vlam', 'pootje', 'diamant'];
const doek = () => { const c = document.createElement('canvas'); c.width = c.height = MAAT; return c; };
// vormen op een vlak van -1 tot 1
export function vorm(x, naam, cx, cy, r, kleur) {
  x.save(); x.translate(cx, cy); x.scale(r, r); x.fillStyle = x.strokeStyle = kleur; x.lineCap = x.lineJoin = 'round'; x.beginPath();
  if (naam === 'ster') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.45 : 1; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); x.lineWidth = 0.16; x.stroke(); }
  if (naam === 'bliksem') { for (const [a, b] of [[0.2, -1], [-0.6, 0.15], [-0.08, 0.15], [-0.25, 1], [0.62, -0.25], [0.08, -0.25]]) x.lineTo(a, b); x.closePath(); x.fill(); x.lineWidth = 0.12; x.stroke(); }
  if (naam === 'hart') { x.moveTo(0, 0.9); x.bezierCurveTo(-1.5, -0.1, -0.85, -1.1, 0, -0.45); x.bezierCurveTo(0.85, -1.1, 1.5, -0.1, 0, 0.9); x.fill(); }
  if (naam === 'maan') { x.arc(0, 0, 0.95, 0.9, 5.4); x.arc(0.42, -0.18, 0.72, 5.0, 1.35, true); x.closePath(); x.fill(); }
  if (naam === 'spiraal') { x.lineWidth = 0.24; for (let i = 0; i <= 70; i++) { const a = i / 70 * Math.PI * 4.1, q = 0.06 + i / 70 * 0.82; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.stroke(); }
  if (naam === 'vlam') { x.moveTo(0, 1); x.bezierCurveTo(-1, 0.95, -0.95, 0, -0.42, -0.35); x.bezierCurveTo(-0.4, 0, -0.2, 0.05, -0.12, -0.1); x.bezierCurveTo(-0.25, -0.6, 0.1, -0.85, 0.2, -1.05); x.bezierCurveTo(0.2, -0.5, 0.95, -0.1, 0.72, 0.5); x.bezierCurveTo(0.6, 0.85, 0.3, 1, 0, 1); x.fill(); }
  if (naam === 'pootje') { x.ellipse(0, 0.38, 0.55, 0.45, 0, 0, 7); x.fill(); for (const [a, b] of [[-0.72, -0.12], [-0.27, -0.55], [0.27, -0.55], [0.72, -0.12]]) { x.beginPath(); x.ellipse(a, b, 0.2, 0.28, a * 0.5, 0, 7); x.fill(); } }
  if (naam === 'diamant') { x.moveTo(0, -1); x.lineTo(0.68, 0); x.lineTo(0, 1); x.lineTo(-0.68, 0); x.closePath(); x.fill(); x.lineWidth = 0.1; x.stroke(); }
  x.restore();
}
// het teken dat er standaard op staat: haak vooraan, spiraal achteraan
export function standaard(kind) {
  const a = doek(), b = doek();
  if (kind === 'licht') { const x = b.getContext('2d'); x.translate(128, 128); x.fillStyle = '#ffc23a'; x.beginPath(); x.arc(0, 0, 38, 0, 7); x.fill(); for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); x.beginPath(); x.moveTo(-12, -52); x.quadraticCurveTo(0, -112, 12, -52); x.closePath(); x.fill(); } return [a, b]; }
  const op = (c, f) => { const x = c.getContext('2d'); x.translate(128, 128); x.lineCap = x.lineJoin = 'round'; f(x); };
  if (kind === 'ijs') { for (const [c, r] of [[a, 78], [b, 100]]) op(c, x => { x.strokeStyle = '#ffffff'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); x.stroke(); x.lineWidth = 9; for (const [y, l] of [[0.45, 0.26], [0.72, 0.2]]) { x.beginPath(); x.moveTo(-r * l, -r * (y + l * 0.9)); x.lineTo(0, -r * y); x.lineTo(r * l, -r * (y + l * 0.9)); x.stroke(); } } }); return [a, b]; }
  if (kind === 'vuur') { for (const [c, r] of [[a, 76], [b, 100]]) op(c, x => { vorm(x, 'vlam', 0, 0, r, '#ff7a1a'); vorm(x, 'vlam', 2, r * 0.3, r * 0.58, '#ffe24a'); }); return [a, b]; }
  if (kind === 'teleport') { for (const [c, r] of [[a, 74], [b, 100]]) op(c, x => { for (let i = 0; i < 3; i++) { x.strokeStyle = ['#ffffff', '#ff8df0', '#8dfff0'][i]; x.lineWidth = 13 - i * 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(0, 0, r * (0.95 - i * 0.32), k * 2.094 + i * 0.7, k * 2.094 + i * 0.7 + 1.35); x.stroke(); } } }); return [a, b]; }
  if (kind !== 'telekinese') return [a, b];
  const p = (c, f, n, w) => { const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; for (const [k, kl] of [[2.1, 'rgba(80,200,255,.22)'], [1, LICHT]]) { x.strokeStyle = kl; for (let i = 1; i <= n; i++) { const q = i / n, [x0, y0] = f(q - 1 / n), [x1, y1] = f(q); x.lineWidth = w(q) * k; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); } } };
  p(a, q => { const t = q * Math.PI * 3.15, r = 10 + q * 52, k = Math.max(0, q - 0.8) / 0.2; return [128 + Math.cos(t + 1.9) * r - k * 26, 150 + Math.sin(t + 1.9) * r - k * 62]; }, 90, q => 17 - Math.max(0, q - 0.7) * 38);
  p(b, q => { const t = q * Math.PI * 4.0, r = 8 + q * 78; return [126 + Math.cos(t + 2.6) * r, 124 + Math.sin(t + 2.6) * r]; }, 120, q => 18 - Math.max(0, q - 0.8) * 50);
  return [a, b];
}
export async function uitTekst(url) {
  const c = doek(); if (!url) return c;
  await new Promise(ok => { const i = new Image(); i.onload = () => { c.getContext('2d').drawImage(i, 0, 0, MAAT, MAAT); ok(); }; i.onerror = ok; i.src = url; }); return c;
}
export const alsTextuur = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

export class TekenScherm {
  constructor($, { bijwerken, geluid }) {
    this.$ = $; this.bij = bijwerken; this.k = KLEUREN[0]; this.w = 18; this.soort = 'pen'; this.plek = 0; this.oud = [];
    const cv = this.cv = $('tekendoek'); cv.width = cv.height = MAAT; this.x = cv.getContext('2d', { willReadFrequently: true });
    KLEUREN.forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'verf'; b.style.background = k; b.dataset.k = k; b.setAttribute('aria-label', 'Kleur'); b.onclick = () => { this.k = k; if (this.soort === 'gum') this.soort = 'pen'; this.knoppen(); geluid(); }; $('verven').append(b); });
    VORMEN.forEach(v => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 80; vorm(c.getContext('2d'), v, 40, 40, 28, '#fff'); b.type = 'button'; b.className = 'gereed'; b.dataset.s = v; b.setAttribute('aria-label', v); b.append(c); b.onclick = () => { this.soort = v; this.knoppen(); geluid(); }; $('vormen').append(b); });
    for (const b of document.querySelectorAll('#tekenen [data-w]')) b.onclick = () => { this.w = +b.dataset.w; this.knoppen(); geluid(); };
    for (const id of ['pen', 'gum']) $(id).onclick = () => { this.soort = id; this.knoppen(); geluid(); };
    $('terug').onclick = () => { const o = this.oud.pop(); if (!o) return; if (o.p !== this.plek) this.kies(o.p); this.x.putImageData(o.d, 0, 0); this.klaar(); geluid(); };
    $('wis').onclick = () => { this.bewaar(); this.x.clearRect(0, 0, MAAT, MAAT); this.klaar(); geluid(); };
    for (const b of document.querySelectorAll('#tekenen [data-p]')) b.onclick = () => { this.kies(+b.dataset.p); geluid(); };
    let id = null, l = null, m = null; const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * MAAT, (e.clientY - r.top) / r.height * MAAT]; };
    cv.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch { /* */ } this.bewaar(); const p = pt(e);
      if (this.soort !== 'pen' && this.soort !== 'gum') { vorm(this.x, this.soort, p[0], p[1], 22 + this.w * 1.7, this.k); this.klaar(); geluid(); return; } l = m = p; this.streep(p, p, p); this.klaar(); });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id || !l) return; for (const q of e.getCoalescedEvents?.() || [e]) { const p = pt(q), n = [(l[0] + p[0]) / 2, (l[1] + p[1]) / 2]; this.streep(m, l, n); l = p; m = n; } this.klaar(); });
    const eind = e => { if (e.pointerId === id) { id = null; l = null; } }; cv.addEventListener('pointerup', eind); cv.addEventListener('pointercancel', eind);
  }
  streep(a, c, b) { const x = this.x; x.save(); if (this.soort === 'gum') x.globalCompositeOperation = 'destination-out'; x.strokeStyle = this.k; x.lineWidth = this.w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...c, b[0] + 0.01, b[1]); x.stroke(); x.restore(); }
  bewaar() { this.oud.push({ p: this.plek, d: this.x.getImageData(0, 0, MAAT, MAAT) }); if (this.oud.length > 25) this.oud.shift(); }
  klaar() { const x = this.doeken[this.plek].getContext('2d'); x.clearRect(0, 0, MAAT, MAAT); x.drawImage(this.cv, 0, 0); this.gewijzigd = true; this.$('terug').disabled = !this.oud.length; this.bij(this.doeken); }
  kies(p) { this.plek = p; this.x.clearRect(0, 0, MAAT, MAAT); this.x.drawImage(this.doeken[p], 0, 0); this.knoppen(); this.opPlek?.(p); }
  open(doeken, vacht) { this.doeken = doeken; this.oud = []; this.gewijzigd = false; this.$('tekendoek').style.background = vacht; this.$('terug').disabled = true; this.kies(0); }
  zet(doeken) { this.bewaar(); this.doeken = doeken; this.x.clearRect(0, 0, MAAT, MAAT); this.x.drawImage(doeken[this.plek], 0, 0); this.oud = []; this.klaar(); }
  knoppen() { for (const b of document.querySelectorAll('.verf')) b.classList.toggle('nu', b.dataset.k === this.k); for (const b of document.querySelectorAll('#tekenen [data-s]')) b.classList.toggle('nu', b.dataset.s === this.soort); for (const b of document.querySelectorAll('#tekenen [data-w]')) b.classList.toggle('nu', +b.dataset.w === this.w); for (const b of document.querySelectorAll('#tekenen [data-p]')) b.classList.toggle('nu', +b.dataset.p === this.plek); }
}
