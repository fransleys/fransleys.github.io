import * as T from 'three';
import { LEN, HALF, at, frame, place, roadTime, zetBaan, inZone, inGat, kasteel, STUNT, STANDAARD } from './track.js';
import { loadUnicorn, Unicorn } from './unicorn.js';
import { buildWorld, START } from './world.js';
import { maakRenderer, opVoortgang } from './laden.js';
import { Rekenspel, TAFELS, voortgang } from './tafels.js';
import { Letterspel, SPELERS } from './letters.js';
import { Taalspel, THEMAS, TALEN, KORT, KLEUR as DEUR, items, voortgang as taalstand } from './taal.js';
import * as spraak from './spraak.js';
import { Plein } from './plein.js';
import { Voetbal } from './voetbal.js';
import { Ontsnap } from './sluip.js';
import { ijsblok } from './tooi.js';
import * as A from './audio.js';
import * as G from './save.js';
import { BaanTekenaar, metHeuvels, mini } from './baan.js';
import { Vallen } from './vallen.js';
import { FAMILIE, GEZICHT, naamlied, stemNr } from './familie.js';
import { beginLicht, bakLicht, sfeerLicht, lichtInfo, ZON as ZONRICHTING } from './licht.js';
import { TekenScherm, standaard, uitTekst } from './teken.js';
const $ = id => document.getElementById(id), S = G.state, rondes = () => LEN > 1150 ? 1 : 2, eind = () => START + LEN * rondes(), NEED = 12, SPRONG = 10.4;
const FOES = [{ naam: 'Storm', lane: -3.3 }, { naam: 'Pip', lane: 1.1 }, { naam: 'Saffier', lane: 3.3 }];
const BOW = ['#ff6b81', '#ffb13d', '#ffe45c', '#6fe08a', '#4fd6ee', '#7d95ff', '#c78bff'];
let R, scene, cam, W, me, foes = [], mode = 'load', time = 0, paused = false, count = 0, cd = 0, shake = 0;
const f1 = frame(), f2 = frame(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), camP = new T.Vector3(), camL = new T.Vector3(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), YY = new T.Vector3(0, 1, 0);
const input = { x: 0, y: 0, keys: {} };
const racer = (u, extra) => ({ u, s: 0, d: 0, y: 0, vy: 0, v: 0, yaw: 0, boost: 0, stun: 0, done: 0, kalm: 0, vaart: 0, lat: 0, vd: 0, roll: 0, rollV: 0, wob: 0, base: 0, h: 0, gras: 0, val: null, dwaal: 0, rustT: 0, ...extra });
const RUST = { h: 0, gras: 0, val: null, dwaal: 0, rustT: 0, steer: 0, rem: 0, lat: 0, vd: 0, roll: 0, rollV: 0, wob: 0, base: 0, kalm: 0, vaart: 0, vrij: 0, wijk: null, stunt: false, vlucht: false };
let tafel = false, reken = null, spellen = {};   // 'tafels', 'letters' of niets
const TAFELBAAN = { pts: STANDAARD.pts.map(([x, y, z]) => [x, y * 0.42, z]), stunts: [] };
let raceT = 0;                              // seconden sinds de start

async function init() {
  const cv = $('c');
  opVoortgang((n, t) => { $('laadbalk').style.setProperty('--p', n / t); }); R = maakRenderer(cv);  R.toneMappingExposure = 0.92; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, 0.25, 900);
  try { await Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise(r => setTimeout(r, 2500))]); } catch { /* systeemletter */ }
  const [, w] = await Promise.all([loadUnicorn(), buildWorld(scene, R)]); W = w; vallen = new Vallen(scene); beginLicht(R, scene, W.sun);
  me = racer(new Unicorn(S.unicorn, S.skin), { me: true, crystals: 0, energy: 0, power: 0, taken: 0 }); me.u.speler = true; scene.add(me.u.root); me.u.setRider(S.ruiter || 'ridder'); teken();
  foes = FOES.map(f => racer(new Unicorn(['aarde', 'telekinese', 'aarde'][FOES.indexOf(f)]), { ...f, foe: true })); foes.forEach(f => { f.u.root.visible = false; scene.add(f.u.root); });
  me.aura = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,e; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,e; uniform float a,t; void main(){ float r=pow(1.-abs(dot(n,e)),2.2); gl_FragColor=vec4(mix(vec3(.55,.3,1.),vec3(.4,.95,1.),r),r*a*.8); }' })); me.aura.visible = false; scene.add(me.aura);
  resize(); addEventListener('resize', resize); const later = () => { resize(); setTimeout(resize, 250); setTimeout(resize, 800); }; addEventListener('orientationchange', later); window.visualViewport?.addEventListener('resize', later); controls(); ui();
  G.sync(() => { me.u.setKind(S.unicorn); teken(); me.u.kleur(S.skin); if (thuis && mode !== 'teken') menu('zelfde'); });
  plein = new Plein(scene, W, me, () => S.skin, roep); menu(null); pasMaat(); let last = performance.now(), beeld = 0;
  const loop = n => { const dt = Math.min(0.05, (n - last) / 1000); last = n; if (!window.__stop) { pasMaat(); step(dt); R.render(scene, cam); quality(dt); if (beeld < 3 && ++beeld === 3) $('load').classList.add('weg'); } /* het laadscherm gaat pas weg als er echt beeld is */ requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
// Een klein scherm heeft minder beeldpunten te vullen en mag dus scherper: tot 2,5 op een telefoon, 1,75 op een iPad.
let dpr = Math.min(devicePixelRatio || 1, Math.max(1.75, Math.min(2.5, Math.sqrt(2.1e6 / (innerWidth * innerHeight))))), slow = 0, wachtMeet = 6, maat = '';
// Vlak na het laden en na een flits is de chip nog alles aan het klaarzetten: die trage beelden tellen niet mee voor de scherpte.
function quality(dt) { if (document.hidden || paused) return; if (wachtMeet > 0) { wachtMeet -= dt; slow = 0; return; } if (dt > 0.026) slow += dt; else { slow = Math.max(0, slow - dt * 0.5); } if (slow > 1.6 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.85); slow = 0; resize(); } }
// Een nieuwe maat maakt het doek leeg. Daarom gebeurt dat enkel vlak voor het tekenen, en enkel als er iets veranderd is. Anders zie je een flits.
let maatOud = true; function resize() { maatOud = true; }
function pasMaat() { if (!maatOud) return; maatOud = false; const w = innerWidth, h = innerHeight, k = `${w} ${h} ${dpr}`; if (k === maat || !w || !h) return; maat = k; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (W) W.pts.material.uniforms.h.value = h * dpr * 0.9; }

// ---------- baan ----------
let gebouwd = null;
function laadBaan() {
  if (S.banen.some(b => !(b.hoog >= 2))) S.banen = S.banen.map(metHeuvels);
  const b = tafel ? { pts: TAFELBAAN.pts, items: [] } : S.banen[S.baan] || null, groen = S.wereld === 'wei', sleutel = S.wereld + (b ? JSON.stringify([b.pts, b.items]) : 'standaard'); if (sleutel === gebouwd) return; gebouwd = sleutel;
  zetBaan(b ? { pts: b.pts, stunts: b.items.filter(q => STUNT[q.k]) } : STANDAARD); W.bouw(b ? b.items.filter(q => !STUNT[q.k]) : null, groen); document.body.classList.toggle('wei', groen);
}

