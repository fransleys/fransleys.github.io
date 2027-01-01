// De groene wereld: glooiend grasland dat de vorm van de baan volgt, met bomen, huisjes, rotsen en meertjes.
import * as T from 'three';
import { BULTGL, geefRelief, pannenMateriaal, kegelPan } from './relief.js';
import { LEN, HALF, at, frame, inZone, kasteel, gaten, torens, TH, roadTime } from './track.js';
const F = frame(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ruis = (x, z) => Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.7) + 0.55 * Math.sin(x * 0.071 - z * 0.052 + 2.1) + 0.3 * Math.cos(x * 0.13 + z * 0.117);

// Hoogte van de grond op elke plek: vlak onder de baan, en verderop zachte heuvels.
function maakGrond() {
  const P = [], stap = 2.2, n = Math.round(LEN / stap); let mx = -1e9, mn = 1e9; const lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (let i = 0; i < n; i++) {
    const s = i / n * LEN; at(s, F); const z0 = inZone(s, 0, 0), z = z0 && z0.k !== 'kasteel', u = F.u, vlak = u.y > 0.3; mn = Math.min(mn, F.p.y); mx = Math.max(mx, F.p.y); lo[0] = Math.min(lo[0], F.p.x); lo[1] = Math.min(lo[1], F.p.z); hi[0] = Math.max(hi[0], F.p.x); hi[1] = Math.max(hi[1], F.p.z);
    P.push({ s, x: F.p.x, y: F.p.y, z: F.p.z, a: vlak ? -u.x / u.y : 0, b: vlak ? -u.z / u.y : 0, vrij: !z, vlak });
  }
  const kaal = (x, z) => {
    let hof = null, sw = 0, sy = 0, cap = 1e9, voet = 1e9, dm = 1e9;
    for (const p of P) {
      const dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz; if (d2 < dm) dm = d2; const off = p.a * dx + p.b * dz;
      if (p.vrij) { const w = 1 / ((d2 + 12) * (d2 + 12)); sw += w; sy += w * (p.y + Math.max(-3.6, Math.min(3.6, off))); }
      if (d2 < 225) { const L = Math.sqrt(d2), y = p.y + (p.vlak ? off : 0) - 0.6; if (L < 7.4) { cap = Math.min(cap, y); if (p.vrij) voet = Math.min(voet, y); } else cap = Math.min(cap, y + (L - 7.4) * 0.75); }
    }
    // vlakke binnenplaats rond het kasteel
    if (kasteel) { const dx = x - kasteel.p.x, dz = z - kasteel.p.z, u = Math.max(0, Math.abs(dx * kasteel.tx + dz * kasteel.tz) - 27), v = Math.max(0, Math.abs(-dx * kasteel.tz + dz * kasteel.tx) - 28), e = Math.hypot(u, v); if (e < 26) { const y = kasteel.p.y - 1.5, f = 1 - sm(0, 26, e); hof = [y, f]; } }
    dm = Math.sqrt(dm); let h = voet < 1e8 ? voet : sy / sw - 0.6 + (ruis(x, z) + 0.35) * 8 * sm(14, 75, dm); if (hof) { h += (hof[0] - h) * hof[1]; } return [Math.min(h, cap), dm];
  };
  // meertjes onder de sprong
  const meren = gaten.map(([a, b]) => { at((a + b) / 2, F); const c = F.p.clone(), t = F.t.clone().setY(0).normalize(), m = { x: c.x, z: c.z, tx: t.x, tz: t.z, ra: (b - a) * 0.43, rb: 34 }; let laag = 1e9; for (let i = 0; i < 28; i++) { const h = i / 28 * 6.283, u = Math.cos(h) * m.ra * 1.2, v = Math.sin(h) * m.rb * 1.15; laag = Math.min(laag, kaal(c.x + t.x * u - t.z * v, c.z + t.z * u + t.x * v)[0]); } m.y = laag - 3.2; return m; });
  const inMeer = (m, x, z) => { const dx = x - m.x, dz = z - m.z, u = (dx * m.tx + dz * m.tz) / m.ra, v = (-dx * m.tz + dz * m.tx) / m.rb; return Math.hypot(u, v) + 0.07 * Math.sin(Math.atan2(v, u) * 5 + 1); };
  const hoogte = (x, z) => { const r = kaal(x, z); for (const m of meren) { const d = inMeer(m, x, z); if (d < 1.12) r[0] = Math.min(r[0], r[0] + (m.y - 3.5 - r[0]) * (1 - sm(0.72, 1.12, d))); } return r; };
  return { P, hoogte, meren, inMeer, lo, hi, mn, mx };
}

