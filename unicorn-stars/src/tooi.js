// Teleport, IJs en Vuur: gemaakt uit de modellen die er al waren, zonder nieuwe bestanden.
// VACHT schildert de huid opnieuw in de tekencode; tooi() hangt er kristallen, vlammen of ringen aan die met het skelet meebewegen.
import * as T from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
export const VACHT = /* glsl */`
float ruisje(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 willek(vec3 p){ return vec3(ruisje(p), ruisje(p + 17.3), ruisje(p + 41.9)); }
float zacht(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = mix(mix(mix(ruisje(i), ruisje(i+vec3(1,0,0)), f.x), mix(ruisje(i+vec3(0,1,0)), ruisje(i+vec3(1,1,0)), f.x), f.y), mix(mix(ruisje(i+vec3(0,0,1)), ruisje(i+vec3(1,0,1)), f.x), mix(ruisje(i+vec3(0,1,1)), ruisje(i+vec3(1,1,1)), f.x), f.y), f.z); return a; }
// afstand tot de rand tussen twee cellen: barsten in lava of in ijs
float barst(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++) { vec3 g = vec3(float(x),float(y),float(z)), r = g + willek(i+g) - f; float d = dot(r,r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
vec3 vacht(vec3 c, vec3 p, vec3 n, out vec3 licht){
  licht = vec3(0.); vec3 uit; float l = dot(c, vec3(.3,.55,.15));
  if (uSoort > 4.5) {                                    // VUUR: zwarte steen met gloeiende barsten, manen van vlam
    float maan = smoothstep(.02, .16, c.g - max(c.r*.92, c.b)), hoorn = smoothstep(.34,.5,c.r) * smoothstep(.3,.42,p.y), oog = smoothstep(.55,.75,l) * (1.-maan) * (1.-hoorn);
    vec3 steen = mix(vec3(.030,.022,.030), vec3(.17,.085,.075), smoothstep(.02,.28,l));
    float b = barst(p * 9.5 + .35 * zacht(p*14.)), stroom = .62 + .38 * sin(uTijd*2.1 + p.x*17. + p.y*11.), onder = smoothstep(.12,-.42,p.y);
    float gl = (1. - smoothstep(.02,.10,b)) * stroom * (.45 + onder) * smoothstep(.5,.3,p.y); vec3 lava = mix(vec3(1.,.10,.01), vec3(1.,.72,.12), smoothstep(.35,1.,gl));
    float h = clamp(.5 + (l-.16)*2.6 + .28*sin(p.y*30. - uTijd*5. + p.x*18.), 0., 1.); vec3 vlam = mix(mix(vec3(.62,.03,.02), vec3(1.,.28,.02), smoothstep(0.,.5,h)), vec3(1.,.83,.2), smoothstep(.45,1.,h));
    uit = mix(steen, vlam, maan); uit = mix(uit, mix(vec3(.9,.25,.03), vec3(1.,.85,.35), smoothstep(.3,.5,p.y)), hoorn); uit = mix(uit, c, oog);
    licht = lava * gl * (1.-maan) * (1.-oog) * (1.2 + uKracht) + vlam * vlam * maan * (.55 + .5*uKracht) + uit * hoorn * .5;
    return uit; }
  float maan = smoothstep(.16, .42, c.r - c.b), vel = 1. - maan; float donker = smoothstep(.16, .05, l) * vel;   // ogen en wimpers blijven
  if (uSoort > 3.5) {                                    // IJS: doorschijnend blauw met rijp, manen van kristal
    float s = smoothstep(.35,.9,l), fac = floor(fract(zacht(p*vec3(9.,14.,20.))*5.)*3.)/3.;
    vec3 huid = mix(vec3(.13,.38,.66), vec3(.60,.86,.97), s); huid = mix(huid, vec3(.10,.30,.62), smoothstep(-.12,-.5,p.y)*.75); float b = barst(p*6.5), rijp = smoothstep(.55,.95, zacht(p*26.) * .55 + max(0.,n.y) * .75);
    huid = mix(huid, vec3(.93,.99,1.), (1.-smoothstep(.0,.045,b))*.75); huid = mix(huid, vec3(.95,.99,1.), rijp*.85);
    vec3 kr = mix(vec3(.03,.22,.62), vec3(.50,.93,1.), clamp(l*1.15 + fac*.35 - .15, 0., 1.)); uit = mix(huid, kr, maan); uit = mix(uit, c, donker);
    float gl = pow(max(0., sin(p.x*22. + p.y*31. - uTijd*1.7)), 24.); licht = (vec3(.10,.45,.75) * maan * .35 + vec3(.7,.95,1.) * gl * (maan*.8+.25)) * (1. + uKracht*1.5) * (1.-donker) + (1.-smoothstep(0.,.045,b))*vec3(.1,.4,.6)*vel*.35;
    return uit; }
  // TELEPORT: diepe ruimte met sterren, en blokjes die aan de benen en de staart wegflitsen
  float g = smoothstep(-.42, .38, p.x + p.y*.35); vec3 nevel = mix(vec3(.02,.20,.27), vec3(.33,.03,.30), g); nevel += vec3(.02,.34,.34) * smoothstep(.5,.85,zacht(p*7.+vec3(0.,0.,uTijd*.12))) + vec3(.42,.06,.34) * smoothstep(.55,.9,zacht(p*9.+31.-vec3(uTijd*.1)));
  vec3 cel = floor(p*46.), w = willek(cel); vec3 q = fract(p*46.) - .5 - (w-.5)*.5; float ster = step(.93, w.x) * smoothstep(.34,.05,length(q)) * (.5+.5*sin(uTijd*(2.+w.y*4.)+w.z*6.3));
  nevel *= .55 + .6*smoothstep(.3,.9,l); float kl = .5 + .5*sin(p.y*16. + p.x*9. - uTijd*2.6); vec3 neon = mix(vec3(.08,.95,.83), vec3(1.,.24,.84), kl) * (.45 + .75*l);
  uit = mix(nevel, neon, maan); uit = mix(uit, c, donker); licht = vec3(.9,1.,1.) * ster * vel * (1.-donker) * 1.3 + neon * maan * (.28 + uKracht*.9);
  vec3 blok = floor(p*30.); float rand = max(smoothstep(-.16,-.50,p.y), smoothstep(-.33,-.55,p.x)); float weg = ruisje(blok + floor(uTijd*3. + ruisje(blok)*6.)); float drempel = rand*.40 + uKracht*.38;
  if (weg < drempel - .07) discard; if (weg < drempel) { uit = neon*.3; licht = mix(vec3(.1,1.,.9), vec3(1.,.3,.9), kl) * 1.5; }
  return uit; }`;

