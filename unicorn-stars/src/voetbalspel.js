// Voetbal, 3 tegen 3, zonder beeld: regels, bal en computerspelers. voetbal.js tekent wat hier gebeurt.
// Het veld ligt langs x. Ploeg 0 valt aan naar +x, ploeg 1 naar -x. Er is geen buitenspel en de bal botst terug van de boord.
export const L = 27, B = 16.5, HOEK = 5.5, DB = 3.9, DH = 3.5, DIEP = 2.7, BAL = 0.46, G = 20, ROL = 5;
const hyp = Math.hypot, rnd = Math.random, kl = (x, a, b) => Math.min(b, Math.max(a, x)), draai = a => Math.atan2(Math.sin(a), Math.cos(a));
const gaus = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd()), kant = t => t ? -1 : 1;
// afstand van punt p tot het lijnstuk a-b, en hoe ver langs het stuk
const lijn = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-6, t = kl(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1); return [hyp(px - ax - dx * t, pz - az - dz * t), t]; };
export const WACHT = 60, MUUR = 2.4;   // een kracht per minuut, en de straal van een aarden muur
export const ZONE = 0.8, zoneBreed = niveau => 0.085 + 0.004 * (niveau - 1);

export class Spel {
  // o: { niveau: level van de unicorn, druk: -1..1 hoe sterk de tegenstander is, duur, tot, auto: ook ploeg 0 speelt zelf, meld(naam, gegevens) }
  constructor(o = {}) {
    Object.assign(this, { niveau: 1, druk: 0, duur: 150, tot: 5, auto: false, meld: () => {} }, o);
    this.sp = Array.from({ length: 6 }, (_, i) => ({ i, t: i < 3 ? 0 : 1, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, stun: 0, dash: 0, moe: 0, blind: 0, denk: rnd() * 0.3, doel: { x: 0, z: 0 }, rol: '', heb: 0, trap: 0, duik: 0, loop: 0, mik: 0 }));
    this.bal = { x: 0, y: BAL, z: 0, vx: 0, vy: 0, vz: 0, van: null, naar: null, laatst: null, los: 0, schot: null, krul: 0, spin: 0 };
    this.kr = [0, 1].map(t => ({ k: this.krachten?.[t] || null, t: t ? 22 + rnd() * 16 : 0 })); this.muren = []; this.vuur = [0, 0]; this.zon = [0, 0];
    this.stand = [0, 0]; this.klok = this.duur; this.t = 0; this.goud = false; this.mens = this.sp[0]; this.wissel = 0; this.knop = { x: 0, z: 0 }; this.laad = null; this.straks = null; this.traag = 1; this.traagT = 0; this.keeper = [null, null]; this.tel = { pas: [0, 0], aan: [0, 0], schot: [0, 0], paal: 0, red: [0, 0], onder: [0, 0], bezit: [0, 0] };
    this.aftrap(rnd() < 0.5 && !this.auto ? 0 : rnd() < 0.5 ? 0 : 1);
  }
  ploeg(t) { return t ? [this.sp[3], this.sp[4], this.sp[5]] : [this.sp[0], this.sp[1], this.sp[2]]; }
  snel(p) { return (this.vuur[p.t] > 0 ? 1.42 : 1) * (p.t ? 8.75 + 0.75 * this.druk : 9.3) * (p.t ? 1 : 1 + 0.008 * (this.niveau - 1)); }
  aftrap(t) {
    this.fase = 'aftrap'; this.ft = 1.5; this.laad = null; this.straks = null; this.traag = 1; this.traagT = 0; this.muren = []; this.vuur = [0, 0]; this.zon = [0, 0];
    for (const u of [0, 1]) { const s = kant(u); [[-1.4, 0], [-9.5, u === t ? 7.5 : -7], [-L + 3, 0]].forEach(([x, z], i) => { const p = this.ploeg(u)[i]; Object.assign(p, { x: s * (x - (u === t || i ? 0 : 5.2)), z: s * z, y: 0, vx: 0, vz: 0, vy: 0, yaw: s * Math.PI / 2, stun: 0, dash: 0, moe: 0, blind: 0, heb: 0, duik: 0, loop: 0, mik: 0, ijs: 0, flits: 0, doel: { x: s * x, z: s * z } }); }); } this.bal.magneet = null;
    const p = this.ploeg(t)[0]; Object.assign(this.bal, { x: 0, y: BAL, z: 0, vx: 0, vy: 0, vz: 0, naar: null, los: 0, schot: null, krul: 0, van: null, laatst: null }); this.pak(p, true); this.keeper = [this.sp[2], this.sp[5]]; if (!t) this.mens = p; else this.mens = this.sp[0]; this.meld('aftrap', { t });
  }

  // ---------- waarde van een plek ----------
  hoekje(x, z, t) { const d = Math.max(0.5, L - kant(t) * x); return Math.atan2(DB - z, d) - Math.atan2(-DB - z, d); }
  waarde(x, z, t) { const a = this.hoekje(x, z, t); return 0.1 + 0.62 * kl(a / 1.25, 0, 1) ** 1.3 + 0.2 * (kant(t) * x + L) / (2 * L); }
  vrij(x, z, t, niet) { let m = 99; for (const q of this.ploeg(1 - t)) if (q !== niet) m = Math.min(m, hyp(q.x - x, q.z - z)); return m; }
  // hoe veilig is een pass: kan een tegenstander op tijd bij de lijn zijn?
  baan(ax, az, bx, bz, t) { const d = hyp(bx - ax, bz - az), v = this.pasSnel(d) * 0.85; let s = 1; for (const q of this.ploeg(1 - t)) { const [a, k] = lijn(q.x, q.z, ax, az, bx, bz); if (k < 0.04) continue; const r = 1.1 + Math.max(0, k * d / v - 0.18) * 6.2; s *= kl((a - r * 0.55) / (r * 0.75), 0, 1); } return s; }
  pasSnel(d) { return kl(Math.sqrt(49 + 2 * ROL * d), 9, 21); }
  // waar loopt een ploegmaat naartoe tegen dat de bal er is
  punt(p, m) { let x = m.x, z = m.z; for (let i = 0; i < 3; i++) { const d = hyp(x - p.x, z - p.z), tt = d / (this.pasSnel(d) * 0.85) * 0.9; x = m.x + m.vx * tt; z = m.z + m.vz * tt; } return [kl(x, -L + 1.2, L - 1.2), kl(z, -B + 1.2, B - 1.2)]; }

