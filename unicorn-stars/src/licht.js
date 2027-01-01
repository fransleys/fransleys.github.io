// Eén lichtmodel voor het hele spel. Alles wat getekend wordt (eigen vormen, Krea, KayKit, unicorns) gaat door dezelfde formules.
// Bij het laden van een wereld berekenen we één keer: de zonneschaduw van alles wat stilstaat, en een bovenaanzicht met hoogte en kleur.
// Uit dat bovenaanzicht halen we donkere hoeken (waar weinig lucht te zien is) en licht dat van de grond terugkaatst.
import * as T from 'three';
export const ZON = new T.Vector3(21, 30, 15);                     // richting van de zon, overal dezelfde
const N = 1024, SCHADUW = 3072, zelfde = () => { const t = new T.Texture(); t.clone = () => t; return t; }, V4 = (...a) => new Float32Array(a);
const G = { uTopK: zelfde(), uTopH: zelfde(), uTopM: V4(0, 0, 1, 1), uStijl: V4(0, 1, 1, 0.1), uHemel: V4(0.62, 0.78, 1.05), uKim: V4(0.78, 0.76, 0.9), uBodem: V4(0.5, 0.5, 0.5) };
G.uHemel = new Float32Array([0.62, 0.78, 1.05]); G.uKim = new Float32Array([0.78, 0.76, 0.9]); G.uBodem = new Float32Array([0.5, 0.5, 0.5]);
// uStijl: x = sterkte van het bovenaanzicht, y = kracht van het omgevingslicht, z = kracht van de kaatsing, w = meter per pixel
for (const lib of ['physical', 'standard']) for (const k in G) T.ShaderLib[lib].uniforms[k] = { value: G[k] };

const C = T.ShaderChunk; const ruil = (naam, a, b) => { if (!C[naam].includes(a)) throw new Error('licht: ' + naam); C[naam] = C[naam].replace(a, b); };
C.lights_pars_begin = `uniform sampler2D uTopK, uTopH; uniform vec4 uTopM, uStijl; uniform vec3 uHemel, uKim, uBodem; vec3 lWp, lWn; float lAo; vec3 lKaats;
float topHoogte(vec2 q, float lod){ return textureLod(uTopH, q, lod).r; }
void omgeving(vec3 vp, vec3 n){
  lWp = cameraPosition - transpose(mat3(viewMatrix)) * vp; lWn = normalize(transpose(mat3(viewMatrix)) * n); lAo = 1.; lKaats = uBodem;
  vec2 q = (lWp.xz - uTopM.xy) * uTopM.zw; if (uStijl.x <= 0. || any(lessThan(q, vec2(.002))) || any(greaterThan(q, vec2(.998)))) return;
  float occ = 0., px = uStijl.w; vec2 uit = lWn.xz * uTopM.zw;
  for (int i = 0; i < 3; i++) { float r = i == 0 ? .9 : i == 1 ? 2.8 : 8.; float h = topHoogte(q + uit * r * .55, max(0., log2(r / px) - .3)) - lWp.y - r * (.06 + .1 * abs(lWn.y)); occ += (i == 0 ? .42 : i == 1 ? .38 : .26) * clamp(h / r, 0., 1.) / (1. + max(0., h - 5.) * .1); }
  lAo = 1. - uStijl.x * clamp(occ, 0., 1.);
  lKaats = mix(uBodem, textureLod(uTopK, q + uit * 1.3, log2(4. / px)).rgb, .9);
}
` + C.lights_pars_begin;
// De schaduw van de wereld: drie proefjes in een draaiende driehoek, zacht en goedkoop
C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 1
float vasteSchaduw(){ vec3 c = vDirectionalShadowCoord[ 1 ].xyz; c.z += directionalLightShadows[ 1 ].shadowBias; if (any(lessThan(c.xy, vec2(0.))) || any(greaterThan(c.xy, vec2(1.))) || c.z > 1.) return 1.;
  float a = interleavedGradientNoise(gl_FragCoord.xy) * 2.0944, r = directionalLightShadows[ 1 ].shadowRadius / directionalLightShadows[ 1 ].shadowMapSize.x; vec2 u = vec2(cos(a), sin(a)) * r, w = vec2(-.5 * u.x - .866 * u.y, .866 * u.x - .5 * u.y), z = -u - w;
  return (texture(directionalShadowMap[ 1 ], vec3(c.xy + u, c.z)) + texture(directionalShadowMap[ 1 ], vec3(c.xy + w, c.z)) + texture(directionalShadowMap[ 1 ], vec3(c.xy + z, c.z))) / 3.; }