// ---------- onderdelen die aan de botten hangen ----------
const kaal = g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }, voeg = l => mergeGeometries(l.map(kaal));
const kristal = (r, h, x, y, z, rx = 0, rz = 0, zij = 6) => { const g = voeg([new T.CylinderGeometry(0, r, h * 0.42, zij).translate(0, h * 0.71, 0), new T.CylinderGeometry(r, r * 0.55, h * 0.5, zij).translate(0, h * 0.25, 0)]); g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z); g.computeVertexNormals(); return g; };
// een vlam: een druppel waarvan de top in de tekencode heen en weer likt; 'v' loopt van voet (0) naar top (1)
const vlam = (r, h, x, y, z, rz = 0, rx = 0) => { const g = new T.SphereGeometry(r, 9, 9), p = g.attributes.position, v = new Float32Array(p.count), f = new Float32Array(p.count), s = Math.random() * 9; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) / r + 1) / 2, d = t > 0.35 ? 1 - ((t - 0.35) / 0.65) ** 1.4 * 0.97 : 1; p.setXYZ(i, p.getX(i) * d, t * h, p.getZ(i) * d); v[i] = t; f[i] = s; } g.setAttribute('v', new T.BufferAttribute(v, 1)); g.setAttribute('f', new T.BufferAttribute(f, 1)); g.deleteAttribute('uv'); g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z); return g.toNonIndexed(); };
const maak = {
  ijs: () => ({
    head: voeg([kristal(0.036, 0.25, 0.162, 0.132, 0, 0, -0.86, 6), ...[[0.03, 0.19, 0.018, 0.13, 0.1], [0.0, 0.18, 0.022, 0.17, 0.35], [-0.035, 0.15, 0.024, 0.19, 0.62]].map(([x, y, r, h, a]) => kristal(r, h, x, y, 0, 0, a))]),
    neck: voeg([[-0.04, 0.18, 0.026, 0.21, 0.8], [-0.065, 0.11, 0.028, 0.23, 0.98], [-0.08, 0.04, 0.025, 0.19, 1.12]].flatMap(([x, y, r, h, a]) => [-1, 0, 1].map(s => kristal(r * (s ? 0.72 : 1), h * (s ? 0.72 : 1), x, y, s * 0.026, s * 0.5, a)))),
    hips: voeg([[-0.06, 0.065, 0.022, 0.1, 0.5], [-0.01, 0.07, 0.016, 0.07, 0.25]].flatMap(([x, y, r, h, a]) => [-1, 1].map(s => kristal(r, h, x, y, s * 0.045, s * 0.55, a)))),
    tail2: voeg([0, 1, 2, 3].map(i => kristal(0.02 - i * 0.002, 0.13, -0.01 - i * 0.02, 0.035 - i * 0.035, (i % 2 ? 1 : -1) * 0.02, (i % 2 ? 1 : -1) * 0.5, 1.15 + i * 0.25))),
    ...Object.fromEntries(['FFL', 'FFR', 'HFL', 'HFR'].map(b => [b, voeg([0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283; return kristal(0.013, 0.055, Math.cos(a) * 0.043, -0.02, Math.sin(a) * 0.043, Math.sin(a) * 0.45, -Math.cos(a) * 0.45, 5); }))])) }),
  vuur: () => ({
    head: mergeGeometries([vlam(0.03, 0.15, -0.02, 0.2, 0, 0.35), vlam(0.026, 0.12, 0.03, 0.2, 0.01, 0.15), vlam(0.03, 0.16, -0.07, 0.15, -0.01, 0.6)]),
    neck: mergeGeometries([[-0.05, 0.2, 0.036, 0.19, 0.7], [-0.085, 0.13, 0.04, 0.21, 0.9], [-0.11, 0.05, 0.038, 0.19, 1.05]].flatMap(([x, y, r, h, a]) => [-1, 1].map(s => vlam(r, h, x, y, s * 0.028, a, s * 0.28)))),
    tail2: mergeGeometries([vlam(0.045, 0.24, -0.02, 0.01, 0, 1.25), vlam(0.036, 0.2, -0.01, 0.03, 0.03, 0.95, 0.2), vlam(0.036, 0.2, -0.03, -0.02, -0.03, 1.6, -0.2)]),
    tail3: mergeGeometries([vlam(0.038, 0.22, 0, -0.02, 0, 1.5), vlam(0.03, 0.17, 0, -0.07, 0.02, 1.9)]),
    ...Object.fromEntries(['FFL', 'FFR', 'HFL', 'HFR'].map(b => [b, mergeGeometries([0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283 + 0.4; return vlam(0.02, 0.095, Math.cos(a) * 0.04 - 0.008, -0.045, Math.sin(a) * 0.04, 0.35 - Math.cos(a) * 0.25, Math.sin(a) * 0.25); }))])) }),
};
const vorm = {}; let ring, blokGeo;
// Een ijsblok om wie bevroren is.
export function ijsblok() {
  if (!blokGeo) { blokGeo = new T.IcosahedronGeometry(1, 1); const p = blokGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.12 * Math.sin(x * 7 + y * 5) * Math.cos(z * 6 - y * 4); p.setXYZ(i, x * k * 1.55, Math.max(-1.25, y * k * 1.55) + 1.25, z * k * 1.05); } blokGeo.computeVertexNormals(); }
  const m = new T.Mesh(blokGeo, new T.MeshPhysicalMaterial({ color: '#a8ecff', emissive: '#2a9be8', emissiveIntensity: 0.3, roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.5, flatShading: true, envMapIntensity: 1.8, clearcoat: 1, depthWrite: false })); m.visible = false; m.renderOrder = 2; return m;
}
export function tooi(kind, bones, u) {
  if (!['ijs', 'vuur', 'teleport'].includes(kind)) return null; const los = [], mats = []; let stap = () => {};
  const hang = (bot, geo, mat) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.userData.tooi = true; bones[bot]?.add(m); los.push(m); return m; };
  if (kind !== 'teleport') {
    const g = vorm[kind] ||= maak[kind](); let mat;
    if (kind === 'ijs') { mat = new T.MeshPhysicalMaterial({ color: '#9be8ff', emissive: '#1b8fe0', emissiveIntensity: 0.38, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86, flatShading: true, envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: 0.05 }); stap = () => { mat.emissiveIntensity = 0.38 + u.kracht.value * 0.9; }; }
    else mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { uT: u.tijd, uK: u.kracht }, vertexShader: 'attribute float v,f; uniform float uT,uK; varying float h; varying vec3 n,e; void main(){ h=v; vec3 p=position; float a=v*v; p+=normal*(.006*sin(uT*9.+f+v*7.)*(1.-v)); p.x+=a*.035*sin(uT*8.+f*3.)-a*.015; p.z+=a*.03*sin(uT*10.3+f*5.); p.y+=a*(.02+.03*uK)*(1.+sin(uT*13.+f*2.)); n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(p,1.); e=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float h; varying vec3 n,e; uniform float uT; void main(){ float d=abs(dot(n,e)); float k=clamp(d*1.15-h*.55,0.,1.); vec3 c=mix(mix(vec3(.92,.10,.01),vec3(1.,.44,.03),smoothstep(0.,.45,k)),vec3(1.,.90,.38),smoothstep(.35,.85,k)); gl_FragColor=vec4(c,smoothstep(1.,.55,h)*smoothstep(.0,.35,d)*.95); }' });
    mats.push(mat); for (const b in g) hang(b, g[b], mat);
  } else {
    ring ||= new T.TorusGeometry(1, 0.045, 6, 44).rotateY(Math.PI / 2); const blok = vorm.blok ||= new T.BoxGeometry(1, 1, 1); const neon = c => { const m = new T.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.95 }); mats.push(m); return m; }, A = neon('#4dffe9'), B = neon('#ff5fe2');
    const r1 = hang('neck', ring, A), r2 = hang('hips', ring, B), b = Array.from({ length: 10 }, (_, i) => hang(i < 6 ? 'tail2' : 'head', blok, i % 2 ? A : B)); let t = Math.random() * 9;
    stap = dt => { t += dt; const k = 1 + u.kracht.value * 0.5; r1.position.set(0.005, 0.06, 0); r1.rotation.set(0, 0, 0.62 + Math.sin(t * 1.3) * 0.1); r1.scale.setScalar(0.135 * k + Math.sin(t * 2.1) * 0.006); r2.position.set(-0.03, 0.01, 0); r2.rotation.set(0, 0, 0.1 + Math.sin(t * 1.1 + 2) * 0.12); r2.scale.setScalar(0.2 * k + Math.sin(t * 1.9) * 0.006);
      b.forEach((m, i) => { const q = (t * (0.5 + i * 0.04) + i * 0.37) % 1, a = t * 2 + i * 2.4; if (i < 6) m.position.set(-0.03 - q * 0.17, 0.02 - q * 0.06 + Math.sin(a) * 0.05, Math.cos(a) * 0.05); else m.position.set(0.02 + Math.cos(a) * 0.09, 0.2 + q * 0.13, Math.sin(a) * 0.09); m.rotation.set(a, a * 0.7, 0); m.scale.setScalar(0.021 * Math.sin(q * Math.PI)); }); }; stap(0);
  }
  return { stap, los, weg() { for (const m of los) m.removeFromParent(); for (const m of mats) m.dispose(); } };
}