// ---------- schermen ----------
function show(id) { for (const e of document.querySelectorAll('.scherm')) e.classList.toggle('aan', e.id === id); $('hud').classList.toggle('aan', id === 'hud'); }
// Naar het plein. van: de poort waar je uit komt, 'zelfde' om te blijven staan, of niets voor het begin.
let plein = null, thuis = false, laatste = null, voet = null, sluip = null, sleept = null; const opVeld = () => !!voet?.aan || inKerker(), inKerker = () => !!sluip?.aan;
function menu(van = laatste) {
  paused = false; stopVoetbal(); zetTafel(false); if (me.power || W.cm) resetWorld(); A.playPlein(liedje()); A.hooves(0, 1); Object.assign(me, RUST, { y: 0, v: 0, yaw: 0, vy: 0, power: 0 }); me.u.cheer = 0; me.aura.visible = false; foes.forEach(f => { f.u.root.visible = false; });
  thuis = true; document.body.classList.add('thuis'); W.toon(false); W.sfeer(true); W.licht.visible = false; shake = 0; losStuur(); $('ziel').textContent = duo(); $('melding').textContent = '';
  if (!(S.gekozen && S.naam && S.ruiter && S.ruiterNaam)) { plein.open('zelfde'); pleinLicht(); kies(); return; }
  mode = 'plein'; plein.open(van); pleinLicht(); drawMenu(); show('hud'); if (van === null) { hint(`Hallo ${S.ruiterNaam}! ${S.naam} staat links in de stal.`, 9); if (S.gespeeld > 2 && !S.sterUitleg) { S.sterUitleg = true; G.save(); setTimeout(() => { if (mode === 'plein') hint('Sterren boven de poort: zo vaak telt dat spel nog voor je box. Wissel dus af!', 10); }, 9500); } else if (!S.gekeken) setTimeout(() => { if (mode === 'plein' && !S.gekeken) hint('Sleep over het beeld om rond te kijken.', 7); }, 9500); } else if (S.boxen && van !== 'zelfde') hint('Er staat een box klaar op het plein!', 6); else if (van !== 'zelfde') hint('', 0);
}
// Licht per wereld: kleur van lucht en horizon, en één keer schaduw en hoeken berekenen zodra alles klaarstaat.
const DAG = { hemel: '#a9c8ff', hemelx: 0.62, kim: '#d8d3ee', kimx: 0.6, bodem: '#9aa86a', bodemx: 0.6, kracht: 0.92, kaats: 0.75 };
function pleinLicht() { sfeerLicht(DAG); bakLicht(scene, [-82, -4, -125, 82, 40, 78]); }
function raceLicht() { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let s = 0; s < LEN; s += 4) { at(s, f1); ['x', 'y', 'z'].forEach((k, i) => { a[i] = Math.min(a[i], f1.p[k]); b[i] = Math.max(b[i], f1.p[k]); }); } const r = W.wei ? 45 : 34; sfeerLicht(W.wei ? DAG : { hemel: '#b3c6ff', hemelx: 0.66, kim: '#ffd3e4', kimx: 0.62, bodem: '#e9c9f0', bodemx: 0.62, kracht: 0.95, kaats: 0.8 }); bakLicht(scene, [a[0] - r, a[1] - 24, a[2] - r, b[0] + r, b[1] + 26, b[2] + r], 0.72); }
const flits = fn => { mode = 'wacht'; wachtMeet = Math.max(wachtMeet, 3); $('flits').classList.add('aan'); setTimeout(() => { try { fn(); } catch (e) { console.error(e); try { stopVoetbal(); menu('zelfde'); hint('Oei, dat spel wou niet starten. Herlaad de pagina en probeer opnieuw.', 10); } catch { location.reload(); } } requestAnimationFrame(() => requestAnimationFrame(() => $('flits').classList.remove('aan'))); }, 330); };
let hintT = 0; function hint(t, sec = 5) { $('raad').textContent = t; if (!FAMILIE) $('gids').querySelector('img').src = GEZICHT('idle', S.unicorn); $('gids').classList.toggle('aan', !!t); clearTimeout(hintT); if (sec) hintT = setTimeout(() => $('gids').classList.remove('aan'), sec * 1000); }
const roep = {
  poort(id) {
    if (id === 'regenboog' || id === 'wei') { laatste = id; flits(() => { S.wereld = id; S.baan = -1; G.save(); startRace(); }); } else if (id === 'letters') { laatste = id; spelers(); } else if (id === 'voetbal') { laatste = id; flits(startVoetbal); } else if (id === 'ontsnappen') { laatste = id; flits(startSluip); } else if (id === 'tafels') { laatste = id; tafels(); } else if (id === 'talen') { laatste = id; talen(); } else if (id === 'parcours') { laatste = id; banen(); }
    else if (id === 'kist') openKist(); else if (id === 'verf') { drawSkins($('skins')); drawPakken(); mode = 'menu'; camP.set(0, 0, 0); me.u.setRider(S.ruiter); show('verf'); }
    else if (id === 'bron' && G.upgrade()) { A.play('level', 0.8); if (plein.op) me.u.cheer = 1; else plein.loper.zwaai = 1.5; v3.set(plein.p.x, 1, plein.p.z); burst(v3, 60); hint(`Je unicorn is nu level ${S.level}! Sterkere ${KRACHT[S.unicorn].toLowerCase()} en 2% sneller.`); drawMenu(); }
  },
  neem, hint, geluid: (n, v, r) => A.play(n, v, r),
  kist(n, k, w) { if (w) { A.play('box', 0.6, 1.2); A.play('win', 0.6); hint(w.pak ? `Nieuw pak: ${w.naam}! Trek het aan bij Verven.` : `Nieuwe kleur: ${w.naam}! Verf je unicorn bij Verven.`, 8); } else if (n) { A.play('box', 0.45, 1.4); A.play('crystal', 0.6, n > 5 ? 0.8 : 1.1); if (n > 5) A.play('level', 0.5); } else { A.play('bump', 0.3, 0.7); A.beep(196, 0.25, 0.14); setTimeout(() => A.beep(147, 0.35, 0.14), 180); } drawMenu(); },
  knop(t, soort) { const b = $('doe'); b.textContent = t; b.classList.toggle('aan', !!t); b.classList.toggle('dicht', soort === 'dicht'); },
  stap(op) { fluitje(op); if (mode === 'plein') hint(op ? 'Rijd door een poort om een spel te spelen!' : `Roep ${S.naam}, of kies een unicorn in de stal.`, 6); },
};
function fluitje(op) { const f = $('fluit'); f.firstElementChild.src = op ? `models/portret-${S.ruiter || 'ridder'}${G.pakVan(S.ruiter) && '-' + G.pakVan(S.ruiter)}.jpg` : `models/kop-${S.unicorn}.jpg`; f.lastElementChild.textContent = op ? 'Afstappen' : `Roep ${S.naam}`; }
function openKist() { const b = G.openBox(); if (!b) return; mode = 'paneel'; A.play('box', 0.9); const o = $('open'); o.classList.remove('los'); void o.offsetWidth; o.classList.add('los'); $('buit').textContent = `${b.punten} brawlpunten`; const w = buit = b.prijs; $('buit2').textContent = !w ? '' : w.soort === 'kleur' ? `Nieuwe kleur: ${w.naam}!` : `${w.soort === 'pak' ? 'Nieuw' : 'Nieuwe'} ${w.soort}: ${w.naam}!`; $('buitk').style.display = $('boxneem').style.display = w ? '' : 'none'; $('buitk').style.background = !w ? '' : w.soort === 'kleur' ? kleur(w.id) : `center/cover url(models/${w.soort === 'ruiter' || w.soort === 'pak' ? 'portret' : 'kop'}-${w.id}.jpg)`; o.classList.toggle('super', w?.soort === 'unicorn'); if (w?.soort === 'unicorn') setTimeout(() => A.play('win', 0.8), 1100); show('open'); }
const duo = () => S.ruiterNaam ? `${S.ruiterNaam} op ${S.naam}` : S.naam;
// ---------- eigen teken op de unicorn ----------
let atelier = null, tekenPlek = 0, gloeit = true;
async function teken() { const k = S.unicorn, t = S.teken?.[k]; if (!t) { me.u.setTeken(null); return; } const d = await Promise.all([uitTekst(t.a), uitTekst(t.b)]); if (S.unicorn === k && me.u.kind === k && mode !== 'teken') me.u.setTeken(d, t.gloei); }
async function openAtelier() {
  const t = S.teken?.[S.unicorn], d = t ? await Promise.all([uitTekst(t.a), uitTekst(t.b)]) : standaard(S.unicorn); gloeit = t ? t.gloei : true;
  atelier ||= new TekenScherm($, { bijwerken: () => me.u.ververs(), geluid: () => A.play('crystal', 0.25, 1.5) }); atelier.opPlek = p => { tekenPlek = p; };
  mode = 'teken'; me.u.setTeken(d, gloeit); me.u.setRider(null); atelier.open(d, S.unicorn === 'licht' ? '#efe3da' : kleur(S.skin)); $('gloei').setAttribute('aria-pressed', gloeit); show('tekenen');
}
function sluitAtelier(bewaren) {
  if (bewaren && atelier.gewijzigd) { S.teken = { ...S.teken, [S.unicorn]: { a: atelier.doeken[0].toDataURL('image/png'), b: atelier.doeken[1].toDataURL('image/png'), gloei: gloeit } }; G.save(); A.play('level', 0.6); }
  mode = 'menu'; menu('zelfde'); teken(); if (bewaren && plein.op) me.u.cheer = 1;
}
// Eén beeld tekenen met de poorten in zicht, achter het flitsscherm: dan moet de grafische chip dat niet tijdens het rijden leren.
function opwarmen() { const l = scene.children.filter(o => o.userData.poort), f = me.u.root.position; pose(me, 0); for (const g of l) { g.position.set(f.x, f.y, f.z); g.scale.setScalar(1); g.visible = true; } cam.position.set(f.x + 6, f.y + 5, f.z + 12); cam.lookAt(f); W.sun.target.position.copy(f); W.sun.position.copy(f).add(ZONRICHTING); R.render(scene, cam); for (const g of l) g.visible = false; camP.set(0, 0, 0); }
// ---------- rekentafels ----------
function zetTafel(aan) { tafel = aan; document.body.classList.toggle('tafel', !!aan); document.body.classList.toggle('letters', aan === 'letters'); document.body.classList.toggle('talen', aan === 'talen'); spraak.stil(); for (const k in spellen) spellen[k].stop(); reken = aan ? spellen[aan] : null; }
function tafels() {
  const l = $('tafellijst'); l.textContent = '';
  for (const t of TAFELS) { const b = document.createElement('button'), n = document.createElement('b'), p = document.createElement('i'), nu = S.tafels.kies.includes(t), v = voortgang(t, S.tafels.kennis); b.type = 'button'; b.className = nu ? 'nu' : ''; b.setAttribute('aria-pressed', nu); b.setAttribute('aria-label', `Tafel van ${t}, ${Math.round(v * 100)} procent gekend`); n.textContent = t; p.style.setProperty('--p', v); b.append(n, p); if (v === 1) b.classList.add('vol'); b.onclick = () => { S.tafels.kies = nu ? S.tafels.kies.filter(k => k !== t) : [...S.tafels.kies, t].sort((a, c) => a - c); G.save(); A.play('crystal', 0.4, nu ? 0.8 : 1.2); tafels(); }; l.append(b); }
  $('tafelstart').disabled = !S.tafels.kies.length; mode = 'paneel'; show('tafels');
}
function startTafels() {
  spellen.tafels ||= new Rekenspel(scene, {
    som: (t, k) => { $('som').textContent = t; $('som').className = k; },
    ster: n => [...$('tsterren').children].forEach((e, i) => { e.classList.toggle('vol', i < n); }),
    goed: () => { me.boost = Math.max(me.boost, 6.5); A.play('crystal', 0.7, 1 + reken.sterren * 0.05); A.play('boost', 0.45, 1.2); burst(me.u.root.position, 34); if (reken.sterren % 3 === 1 && reken.rij.length) { A.stem('correct'); gezicht('correct'); } },
    fout: () => { me.v *= 0.45; me.vaart = 0; me.wob = 0.6; A.play('bump', 0.35, 1.5); A.stem('retry', Math.random() < 0.6 ? 2 : 7); gezicht('retry'); },
    klaar: (meteen, lastig) => { $('som').textContent = ''; finish({ meteen, lastig }); },
  });
  startRace('tafels'); reken.begin(S.tafels.kies, S.tafels.kennis, S.tafels.tijd); opwarmen();
}
// ---------- letters ----------
let gezT = 0; const gezicht = k => { const g = $('gezicht'); g.src = GEZICHT(k, S.unicorn); g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop'); clearTimeout(gezT); gezT = setTimeout(() => { g.src = GEZICHT('idle', S.unicorn); }, 1900); };
let nuSpeler = ''; const liedje = () => naamlied(S.ruiterNaam, nuSpeler);
let woordNu = null; const speler = () => SPELERS.find(s => s.id === S.speler) || SPELERS[0], trots = () => A.stem('correct', stemNr(S.speler));
const taalVan = s => S.taal === '' ? s.taal : +S.taal;
function spelers() {
  for (const b of $('taalrij').querySelectorAll('button')) { const nu = b.dataset.taal === (FAMILIE ? String(S.taal) : String(S.taal) || '0'); b.className = nu ? 'nu' : ''; b.setAttribute('aria-pressed', nu); b.onclick = () => { S.taal = b.dataset.taal; G.save(); A.play('crystal', 0.4, 1.2); spelers(); }; }
  const l = $('spelerlijst'); l.textContent = ''; for (const s of SPELERS) { const b = document.createElement('button'), f = document.createElement('span'), v = document.createElement('i'), i = document.createElement('img'), n = document.createElement('b'), t = document.createElement('small'); f.className = 'foto'; v.textContent = ['NL', 'EN', 'ES'][taalVan(s)]; f.append(i, v); b.type = 'button'; b.className = s.id === S.speler ? 'nu' : ''; i.src = s.plaat || `letters/${s.id}.jpg`; i.alt = ''; n.textContent = s.naam; t.textContent = s.uitleg || (s.moeilijk ? 'Extra uitdaging' : 'Rustig oefenen'); b.append(f, n, t); b.onclick = () => { S.speler = nuSpeler = s.id; G.save(); A.unlock(); A.play('crystal', 0.5, 1.2); flits(startLetters); }; l.append(b); }
  mode = 'paneel'; show('spelers');
}
function toonWoord(w, n, soort) {
  if (woordNu !== w) { woordNu = w; $('foto').style.backgroundImage = w.foto ? `url(${w.foto})` : ''; $('foto').textContent = w.emoji || ''; const v = $('vakjes'); v.textContent = ''; let i = 0; for (const d of w.delen) { const r = document.createElement('div'); for (const l of d) { const e = document.createElement('i'); e.style.setProperty('--k', ['#ef5b56', '#f2a71f', '#3fae55', '#2f9ad6', '#8f57d6', '#e0569a'][(l.charCodeAt(0) * 5) % 6]); e.dataset.l = l; r.append(e); i++; } v.append(r); } $('woord').style.setProperty('--n', Math.max(...w.delen.map(d => d.length))); }
  [...$('vakjes').querySelectorAll('i')].forEach((e, i) => { e.className = i < n ? 'vol' : i === n ? 'nu' : ''; e.textContent = i < n || i === n && (soort === 'hulp' || !speler().moeilijk) ? e.dataset.l : ''; }); $('woord').classList.toggle('af', soort === 'af'); $('woord').classList.remove('nee'); if (soort === 'fout') { void $('woord').offsetWidth; $('woord').classList.add('nee'); }
}
function startLetters() {
  spellen.letters ||= new Letterspel(scene, {
    woord: toonWoord, ster: n => [...$('tsterren').children].forEach((e, i) => { e.classList.toggle('vol', i < n); }),
    goed: () => { me.boost = Math.max(me.boost, 3.5); A.play('crystal', 0.7, 1 + reken.k * 0.07); burst(me.u.root.position, 16); },
    fout: () => { me.v *= 0.5; me.vaart = 0; me.wob = 0.6; A.play('bump', 0.35, 1.5); A.stem('retry', [1, 2, 3, 4, 6][Math.floor(Math.random() * 5)]); gezicht('retry'); },
    af: () => { me.boost = Math.max(me.boost, 8); A.play('level', 0.7); burst(me.u.root.position, 50); A.stem('correct'); gezicht('correct'); },
    klaar: (meteen, woorden) => finish({ meteen, woorden, lastig: [] }),
  });
  $('gezicht').src = GEZICHT('idle', S.unicorn); woordNu = null; startRace('letters'); reken.begin({ ...speler(), taal: taalVan(speler()) }); opwarmen();
}
// ---------- talen ----------
const spreek = t => spraak.zeg(t, S.talen.leer);
function talen() {
  const o = S.talen, knop = (l, t, nu, doe, dicht) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = nu ? 'nu' : ''; b.setAttribute('aria-pressed', nu); b.disabled = !!dicht; b.onclick = () => { doe(); G.save(); A.play('crystal', 0.4, 1.2); talen(); }; l.append(b); };
  const ik = $('taalken'), leer = $('taalleer'), hoe = $('taalhoe'); ik.textContent = leer.textContent = hoe.textContent = '';
  TALEN.forEach((t, i) => { knop(ik, t, o.ken === i, () => { if (o.leer === i) o.leer = o.ken; o.ken = i; }); knop(leer, t, o.leer === i, () => { o.leer = i; }, o.ken === i); });
  knop(hoe, 'Luisteren en lezen', o.lezen, () => { o.lezen = true; }); knop(hoe, 'Alleen luisteren', !o.lezen, () => { o.lezen = false; });
  const l = $('themalijst'); l.textContent = ''; for (const t of THEMAS) { const b = document.createElement('button'), e = document.createElement('span'), n = document.createElement('b'), p = document.createElement('i'), v = taalstand(t, o.ken, o.leer, o.kennis); b.type = 'button'; b.dataset.thema = t.id; b.className = v >= 1 ? 'vol' : ''; b.setAttribute('aria-label', `${t.naam}, ${Math.round(v * 100)} procent gekend`); e.textContent = t.beeld; n.textContent = t.naam; p.style.setProperty('--p', v); b.append(e, n, p); b.onclick = () => { A.unlock(); o.thema = t.id; G.save(); A.play('crystal', 0.5, 1.2); spraak.zeg(TALEN[o.leer], o.leer); flits(startTalen); }; l.append(b); }
  $('taalstil').textContent = !S.geluid ? 'Zet het geluid aan op het plein, dan hoor je de woorden.' : ''; mode = 'paneel'; show('talen');
}
function taalkaart(k) {
  const e = $('taalkaart'); e.classList.toggle('aan', !!k); if (!k) return; e.dataset.soort = k.soort; $('tkbeeld').textContent = k.beeld || (k.stil ? '👂' : '❓'); $('tkbeeld').classList.toggle('twee', !!k.beeld && /\p{Extended_Pictographic}.*\p{Extended_Pictographic}/u.test(k.beeld));
  $('tkgroot').textContent = k.soort === 'zeg' ? k.ken : k.stil ? 'Luister goed!' : k.leer; $('tkklein').textContent = k.soort === 'zeg' ? k.hulp || `Hoe zeg je dat in het ${['Nederlands', 'Engels', 'Spaans'][S.talen.leer]}?` : k.soort === 'hoor' ? 'Kies het juiste plaatje' : `${k.soort === 'nieuw' ? 'Nieuw: ' : ''}${k.ken}`; $('tkgroot').classList.toggle('lang', $('tkgroot').textContent.length > 15);
  if (k.soort === 'fout' || k.soort === 'juist') { e.classList.remove('hup'); void e.offsetWidth; e.classList.add('hup'); } $('tkluid').style.display = k.soort === 'zeg' || !spraak.kan(S.talen.leer) ? 'none' : '';
}
function taalkeuze(op, goed) { const l = $('taalkeuze'); l.classList.toggle('aan', !!op); if (!op) return; [...l.children].forEach((b, i) => { b.textContent = op[i]; b.style.setProperty('--k', DEUR[i]); b.className = goed === undefined ? '' : i === goed ? 'goed' : 'weg'; b.onclick = () => spreek(op[i]); }); const n = Math.max(...op.map(t => t.length)); l.classList.toggle('zin', n > 15); l.style.setProperty('--n', n); }
function startTalen() {
  const eerst = !spellen.talen; spellen.talen ||= new Taalspel(scene, {
    klaarzetten: (platen, woorden) => { for (const p of platen) R.initTexture(p); spraak.klaarzetten(woorden, S.talen.leer); },
    kaart: taalkaart, keuze: taalkeuze, zeg: spreek, hoorbaar: () => spraak.kan(S.talen.leer), ster: n => [...$('tsterren').children].forEach((e, i) => { e.classList.toggle('vol', i < n); }),
    goed: () => { me.boost = Math.max(me.boost, 5); A.play('crystal', 0.5, 1 + reken.sterren * 0.05); burst(me.u.root.position, 34); gezicht('correct'); },
    fout: () => { me.v *= 0.45; me.vaart = 0; me.wob = 0.6; A.play('bump', 0.3, 1.5); gezicht('retry'); },
    klaar: (meteen, lastig) => { G.save(); finish({ meteen, lastig }); },
  });
  $('gezicht').src = GEZICHT('idle', S.unicorn); startRace('talen'); reken.begin(S.talen); if (eerst) opwarmen();
}
// Wat levert dit spel op voor de box? Hetzelfde spel telt maar twee keer per box.
const boxTekst = (p, soort) => { const n = 5 - S.inBox; return !p ? 'Dit spel telde al 2 keer voor deze box. Speel iets anders voor punten!' : S.boxen ? 'Er staat een box klaar op het plein!' : `Nog ${n} ${n === 1 ? 'spelletje' : 'spelletjes'} tot je box${G.teltNog(soort) ? '' : '. Speel nu iets anders!'}`; };
// ---------- voetbal ----------
const FORM = { extra: [], tegen: ['De Donders', 'De Bliksems', 'De Kometen', 'De Draken', 'De Stormen'] };
let roepT = 0; const roepVeld = (t, soort) => { const m = $('kreet'); clearTimeout(roepT); m.className = ''; m.textContent = t; if (!t) return; void m.offsetWidth; m.className = 'aan ' + soort; roepT = setTimeout(() => { m.className = ''; }, soort.startsWith('kort') ? 900 : 2600); };
function startVoetbal() {
  voet ||= new Voetbal(scene, W, { geluid: A, roep: roepVeld, stand: (a, b, t, goud) => { $('swij').textContent = a; $('szij').textContent = b; $('sklok').textContent = t; $('stand').classList.toggle('goud', goud); },
    knoppen: (s, p, heeft) => { if (last.sk !== s) { last.sk = s; $('schiet').dataset.k = s; $('schiettekst').textContent = s; } if (last.pk !== p) { last.pk = p; $('pas').dataset.k = p; $('pastekst').textContent = p; } },
    meter: (m, c, h, dicht) => { const e = $('meter'), aan = m !== null; if (last.mt !== aan) { last.mt = aan; e.classList.toggle('aan', aan); document.body.classList.toggle('mikken', aan && dicht); if (aan) { e.style.setProperty('--a', c - h); e.style.setProperty('--h', h * 2); } } if (aan) { e.style.setProperty('--m', m.toFixed(3)); e.classList.toggle('juist', Math.abs(m - c) <= h); } }, einde: eindeVoetbal,
    kracht: (v, klaar) => { const e = $('kracht'); e.style.setProperty('--v', v.toFixed(3)); if (last.kk !== klaar) { last.kk = klaar; e.classList.toggle('klaar', klaar); e.classList.remove('bezig'); if (klaar && voet.spel.t > 20) A.play('crystal', 0.5, 1.5); } } });
  zetTafel(false); thuis = false; document.body.classList.remove('thuis', 'wei'); document.body.classList.add('voetbal'); plein.weg(); hint('', 0); W.toon(false); W.sfeer(true); W.licht.visible = false; me.aura.visible = false; me.power = 0; losStuur(); sleept = null; for (const k of ['sk', 'pk', 'mt', 'kk']) delete last[k]; for (const k in KRACHT) $('kracht').classList.toggle(k, S.unicorn === k); $('krachttip').textContent = `${KRACHT[S.unicorn]}: 1 keer per minuut`;
  while (FORM.extra.length < 2) { const u = new Unicorn('telekinese'); scene.add(u.root); FORM.extra.push(u); }
  const hus = arr => arr.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), rs = hus(G.RUITERS.map(r => r.id).filter(r => r !== S.ruiter)), rt = hus(G.RUITERS.map(r => r.id)), srt = hus(G.UNICORNS.map(k => k.id).filter(k => k !== S.unicorn)), hs = hus(G.SKINS.map(s => s.id));
  me.u.setKind(S.unicorn); me.u.kleur(S.skin); me.u.setRider(S.ruiter || 'ridder'); FORM.extra.forEach((u, i) => { u.setKind(srt[i]); u.kleur('violet'); u.setRider(rs[i]); }); const teg = hus(G.UNICORNS.map(k => k.id)); foes.forEach((f, i) => { f.u.setKind(teg[i]); f.u.kleur(hs[i]); f.u.setRider(rt[i]); });
  mode = 'voetbal'; paused = false; A.gentKlaar(); setTimeout(() => mode === 'voetbal' && A.gent('start'), 2200); voet.begin([me.u, ...FORM.extra, ...foes.map(f => f.u)], { niveau: S.level, druk: S.voetdruk, krachten: [S.unicorn, foes[0].u.kind] }, [S.naam || 'Wij', hus(FORM.tegen)[0]]); sfeerLicht(DAG); bakLicht(scene, [-62, -3, -52, 92, 34, 52]); A.hooves(0, 1); A.playMusic('race'); $('hud').classList.toggle('tips', (S.voetbal || 0) < 2); $('melding').textContent = ''; show('hud');
}
// ---------- ontsnappen ----------
function startSluip() {
  sluip ||= new Ontsnap(scene, W, { geluid: A, roep: roepVeld, einde: eindeSluip, stand: d => {
    const z = (k, v, f) => { if (last['s' + k] !== v) { last['s' + k] = v; f(v); } }; z('t', d.tekst, v => { $('sdoel').textContent = v; }); z('k', d.klok, v => { $('sklok2').textContent = v ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : ''; $('sluiphud').classList.toggle('haast', v > 0 && v <= 10); }); z('b', d.baby, v => { [...$('sbaby').children].forEach((e, i) => e.classList.toggle('mee', i < v)); }); z('a', d.appel, v => { $('schiettekst').textContent = `Appel ${v}`; $('schiet').classList.toggle('leeg', v < 1); }); z('o', d.op, v => { document.body.classList.toggle('opstap', v); }); z('v', d.vrij, v => { $('sluiphud').classList.toggle('verstopt', v); });
    const e = $('kracht'), kl = d.op && d.kracht >= 1; e.style.setProperty('--v', d.kracht.toFixed(3)); z('kk', kl, v => { e.classList.toggle('klaar', v); e.classList.remove('bezig'); if (v && sluip.spel.t > 5) A.play('crystal', 0.4, 1.5); }); } });
  zetTafel(false); thuis = false; document.body.classList.remove('thuis', 'wei', 'opstap'); document.body.classList.add('voetbal', 'sluip'); plein.weg(); hint('', 0); W.toon(false); W.sfeer(false); W.licht.visible = false; me.aura.visible = false; me.power = 0; losStuur(); sleept = null; for (const k of ['st', 'sk', 'sb', 'sa', 'so', 'sv', 'skk', 'pk', 'kk']) delete last[k]; $('schiet').dataset.k = 'Appel'; $('schiet').querySelector('.tip').textContent = 'Sleep om te mikken'; for (const k in KRACHT) $('kracht').classList.toggle(k, S.unicorn === k); $('krachttip').textContent = KRACHT[S.unicorn];
  me.u.setKind(S.unicorn); me.u.kleur(S.skin); teken(); const hus = arr => arr.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), srt = hus(G.UNICORNS.map(k => k.id).filter(k => k !== S.unicorn)), hs = hus(G.SKINS.map(s => s.id)); foes.forEach((f, i) => { f.u.setKind(srt[i]); f.u.kleur(hs[i]); });
  mode = 'sluip'; paused = false; sluip.begin({ mijn: me.u, babys: foes.map(f => f.u) }, { druk: S.sluipdruk, soort: S.unicorn, niveau: S.level, ruiter: S.ruiter || 'ridder', naam: S.naam || 'je unicorn' }); sfeerLicht({ hemel: '#d3d0f2', hemelx: 0.72, kim: '#dccbe2', kimx: 0.62, bodem: '#a394b4', bodemx: 0.5, kracht: 0.95, kaats: 0.7 }); bakLicht(scene, [-16, -1, -16, 84, 14, 72], 0.5); A.hooves(0, 1); $('hud').classList.toggle('tips', S.sluip < 2); $('melding').textContent = ''; show('hud');
  if (S.sluip < 3) { const t = $('racetip'); t.textContent = 'Blijf uit het licht van de harnassen. In het hooi zien ze je niet.'; t.classList.add('aan'); setTimeout(() => { if (!inKerker()) return; t.textContent = 'Gooi een appel om een harnas weg te lokken.'; }, 6500); setTimeout(() => t.classList.remove('aan'), 12500); }
}
function eindeSluip(s) {
  const n = s.rij.length, p = G.sluipKlaar(s.punten(), s.gepakt, n); mode = 'finish'; show('leeg'); losStuur(); sleept = null; setTimeout(trots, 800);
  setTimeout(() => { if (mode !== 'finish') return; $('uitslag').textContent = 'Ontsnapt!'; $('uitslagnaam').textContent = `${S.ruiterNaam || 'Jij'} en ${S.naam} zijn vrij${n ? `, met ${n} babyunicorn${n > 1 ? 's' : ''}` : ''}`; $('lastig').textContent = s.gepakt === 0 ? 'Nooit gepakt!' : n < 3 ? `Er ${3 - n === 1 ? 'zit nog 1 babyunicorn' : `zitten nog ${3 - n} babyunicorns`} in de kerker` : ''; $('winst').textContent = p; $('winstk').textContent = n; $('winstw').textContent = n === 1 ? 'babyunicorn' : 'babyunicorns'; $('boxtekst').textContent = boxTekst(p, 'ontsnappen'); A.playPlein(liedje()); show('einde'); }, 2400);
}
function inHetDonker(dt) {
  time += dt; const K = input.keys, kx = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.q || K.a ? 1 : 0), ky = (K.arrowup || K.z || K.w ? 1 : 0) - (K.arrowdown || K.s ? 1 : 0), x = kx || input.x, y = ky || input.y; sluip.stap(dt, x, -y, sleept?.v); const p = sluip.camera(dt, cam, setFov), q = sluip.spel.p; strepen(0, dt); W.particles(dt); A.hooves(q.op && q.v > 3 && sluip.spel.fase !== 'gepakt' ? 0.24 : 0, klem01(0.5 + q.v / 20)); W.sky.position.copy(cam.position); W.sun.target.position.copy(p); W.sun.position.copy(p).add(ZONRICHTING);
}
const klem01 = v => T.MathUtils.clamp(v, 0.5, 1.2);
function gooiAppel() { const v = sleept?.v; if (v) { const l = Math.hypot(v[0], v[1]); sluip.spel.gooi(v[0], -v[1], 2 + l * 10); } else { const s = sluip.spel; s.gooi(0, 0, 0); } }
function stopVoetbal() { if (inKerker()) { sluip.weg(); document.body.classList.remove('sluip', 'opstap'); me.u.root.visible = true; $('schiet').classList.remove('leeg'); $('racetip').classList.remove('aan'); $('schiet').querySelector('.tip').textContent = 'Hou vast, los in het groen'; for (const f of foes) f.u.root.visible = false; roepVeld('', ''); delete last.sk; }
   document.body.classList.remove('voetbal', 'mikken'); if (voet?.aan) { voet.weg(); me.u.root.visible = true; roepVeld('', ''); } sleept = null; }
