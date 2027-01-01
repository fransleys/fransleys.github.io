// Voetbal in beeld: de arena, zes unicorns, de bal, de camera en het richten. De regels zelf staan in voetbalspel.js.
import * as T from 'three';
import { bouwArena, WIJ, ZIJ } from './arena.js';
import { Spel, L, B, DB, DH, BAL, ZONE, MUUR, WACHT, zoneBreed } from './voetbalspel.js';
import { doek, BOW } from './pleinbouw.js';
import { ijsblok } from './tooi.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), klem = T.MathUtils.clamp, hyp = Math.hypot;
const STERK = { telekinese: ['#a26bff', '#6ff0ff', '#ffffff'], aarde: ['#7ddc56', '#c98a4b', '#ffd27a'], licht: ['#ffd84a', '#ffffff', '#ffab5e'], teleport: ['#4dffe9', '#ff5fe2', '#ffffff'], ijs: ['#ffffff', '#9be8ff', '#4db8ff'], vuur: ['#ffd23c', '#ff8a1f', '#ff3d12'] };
const ROEP = { telekinese: 'Telekinese!', aarde: 'Aarden muur!', licht: 'Zonnestraal!', teleport: 'Teleport!', ijs: 'Bevroren!', vuur: 'Vuurturbo!' };
// halve cirkel van rotsblokken met gras erop
function muurVorm() { const l = []; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.75, h = 1.7 + Math.sin(i * 2.7) * 0.35 + (4 - Math.abs(i - 4)) * 0.12, k = (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, f = new Float32Array(n * 3), kl = new T.Color(c); for (let j = 0; j < n; j++) { f[j * 3] = kl.r; f[j * 3 + 1] = kl.g; f[j * 3 + 2] = kl.b; } q.setAttribute('color', new T.BufferAttribute(f, 3)); q.deleteAttribute('uv'); q.rotateY(a + Math.sin(i * 5.1) * 0.15); q.translate(Math.sin(a) * MUUR, 0, Math.cos(a) * MUUR); return q; }; l.push(k(new T.BoxGeometry(0.98, h, 0.95).translate(0, h / 2, 0), i % 2 ? '#a5673c' : '#8d5330'), k(new T.BoxGeometry(1.06, 0.24, 1.05).translate(0, h + 0.06, 0), i % 2 ? '#6fc24a' : '#5cb03f'), k(new T.DodecahedronGeometry(0.34).translate(0.2, h * 0.45, 0.42), '#b9b3ab')); } return mergeGeometries(l); }

