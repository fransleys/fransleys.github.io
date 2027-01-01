import { tint, pakVan } from './save.js';
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone } from '../vendor/SkeletonUtils.js';
import { standaard, alsTextuur } from './teken.js';
import { haalBuffer, haalTextuur } from './laden.js';
import { tooi, VACHT } from './tooi.js';
export const tex = async (u, srgb) => { const t = await haalTextuur(u); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };
export const glb = async u => new GLTFLoader().parseAsync(await haalBuffer(u), '');
// het pak dat de speler koos: pas ophalen als het nodig is, en intussen het gewone tonen
const pakken = {}; export function kleed(mat, n, eigen) { const p = eigen && pakVan(n), k = n + '-' + p; mat.userData.pak = p || ''; mat.map = pakken[k] || riders[n].map; if (p && !pakken[k]) tex(`models/ruiter-${k}.jpg`, true).then(t => { pakken[k] = t; if (mat.userData.pak === p) mat.map = t; }).catch(() => {}); }
const kinds = {}; export const riders = {};
// waar het teken komt, gemeten op het lijf in rust: x, y en grootte voor schouder en bil
export const PLEK = { telekinese: [[0.166, -0.05, 0.215], [-0.152, -0.055, 0.235]], licht: [[0.166, -0.05, 0.215], [-0.152, -0.055, 0.235]], aarde: [[0.205, -0.135, 0.2], [-0.16, -0.06, 0.235]] };
// Drie unicorns die uit de eerste modellen gemaakt zijn: zelfde skelet, maar een eigen vacht, manen en versiering (zie tooi.js)
export const VAN = { teleport: 'licht', ijs: 'licht', vuur: 'aarde' }, SOORT = { aarde: 1, licht: 2, teleport: 3, ijs: 4, vuur: 5 }; for (const k in VAN) PLEK[k] = PLEK[VAN[k]];
const vast = {}; const basisTeken = k => vast[k] ||= standaard(k).map(alsTextuur);
const SZ = 0.76, KRUIS = { ridder: -0.24, ninja: -0.235, astronaut: -0.225, piraat: -0.24 }, ZADEL = { telekinese: 0.005, licht: 0.005, aarde: 0.02, teleport: 0.005, ijs: 0.005, vuur: 0.02 };
const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
async function loadRider(n) {
  const b = `models/ruiter-${n}`, [g, map, mr, nm] = await Promise.all([glb(b + '.glb'), tex(b + '-color.jpg', true), tex(b + '-mr.jpg'), tex(b + '-normal.jpg')]);
  let geo; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) geo = o.geometry.clone().applyMatrix4(o.matrixWorld); });
  const raw = geo.clone(), p = geo.attributes.position, flap = new Float32Array(p.count), wide = n === 'astronaut' ? 0.05 : 0.1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (n === 'ridder' && x < -0.075 && y < 0.13) flap[i] = st(0.13, -0.3, y);          // cape
    if (n === 'ninja' && x < -0.13 && y > -0.13 && y < 0.15) flap[i] = st(-0.13, -0.33, x);  // sjaal
    if (n === 'piraat' && x < -0.07 && y < 0.2 && y > -0.36) flap[i] = 0.55 * st(0.2, -0.3, y) * st(-0.07, -0.16, x);  // haar en jaspand
    p.setZ(i, z + Math.sign(z) * wide * st(KRUIS[n] + 0.06, KRUIS[n] - 0.1, y) * st(0.02, 0.07, Math.abs(z)));  // benen om de flanken
  }
  geo.setAttribute('flap', new T.BufferAttribute(flap, 1)); riders[n] = { geo, raw, map, mr, nm, seat: KRUIS[n] };
}
// De bewegingen nakijken: in stap moeten de hoeven op de grond naar achteren gaan, en in galop volgt het rechtervoorbeen het linker met een kleine vertraging.
function herstel(clips) {
  for (const c of clips) {
    if (c.name === 'walk') for (const t of c.tracks) { const n = t.times.length, m = t.getValueSize(), T0 = c.duration, tm = t.times.slice(), v = t.values.slice(); for (let i = 0; i < n; i++) { t.times[i] = T0 - tm[n - 1 - i]; for (let k = 0; k < m; k++) t.values[i * m + k] = v[(n - 1 - i) * m + k]; } }
    if (c.name === 'gallop') for (const b of ['FU', 'FL', 'FF']) { const l = c.tracks.find(t => t.name === b + 'R.quaternion'), r = c.tracks.find(t => t.name === b + 'L.quaternion'); if (!l || !r) continue; const f = r.createInterpolant(), out = new Float32Array(l.values.length); for (let i = 0; i < l.times.length; i++) { const q = f.evaluate(((l.times[i] - 0.06 * c.duration) % c.duration + c.duration) % c.duration); out[i * 4] = -q[0]; out[i * 4 + 1] = -q[1]; out[i * 4 + 2] = q[2]; out[i * 4 + 3] = q[3]; } l.values = out; }
  }
}
export async function loadUnicorn() {
  await Promise.all([...['telekinese', 'aarde'].map(async k => {
    const b = `models/unicorn-${k}`, [g, map, mr, nm] = await Promise.all([glb(b + '.glb'), tex(b + '-color.jpg', true), tex(b + '-mr.jpg'), tex(b + '-normal.jpg')]);
    herstel(g.animations); kinds[k] = { g, map, mr, nm }; if (k === 'telekinese') kinds.licht = { ...kinds.licht, g, nm };
  }), Promise.all([tex('models/unicorn-licht-color.jpg', true), tex('models/unicorn-licht-mr.jpg')]).then(([map, mr]) => { kinds.licht = { ...kinds.licht, map, mr }; }), ...['ridder', 'ninja', 'astronaut', 'piraat'].map(loadRider)]);
  for (const k in VAN) kinds[k] = kinds[VAN[k]];
}
export class Unicorn {
  constructor(kind = 'telekinese', skin = 'violet') {
    this.root = new T.Group(); this.root.userData.beweegt = 1; this.scaler = new T.Group(); this.scaler.scale.setScalar(2.1); this.root.add(this.scaler);
    this.skin = skin; this.u = { hue: { value: 0 }, helder: { value: 1 }, glow: { value: 0.25 }, soort: { value: 0 }, da: { value: null }, db: { value: null }, pa: { value: new T.Vector3() }, pb: { value: new T.Vector3() }, gloei: { value: 1 }, tijd: { value: 0 }, kracht: { value: 0 } }; this.air = 0; this.cheer = 0; this.setKind(kind);
  }
  // vachtkleur: dezelfde kleurnaam geeft op elke unicorn dezelfde kleur
  kleur(skin) { this.skin = skin; const [h, l] = tint(this.kind, skin); this.u.hue.value = h; this.u.helder.value = l; }
  setKind(kind) {
    if (this.kind === kind) return;
    const src = kinds[kind], rn = this.rn; this.kind = kind; this.rust = null; this.u.soort.value = SOORT[kind] || 0; this.u.pa.value.set(...PLEK[kind][0]); this.u.pb.value.set(...PLEK[kind][1]); this.setTeken(null); this.kleur(this.skin);
    if (this.body) { this.setRider(null); this.mixer.stopAllAction(); this.body.removeFromParent(); this.mat.dispose(); this.pracht?.weg(); this.pracht = null; }
    this.body = clone(src.g.scene); this.body.position.y = 0.5; this.scaler.add(this.body);
    const m = this.mat = new T.MeshStandardMaterial({ map: src.map, metalnessMap: src.mr, roughnessMap: src.mr, normalMap: src.nm, metalness: 0.75, roughness: 1 });
    m.onBeforeCompile = s => {
      s.uniforms.uHue = this.u.hue; s.uniforms.uHelder = this.u.helder; s.uniforms.uGlow = this.u.glow; s.uniforms.uSoort = this.u.soort; for (const [a, b] of [['uDa', 'da'], ['uDb', 'db'], ['uPa', 'pa'], ['uPb', 'pb'], ['uGloei', 'gloei'], ['uTijd', 'tijd'], ['uKracht', 'kracht']]) s.uniforms[a] = this.u[b];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRust, vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRust = position; vRn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uHue, uHelder; uniform float uGlow; uniform float uSoort, uGloei; uniform sampler2D uDa, uDb; uniform vec3 uPa, uPb; varying vec3 vRust, vRn; float gGlow, gBlad; vec4 gDec; vec3 gVuur; uniform float uTijd, uKracht;
        ${VACHT}
        vec4 teken(sampler2D t, vec3 p) { vec2 q = (vRust.xy - p.xy) / p.z; if (vRust.z < 0.) q.x = -q.x; vec4 c = texture2D(t, q + .5); vec2 e = smoothstep(.5, .47, abs(q)); return vec4(c.rgb, c.a * e.x * e.y * step(.035, abs(vRust.z)) * smoothstep(.12, .38, vRn.z * sign(vRust.z))); }`).replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c = diffuseColor.rgb; gGlow = smoothstep(.08,.35,min(c.g,c.b)-c.r) * smoothstep(.3,.6,c.g);
          gGlow = 0.; bool nieuw = uSoort > 2.5; gVuur = vec3(0.); gBlad = uSoort > 4.5 || uSoort < 1.5 ? min(uSoort, 1.) * smoothstep(.06, .3, c.g - max(c.r, c.b)) : smoothstep(.2, .5, c.r - c.b);
          if (nieuw) { c = vacht(c, vRust, vRn, gVuur); gBlad = 0.; }
          vec3 k = vec3(.57735); float cs = cos(uHue), sn = sin(uHue);
          vec3 h = c*cs + cross(k,c)*sn + k*dot(k,c)*(1.-cs);
          h = max(h, 0.); { float mx = max(h.r, max(h.g, h.b)), sat = (mx - min(h.r, min(h.g, h.b))) / max(mx, .001); h *= mix(1., uHelder, smoothstep(.25, .6, sat)); } diffuseColor.rgb = mix(h, c, gGlow); gVuur = max(gVuur*cs + cross(k,gVuur)*sn + k*dot(k,gVuur)*(1.-cs), 0.);
          vec4 a = teken(uDa, uPa), b = teken(uDb, uPb); gDec = a.a > b.a ? a : b; diffuseColor.rgb = mix(diffuseColor.rgb, gDec.rgb, gDec.a); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += gDec.rgb * gDec.a * uGloei * uGlow + diffuseColor.rgb * gBlad * max(0., uGlow - .3) * .7 + gVuur * (.75 + uGlow * .6);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        if (uSoort > 2.5) metalnessFactor *= .25;`);
    };
    this.bones = {};
    this.body.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.material = m; o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
    this.mixer = new T.AnimationMixer(this.body); this.act = {};
    for (const c of src.g.animations) { const a = this.act[c.name] = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(c.name === 'idle' ? 1 : 0); }
    this.w = { idle: 1, walk: 0, gallop: 0 }; if (rn) this.setRider(rn);
    this.pracht = tooi(kind, this.bones, this.u);
  }
  // Eigen tekening (twee doeken) of het standaardteken
  setTeken(doeken, gloei = true) {
    for (const t of this.eigen || []) t.dispose(); this.eigen = doeken ? doeken.map(alsTextuur) : null;
    const [a, b] = this.eigen || basisTeken(this.kind); this.u.da.value = a; this.u.db.value = b; this.u.gloei.value = gloei ? 1 : 0;
  }
  ververs() { for (const t of this.eigen || []) t.needsUpdate = true; }
  // Zet een ruiter in het zadel; hij hangt vast aan de rug en beweegt mee.
  setRider(n) {
    this.rn = n;
    if (this.rider) { this.rider.removeFromParent(); this.rider.children[0].material.dispose(); this.rider = null; }
    const r = riders[n]; if (!r) return;
    const u = this.ru = { t: { value: 0 }, wind: { value: 0 }, lean: { value: 0 } }, m = new T.MeshStandardMaterial({ map: r.map, metalnessMap: r.mr, roughnessMap: r.mr, normalMap: r.nm, metalness: 0.7, roughness: 1, side: T.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uT = u.t; s.uniforms.uWind = u.wind; s.uniforms.uLean = u.lean;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float flap; uniform float uT, uWind, uLean;`).replace('#include <begin_vertex>', `#include <begin_vertex>
        { float w = flap * uWind; transformed.x -= w * (.13 + .035 * sin(uT * 13. + position.y * 16.)); transformed.y += w * (.12 + .05 * sin(uT * 15. + position.x * 20.)); transformed.z += flap * .03 * sin(uT * 9. + position.y * 12.);
          float a = uLean * smoothstep(${(r.seat - 0.02).toFixed(3)}, .35, position.y), sy = ${r.seat.toFixed(3)}; vec2 q = vec2(transformed.x, transformed.y - sy); transformed.x = q.x * cos(a) - q.y * sin(a); transformed.y = sy + q.x * sin(a) + q.y * cos(a); }`); };
    m.customProgramCacheKey = () => 'ruiter-' + n; kleed(m, n, this.speler);
    const mesh = new T.Mesh(r.geo, m); mesh.castShadow = true; mesh.frustumCulled = false; mesh.scale.setScalar(SZ); mesh.position.y = -r.seat * SZ;
    this.rider = new T.Group(); this.rider.add(mesh); this.seat = new T.Vector3(-0.055, ZADEL[this.kind], 0).sub(new T.Vector3(-0.02, 0, 0)); this.rider.position.copy(this.seat); this.bones.spine.add(this.rider);
  }
  // Lichtmagie: 0.7 seconde op de achterpoten, dan met kracht terug op de voorpoten.
  steigerOp() { this.steiger = 0.0001; }
  // speed in eenheden per seconde; air = 0..1 in de lucht
  update(dt, speed, air = 0) {
    this.time = (this.time || 0) + dt; this.u.tijd.value = this.time; this.pracht?.stap(dt, speed); this.fast = (this.fast || 0) + (Math.min(1, speed / 14) - (this.fast || 0)) * Math.min(1, dt * 4);
    const t = { idle: speed < 0.4 ? 1 : 0, walk: speed >= 0.4 && speed < 5 ? 1 : 0, gallop: speed >= 5 ? 1 : 0 };
    for (const n in t) { this.w[n] += (t[n] - this.w[n]) * Math.min(1, dt * 9); this.act[n].setEffectiveWeight(this.w[n]); }
    this.act.walk.setEffectiveTimeScale(T.MathUtils.clamp(speed / 1.2, 0.6, 3)); this.act.gallop.setEffectiveTimeScale(T.MathUtils.clamp(speed / 12.5, 0.7, 1.75) * (1 - air * 0.75));
    // De mixer schrijft stilstaande botten niet elk beeld opnieuw: eerst de houding van het steigeren terugdraaien,
    // anders telt die beeld na beeld op en maakt de unicorn een salto.
    if (this.rust) { for (const n in this.rust) this.bones[n].quaternion.copy(this.rust[n]); this.rust = null; }
    this.mixer.update(dt);
    this.air += (air - this.air) * Math.min(1, dt * 10);
    let k = 0, w = 0;
    if (this.steiger > 0) { this.steiger += dt; const t = this.steiger; k = t < 0.28 ? Math.sin(t / 0.28 * Math.PI / 2) : t < 0.56 ? 1 : Math.max(0, 1 - ((t - 0.56) / 0.14) ** 2); w = Math.sin(t * 26) * 0.4 * k; k *= 1.12; if (t > 0.7) this.steiger = 0; }
    else if (this.cheer > 0) { k = Math.sin(Math.min(1, this.cheer) * Math.PI); w = Math.sin(this.cheer * 22) * 0.35 * k; this.cheer -= dt * 0.55; }
    this.hoogop = k;
    if (k > 0) {                             // steigeren, ook als je wint
      const b = this.bones; this.rust = {}; for (const n of ['hips', 'HUL', 'HUR', 'FUL', 'FUR', 'FLL', 'FLR', 'head']) this.rust[n] = b[n].quaternion.clone();
      b.hips.rotation.z += 0.75 * k; b.HUL.rotation.z -= 0.75 * k; b.HUR.rotation.z -= 0.75 * k; b.FUL.rotation.z += (0.7 + w) * k; b.FUR.rotation.z += (0.7 - w) * k; b.FLL.rotation.z -= 1.1 * k; b.FLR.rotation.z -= 1.1 * k; b.head.rotation.z -= 0.3 * k;
    }
    if (this.rider) {                        // de ruiter vangt het schommelen van de rug grotendeels op
      const b = this.bones, tilt = b.hips.rotation.z + b.spine.rotation.z, up = this.hoogop;
      this.rider.rotation.x = -(this.roll || 0) * 0.6; this.rider.rotation.z = -tilt * (up > 0 ? 0.35 : 0.6) - 0.05 * this.fast; this.rider.position.y = this.seat.y + this.fast * 0.012 * (1 + Math.sin(this.act.gallop.time / 0.52 * 6.283 + 1)) + this.air * 0.02;
      this.ru.t.value = this.time; this.ru.wind.value = this.fast; this.ru.lean.value = -0.16 * this.fast - 0.12 * this.air + 0.03 * Math.sin(this.time * 2) * (1 - this.fast);
    }
  }
}
