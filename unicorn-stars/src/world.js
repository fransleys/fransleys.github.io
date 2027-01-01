import * as T from 'three';
import { LEN, HALF, at, frame, place, buildTrack, zones, gaten, torens, kasteel, TR, TH, inZone, plekOpBaan, openBoord } from './track.js';
import { glb, tex } from './unicorn.js';
import { maakWei } from './wei.js';
import { maakKasteel } from './kasteel.js';
import { Decor } from './decor.js';
export const START = 12;
let zaad = 20261; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
const F = frame();
const geoOf = g => { let m; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) m = o; }); const e = m.geometry.clone().applyMatrix4(m.matrixWorld); e.computeBoundingBox(); return e; };
async function prop(name) {
  const [g, map] = await Promise.all([glb(`models/${name}.glb`), tex(`models/${name}-color.jpg`, true)]);
  const geo = geoOf(g), b = geo.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); geo.scale(1 / w, 1 / w, 1 / w); geo.computeBoundingBox();
  return { geo, mat: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 0.8 }) };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

export async function buildWorld(scene, renderer) {
  const W = { fences: [], rocks: [], crystals: [], pads: [] };
  // lucht
  const sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { w: { value: 0 } },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform float w; void main(){ float h=v.y; vec3 a=mix(vec3(1.,.72,.80),vec3(.72,.88,1.),w),b=mix(vec3(.36,.70,1.),vec3(.30,.62,.98),w),c=mix(vec3(.05,.24,.78),vec3(.06,.30,.80),w);
      vec3 k=mix(a,b,smoothstep(-.12,.16,h)); k=mix(k,c,smoothstep(.12,.75,h)); float s=max(dot(normalize(v),normalize(vec3(.45,.42,.35))),0.); k+=vec3(1.,.85,.6)*(pow(s,350.)*1.2+pow(s,14.)*.22);
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }` })); sky.renderOrder = -1; W.sky = sky;
  const env = new T.Scene(); env.add(sky.clone()); const pm = new T.PMREMGenerator(renderer); const lucht = [pm.fromScene(env, 0.02, 1, 1000).texture]; sky.material.uniforms.w.value = 1; lucht.push(pm.fromScene(env, 0.02, 1, 1000).texture); sky.material.uniforms.w.value = 0; scene.environment = lucht[0]; scene.environmentIntensity = 0.55; scene.add(sky);
  scene.fog = new T.Fog('#bfe0ff', 110, 380);
  const sun = W.sun = new T.DirectionalLight('#fff1dc', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  const hemel = { groundColor: new T.Color() };   // het omgevingslicht zit in licht.js

  // zwevende eilanden, nooit door de baan heen
  const [isl, cas, rock, boom, huis, rotsG, balG, decG] = await Promise.all([prop('eiland'), prop('kasteel'), prop('rots'), prop('boom'), prop('huis'), glb('models/rots-licht.glb'), glb('models/bal.glb'), glb('models/decor.glb')]), rotsL = { mat: rock.mat, geo: geoOf(rotsG) }; { const b = rotsL.geo.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); rotsL.geo.scale(1 / w, 1 / w, 1 / w); rotsL.geo.computeBoundingBox(); } huis.voor = 0; boom.mat.envMapIntensity = 0.6;
  const cg = new T.IcosahedronGeometry(1, 2), cm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#dcd3ff', emissiveIntensity: 0.38 });
  // startboog
  const arch = new T.Group(), cols = ['#ff6b81', '#ffd65c', '#4fcbe0', '#b57bff'];
  cols.forEach((c, i) => { const t = new T.Mesh(new T.TorusGeometry(HALF + 1.5 + i * 0.46, 0.27, 10, 44, Math.PI), new T.MeshStandardMaterial({ color: c, roughness: 0.35 })); t.rotation.y = Math.PI / 2; arch.add(t); });
  const sign = canvasTex(1024, 192, (x, w, h) => { x.fillStyle = '#3a1a78'; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 60); x.fill(); x.lineWidth = 12; x.strokeStyle = '#ffd65c'; x.stroke(); x.fillStyle = '#fff'; x.font = '800 118px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Unicorn Stars', w / 2, h / 2 + 10); });
  const sm = new T.Mesh(new T.PlaneGeometry(8.6, 1.6), new T.MeshBasicMaterial({ map: sign, transparent: true, toneMapped: false })); sm.position.set(-0.42, HALF + 1.6, 0); sm.rotation.y = -Math.PI / 2; const s2 = sm.clone(); s2.rotation.y = Math.PI / 2; s2.position.x = 0.42; arch.add(sm, s2);
  
  const chk = canvasTex(256, 64, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#2b1a52'; x.fillRect(i * 16, j * 16, 16, 16); } });
  const line = new T.Mesh(new T.PlaneGeometry(HALF * 2, 2.4), new T.MeshStandardMaterial({ map: chk, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); line.geometry.rotateX(-Math.PI / 2).rotateY(Math.PI / 2); line.receiveShadow = true;

  // wat er op de baan staat
  const stripe = canvasTex(256, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#7a4be0'; x.fillRect(i * 32, 0, 32, h); } });
  const pole = new T.CylinderGeometry(0.13, 0.13, HALF * 2, 10).rotateX(Math.PI / 2), post = new T.CylinderGeometry(0.24, 0.3, 1.9, 12).translate(0, 0.95, 0), ball = new T.IcosahedronGeometry(0.36, 2).translate(0, 2.05, 0);
  const streep2 = canvasTex(256, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#e2503c'; x.fillRect(i * 32, 0, 32, h); } }), pmW = new T.MeshStandardMaterial({ map: streep2, roughness: 0.6 });
  const pm1 = new T.MeshStandardMaterial({ map: stripe, roughness: 0.45 }), pm2 = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }), pm3 = new T.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.3, metalness: 0.2 });
  { const uv = pole.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i); uv.setXY(i, uv.getY(i), a); } }
  let B = null; const addFence = s => { const g = new T.Group(), b = []; for (const y of [0.42, 0.86]) { const p = new T.Mesh(pole, W.wei ? pmW : pm1); p.position.y = y; p.castShadow = true; g.add(p); b.push(p); } for (const z of [-HALF - 0.3, HALF + 0.3]) { const a = new T.Mesh(post, pm2), c = new T.Mesh(ball, pm3); a.position.z = c.position.z = z; a.position.y = c.position.y = 0.3; g.add(a, c); } place(g, s, 0); B.add(g); W.fences.push({ s, g, b, hit: 0, lift: 0 }); };
  rock.mat.roughness = 0.75; const glow = rock.mat.clone(); glow.emissive = new T.Color('#8a4dff'); glow.emissiveIntensity = 0.4;
  const addRock = (s, d) => { const m = new T.Mesh(rock.geo, rock.mat); const z = 2.1 + rnd() * 0.35, bb = rock.geo.boundingBox, hoog = 1.35 + rnd() * 0.2, zy = hoog / (bb.max.y - bb.min.y); m.scale.set(z, zy, z); m.castShadow = true; const y0 = -bb.min.y * zy - 0.12, yaw = rnd() * 6.28; place(m, s, d, y0, yaw); B.add(m); W.rocks.push({ s, d, hoog, m, y0, yaw, lift: 0, t: rnd() * 6, norm: rock.mat, glow }); };
  const padT = canvasTex(128, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#12c9bd'); g.addColorStop(1, '#7ff5dc'); x.fillStyle = g; x.beginPath(); x.roundRect(2, 2, 124, 124, 22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; for (const o of [22, 58]) { x.beginPath(); x.moveTo(o, 28); x.lineTo(o + 34, 64); x.lineTo(o, 100); x.stroke(); } });
  const padG = new T.PlaneGeometry(3.4, 2.8).rotateX(-Math.PI / 2), padM = new T.MeshBasicMaterial({ map: padT, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const addPad = (s, d) => { const m = new T.Mesh(padG, padM); place(m, s, d, 0.05); B.add(m); W.pads.push({ s, d }); };
  const cr = (s, d, y = 0.95) => W.crystals.push({ s, d, y, on: true, x: 0, dd: d, yy: y });
  const row = (s, d, n = 5, dd = 0) => { for (let i = 0; i < n; i++) cr(s + i * 2.3, d + dd * i); };
  const arc = s => { for (let i = -2; i <= 2; i++) cr(s + i * 2, 0, 2.4 - i * i * 0.28); };
  const og = new T.OctahedronGeometry(0.42, 0).scale(0.8, 1.35, 0.8), om = new T.MeshStandardMaterial({ color: '#c9a2ff', roughness: 0.12, metalness: 0.1, emissive: '#8b46ff', emissiveIntensity: 0.55, flatShading: true });
  const spitsM = new T.MeshStandardMaterial({ color: '#b79bff', roughness: 0.14, metalness: 0.05, emissive: '#7a3dff', emissiveIntensity: 0.5, flatShading: true }), spitsG = new T.ConeGeometry(1, 1, 6).translate(0, 0.5, 0);
  const ringM = ['#ffd84a', '#ff7ab8', '#6fe3ff'].map(c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.3 })), sterV = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 5.2 : 7.6; sterV[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sterV.closePath();
  const gatV = new T.Path(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 4.6 : 6.8; gatV[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } gatV.closePath(); sterV.holes.push(gatV);
  const sterG = new T.ExtrudeGeometry(sterV, { depth: 0.5, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2 }).rotateY(Math.PI / 2);
  // Alles wat van de vorm van de baan afhangt, wordt hier (opnieuw) gebouwd.
  const burcht = maakKasteel(), wei = maakWei(rnd, { boom, huis, rock: rotsL });
  // voetbal uit 'Tiny Treats - Playful Bedroom' van Isa Lousberg (CC0)
  const bal = { geo: geoOf(balG) }; { let m; balG.scene.traverse(o => { if (o.isMesh) m = o; }); bal.geo.center(); bal.geo.computeBoundingSphere(); const k = 1 / bal.geo.boundingSphere.radius; bal.geo.scale(k, k, k); bal.mat = new T.MeshStandardMaterial({ map: m.material.map, roughness: 0.42, envMapIntensity: 0.8 }); bal.mat.map.anisotropy = 4; }
  const decor = new Decor(decG);
  // de kasteelzaal is ingericht: een feesttafel, een schat, vaten en fakkels tegen de zijmuren, ruim naast de baan
  burcht.add(decor.bouw([['tafel', -8.5, -0.9, -8.9, Math.PI / 2, 1.5], ['tafel', 17, -0.9, 8.9, Math.PI / 2, 1.5], ['schat', 8.5, -0.9, 9, Math.PI, 1.9], ['munten', 5.6, -0.9, 9.2, 1, 1.25], ['munten', 11.2, -0.9, 9.3, 2.4, 1], ['koffer', -17, -0.9, 9.2, Math.PI + 0.2, 1.6], ['kisten', -14.4, -0.9, 9.3, 0.5, 1.1], ['vat', 17.5, -0.9, -9, 0, 1.15], ['tonnen', 8.5, -0.9, -9.3, 0, 1.3], ...[-12.75, -4.25, 4.25, 12.75].flatMap(x => [-1, 1].map(k => ['fakkel', x, 3.4, k * 10.5, 0, 1.8])), ...[-1, 1].flatMap(k => [-10.9, 10.9].map(z => [z < 0 ? 'vaanB' : 'vaanR', k * 24.9, 7.6, z, k * Math.PI / 2, 1.5]))], false));
  W.props = { decor, boom, huis, rots: rotsL, burcht, wei, bal }; W.rnd = rnd;
  W.sfeer = groen => { sky.material.uniforms.w.value = groen ? 1 : 0; scene.environment = lucht[groen ? 1 : 0]; scene.fog.color.set(groen ? '#c4e2f7' : '#bfe0ff'); scene.fog.near = groen ? 130 : 110; scene.fog.far = groen ? 520 : 380; hemel.groundColor.set(groen ? '#9fc46a' : '#d9b8ff'); };
  // Kan je hier naast de baan lopen? In de wolken altijd (dan val je), in de wei alleen waar het gras ongeveer even hoog ligt.
  const O = frame(), DICHT = { kasteel: 1, sprong: 1, looping: 1, schroef: 1 };
  W.open = (s, k) => { const z = inZone(s, 10, 5); if (z && DICHT[z.k]) return false; if (!W.wei) return true; at(s, O); const a = Math.hypot(O.r.x, O.r.z) || 1, h = O.p.y + O.r.y * k * HALF - W.grond.land(O.p.x + O.r.x / a * k * (HALF + 2), O.p.z + O.r.z / a * k * (HALF + 2)); return h > -1.3 && h < 1.9; };
  W.toon = v => { if (B) B.visible = v; };
  W.bouw = (items, groen) => {
    W.wei = !!groen; W.sfeer(groen);
    if (B) { scene.remove(B); B.traverse(o => { if (o.userData.eigen) { o.geometry.dispose(); if (o.userData.eigen > 1) o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
    zaad = 20261; B = new T.Group(); scene.add(B); W.fences = []; W.rocks = []; W.crystals = []; W.pads = [];
    const baan = buildTrack(groen); baan.children.forEach(o => { o.userData.eigen = 2; }); B.add(baan); place(arch, START, 0, 0); place(line, START, 0, 0.03); B.add(arch, line); arch.visible = !kasteel;
    const S = [], mn = new T.Vector3(1e9, 1e9, 1e9), mx = mn.clone().negate(); for (let i = 0; i < 420; i++) { at(i / 420 * LEN, F); S.push(F.p.clone()); mn.min(F.p); mx.max(F.p); }
    if (kasteel) { burcht.zet(kasteel.p, kasteel.hoek, !!groen); B.add(burcht); for (let u = -30; u <= 30; u += 10) for (let v = -30; v <= 30; v += 10) S.push(new T.Vector3(kasteel.p.x + kasteel.tx * u - kasteel.tz * v, kasteel.p.y, kasteel.p.z + kasteel.tz * u + kasteel.tx * v)); }
    const done = [], put = (kind, n, sz0, sz1, near, far) => {
      const im = new T.InstancedMesh(kind.geo, kind.mat, n), m = new T.Matrix4(), q = new T.Quaternion(), top = kind.geo.boundingBox.max.y; let k = 0, tries = 0;
      while (k < n && tries++ < 5000) {
        const s = (((k + rnd() * 0.8 + Math.floor(tries / 50) * 0.37) / n) % 1) * LEN, sc = sz0 + rnd() * (sz1 - sz0); if (inZone(s)) continue; at(s, F);
        const d = (rnd() < 0.5 ? -1 : 1) * (near + sc / 2 + rnd() * (far - near)), p = F.p.clone().addScaledVector(F.r, d); p.y = F.p.y + (0.22 - top) * sc + rnd() * 5 - 3;
        if (S.some(t => Math.hypot(t.x - p.x, t.z - p.z) < sc / 2 + HALF + 2.5) || done.some(o => o.p.distanceTo(p) < (o.r + sc) * 0.62)) continue;
        done.push({ p, r: sc }); m.compose(p, q.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.28), new T.Vector3(sc, sc, sc)); im.setMatrixAt(k++, m);
      }
      im.count = k; im.computeBoundingSphere(); B.add(im);
    };
    if (!groen) { put(cas, 7, 11, 16, 9, 34); put(isl, 26, 10, 22, 7, 46); }
    const cl = new T.InstancedMesh(cg, cm, 330), m4 = new T.Matrix4(), bx = Math.max(420, mx.x - mn.x + 170) * (groen ? 2 : 1), bz = Math.max(380, mx.z - mn.z + 170) * (groen ? 2 : 1);
    for (let i = 0; i < 210;) {
      const cx = (rnd() - 0.5) * bx + (mn.x + mx.x) / 2, cz = (rnd() - 0.5) * bz + (mn.z + mx.z) / 2, cy = groen ? mx.y + 45 + rnd() * 50 : mn.y - 26 - rnd() * 16, big = groen ? 9 + rnd() * 12 : 7 + rnd() * 9;
      for (let k = 0; k < 6 && i < 210; k++, i++) { const r = big * (0.45 + rnd() * 0.55); m4.makeScale(r * 1.5, r * 0.7, r).setPosition(cx + (k - 2.5) * big * 0.8, cy + rnd() * 2, cz + (rnd() - 0.5) * big); cl.setMatrixAt(i, m4); }
    }
    // en wolken tussen de heuvels, op afstand van de baan
    let wn = 210; for (let pg = 0; !groen && pg < 900 && wn < 330; pg++) { const big = 4 + rnd() * 6, cx = (rnd() - 0.5) * (bx - 40) + (mn.x + mx.x) / 2, cz = (rnd() - 0.5) * (bz - 40) + (mn.z + mx.z) / 2, cy = mn.y - 8 + rnd() * (mx.y - mn.y + 14); if (S.some(q => Math.hypot(q.x - cx, q.z - cz) < big * 3.6 + 9) || done.some(o => o.p.distanceTo(new T.Vector3(cx, cy, cz)) < o.r + big * 2)) continue;
      for (let k = 0; k < 5 && wn < 330; k++) { const r = big * (0.5 + rnd() * 0.5) * (1 - Math.abs(k - 2) * 0.17); m4.makeScale(r * 1.4, r * 0.72, r).setPosition(cx + (k - 2) * big * 0.85, cy + rnd(), cz + (rnd() - 0.5) * big * 0.7); cl.setMatrixAt(wn++, m4); } }
    cl.count = wn; cl.computeBoundingSphere(); B.add(cl);
    // spiraaltoren: kristallen spits op een eiland
    if (groen) { W.grond = wei(B); openBoord(baan, W.open); } else for (const p of torens) { const y0 = p.y - TH / 2 - 3, e = new T.Mesh(isl.geo, isl.mat), sc = TR * 1.25; e.scale.setScalar(sc); e.position.set(p.x, y0 + (0.22 - isl.geo.boundingBox.max.y) * sc, p.z); B.add(e); for (const [dx, dz, r, h] of [[0, 0, 3.7, TH + 17], [2.9, 1.4, 2.2, TH * 0.62], [-2.6, 1.9, 2, TH * 0.45], [-0.6, -3.1, 2.3, TH * 0.8]]) { const m = new T.Mesh(spitsG, spitsM); m.scale.set(r, h, r); m.position.set(p.x + dx, y0 - 1, p.z + dz); m.rotation.set(dz * 0.022, dx, -dx * 0.022); B.add(m); } }
    // sterrenringen boven het gat
    for (const [a, b] of gaten) [0.2, 0.5, 0.8].forEach((q, i) => { const m = new T.Mesh(sterG, ringM[i]); place(m, a + (b - a) * q, 0, 1.6); B.add(m); });
    // stunts: een brede boost aan de ingang en kristallen in het midden
    for (const z of zones) { if (z.k === 'kasteel') { row(z.a + 7, 0, 5); row(z.a + 20, -2.6, 5); row(z.a + 32, 2.6, 5); continue; } for (const d of [-3, 0, 3]) addPad(z.a - 6, d); for (let s = z.a + 8; s < z.b - 4; s += 5) cr(s, z.k === 'looping' || z.k === 'toren' ? Math.sin((s - z.a) * 0.09) * 2.4 : 0); }
    if (items) {
      for (const q of items) { let s = plekOpBaan(q.u); const z = inZone(s, 20, 12); if (z) s = z.b + 12; s = T.MathUtils.clamp(s, START + 26, LEN - 8); if (q.k === 'hek') { addFence(s); arc(s); } else if (q.k === 'rots') addRock(s, q.d); else if (q.k === 'boost') { addPad(s, q.d); row(s + 5, q.d, 4); } }
      const vol = s => inZone(s, 16, 8) || [...W.fences, ...W.rocks, ...W.pads].some(o => Math.abs(o.s - s - 4) < 11);
      for (let s = START + 34, k = 0; s < LEN - 14; s += 22, k++) if (!vol(s)) k % 3 === 2 ? row(s - 2, (k % 2 ? 1 : -1) * 3, 6, k % 2 ? -1.1 : 1.1) : row(s, (k % 2 ? 1 : -1) * 2.6);
    } else {
      const seq = ['line', 'fence', 'rocks', 'pad', 'zig', 'gate', 'fence', 'rocks2', 'line', 'pad']; let k = 0;
      for (let s = START + 34; s < LEN - 12; s += 21) {
        const z = inZone(s, 26, 10); if (z) { s = z.b + 12 - 21 + 0.01; continue; }
        const side = k % 2 ? 1 : -1, q = seq[k++ % seq.length];
        if (q === 'line') row(s, side * 2.6);
        if (q === 'fence') { addFence(s + 4); arc(s + 4); }
        if (q === 'rocks') { addRock(s, side * 2.7); addRock(s + 9, -side * 2.7); row(s - 3, -side * 2.7, 3); row(s + 7, side * 2.7, 3); }
        if (q === 'pad') { addPad(s, side * 2.4); row(s + 5, side * 2.4, 4); }
        if (q === 'zig') row(s - 2, side * 3, 7, -side);
        if (q === 'gate') { addRock(s + 4, -3.2); addRock(s + 4, 3.2); row(s, 0, 5); }
        if (q === 'rocks2') { addRock(s, 0); addRock(s + 10, side * 3); row(s - 2, side * 3, 3); row(s + 8, -side * 2, 4); }
      }
    }
    W.cm = new T.InstancedMesh(og, om, W.crystals.length); W.cm.frustumCulled = false; B.add(W.cm);
  };

  // stenen brug voor de aardekracht: ronde keien met een graslaag
  const kei = new T.CylinderGeometry(1.5, 1.15, 1.7, 9, 1).scale(0.62, 1, 1.05).translate(0, 0.85, 0).toNonIndexed(); kei.computeVertexNormals();
  const zode = new T.LatheGeometry([[0, 1.86], [0.9, 1.85], [1.32, 1.8], [1.55, 1.66], [1.6, 1.48], [1.5, 1.3], [1.34, 1.27]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 26); { const q = zode.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)); if (q.getY(i) < 1.4) q.setY(i, q.getY(i) - 0.16 * Math.max(0, Math.sin(a * 6))); } } zode.scale(0.63, 1, 1.06); zode.computeVertexNormals();
  W.steen = new T.InstancedMesh(kei, new T.MeshStandardMaterial({ color: '#8a5a5c', roughness: 0.85, flatShading: true }), 40); W.gras = new T.InstancedMesh(zode, new T.MeshStandardMaterial({ color: '#56cfa2', roughness: 0.6 }), 40);
  for (const m of [W.steen, W.gras]) { m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); }

  // lichtbrug voor de lichtmagie: een gouden lint dat voor de unicorn uit rolt
  const LN = 72, lp = new Float32Array(LN * 6), lu = new Float32Array(LN * 6), li = []; for (let i = 0; i < LN - 1; i++) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('q', new T.BufferAttribute(lu, 3)); lg.setIndex(li);
  const licht = W.licht = new T.Mesh(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec3 q; varying vec3 v; void main(){ v=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform float t; vec3 regen(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
      void main(){ float u=abs(v.x), f=fract(v.y/2.2), balk=smoothstep(.0,.05,f)*smoothstep(.13,.08,f), rand=smoothstep(.78,.84,u), puls=pow(max(0.,sin(v.y*.55-t*16.)),8.);
        vec3 c=mix(vec3(1.,.80,.30),vec3(1.,.96,.78),.35+.65*puls); c=mix(c,vec3(1.),balk*.85); c=mix(c,mix(regen(v.y*.045-t*.35),vec3(1.),.3),rand); c=mix(c,vec3(1.),smoothstep(.95,.99,u));
        gl_FragColor=vec4(c,v.z*min(1.,.80+.15*puls+.2*balk+.2*rand)); }` })); licht.visible = false; licht.frustumCulled = false; licht.renderOrder = 3; scene.add(licht);
  // van a tot b meter; plek(s) geeft [zijwaarts, hoogte, dekking]
  W.zetLicht = (a, b, plek, t) => { licht.visible = b - a > 0.5; if (!licht.visible) return; licht.material.uniforms.t.value = t; for (let i = 0; i < LN; i++) { const s = a + (b - a) * i / (LN - 1), [d, h, al] = plek(s); at(s, F); for (let k = 0; k < 2; k++) { const o = i * 6 + k * 3, z = d + (k ? 1.75 : -1.75); lp[o] = F.p.x + F.r.x * z + F.u.x * h; lp[o + 1] = F.p.y + F.r.y * z + F.u.y * h; lp[o + 2] = F.p.z + F.r.z * z + F.u.z * h; lu[o] = k * 2 - 1; lu[o + 1] = s; lu[o + 2] = al; } } lg.attributes.position.needsUpdate = lg.attributes.q.needsUpdate = true; };

  // vonkjes
  const NP = 420, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), ps = new Float32Array(NP), pv = Array.from({ length: NP }, () => ({ v: new T.Vector3(), l: 0, m: 1, z: 1 })), pg = new T.BufferGeometry(); let pi = 0; const tc = new T.Color();
  pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3)); pg.setAttribute('size', new T.BufferAttribute(ps, 1));
  const pts = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.NormalBlending, uniforms: { h: { value: 700 } }, vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float h; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=size*h/-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 c; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float s=1.-(pow(q.x,.6)+pow(q.y,.6)); if(s<0.) discard; gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.25,.7,s)),smoothstep(0.,.18,s)); }' })); pts.frustumCulled = false; scene.add(pts); W.pts = pts;
  W.spark = (p, color, spread, size, life, vy = 1) => { const o = pv[pi], i = pi; pi = (pi + 1) % NP; pp[i * 3] = p.x + (Math.random() - 0.5) * spread * 0.3; pp[i * 3 + 1] = p.y; pp[i * 3 + 2] = p.z + (Math.random() - 0.5) * spread * 0.3; o.v.set((Math.random() - 0.5) * spread, (Math.random() * 0.8 + 0.2) * vy, (Math.random() - 0.5) * spread); o.l = o.m = life; o.z = size; tc.set(color); pc[i * 3] = tc.r; pc[i * 3 + 1] = tc.g; pc[i * 3 + 2] = tc.b; };
  W.particles = dt => { for (let i = 0; i < NP; i++) { const o = pv[i]; if (o.l <= 0) { ps[i] = 0; continue; } o.l -= dt; o.v.y -= dt * 2.5; pp[i * 3] += o.v.x * dt; pp[i * 3 + 1] += o.v.y * dt; pp[i * 3 + 2] += o.v.z * dt; ps[i] = o.z * Math.max(0, o.l / o.m); } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true; };
  return W;
}
