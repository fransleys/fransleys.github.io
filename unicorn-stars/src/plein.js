// Het plein als beginpunt: te voet of op je unicorn rondlopen, kiezen in de stal en de tent, en door een poort naar een spel.
import * as T from 'three';
import { bouwPlein, bordje, poortbord, doek, POORTEN, STAL, TENT, KIST, BRON, VERF, bij } from './pleinbouw.js';
import { Unicorn } from './unicorn.js';
import { Loper } from './loper.js';
import * as G from './save.js';
import { Kisten } from './kisten.js';
const S = G.state, draai = a => Math.atan2(Math.sin(a), Math.cos(a)), klem = T.MathUtils.clamp, v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3();
const UNI = Object.fromEntries(G.UNICORNS.map(u => [u.id, u.naam]));

export class Plein {
  // roep: { poort(id), neem(soort, id), hint(tekst), knop(tekst | '', soort), stap(op), geluid(naam, volume, toon), vonk(plek, n) }
  constructor(scene, W, me, hue, roep) {
    this.me = me; this.roep = roep; this.hue = hue; this.b = bouwPlein(W.props, W.rnd); this.W = W; scene.add(this.b.groep); this.t = 0; this.kisten = new Kisten(this.b.groep, W, G, roep);
    this.p = { x: 0, z: 30, y: 0, vy: 0, yaw: Math.PI, v: 0 }; this.op = false; this.cam = Math.PI; this.paard = { x: 0, z: 0, yaw: 0, v: 0, komt: false }; this.doel = null; this.dicht = null; this.stil = 0; this.camP = new T.Vector3(); this.camL = new T.Vector3(); this.vlucht = 0;
    this.loper = new Loper(S.ruiter || 'ridder'); this.loper.pak(); scene.add(this.loper.root);
    this.dieren = G.UNICORNS.map((k, i) => { const u = new Unicorn(k.id), s = this.b.stallen[i]; u.root.position.set(s.x, 0.12, s.z); u.root.rotation.y = s.yaw - Math.PI / 2; this.b.groep.add(u.root); return { id: k.id, u, s }; });
    this.poppen = G.RUITERS.map((k, i) => { const l = new Loper(k.id), s = this.b.voetstuk[i]; l.root.position.set(s.x, s.y, s.z); l.root.rotation.y = s.yaw - Math.PI / 2; this.b.groep.add(l.root); return { id: k.id, l, s }; });
    const slot = doek(128, 128, x => { x.lineWidth = 15; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 48, 24, Math.PI, 0); x.moveTo(40, 48); x.lineTo(40, 66); x.moveTo(88, 48); x.lineTo(88, 66); x.stroke(); x.fillStyle = '#ffc93c'; x.beginPath(); x.roundRect(24, 60, 80, 58, 15); x.fill(); x.fillStyle = '#4a2500'; x.beginPath(); x.arc(64, 88, 9, 0, 7); x.fill(); }), sm = new T.SpriteMaterial({ map: slot, transparent: true, toneMapped: false, fog: false });
    for (const o of [...this.dieren, ...this.poppen]) { o.slot = new T.Sprite(sm); o.slot.scale.setScalar(1.15); o.slot.position.set(o.s.x + Math.sin(o.s.yaw) * (o.u ? 1.6 : 0.9), o.u ? 2.1 : 2.4, o.s.z + Math.cos(o.s.yaw) * (o.u ? 1.6 : 0.9)); this.b.groep.add(o.slot); }
    // plekken waar je iets kan doen
    this.plek = [...POORTEN.map(p => ({ soort: 'poort', id: p.id, p, x: p.x + Math.sin(p.yaw) * 4, z: p.z + Math.cos(p.yaw) * 4, r: p.dicht ? 5.5 : 0, top: 6 })),
      ...this.dieren.map(d => ({ soort: 'dier', id: d.id, x: d.s.voor.x, z: d.s.voor.z, r: 3, top: 2 })), ...this.poppen.map(d => ({ soort: 'pop', id: d.id, x: d.s.voor.x, z: d.s.voor.z, r: 2, top: 2, tx: d.s.x, tz: d.s.z })),
      { soort: 'kist', x: KIST.x, z: KIST.z + 6, r: 8.2, mx: KIST.x, mz: KIST.z, top: 2.5 }, { soort: 'bron', x: BRON.x - 4.4, z: BRON.z + 0.6, r: 4.6, mx: BRON.x, mz: BRON.z, top: 4 }, { soort: 'verf', ...(({ x, z }) => ({ x, z }))(bij(VERF, 0, 3.6)), r: 3.6, top: 3 }];
    this.weg();
  }
  weg() { this.aan = false; this.b.groep.visible = false; this.loper.root.visible = false; }
  // vanaf: null (eerste keer: te voet voor de stal) of de poort waar je uit komt
  open(vanaf) {
    this.aan = true; this.b.groep.visible = true; this.dicht = null; this.doel = null; this.paard.komt = false; const p = this.p, g = POORTEN.find(k => k.id === vanaf); p.v = p.vy = p.y = 0; this.stil = 0.8;
    if (g) { p.x = g.x * 0.44; p.z = g.z * 0.44; p.yaw = g.yaw + Math.PI; this.stap(true, true); this.cam = p.yaw; this.vlucht = 0; } else if (vanaf) this.stap(this.op, true);
    else if (!vanaf) { p.x = 0; p.z = 30; p.yaw = this.cam = Math.PI; this.stap(false, true); this.naarStal(); this.vlucht = 3.4; }
    this.camP.set(0, 0, 0); this.kisten.ververs(); this.ververs();
  }
  naarStal() { const s = this.dieren.find(d => d.id === S.unicorn).s; Object.assign(this.paard, { x: s.x, z: s.z, yaw: s.yaw, v: 0, thuis: true }); }
  // op- of afstappen
  stap(op, stilletjes) { this.op = op; this.me.u.setRider(op ? S.ruiter || 'ridder' : null); this.loper.zet(S.ruiter || 'ridder'); this.loper.root.visible = this.aan && !op; if (op) { this.paard.thuis = false; this.paard.komt = false; } if (!stilletjes) { this.p.vy = 5; this.p.y = 0.02; this.roep.geluid('jump', 0.4); } this.roep.stap(op); this.dicht = null; }
  roepen() {
    const p = this.p, q = this.paard; if (this.op) { const r = this.p.yaw - Math.PI / 2; Object.assign(q, { x: p.x, z: p.z, yaw: p.yaw, v: 0, komt: false, thuis: false }); p.x += Math.sin(r) * 1.7; p.z += Math.cos(r) * 1.7; this.stap(false); return; }
    q.komt = true; q.thuis = false; this.loper.zwaai = 1.2; this.roep.geluid('power', 0.35, 1.7); this.roep.hint(`${S.naam} komt eraan!`, 2);
  }
  springen() { if (this.p.y <= 0.01) { this.p.vy = this.op ? 9.5 : 7.5; this.p.y = 0.02; this.roep.geluid('jump', 0.45, this.op ? 1 : 1.25); } }
  // tik op iets in beeld: de ruiter loopt er zelf naartoe
  tik(x, y, cam) {
    let beste = null, bd = Math.min(innerWidth, innerHeight) * 0.16; for (const k of this.plek) { v1.set(k.p ? k.p.x : k.tx ?? k.mx ?? k.x, k.top * 0.6, k.p ? k.p.z : k.tz ?? k.mz ?? k.z).project(cam); if (v1.z > 1 || Math.abs(v1.x) > 1.1) continue; const d = Math.hypot((v1.x + 1) / 2 * innerWidth - x, (1 - v1.y) / 2 * innerHeight - y); if (d < bd) { bd = d; beste = k; } }
    if (beste) { this.doel = beste; this.fase = 0; this.vast = 0; this.roep.geluid('crystal', 0.25, 1.5); }
  }
  _botsen(p, r) {
    let raak = false; for (const [x, z, s] of this.b.cirkels) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = s + r; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; raak = true; } }
    // stal: enkel de achterkant en zijkanten houden tegen, in de boxen mag je binnen
    { const c = Math.cos(STAL.yaw), s = Math.sin(STAL.yaw), dx = p.x - STAL.x, dz = p.z - STAL.z, u = dx * c - dz * s, v = dx * s + dz * c, a = 9.5 + r; if (Math.abs(u) < a && v < 0.6 + r && v > -8 - r) { let nu = u, nv = v; if (v > -2.5) nv = 0.6 + r; else if (Math.abs(u) > 8.4) nu = Math.sign(u) * a; else nv = -8 - r; p.x = STAL.x + nu * c + nv * s; p.z = STAL.z - nu * s + nv * c; raak = true; } }
    // de rand van het plein, met de laan naar het kasteel
    const d = Math.hypot(p.x, p.z), laan = p.z < -30 && p.z > -121; if (laan && Math.abs(p.x) < 14 && d > 38) { const b = p.z < -72 ? 9.6 : 8 + 0; p.x = klem(p.x, -b, b); } else if (d > 45) { p.x *= 45 / d; p.z *= 45 / d; raak = true; } p.z = Math.max(p.z, -120); return raak;
  }
  update(dt, sx, sy, vrij = true) {
    this.t += dt; const p = this.p, b = this.b, q = this.paard; b.gordijn.value = this.t; this.stil = Math.max(0, this.stil - dt); if (this.vlucht > 0) { this.vlucht = Math.max(0, this.vlucht - dt); if (Math.hypot(sx, sy) > 0.2) this.vlucht = Math.min(this.vlucht, 0.6); }
    let m = Math.min(1, Math.hypot(sx, sy)), wil = p.yaw; if (!vrij) m = 0;
    if (m > 0.12) { this.doel = null; const c = this.cam, fx = Math.sin(c), fz = Math.cos(c); wil = Math.atan2(fx * sy - fz * sx, fz * sy + fx * sx); }
    else if (this.doel && vrij) { // automatisch lopen naar waar je tikte
      const k = this.doel, laan = p.z < -37 && Math.abs(p.x) < 12, door = k.p && !k.p.dicht && this.fase && !laan, gx = laan ? 0 : door ? k.p.x - Math.sin(k.p.yaw) * 2 : k.x, gz = laan ? -26 : door ? k.p.z - Math.cos(k.p.yaw) * 2 : k.z, dx = gx - p.x, dz = gz - p.z, l = Math.hypot(dx, dz); m = Math.min(1, 0.35 + l / 6); wil = Math.atan2(dx, dz) + (this.vast > 0 ? this.om : 0); this.vast = Math.max(0, (this.vast || 0) - dt);
      if (l < (this.op ? 1.3 : 0.7)) { if (k.p && !k.p.dicht && !this.fase) this.fase = 1; else { this.doel = null; m = 0; } }
    } else m = 0;
    if (m > 0.12) p.yaw += draai(wil - p.yaw) * Math.min(1, dt * (this.op ? 6 : 13));
    const top = this.op ? 12.5 : 4.8, w = m > 0.12 ? m * top * (this.op ? 0.55 + 0.45 * Math.max(0, Math.cos(draai(wil - p.yaw))) : 1) : 0; p.v += (w - p.v) * Math.min(1, dt * (this.op ? 3.2 : 9)); if (p.v < 0.05) p.v = 0;
    const ox = p.x, oz = p.z; p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; if (this._botsen(p, this.op ? 0.95 : 0.5) && this.doel) { const wx = p.x - ox, wz = p.z - oz; if (Math.hypot(wx, wz) < p.v * dt * 0.6 && !(this.vast > 0)) { this.vast = 0.7; this.om = (this.om || 1.25) * (Math.random() < 0.25 ? -1 : 1); } }
    this.kisten.raak(p, this.op ? 0.7 : 0.4); this.kisten.stap(dt, p, () => { if (S.kistUitleg < 4) { S.kistUitleg++; this.roep.hint('Een kist! Spring erop om ze te openen.', 5); } });
    if (p.y > 0 || p.vy > 0) { p.vy -= 23 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vy = 0; }
    // je unicorn komt aangelopen als je roept
    if (!this.op) {
      if (q.komt) { const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz); q.yaw += draai(Math.atan2(dx, dz) - q.yaw) * Math.min(1, dt * 7); q.v += (Math.min(16, 4 + l * 1.6) - q.v) * Math.min(1, dt * 4); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt; this._botsen(q, 0.95); if (l < 2.4) { p.x = q.x; p.z = q.z; p.yaw = q.yaw; p.v = q.v * 0.3; this.stap(true); } else if ((q.wacht = (q.wacht || 0) + dt) > 5) { q.wacht = 0; q.x = p.x; q.z = p.z; } }
      else { q.v = 0; q.wacht = 0; }
    }
    // figuren op hun plaats
    const u = this.me.u; if (this.op) { u.root.position.set(p.x, p.y, p.z); u.root.rotation.set(0, p.yaw - Math.PI / 2, 0); if (p.y > 0) u.root.rotateZ(klem(p.vy * 0.035, -0.28, 0.3)); u.roll = klem(draai(wil - p.yaw) * -0.35 * (p.v / 12), -0.3, 0.3); u.root.rotateX(u.roll * 0.6); u.update(dt, p.v, p.y > 0.15 ? 1 : 0); }
    else { this.loper.root.position.set(p.x, p.y, p.z); this.loper.root.rotation.y = p.yaw - Math.PI / 2; this.loper.update(dt, p.v, p.y > 0.05 ? 1 : 0); u.roll = 0; u.root.position.set(q.x, q.thuis ? 0.12 : 0, q.z); u.root.rotation.set(0, q.yaw - Math.PI / 2, 0); u.update(dt, q.v, 0); }
    const dicht = (o, r) => Math.hypot(o.s.x - p.x, o.s.z - p.z) < r; for (const d of this.dieren) if (d.u.root.visible) d.u.update(dt, 0, 0); for (const l of this.poppen) if (l.l.root.visible) { if (dicht(l, 5) && !l.dichtbij && G.openRuiter(l.id)) l.l.zwaai = 1.4; l.dichtbij = dicht(l, 5); l.l.update(dt, 0); }
    b.bronster.rotation.y = this.t * 1.1; b.bronster.position.y = 4.9 + Math.sin(this.t * 1.7) * 0.15; b.lantaarns.forEach((s, i) => { s.position.y = 2.05 + Math.sin(this.t * 2 + i) * 0.05; }); const vol = S.boxen > 0; b.deksel.rotation.x += ((vol ? -0.32 - 0.07 * Math.sin(this.t * 3) : 0) - b.deksel.rotation.x) * Math.min(1, dt * 5); b.straal.visible = vol; b.straal.rotation.y = this.t * 0.5;
    this.b.wieken.rotation.z -= dt * 0.55; this.b.wolken.rotation.y += dt * 0.004; if (Math.random() < dt * 9) { const g = POORTEN[Math.floor(Math.random() * 8)]; if (!g.dicht) { v1.set(g.x + (Math.random() - 0.5) * 6 * Math.cos(g.yaw), 0.5 + Math.random() * 4, g.z - (Math.random() - 0.5) * 6 * Math.sin(g.yaw)); this.W.spark(v1, g.k[Math.random() < 0.5 ? 0 : 1], 1.6, 0.5, 1.1, 1.5); } }
    if (this.op && p.v > 9 && p.y < 0.1 && Math.random() < dt * 26) { v1.set(p.x - Math.sin(p.yaw), 0.15, p.z - Math.cos(p.yaw)); this.W.spark(v1, ['#ff6b81', '#ffb13d', '#ffe45c', '#6fe08a', '#4fd6ee', '#7d95ff', '#c78bff'][Math.floor(Math.random() * 7)], 1.6, 0.36, 0.7, 1.8); }
    // pijl boven de volgende stap: te voet je eigen unicorn, daarna is alles vrij
    const pijl = b.pijl; pijl.visible = !this.op && !q.komt; if (pijl.visible) { pijl.position.set(q.x + Math.sin(q.yaw) * 1.2, 3.1 + Math.abs(Math.sin(this.t * 3)) * 0.5, q.z + Math.cos(q.yaw) * 1.2); if (q.thuis) { pijl.position.x += Math.sin(q.yaw) * 2.6; pijl.position.z += Math.cos(q.yaw) * 2.6; pijl.position.y -= 0.3; } pijl.rotation.y = this.cam; }
    if (vrij && !this.stil) this._plekken(dt); else if (!vrij) this._kies(null);
  }
  _plekken() {
    const p = this.p; for (const g of POORTEN) { // door een open poort
      const dx = p.x - g.x, dz = p.z - g.z, u = dx * Math.cos(g.yaw) - dz * Math.sin(g.yaw), v = dx * Math.sin(g.yaw) + dz * Math.cos(g.yaw); if (g.dicht || Math.abs(u) > g.hw || Math.abs(v) > 0.9 || Math.cos(p.yaw - g.yaw) > -0.1) continue;
      if (this.op) { this.stil = 9; this.doel = null; this.roep.poort(g.id); } else { p.x = g.x + Math.sin(g.yaw) * 2.2 + Math.cos(g.yaw) * u; p.z = g.z + Math.cos(g.yaw) * 2.2 - Math.sin(g.yaw) * u; p.v = 0; this.doel = null; if (!this.paard.komt) this.roepen(); } return;
    }
    let k = null, bd = 1e9; const los = !this.op && !this.paard.komt && !this.paard.thuis && Math.hypot(this.paard.x - p.x, this.paard.z - p.z) < 3.4;
    for (const o of this.plek) { if (!o.r) continue; const d = Math.hypot((o.mx ?? o.x) - p.x, (o.mz ?? o.z) - p.z); if (d < o.r + (this.op ? 0.8 : 0) && d / o.r < bd) { if (o.soort === 'pop' && o.id === S.ruiter || o.soort === 'dier' && o.id === S.unicorn && !this.paard.thuis) continue; bd = d / o.r; k = o; } }
    this._kies(los ? { soort: 'los' } : k);
  }
  _kies(k) { const s = k ? k.soort + (k.id || '') + S.punten + S.boxen + S.unicorn + S.ruiter + S.level : ''; if (s === this.vorig) return; this.vorig = s; this.dicht = k; const [t, soort] = k ? this.tekst(k) : ['', '']; this.roep.knop(t, soort); }
  // tekst op de grote knop; soort 'dicht' = kan nu nog niet
  tekst(k) {
    if (k.soort === 'los') return ['Opstappen', '']; if (k.soort === 'dier') return G.openUnicorn(k.id) ? [k.id === S.unicorn ? `Stap op ${S.naam}` : `Kies ${UNI[k.id]}`, ''] : [`${UNI[k.id]} zit in een box`, 'dicht'];
    if (k.soort === 'pop') { const n = G.RUITERS.find(r => r.id === k.id).naam; return G.openRuiter(k.id) ? [`Word ${n}`, ''] : [`${n} zit in een box`, 'dicht']; } if (k.soort === 'kist') { const n = 5 - S.inBox; return S.boxen ? ['Open de box!', ''] : [`Nog ${n} ${n === 1 ? 'spelletje' : 'spelletjes'}`, 'dicht']; }
    if (k.soort === 'bron') { if (S.level >= G.MAX_LEVEL) return [`${UNI[S.unicorn]}: hoogste level!`, 'dicht']; const c = G.upgradeKost(S.level); return [S.punten >= c ? `${UNI[S.unicorn]} naar level ${S.level + 1} (${c} punten)` : `${UNI[S.unicorn]} level ${S.level + 1}: nog ${c - S.punten} punten`, S.punten >= c ? '' : 'dicht']; }
    if (k.soort === 'verf') return ['Verf je unicorn', '']; return [`${k.p.naam} komt later`, 'dicht'];
  }
  doe() {
    const k = this.dicht; if (!k) return; const [, dicht] = this.tekst(k); if (dicht) { this.roep.geluid('bump', 0.2, 1.6); return 'nee'; }
    if (k.soort === 'los') { const q = this.paard; Object.assign(this.p, { x: q.x, z: q.z, yaw: q.yaw, v: 0 }); this.stap(true); }
    else if (k.soort === 'dier') { const d = this.dieren.find(e => e.id === k.id); this.roep.neem('unicorn', k.id); Object.assign(this.p, { x: d.s.x, z: d.s.z, yaw: d.s.yaw, v: 6 }); this.p.x = d.s.voor.x; this.p.z = d.s.voor.z; this.stap(true); this.ververs(); }
    else if (k.soort === 'pop') { this.roep.neem('ruiter', k.id); if (this.op) this.me.u.setRider(k.id); else { this.loper.zet(k.id); this.loper.zwaai = 1; } this.ververs(); }
    else this.roep.poort(k.soort);
    this.vorig = null;
  }
  // borden, sloten en lantaarns bijwerken met de voortgang
  ververs() {
    this.dieren.forEach((d, i) => { const open = G.openUnicorn(d.id); d.u.root.visible = d.id !== S.unicorn; d.slot.visible = !open; d.u.kleur(open ? this.hue() : 'violet'); d.u.mat.color.set(open ? '#ffffff' : '#2d2350'); d.u.mat.metalness = open ? 0.45 : 0; d.u.mat.envMapIntensity = 1.9; d.u.u.gloei.value = open ? 1 : 0; this.b.stallen[i].bord.tex.teken(bordje(d.id === S.unicorn && S.naam ? S.naam : UNI[d.id], open ? `Level ${G.levelVan(d.id)}` : '', d.id === S.unicorn ? '#0b8f88' : '#3a1a78')); });
    for (const g of POORTEN) if (!g.dicht) { const n = G.teltNog(g.id); g.bord.tex.teken(poortbord(g.naam, n, G.PER_BOX)); }
    for (const l of this.poppen) { const open = G.openRuiter(l.id); l.l.root.visible = l.id !== S.ruiter; l.slot.visible = !open; l.l.donker(!open); }
    const n = 5 - S.inBox, vol = S.boxen > 0; this.b.straal.visible = vol; this.b.kistbord.tex.teken(bordje('Box', vol ? (S.boxen > 1 ? `${S.boxen} boxen klaar!` : 'klaar om te openen!') : `nog ${n} ${n === 1 ? 'spelletje' : 'spelletjes'}`, vol ? '#0b8f88' : '#3a1a78')); this.b.lantaarns.forEach((s, i) => { const a = vol || i < S.inBox; s.material.color.set(a ? '#ffd84a' : '#8f86a8'); s.material.emissive.set(a ? '#ffb020' : '#000000'); s.material.emissiveIntensity = 0.8; });
    this.b.levelbord.tex.teken(bordje(`Level ${S.level}`, UNI[S.unicorn])); this.vorig = null;
  }
  // rondkijken: de camera draait om de speler, en volgt pas weer vanzelf als je even niet sleept
  kijken(dy, dk) { this.vlucht = 0; this.cam += dy; this.kip = klem((this.kip || 0) + dk, -0.32, 1); this.rust = 1.5; this.sleep = 0.25; }
  // waar de camera staat: achter de speler, en nooit in een gebouw
  // wie niet in beeld is, wordt niet getekend: scheelt honderdduizenden driehoekjes
  _inBeeld(cam) { cam.getWorldDirection(v1); const ruim = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)) + 0.2)); const zie = o => { v2.set(o.s.x - cam.position.x, 1 - cam.position.y, o.s.z - cam.position.z); const d = v2.length(); return d < 5 || v2.dot(v1) / d > ruim; }; for (const d of this.dieren) d.u.scaler.visible = zie(d); for (const l of this.poppen) l.l.mesh.visible = zie(l); }
  camera(dt, cam, setFov) {
    this._inBeeld(cam);
    const p = this.p, v = p.v / (this.op ? 12.5 : 4.8), af = draai(p.yaw - this.cam); this.rust = Math.max(0, (this.rust || 0) - dt); this.sleep = Math.max(0, (this.sleep || 0) - dt); if (v > 0.05 && !this.rust) this.cam += af * Math.min(1, dt * (Math.abs(af) < 2.4 ? 1.7 : 0.35) * v * (this.doel ? 1.5 : 1));
    let l = this.op ? 8.4 : 6.6; const h = this.op ? 3.9 : 3.1, oog = this.op ? 2.1 : 1.7, hoek = Math.atan2(h - oog, l) + (this.kip || 0), kk = Math.cos(hoek) / Math.cos(Math.atan2(h - oog, l)), kh = Math.sin(hoek) / Math.cos(Math.atan2(h - oog, l)); const vrij = d => { const hd = d * kk; const x = p.x - Math.sin(this.cam) * hd, z = p.z - Math.cos(this.cam) * hd; for (const g of this.b.blokken) { const c = Math.cos(g.yaw), s = Math.sin(g.yaw), dx = x - g.x, dz = z - g.z, u = dx * c - dz * s, w = dx * s + dz * c; if (Math.abs(u) < g.a + 0.6 && w > g.b0 - 0.6 && w < g.b1 + 0.6) return false; } return Math.hypot(x - BRON.x, z - BRON.z) > 4 && Math.hypot(x - KIST.x, z - KIST.z) > 3.4; }; while (l > 3 && !vrij(l)) l -= 0.4; this.af = (this.af || l) + (l - (this.af || l)) * Math.min(1, dt * 5); l = this.af;
    v1.set(p.x - Math.sin(this.cam) * l * kk, Math.max(0.5, oog + kh * l) + p.y * 0.3, p.z - Math.cos(this.cam) * l * kk); v2.set(p.x + Math.sin(this.cam) * 2.5 * kk, oog + p.y * 0.5, p.z + Math.cos(this.cam) * 2.5 * kk);
    if (this.vlucht > 0) { const k = this.vlucht / 3.4, w = k * k * (3 - 2 * k); v3.set(26 * w, 3 + 27 * w, 41 + 20 * w); v1.lerp(v3, Math.min(1, w * 1.6)); v3.set(0, 6, -30); v2.lerp(v3, w); }
    if (this.camP.lengthSq() === 0) { this.camP.copy(v1); this.camL.copy(v2); } const k = 1 - Math.exp(-dt * (this.sleep ? 26 : 9)); this.camP.lerp(v1, k); this.camL.lerp(v2, k); cam.position.copy(this.camP); cam.up.set(0, 1, 0); cam.lookAt(this.camL); setFov(56 + v * (this.op ? 7 : 2), Math.min(1, dt * 4));
  }
}