  // ---------- acties ----------
  pak(p, stil) {
    const b = this.bal, was = b.laatst, naar = b.naar; b.van = p; b.naar = null; b.schot = null; b.krul = 0; b.los = 0; p.heb = 0; p.blind = 0; p.duik = 0; if (naar && !stil) { if (naar.t === p.t) this.tel.aan[p.t]++; else this.tel.onder[p.t]++; } b.laatst = p; p.kreeg = naar === p && was ? was : null; p.loop = 0;
    if (!p.t && !this.auto) { this.mens = p; this.wissel = 0.6; } p.keus = rnd() * 0.25 + 0.28;
    if (!stil) this.meld('pak', { p, onderschept: !!naar && naar.t !== p.t });
    const w = this.straks; this.straks = null; if (w && !p.t && !this.auto && this.t - w.t < 0.9) { if (w.k === 'pas') this.pas(p, this.knop.x, this.knop.z); else if (w.k === 'schiet' && this.houdt) this.laden(); }
  }
  los(p, vx, vy, vz) { const b = this.bal; b.van = null; b.vx = vx; b.vy = vy; b.vz = vz; b.los = 0; b.laatst = p; b.krul = 0; p.blind = 0.38; p.trap = 0.35; }
  // Kiest zelf de beste ploegmaat: de richting van het stuur telt het zwaarst, daarna een vrije lijn.
  kiesMaat(p, dx, dz) {
    const l = hyp(dx, dz), fx = l > 0.25 ? dx / l : Math.sin(p.yaw), fz = l > 0.25 ? dz / l : Math.cos(p.yaw), w = l > 0.25 ? 1.25 : 0.35; let best = null, bs = -9;
    for (const m of this.ploeg(p.t)) { if (m === p) continue; const [x, z] = this.punt(p, m), d = hyp(x - p.x, z - p.z) || 1, s = ((x - p.x) * fx + (z - p.z) * fz) / d * w + this.baan(p.x, p.z, x, z, p.t) * 0.6 + kl(this.vrij(x, z, p.t) / 6, 0, 1) * 0.25 + kant(p.t) * (x - p.x) / 60; if (s > bs) { bs = s; best = m; } }
    return best;
  }
  pas(p, dx, dz, m = this.kiesMaat(p, dx, dz)) {
    const b = this.bal; if (b.van !== p || !m) return false; const [x, z] = this.punt(p, m), ax = b.x, az = b.z, d = hyp(x - ax, z - az) || 1, slordig = p.t ? 0.035 - 0.02 * this.druk : this.auto ? 0.03 : 0.012, h = Math.atan2(x - ax, z - az) + gaus() * slordig;
    // staat er iemand in de weg, dan gaat de bal er met een boogje over
    let lob = false; if (d > 7) for (const q of this.ploeg(1 - p.t)) { const [a, k] = lijn(q.x, q.z, ax, az, x, z); if (a < 1.5 && k > 0.12 && k < 0.82) lob = true; }
    if (lob) { const T = 0.55 + d * 0.035, v = d * 0.93 / T; this.los(p, Math.sin(h) * v, G * T / 2, Math.cos(h) * v); } else { const v = this.pasSnel(d); this.los(p, Math.sin(h) * v, 0.6, Math.cos(h) * v); }
    b.naar = m; m.doel = { x, z }; p.loop = 2.2; p.yaw = h; this.tel.pas[p.t]++; if (!p.t && !this.auto) { this.mens = m; this.wissel = 0.9; } this.meld('pas', { p, m, lob }); return true;
  }
  // Schot op doel. z en y: waar op de doellijn, v: snelheid. De keeper beslist nu welke kant hij op gaat.
  schiet(p, z, y, v, q) {
    const b = this.bal, s = kant(p.t), dx = s * L - b.x, dz = z - b.z, T = hyp(dx, dz) / v, soort = q > 0.97 ? p.soort : null, krul = soort === 'telekinese' ? -Math.sign(z || 1) * kl(26 - Math.abs(z), 0, 26) * 0.7 : 0;
    this.los(p, dx / T, (y - b.y + 0.5 * G * T * T) / T, (dz - 0.5 * krul * T * T) / T); b.krul = krul; b.naar = null; b.schot = { p, t: p.t, z, y, T, tijd: 0, q, soort, d: hyp(dx, dz) }; p.yaw = Math.atan2(dx, dz); p.trap = 0.45; this.tel.schot[p.t]++;
    const k = this.keeperVan(1 - p.t), skill = p.t ? 0.1 : 0.12 * this.druk; if (k) { const fout = rnd() < 0.17 - skill * 0.5 + 0.12 * q; k.duik = 0; k.reactie = kl((p.t ? 0.17 : 0.2) + rnd() * 0.16 - skill * 0.4 + ({ licht: 0.09, ijs: 0.12 }[soort] || 0), 0.1, 0.5) + (this.zon[p.t] > 0 ? 0.42 : 0); k.gok = fout || this.zon[p.t] > 0 && rnd() < 0.6 ? -Math.sign(z - k.z || 1) * 1.6 : 0; k.grijp = rnd(); }
    this.meld('schot', { p, q, soort, d: b.schot.d });
  }
  keeperVan(t) { const s = kant(t); let k = null, m = 1e9; for (const q of this.ploeg(t)) { const d = hyp(q.x + s * L, q.z) + (q.stun > 0 ? 4 : 0) + (q === this.keeper[t] ? 0 : 2.2); if (d < m) { m = d; k = q; } } return k; }