function eindeVoetbal(sp) {
  const [a, b] = sp.stand, w = a > b, p = G.voetbalKlaar(a, b); S.voetbal = (S.voetbal || 0) + 1; G.save(); mode = 'finish'; show('leeg'); losStuur(); sleept = null; document.body.classList.remove('mikken'); A.play(w ? 'win' : 'level', 0.8); A.juich(w ? 1 : 0.5, 3); setTimeout(() => A.gent(w ? 'win' : 'verlies'), 900); voet.sp.forEach(k => { if (k.p.t === (w ? 0 : 1)) k.u.cheer = 1.6; });
  setTimeout(() => { if (mode !== 'finish') return; $('uitslag').textContent = `${a} - ${b}`; $('uitslagnaam').textContent = w ? `${S.ruiterNaam || 'Jij'} en ${S.naam} winnen van ${voet.namen[1]}!` : `${voet.namen[1]} winnen deze keer. Goed gespeeld!`; $('lastig').textContent = ''; $('winst').textContent = p; $('winstk').textContent = a; $('winstw').textContent = a === 1 ? 'doelpunt' : 'doelpunten'; $('boxtekst').textContent = boxTekst(p, 'voetbal'); A.playPlein(liedje()); show('einde'); }, 2800);
}
function opGras(dt) {
  time += dt; const K = input.keys, kx = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.q || K.a ? 1 : 0), ky = (K.arrowup || K.z || K.w ? 1 : 0) - (K.arrowdown || K.s ? 1 : 0); let x = kx || input.x, y = ky || input.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  voet.stap(dt, x, y, sleept && sleept.v); const p = voet.camera(dt, cam, setFov); strepen(0, dt); W.particles(dt * (voet.spel.traag < 0.9 ? 0.4 : 1)); const m = voet.spel.mens; A.hooves(Math.hypot(m.vx, m.vz) > 3 && voet.spel.fase === 'spel' ? 0.22 * voet.spel.traag : 0, 0.95); W.sky.position.copy(cam.position); W.sun.target.position.copy(p); W.sun.position.copy(p).add(ZONRICHTING);
}
// ---------- eigen parcours ----------
const MAX_BANEN = 5; let bt = null, btNr = -1;
const tegel = (naam, pts, items, nr) => {
  const d = document.createElement('div'), c = document.createElement('canvas'), t = document.createElement('span'); d.className = 'baan' + (S.baan === nr ? ' nu' : ''); d.setAttribute('role', 'button'); d.tabIndex = 0; c.width = 330; c.height = 220; mini(c, pts, items); t.textContent = naam; d.append(c, t);
  d.onclick = () => { S.baan = nr; G.save(); A.play('crystal', 0.5, 1.2); flits(startRace); };
  if (nr >= 0) { const w = document.createElement('div'), a = document.createElement('button'), b = document.createElement('button'); w.className = 'bij'; a.type = b.type = 'button'; a.textContent = 'Aanpassen'; b.textContent = 'Weg'; a.onclick = e => { e.stopPropagation(); openBaan(nr); }; b.onclick = e => { e.stopPropagation(); if (!b.classList.contains('zeker')) { b.classList.add('zeker'); b.textContent = 'Zeker?'; setTimeout(() => { b.classList.remove('zeker'); b.textContent = 'Weg'; }, 2500); return; } S.banen = S.banen.filter((_, i) => i !== nr); if (S.baan === nr) S.baan = -1; else if (S.baan > nr) S.baan--; G.save(); banen(); }; w.append(a, b); d.append(w); }
  return d;
};
function banen() {
  const l = $('banenlijst'); l.textContent = ''; for (const w of ['regenboog', 'wei']) { const k = $('w' + w); k.classList.toggle('nu', S.wereld === w); k.setAttribute('aria-pressed', S.wereld === w); } l.append(tegel(S.wereld === 'wei' ? 'Weidebaan' : 'Regenboogbaan', STANDAARD.pts, STANDAARD.stunts, -1)); S.banen.forEach((b, i) => l.append(tegel(b.naam, b.pts, b.items, i)));
  if (S.banen.length < MAX_BANEN) { const n = document.createElement('button'); n.type = 'button'; n.className = 'baan leeg'; n.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>Teken een nieuw parcours'; n.onclick = () => openBaan(-1); l.append(n); }
  mode = 'paneel'; show('banen');
}
function openBaan(nr) { A.unlock(); btNr = nr; const b = S.banen[nr]; $('baannaam').value = b ? b.naam : `Parcours ${S.banen.length + 1}`; bt ||= new BaanTekenaar($, w => w === 'level' ? A.play('level', 0.6) : w === 'bump' ? A.play('bump', 0.25, 1.6) : A.play('crystal', 0.35, 1.3)); mode = 'baan'; show('baanteken'); bt.open(b); }
function sluitBaan(bewaar, racen) {
  if (bewaar && bt.pts) { const b = { naam: $('baannaam').value.trim().slice(0, 18) || `Parcours ${S.banen.length + 1}`, pts: bt.pts, items: bt.items, hoog: 2 }; if (btNr >= 0) S.banen = S.banen.map((q, i) => i === btNr ? b : q); else { S.banen = [...S.banen, b]; btNr = S.banen.length - 1; } S.baan = btNr; G.save(); }
  $('baannaam').blur(); bt.sluit(); if (racen) flits(startRace); else banen();
}
function kies() { mode = 'menu'; camP.set(0, 0, 0); me.u.setRider(S.ruiter || 'ridder'); $('naam').classList.toggle('eerste', !S.gekozen); $('naam').classList.toggle('later', S.gekozen); $('kiestekst').textContent = S.gekozen ? 'Hoe heten jullie?' : 'Kies één unicorn en één ruiter. De rest win je in een box.'; $('ruiterveld').value = S.ruiterNaam; $('naamveld').value = S.naam; drawSkins($('naamskins')); drawRiders($('naamruiters')); drawUnicorns($('naamunicorns')); show('naam'); }
function drawMenu() { $('mnaam').textContent = duo(); $('punten').textContent = S.punten; $('geluid').setAttribute('aria-pressed', S.geluid); $('geluid').querySelector('.uit').style.display = S.geluid ? 'none' : ''; if (thuis) { plein.ververs(); fluitje(plein.op); } }
// Op slot: je ziet wel wat het is. Tikken laat het kaartje schudden en de box oplichten.
function opSlot(b) { A.unlock(); A.play('bump', 0.2, 1.6); b.classList.remove('nee'); void b.offsetWidth; b.classList.add('nee'); }
function kaartje(k, map, nu, open, kies) {
  const b = document.createElement('button'), i = document.createElement('img'), t = document.createElement('span'); b.type = 'button'; b.className = 'ruiter' + (nu ? ' nu' : '') + (open ? '' : ' dicht'); b.setAttribute('aria-pressed', nu);
  i.src = `models/${map}-${k.id}.jpg`; i.alt = ''; i.draggable = false; t.textContent = k.naam; b.append(i, t); if (!open) { b.setAttribute('aria-disabled', true); b.setAttribute('aria-label', `${k.naam}, zit in een box`); } b.onclick = open ? kies : () => opSlot(b); return b;
}
function drawUnicorns(el) {
  el.textContent = '';
  for (const k of G.UNICORNS) el.append(kaartje(k, 'kop', S.unicorn === k.id, G.openUnicorn(k.id), () => { A.unlock(); neem('unicorn', k.id); drawUnicorns(el); drawSkins($('naamskins')); }));
}
function drawRiders(el) {
  el.textContent = '';
  for (const k of G.RUITERS) el.append(kaartje(k, 'portret', (S.ruiter || 'ridder') === k.id, G.openRuiter(k.id), () => { A.unlock(); neem('ruiter', k.id); drawRiders(el); }));
}
function neem(soort, id) {
  if (soort === 'unicorn') { S.unicorn = id; me.u.setKind(id); teken(); burst(me.u.root.position, 24); A.play('crystal', 0.5, 0.9); }
  else if (soort === 'ruiter') { S.ruiter = id; if (mode !== 'plein') me.u.setRider(id); A.play('crystal', 0.5, 1.2); }
  else if (soort === 'pak') { const p = G.PAKKEN.find(k => k.id === id), n = p?.ruiter || id; S.pak = { ...S.pak, [n]: p?.pak || '' }; if (S.ruiter !== n) S.ruiter = n; if (me.u.rider) me.u.setRider(S.ruiter); plein?.loper.zet(S.ruiter); plein?.loper.pak(); A.play('crystal', 0.5, 1.2); }
  else { S.skin = id; me.u.kleur(id); A.play('crystal', 0.5); }
  G.save(); if (mode === 'plein') fluitje(plein.op);
}
// Zelfde kleurdraaiing als in de unicorn zelf, zodat het bolletje klopt
function kleur(skin) { const c = G.UNICORNS.find(k => k.id === S.unicorn).basis, [h, licht] = G.tint(S.unicorn, skin), k = 1 / Math.sqrt(3), cs = Math.cos(h), sn = Math.sin(h), d = (c[0] + c[1] + c[2]) * k * (1 - cs) * k, x = [k * (c[2] - c[1]), k * (c[0] - c[2]), k * (c[1] - c[0])], m = Math.sqrt(licht); return `rgb(${c.map((v, i) => Math.round(T.MathUtils.clamp((v * cs + x[i] * sn + d) * m, 0, 255))).join(',')})`; }
function drawSkins(el) {
  el.textContent = ''; $('verfnaam').textContent = G.SKINS.find(s => s.id === S.skin)?.naam || '';
  for (const s of G.SKINS) { const open = S.skins.includes(s.id), b = document.createElement('button'); b.type = 'button'; b.className = 'skin' + (S.skin === s.id ? ' nu' : ''); if (!open) { b.classList.add('dicht'); b.setAttribute('aria-disabled', true); } b.setAttribute('aria-label', open ? `Kleur ${s.naam}` : `Kleur ${s.naam}, zit in een box`); b.style.setProperty('--k', kleur(s.id)); b.onclick = open ? () => { A.unlock(); neem('kleur', s.id); drawSkins(el); } : () => { opSlot(b); $('verfnaam').textContent = `${s.naam}: in een box of kist`; }; el.append(b); }
}
// Pakken: dezelfde ruiter in andere kleuren
function drawPakken() {
  const el = $('pakken'), n = S.ruiter || 'ridder', nu = G.pakVan(n), r = G.RUITERS.find(k => k.id === n), zeg = t => { $('paknaam').textContent = t; }; el.textContent = ''; zeg(G.PAKKEN.find(p => p.ruiter === n && p.pak === nu)?.naam || r.naam);
  for (const p of [{ id: n, pak: '', naam: r.naam }, ...G.PAKKEN.filter(k => k.ruiter === n)]) { const open = !p.pak || G.openPak(p.id); el.append(kaartje({ id: p.id, naam: '' }, 'portret', p.pak === nu, open, () => { A.unlock(); neem('pak', p.id); drawPakken(); })); if (!open) el.lastChild.onclick = () => { opSlot(el.children[[...el.children].findIndex(k => k.dataset.id === p.id)]); zeg(S.ruiters.length < G.RUITERS.length ? `${p.naam}: win eerst alle ruiters` : `${p.naam}: in een box of kist`); }; el.lastChild.dataset.id = p.id; el.lastChild.setAttribute('aria-label', p.naam); }
}
let buit = null;
function ui() {
  const tap = (id, fn) => $(id).addEventListener('click', () => { A.unlock(); fn(); });
  $('naamform').addEventListener('submit', e => { e.preventDefault(); A.unlock(); const n = $('naamveld').value.trim().slice(0, 14), rn = $('ruiterveld').value.trim().slice(0, 14); if (!rn) { $('ruiterveld').focus(); return; } if (!n) { $('naamveld').focus(); return; } S.naam = n; if (S.ruiterNaam !== rn) nuSpeler = ''; S.ruiterNaam = rn; $('ruiterveld').blur(); G.kiesStart(); G.save(); $('naamveld').blur(); A.playPlein(liedje()); A.play('level', 0.6); menu(plein.begonnen ? 'zelfde' : null); });
  tap('hernoem', kies); tap('verfklaar', () => menu('zelfde')); tap('doe', () => { if (mode === 'plein' && plein.doe() === 'nee') { $('doe').classList.remove('nee'); void $('doe').offsetWidth; $('doe').classList.add('nee'); } }); tap('fluit', () => mode === 'plein' && plein.roepen()); tap('banenterug', () => menu()); for (const w of ['regenboog', 'wei']) tap('w' + w, () => { if (S.wereld === w) return; S.wereld = w; G.save(); A.play('crystal', 0.5, w === 'wei' ? 0.9 : 1.2); banen(); }); tap('baanweg', () => sluitBaan(false)); tap('baanopnieuw', () => bt.opnieuw()); tap('baanbewaar', () => sluitBaan(true)); tap('baanracen', () => sluitBaan(true, true)); tap('atelier', openAtelier); tap('tekenklaar', () => sluitAtelier(true)); tap('tekenweg', () => sluitAtelier(false));
  tap('gloei', () => { gloeit = !gloeit; me.u.u.gloei.value = gloeit ? 1 : 0; atelier.gewijzigd = true; $('gloei').setAttribute('aria-pressed', gloeit); });
  tap('origineel', () => { atelier.zet(standaard(S.unicorn)); me.u.setTeken(atelier.doeken, gloeit); });
  tap('nogeens', () => tafel === 'tafels' ? startTafels() : tafel === 'letters' ? startLetters() : tafel === 'talen' ? startTalen() : inKerker() ? flits(() => { stopVoetbal(); startSluip(); }) : opVeld() ? flits(startVoetbal) : startRace()); tap('tafelterug', () => menu()); tap('spelerterug', () => menu()); tap('talenterug', () => menu()); tap('taalkaart', () => reken?.spreek?.()); tap('tafelstart', () => flits(startTafels)); tap('naarmenu', () => flits(menu)); tap('stop', () => flits(menu));
  tap('boxneem', () => { mode = 'plein'; if (buit) { neem(buit.soort, buit.id); if (buit.soort === 'unicorn' && !plein.op) plein.naarStal(); } me.u.setRider(plein.op ? S.ruiter : null); plein.loper.zet(S.ruiter); plein.stap(plein.op, true); if (plein.op) me.u.cheer = 1; else plein.loper.zwaai = 1.4; drawMenu(); show('hud'); });
  tap('boxok', () => { mode = 'plein'; drawMenu(); show('hud'); });
  tap('geluid', () => { S.geluid = !S.geluid; G.save(); A.setOn(S.geluid); spraak.zetAan(S.geluid); drawMenu(); }); A.setOn(S.geluid); spraak.zetAan(S.geluid);
  tap('pauze', () => { toonHulp(); pause(true); }); tap('verder', () => pause(false)); tap('hulp', wisselHulp); tap('hulp2', () => { wisselHulp(); $('hulp').classList.add('weg'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'race' || mode === 'voetbal' || mode === 'sluip')) pause(true); A.pause(document.hidden || paused); });
  addEventListener('pointerdown', () => { A.unlock(); }, { passive: true });
}
function pause(v) { if (mode !== 'race' && mode !== 'count' && mode !== 'voetbal' && mode !== 'sluip') return; paused = v; if (v) spraak.stil(); $('pauzescherm').classList.toggle('aan', v); A.pause(v); }

