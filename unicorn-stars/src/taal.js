// Talen: je hoort of leest een woord of zin en rijdt door de poort met het juiste plaatje of de juiste vertaling.
// Elk woord komt twee keer: eerst horen en het plaatje kiezen ('hoor'), daarna zelf het woord in de nieuwe taal kiezen ('zeg').
// Wie nog niet kan lezen, kiest 'plaatjes' en krijgt enkel de eerste soort.
import { LEN, inZone } from './track.js';
import { poorten, paneelPlaat, hussel, BAAN } from './tafels.js';
import { THEMAS, WIE, zonder } from './woorden.js';
export { THEMAS };
export const TALEN = ['Nederlands', 'English', 'Español'], KORT = ['NL', 'EN', 'ES'], KLEUR = ['#0fa79c', '#7a4be0', '#e0742a'];
const AANTAL = 5, kies = l => l[Math.floor(Math.random() * l.length)];
const zelfde = (a, b) => zonder(a).toLowerCase() === zonder(b).toLowerCase();
// Woorden die in beide talen gelijk zijn, leren je niets nieuws.
export const items = (th, ken, leer) => th.l.filter(w => !zelfde(w.t[ken], w.t[leer]));
export const graad = (kennis, leer, th, id) => kennis[leer]?.[`${th.id}:${id}`] || 0;
export const voortgang = (th, ken, leer, kennis) => { const l = items(th, ken, leer); return l.reduce((s, w) => s + Math.min(3, graad(kennis, leer, th, w.id)), 0) / (3 * l.length); };
const zin = (wie, doet) => ({ id: doet.id, wie, t: wie.t.map((a, i) => `${a} ${doet.t[i]}`), beeld: wie.beeld + doet.beeld });
// Drie verschillende antwoorden. Bij zinnen lijken ze op elkaar: zelfde dier of zelfde actie, zodat je naar de hele zin moet luisteren.
export function opties(th, w, ken, leer) {
  if (th.bouw) { const doet = th.l.find(d => d.id === w.id), ander = kies(th.l.filter(d => d !== doet)), wie = kies(WIE.filter(k => k !== w.wie)); return hussel([w, zin(w.wie, ander), zin(wie, Math.random() < 0.5 ? doet : ander)]); }
  return hussel([w, ...hussel(items(th, ken, leer).filter(k => k !== w && k.groep === w.groep)).slice(0, 2)]);
}
// Vijf woorden: wat je nog niet of nog niet goed kent eerst, met af en toe een bekende ertussen.
export function kiesVragen(th, o) {
  const pot = items(th, o.ken, o.leer).map(w => [Math.min(3, graad(o.kennis, o.leer, th, w.id)) + Math.random() * 1.7, w]).sort((a, b) => a[0] - b[0]).slice(0, AANTAL).map(p => p[1]), l = hussel(pot).map(w => th.bouw ? zin(kies(WIE), w) : w);
  const een = l.map(w => ({ w, soort: 'hoor', nieuw: !graad(o.kennis, o.leer, th, w.id), fout: 0 })), twee = l.map(w => ({ w: th.bouw ? zin(kies(WIE), th.l.find(d => d.id === w.id)) : w, soort: o.lezen ? 'zeg' : 'hoor', fout: 0, tweede: true }));
  return [een[0], een[1], twee[0], een[2], twee[1], een[3], twee[2], een[4], twee[3], twee[4]];
}

