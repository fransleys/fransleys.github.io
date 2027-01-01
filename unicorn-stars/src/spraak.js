// Uitspraak met de stemmen die al op het toestel staan: geen bestanden, geen internet nodig, gratis.
const TAAL = [['nl-BE', 'nl-NL', 'nl'], ['en-GB', 'en-US', 'en'], ['es-ES', 'es-MX', 'es']];
// Op een Mac of iPad zitten ook grapstemmen; die lezen te raar voor om van te leren.
const RAAR = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley/i, FIJN = /samantha|daniel|kate|serena|m[oó]nica|paulina|marisol|ellen|xander|claire|google|natural|enhanced|premium|verbeterd/i;
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; let stemmen = [], nu = null, aan = true;
const haal = () => { try { stemmen = S ? S.getVoices() : []; } catch { stemmen = []; } }; haal(); try { S?.addEventListener?.('voiceschanged', haal); } catch { /* oudere browser */ }
const code = v => v.lang.replace('_', '-');
function stem(t) { if (!stemmen.length) haal(); const punt = v => TAAL[t].findIndex(c => code(v).startsWith(c)) * 4 + (FIJN.test(v.name) ? 0 : 2) + (v.localService ? 0 : 1); return stemmen.filter(v => code(v).startsWith(TAAL[t][2]) && !RAAR.test(v.name)).sort((a, b) => punt(a) - punt(b))[0] || null; }
export const zetAan = v => { aan = v; if (!v) stil(); };
export const kan = t => aan && !!stem(t);
export function stil() { nu = null; try { S?.cancel(); } catch { /* */ } }
// zeg: meteen uitspreken; wat nog bezig was, stopt. klaar wordt altijd één keer geroepen.
export function zeg(tekst, t, klaar = () => {}) {
  const v = aan && S ? stem(t) : null; if (!v) { klaar(); return false; }
  try {
    if (S.speaking || S.pending) S.cancel(); const u = new SpeechSynthesisUtterance(tekst.replace(/[¡¿]/g, '')); let gedaan = false; const af = () => { if (gedaan) return; gedaan = true; if (nu === u) nu = null; klaar(); };
    u.voice = v; u.lang = code(v); u.rate = 0.82; u.pitch = 1.05; u.onend = u.onerror = af; setTimeout(af, 6000); nu = u; S.speak(u); return true;
  } catch { klaar(); return false; }
}
export const stemInfo = () => TAAL.map((_, t) => stem(t)?.name || '');