// ---------- besturing ----------
let losStuur = () => {};
function controls() {
  // Het stuur luistert altijd naar de nieuwste vinger. Bij elke aanraking kijkt het of die vinger er nog is,
  // zodat een gemist 'loslaten' (veeg van de iPad, handpalm, melding) het stuur nooit kan blokkeren.
  const z = $('stuur'), k = $('knop'), ring = $('ring'); let id = null, x0 = 0, y0 = 0;
  const pak = (nr, x, y) => { id = nr; x0 = x; y0 = y; input.x = input.y = 0; k.style.transform = ''; z.classList.add('vast'); ring.style.left = x + 'px'; ring.style.top = y - z.getBoundingClientRect().top + 'px'; };
  const trek = (x, y) => { if (thuis || opVeld()) { let dx = x - x0, dy = y - y0; const l = Math.hypot(dx, dy); if (l > 58) { dx *= 58 / l; dy *= 58 / l; } input.x = l < 7 ? 0 : dx / 58; input.y = l < 7 ? 0 : -dy / 58; k.style.transform = `translate(${dx}px,${dy}px)`; return; } let d = x - x0; if (Math.abs(d) > 58) { x0 = x - Math.sign(d) * 58; d = Math.sign(d) * 58; ring.style.left = x0 + 'px'; } input.x = Math.abs(d) < 6 ? 0 : d / 58; const dy = T.MathUtils.clamp(y - y0, 0, 58), rem = dy > 38; input.y = rem ? -1 : 0; k.style.transform = `translate(${d}px,${rem ? dy : 0}px)`; };
  const los = losStuur = () => { id = null; input.x = input.y = 0; z.classList.remove('vast'); k.style.transform = ''; };
  const zoek = e => { for (const t of e.touches) if (t.identifier === id) return t; return null; };
  z.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[e.changedTouches.length - 1]; pak(t.identifier, t.clientX, t.clientY); }, { passive: false });
  addEventListener('touchmove', e => { if (id === null || id === 'muis') return; const t = zoek(e); if (t) trek(t.clientX, t.clientY); else los(); }, { passive: true, capture: true });
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => { if (id !== null && id !== 'muis' && !zoek(e)) los(); }, { passive: true, capture: true });
  z.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') pak('muis', e.clientX, e.clientY); });
  addEventListener('pointermove', e => { if (id === 'muis') { if (e.buttons) trek(e.clientX, e.clientY); else los(); } }); addEventListener('pointerup', () => { if (id === 'muis') los(); });
  addEventListener('blur', los); document.addEventListener('visibilitychange', () => { if (document.hidden) { los(); if (mode === 'race') pause(true); } });
  const hold = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); fn(); }); hold($('spring'), () => thuis ? mode === 'plein' && plein.springen() : jump());
  // voetbal: schieten door vast te houden en los te laten; slepen met die duim richt mee
  { const s = $('schiet'); s.addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); if (mode !== 'voetbal' && mode !== 'sluip' || paused) return; sleept = { id: e.pointerId, x: e.clientX, y: e.clientY, v: null }; try { s.setPointerCapture(e.pointerId); } catch { /* mag ontbreken */ } if (mode === 'voetbal') voet.spel.drukSchiet(); });
    s.addEventListener('pointermove', e => { if (sleept?.id !== e.pointerId) return; const dx = e.clientX - sleept.x, dy = sleept.y - e.clientY; sleept.v = Math.hypot(dx, dy) < 14 ? null : [T.MathUtils.clamp(dx / 85, -1, 1), T.MathUtils.clamp(dy / 85, -1, 1)]; });
    const los = e => { if (sleept?.id !== e.pointerId) return; if (mode === 'voetbal') voet.spel.losSchiet(); else if (mode === 'sluip' && !paused && e.type !== 'pointercancel') gooiAppel(); sleept = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, los);
    hold($('pas'), () => { if (mode === 'voetbal' && !paused) voet.spel.drukPas(); }); }
  // kort tikken op iets op het plein: ernaartoe lopen
  // rondkijken: sleep over het beeld naast de knoppen, zoals in Roblox
  const doek = $('c'); let oogId = null, ox = 0, oy = 0; const oogLos = e => { if (e.pointerId === oogId) { oogId = null; kijk.vast = false; } };
  doek.addEventListener('pointerdown', e => { if (oogId !== null && kijk.vast && performance.now() - kijk.nu < 1500) return; oogId = e.pointerId; ox = e.clientX; oy = e.clientY; kijk.nu = performance.now(); try { doek.setPointerCapture(e.pointerId); } catch { /* mag ontbreken */ } });
  doek.addEventListener('pointermove', e => { if (e.pointerId !== oogId || !['plein', 'race', 'count', 'finish'].includes(mode) || paused) return; const dx = e.clientX - ox, dy = e.clientY - oy; if (!kijk.vast && Math.hypot(dx, dy) < 9) return; kijk.vast = true; kijk.nu = performance.now(); ox = e.clientX; oy = e.clientY; if (thuis) plein.kijken(-dx * 0.009, dy * 0.006); else { kijk.yaw -= dx * 0.009; kijk.kip = T.MathUtils.clamp(kijk.kip + dy * 0.006, -0.3, 0.95); kijk.t = 0.7; } if (!S.gekeken && (kijk.som += Math.abs(dx)) > 220) { S.gekeken = true; G.save(); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) doek.addEventListener(n, oogLos);
  let tik = null; addEventListener('pointerdown', e => { tik = mode === 'plein' && (e.target.id === 'c' || z.contains(e.target)) ? [e.clientX, e.clientY, performance.now()] : null; }, true); addEventListener('pointerup', e => { if (tik && mode === 'plein' && Math.hypot(e.clientX - tik[0], e.clientY - tik[1]) < 12 && performance.now() - tik[2] < 320) plein.tik(e.clientX, e.clientY, cam); tik = null; }, true); hold($('kracht'), power);
  addEventListener('touchstart', () => document.body.classList.remove('toetsen'), { passive: true });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; document.body.classList.add('toetsen'); if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key) && mode !== 'menu') e.preventDefault(); if (e.repeat) return; input.keys[e.key.toLowerCase()] = 1; if (thuis) { if (mode === 'plein') { if (e.key === ' ') plein.springen(); if (e.key === 'Enter') { e.preventDefault(); $('doe').click(); } if (e.key.toLowerCase() === 'e') plein.roepen(); } return; } if (mode === 'sluip') { if (e.key === 'Escape') pause(!paused); else if (!paused && e.key === ' ') sluip.spel.gooi(0, 0, 0); else if (!paused && (e.key === 'Shift' || e.key.toLowerCase() === 'x' || e.key.toLowerCase() === 'e')) power(); return; } if (mode === 'voetbal') { if (e.key === 'Escape') pause(!paused); else if (!paused && e.key === ' ') voet.spel.drukSchiet(); else if (!paused && (e.key === 'Enter' || e.key.toLowerCase() === 'e')) voet.spel.drukPas(); else if (!paused && (e.key === 'Shift' || e.key.toLowerCase() === 'x')) power(); return; } if (e.key === ' ' || e.key === 'ArrowUp') jump(); if (e.key === 'Shift' || e.key.toLowerCase() === 'e') power(); if (e.key === 'Escape') pause(!paused); });
  addEventListener('keyup', e => { delete input.keys[e.key.toLowerCase()]; if (e.key === ' ' && mode === 'voetbal') voet.spel.losSchiet(); }); addEventListener('blur', () => { input.keys = {}; });
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
}
function jump() { if (mode !== 'race' || paused || me.done || me.val || me.y > 0.02) return; me.vy = SPRONG; A.play('jump', 0.5); }
export const reach = () => 30 + 4 * (S.level - 1), powerTime = () => S.unicorn === 'teleport' ? 1.1 : S.unicorn === 'ijs' ? 1.6 : (S.unicorn === 'licht' ? 3.2 : S.unicorn === 'vuur' ? 2.3 : 2.6) + (S.unicorn === 'vuur' ? 0.08 : 0.14) * (S.level - 1);
function power() { if (mode === 'sluip') { if (!paused && !sluip.spel.doeKracht() && sluip.spel.p.op) { if (sluip.spel.kracht > 0) roepVeld(`Nog ${Math.ceil(sluip.spel.kracht)} seconden`, 'kort klein'); else roepVeld('Dat lukt hier niet', 'kort klein'); } return; } if (mode === 'voetbal') { if (!paused && voet.spel.fase === 'spel' && !voet.spel.kracht(0)) { if (voet.spel.kr[0].t > 0) roepVeld(`Nog ${Math.ceil(voet.spel.kr[0].t)} seconden`, 'kort klein'); else if (S.unicorn === 'telekinese') roepVeld('Je hebt de bal al', 'kort klein'); else if (S.unicorn === 'teleport') roepVeld('Je bent al dichtbij: schiet!', 'kort klein'); } return; } if (mode !== 'race' || paused || me.done || me.val || me.energy < NEED || me.power > 0 || me.steiger > 0) return; me.energy = 0; if (me.u.kind === 'licht') { me.steiger = 0.7; me.vrij = Math.max(me.vrij, 1.1); me.u.steigerOp(); A.play('power', 0.8, 1.35); hud(); return; } me.power = powerTime(); A.play('power', 0.9, { aarde: 0.7, ijs: 1.5, vuur: 0.85, teleport: 1.25 }[me.u.kind] || 1); if (me.u.kind === 'teleport') { me.hops = 2; me.hopT = 0; } if (me.u.kind === 'vuur') { A.play('boost', 0.9, 0.8); shake = 0.3; } if (me.u.kind === 'ijs') bevries(); if (me.u.kind === 'aarde') { shake = 0.5; for (const f of foes) if (Math.abs(f.s - me.s) < 9 + S.level * 0.5) { f.wob = 0.9; f.rollV += (Math.sign(f.d - me.d) || 1) * 3.2; f.v *= 0.8; } } at(me.s, f1); burst(me.u.root.position, 30, GLANS[me.u.kind]); hud(); }
// IJskracht: wie vlak achter of tot 45 meter voor je loopt, zit even vast in een ijsblok.
function bevries() { const t = 1 + 0.035 * (S.level - 1); let n = 0; for (const f of foes) { const x = f.s - me.s; if (f.done || f.val || x < -12 || x > 45) continue; f.ijs = t; f.stun = Math.max(f.stun, t); f.v *= 0.3; f.boost = 0; f.y = Math.max(0, f.y); n++; burst(f.u.root.position, 22, GLANS.ijs); } A.play('crystal', 0.9, 0.55); if (n) setTimeout(() => A.play('crystal', 0.7, 0.8), 120); }
// Teleporteren: twee flitsen na elkaar, telkens vijf meter (en iets meer per level) verder, dwars door alles heen.
function flitsen(dt) {
  if (!(me.hops > 0) || me.done || (me.hopT -= dt) > 0) return; me.hops--; me.hopT = 0.44; const van = me.s, ver = 5 + 0.2 * (S.level - 1); burst(me.u.root.position, 20, GLANS.teleport); me.s += ver; me.spook = 0.5; me.vrij = Math.max(me.vrij, 0.55);
  for (let i = 1; i < 9; i++) { at(van + ver * i / 9, f2); v1.copy(f2.p).addScaledVector(f2.r, me.d).addScaledVector(f2.u, 0.5 + Math.random() * 1.6 + me.y); W.spark(v1, GLANS.teleport[i % 3], 1.5, 0.6, 0.5, 0.6); } at(me.s, f2); v1.copy(f2.p).addScaledVector(f2.r, me.d).addScaledVector(f2.u, 1); burst(v1, 16, GLANS.teleport); A.play('jump', 0.6, 1.6 + 0.2 * (1 - me.hops)); rig.hv += 1.5;
}
const KRACHT = { telekinese: 'Telekinese', aarde: 'Aardekracht', licht: 'Lichtmagie', teleport: 'Teleporteren', ijs: 'IJskracht', vuur: 'Vuurkracht' }, GLANS = { telekinese: ['#a26bff', '#6ff0ff'], aarde: ['#7ddc56', '#c98a4b', '#ffd27a'], teleport: ['#4dffe9', '#ff5fe2', '#ffffff'], ijs: ['#ffffff', '#9be8ff', '#4db8ff'], vuur: ['#ffd23c', '#ff8a1f', '#ff3d12'] }, STOF = ['#e8cf9c', '#d4b27a', '#a8d56a'], ZON = ['#ffd84a', '#fff3b8', '#ffffff', '#ffab5e'];
function burst(p, n, cols = BOW) { v1.copy(p); v1.y += 1; for (let i = 0; i < n; i++) W.spark(v1, cols[i % cols.length], 7, 0.5, 0.9, 5); }

