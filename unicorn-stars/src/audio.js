const names = ['race', 'menu', 'gallop', 'crystal', 'jump', 'power', 'bump', 'boost', 'win', 'box', 'level'], stem = { correct: [4, 4, 4, 4, 2, 2, 2, 1], retry: [0, 4, 4, 0, 2, 2, 0, 1] };
for (const k in stem) for (let i = 1; i <= 8; i++) names.push(`papa/${k}-0${i}`);
let ctx, master, music, gallop, track = '', want = '', on = true;
const buf = {};
export function unlock() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ctx = new C(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
  ctx.resume().catch(() => {});
  for (const n of names) fetch(`audio/${n}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; if (n === want) playMusic(n); }).catch(() => {});
  if (want) playMusic(want);
}
export function setOn(v) { on = v; if (master) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05); }
export function play(n, vol = 0.7, rate = 1) {
  if (!ctx || !buf[n]) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start();
}
// Papa zegt iets (de opnames uit Letterhelden); de muziek gaat dan even stiller.
let praat = 0;
export function papa(soort, nr) {
  if (!ctx || ctx.currentTime < praat) return; const w = stem[soort]; if (!nr) { let r = Math.random() * w.reduce((a, b) => a + b, 0); nr = w.findIndex(x => (r -= x) <= 0) + 1 || 1; }
  const b = buf[`papa/${soort}-0${nr}`]; if (!b) return; praat = ctx.currentTime + b.duration + 0.2; play(`papa/${soort}-0${nr}`, 1.25);
  if (music) { const g = music.g.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0.12, ctx.currentTime, 0.05); g.setTargetAtTime(track === 'race' ? 0.42 : 0.35, praat, 0.3); }
}
// Liedjes die maar soms nodig zijn, worden pas opgehaald als ze moeten spelen. Lukt dat niet, dan klinkt het gewone lied.
const bezig = {};
function haal(n) { if (bezig[n] || names.includes(n)) return; bezig[n] = 1; fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; if (want === n) playMusic(n); }).catch(() => { bezig[n] = 0; if (want === n) playMusic('menu'); }); }
export function playMusic(n) {
  want = n;
  if (!ctx || track === n) return; if (!buf[n]) { haal(n); return; }
  if (music) { const m = music; m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25); m.s.stop(ctx.currentTime + 1.5); }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.loop = true;
  g.gain.value = 0; g.gain.setTargetAtTime(n === 'race' ? 0.42 : 0.35, ctx.currentTime, 0.3); s.connect(g).connect(master); s.start();
  music = { s, g }; track = n;
}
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