export class Taalspel {
  // klaarzetten(platen, woorden): alles voor deze ronde staat klaar voor je vertrekt
  // bij: { kaart({ beeld, ken, leer, stil, soort }), keuze(opties | null, juist), zeg(tekst), hoorbaar(), ster(n), goed(vraag, meteen), fout(vraag), klaar(meteen, lastig) }
  constructor(scene, bij) { this.bij = bij; this.sets = [poorten(scene), poorten(scene)]; this.w = 0; this.aan = false; this.platen = new Map(); }
  plaat(v) { const k = v.beeld || v.tekst; let p = this.platen.get(k); if (!p) this.platen.set(k, p = paneelPlaat(v)); this.nodig.add(k); return p; }
  begin(o) { this.o = o; this.th = THEMAS.find(t => t.id === o.thema) || THEMAS[0]; this.rij = kiesVragen(this.th, o); this.nodig = new Set(); const woorden = new Set(), nieuw = [];
    for (const q of this.rij) { q.op = opties(this.th, q.w, o.ken, o.leer); woorden.add(q.w.t[o.leer]); for (const w of q.op) { const had = this.platen.size, p = this.plaat(this.deur(q, w)); if (this.platen.size > had) nieuw.push(p); if (q.soort === 'zeg') woorden.add(w.t[o.leer]); } } for (const [k, p] of this.platen) if (!this.nodig.has(k)) { p.dispose(); this.platen.delete(k); }
    this.bij.klaarzetten(nieuw, [...woorden]); this.aantal = this.rij.length; this.sterren = this.meteen = 0; this.lastig = new Map(); this.wacht = 0.4; this.leert = null; this.nu = null; this.aan = true; this.sets.forEach(p => { p.g.visible = false; }); this.bij.kaart(null); this.bij.keuze(null); this.bij.ster(0); }
  stop() { this.aan = false; this.nu = this.leert = null; this.sets.forEach(p => { p.g.visible = false; }); this.bij.kaart(null); this.bij.keuze(null); }
  tekst(w) { return { ken: w.t[this.o.ken], leer: w.t[this.o.leer] }; }
  spreek() { const q = this.nu || this.leert; if (q && (q.soort === 'hoor' || this.leert)) this.bij.zeg(this.tekst(q.w).leer); }   // nog eens luisteren
  volgende(s, v) {
    const q = this.rij[0];
    // een nieuw woord stelt zich eerst voor: plaatje, betekenis en klank samen
    if (q.nieuw && !q.gezien) { q.gezien = true; this.leert = q; this.bij.kaart({ beeld: q.w.beeld, ...this.tekst(q.w), soort: 'nieuw' }); this.bij.zeg(this.tekst(q.w).leer); this.wacht = this.th.zin ? 3.4 : 2.6; return; }
    this.leert = null; this.rij.shift(); this.nu = q; const t = this.tekst(q.w), plaat = q.soort === 'hoor'; if (q.fout) q.op = hussel(q.op);
    let z = s + Math.max(46, v * ((plaat ? 4.4 : 5.4) + (this.th.zin ? 1.1 : 0) + Math.min(2, q.fout) * 0.7)); const k = inZone(z, 12, 12); if (k) z += k.b + 14 - ((z % LEN) + LEN) % LEN;
    this.w ^= 1; const p = this.sets[this.w]; q.poort = p; p.zet(z, q.op.map(w => ({ plaat: this.plaat(this.deur(q, w)) })), KLEUR);
    // een plaatje kiezen: het woord staat erbij, tot je het goed kent of al een keer zag. Dan is het alleen luisteren.
    this.bij.kaart(plaat ? { leer: t.leer, stil: this.bij.hoorbaar() && !q.fout && (q.tweede || graad(this.o.kennis, this.o.leer, this.th, q.w.id) >= 2), soort: 'hoor' } : { beeld: q.w.beeld, ken: t.ken, hulp: q.fout > 1 ? t.leer : '', soort: 'zeg' });
    this.bij.keuze(plaat ? null : q.op.map(w => this.tekst(w).leer)); if (plaat) this.bij.zeg(t.leer);
  }
  deur(q, w) { return q.soort === 'hoor' ? { beeld: w.beeld } : { tekst: this.tekst(w).leer }; }
  stap(dt, s, d, v) {
    this.sets.forEach(p => p.tik(dt)); if (!this.aan) return; if (!this.nu) { if ((this.wacht -= dt) <= 0) this.volgende(s, v); return; }
    const q = this.nu, p = q.poort; if (s < p.s) return; const i = d < -BAAN / 2 ? 0 : d > BAAN / 2 ? 2 : 1, goed = q.op.indexOf(q.w), juist = i === goed, t = this.tekst(q.w), sleutel = `${this.th.id}:${q.w.id}`, kn = this.o.kennis[this.o.leer] ||= {}, zin = this.th.zin ? 0.9 : 0;
    this.nu = null; p.toon(goed); this.bij.keuze(q.soort === 'zeg' ? q.op.map(w => this.tekst(w).leer) : null, goed); this.bij.kaart({ beeld: q.w.beeld, ...t, soort: juist ? 'juist' : 'fout' });
    if (juist) {
      const eerste = !q.fout; this.sterren++; if (eerste) { this.meteen++; if (q.tweede) kn[sleutel] = Math.min(3, (kn[sleutel] || 0) + 1); } this.wacht = 1.5 + zin; this.bij.ster(this.sterren); this.bij.goed(q, eerste); this.bij.zeg(t.leer);
      if (!this.rij.length) { this.aan = false; this.bij.klaar(this.meteen, [...this.lastig.values()]); }
    } else { q.fout++; kn[sleutel] = Math.max(0, (kn[sleutel] || 0) - 1); this.lastig.set(q.w.id, `${t.leer} = ${t.ken}`); this.wacht = 2.8 + zin; this.rij.splice(Math.min(2, this.rij.length), 0, q); this.bij.fout(q); this.bij.zeg(t.leer); }
  }
}
