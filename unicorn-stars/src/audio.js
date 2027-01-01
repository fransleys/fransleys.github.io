import { STEM, FAMILIE } from './familie.js';
const names = ['race', ...(FAMILIE ? ['menu'] : []), 'gallop', 'crystal', 'jump', 'power', 'bump', 'boost', 'win', 'box', 'level'], keuze = { correct: [4, 4, 4, 4, 2, 2, 2, 1], retry: [0, 4, 4, 0, 2, 2, 0, 1] };
if (STEM) for (const k in keuze) for (let i = 1; i <= 8; i++) names.push(`papa/${k}-0${i}`);
let ctx, master, music, gallop, track = '', want = '', on = true;
const buf = {};
export function unlock() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ctx = new C(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
  ctx.resume().catch(() => {});
  for (const n of names) fetch(`audio/${n}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; if (n === want) begin(n); }).catch(() => {});
  if (want) begin(want);
}
export function setOn(v) { on = v; if (master) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05); }
export function play(n, vol = 0.7, rate = 1) {
  if (!ctx || !buf[n]) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start();
}
// Een aanmoediging: een ingesproken zinnetje (de muziek gaat dan even stiller), of een kort deuntje als er geen stem is.
let praat = 0;
export function stem(soort, nr) {
  if (!STEM) { if (!ctx) return; const t = ctx.currentTime, l = soort === 'correct' ? [72, 76, 79, 84] : [64, 60]; l.forEach((n, i) => tok(hz(n), t + i * (soort === 'correct' ? 0.09 : 0.16), 0.2, 0.35)); return; }
  if (!ctx || ctx.currentTime < praat) return; const w = keuze[soort]; if (!nr) { let r = Math.random() * w.reduce((a, b) => a + b, 0); nr = w.findIndex(x => (r -= x) <= 0) + 1 || 1; }
  const b = buf[`papa/${soort}-0${nr}`]; if (!b) return; praat = ctx.currentTime + b.duration + 0.2; play(`papa/${soort}-0${nr}`, 1.25);
  if (music) { const g = music.g.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0.12, ctx.currentTime, 0.05); g.setTargetAtTime(track === 'race' ? 0.42 : 0.35, praat, 0.3); }
}
// een woord of zin: één tegelijk. laadStem haalt het op zonder het af te spelen.
let stemNu = null; export const laadStem = url => ctx ? fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => ctx.decodeAudioData(a)) : Promise.reject(0);
export function speelStem(b) { stilStem(); if (!ctx || !b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = 1.5; s.connect(g).connect(master); s.start(ctx.currentTime + 0.03); stemNu = s; s.onended = () => { if (stemNu === s) stemNu = null; }; zachter(b.duration + 0.15); }
export function stilStem() { if (stemNu) { try { stemNu.stop(); } catch { /* al klaar */ } stemNu = null; } }
// De Gentse commentator in het voetbal: per moment een paar zinnen, en nooit twee keer na elkaar dezelfde.
const GENT = { start: ['start'], goal: ['goal-1', 'goal-2', 'goal-3', 'goal-4', 'goal-5'], tegen: ['tegen-1', 'tegen-2'], redding: ['redding'], over: ['over'], paal: ['paal'], win: ['win'], verlies: ['verlies'] }, gentBuf = {}; let gentVorig = '', gentTot = 0;
export function gentKlaar() { for (const k in GENT) for (const n of GENT[k]) if (!gentBuf[n]) laadStem(`audio/gent/${n}.mp3`).then(b => { gentBuf[n] = b; }).catch(() => {}); }
export function gent(moment, kans = 1) { if (!ctx || Math.random() > kans) return; if (ctx.currentTime < gentTot) { if (moment === 'win' || moment === 'verlies') setTimeout(() => gent(moment), (gentTot - ctx.currentTime) * 1000 + 60); return; } const l = (GENT[moment] || []).filter(n => gentBuf[n]), m = l.length > 1 ? l.filter(n => n !== gentVorig) : l, n = m[Math.floor(Math.random() * m.length)]; if (!n) return; gentVorig = n; gentTot = ctx.currentTime + gentBuf[n].duration + 0.3; speelStem(gentBuf[n]); }
// de muziek even stiller, zodat je een stem goed hoort
export function zachter(sec) { if (!ctx || !music) return; const g = music.g.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.1, t, 0.06); g.setTargetAtTime(track === 'race' ? 0.42 : 0.35, t + sec, 0.3); }
// ---------- muziek ----------
// Op het plein: eerst één keer het lied met de namen, daarna de nummers zonder tekst door elkaar. Pas na zes nummers komt het lied nog eens terug.
const PLEIN = ['plein-1', 'plein-2', 'plein-3'], bezig = {}, stuk = {}; let lijst = false, zang = '', rij = [], sinds = 0;
// Liedjes die maar soms nodig zijn, worden pas opgehaald als ze moeten spelen. Lukt dat niet, dan komt er een ander.
function haal(n) { if (buf[n] || bezig[n] || stuk[n] || names.includes(n) || !ctx) return; bezig[n] = 1; fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => ctx.decodeAudioData(a)).then(b => { bezig[n] = 0; buf[n] = b; if (want === n) begin(n); }).catch(() => { bezig[n] = 0; stuk[n] = 1; rij = rij.filter(k => k !== n); if (want === n) { if (lijst && PLEIN.includes(n)) volgende(); else { want = zang || PLEIN[0]; begin(want); } } }); }
function begin(n, opnieuw) {
  if (!ctx || track === n && !opnieuw) return; if (!buf[n]) { haal(n); return; }
  if (music) { const m = music; music = null; m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25); m.s.stop(ctx.currentTime + 1.5); }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.loop = !lijst;
  g.gain.value = 0; g.gain.setTargetAtTime(n === 'race' ? 0.42 : 0.35, ctx.currentTime, 0.3); s.connect(g).connect(master); s.start();
  s.onended = () => { if (music?.s === s && lijst) volgende(); }; music = { s, g }; track = n;
  if (lijst) { if (!rij.length) vul(); if (rij[0]) haal(rij[0]); for (const k of PLEIN) if (k !== n && k !== rij[0]) delete buf[k]; }   // enkel het huidige en het volgende nummer in het geheugen
}
function vul() { rij = PLEIN.filter(k => !stuk[k]).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(k => k[1]); if (rij.length > 1 && rij[0] === track) rij.push(rij.shift()); }
function volgende() { if (!rij.length) vul(); const n = zang && (sinds >= 6 || !rij.length) ? zang : rij.shift(); sinds = n === zang ? 0 : sinds + 1; want = n; begin(n, true); }
export function playPlein(z) { if (lijst && zang === z) return; lijst = true; if (!z) { zang = ''; if (!PLEIN.includes(track)) volgende(); return; } if (zang !== z) { zang = z; sinds = 0; want = z; begin(z); } else volgende(); }
export function playMusic(n) { lijst = false; want = n; begin(n); }
export const muziek = () => ({ track, want, lijst, rij: [...rij], sinds, geladen: Object.keys(buf).filter(k => /plein|menu|race|lied/.test(k)), nu: music?.s });
export function hooves(vol, rate) {
  if (!ctx || !buf.gallop) return;
  if (!gallop) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.gallop; s.loop = true; g.gain.value = 0; s.connect(g).connect(master); s.start(); gallop = { s, g }; }
  gallop.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.06); gallop.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.1);
}
export function beep(f, d = 0.18, vol = 0.25) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(master); o.start(); o.stop(t + d);
}
export function pause(v) { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => {}); }
// ---------- sluipen: tokkelmuziekje, geritsel en schrik, zonder bestanden ----------
export function stilte() { lijst = false; want = ''; if (music) { const m = music; music = null; m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); m.s.stop(ctx.currentTime + 1.6); } track = ''; }
let sl = null, span = 0; const BAS = [38, 0, 41, 0, 43, 44, 45, 0, 38, 0, 41, 0, 48, 45, 44, 41], BOV = [0, 0, 0, 62, 0, 0, 65, 0, 0, 0, 69, 68, 0, 0, 62, 0], hz = n => 440 * 2 ** ((n - 69) / 12);
function tok(f, t, v, d, type = 'triangle') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02); }
export function spanning(v) { span += (v - span) * 0.1; }
export function sluipmuziek(aan) {
  if (!aan) { if (sl) { clearInterval(sl.i); sl = null; } return; } if (ctx) stilte(); else { lijst = false; want = ''; } if (sl) return; sl = { n: 0, t: 0, i: setInterval(() => {
    if (!ctx || ctx.state !== 'running') return; if (sl.t < ctx.currentTime) sl.t = ctx.currentTime + 0.05; while (sl.t < ctx.currentTime + 0.25) { const k = sl.n % 16, st = 0.235 - span * 0.05, sw = sl.n % 2 ? 0.045 : 0; if (BAS[k]) { tok(hz(BAS[k]), sl.t + sw, 0.34, 0.3); tok(hz(BAS[k] + 12), sl.t + sw, 0.1, 0.16); } if (BOV[k] && Math.floor(sl.n / 32) % 2) tok(hz(BOV[k]), sl.t + sw, 0.09, 0.22, 'sine'); if (k % 4 === 2) { const s = ruisbron(), g = ctx.createGain(); g.gain.setValueAtTime(0.05, sl.t); g.gain.exponentialRampToValueAtTime(0.001, sl.t + 0.05); s.connect(filter('highpass', 5200, 0.7)).connect(g).connect(master); s.start(sl.t, Math.random()); s.stop(sl.t + 0.06); } if (span > 0.25 && k % 4 < 2) tok(62, sl.t, 0.5 * span, 0.14, 'sine'); sl.t += st; sl.n++; }
  }, 60) };
}
export function ritsel() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 3; i++) { const s = ruisbron(), g = ctx.createGain(), a = t + i * 0.07; g.gain.setValueAtTime(0.13, a); g.gain.exponentialRampToValueAtTime(0.001, a + 0.09); s.connect(filter('bandpass', 3000 + i * 900, 1.2)).connect(g).connect(master); s.start(a, Math.random()); s.stop(a + 0.1); } }
export function schrik() { if (!ctx) return; const t = ctx.currentTime; for (const [f, d] of [[392, 0], [554, 0], [740, 0.02]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + d); o.frequency.exponentialRampToValueAtTime(f * 1.12, t + d + 0.25); g.gain.setValueAtTime(0.12, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.42); o.connect(filter('lowpass', 2400, 0.8)).connect(g).connect(master); o.start(t + d); o.stop(t + d + 0.45); } }
// ---------- voetbal: gemaakt met ruis en tonen, zonder bestanden ----------
let ruis, zaal;
const ruisbron = () => { if (!ruis) { ruis = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = ruis; s.loop = true; return s; };
const filter = (type, f, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
export function trap(k = 0.6) { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(170 + k * 60, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); g.gain.setValueAtTime(0.9 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17); o.connect(g).connect(master); o.start(t); o.stop(t + 0.18); const s = ruisbron(), h = ctx.createGain(); h.gain.setValueAtTime(0.35 * k, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(filter('lowpass', 2600, 0.6)).connect(h).connect(master); s.start(t, Math.random()); s.stop(t + 0.06); }
export function fluit(n = 1) { if (!ctx) return; for (let i = 0; i < n; i++) { const t = ctx.currentTime + i * 0.34, d = i === n - 1 ? 0.5 : 0.2, g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 34; lg.gain.value = 130; l.connect(lg); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.02); g.gain.setValueAtTime(0.13, t + d - 0.05); g.gain.linearRampToValueAtTime(0, t + d); for (const f of [2350, 2820]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d); } g.connect(master); l.start(t); l.stop(t + d); } }
export function paal() { if (!ctx) return; const t = ctx.currentTime; for (const [f, v] of [[523, 0.4], [1180, 0.22], [2140, 0.12]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g).connect(master); o.start(t); o.stop(t + 0.72); } }
export function net() { if (!ctx) return; const t = ctx.currentTime, s = ruisbron(), g = ctx.createGain(), f = filter('bandpass', 3400, 0.8); f.frequency.exponentialRampToValueAtTime(900, t + 0.35); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.42); }
// juichen: ruis door een paar 'stemmen', met een golf erin
export function juich(v = 1, d = 2) { if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.55, t + 0.18); g.gain.setTargetAtTime(0, t + d * 0.45, d * 0.28); g.connect(master); for (const [f, q, w] of [[620, 2.2, 5], [1050, 2.6, 6.3], [1700, 3, 7.7]]) { const s = ruisbron(), b = filter('bandpass', f, q), l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = w; lg.gain.value = f * 0.12; l.connect(lg).connect(b.frequency); s.connect(b).connect(g); s.start(t, Math.random()); s.stop(t + d * 1.7); l.start(t); l.stop(t + d * 1.7); } }
// het geroezemoes van de tribune
export function publiek(v) { if (!ctx) return; if (!zaal) { if (!v) return; const s = ruisbron(), g = ctx.createGain(); g.gain.value = 0; s.connect(filter('bandpass', 560, 0.9)).connect(g).connect(master); s.start(); zaal = g; } zaal.gain.setTargetAtTime(v, ctx.currentTime, 0.25); }