function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }

// bloemetje: vijf blaadjes rond een geel hart, op een steeltje
function bloem() {
  const P = [], K = [], tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) K.push(...k); }, W1 = [1, 1, 1], H = [1, 0.72, 0.12], S = [0.32, 0.55, 0.2], y = 0.5; for (let i = 0; i < 5; i++) { const a = i * 1.2566, p = (r, d, h) => [Math.cos(a + d) * r, y + h, Math.sin(a + d) * r]; tri(p(0.03, 0, 0), p(0.14, 0.5, 0.03), p(0.21, 0.18, 0.055), W1); tri(p(0.03, 0, 0), p(0.21, 0.18, 0.055), p(0.21, -0.18, 0.055), W1); tri(p(0.03, 0, 0), p(0.21, -0.18, 0.055), p(0.14, -0.5, 0.03), W1); const q = (d, h) => [Math.cos(a + d) * 0.065, y + h, Math.sin(a + d) * 0.065]; tri([0, y + 0.07, 0], q(0.63, 0.03), q(-0.63, 0.03), H); } tri([-0.014, 0, 0], [0.014, 0, 0], [0, y, 0], S); tri([0, 0, -0.014], [0, 0, 0.014], [0, y, 0], S);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3); return g;
}
export function maakWei(rnd, props) {
  const { boom, huis, rock } = props;
  // gras met zachte vlekken, en rots waar het steil is
  const gm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 });
  gm.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; float gH; ${BULTGL} float gh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+vec2(1.,1.)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float d=1.-smoothstep(20.,90.,length(vViewPosition)); vec2 wq=vW.xz+2.2*vec2(gn(vW.xz*.31),gn(vW.xz*.27+9.)); float g1=gn(wq*.13),g2=smoothstep(.3,.7,gn(wq*.55+4.)),g3=smoothstep(.35,.65,gn(wq*vec2(1.5,2.1)+2.)); diffuseColor.rgb*=.87+.22*g1+(.35+.65*d)*(g2-.5)*.10+d*(g3-.5)*.075; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,1.05,.72),smoothstep(.55,.85,gn(wq*.09+20.))*.5); gH=d*(g1*.3+g2*.05+g3*.035); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bult(normal, gH);');
  };
  const paalG = new T.CylinderGeometry(0.34, 0.4, 1, 8).translate(0, -0.5, 0), paalM = geefRelief(new T.MeshStandardMaterial({ color: '#b07a45', roughness: 0.85 }), 'paal');
  const waterM = new T.MeshStandardMaterial({ color: '#3fb4dd', roughness: 0.08, metalness: 0.1, envMapIntensity: 1.6, transparent: true, opacity: 0.9 });
  // grasplukjes die meebewegen in de wind
  const pl = [], pn = []; for (const [a, o, h] of [[0, 0, 1], [2.1, 0.13, 0.78], [4.2, 0.12, 0.86]]) { const c = Math.cos(a), s = Math.sin(a); pl.push(c * o - s * 0.085, 0, s * o + c * 0.085, c * o + s * 0.085, 0, s * o - c * 0.085, c * (o + 0.2), h, s * (o + 0.2)); for (let i = 0; i < 3; i++) pn.push(0, 1, 0); }
  const plG = new T.BufferGeometry(); plG.setAttribute('position', new T.Float32BufferAttribute(pl, 3)); plG.setAttribute('normal', new T.Float32BufferAttribute(pn, 3));
  const plM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.5 });
  plM.onBeforeCompile = s => { s.uniforms.uT = roadTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y; { vec4 w = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += position.y * position.y * .22 * sin(uT * 2.2 + w.x * .25 + w.z * .19); }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .80 + .46 * vH; diffuseColor.r *= .96 + .22 * vH;'); };
  const blG = bloem(), blM = new T.MeshStandardMaterial({ roughness: 0.8, side: T.DoubleSide, vertexColors: true });
  const steen = canvas(128, 128, (x, w, h) => { x.fillStyle = '#b9ab98'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = ['#cfc2ae', '#c3b5a1', '#d8ccb9', '#b8a994'][(r * 3 + c * 5) % 4]; x.beginPath(); x.roundRect(c * 32 + (r % 2) * 16 - 14, r * 32 + 2, 28, 28, 7); x.fill(); } }); steen.repeat.set(5, 9);
  const muurM = new T.MeshStandardMaterial({ map: steen, roughness: 0.9 }), dakM = pannenMateriaal({ color: '#ee7448', emissive: '#6b1f08' }), raamM = new T.MeshStandardMaterial({ color: '#ffd46b', emissive: '#ffb52e', emissiveIntensity: 0.6 });

  const bouw = B => {
    const G = maakGrond(), eigen = m => { m.userData.eigen = 1; return m; }, tc = new T.Color(), mid = [(G.lo[0] + G.hi[0]) / 2, (G.lo[1] + G.hi[1]) / 2], half = [(G.hi[0] - G.lo[0]) / 2 + 85, (G.hi[1] - G.lo[1]) / 2 + 85];
    // het land zelf; de buitenste randen lopen uit tot bergen aan de horizon
    const nx = Math.min(170, Math.round(half[0] * 2 / 3.1)), nz = Math.min(170, Math.round(half[1] * 2 / 3.1)), rek = 9, X = [], Z = []; for (const [arr, n, c, h] of [[X, nx, mid[0], half[0]], [Z, nz, mid[1], half[1]]]) for (let i = -rek; i <= n + rek; i++) { const t = i / n * 2 - 1, o = i < 0 ? -i : i > n ? i - n : 0; arr.push(c + (o ? Math.sign(t) * (h + o * o * 6) : t * h)); }
    const w = X.length, d = Z.length, pos = new Float32Array(w * d * 3), hs = new Float32Array(w * d), ds = new Float32Array(w * d);
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = j * w + i, [h, dm] = G.hoogte(X[i], Z[j]), o = Math.max(0, i - (w - 1 - rek), rek - i, j - (d - 1 - rek), rek - j); hs[k] = h + o * o * 0.75 * (0.75 + 0.5 * ruis(X[i] * 0.4, Z[j] * 0.4)); ds[k] = dm; pos[k * 3] = X[i]; pos[k * 3 + 1] = hs[k]; pos[k * 3 + 2] = Z[j]; }
    const ix = []; for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
    const col = new Float32Array(w * d * 3), no = g.attributes.normal, A = new T.Color('#8fd14f'), C = new T.Color('#4fa83c'), R = new T.Color('#a98a66'), S0 = new T.Color('#d9bd86');
    for (let k = 0; k < w * d; k++) { tc.copy(A).lerp(C, sm(-0.9, 1, ruis(pos[k * 3] * 1.7, pos[k * 3 + 2] * 1.7))); tc.lerp(R, sm(0.74, 0.56, no.getY(k))); tc.lerp(S0, 0.55 * sm(8.5, 5.8, ds[k])); for (const m of G.meren) tc.lerp(S0, 0.8 * sm(1.16, 1.02, G.inMeer(m, pos[k * 3], pos[k * 3 + 2])) * sm(m.y + 3, m.y, hs[k])); col[k * 3] = tc.r; col[k * 3 + 1] = tc.g; col[k * 3 + 2] = tc.b; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); const land = eigen(new T.Mesh(g, gm)); land.receiveShadow = true; B.add(land);
    for (const m of G.meren) { const c = eigen(new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), waterM)); c.scale.set(m.ra * 1.12, 1, m.rb * 1.12); c.rotation.y = -Math.atan2(m.tz, m.tx); c.position.set(m.x, m.y, m.z); B.add(c); }

    const M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), sc = new T.Vector3(), bezet = kasteel ? [[-16, 0], [0, 0], [16, 0], [-16, 18], [0, 20], [16, 18], [-16, -18], [0, -20], [16, -18], [-44, 24], [-58, 30], [-72, 36], [-86, 40]].map(([u, v]) => [kasteel.p.x + kasteel.tx * u - kasteel.tz * v, kasteel.p.z + kasteel.tz * u + kasteel.tx * v, 13]) : [], inst = (geo, mat) => ({ geo, mat, count: 0, vak: new Map() });
    // Alles wordt per vak van 85 meter gebundeld, zodat het toestel alleen tekent wat in beeld is.
    const klaar = o => { for (const l of o.vak.values()) { const m = new T.InstancedMesh(o.geo, o.mat, l.length); l.forEach((e, i) => { m.setMatrixAt(i, e.m); if (e.k) m.setColorAt(i, e.k); }); m.computeBoundingSphere(); m.receiveShadow = o.geo !== plG; B.add(m); } };
    const zet = (m, x, y, z, r, a, b = a, c = a) => { m.count++; const e = { m: M.compose(v.set(x, y, z), q.setFromAxisAngle(Y, r), sc.set(a, b, c)).clone(), k: null }, s = Math.floor(x / 85) + '_' + Math.floor(z / 85); if (!m.vak.has(s)) m.vak.set(s, []); m.vak.get(s).push(e); return e; };
    // zachte schaduwvlek op de grond onder bomen, huizen en rotsen
    const vlek = (x, z, r, d2) => { const i0 = Math.max(0, X.findIndex(e => e > x - r)), j0 = Math.max(0, Z.findIndex(e => e > z - r)); for (let j = j0; j < d && Z[j] < z + r; j++) for (let i = i0; i < w && X[i] < x + r; i++) { const f = 1 - d2 * sm(r, r * 0.3, Math.hypot(X[i] - x, Z[j] - z)), k = (j * w + i) * 3; col[k] *= f; col[k + 1] *= f; col[k + 2] *= f; } };
    // palen onder alles wat boven de grond uitsteekt
    const palen = inst(paalG, paalM); for (let s = 0; s < LEN && palen.count < 416; s += 8.5) { at(s, F); if (F.u.y < 0.5 || gaten.some(o => s > o[0] - 1 && s < o[1] + 1)) continue; for (const k of [-1, 1]) { const x = F.p.x + F.r.x * k * (HALF + 0.1), z = F.p.z + F.r.z * k * (HALF + 0.1), y = F.p.y + F.r.y * k * (HALF + 0.1) - 0.5, h = G.hoogte(x, z)[0]; if (y - h < 1.6 || G.P.some(p => p.y < y - 2 && Math.hypot(p.x - x, p.z - z) < HALF + 1.6)) continue; zet(palen, x, y, z, 0, 1, y - h + 1.5, 1); } }
    // een stenen toren in de spiraal
    for (const p of torens) { const y0 = p.y - TH / 2, y = Math.min(y0, G.hoogte(p.x, p.z)[0]) - 1, h = y0 + TH + 9 - y, t = eigen(new T.Mesh(new T.CylinderGeometry(3.7, 4.5, h, 18).translate(0, h / 2, 0), muurM)), r = eigen(new T.Mesh(new T.CylinderGeometry(5, 4.4, 2.4, 18).translate(0, h, 0), muurM)), k = eigen(new T.Mesh(kegelPan(new T.ConeGeometry(5.9, 9.5, 18), 5.9, 9.5).translate(0, h + 5.8, 0), dakM)); for (const o of [t, r, k]) { o.position.set(p.x, y, p.z); B.add(o); } for (let i = 0; i < 9; i++) { const a = i * 2.2, f = eigen(new T.Mesh(new T.CapsuleGeometry(0.55, 1.1, 4, 8), raamM)), hh = 6 + i * (h - 9) / 9, rr = 4.5 - 0.8 * hh / h; f.scale.z = 0.35; f.position.set(p.x + Math.sin(a) * rr, y + hh, p.z + Math.cos(a) * rr); f.rotation.y = a; B.add(f); } bezet.push([p.x, p.z, 24]); }
    // huisjes, bomen en rotsen, nooit op de baan of in het water
    const plek = (r, van, tot, vlak) => { for (let i = 0; i < 60; i++) { const s = rnd() * LEN; at(s, F); const k = rnd() < 0.5 ? -1 : 1, a = Math.hypot(F.r.x, F.r.z) || 1, l = van + r + rnd() * rnd() * (tot - van), x = F.p.x + F.r.x / a * k * l, z = F.p.z + F.r.z / a * k * l; if (bezet.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] + r) || G.meren.some(m => G.inMeer(m, x, z) < 1.2 + r / 40) || G.P.some(p => Math.hypot(p.x - x, p.z - z) < r + HALF + 2.2)) continue; const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(o => G.hoogte(x + o[0] * 0.8, z + o[1] * 0.8)[0]), laag = Math.min(...h); if (Math.max(...h) - laag > vlak) continue; let dichtst = G.P[0], bd = 1e9; for (const p of G.P) { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < bd) { bd = e; dichtst = p; } } return { x, z, y: laag, naar: Math.atan2(dichtst.x - x, dichtst.z - z) }; } return null; };
    const by = k => k.geo.boundingBox.min.y, hz = inst(huis.geo, huis.mat), bo = inst(boom.geo, boom.mat), ro = inst(rock.geo, rock.mat);
    for (let i = 0; i < 11; i++) { const z = 10 + rnd() * 3, p = plek(z * 0.62, 3.5, 34, 3); if (!p) continue; bezet.push([p.x, p.z, z * 0.62 + 1]); zet(hz, p.x, p.y - by(huis) * z - 0.35, p.z, p.naar + huis.voor + (rnd() - 0.5) * 0.7, z); vlek(p.x, p.z, z * 0.85, 0.5); }
    for (let i = 0; i < 95; i++) { const z = 9 + rnd() * 8, p = plek(z * 0.42, i < 45 ? 2.5 : 12, i < 45 ? 26 : 95, 6); if (!p) continue; bezet.push([p.x, p.z, z * 0.36]); zet(bo, p.x, p.y - by(boom) * z - 0.25, p.z, rnd() * 6.28, z, z * (0.9 + rnd() * 0.3)).k = new T.Color().setHSL(0.27 + rnd() * 0.05, 0.25, 0.86 + rnd() * 0.12); vlek(p.x + z * 0.12, p.z + z * 0.1, z * 0.62, 0.55); }
    for (let i = 0; i < 60; i++) { const z = 1.6 + rnd() * rnd() * 7, p = plek(z * 0.5, 1.2, i < 35 ? 14 : 70, 5); if (!p) continue; bezet.push([p.x, p.z, z * 0.45]); zet(ro, p.x, p.y - by(rock) * z - z * 0.12, p.z, rnd() * 6.28, z, z * (0.8 + rnd() * 0.5)); if (z > 3) vlek(p.x, p.z, z * 0.8, 0.4); }
    // gras en bloemen langs de baan
    const gr = inst(plG, plM), bl = inst(blG, blM), groen = ['#6fc043', '#83cf4d', '#5bb03c', '#9bd95a'], fleur = ['#ffffff', '#ffe066', '#ff9ec7', '#c79bff', '#ff7d6b'], GK = groen.map(c => new T.Color(c));
    const strooi = (m, van, tot, f) => { const s = rnd() * LEN; at(s, F); if (inZone(s, 0, 0)) return; const k = rnd() < 0.5 ? -1 : 1, a = Math.hypot(F.r.x, F.r.z) || 1, l = van + rnd() * rnd() * (tot - van), x = F.p.x + F.r.x / a * k * l + (rnd() - 0.5), z = F.p.z + F.r.z / a * k * l + (rnd() - 0.5), [h, dm] = G.hoogte(x, z); if (dm < HALF + 1 || G.meren.some(q2 => G.inMeer(q2, x, z) < 1.1)) return; f(x, h, z); };
    for (let i = 0; i < 9500; i++) strooi(gr, HALF + 1.1, 24, (x, h, z) => { const a = 0.55 + rnd() * 0.75; zet(gr, x, h - 0.06, z, rnd() * 6.28, a, a * (0.9 + rnd() * 0.6)).k = GK[Math.floor(rnd() * 4)]; });
    for (let i = 0; i < 320; i++) { const kl = fleur[Math.floor(rnd() * 5)]; strooi(bl, HALF + 1.6, 22, (x, h, z) => { for (let k = 0; k < 4 && bl.count < 1100; k++) { const x2 = x + (rnd() - 0.5) * 2.2, z2 = z + (rnd() - 0.5) * 2.2; zet(bl, x2, G.hoogte(x2, z2)[0], z2, rnd() * 6.28, 0.8 + rnd() * 0.7).k = new T.Color(kl); } }); }
    for (const m of [palen, hz, bo, ro, gr, bl]) klaar(m); g.attributes.color.needsUpdate = true;
    // hoogte van het land zoals het getekend is, voor wie naast de baan loopt
    const vak = (arr, n, c, h, v) => { const i = Math.min(arr.length - 2, Math.max(0, Math.floor((v - c + h) / (2 * h) * n) + rek)); return [i, Math.min(1, Math.max(0, (v - arr[i]) / (arr[i + 1] - arr[i])))]; };
    G.land = (x, z) => { const [i, f] = vak(X, nx, mid[0], half[0], x), [j, e] = vak(Z, nz, mid[1], half[1], z), a = j * w + i; return f + e < 1 ? hs[a] + (hs[a + 1] - hs[a]) * f + (hs[a + w] - hs[a]) * e : hs[a + w + 1] + (hs[a + w] - hs[a + w + 1]) * (1 - f) + (hs[a + 1] - hs[a + w + 1]) * (1 - e); };
    return G;
  };
  plM.userData.sier = blM.userData.sier = 1;
  return Object.assign(bouw, { gm, plG, plM, blG, blM });
}