#endif`;
// zon: schaduw van bewegende dingen (kaart 0) en de vooraf berekende schaduw van de wereld (kaart 1)
{ const b = C.lights_fragment_begin, i = b.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = b.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); C.lights_fragment_begin = b.slice(0, i) + `omgeving(vViewPosition, geometryNormal);
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  DirectionalLight directionalLight = directionalLights[ 0 ]; getDirectionalLightInfo( directionalLight, directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  { float zs = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
    if (zs > 0.) zs = min(zs, vasteSchaduw()); directLight.color *= zs * mix(.5, 1., lAo); }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + b.slice(j); }
// omgevingslicht: lucht van boven, horizon van opzij, kleur van de grond van onder
ruil('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', `{ float op = lWn.y * .5 + .5; vec3 l = mix(uKim, uHemel, smoothstep(.45, 1., op)) * smoothstep(-.1, .75, op); irradiance += PI * uStijl.y * (l * lAo + lKaats * uStijl.z * (1. - op * .82) * mix(1., lAo, .5)); }`);
C.lights_fragment_maps = C.lights_fragment_maps.replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix(.25, 1., lAo);');
C.lights_fragment_begin = C.lights_fragment_begin.replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', '');
// figuren (die zelf geen schaduw opvangen) krijgen een zacht randje hemellicht, zodat ze overal goed loskomen van de achtergrond
C.opaque_fragment = `#if defined( STANDARD ) && defined( USE_SHADOWMAP )
if (!receiveShadow) { float rr = 1. - saturate(dot(geometryNormal, geometryViewDir)); outgoingLight += uHemel * rr * rr * rr * .34 * mix(.35, 1., smoothstep(-.3, .6, lWn.y)); }
#endif
` + C.opaque_fragment;
// Kleurcorrectie: één palet. Felle tinten worden getemd, groen gaat naar warm groen, schaduw neigt naar paars en licht naar warm.
ruil('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = pow(max(NeutralToneMapping(color), 0.), vec3(1. / 2.2)); float groen = max(0., c.g - max(c.r, c.b)); c.r += groen * .34; c.b += groen * .10; c.g -= groen * .06;
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), s = (mx - mn) / max(mx, 1e-4), s2 = s < .5 ? s : .5 + (s - .5) * .68; c = mx - (mx - c) * (s2 / max(s, 1e-4));
  float l = dot(c, vec3(.3, .59, .11)); c = mix(c, c * c * (3. - 2. * c), .22); c += (1. - l) * (1. - l) * vec3(.030, .012, .060); c *= mix(vec3(1.), vec3(1.035, 1.005, .955), smoothstep(.35, .95, l));
  return pow(clamp(c, 0., 1.), vec3(2.2)); }`);