// zadeldeken in de kleur van de ploeg
const deken = kleur => { const t = doek(256, 128, (x, w, h) => { x.fillStyle = '#ffc93c'; x.fillRect(0, 0, w, h); x.fillStyle = kleur; x.fillRect(13, 13, w - 26, h - 26); x.fillStyle = '#fff'; for (const cx of [52, w - 52]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI, r = i % 2 ? 11 : 26; x.lineTo(cx + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.fill(); } }); return new T.MeshStandardMaterial({ map: t, roughness: 0.75, side: T.DoubleSide }); };

export class Voetbal {
  // roep: { stand(a, b, klok, goud), roep(tekst, soort), knoppen(schiet, pas), meter(m | null, midden, breed, dicht), geluid: audio, vonk(p, kleur, spreiding, maat, duur, vy), einde(spel) }
  constructor(scene, W, roep) {
    this.scene = scene; this.W = W; this.roep = roep; this.a = bouwArena(W.props, W.rnd); scene.add(this.a.groep); const g = this.g = new T.Group(); scene.add(g);
    this.bal = new T.Mesh(W.props.bal.geo, W.props.bal.mat); this.bal.scale.setScalar(BAL); this.bal.castShadow = true; this.bal.userData.beweegt = 1; g.add(this.bal);
    const ring = (r0, r1, kleur, a) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: kleur, transparent: true, opacity: a, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 1; g.add(m); return m; };
    this.ring = Array.from({ length: 6 }, (_, i) => ring(1.0, 1.28, WIJ, 0.85)); this.ring.forEach((r, i) => { r.visible = i < 3; });   // enkel je eigen ploeg heeft een cirkel
    this.kies = ring(1.42, 1.62, '#ffd84a', 1); this.maat = ring(1.45, 1.75, '#ffffff', 0.9);
    { const v = new T.Shape(); v.moveTo(0, 0); v.lineTo(0.36, 0.5); v.lineTo(-0.36, 0.5); v.closePath(); this.pijl = new T.Mesh(new T.ExtrudeGeometry(v, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.1), new T.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb020', emissiveIntensity: 0.7, roughness: 0.3 })); g.add(this.pijl); }
    // richtkruis in het doel: de ring toont waar de bal kan belanden, kleiner is zekerder
    this.mik = new T.Group(); const boven = o => new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide }); this.mikRing = new T.Mesh(new T.RingGeometry(0.9, 1, 44), boven(1)); this.mikVlak = new T.Mesh(new T.CircleGeometry(0.9, 40), boven(0.25)); this.mikStip = new T.Mesh(new T.CircleGeometry(0.13, 18), boven(1)); this.mik.add(this.mikVlak, this.mikRing, this.mikStip); this.mik.rotation.y = -Math.PI / 2; this.mik.traverse(o => { o.renderOrder = 5; }); g.add(this.mik);
    this.kleed = [deken(WIJ), deken(ZIJ)]; this.dg = new T.CylinderGeometry(0.2, 0.2, 0.26, 20, 1, true, 0, Math.PI * 1.02).rotateX(Math.PI / 2).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
    // krachten: aarden muren, een gloed om de bal en een zon in het doel
    { const g0 = muurVorm(), m0 = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }); this.muur = Array.from({ length: 4 }, () => { const m = new T.Mesh(g0, m0); m.castShadow = m.receiveShadow = true; m.visible = false; g.add(m); return m; }); }
    const gloed = k => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(k) }, a: { value: 1 } }, vertexShader: 'varying vec3 n,e; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,e; uniform vec3 k; uniform float a; void main(){ float d=max(0.,dot(n,e)); gl_FragColor=vec4(k,a*d*d); }' });
    this.trek = new T.Mesh(new T.SphereGeometry(1, 20, 14), gloed('#a26bff')); this.zonnen = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 24, 16), gloed('#ffd25a')); m.scale.set(1.6, 2.6, DB + 1.2); return m; }); for (const m of [this.trek, ...this.zonnen]) { m.visible = false; m.renderOrder = 4; g.add(m); }
    this.camP = new T.Vector3(); this.camL = new T.Vector3(); this.schud = 0; this.t = 0; this.weg();
  }
  weg() { this.aan = false; this.a.groep.visible = this.g.visible = false; for (const s of this.sp || []) { s.d?.removeFromParent(); s.blok?.removeFromParent(); s.u.u.kracht.value = 0; s.u.root.visible = false; s.u.roll = 0; } this.sp = null; const c = this.W.sun.shadow.camera; if (this.zon) { this.zon = 0; Object.assign(c, { left: -15, right: 15, top: 15, bottom: -15 }); c.updateProjectionMatrix(); } this.roep.geluid.publiek(0); }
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
    else if (n === 'paal') { A.gent('paal', 0.7); A.paal(); this.schud = 0.4; r.roep('Paal!', 'kort'); A.juich(0.35, 0.9); this.boem(d, 14, ['#fff', '#ffd84a']); } else if (n === 'over') { A.gent('over', 0.5); r.roep('Net ernaast!', 'kort'); A.juich(0.25, 0.8); }
    else if (n === 'redding') { A.gent(d.p.t ? 'over' : 'redding', d.p.t ? 0.4 : 0.9); A.play('bump', 0.4, 1.1); r.roep(d.p.t ? 'Redding!' : 'Wat een redding!', 'kort'); A.juich(0.4, 1.2); this.schud = 0.25; this.boem(b, 14, ['#fff', d.p.t ? ZIJ : WIJ]); } else if (n === 'glipt') this.boem(b, 10, ['#fff']);
    else if (n === 'flits') { this.boem({ x: d.x, y: 1, z: d.z }, 20, STERK.teleport); this.boem({ x: d.nx, y: 1, z: d.nz }, 24, STERK.teleport); for (let i = 1; i < 10; i++) { v3.set(d.x + (d.nx - d.x) * i / 10, 0.6 + Math.random() * 1.5, d.z + (d.nz - d.z) * i / 10); this.W.spark(v3, STERK.teleport[i % 3], 1.2, 0.7, 0.6, 0.5); } }
    else if (n === 'kracht') { const k = d.k; A.play('power', 0.8, { aarde: 0.7, ijs: 1.5, vuur: 0.85, teleport: 1.25, licht: 1.35 }[k] || 1); this.schud = 0.3; r.roep(d.t ? `${this.namen[1]}: ${ROEP[k]}` : ROEP[k], 'kort'); d.p.toon = { telekinese: 1.2, teleport: 0.7, vuur: 5.5, licht: 2, aarde: 1, ijs: 1 }[k]; this.boem({ x: d.p.x, y: 1.4, z: d.p.z }, 22, STERK[k]); if (k === 'ijs') { A.play('crystal', 0.9, 0.55); for (const q of this.spel.ploeg(1 - d.t)) this.boem({ x: q.x, y: 1.2, z: q.z }, 12, STERK.ijs); } if (k === 'aarde') { A.play('bump', 0.8, 0.5); for (const m of this.spel.muren) for (let i = 0; i < 14; i++) { const a = m.hoek + (i / 13 - 0.5) * 2.8; v3.set(m.x + Math.sin(a) * MUUR, 0.2, m.z + Math.cos(a) * MUUR); this.W.spark(v3, STERK.aarde[i % 3], 3, 0.5, 0.6, 4); } } if (k === 'vuur') A.play('boost', 0.8, 0.8); }
    else if (n === 'wissel') A.play('crystal', 0.25, 1.5); else if (n === 'goud') { A.fluit(2); r.roep('Gouden goal!', 'lang'); }
    else if (n === 'einde') { A.fluit(3); const w = d.stand[0] >= d.stand[1] ? 0 : 1; if (!(this.held?.p.t === w)) this.held = this.sp[w ? 3 : this.spel.mens.i]; this.doelT = 1; r.einde(this.spel); }
    else if (n === 'doel') {
      const s = d.t ? -1 : 1, net = this.a.netten[d.t ? 0 : 1]; net.material.uniforms.punt.value.set(s * (L + 2.6), b.y, b.z); this.bol = 1; this.schud = 0.6; A.net(); this.toonStand(); this.held = this.sp.find(k => k.p === (d.eigen ? this.spel.ploeg(d.t)[0] : d.p)); this.doelT = 0; this.held.p.feest = false; this.held.u.cheer = 1;
      if (!d.t) { A.juich(1, 3.2); A.play('win', 0.6); setTimeout(() => this.aan && A.gent('goal'), 500); r.roep(d.geluk ? 'Goal! Met geluk!' : d.perfect ? 'Supergoal!' : 'Goal!', 'lang'); for (let i = 0; i < 4; i++) setTimeout(() => this.aan && this.confetti(s), i * 260); } else { A.juich(0.45, 1.6); setTimeout(() => this.aan && A.gent('tegen'), 700); r.roep(`Goal voor ${this.namen[1]}`, 'lang klein'); }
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
      u.root.position.set(p.x, p.y, p.z); u.root.rotation.set(0, p.yaw - Math.PI / 2, 0); u.root.rotateZ(kip); u.root.rotateX(k.roll); u.roll = k.roll * 0.4; u.update(p.ijs > 0 ? 0 : traag || dt, rust ? 0 : v, p.y > 0.15 ? 1 : 0); u.u.glow.value += ((s.laad && p === m ? 1.2 + s.kwaliteit() * 1.2 : 0.3) - u.u.glow.value) * Math.min(1, dt * 8);
      // krachten op het lijf: ijsblok, gloed en vlammenspoor
      if (p.ijs > 0 || k.blok?.visible) { if (!k.blok) k.blok = ijsblok(); if (k.blok.parent !== u.root) u.root.add(k.blok); const was = k.blok.visible; k.blok.visible = p.ijs > 0; if (was && !k.blok.visible) { this.boem({ x: p.x, y: 1.2, z: p.z }, 14, STERK.ijs); this.roep.geluid.play('crystal', 0.3, 1.3); } }
      p.toon = Math.max(0, (p.toon || 0) - dt); u.u.kracht.value += ((p.toon > 0 || p.flits > 0 ? 1 : 0) - u.u.kracht.value) * Math.min(1, dt * 9); if (s.vuur[p.t] > 0) for (let j = 0; j < 2; j++) if (Math.random() < traag * 22) { v3.set(p.x - Math.sin(p.yaw) * 1.1 + (Math.random() - 0.5) * 0.7, 0.2 + Math.random() * 1.1, p.z - Math.cos(p.yaw) * 1.1 + (Math.random() - 0.5) * 0.7); this.W.spark(v3, STERK.vuur[(i + j) % 3], 1.2, 0.8, 0.5, 2.2); }
      const r = this.ring[i]; r.position.set(p.x, 0.035, p.z); if (v > 7 && Math.random() < traag * 9) { v3.set(p.x - Math.sin(p.yaw), 0.12, p.z - Math.cos(p.yaw)); this.W.spark(v3, ['#8fdc5c', '#6fbf45'][i % 2], 1.6, 0.26, 0.45, 1.6); }
      if (p.stun > 0.1 && Math.random() < traag * 16) { v3.set(p.x + Math.cos(this.t * 7) * 0.7, 2.7, p.z + Math.sin(this.t * 7) * 0.7); this.W.spark(v3, '#ffe45c', 0.5, 0.5, 0.5, 0.4); }
    });
    // bal: rollen volgens de snelheid
    { const o = this.bal; v1.set(b.x, b.y, b.z).sub(o.position); if (v1.lengthSq() < 9) { v2.set(v1.z, 0, -v1.x); const d = v2.length(); if (d > 1e-5) { q1.setFromAxisAngle(v2.divideScalar(d), d / BAL * (b.y > 0.7 ? 0.5 : 1)); o.quaternion.premultiply(q1); } } o.position.set(b.x, b.y, b.z); const S = b.schot; if (S || !b.van && hyp(b.vx, b.vz) > 12) { v3.copy(o.position); const kl = S?.soort ? STERK[S.soort] : S ? BOW : ['#ffffff']; for (let i = 0; i < (S ? 3 : 1); i++) if (Math.random() < traag * 70 + 0.12) this.W.spark(v3, kl[Math.floor(Math.random() * kl.length)], 0.8, S?.soort ? 0.75 : 0.42, 0.45, 0.6); } }
    // muren rijzen op en zakken weer weg
    this.muur.forEach((m, i) => { const w = s.muren[i]; m.visible = !!w; if (!w) return; const h = Math.min(1, (w.duur - w.t) * 5) * Math.min(1, w.t * 3); m.position.set(w.x, (h - 1) * 2.3, w.z); m.rotation.y = w.hoek; });
    { const t = this.trek, b2 = this.spel.bal; t.visible = !!b2.magneet; if (t.visible) { t.position.set(b2.x, b2.y, b2.z); t.scale.setScalar(1.15 + Math.sin(this.t * 30) * 0.12); for (let i = 0; i < 2; i++) { v3.copy(t.position); this.W.spark(v3, STERK.telekinese[i], 1.5, 0.5, 0.4, 0.8); } } }
    this.zonnen.forEach((z, t) => { const a = s.zon[t]; z.visible = a > 0; if (!z.visible) return; const e = t ? -1 : 1; z.position.set(e * (L - 1.2), 1.7, 0); z.material.uniforms.a.value = (0.5 + Math.sin(this.t * 6) * 0.12) * Math.min(1, a); if (Math.random() < dt * 24) { v3.set(e * (L - 0.5), Math.random() * DH, (Math.random() - 0.5) * 2 * DB); this.W.spark(v3, STERK.licht[Math.floor(Math.random() * 3)], 1, 0.55, 0.6, 1); } });
    this.roep.kracht?.(1 - s.kr[0].t / WACHT, s.kr[0].t <= 0 && s.fase === 'spel', s.kr[0].t);
    const speelt = s.fase === 'spel' || s.fase === 'aftrap', gs = 1 + Math.sin(this.t * 7) * 0.05; this.kies.visible = this.pijl.visible = speelt; this.kies.position.set(m.x, 0.04, m.z); this.kies.scale.setScalar(gs); this.pijl.position.set(m.x, 3.05 + Math.abs(Math.sin(this.t * 3.4)) * 0.25 + m.y, m.z); this.pijl.rotation.y = -Math.PI / 2; if (s.laad) this.pijl.visible = false;
    // wie krijgt de bal als je nu past?
    this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = 0.08; this.wie = heeft && speelt && !s.laad ? s.kiesMaat(m, s.knop.x, s.knop.z) : b.naar && !b.naar.t ? b.naar : null; } this.maat.visible = !!this.wie && this.wie !== m; if (this.wie) { this.maat.position.set(this.wie.x, 0.04, this.wie.z); this.maat.scale.setScalar(1 + Math.sin(this.t * 10) * 0.07); }
    const l = s.laad; this.mik.visible = !!l; if (l) { const q = s.kwaliteit(), R = s.spreiding(q, hyp(L - m.x, m.z)), kl = R < 1.7 && q === 1 ? '#4dff7a' : R < 3 && q > 0.6 ? '#ffd84a' : '#ff6b5c'; this.mik.position.set(L, l.ay, l.az); for (const o of [this.mikRing, this.mikVlak]) { o.scale.setScalar(R); o.material.color.set(kl); } this.mikStip.material.color.set('#fff'); }
    // net en publiek
    this.bol = (this.bol || 0) * Math.exp(-traag * 3.2); for (const n of this.a.netten) n.material.uniforms.duw.value = 0; if (s.fase === 'doel') this.a.netten[s.laatsteDoel ? 0 : 1].material.uniforms.duw.value = Math.min(1, this.doelT * 9) * this.bol * 0.95; this.doelT = (this.doelT || 0) + traag;
    this.a.wolken.rotation.y += dt * 0.004; this.a.t.value += dt * (l?.dicht ? 0.25 : 1); this.a.feest.value += ((s.fase === 'doel' ? (s.laatsteDoel ? 0.25 : 1) : s.fase === 'einde' ? 0.7 : 0) - this.a.feest.value) * Math.min(1, dt * 5); this.sch = (this.sch || 0) - dt; if (s.fase === 'spel' && !l && this.sch <= 0) { this.sch = 0.5; this.roep.geluid.publiek(0.08 + 0.12 * klem(Math.abs(b.x) / L, 0, 1)); }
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