  // ---------- krachten: één keer per minuut ----------
  // Geeft true als de kracht gebruikt is. Kan ze nu niets doen, dan blijft ze gewoon klaarstaan.
  kracht(t = 0) {
    const K = this.kr[t], b = this.bal, s = kant(t); if (this.fase !== 'spel' || !K.k || K.t > 0) return false; const mijn = b.van?.t === t, l = this.ploeg(t), teg = this.ploeg(1 - t);
    const p = !t && !this.auto ? this.mens : mijn ? b.van : l.filter(q => q !== this.keeper[t] && !(q.stun > 0)).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z))[0] || l[0]; if (p.stun > 0.3 && K.k !== 'ijs') return false;
    if (K.k === 'telekinese') { if (mijn || b.naar?.t === t && !b.schot) return false; const c = b.van; if (c) { c.stun = 0.5; c.blind = 1; c.mik = 0; } if (!t && !this.auto) { this.mens = p; this.wissel = 2; } Object.assign(b, { van: null, schot: null, krul: 0, naar: p, los: 0, laatst: p, magneet: { p, t: 0 } }); }
    else if (K.k === 'aarde') { for (const q of teg) { if (q === this.keeperVan(1 - t)) continue; const dx = (mijn || q !== b.van ? b.x : -s * L) - q.x, dz = (mijn || q !== b.van ? b.z : 0) - q.z; this.muren.push({ x: q.x, z: q.z, hoek: Math.atan2(dx, dz), t: 4.6, duur: 4.6, van: t }); q.vx *= 0.2; q.vz *= 0.2; if (q === b.van) { q.mik = 0; } } }
    else if (K.k === 'licht') this.zon[t] = 13;
    else if (K.k === 'teleport') {
      let x, z; if (mijn) { const d = hyp(L - s * p.x, p.z); if (d < 9.5) return false; const nd = Math.max(8.5, d - 15), gx = s * L + (p.x - s * L) * nd / d, gz = p.z * nd / d; let w = -1; for (const dz of [0, -3, 3, -6, 6]) { const zz = kl(gz + dz, -B + 2, B - 2), v = Math.min(5, this.vrij(gx, zz, t)) - Math.abs(dz) * 0.12 - Math.abs(zz) * 0.05; if (v > w) { w = v; x = gx; z = zz; } } }
      else { const c = b.van; x = b.x - s * (c ? 1.5 : 0.8) + b.vx * 0.15; z = b.z + b.vz * 0.15; if (c) { c.stun = Math.max(c.stun, 0.35); c.mik = 0; } if (b.schot) { b.vx *= 0.2; b.vz *= 0.2; b.schot = null; } }
      this.meld('flits', { x: p.x, z: p.z, nx: x, nz: z, p }); p.x = kl(x, -L + 1, L - 1); p.z = kl(z, -B + 1, B - 1); p.flits = 0.5; p.stun = 0; p.vx *= 0.3; p.vz *= 0.3; if (mijn) { p.yaw = s * Math.PI / 2; b.x = p.x + s * 1.4; b.z = p.z; p.vast = 0.8; } else { if (!t && !this.auto) { this.mens = p; this.wissel = 1.5; } if (b.van) b.van.blind = 0.8; b.van = null; b.naar = null; b.x = p.x; b.z = p.z; b.y = BAL; this.pak(p); p.vast = 0.8; } }
    else if (K.k === 'ijs') { const k = this.keeperVan(1 - t); for (const q of teg) { q.ijs = q === k ? 1.7 : 3.1; q.stun = Math.max(q.stun, q.ijs); q.vx = q.vz = 0; q.mik = q.dash = q.duik = 0; } if (b.van && b.van.t !== t) { b.van.blind = 0.6; b.laatst = b.van; b.van = null; b.vx = b.vz = 0; b.los = 0; } }
    else if (K.k === 'vuur') this.vuur[t] = 5.5;
    K.t = WACHT; this.meld('kracht', { t, k: K.k, p }); return true;
  }
  // Wanneer gebruikt de computer zijn kracht?
  slim(t, dt) {
    const K = this.kr[t]; if (!K.k || K.t > 0 || rnd() > dt * 1.1) return; const b = this.bal, s = kant(t), mijn = b.van?.t === t, c = b.van, d = mijn ? hyp(L - s * c.x, c.z) : 99, gevaar = c && !mijn && hyp(c.x + s * L, c.z) < 15;
    if ({ telekinese: gevaar, aarde: gevaar || mijn && d < 24 && this.vrij(c.x, c.z, t) < 4.5, licht: mijn && d < 15, teleport: mijn && d > 13 && d < 32 || gevaar, ijs: gevaar || mijn && d < 17, vuur: mijn && d > 12 }[K.k]) this.kracht(t);
  }
  // Een aarden muur staat als een halve cirkel voor een tegenstander: hij moet eromheen. Zijn bal botst er ook op.
  aarde(dt) {
    for (let i = this.muren.length - 1; i >= 0; i--) { const m = this.muren[i]; m.t -= dt; if (m.t <= 0) { this.muren.splice(i, 1); continue; } const in_ = (x, z) => Math.abs(draai(Math.atan2(x - m.x, z - m.z) - m.hoek)) < 1.45;
      for (const p of this.ploeg(1 - m.van)) { const dx = p.x - m.x, dz = p.z - m.z, d = hyp(dx, dz) || 1e-3; if (Math.abs(d - MUUR) < 1 && in_(p.x, p.z)) { const n = d < MUUR ? MUUR - 1 : MUUR + 1; p.x = m.x + dx / d * n; p.z = m.z + dz / d * n; } }
      const b = this.bal; if (!b.magneet && (b.van || b.laatst)?.t !== m.van && b.y < 2.3) { const dx = b.x - m.x, dz = b.z - m.z, d = hyp(dx, dz) || 1e-3; if (Math.abs(d - MUUR) < 0.55 + BAL && in_(b.x, b.z)) { const u = d < MUUR ? -1 : 1, n = MUUR + u * (0.55 + BAL), nx = dx / d * u, nz = dz / d * u, vn = b.vx * nx + b.vz * nz; b.x = m.x + dx / d * n; b.z = m.z + dz / d * n; if (!b.van && vn < 0) { b.vx -= 1.5 * vn * nx; b.vz -= 1.5 * vn * nz; b.schot = null; b.krul = 0; if (vn < -5) this.meld('boord', { v: -vn }); } } } }
  }

  // ---------- de speler ----------
  // schietknop ingedrukt: laden als je de bal hebt, anders de bal afpakken
  drukSchiet() { this.houdt = true; const b = this.bal; if (this.fase !== 'spel') return; if (b.van === this.mens) this.laden(); else if (b.naar && !b.naar.t) this.straks = { k: 'schiet', t: this.t }; else this.tackel(this.mens); }
  drukPas() { if (this.fase !== 'spel') return; const b = this.bal; if (this.laad) { this.laad = null; this.traag = 1; } if (b.van === this.mens) this.pas(this.mens, this.knop.x, this.knop.z); else if (b.naar && !b.naar.t) this.straks = { k: 'pas', t: this.t }; else if (!(b.van && !b.van.t)) this.anders(); }
  anders() { const b = this.bal, l = this.ploeg(0).filter(p => p !== this.mens).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z)); this.mens = l[0]; this.wissel = 1.6; this.meld('wissel', {}); }
  laden() { const p = this.mens, d = hyp(L - p.x, p.z); this.laad = { t: 0, m: 0, dicht: d < 17.5, az: 0, ay: 0.7, wil: null }; const k = this.keeperVan(1), zij = Math.abs(k.z) > 0.5 ? -Math.sign(k.z) : p.z ? -Math.sign(p.z) : rnd() < 0.5 ? 1 : -1; this.laad.az = zij * 2; this.laad.zij = zij; this.meld('laden', { dicht: this.laad.dicht }); }
  // richten: zonder iets te doen kiest het spel de hoek die de keeper openlaat; met het stuur of door te slepen kies je zelf
  richt(x, y) { if (this.laad) this.laad.wil = hyp(x, y) > 0.25 ? [x, y] : null; }
  kwaliteit(m = this.laad?.m || 0) { const h = zoneBreed(this.niveau), a = Math.abs(m - ZONE) - h; return a <= 0 ? 1 : kl(1 - a / 0.5, 0, 0.93); }
  // hoe groot de ring is waarin de bal belandt: vanaf 11 meter wordt richten snel moeilijker
  spreiding(q, d, t = 0) { return (this.zon[t] > 0 ? 0.42 : 1) * (0.2 + (1 - q) * 2.3 + d * 0.014 + Math.max(0, d - 11) ** 1.3 * 0.27); }
  losSchiet() {
    this.houdt = false; const l = this.laad; if (!l) return; this.laad = null; const p = this.mens, b = this.bal; this.traag = 1; if (b.van !== p || this.fase !== 'spel') return;
    const q = this.kwaliteit(l.m), d = hyp(L - p.x, p.z), R = this.spreiding(q, d), a = rnd() * 6.2832, r = Math.sqrt(rnd()) * R, over = Math.max(0, l.m - ZONE - zoneBreed(this.niveau));
    this.traagT = l.dicht ? 0.95 : 0; this.traag = 1; this.schiet(p, l.az + Math.cos(a) * r, Math.max(0.35, l.ay + Math.sin(a) * r * 0.8 + over * 9), 13.5 + Math.min(l.m, ZONE + 0.1) * 15 + (q === 1 ? 3 : 0), q);
  }
  tackel(p) { if (p.moe > 0 || p.stun > 0 || p.dash > 0) return; const b = this.bal, dx = b.x + b.vx * 0.12 - p.x, dz = b.z + b.vz * 0.12 - p.z; p.dash = 0.32; p.moe = p.t ? 1.7 - 0.5 * this.druk + rnd() * 0.7 : 0.95; if (hyp(dx, dz) < 6) p.yaw = Math.atan2(dx, dz); p.gepakt = false; this.meld('tackel', { p }); }

  // ---------- computerspelers ----------
  // Wie de bal heeft: schieten, passen of dribbelen, naargelang wat het meeste oplevert.
  denkBal(p) {
    const t = p.t, s = kant(t), d = hyp(L - s * p.x, p.z), nu = this.waarde(p.x, p.z, t), druk = this.vrij(p.x, p.z, t), hoek = this.hoekje(p.x, p.z, t);
    if (p.mik > 0) return;
    let blok = 0; for (const q of this.ploeg(1 - t)) { const [a, k] = lijn(q.x, q.z, p.x, p.z, s * L, p.z * 0.25); if (k > 0.05 && k < 0.72 && a < 1.3) blok++; }
    const kans = kl(hoek / 1.05, 0, 1) * (blok ? 0.4 : 1);
    if (d < 16 && kans > 0.62 - kl(p.heb, 0, 3) * 0.05 && p.heb > 0.25) { p.mik = 0.42 + rnd() * 0.25 - (t ? 0.08 * this.druk : 0); this.meld('mik', { p }); return; }
    if (p.heb > p.keus) {
      let best = null, bw = 0; for (const m of this.ploeg(t)) { if (m === p || m.stun > 0) continue; const [x, z] = this.punt(p, m), l = hyp(x - p.x, z - p.z); if (l < 3.5) continue; const v = this.baan(p.x, p.z, x, z, t), open = kl(this.vrij(x, z, t) / 5, 0, 1); if (v < 0.42 && druk > 1.6) continue; let w = v ** 1.5 * this.waarde(x, z, t) * (0.5 + 0.5 * open); if (p.kreeg === m) w *= m.loop > 0 && s * (x - p.x) > 1 ? 1.2 : 0.74; if (s * x < -L + 6) w *= 0.6; if (w > bw) { bw = w; best = m; } }
      const blijf = nu * (0.42 + 0.58 * kl((druk - 1.2) / 3.4, 0, 1)) - kl(p.heb - 0.8, 0, 3) * 0.055; if (best && bw > blijf) { this.pas(p, 0, 0, best); return; }
    }
    let bx = 0, bz = 0, bs = -9; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, x = p.x + Math.sin(a) * 4, z = p.z + Math.cos(a) * 4; if (Math.abs(x) > L - 1.5 || Math.abs(z) > B - 1.5) continue; let g = 0; for (const q of this.ploeg(1 - t)) { const [e] = lijn(q.x + q.vx * 0.25, q.z + q.vz * 0.25, p.x, p.z, x, z); g += kl(1 - e / 3.6, 0, 1); } const w = this.waarde(x, z, t) * 1.5 - g * 0.42 + Math.cos(draai(a - p.yaw)) * 0.05; if (w > bs) { bs = w; bx = x; bz = z; } }
    p.doel = { x: bx, z: bz };
  }
  // Zonder bal, eigen ploeg heeft hem: één zoekt de diepte, de ander blijft aanspeelbaar achter de bal en is meteen de laatste man.
  denkVrij(p, c) {
    const t = p.t, s = kant(t), m = this.ploeg(t).find(q => q !== p && q !== c), diep = p.loop > 0 || !(m.loop > 0) && s * p.x > s * m.x; p.rol = diep ? 'diep' : 'steun'; let bs = -9, best = p.doel;
    for (let i = 0; i < 22; i++) {
      let x, z; if (!i) { x = p.doel.x; z = p.doel.z; } else { x = diep ? kl(s * c.x - 1 + rnd() * 13, -L + 5, L - 3.2) : kl(s * c.x - 11 + rnd() * 11, -L + 3, -L + 11); x *= s; z = (rnd() * 2 - 1) * (B - 2.4); }
      const l = hyp(x - c.x, z - c.z), w = this.baan(c.x, c.z, x, z, t) * 0.75 + kl(this.vrij(x, z, t) / 6, 0, 1) * 0.42 + this.waarde(x, z, t) * (diep ? 0.95 : 0.25) - kl(6 - l, 0, 6) * 0.11 - kl(l - 17, 0, 20) * 0.05 - hyp(x - p.x, z - p.z) * 0.017 - kl(7 - hyp(x - m.doel.x, z - m.doel.z), 0, 7) * 0.05 - (diep ? 0 : Math.abs(s * (c.x - x) - 7) * 0.02 + Math.abs(z) * 0.008) + (i ? 0 : 0.06);
      if (w > bs) { bs = w; best = { x, z }; }
    }
    p.doel = best;
  }
  // Tegenpartij heeft de bal: één jaagt, één dekt de gevaarlijkste man, één is de vrije keeper.
  verdedig(t) {
    const b = this.bal, s = kant(t), l = this.ploeg(t), bx = b.x + b.vx * 0.25, bz = b.z + b.vz * 0.25, dg = hyp(b.x + s * L, b.z), af = q => hyp(q.x - bx, q.z - bz) + (q.stun > 0 ? 6 : 0), k = this.keeper[t] = this.keeperVan(t); let over = l.filter(q => q !== k);
    const hoek = Math.atan2(bz, bx + s * L), uit = b.schot ? 0.9 : kl(dg * 0.2, 1.1, 5); k.rol = 'keeper'; k.doel = { x: kl(-s * L + Math.cos(hoek) * uit, -L + 0.9, L - 0.9), z: Math.sin(hoek) * uit * 0.95 };
    if (b.van && dg < 5.5 && af(k) < 4.2) { k.rol = 'jaag'; k.doel = { x: bx, z: bz }; }
    over.sort((a, c) => af(a) - af(c)); const jager = over[0], rest = over[1]; jager.rol = 'jaag'; const vr = 1.1; jager.doel = b.van ? { x: bx - s * vr * 0.6, z: bz } : { x: bx, z: bz };
    let g = null, gw = -1; for (const q of this.ploeg(1 - t)) { if (q === b.van || q === b.naar) continue; const w = this.waarde(q.x, q.z, 1 - t) + 0.25 * this.baan(b.x, b.z, q.x, q.z, 1 - t); if (w > gw) { gw = w; g = q; } } rest.rol = 'dek'; if (g) { const x = g.x + (b.x - g.x) * 0.24 - s * 1.2, z = g.z + (b.z - g.z) * 0.24; rest.doel = { x: kl(x, -L + 2, L - 2), z: z * 0.95 }; }
  }
  ai(p, dt) {
    const b = this.bal, t = p.t; p.denk -= dt;
    if (b.van === p) { if (p.mik > 0) { p.mik -= dt; if (p.mik <= 0) this.aiSchot(p); return; } if (p.denk <= 0) { p.denk = 0.12; this.denkBal(p); } }
    else if (b.van?.t === t || b.naar?.t === t) { if (b.naar === p) return; if (p.denk <= 0) { p.denk = 0.3 + rnd() * 0.12; this.denkVrij(p, b.van || b.naar); } }
    else if (b.van && p.rol !== 'keeper' && !(p.moe > 0) && !(b.van.vast > 0) && hyp(b.x - p.x, b.z - p.z) < 2.5 && rnd() < dt * (t ? 2.6 + 1.6 * this.druk : 2.2)) this.tackel(p);
  }
  aiSchot(p) { const s = kant(p.t), k = this.keeperVan(1 - p.t), zij = Math.abs(k.z) > 0.35 ? -Math.sign(k.z) : rnd() < 0.5 ? 1 : -1, q = kl(0.62 + gaus() * 0.2 + (p.t ? 0.14 * this.druk : 0), 0.1, 1), d = hyp(L - s * p.x, p.z), R = this.spreiding(q, d, p.t), a = rnd() * 6.2832, r = Math.sqrt(rnd()) * R; if (d < 13) this.traagT = Math.max(this.traagT, this.auto ? 0 : 0.5); this.schiet(p, zij * (2 + rnd() * 1.1) + Math.cos(a) * r, Math.max(0.35, 0.5 + rnd() * 1.6 + Math.sin(a) * r), 18 + q * 8, q); }

  // ---------- één stap ----------
  stap(echt) {
    const f = this.fase; this.t += echt;
    // slow motion terwijl je richt vlak voor doel, en even nadat er geschoten is
    let doelT = 1; if (this.laad) { const l = this.laad; l.t += echt; const f2 = (l.t / (l.dicht ? 0.95 : 0.8)) % 2; l.m = f2 < 1 ? f2 : 2 - f2; doelT = l.dicht ? (l.t > 2.6 ? 0.45 : 0.13) : 0.7; if (l.t > 4.2) this.losSchiet(); } else if (this.traagT > 0) { this.traagT -= echt; doelT = this.bal.schot ? 0.36 : 0.75; }
    this.traag += (doelT - this.traag) * Math.min(1, echt * (doelT < this.traag ? 16 : 7)); let dt = echt * this.traag;
    if (this.laad) this.mikken(echt);
    if (f === 'aftrap') { this.ft -= echt; if (this.ft <= 0) { this.fase = 'spel'; this.meld('fluit', {}); } dt = 0; }
    if (f === 'doel' || f === 'einde') { this.ft -= echt; if (f === 'doel' && this.ft <= 0) { if (this.goud || Math.max(...this.stand) >= this.tot) this.stop(); else this.aftrap(this.laatsteDoel === 0 ? 1 : 0); return; } }
    if (f === 'spel') { this.klok = this.goud ? this.klok + dt : Math.max(0, this.klok - dt); if (this.bal.van) this.tel.bezit[this.bal.van.t] += dt; if (!this.goud && this.klok <= 0 && !this.bal.schot && !this.laad) { if (this.stand[0] !== this.stand[1]) { this.stop(); return; } this.goud = true; this.klok = 0; this.meld('goud', {}); } }
    if (!dt) return; const n = Math.ceil(dt / 0.017); for (let i = 0; i < n; i++) this.fijn(dt / n);
  }
  stop() { this.fase = 'einde'; this.ft = 3; this.laad = null; this.traag = 1; this.traagT = 0; this.meld('einde', { stand: this.stand }); }
  mikken(dt) { const l = this.laad, p = this.mens, k = this.keeperVan(1); if (this.bal.van !== p) { this.laad = null; return; } let z, y; if (l.wil) { z = kl(l.wil[0] * 1.15, -1, 1) * (DB - 0.7); y = 0.55 + Math.max(0, l.wil[1]) * (DH - 1.35); } else { if (Math.abs(k.z) > 0.9) l.zij = -Math.sign(k.z); z = l.zij * (DB - 0.95); y = 0.75; } const c = 1 - Math.exp(-dt * 9); l.az += (z - l.az) * c; l.ay += (y - l.ay) * c; }
  fijn(dt) {
    const b = this.bal, vrijspel = this.fase === 'spel'; if (vrijspel) { for (const t of [0, 1]) if (!(b.van?.t === t || b.naar?.t === t && !b.schot)) this.verdedig(t); this.kiesMens(dt); }
    for (const p of this.sp) { if (vrijspel && !(p === this.mens && !this.auto)) this.ai(p, dt); this.loop(p, dt); }
    // spelers duwen elkaar opzij
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const p = this.sp[i], q = this.sp[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < 1.75 && d > 1e-4) { const k = (1.75 - d) / 2 / d; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; } }
    if (vrijspel) { for (const t of [0, 1]) { this.kr[t].t = Math.max(0, this.kr[t].t - dt); this.vuur[t] = Math.max(0, this.vuur[t] - dt); this.zon[t] = Math.max(0, this.zon[t] - dt); if (t || this.auto) this.slim(t, dt); } this.aarde(dt); }
    if (b.van) this.dribbel(dt); else this.vlieg(dt);
    if (vrijspel) this.duels(dt);
  }
  // Verdedigen: je speelt met wie het dichtst bij de bal is. De keeper blijft in zijn doel, tenzij je zelf naar hem wisselt.
  kiesMens(dt) { this.wissel = Math.max(0, this.wissel - dt); const b = this.bal; if (this.auto || b.van?.t === 0 || b.naar?.t === 0 || this.wissel > 0 || this.mens.dash > 0) return; const af = q => hyp(q.x - b.x, q.z - b.z) + (q.stun > 0 ? 5 : 0) + (q === this.keeper[0] ? 5 : 0); let n = this.mens; for (const q of this.ploeg(0)) if (af(q) < af(n) - (n === this.mens ? 2.6 : 0)) n = q; if (n !== this.mens) { this.mens = n; this.wissel = 0.8; } }
  loop(p, dt) {
    const b = this.bal, s = kant(p.t); let wx = 0, wz = 0, top = this.snel(p); p.ijs = Math.max(0, (p.ijs || 0) - dt); p.flits = Math.max(0, (p.flits || 0) - dt); p.stun = Math.max(0, p.stun - dt); p.moe = Math.max(0, p.moe - dt); p.blind = Math.max(0, p.blind - dt); p.trap = Math.max(0, p.trap - dt); p.loop = Math.max(0, p.loop - dt); p.vast = Math.max(0, (p.vast || 0) - dt); if (b.van === p) { p.heb += dt; top *= 0.9; }
    const naar = (x, z, rem = 1.6) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < 0.15) return; const k = Math.min(1, d / rem) / d; wx = dx * k; wz = dz * k; }, S = b.schot;
    if (S && S.t !== p.t && this.keeperVan(p.t) === p && this.fase === 'spel') { this.red(p, S, dt); return; }
    if (this.fase !== 'spel') { if (this.fase === 'doel' && p.feest) { p.yaw += dt * 5; } }
    else if (b.naar === p && b.van !== p) { const [x, z] = this.tegemoet(p); naar(x, z, 0.8); if (p === this.mens && !this.auto) { wx = wx * 0.85 + this.knop.x * 0.3; wz = wz * 0.85 + this.knop.z * 0.3; } top *= 1.06; }
    else if (p === this.mens && !this.auto) { if (this.laad) { wx = 0.45; wz = -p.z * 0.02; } else { wx = this.knop.x; wz = this.knop.z; } }
    else { naar(p.doel.x, p.doel.z, b.van === p ? 0.6 : 1.6); if (p.mik > 0) { wx = s * 0.35; wz = 0; } if (p.rol === 'keeper') top *= hyp(p.x + s * L, p.z) > 6 ? 1.18 : 0.95; }
    const m = hyp(wx, wz); if (m > 1) { wx /= m; wz /= m; }
    if (p.stun > 0) wx = wz = 0; if (p.dash > 0) { p.dash -= dt; wx = Math.sin(p.yaw) * 1.75; wz = Math.cos(p.yaw) * 1.75; if (p.dash <= 0 && !p.gepakt) p.stun = Math.max(p.stun, 0.28); }
    const g = Math.min(1, dt * (p.dash > 0 ? 18 : p.stun > 0 ? 5 : 6.5)); p.vx += (wx * top - p.vx) * g; p.vz += (wz * top - p.vz) * g; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(0, p.y + p.vy * dt); p.vy = p.y > 0 ? p.vy - G * dt : 0; if (p.duik && p.y <= 0) p.duik *= Math.exp(-dt * 6);
    const v = hyp(p.vx, p.vz); if (this.laad && p === this.mens) p.yaw += draai(Math.atan2(L - p.x, this.laad.az - p.z) - p.yaw) * Math.min(1, dt * 60); else if (p.mik > 0) p.yaw += draai(Math.atan2(s * L - p.x, -p.z) - p.yaw) * Math.min(1, dt * 10); else if (v > 0.7 && !(p.dash > 0)) p.yaw += draai(Math.atan2(p.vx, p.vz) - p.yaw) * Math.min(1, dt * 11); else if (p.rol === 'keeper' && b.van !== p) p.yaw += draai(Math.atan2(b.x - p.x, b.z - p.z) - p.yaw) * Math.min(1, dt * 6);
    this.rand(p, 0.9);
  }
  // De keeper: eerst reageren, dan naar de plek waar de bal hem voorbijkomt, en op het laatst duiken.
  red(p, S, dt) {
    const b = this.bal; p.reactie -= dt; if (p.reactie < 0 && !p.stun) { const vx = b.vx || 1e-3, tt = kl((p.x - b.x) / vx, 0, 1.5), z = b.z + b.vz * tt + 0.5 * b.krul * tt * tt + (p.gok || 0), y = b.y + b.vy * tt - 0.5 * G * tt * tt, dz = kl(z, -DB, DB) - p.z, wil = kl(dz * 9, -1, 1) * 10.2; p.vz += (wil - p.vz) * Math.min(1, dt * 13); p.vx *= Math.exp(-dt * 5); if (tt < 0.34 && Math.abs(dz) > 0.7 && !p.duik && p.y <= 0) { p.duik = Math.sign(dz); p.vy = y > 1.5 ? 6.2 : 3; this.meld('duik', { p }); } } else { p.vz *= Math.exp(-dt * 4); p.vx *= Math.exp(-dt * 4); }
    p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(0, p.y + p.vy * dt); p.vy = p.y > 0 ? p.vy - G * dt : 0; p.yaw += draai(Math.atan2(b.x - p.x, b.z - p.z) - p.yaw) * Math.min(1, dt * 8); this.rand(p, 0.9);
  }
  // waar kan ik de rollende bal het snelst oppikken
  tegemoet(p) { const b = this.bal, v = hyp(b.vx, b.vz), top = this.snel(p); if (v < 1) return [b.x, b.z]; for (let t = 0.05; t < 1.8; t += 0.09) { const r = Math.max(0, v * t - 0.5 * (b.y > 0.8 ? 0 : ROL) * t * t), x = kl(b.x + b.vx / v * r, -L + 0.8, L - 0.8), z = kl(b.z + b.vz / v * r, -B + 0.8, B - 0.8); if (hyp(x - p.x, z - p.z) < top * t + 0.6) return [x, z]; } return [b.x + b.vx * 0.4, b.z + b.vz * 0.4]; }
  rand(p, r) { const ax = Math.abs(p.x), az = Math.abs(p.z), cx = L - HOEK, cz = B - HOEK, R = HOEK - r; if (ax > cx && az > cz) { const d = hyp(ax - cx, az - cz); if (d > R) { p.x = Math.sign(p.x) * (cx + (ax - cx) / d * R); p.z = Math.sign(p.z) * (cz + (az - cz) / d * R); } } else { p.x = kl(p.x, -L + r, L - r); p.z = kl(p.z, -B + r, B - r); } }
  dribbel(dt) { const b = this.bal, p = b.van, v = hyp(p.vx, p.vz), tik = 0.16 * Math.sin(this.t * 13) * kl(v / 8, 0, 1), f = 1.42 + v * 0.03 + tik, x = p.x + Math.sin(p.yaw) * f, z = p.z + Math.cos(p.yaw) * f, k = Math.min(1, dt * 17), ox = b.x, oz = b.z; b.x += (kl(x, -L + BAL, L - BAL) - b.x) * k; b.z += (kl(z, -B + BAL, B - BAL) - b.z) * k; b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt; b.y += (BAL - b.y) * k; b.vy = 0; }
  vlieg(dt) {
    const b = this.bal; b.los += dt;
    if (b.magneet) { const m = b.magneet, p = m.p, dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz) || 1e-3, v = 15 + m.t * 30; m.t += dt; b.vx = dx / d * v; b.vz = dz / d * v; b.x += b.vx * dt; b.z += b.vz * dt; b.y += (0.9 + Math.min(1, d / 10) * 1.2 - b.y) * Math.min(1, dt * 6); b.vy = 0; if (d < 1.7 || m.t > 2) { b.magneet = null; b.naar = null; if (this.fase === 'spel') { p.stun = 0; this.pak(p); p.vast = 0.8; } } return; }
    if (b.schot) { b.schot.tijd += dt; if (b.schot.tijd > b.schot.T + 0.5) b.schot = null; } if (b.naar && b.los > 2.2) b.naar = null;
    b.vz += b.krul * dt; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const ax = Math.abs(b.x), s = Math.sign(b.x);
    if (b.y < BAL) { b.y = BAL; if (b.vy < -2.2) { this.meld('stuit', { v: -b.vy }); b.vy *= -0.55; } else b.vy = 0; const v = hyp(b.vx, b.vz), n = Math.max(0, v - ROL * dt); if (v > 0) { b.vx *= n / v; b.vz *= n / v; } b.krul = 0; }
    if (this.fase === 'doel') { // in het net
      if (ax > L) { const w = Math.sign(this.bal.x) || 1; if (ax > L + DIEP - BAL) { b.x = w * (L + DIEP - BAL); b.vx *= -0.12; b.vz *= 0.4; } if (Math.abs(b.z) > DB - BAL) { b.z = Math.sign(b.z) * (DB - BAL); b.vz *= -0.2; } if (b.y > DH - BAL) { b.y = DH - BAL; b.vy = -1; } } return; }
    // palen en lat
    if (ax > L - 1.2 && ax < L + 1.2) { for (const w of [-1, 1]) if (b.y < DH) this.paal(b.x - s * L, 0, b.z - w * DB); if (Math.abs(b.z) < DB) this.paal(b.x - s * L, b.y - DH, 0); }
    if (ax > L + BAL && Math.abs(b.z) < DB && b.y < DH && this.fase === 'spel') { this.doelpunt(s > 0 ? 0 : 1); return; }
    if (ax > L - BAL && !(Math.abs(b.z) < DB - 0.1 && b.y < DH - 0.1)) { const hoog = b.y > 1.3; if (b.schot && hoog && Math.abs(b.z) < DB + 2.5) this.meld('over', { t: b.schot.t }); if (ax > L + 0.6 && Math.abs(b.z) < DB + 0.6) { b.x = s * (L - BAL); } b.x = s * (L - BAL); if (b.vx * s > 0) { this.meld('boord', { v: Math.abs(b.vx) }); b.vx *= hoog ? -0.3 : -0.62; } b.schot = null; b.krul = 0; }
    if (Math.abs(b.z) > B - BAL) { b.z = Math.sign(b.z) * (B - BAL); if (b.vz * b.z > 0) { this.meld('boord', { v: Math.abs(b.vz) }); b.vz *= -0.66; } b.krul = 0; }
    const cx = L - HOEK, cz = B - HOEK, ex = Math.abs(b.x) - cx, ez = Math.abs(b.z) - cz, R = HOEK - BAL; if (ex > 0 && ez > 0) { const d = hyp(ex, ez); if (d > R) { const nx = Math.sign(b.x) * ex / d, nz = Math.sign(b.z) * ez / d, vn = b.vx * nx + b.vz * nz; b.x = Math.sign(b.x) * (cx + ex / d * R); b.z = Math.sign(b.z) * (cz + ez / d * R); if (vn > 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; } } }
  }
  paal(dx, dy, dz) { const b = this.bal, d = hyp(dx, dy, dz), r = BAL + 0.17; if (d >= r || d < 1e-4) return; const nx = dx / d, ny = dy / d, nz = dz / d, vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return; b.x += nx * (r - d); b.y += ny * (r - d); b.z += nz * (r - d); b.vx -= 1.62 * vn * nx; b.vy -= 1.62 * vn * ny; b.vz -= 1.62 * vn * nz; b.krul = 0; if (b.schot) { b.schot.paal = true; b.schot.T += 0.6; } this.tel.paal++; this.meld('paal', { x: b.x, y: b.y, z: b.z }); }
  doelpunt(t) { const b = this.bal, S = b.schot, p = b.laatst; this.stand[t]++; this.laatsteDoel = t; this.fase = 'doel'; this.ft = 4.2; this.laad = null; this.traagT = 0.8; b.naar = null; b.krul = 0; this.meld('doel', { t, p, eigen: p && p.t !== t, geluk: !!(S && (S.paal || S.geraakt && S.q < 0.8)), perfect: !!S && S.q === 1, soort: S?.soort }); b.schot = null; }
  // wie raakt de bal, en wie pakt hem af
  duels(dt) {
    const b = this.bal, S = b.schot; if (b.magneet) return;
    if (b.van) { const c = b.van; for (const p of this.ploeg(1 - c.t)) { if (!(p.dash > 0) || p.gepakt) continue; if (hyp(b.x - p.x - Math.sin(p.yaw) * 0.6, b.z - p.z - Math.cos(p.yaw) * 0.6) > 1.55) continue; p.gepakt = true; const lukt = rnd() < (c.vast > 0 ? 0.12 : p.t ? 0.56 + 0.14 * this.druk : 0.8); if (!lukt) { p.stun = 0.45; this.meld('mis', { p }); continue; } c.stun = 0.55; c.blind = 0.8; c.mik = 0; if (c === this.mens) this.laad = null; this.tel.onder[p.t]++; this.pak(p); p.vast = 0.9; this.meld('afgepakt', { p, c }); return; } return; }
    for (const p of this.sp) {
      if (p.blind > 0 || p.stun > 0.2) continue; const keeper = S && S.t !== p.t && p.y + 2.7 > b.y && this.keeperVan(p.t) === p, dx = b.x - p.x, dz = b.z - p.z;
      if (S && S.t !== p.t) { // een schot: tegenhouden met het lijf of met een duik
        const r = keeper ? (p.duik ? 1.62 : 1.3) : 0.95; if (hyp(dx, dz) > r || b.y > p.y + (keeper ? 2.9 : 2.1)) continue; p.blind = 0.25; const v = hyp(b.vx, b.vy, b.vz), moeilijk = 0.93 - (v - 20) * 0.012 - (S.q === 1 ? 0.12 : 0) - ({ aarde: 0.22, teleport: 0.18, vuur: 0.12 }[S.soort] || 0) - (this.zon[S.t] > 0 ? 0.5 : 0) - (this.goud ? kl(this.klok / 90, 0, 0.45) : 0) + (p.t ? 0 : 0.05);
        if (keeper && p.grijp > moeilijk) { S.geraakt = true; b.vx *= 0.72; b.vy = Math.abs(b.vy) * 0.4 + 1; if (S.soort === 'aarde') { p.stun = 1; p.vx = Math.sign(b.vx) * 5; } this.meld('glipt', { p }); continue; }
        this.tel.red[p.t]++; if (keeper) this.meld('redding', { p, v }); if (v < 19.5 && keeper || v < 13) { this.pak(p); p.vast = 1.2; return; } const n = Math.atan2(dx, dz), u = v * 0.38; S.geraakt = true; b.schot = null; b.krul = 0; b.laatst = p; b.vx = -Math.sign(b.vx) * u * (0.5 + rnd() * 0.5); b.vz = Math.sin(n) * u * 0.4 + (rnd() - 0.5) * 9; b.vy = 2 + rnd() * 3; return; }
      if (S) continue; const mijn = b.naar === p, v = hyp(b.vx, b.vz), r = mijn ? 1.95 : p.dash > 0 ? 1.8 : b.naar && b.naar.t !== p.t ? 1.25 : 1.5; if (hyp(b.x - p.x - Math.sin(p.yaw) * 0.55, b.z - p.z - Math.cos(p.yaw) * 0.55) > r || b.y > (mijn ? 2.5 : 1.7) + p.y) continue;
      if (b.naar && b.naar.t !== p.t && v > 10 && rnd() > 0.5) { p.blind = 0.35; continue; }   // te hard om te onderscheppen
      this.pak(p); return;
    }
  }
}