let wissel = () => {}, R = null, K = null, H = null, vast = null, hoogM = null; const kast = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000), v = new T.Vector3(), m = new T.Matrix4();
export function beginLicht(renderer, scene, zon) {
  R = renderer; R.toneMapping = T.CustomToneMapping;
  // de tweede 'zon' geeft zelf geen licht: ze draagt enkel de vooraf berekende schaduw
  vast = new T.DirectionalLight('#000000', 1); vast.castShadow = true; vast.shadow.mapSize.set(SCHADUW, SCHADUW); vast.shadow.autoUpdate = false; vast.shadow.radius = 1.6; vast.shadow.bias = -0.0005; vast.shadow.normalBias = 0.09; scene.add(vast, vast.target);
  const o = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType }; K = new T.WebGLRenderTarget(N, N, o); H = new T.WebGLRenderTarget(N, N, { ...o, depthBuffer: true });
  for (const [rt, t] of [[K, G.uTopK], [H, G.uTopH]]) { R.initRenderTarget(rt); const a = R.properties.get(rt.texture), b = R.properties.get(t); b.__webglTexture = a.__webglTexture; b.__webglInit = true; b.__version = t.version; }
  // tijdens het berekenen mag een kaart niet tegelijk gelezen en beschreven worden: dan hangt er even een leeg plaatje
  const leeg = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); leeg.needsUpdate = true; R.initTexture(leeg); const L = R.properties.get(leeg).__webglTexture; wissel = aan => { for (const [rt, t] of [[K, G.uTopK], [H, G.uTopH]]) R.properties.get(t).__webglTexture = aan ? R.properties.get(rt.texture).__webglTexture : L; R.resetState(); };
  hoogM = new T.ShaderMaterial({ vertexShader: '#include <common>\nvarying float h; void main(){ vec3 transformed = position;\n#ifdef USE_INSTANCING\ntransformed = (instanceMatrix * vec4(transformed, 1.)).xyz;\n#endif\nvec4 w = modelMatrix * vec4(transformed, 1.); h = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(h, 0., 0., 1.); }', side: T.DoubleSide, toneMapped: false });
}
export function sfeerLicht(o) { for (const [k, d] of [['hemel', 'uHemel'], ['kim', 'uKim'], ['bodem', 'uBodem']]) if (o[k]) G[d].set(new T.Color(o[k]).multiplyScalar(o[k + 'x'] ?? 1).toArray()); if (o.kracht !== undefined) G.uStijl[1] = o.kracht; if (o.kaats !== undefined) G.uStijl[2] = o.kaats; }
// wat stilstaat en ondoorzichtig is, telt mee; alles met userData.beweegt (en wat eronder hangt) niet
const stil = o => o.isMesh && !o.isSkinnedMesh && !o.material?.userData.sier && o.material?.isMeshStandardMaterial && !o.material.transparent && o.material.depthWrite;
export function bakLicht(scene, doos, hoek = 0.95) {
  const weg = [], mee = [], loop = o => { if (!o.visible) return; if (o.userData.beweegt || o.isSprite || o.isPoints) { weg.push(o); return; } if (o.isMesh) { if (stil(o)) mee.push(o); else weg.push(o); } for (const c of o.children) loop(c); }; for (const c of scene.children) if (!c.isLight && !c.isCamera) loop(c);
  for (const o of weg) o.visible = false; for (const o of mee) { o.castShadow = !o.userData.dun; o.receiveShadow = true; }
  // de schaduwcamera past precies om de wereld
  const [x0, y0, z0, x1, y1, z1] = doos, c = vast.shadow.camera, d = ZON.clone().normalize(), mid = v.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).clone(); vast.target.position.copy(mid); vast.position.copy(mid).addScaledVector(d, 400); vast.target.updateMatrixWorld(); vast.updateMatrixWorld();
  m.lookAt(vast.position, mid, new T.Vector3(0, 1, 0)).invert(); let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { v.set(x, y, z).sub(vast.position).applyMatrix4(m); ['x', 'y', 'z'].forEach((k, i) => { a[i] = Math.min(a[i], v[k]); b[i] = Math.max(b[i], v[k]); }); }
  Object.assign(c, { left: a[0], right: b[0], bottom: a[1], top: b[1], near: Math.max(1, -b[2] - 60), far: -a[2] + 20 }); c.updateProjectionMatrix(); vast.shadow.needsUpdate = true; const px = Math.max(b[0] - a[0], b[1] - a[1]) / SCHADUW; vast.shadow.normalBias = 0.05 + px * 1.3; vast.shadow.radius = Math.min(3, 0.17 / px + 0.7);
  // bovenaanzicht, vierkant om de wereld
  const g = Math.max(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; Object.assign(kast, { left: -g / 2, right: g / 2, top: g / 2, bottom: -g / 2, near: 1, far: y1 - y0 + 60 }); kast.position.set(cx, y1 + 30, cz); kast.up.set(0, 0, 1); kast.lookAt(cx, y0, cz); kast.updateProjectionMatrix(); kast.updateMatrixWorld();
  wissel(false); G.uStijl[0] = 0; const rt = R.getRenderTarget(), kl = R.getClearColor(new T.Color()), al = R.getClearAlpha(), bg = scene.background, fog = scene.fog, au = R.shadowMap.autoUpdate; scene.background = null; scene.fog = null;
  R.setRenderTarget(K); R.setClearColor(new T.Color(G.uBodem[0], G.uBodem[1], G.uBodem[2]), 1); R.clear(); R.render(scene, kast); scene.overrideMaterial = hoogM; R.shadowMap.autoUpdate = false; R.setRenderTarget(H); R.setClearColor(new T.Color(y0 - 40, 0, 0), 1); R.getContext().clearColor(y0 - 40, 0, 0, 1); R.getContext().clear(16640); const ac = R.autoClear; R.autoClear = false; R.render(scene, kast); R.autoClear = ac;
  scene.overrideMaterial = null; R.shadowMap.autoUpdate = au; scene.background = bg; scene.fog = fog; R.setRenderTarget(rt); R.setClearColor(kl, al); for (const o of weg) o.visible = true; for (const o of mee) o.castShadow = false;
  wissel(true);
  // kijkend van boven met 'up' = +z loopt beeld-x tegengesteld aan wereld-x
  G.uTopM.set([cx + g / 2, cz - g / 2, -1 / g, 1 / g]); G.uStijl[0] = hoek; G.uStijl[3] = g / N;
}
export const lichtInfo = () => ({ K, H, G, vast });
