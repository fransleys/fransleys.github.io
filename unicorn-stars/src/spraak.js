// Uitspraak van alle woorden en zinnen: kleine geluidsbestanden in audio/taal, gemaakt met vrije stemmen (zie LEESMIJ.md).
// Voor een ronde begint, staan de woorden van die ronde al klaar. Zo hapert er niets op het moment dat je ze hoort.
import { laadStem, speelStem, stilStem } from './audio.js';
const MAP = ['nl', 'en', 'es'], klanken = new Map(); let aan = true, beurt = 0;
const naam = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const haal = (tekst, t) => { const k = MAP[t] + '/' + naam(tekst); let p = klanken.get(k); if (!p) { p = laadStem(`audio/taal/${k}.mp3`).then(b => { p.b = b; return b; }); klanken.set(k, p); p.catch(() => klanken.delete(k)); } return p; };
export const zetAan = v => { aan = v; if (!v) stil(); };
export const kan = () => aan;
export function stil() { beurt++; stilStem(); }
// klaarzetten, vier tegelijk; wat niet meer nodig is, gaat uit het geheugen
export async function klaarzetten(teksten, t) { const houd = new Set(teksten.map(w => MAP[t] + '/' + naam(w))); for (const k of klanken.keys()) if (!houd.has(k)) klanken.delete(k); const l = [...teksten]; await Promise.all([0, 1, 2, 3].map(async () => { while (l.length) { try { await haal(l.shift(), t); } catch { /* dan zonder klank */ } } })); }
export function zeg(tekst, t) { if (!aan) return; const nr = ++beurt, p = haal(tekst, t), nu = performance.now(); if (p.b) { speelStem(p.b); return; } p.then(b => { if (nr === beurt && performance.now() - nu < 1500) speelStem(b); }).catch(() => {}); }
export const stand = () => [...klanken].map(([k, p]) => k + (p.b ? '' : '?'));
