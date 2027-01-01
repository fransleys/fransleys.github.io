// Bestanden ophalen: hooguit 5 tegelijk, en bij een hapering tot 4 keer opnieuw.
import * as T from 'three';
let bezig = 0, klaar = 0, totaal = 0, melden = () => {};
const rij = [], wacht = ms => new Promise(r => setTimeout(r, ms));
export const opVoortgang = f => { melden = f; };
const beurt = () => bezig < 5 ? (bezig++, Promise.resolve()) : new Promise(r => rij.push(r));
const vrij = () => { const n = rij.shift(); if (n) n(); else bezig--; };
async function haal(naam, probeer) {
  totaal++; await beurt();
  try {
    for (let i = 0; ; i++) {
      try { const r = await probeer(); melden(++klaar, totaal); return r; }
      catch (e) { if (i >= 3) throw new Error(`${naam}: ${e?.message || 'niet geladen'}`); await wacht([400, 1200, 3000][i]); }
    }
  } finally { vrij(); }
}
// live krijgt elk bestand een versienummer mee, zodat een toestel nooit een oud model bij een nieuw spel gebruikt
const versie = u => { const v = globalThis.VERSIES?.[u]; return v ? `${u}?v=${v}` : u; };
export const haalBuffer = u => haal(u, async () => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
  try { const r = await fetch(versie(u), { signal: stop.signal }); if (!r.ok) throw new Error(`fout ${r.status}`); return await r.arrayBuffer(); } finally { clearTimeout(t); }
});
export const haalTextuur = u => haal(u, () => new Promise((ok, no) => new T.TextureLoader().load(versie(u), ok, undefined, () => no(new Error('beeld niet geladen')))));
// Eerst de mooiste instelling, daarna zuiniger voor toestellen die dat niet aankunnen.
export function maakRenderer(canvas) {
  let fout;
  for (const o of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }]) { try { return new T.WebGLRenderer({ canvas, ...o }); } catch (e) { fout = e; } }
  throw new Error(`3D start niet: ${fout?.message || 'WebGL ontbreekt'}`);
}
