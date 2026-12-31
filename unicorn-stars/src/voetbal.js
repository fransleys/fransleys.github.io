// Voetbal in beeld: de arena, zes unicorns, de bal, de camera en het richten. De regels zelf staan in voetbalspel.js.
import * as T from 'three';
import { bouwArena, WIJ, ZIJ } from './arena.js';
import { Spel, L, B, DB, DH, BAL, ZONE, zoneBreed } from './voetbalspel.js';
import { doek, BOW } from './pleinbouw.js';
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), klem = T.MathUtils.clamp, hyp = Math.hypot;
const STERK = { telekinese: ['#a26bff', '#6ff0ff', '#ffffff'], aarde: ['#7ddc56', '#c98a4b', '#ffd27a'], licht: ['#ffd84a', '#ffffff', '#ffab5e'] };

// zadeldeken in de kleur van de ploeg
const deken = kleur => { const t = doek(256, 128, (x, w, h) => { x.fillStyle = '#ffc93c'; x.fillRect(0, 0, w, h); x.fillStyle = kleur; x.fillRect(13, 13, w - 26, h - 26); x.fillStyle = '#fff'; for (const cx of [52, w - 52]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI, r = i % 2 ? 11 : 26; x.lineTo(cx + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.fill(); } }); return new T.MeshStandardMaterial({ map: t, roughness: 0.75, side: T.DoubleSide }); };

export class Voetbal {
  // roep: { stand(a, b, klok, goud), roep(tekst, soort), knoppen(schiet, pas), meter(m | null, midden, breed, dicht), geluid: audio, vonk(p, kleur, spreiding, maat, duur, vy), einde(spel) }
  constructor(scene, W, roep) {
    this.scene = scene; this.W = W; this.roep = roep; this.a = bouwArena(W.props, W.rnd); scene.add(this.a.groep); const g = this.g = new T.Group(); scene.add(g);
    this.bal = new T.Mesh(W.props.bal.geo, W.props.bal.mat); this.bal.scale.setScalar(BAL); this.bal.castShadow = true; g.add(this.bal);
    const ring = (r0, r1, kleur, a) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: kleur, transparent: true, opacity: a, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 1; g.add(m); return m; };
    this.ring = Array.from({ length: 6 }, (_, i) => ring(1.0, 1.28, i < 3 ? WIJ : ZIJ, 0.85)); this.kies = ring(1.42, 1.62, '#ffd84a', 1); this.maat = ring(1.45, 1.75, '#ffffff', 0.9);
    { const v = new T.Shape(); v.moveTo(0, 0); v.lineTo(0.36, 0.5); v.lineTo(-0.36, 0.5); v.closePath(); this.pijl = new T.Mesh(new T.ExtrudeGeometry(v, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.1), new T.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb020', emissiveIntensity: 0.7, roughness: 0.3 })); g.add(this.pijl); }
    // richtkruis in het doel: de ring toont waar de bal kan belanden, kleiner is zekerder
    this.mik = new T.Group(); const boven = o => new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide }); this.mikRing = new T.Mesh(new T.RingGeometry(0.9, 1, 44), boven(1)); this.mikVlak = new T.Mesh(new T.CircleGeometry(0.9, 40), boven(0.25)); this.mikStip = new T.Mesh(new T.CircleGeometry(0.13, 18), boven(1)); this.mik.add(this.mikVlak, this.mikRing, this.mikStip); this.mik.rotation.y = -Math.PI / 2; this.mik.traverse(o => { o.renderOrder = 5; }); g.add(this.mik);
    this.kleed = [deken(WIJ), deken(ZIJ)]; this.dg = new T.CylinderGeometry(0.2, 0.2, 0.26, 20, 1, true, 0, Math.PI * 1.02).rotateX(Math.PI / 2).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
    this.camP = new T.Vector3(); this.camL = new T.Vector3(); this.schud = 0; this.t = 0; this.weg();
  }
  weg() { this.aan = false; this.a.groep.visible = this.g.visible = false; for (const s of this.sp || []) { s.d?.removeFromParent(); s.u.root.visible = false; s.u.roll = 0; } this.sp = null; const c = this.W.sun.shadow.camera; if (this.zon) { this.zon = 0; Object.assign(c, { left: -15, right: 15, top: 15, bottom: -15 }); c.updateProjectionMatrix(); } this.roep.geluid.publiek(0); }
  // us: zes unicorns, eerst je eigen ploeg. o: gegevens voor Spel. namen: [wij, zij]
  begin(us, o, namen) {
    this.namen = namen; this.aan = true; this.a.groep.visible = this.g.visible = true; this.a.feest.value = 0; this.fx = 0; this.spel = new Spel({ ...o, meld: (n, d) => this.meld(n, d) });
    this.sp = us.map((u, i) => { const p = this.spel.sp[i]; p.soort = u.kind; u.root.visible = true; u.cheer = 0; const d = new T.Mesh(this.dg, this.kleed[p.t]); d.position.set(-0.08, -0.165, 0); d.castShadow = false; u.bones.spine.add(d); return { u, p, d, roll: 0 }; });
    this.camP.set(0, 0, 0); this.stil = 0; this.toonStand(); this.roep.geluid.publiek(0.1);
  }
  toonStand() { const s = this.spel, k = Math.ceil(s.klok), tk = s.goud ? 'Gouden goal' : `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}`; if (tk === this.vorigeTijd && s.stand.join() === this.vorigeStand) return; if (s.stand.join() !== this.vorigeStand || s.goud) this.a.bord(this.namen[0], this.namen[1], s.stand, s.goud ? 'Gouden goal: wie scoort, wint' : `Eerste tot ${s.tot}`); this.vorigeTijd = tk; this.vorigeStand = s.stand.join(); this.roep.stand(s.stand[0], s.stand[1], tk, s.goud); }
  meld(n, d) {
    const A = this.roep.geluid, b = this.spel?.bal, r = this.roep; if (n === 'aftrap') { if (this.spel) { this.camP.set(0, 0, 0); this.toonStand(); } r.roep('', ''); }
    else if (n === 'fluit') { A.fluit(1); r.roep('Spelen!', 'kort'); }
    else if (n === 'pak') A.trap(0.12); else if (n === 'pas') A.trap(d.lob ? 0.5 : 0.4); else if (n === 'schot') { A.trap(1); this.schud = 0.25; if (!d.p.t && d.q === 1) { r.roep('Perfect!', 'kort'); A.play('power', 0.6, 1.2); this.boem(b, 26, STERK[d.p.soort]); } A.publiek(0.32); }
    else if (n === 'laden') { A.play('power', 0.3, 0.55); if (d.dicht) A.publiek(0.03); } else if (n === 'stuit') A.trap(klem(d.v / 30, 0.05, 0.3)); else if (n === 'boord') A.trap(klem(d.v / 40, 0.08, 0.4));
    else if (n === 'tackel') { if (d.p === this.spel.mens) A.play('jump', 0.3, 0.8); this.stof(d.p, 8); } else if (n === 'afgepakt') { A.play('bump', 0.35, 1.3); this.stof(d.c, 14); if (!d.p.t) r.roep('Afgepakt!', 'kort'); }
    else if (n === 'paal') { A.paal(); this.schud = 0.4; r.roep('Paal!', 'kort'); A.juich(0.35, 0.9); this.boem(d, 14, ['#fff', '#ffd84a']); } else if (n === 'over') { r.roep('Net ernaast!', 'kort'); A.juich(0.25, 0.8); }
    else if (n === 'redding') { A.play('bump', 0.4, 1.1); r.roep(d.p.t ? 'Redding!' : 'Wat een redding!', 'kort'); A.juich(0.4, 1.2); this.schud = 0.25; this.boem(b, 14, ['#fff', d.p.t ? ZIJ : WIJ]); } else if (n === 'glipt') this.boem(b, 10, ['#fff']);
    else if (n === 'wissel') A.play('crystal', 0.25, 1.5); else if (n === 'goud') { A.fluit(2); r.roep('Gouden goal!', 'lang'); }
    else if (n === 'einde') { A.fluit(3); const w = d.stand[0] >= d.stand[1] ? 0 : 1; if (!(this.held?.p.t === w)) this.held = this.sp[w ? 3 : this.spel.mens.i]; this.doelT = 1; r.einde(this.spel); }
    else if (n === 'doel') {
      const s = d.t ? -1 : 1, net = this.a.netten[d.t ? 0 : 1]; net.material.uniforms.punt.value.set(s * (L + 2.6), b.y, b.z); this.bol = 1; this.schud = 0.6; A.net(); this.toonStand(); this.held = this.sp.find(k => k.p === (d.eigen ? this.spel.ploeg(d.t)[0] : d.p)); this.doelT = 0; this.held.p.feest = false; this.held.u.cheer = 1;
      if (!d.t) { A.juich(1, 3.2); A.play('win', 0.6); setTimeout(() => A.papa('correct'), 900); r.roep(d.geluk ? 'Goal! Met geluk!' : d.perfect ? 'Supergoal!' : 'Goal!', 'lang'); for (let i = 0; i < 4; i++) setTimeout(() => this.aan && this.confetti(s), i * 260); } else { A.juich(0.45, 1.6); r.roep(`Goal voor ${this.namen[1]}`, 'lang klein'); }
    }
  }
  boem(p, n, k) { for (let i = 0; i < n; i++) { v3.set(p.x, p.y, p.z); this.W.spark(v3, k[i % k.length], 6, 0.42, 0.7, 3.5); } }
  stof(p, n) { for (let i = 0; i < n; i++) { v3.set(p.x, 0.2, p.z); this.W.spark(v3, ['#8fdc5c', '#e8f7c0', '#5fae3c'][i % 3], 3.4, 0.36, 0.5, 2.2); } }
  confetti(s) { for (const w of [-1, 1]) for (let i = 0; i < 26; i++) { v3.set(s * (L - 1), 1 + Math.random() * 2, w * (DB + 2)); this.W.spark(v3, BOW[i % 7], 8, 0.55, 1.5, 11); } }

  // ix, iy: het stuur zoals je het op het scherm ziet (rechts, vooruit)
  stap(dt, ix, iy, sleep) {
    const s = this.spel; this.t += dt; s.knop.x = iy; s.knop.z = ix; if (s.laad) { const h = sleep && hyp(...sleep) > 0.25 ? sleep : [ix, iy]; s.richt(h[0], h[1]); } s.stap(dt); if (!this.aan) return;
    this.toonStand(); const b = s.bal, traag = dt * (s.fase === 'spel' || s.fase === 'doel' ? s.traag : 1), m = s.mens, heeft = b.van === m, wij = s.fase !== 'spel' || !(b.van || b.naar || b.schot || b.laatst || m).t; this.roep.knoppen(wij ? 'Schiet' : 'Pak af', wij ? 'Pas' : 'Wissel', heeft);
    const h = zoneBreed(s.niveau); this.roep.meter(s.laad ? s.laad.m : null, ZONE, h, s.laad?.dicht);
    this.sp.forEach((k, i) => {
      const { u, p } = k, v = hyp(p.vx, p.vz), rust = s.fase === 'aftrap'; let kip = p.y > 0 && !p.duik ? klem(p.vy * 0.03, -0.25, 0.25) : 0; if (p.trap > 0) kip += Math.sin(klem(p.trap / 0.45, 0, 1) * Math.PI) * -0.24; if (p.dash > 0) kip -= 0.12; const wil = p.duik ? -p.duik * (Math.sin(p.yaw) > 0 ? 1 : -1) * 1.05 : p.stun > 0 ? Math.sin(this.t * 26) * 0.1 : 0; k.roll += (wil - k.roll) * Math.min(1, traag * 14);
      u.root.position.set(p.x, p.y, p.z); u.root.rotation.set(0, p.yaw - Math.PI / 2, 0); u.root.rotateZ(kip); u.root.rotateX(k.roll); u.roll = k.roll * 0.4; u.update(traag || dt, rust ? 0 : v, p.y > 0.15 ? 1 : 0); u.u.glow.value += ((s.laad && p === m ? 1.2 + s.kwaliteit() * 1.2 : 0.3) - u.u.glow.value) * Math.min(1, dt * 8);
      const r = this.ring[i]; r.position.set(p.x, 0.035, p.z); if (v > 7 && Math.random() < traag * 9) { v3.set(p.x - Math.sin(p.yaw), 0.12, p.z - Math.cos(p.yaw)); this.W.spark(v3, ['#8fdc5c', '#6fbf45'][i % 2], 1.6, 0.26, 0.45, 1.6); }
      if (p.stun > 0.1 && Math.random() < traag * 16) { v3.set(p.x + Math.cos(this.t * 7) * 0.7, 2.7, p.z + Math.sin(this.t * 7) * 0.7); this.W.spark(v3, '#ffe45c', 0.5, 0.5, 0.5, 0.4); }
    });
    // bal: rollen volgens de snelheid
    { const o = this.bal; v1.set(b.x, b.y, b.z).sub(o.position); if (v1.lengthSq() < 9) { v2.set(v1.z, 0, -v1.x); const d = v2.length(); if (d > 1e-5) { q1.setFromAxisAngle(v2.divideScalar(d), d / BAL * (b.y > 0.7 ? 0.5 : 1)); o.quaternion.premultiply(q1); } } o.position.set(b.x, b.y, b.z); const S = b.schot; if (S || !b.van && hyp(b.vx, b.vz) > 12) { v3.copy(o.position); const kl = S?.soort ? STERK[S.soort] : S ? BOW : ['#ffffff']; for (let i = 0; i < (S ? 3 : 1); i++) if (Math.random() < traag * 70 + 0.12) this.W.spark(v3, kl[Math.floor(Math.random() * kl.length)], 0.8, S?.soort ? 0.75 : 0.42, 0.45, 0.6); } }
    const speelt = s.fase === 'spel' || s.fase === 'aftrap', gs = 1 + Math.sin(this.t * 7) * 0.05; this.kies.visible = this.pijl.visible = speelt; this.kies.position.set(m.x, 0.04, m.z); this.kies.scale.setScalar(gs); this.pijl.position.set(m.x, 3.05 + Math.abs(Math.sin(this.t * 3.4)) * 0.25 + m.y, m.z); this.pijl.rotation.y = -Math.PI / 2; if (s.laad) this.pijl.visible = false;
    // wie krijgt de bal als je nu past?
    this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = 0.08; this.wie = heeft && speelt && !s.laad ? s.kiesMaat(m, s.knop.x, s.knop.z) : b.naar && !b.naar.t ? b.naar : null; } this.maat.visible = !!this.wie && this.wie !== m; if (this.wie) { this.maat.position.set(this.wie.x, 0.04, this.wie.z); this.maat.scale.setScalar(1 + Math.sin(this.t * 10) * 0.07); }
    const l = s.laad; this.mik.visible = !!l; if (l) { const q = s.kwaliteit(), R = s.spreiding(q, hyp(L - m.x, m.z)), kl = R < 1.7 && q === 1 ? '#4dff7a' : R < 3 && q > 0.6 ? '#ffd84a' : '#ff6b5c'; this.mik.position.set(L, l.ay, l.az); for (const o of [this.mikRing, this.mikVlak]) { o.scale.setScalar(R); o.material.color.set(kl); } this.mikStip.material.color.set('#fff'); }
    // net en publiek
    this.bol = (this.bol || 0) * Math.exp(-traag * 3.2); for (const n of this.a.netten) n.material.uniforms.duw.value = 0; if (s.fase === 'doel') this.a.netten[s.laatsteDoel ? 0 : 1].material.uniforms.duw.value = Math.min(1, this.doelT * 9) * this.bol * 0.95; this.doelT = (this.doelT || 0) + traag;
    this.a.t.value += dt * (l?.dicht ? 0.25 : 1); this.a.feest.value += ((s.fase === 'doel' ? (s.laatsteDoel ? 0.25 : 1) : s.fase === 'einde' ? 0.7 : 0) - this.a.feest.value) * Math.min(1, dt * 5); this.sch = (this.sch || 0) - dt; if (s.fase === 'spel' && !l && this.sch <= 0) { this.sch = 0.5; this.roep.geluid.publiek(0.08 + 0.12 * klem(Math.abs(b.x) / L, 0, 1)); }
  }
  // Van achter je eigen doel het veld in. Vlak voor een schot zakt de camera achter je unicorn, na het schot vliegt ze mee met de bal.
  camera(dt, cam, setFov) {
    const s = this.spel, b = s.bal, l = s.laad, m = s.mens, smal = innerWidth < innerHeight; let fov = 47, k = 5, zon = 21; const S = b.schot;
    this.fx += (klem(b.x + (b.van ? (b.van.t ? -1.5 : 1.5) : 0), -L + 7.5, L - 3) - this.fx) * Math.min(1, dt * 4.4); this.fz = (this.fz || 0) + (b.z - (this.fz || 0)) * Math.min(1, dt * 4.4);
    const ver = klem(-6 - this.fx, 0, 15) / 15; v1.set(this.fx - 15.2 - ver * 9, 10.6 + ver * 7.2 + (smal ? 3 : 0), this.fz * 0.6); v2.set(this.fx + 6.4 - ver * 5, 0.4, this.fz * 0.78);
    if (s.fase === 'aftrap') { const w = klem((s.ft - 0.2) / 1.3, 0, 1); v1.x -= 5 * w * w; v1.y += 3 * w * w; }
    if (l?.dicht) { const dx = L - m.x, dz = l.az * 0.35 - m.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, zij = 1; v1.set(m.x - ux * 4.9 - uz * 2.3 * zij, 2.3, klem(m.z - uz * 4.9 + ux * 2.3 * zij, -B - 0.2, B + 0.2)); v2.set(L, 1.5, l.az * 0.25 + m.z * 0.1); fov = smal ? 52 : 44 - Math.min(6, l.t * 5); k = 8; zon = 12; }
    else if (s.traagT > 0 && S && !S.t && s.fase === 'spel') { v1.set(b.x - 5.2, Math.max(1.7, b.y + 0.9), b.z * 0.85 + (b.z > 0 ? -1.2 : 1.2)); v2.set(L + 0.5, 1.5, b.z * 0.6 + S.z * 0.3); fov = 46; k = 9; zon = 14; }
    else if (s.fase === 'doel' || s.fase === 'einde') { const h = this.held?.p, w = s.laatsteDoel === 0; if (this.doelT < 0.75 || !h || !w && s.fase === 'doel') { const e = s.laatsteDoel ? -1 : 1; if (s.fase === 'doel') { v1.set(e * (L - 9), 3.4, b.z * 0.4 + 4.5); v2.set(e * (L + 1), 1.4, b.z); fov = 50; k = 4; } } else { const a = this.t * 0.5; v1.set(h.x - Math.cos(a) * 5.6, 2.3, h.z + Math.sin(a) * 5.6); v2.set(h.x, 1.5, h.z); fov = 46; k = 3.4; zon = 12; } }
    if (this.camP.lengthSq() === 0) { this.camP.copy(v1); this.camL.copy(v2); } const e = 1 - Math.exp(-dt * k); this.camP.lerp(v1, e); this.camL.lerp(v2, e); cam.position.copy(this.camP); this.schud = Math.max(0, this.schud - dt); if (this.schud) cam.position.y += Math.sin(this.schud * 70) * this.schud * 0.22;
    cam.up.set(0, 1, 0); cam.lookAt(this.camL); setFov(fov, Math.min(1, dt * 7)); this.a.thuis.visible = this.camL.x < this.camP.x || this.camP.x > -L + 3; { const z = this.camP.x < -L + 2 && this.camL.x > this.camP.x ? 0.42 : 1; this.zicht = (this.zicht ?? 1) + (z - (this.zicht ?? 1)) * Math.min(1, dt * 6); this.a.zicht(this.zicht); }
    if (Math.abs((this.zon || 0) - zon) > 0.5) { this.zon = zon; Object.assign(this.W.sun.shadow.camera, { left: -zon, right: zon, top: zon, bottom: -zon }); this.W.sun.shadow.camera.updateProjectionMatrix(); }
    return v3.set(l?.dicht || zon < 15 ? this.camL.x * 0.4 + m.x * 0.6 : this.fx + 3, 0, (l?.dicht ? m.z : this.fz) * 0.7);
  }
}