// ---------- race ----------
function resetWorld() { if (!W.cm) return; for (const c of W.crystals) { c.on = true; c.dd = c.d; c.yy = c.y; c.x = 0; c.back = 0; } for (const f of W.fences) { f.hit = 0; f.lift = 0; } for (const r of W.rocks) { r.lift = 0; r.cool = 0; } if (me) { bridge.length = 0; me.power = 0; me.base = 0; me.steiger = 0; me.u.steiger = 0; lb = null; W.licht.visible = false; brug(0); } worldAnim(0); }
function startRace(met = false) {
  zetTafel(met); thuis = false; document.body.classList.remove('thuis'); plein.weg(); hint('', 0); me.u.root.rotation.set(0, 0, 0); me.u.setRider(S.ruiter || 'ridder'); laadBaan(); W.toon(true); W.sfeer(S.wereld === 'wei');
  resetWorld(); mode = 'count'; paused = false; cd = 3.6; count = 4; Object.assign(me, { s: START - 5, d: -1.1, y: 0, vy: 0, v: 0, yaw: 0, boost: 0, stun: 0, done: 0, crystals: 0, energy: 0, power: 0, hops: 0, spook: 0, ...RUST }); me.u.cheer = 0; losStuur(); bridge.length = 0; for (const k in KRACHT) $('kracht').classList.toggle(k, me.u.kind === k); $('krachttip').textContent = `${KRACHT[me.u.kind]} als de ring vol is`;
  // Tegenstanders rijden rond met wat de speler nog niet heeft: zo ziet hij het al in actie.
  const hues = G.SKINS.filter(s => s.id !== S.skin).map(s => [s.id, Math.random() + S.skins.includes(s.id)]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  const rs = G.RUITERS.map(k => k.id).filter(k => k !== S.ruiter).sort(() => Math.random() - 0.5);
  const srt = G.UNICORNS.map(k => [k.id, Math.random() + S.unicorns.includes(k.id)]).sort((a, b) => a[1] - b[1]).map(a => a[0]), soort = [srt[0], srt[1], srt[Math.random() < 0.5 ? 0 : 2]];
  foes.forEach((f, i) => { Object.assign(f, RUST, { s: START - 5 - [2.6, 0, 2.6][i], d: f.lane, aim: f.lane, y: 0, vy: 0, v: 0, yaw: 0, boost: 0, stun: 0, ijs: 0, done: 0, skill: (hulpNu() ? 0.943 : 0.913) + S.druk + i * 0.014 + Math.random() * 0.06 }); f.u.setKind(soort[i]); f.u.kleur(hues[i]); f.u.setRider(rs[i % rs.length]); f.fel = rs[i % rs.length] === 'piraat' ? 0.5 : 0.2; f.u.root.visible = !tafel; f.u.cheer = 0; });
  if (tafel) for (const c of W.crystals) { c.on = false; c.back = 1e9; }
  raceLicht(); vallen.leeg(); hulpTelt = false; gevallen = 0; toonHulp(); if (!tafel && !S.hulp && S.stuurUitleg < 3) { S.stuurUitleg++; G.save(); const t = $('racetip'); t.textContent = S.wereld === 'wei' ? 'Stuur mee in de bochten! In het gras ga je traag.' : 'Stuur mee in de bochten, anders val je eraf!'; t.classList.add('aan'); setTimeout(() => t.classList.remove('aan'), 8000); }
  camP.set(0, 0, 0); kijk.yaw = kijk.kip = 0; Object.assign(rig, RIG0); A.playMusic('race'); show('hud'); $('melding').textContent = ''; $('hud').classList.toggle('tips', S.gespeeld < 2 && !tafel); hud(true);
}
const base = () => 15 * (1 + 0.02 * (S.level - 1));
// ---------- zelf sturen ----------
// Elke unicorn heeft een eigen rijrichting h (hoek met de baan). Draait de baan en stuur je niet mee, dan loop je rechtdoor en raak je eraf.
// Met stuurhulp volgt de unicorn de baan vanzelf, zoals vroeger, maar dan tellen de punten maar half.
let vallen = null, hulpTelt = false, gevallen = 0; const hulpNu = () => !!tafel || S.hulp, DRAAI = 1.5, BINNEN = HALF - 0.9;
const DICHT = { kasteel: 1, sprong: 1, looping: 1, schroef: 1 }, zoneBij = s => { const a = inZone(s, 10, 5); return a && !DICHT[a.k] ? inZone(s, 0, 0) : a; }, dicht = s => { const z = zoneBij(s); return !!z && !!DICHT[z.k]; };
function toonHulp(aanbod = false) { const b = $('hulp'); b.classList.toggle('weg', !!tafel || !(mode === 'count' || aanbod)); b.classList.toggle('aan', S.hulp); $('hulptekst').textContent = S.hulp ? 'Stuurhulp aan: halve punten' : aanbod ? 'Stuurhulp aanzetten?' : 'Ik stuur zelf: alle punten'; $('hulp2').textContent = S.hulp ? 'Stuurhulp uitzetten' : 'Stuurhulp aanzetten (halve punten)'; $('hulp2').style.display = tafel || opVeld() ? 'none' : ''; }
const hulpWeg = sec => { clearTimeout(toonHulp.t); toonHulp.t = setTimeout(() => $('hulp').classList.add('weg'), sec * 1000); };
function wisselHulp() { S.hulp = !S.hulp; G.save(); A.play('crystal', 0.5, S.hulp ? 1.3 : 0.9); if (S.hulp && mode === 'race') hulpTelt = true; toonHulp(mode === 'race'); if (mode === 'race') hulpWeg(2.2); }
function stuur(dt, x) {
  const hulp = hulpNu(), z = inZone(me.s, 4, 2), volg = hulp ? 1 : z ? (DICHT[z.k] ? 1 : 0.84) : 0.45, vs = me.v * Math.cos(me.h), lucht = me.y > 0.15 ? 0.45 : 1; at(me.s, f1);
  if (me.stun > 0) { me.h *= Math.exp(-dt * 6); me.vd = 0; return; }
  if (hulp) me.h += (me.steer * 0.56 - me.h) * Math.min(1, dt * 10);
  else { me.h += (me.steer * DRAAI * lucht * T.MathUtils.clamp(16 / me.v, 0.5, 1) + f1.k * vs * (1 - volg)) * dt; if (Math.abs(x) < 0.12) me.h *= Math.exp(-dt * (z ? 2.2 : 0.9)); }
  me.h = T.MathUtils.clamp(me.h, -0.95, 0.95); me.vd = me.v * Math.sin(me.h) * (me.wob > 0 ? 0.75 : 1);
}
function rand(r, dt) {
  const k = Math.sign(r.d) || 1, a = Math.abs(r.d); r.gras = 0; if (a < BINNEN) return;
  if (r.done || r.base > 0.3 || r.me && hulpNu() || !W.open(r.s, k)) {
    r.d = k * (a > BINNEN + 0.5 ? Math.max(BINNEN, a - dt * 11) : BINNEN); if (r.me && !hulpNu() && r.h * k > 0.1 && r.y <= 0) { r.v *= Math.exp(-dt * 1.1); if (Math.random() < dt * 40) { at(r.s, f2); v1.copy(r.u.root.position).addScaledVector(f2.r, k * 0.8).addScaledVector(f2.u, 0.4); W.spark(v1, Math.random() < 0.5 ? '#ffe45c' : '#ffffff', 2.4, 0.3, 0.4, 3); } } if (r.h * k > 0) r.h *= Math.exp(-dt * 7); return;
  }
  // het opstaande randje: wie er zacht tegenaan komt, schuurt erlangs en remt; met een scherpe hoek, een sprong of een duw ga je eroverheen
  if (!W.wei && r.me && r.y < 0.35 && a > HALF - 0.45 && a < HALF + 0.1 && (r.vd + r.lat) * k < 4) { r.d = k * (HALF - 0.45); r.v *= Math.exp(-dt * 0.9); if (r.h * k > 0) r.h *= Math.exp(-dt * 5); rig.hv += Math.sin(time * 50) * dt * 14; if (Math.random() < dt * 40) { at(r.s, f2); v1.copy(r.u.root.position).addScaledVector(f2.r, k * 0.7).addScaledVector(f2.u, 0.35); W.spark(v1, Math.random() < 0.5 ? '#ffe45c' : '#ffffff', 2.6, 0.34, 0.4, 3); } return; }
  if (!W.wei) { if (a > HALF + 0.35 && (r.y < 0.7 || a > HALF + 1.4)) valt(r, k); return; }
  r.gras = T.MathUtils.clamp((a - HALF + 0.15) / 0.9, 0, 1); if (a > HALF + 2.3) { r.d = k * (HALF + 2.3); if (r.h * k > 0) r.h *= Math.exp(-dt * 9); } if (r.me && r.gras > 0.4) r.h -= k * dt * 0.55;
  if (r.gras > 0 && r.y <= 0 && Math.random() < dt * 32 * r.gras) { v1.copy(r.u.root.position); v1.y += 0.15; W.spark(v1, ['#6fc043', '#a8d56a', '#e8cf9c'][Math.floor(Math.random() * 3)], 2.6, 0.5, 0.6, 3.4); }
}
function valt(r, k) {
  vallen.start(r, k, dicht); if (!r.me) return; A.play('jump', 0.8, 0.55); me.power = 0; me.hops = 0; gevallen++; if (gevallen === 3 && !S.hulp) { toonHulp(true); hulpWeg(9); }
}
function valStap(r, dt) {
  const w = vallen.stap(r, dt, r.u.root), dichtbij = r.me || Math.abs(r.s - me.s) < 35; if (!w) return;
  if (w === 'land') { if (dichtbij) A.play('bump', r.me ? 0.5 : 0.2, 1.7); for (let i = 0; i < 16; i++) W.spark(r.u.root.position, i % 3 ? '#ffffff' : '#cfe0ff', 4, 0.5, 0.7, 2); }
  else if (w === 'hup') { if (dichtbij) A.play('crystal', r.me ? 0.4 : 0.15, 0.8 + r.val.stap * 0.14); }
  else { r.v = 8; r.vaart = 0; r.vrij = 1.5; r.h = 0; r.kalm = 2; r.rustT = 14; r.dwaal = 0; if (r.me) A.play('boost', 0.35, 1.2); }
}
function advance(r, dt, target) {
  r.stun = Math.max(0, r.stun - dt); r.vrij = Math.max(0, (r.vrij || 0) - dt); r.boost = Math.max(0, r.boost - dt * 4.2);
  // Snelheid leeft: bergop trager, bergaf sneller, en wie lang niets raakt bouwt vaart op.
  at(r.s, f1); const zone = !r.done && inZone(r.s, 6, 0); if (zone && r.stun <= 0) { if (r.me && !r.stunt && zone.k !== 'kasteel') { A.play('boost', 0.8, 0.85); burst(r.u.root.position, 26); } r.boost = Math.max(r.boost, zone.k === 'kasteel' ? 2.5 : zone.k === 'sprong' ? 11 : (zone.k === 'toren' ? 5 : 9) + Math.max(0, -f1.t.y) * 13); } r.stunt = !!zone; const lucht = !!zone && inGat(r.s); if (r.me && lucht !== !!r.vlucht) { if (lucht) A.play('jump', 0.8, 0.8); else { rig.hv -= 5; shake = 0.35; A.play('bump', 0.5, 0.75); burst(r.u.root.position, 34); } } r.vlucht = lucht; if (r.stun > 0) r.vaart = 0; else r.vaart = Math.min(1, r.vaart + dt * 0.2);
  const tempo = r.done || zone ? 1 : (0.94 + 0.1 * r.vaart) * (1 - (f1.t.y > 0 ? Math.min(f1.t.y, 0.5) * 0.5 : Math.max(f1.t.y, -0.6) * 0.95));
  if (r.gras > 0) r.boost = Math.max(0, r.boost - dt * 12 * r.gras);
  const t = r.stun > 0 ? 0.2 : (target * tempo + r.boost) * (r.wob > 0 ? 0.93 : 1) * (1 - 0.52 * r.gras) * (r.rem ? 0.5 : 1); r.v += (t - r.v) * Math.min(1, dt * (r.v > t ? 2.4 : r.boost > 0 ? 4 : 1.7));
  r.s += r.v * (r.me ? Math.cos(r.h) : 1) * dt / Math.max(0.6, 1 + f1.k * r.d);
  // zijdelingse duw en overhellen, als een veer die terugzwiept
  r.wob = Math.max(0, r.wob - dt); r.kalm = Math.max(0, r.kalm - dt); r.d += r.lat * dt; r.lat *= Math.exp(-4.5 * dt); r.rollV += ((r.vd * 0.026 - r.roll) * 72 - r.rollV * 7) * dt; r.roll = T.MathUtils.clamp(r.roll + r.rollV * dt, -0.62, 0.62);
  if (r.y > 0 || r.vy > 0) { r.vy -= 23 * dt; r.y += r.vy * dt; if (r.y <= 0) { if (r.me) rig.hv += r.vy * 0.2; r.y = 0; r.vy = 0; } }
}
const rel = (s, r) => { let x = (s - r.s) % LEN; if (x > LEN / 2) x -= LEN; if (x < -LEN / 2) x += LEN; return x; };
// Straf: je staat echt even stil, met sterretjes, en daarna moet je opnieuw op gang komen.
const STRAF = 1.15;
function bump(r, side) { r.h = 0; r.stun = STRAF; r.v = Math.min(r.v, 1.5); r.boost = 0; r.vrij = STRAF + 1.4; if (r.me) { A.play('bump', 1); shake = 0.45; for (let i = 0; i < 14; i++) W.spark(r.u.root.position, i % 2 ? '#fff' : '#ffd65c', 5, 0.38, 0.7, 3.4); } r.rollV += (side || (Math.random() < 0.5 ? -1 : 1)) * 2.4; }
function collide(r, x0) {
  if (Math.abs(r.d) < HALF + 0.3) for (const f of W.fences) { const x = rel(f.s, r); if (x <= 0 && x > -3 && x0(f) > 0 && f.lift < 0.5 && !(f.hit > 0) && !(r.spook > 0)) { if (r.y + r.base < 0.62) { bump(r); f.hit = 2.5; } else if (r.me) A.play('crystal', 0.25, 1.4); } }
  for (const k of W.rocks) { const x = rel(k.s, r); if (Math.abs(x) < 1.7 && Math.abs(k.d - r.d) < 1.6 && k.lift < 0.5 && !(r.vrij > 0) && r.y + r.base < k.hoog - 0.35) { let u = Math.sign(r.d - k.d) || 1; if (Math.abs(k.d + u * 1.9) > HALF - 0.9) u = -u; bump(r, u); r.wijk = k.d + u * 1.9; } }
  for (const p of W.pads) if (Math.abs(rel(p.s, r)) < 1.6 && Math.abs(p.d - r.d) < 1.9 && r.y < 0.4 && r.boost < 5) { r.boost = r.me ? 8.5 : 5.5; if (r.me) A.play('boost', 0.7); }
  if (r.wijk != null) { if (r.stun > 0) r.d += (r.wijk - r.d) * Math.min(1, dtNow * 4); else r.wijk = null; }
  rand(r, dtNow);
}
let dtNow = 0;
// Unicorns raken elkaar: allebei een zwieper opzij, allebei even uit balans en trager.
const paar = new Map();
function contact(dt) {
  const all = [me, ...foes];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = all[i], b = all[j], key = i * 4 + j, cool = Math.max(0, (paar.get(key) || 0) - dt), ds = a.s - b.s, dd = a.d - b.d, side = Math.sign(dd) || 1; paar.set(key, cool);
    if (a.val || b.val || Math.abs(ds) > 2.7 || Math.abs(dd) > 1.2 || Math.abs(a.y + a.base - b.y - b.base) > 1.1 || a.done || b.done) continue;
    const mij = a.me || b.me, over = 1.2 - Math.abs(dd);
    if (Math.abs(ds) < 2) {
      // altijd zacht uit elkaar schuiven, zodat ze niet door elkaar lopen
      const uit = side * Math.min(over, 0.5) * dt * 3; a.d += uit; b.d -= uit;
      // Een echte duw: niet vlak na de start, niet tussen tegenstanders onderling, en niet als een van beide er net een kreeg.
      if (!mij || cool > 0 || raceT < 6 || a.kalm > 0 || b.kalm > 0) continue;
      const I = 2 + T.MathUtils.clamp((b.vd + b.lat - a.vd - a.lat) * side, 0, 10) * 0.32;
      a.lat += side * I; b.lat -= side * I; a.rollV += side * I * 0.75; b.rollV -= side * I * 0.75; a.v *= 0.95; b.v *= 0.95; a.wob = b.wob = 0.28; a.kalm = b.kalm = 2; paar.set(key, 2.6);
      A.play('bump', 0.5, 1.3); shake = Math.max(shake, 0.1);
      v1.copy(a.u.root.position).add(b.u.root.position).multiplyScalar(0.5); v1.y += 1; for (let k = 0; k < 7; k++) W.spark(v1, k % 2 ? '#fff' : '#ffd65c', 4, 0.34, 0.45, 2.5);
    } else if (Math.abs(dd) < 0.95) {        // van achteren: gewoon even inhouden
      const r = ds > 0 ? b : a, f = ds > 0 ? a : b; if (r.v > f.v) r.v += (f.v - r.v) * Math.min(1, dt * 5);
    }
  }
}
// Aardekracht: stenen rijzen op onder de unicorn en zakken achter hem weer weg
const bridge = [], STAP = 1.7, HOOG = 1.85;
function brug(dt) {
  const aan = me.power > 0 && me.u.kind === 'aarde', nu = Math.floor(me.s / STAP); if (!lb) me.base += ((aan ? HOOG : 0) - me.base) * Math.min(1, dt * (aan ? 9 : 5)); if (!aan && me.base < 0.01) me.base = 0;
  if (aan) for (let k = nu - 1; k <= nu + 6; k++) if (!bridge.some(b => b.k === k)) bridge.push({ k, d: me.d, h: 0, r: Math.random() });
  let n = 0;
  for (let i = bridge.length - 1; i >= 0; i--) { const b = bridge[i], x = b.k - me.s / STAP; if (b.k > nu + 1) b.d += (me.d - b.d) * Math.min(1, dt * 14); const op = aan && x > -2.6 && x < 5.5; b.h += ((op ? 1 : -0.15) - b.h) * Math.min(1, dt * (op ? 13 : 5)); if (!op && b.h < -0.05 && x < 0) { bridge.splice(i, 1); continue; } if (!aan && b.h < 0) bridge.splice(i, 1); }
  for (const b of bridge) { if (n >= 40) break; at(b.k * STAP, f2); m4.makeBasis(f2.t, f2.u, f2.r); q4.setFromRotationMatrix(m4); v1.copy(f2.p).addScaledVector(f2.r, b.d).addScaledVector(f2.u, (b.h - 1) * HOOG - b.r * 0.06); m4.compose(v1, q4, v2.set(1, 1, 0.94 + b.r * 0.12)); W.steen.setMatrixAt(n, m4); W.gras.setMatrixAt(n, m4); n++; }
  W.steen.count = W.gras.count = n; W.steen.instanceMatrix.needsUpdate = W.gras.instanceMatrix.needsUpdate = true;
}
// Lichtmagie: de brug begint waar de voorpoten neerkomen en loopt af als de kracht op is.
let lb = null; const LHOOG = 2.7, vloei = x => { x = T.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function lichtbrug(dt) {
  if (me.steiger > 0) { me.steiger -= dt; if (me.steiger <= 0) { me.steiger = 0; me.power = powerTime(); lb = { a: me.s - 0.5, b: Infinity, t: 0, spoor: [] }; shake = 0.45; A.play('bump', 0.7, 0.6); A.play('boost', 0.8, 1.2); A.play('crystal', 0.7, 0.8); burst(me.u.root.position, 46, ZON); } }
  if (!lb) return; lb.t += dt; if (me.power <= 0 && lb.b === Infinity) lb.b = me.s + 11;
  const hoogte = s => LHOOG * vloei((s - lb.a) / 6) * vloei((lb.b - s) / 10); me.base = hoogte(me.s); lb.spoor.push([me.s, me.d]); while (lb.spoor.length && lb.spoor[0][0] < me.s - 14) lb.spoor.shift();
  if (me.s > lb.b + 9 || me.done) { lb = null; W.licht.visible = false; if (me.done) me.base = 0; return; }
  const v = Math.max(6, me.v), van = Math.max(lb.a, me.s - 11), tot = Math.min(lb.b, me.s + Math.min(34, lb.t * 70)); let i = 0;
  W.zetLicht(van, Math.max(van, tot), s => { let d; if (s > me.s) d = me.d + me.vd / v * 5 * (1 - Math.exp(-(s - me.s) / 5)); else { while (i < lb.spoor.length - 1 && lb.spoor[i][0] < s) i++; d = lb.spoor[i][1]; } return [T.MathUtils.clamp(d, -4.1, 4.1), hoogte(s) + 0.02, vloei((s - van) / 5) * vloei((tot - s) / 7)]; }, time);
  if (Math.random() < dt * 40) { at(me.s + Math.random() * 20, f2); v1.copy(f2.p).addScaledVector(f2.r, me.d + (Math.random() - 0.5) * 4).addScaledVector(f2.u, me.base + Math.random() * 0.6); W.spark(v1, ZON[Math.floor(Math.random() * 4)], 1.4, 0.42, 0.8, 2); }
}
function player(dt) {
  const kx = (input.keys.arrowright || input.keys.d ? 1 : 0) - (input.keys.arrowleft || input.keys.a || input.keys.q ? 1 : 0), x = me.done ? 0 : T.MathUtils.clamp(kx || input.x, -1, 1), was = me.s;
  me.steer = (me.steer || 0) + (x - (me.steer || 0)) * Math.min(1, dt * 11); if (me.val) { valStap(me, dt); return; } me.rem = !me.done && (input.y < 0 || input.keys.arrowdown || input.keys.s) ? 1 : 0; stuur(dt, x); me.d += me.vd * dt; me.yaw = -me.h - me.steer * 0.14;
  if (me.power > 0) me.power -= dt; me.spook = Math.max(0, (me.spook || 0) - dt); flitsen(dt); if (me.power > 0 && me.u.kind === 'vuur') { me.spook = 0.2; for (const f of W.fences) { const x = rel(f.s, me); if (x < 1.5 && x > -2 && !(f.hit > 0)) { f.hit = 2.5; at(f.s, f2); for (let i = -2; i <= 2; i++) { v1.copy(f2.p).addScaledVector(f2.r, i * 2).addScaledVector(f2.u, 0.6); burst(v1, 7, GLANS.vuur); } A.play('bump', 0.5, 1.4); } } for (let i = 0; i < 3; i++) if (Math.random() < dt * 45) { v1.copy(me.u.root.position).addScaledVector(f1.t, -1 - Math.random()).addScaledVector(f1.r, (Math.random() - 0.5) * 0.9).addScaledVector(f1.u, 0.2 + Math.random() * 1.3); W.spark(v1, GLANS.vuur[i], 1.6, 0.85, 0.55, 2.4); } } lichtbrug(dt); brug(dt); advance(me, dt, me.done ? 3.2 : me.steiger > 0 ? base() * 0.45 : base() + (me.power > 0 ? { licht: 4, vuur: 5.2, teleport: 1 }[me.u.kind] ?? 2.5 : 0)); collide(me, f => rel(f.s, { s: was }) );
  for (const c of W.crystals) {
    if (!c.on) { if (rel(c.s, me) < -20 && (c.back -= dt) < 0) { c.on = true; c.dd = c.d; c.yy = c.y; c.x = 0; } continue; }
    const r = rel(c.s + c.x, me);
    if (me.power > 0 && me.u.kind === 'telekinese' && r > -3 && r < 9 + S.level * 0.8) { const k = Math.min(1, dt * 5); c.x -= r * k; c.dd += (me.d - c.dd) * k; c.yy += (me.y + 1 - c.yy) * k; }
    if (Math.abs(r) < 1.5 && Math.abs(c.dd - me.d) < 1.35 && Math.abs(c.yy - me.y - me.base - 1) < 1.5 + me.base && !me.done) { c.on = false; c.back = 1; me.crystals++; me.energy = Math.min(NEED, me.energy + (me.power > 0 ? 0 : 1)); A.play('crystal', 0.35, 0.95 + (me.crystals % 6) * 0.06); me.u.root.getWorldPosition(v2); v2.y += 1; for (let i = 0; i < 5; i++) W.spark(v2, i % 2 ? '#c99bff' : '#8ff4ff', 4, 0.36, 0.5, 3); }
  }
  if (tafel) { if (mode === 'race' || mode === 'finish') reken.stap(dt, me.s, me.d, base()); } else if (!me.done && me.s >= eind()) finish();
}
function foe(f, dt) {
  if (f.val) { valStap(f, dt); return; }
  const gap = me.s - f.s, was = f.s; let t = 15 * f.skill * (1 + 0.018 * (S.level - 1)) + T.MathUtils.clamp(gap * 0.045, -1.5, 1.2); if (f.done) t = mode === 'race' ? 9 : 5;
  f.think = (f.think || 0) - dt;
  if (f.think < 0) { f.think = 0.25; f.aim = f.lane * (raceT < 5 ? 1 : 0.8); if (!me.done && raceT > 10 && !(f.kalm > 0) && !(me.kalm > 0) && Math.abs(gap) < 2 && Math.abs(me.d - f.d) < 3 && Math.random() < f.fel * 0.14 && Math.abs(me.d) < BINNEN) { f.aim = me.d; f.think = 0.5; } for (const k of W.rocks) { const x = rel(k.s, f); if (x > 0 && x < 13 && k.lift < 0.5 && Math.abs(k.d - f.aim) < 2.3) { const a = k.d + 2.6, b = k.d - 2.6; f.aim = Math.abs(a) > HALF - 0.9 ? b : Math.abs(b) > HALF - 0.9 ? a : Math.abs(a - f.d) < Math.abs(b - f.d) ? a : b; } } }
  // ook zij sturen soms te laat in: dan gaan ze in de bocht naar buiten, het gras in of de regenboog af
  f.rustT = Math.max(0, f.rustT - dt); f.dwaal = Math.max(0, f.dwaal - dt);
  if (!f.dwaal && !f.rustT && raceT > 7 && !f.done && !dicht(f.s)) { at(f.s, f2); if (Math.random() < dt * (0.012 + Math.min(0.05, Math.abs(f2.k)) * 1.3)) { f.dwaal = 1.9; f.rustT = 12; f.kant = Math.sign(f2.k) || 1; } }
  if (f.dwaal) f.aim = f.kant * (HALF + 2); else if (Math.abs(f.aim) > BINNEN) f.aim = f.lane;
  for (const w of W.fences) { const x = rel(w.s, f); if (x > 0 && x < f.v * 0.3 && f.y === 0 && f.vy === 0 && f.tried !== w) { f.tried = w; if (Math.random() < 0.9) f.vy = SPRONG; } }
  for (const o of [me, ...foes]) if (o !== f && !o.me && Math.abs(o.s - f.s) < 3 && Math.abs(o.d - f.d) < 1.9) f.d += (Math.sign(f.d - o.d) || 1) * dt * 1.6;
  const m = T.MathUtils.clamp(f.aim - f.d, -1, 1); f.vd = m * 5 * (f.wob > 0 ? 0.4 : 1); f.d += f.vd * dt; f.yaw += (-m * 0.3 - f.yaw) * Math.min(1, dt * 8);
  advance(f, dt, t); collide(f, w => rel(w.s, { s: was })); if (!f.done && f.s >= eind()) f.done = ++count;
}
function order() { return [me, ...foes].sort((a, b) => (a.done || 99) - (b.done || 99) || b.s - a.s); }
function finish(som) {
  const metHulp = S.hulp || hulpTelt; $('hulp').classList.add('weg');
  me.hops = 0; me.done = ++count; const plaats = me.done, p = som ? G.oefenKlaar(som.meteen, reken.aantal, reken.tijd, tafel) : G.raceKlaar(plaats, me.crystals, S.hulp || hulpTelt); mode = 'finish'; show('leeg'); losStuur(); me.power = 0; me.energy = 0; A.play('win', 0.9); if (som) setTimeout(trots, som.woorden ? 1500 : 900); A.hooves(0, 1); if (plaats <= 3) me.u.cheer = 1; for (let i = 0; i < 3; i++) setTimeout(() => burst(me.u.root.position, 40), i * 350);
  setTimeout(() => { if (mode !== 'finish') return; $('uitslag').textContent = som ? (som.meteen < reken.aantal ? 'Goed gedaan!' : 'Alles juist!') : ['Eerste!', 'Tweede!', 'Derde!', 'Vierde'][plaats - 1]; $('winstw').textContent = som ? 'meteen juist' : 'kristallen'; $('lastig').textContent = som?.lastig.length ? `Nog eens bekijken: ${som.lastig.slice(0, 4).join(', ')}` : som?.woorden ? som.woorden.map(w => w.naam).join(', ') : !som && metHulp ? 'Met stuurhulp: halve punten' : !som && !gevallen && !W.wei ? 'Niet één keer gevallen!' : ''; $('uitslagnaam').textContent = som?.woorden ? `${speler().naam} en ${S.naam} hebben ${som.woorden.length} woorden gemaakt` : som ? `${S.ruiterNaam || 'Jij'} en ${S.naam} hebben alle ${reken.aantal} sterren` : plaats === 1 ? `${S.ruiterNaam || 'Jij'} en ${S.naam} winnen de race` : `${S.ruiterNaam || 'Jij'} en ${S.naam} zijn over de finish`; $('winst').textContent = p; $('winstk').textContent = som ? som.meteen : me.crystals; $('boxtekst').textContent = boxTekst(p, tafel || 'race'); A.playPlein(liedje()); show('einde'); }, 2600);
}
function worldAnim(dt) {
  if (!W.cm) return;
  time += dt; roadTime.value = time; const pw = me && me.power > 0 && me.u.kind === 'telekinese';
  for (const f of W.fences) { const x = me ? rel(f.s, me) : 99, up = pw && x > -4 && x < reach(); f.lift += ((up ? 1 : 0) - f.lift) * Math.min(1, dt * 6); if (f.hit > 0) f.hit -= dt; f.b.forEach((p, i) => { p.position.y = (f.hit > 0 ? 0.16 : [0.42, 0.86][i]) + f.lift * (7 + i); p.position.x = f.hit > 0 ? 0.6 + i * 0.7 : 0; p.rotation.x = f.lift * Math.sin(time * 3 + i) * 0.12; }); }
  for (const k of W.rocks) { const x = me ? rel(k.s, me) : 99, up = pw && x > -4 && x < reach(), was = k.lift; k.lift += ((up ? 1 : 0) - k.lift) * Math.min(1, dt * 6); if (k.lift > 0.003 || was > 0.003) { place(k.m, k.s, k.d, k.y0 + k.lift * (6 + Math.sin(time * 2.4 + k.t) * 0.5), k.yaw + k.lift * time * 0.6); } k.m.material = up ? k.glow : k.norm; }
  W.crystals.forEach((c, i) => { if (!c.on) { m4.makeScale(0, 0, 0); } else { at(c.s + c.x, f2); v1.copy(f2.p).addScaledVector(f2.r, c.dd).addScaledVector(f2.u, c.yy + Math.sin(time * 3 + i) * 0.1); m4.compose(v1, q4.setFromAxisAngle(YY, time * 2 + i * 0.5), v2.set(1, 1, 1)); } W.cm.setMatrixAt(i, m4); }); W.cm.instanceMatrix.needsUpdate = true;
}
function pose(r, dt) {
  if (r.stun > 0 && mode === 'race' && Math.random() < dt * 16) { at(r.s, f2); v1.copy(f2.p).addScaledVector(f2.r, r.d + Math.cos(time * 7) * 0.7).addScaledVector(f2.t, 0.9 + Math.sin(time * 7) * 0.7).addScaledVector(f2.u, 2.9); W.spark(v1, Math.random() < 0.5 ? '#ffe45c' : '#ffffff', 0.6, 0.6, 0.5, 0.4); }
  if (r.val) { r.u.roll = 0; r.u.update(dt, 11, r.val.t > 0.95 && r.val.t < 1.35 ? 0 : 1); return; }
  const over = Math.abs(r.d) - HALF, drempel = over > -0.5 && r.base < 0.1 && !W.wei ? 0.42 * Math.max(0, 1 - Math.abs(over - 0.3) / 0.8) : 0;
  place(r.u.root, r.s, r.d, r.y + r.base + drempel, r.yaw, r.roll + (r.stun > 0 ? Math.sin(r.stun * 30) * 0.06 : 0)); if (W.wei && over > 0.2 && !tafel) { const p = r.u.root.position, f = T.MathUtils.clamp((over - 0.2) / 0.9, 0, 1); p.y += (W.grond.land(p.x, p.z) + r.y + 0.04 + Math.abs(Math.sin(time * 17)) * 0.05 - p.y) * f; } r.u.roll = r.roll; if (r.me && r.y <= 0) r.u.root.rotateZ(T.MathUtils.clamp(rig.a * 0.011, -0.12, 0.13)); if (r.y > 0) r.u.root.rotateZ(T.MathUtils.clamp(r.vy * 0.035, -0.28, 0.3)); if (r.ijs > 0 || r.blok?.visible) { if (!r.blok) { r.blok = ijsblok(); r.u.root.add(r.blok); } const was = r.blok.visible; r.ijs -= dt; r.blok.visible = r.ijs > 0; if (was && !r.blok.visible) { burst(r.u.root.position, 18, GLANS.ijs); if (Math.abs(r.s - me.s) < 30) A.play('crystal', 0.4, 1.3); } } r.u.update(r.ijs > 0 ? 0 : dt, r.v, r.y > 0.15 || r.vlucht ? 1 : 0);
  if (r.v > 9 && r.y < 0.3 && Math.random() < dt * (r.me ? 34 : 9)) { at(r.s - 1, f2); v1.copy(f2.p).addScaledVector(f2.r, r.d + (Math.random() - 0.5) * 0.8).addScaledVector(f2.u, 0.15); W.spark(v1, W.wei && r.boost <= 0 ? STOF[Math.floor(Math.random() * 3)] : BOW[Math.floor(Math.random() * 7)], 1.6, r.boost > 0 ? 0.6 : 0.36, 0.7, 1.8); }
}
// Op het plein staat de unicorn te kijk voor het naamkaartje, de verf en het tekenvel.
const TOON = { x: 0, z: 23, yaw: 0.25 };
const toonplek = f => { f.p.set(TOON.x, 0, TOON.z); f.t.set(Math.sin(TOON.yaw), 0, Math.cos(TOON.yaw)); f.u.set(0, 1, 0); f.r.crossVectors(f.t, f.u); return f; };
function opPlein(dt) {
  time += dt; roadTime.value = time; if (mode === 'plein' || mode === 'paneel' || mode === 'wacht') { const K = input.keys, kx = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.q || K.a ? 1 : 0), ky = (K.arrowup || K.z || K.w ? 1 : 0) - (K.arrowdown || K.s ? 1 : 0); plein.loper.root.visible = !plein.op; plein.begonnen = true; plein.update(dt, kx || input.x, ky || input.y, mode === 'plein'); plein.camera(dt, cam, setFov); A.hooves(plein.op && plein.p.v > 2 && plein.p.y < 0.05 ? 0.3 : 0, T.MathUtils.clamp(0.5 + plein.p.v / 22, 0.6, 1.2)); v3.set(plein.p.x, 0, plein.p.z); }
  else { plein.loper.root.visible = false; plein.b.pijl.visible = false; me.u.roll = 0; me.u.root.position.set(TOON.x, 0, TOON.z); me.u.root.rotation.set(0, TOON.yaw - Math.PI / 2, 0); me.u.update(dt, 0, 0); camera(dt); v3.set(TOON.x, 0, TOON.z); }
  me.u.u.glow.value += ((mode === 'teken' ? 0.45 : 0.3) - me.u.u.glow.value) * Math.min(1, dt * 6); strepen(0, dt); W.particles(dt); W.sky.position.copy(cam.position); W.sun.target.position.copy(v3); W.sun.position.copy(v3).add(ZONRICHTING);
}
// Rondkijken tijdens een race: de camera draait om je unicorn en komt na het loslaten vanzelf terug.
const kijk = { yaw: 0, kip: 0, t: 0, vast: false, nu: 0, som: 0 };
function rondkijken(dt) {
  if (!kijk.vast && (kijk.t -= dt) <= 0) { const k = Math.exp(-dt * 4); kijk.yaw = Math.atan2(Math.sin(kijk.yaw), Math.cos(kijk.yaw)) * k; kijk.kip *= k; }
  if (Math.abs(kijk.yaw) < 0.002 && Math.abs(kijk.kip) < 0.002) return;
  at(me.s, f1); v2.copy(f1.p).addScaledVector(f1.r, me.d).addScaledVector(f1.u, 1.5 + me.y + me.base); const draai = (as, h) => { q4.setFromAxisAngle(as, h); cam.position.sub(v2).applyQuaternion(q4).add(v2); cam.quaternion.premultiply(q4); };
  draai(f1.u, kijk.yaw); draai(v1.set(1, 0, 0).applyQuaternion(cam.quaternion), -kijk.kip);
}
function camera(dt) {
  if (mode === 'teken') {                 // van opzij, het teken midden in beeld naast het tekenvel
    toonplek(f1); const wide = innerWidth > innerHeight, r = document.querySelector('.atelier').getBoundingClientRect(), a = Math.sin(time * 0.7) * 0.2 + (tekenPlek ? 0.12 : -0.12), th = Math.tan(22 * Math.PI / 180);
    const vrij = wide ? Math.max(0.2, 1 - r.right / innerWidth) : 1, ds = T.MathUtils.clamp((me.u.kind === 'aarde' ? 2.8 : 2.5) / (2 * th * cam.aspect * vrij), 3.6, 8.5), half = th * ds, sx = wide ? -(1 - vrij) * half * cam.aspect : 0, sy = wide ? 0 : -(1 - r.top / innerHeight) * half;
    v2.copy(f1.p).addScaledVector(f1.u, 1.05); v1.copy(v2).addScaledVector(f1.r, Math.cos(a) * ds).addScaledVector(f1.t, Math.sin(a) * ds).addScaledVector(f1.u, 0.3); m4.lookAt(v1, v2, f1.u); const rt = new T.Vector3().setFromMatrixColumn(m4, 0); for (const v of [v1, v2]) v.addScaledVector(rt, sx).addScaledVector(f1.u, sy);
    if (camP.lengthSq() === 0) { camP.copy(v1); camL.copy(v2); } const k = 1 - Math.exp(-dt * 6); camP.lerp(v1, k); camL.lerp(v2, k); cam.position.copy(camP); cam.up.copy(f1.u); cam.lookAt(camL); setFov(44, 1); return;
  }
  if (mode === 'menu') { toonplek(f1); const a = Math.sin(time * 0.22) * 0.5 + 0.62, wide = innerWidth > innerHeight; v1.copy(f1.p).addScaledVector(f1.t, Math.cos(a) * 5.7).addScaledVector(f1.r, Math.sin(a) * 5.7).addScaledVector(f1.u, 1.9); v2.copy(f1.p).addScaledVector(f1.u, wide ? (innerHeight < 480 ? 0.6 : 1.12) : 0.3); if (wide) { m4.lookAt(v1, v2, f1.u); const rt = new T.Vector3().setFromMatrixColumn(m4, 0); v2.addScaledVector(rt, -1.25); } cam.position.copy(v1); cam.up.copy(f1.u); cam.lookAt(v2); setFov(46, 1); return; }
  if (mode === 'finish') { at(me.s + 6, f2); v1.copy(f2.p).addScaledVector(f2.r, me.d * 0.4 + 2.2).addScaledVector(f2.u, 2.3); at(me.s, f1); v2.copy(f1.p).addScaledVector(f1.r, me.d).addScaledVector(f1.u, 1.2); }
  else { veer(dt); at(me.s - rig.back, f2); v1.copy(f2.p).addScaledVector(f2.r, me.d * (hulpNu() ? 0.72 : 0.9)).addScaledVector(f2.u, 4.2 + (rig.back - 7.3) * 0.22 + (me.y + me.base) * 0.4); rig.zij += ((me.steiger > 0 ? 1 : 0) - rig.zij) * Math.min(1, dt * (me.steiger > 0 ? 9 : 4)); if (rig.zij > 0.01) { v1.addScaledVector(f2.r, (me.d > 0 ? -4.6 : 4.6) * rig.zij * zacht).addScaledVector(f2.t, 2.2 * rig.zij).addScaledVector(f2.u, -1.5 * rig.zij); } const zn = inZone(me.s, 4, -4); rig.kijk += ((zn ? ({ looping: 2.6, sprong: 8, kasteel: 7 }[zn.k] || 5) : 7) - rig.kijk) * Math.min(1, dt * 3.2); at(me.s + rig.kijk * (1 - rig.zij * 0.55), f1); v2.copy(f1.p).addScaledVector(f1.r, me.d * (hulpNu() ? 0.55 : 0.82)).addScaledVector(f1.u, 0.9 + (me.y + me.base) * 0.35);
    // draai mee met de unicorn: jij beweegt over de baan, niet de baan onder jou
    rig.draai += ((hulpNu() || me.val ? me.h * 0.25 : me.h * 0.92) - rig.draai) * Math.min(1, dt * 7); if (Math.abs(rig.draai) > 0.001) { at(me.s, f2); v3.copy(f2.p).addScaledVector(f2.r, me.d); q4.setFromAxisAngle(f2.u, -rig.draai); v1.sub(v3).applyQuaternion(q4).add(v3); v2.sub(v3).applyQuaternion(q4).add(v3); }
    if (me.val) { rig.valT = 0.7; at(me.val.s0 - 6.5, f2); v1.copy(f2.p).addScaledVector(f2.r, me.val.k * (HALF + 3)).addScaledVector(f2.u, 4.4); v2.copy(me.u.root.position); v2.y += 1; } else rig.valT = Math.max(0, rig.valT - dt); }
  // tijdens het aftellen zweeft de camera eerst langs de kasteelschool en zakt dan achter je unicorn
  if (mode === 'count' && kasteel && zacht === 1) { const w = vloei((cd - 1.5) / 1.9), k = kasteel, e = 3.6 - cd; if (w > 0) { const u = -80 + 14 * e, z = 46 - 16 * e; v3.set(k.p.x + k.tx * u - k.tz * z, k.p.y + 28 - 3 * e, k.p.z + k.tz * u + k.tx * z); v1.lerp(v3, w); v3.copy(k.p); v3.y += 11; v2.lerp(v3, w); camP.copy(v1); camL.copy(v2); } }
  if (camP.lengthSq() === 0) { camP.copy(v1); camL.copy(v2); } const k = 1 - Math.exp(-dt * (mode === 'finish' ? 3 : rig.valT > 0 ? 5.5 : 13)); camP.lerp(v1, k); camL.lerp(v2, k); shake = Math.max(0, shake - dt); cam.position.copy(camP); if (shake > 0) cam.position.y += Math.sin(shake * 60) * shake * 0.25;
  const race = mode !== 'finish'; if (race) cam.position.addScaledVector(f1.u, rig.h + rig.bob); at(me.s - (race ? rig.back * 0.5 : 0), f2); cam.up.copy(f2.u).lerp(YY, 0.4 * T.MathUtils.clamp(f2.u.y * 4 - 3, 0, 1)).normalize(); cam.lookAt(camL); if (race) setFov(rig.fov, 1); else setFov(58, Math.min(1, dt * 5));
  rondkijken(dt);
  strepen(race ? T.MathUtils.clamp((me.v - 17.5) / 4.5, 0, 1) : 0, dt);
}
// De camera hangt aan een veer. Versnellen: de unicorn schiet weg en het beeld gaat open. Remmen: de camera haalt in. Landen: het beeld veert door.
const RIG0 = { v: 0, a: 0, back: 5.6, bv: 0, fov: 50, fv: 0, h: 0, hv: 0, bob: 0, kijk: 7, zij: 0, draai: 0, valT: 0 }, rig = { ...RIG0 };
const zacht = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1;
function veer(dt) {
  if (dt <= 0) return; const c = T.MathUtils.clamp, telt = mode === 'race', dv = me.v - 15;
  rig.a += (c((me.v - rig.v) / dt, -16, 16) - rig.a) * Math.min(1, dt * 9); rig.v = me.v;
  const back = telt ? 7.3 + zacht * (c(dv * 0.07, -0.7, 0.6) + rig.a * 0.125) : 5.6, fov = telt ? 58 + zacht * (c(dv * 1.35, -8, 17) + rig.a * 0.55) : 50;
  for (let i = 0; i < 2; i++) { const d = dt / 2; rig.bv += ((back - rig.back) * 62 - rig.bv * 8.5) * d; rig.back += rig.bv * d; rig.fv += ((fov - rig.fov) * 70 - rig.fv * 9) * d; rig.fov += rig.fv * d; rig.hv += (-rig.h * 150 - rig.hv * 11) * d; rig.h += rig.hv * d * zacht; }
  // in een dal word je in het zadel gedrukt, op een top kom je er even uit
  at(me.s + 2.5, f1); v1.copy(f1.t); at(me.s - 2.5, f1); if (telt && !inZone(me.s)) rig.hv -= c(v1.sub(f1.t).dot(f1.u) / 5 * me.v * me.v, -14, 14) * dt * 5;
  rig.bob = telt && me.y <= 0 && me.stun <= 0 ? Math.sin(me.u.act.gallop.time / 0.52 * Math.PI * 2) * 0.045 * c(me.v / 15, 0, 1.4) * zacht : rig.bob * Math.exp(-dt * 10);
}
// Witte windstrepen langs de rand van het beeld, alleen als het hard gaat.
let wind = null;
function strepen(kracht, dt) {
  if (!wind) { const n = 34; wind = new T.InstancedMesh(new T.PlaneGeometry(0.05, 3.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false }), n); wind.frustumCulled = false; wind.p = Array.from({ length: n }, (_, i) => ({ h: i / n * 6.283 + Math.random() * 0.2, r: 2 + Math.random() * 2.2, z: -Math.random() * 20 })); cam.add(wind); scene.add(cam); }
  wind.material.opacity += (kracht * 0.85 * zacht - wind.material.opacity) * Math.min(1, dt * 7); wind.visible = wind.material.opacity > 0.01; if (!wind.visible) return;
  wind.p.forEach((p, i) => { p.z += dt * me.v * 2.2; if (p.z > 1) { p.z -= 21; p.r = 2 + Math.random() * 2.2; } v1.set(Math.cos(p.h) * p.r * 1.25, Math.sin(p.h) * p.r, p.z); q4.setFromAxisAngle(v2.set(0, 0, 1), p.h + Math.PI / 2); m4.compose(v1, q4, v2.set(1, 1, 1)); wind.setMatrixAt(i, m4); }); wind.instanceMatrix.needsUpdate = true;
}
function setFov(f, k) { const a = innerWidth / innerHeight; if (a < 1) f = Math.min(88, f * 1.32); cam.fov += (f - cam.fov) * k; cam.updateProjectionMatrix(); }
const last = {};
const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(force) {
  const pl = order().indexOf(me) + 1; set('plaats', pl + 'e'); set('ronde', `Ronde ${Math.min(rondes(), Math.max(1, Math.floor((me.s - START) / LEN) + 1))} van ${rondes()}`); set('kris', me.crystals);
  const e = me.power > 0 ? me.power / powerTime() : me.energy / NEED, b = $('kracht'); b.style.setProperty('--v', e.toFixed(3)); b.classList.toggle('klaar', me.energy >= NEED); b.classList.toggle('bezig', me.power > 0);
  [me, ...foes].forEach((r, i) => { $('m' + i).style.left = T.MathUtils.clamp((r.s - START) / (LEN * rondes()), 0, 1) * 100 + '%'; });
}
function step(dt) {
  if (paused || !W || mode === 'baan') return; dtNow = dt; if (inKerker()) { inHetDonker(dt); return; } if (opVeld()) { opGras(dt); return; } if (thuis) { opPlein(dt); return; }
  if (mode === 'count') { cd -= dt; const n = Math.ceil(cd - 0.6); if (n !== count) { count = n; const m = $('melding'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); m.textContent = n > 0 ? n : 'Galop!'; A.beep(n > 0 ? 520 : 1040, n > 0 ? 0.2 : 0.5); if (n <= 0) { mode = 'race'; hulpTelt = S.hulp; $('hulp').classList.add('weg'); raceT = 0; count = 0; me.v = 6; me.boost = 5; foes.forEach(f => { f.v = 5.5; f.boost = 5; }); setTimeout(() => { if ($('melding').textContent === 'Galop!') $('melding').textContent = ''; }, 900); } } }
  if (mode === 'race' || mode === 'finish') { raceT += dt; player(dt); if (!tafel) { foes.forEach(f => foe(f, dt)); contact(dt); } if (mode === 'race') A.hooves(me.y > 0.1 ? 0 : 0.32, T.MathUtils.clamp(0.55 + me.v / 25, 0.6, 1.6)); }
  worldAnim(dt); vallen.wolkjes(dt); pose(me, dt); if (mode !== 'menu' && mode !== 'teken' && !tafel) foes.forEach(f => { pose(f, dt); if (mode === 'finish') f.u.root.visible = f.u.root.position.distanceTo(cam.position) > 4.2; });
  me.u.u.glow.value += ((me.power > 0 || me.steiger > 0 ? 2.6 : me.energy >= NEED ? 1 + Math.sin(time * 6) * 0.5 : mode === 'teken' ? 0.45 : 0.3) - me.u.u.glow.value) * Math.min(1, dt * 6);
  me.u.u.kracht.value += ((me.power > 0 ? 1 : 0) - me.u.u.kracht.value) * Math.min(1, dt * 9); me.aura.visible = me.power > 0 && me.u.kind === 'telekinese'; if (me.aura.visible) { me.aura.position.copy(me.u.root.position); at(me.s, f1); me.aura.position.addScaledVector(f1.u, 1.1); me.aura.scale.setScalar(2.1 + Math.sin(time * 8) * 0.08); me.aura.material.uniforms.a.value = Math.min(1, me.power * 2) * 0.9; }
  W.particles(dt); camera(dt); W.sky.position.copy(cam.position); W.sun.target.position.copy(me.u.root.position); W.sun.position.copy(me.u.root.position).add(ZONRICHTING); if (mode === 'race') hud();
}
window.__us = { get cam() { return cam; }, get me() { return me; }, get foes() { return foes; }, get W() { return W; }, get mode() { return mode; }, get R() { return R; }, input, step, render: () => R.render(scene, cam), jump, power, startRace, startTafels, startLetters, startTalen, spraak, get plein() { return plein; }, get thuis() { return thuis; }, muziek: A.muziek, ontgrendel: A.unlock, get voet() { return voet; }, startVoetbal, startSluip, lichtInfo, sfeerLicht, get sluip() { return sluip; }, eindeVoetbal, kijk, get reken() { return reken; }, menu, rel, contact, get LEN() { return LEN; }, START, get FINISH() { return eind(); }, laadBaan, state: S, save: G };
init().catch(e => { console.error(e); window.laadFout('Het laden is mislukt.', e?.message || String(e)); });
