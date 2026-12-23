// Předčítání hlasem, který má zařízení. Nic se nestahuje.
const S = self.speechSynthesis; let turn = 0, keep = null;
export const can = !!S && 'SpeechSynthesisUtterance' in self;
const voice = lang => { const l = S.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang)); return l.find(v => v.localService) || l[0] || null; };
if (can) S.getVoices(); // některé prohlížeče načtou hlasy až na požádání
export const speaks = lang => can && (!S.getVoices().length || !!voice(lang));
export const plain = (t, lang = 'cs') => String(t).replace(/\*\*|==/g, '').replace(/\[…\]/g, lang === 'en' ? ', something, ' : ', něco, ').replace(/^\s*[-*•]\s+/gm, '').trim();
export function stop() { turn++; if (can) S.cancel(); }
// Po větách: dlouhé texty některé prohlížeče utnou. Vrátí false, když ho něco přerušilo.
export async function say(text, lang = 'cs') {
  if (!can) return false; stop(); const me = turn;
  for (const p of plain(text, lang).split(/\n+|(?<=[.!?;])\s+/).filter(x => /[\p{L}\p{N}]/u.test(x))) {
    await new Promise(ok => { const u = keep = new SpeechSynthesisUtterance(p), v = voice(lang); u.lang = lang === 'en' ? 'en-GB' : 'cs-CZ'; if (v) u.voice = v; u.rate = .95; const t = setTimeout(ok, 5000 + p.length * 160); u.onend = u.onerror = () => { clearTimeout(t); ok(); }; S.speak(u); });
    if (me !== turn) return false;
  }
  return true;
}
