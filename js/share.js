// Jediné místo, odkud může něco odejít na server: zápisky, u kterých to člověk zaškrtl, a hodnocení, které sám odeslal.
import { VERSION } from './ui.js';
import { getLang } from './i18n.js';
const API = self.KUJON_API || (location.hostname === 'kujon.hrot.org' ? 'https://kujon-notes.hrot.workers.dev' : '');
export const on = () => !!API && !window.claude;
// Maily, telefony a rodná čísla se zahodí ještě v prohlížeči.
export const scrub = t => t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[…]').replace(/(?<!\d)\d{6}\s?\/\s?\d{3,4}(?!\d)/g, '[…]').replace(/(?<![\d.,])(?:\+|00)\d{1,3}(?:[ -]?\d{2,4}){3,4}(?!\d)|(?<![\d.,])[67]\d{2}[ -]?\d{3}[ -]?\d{3}(?!\d|[.,]\d)/g, '[…]');
async function post(path, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
  try { const r = await fetch(API + path, { method: 'POST', body: JSON.stringify(body), signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); }
}
const base = s => ({ lang: getLang(), level: s.level, v: VERSION });
export const sendNotes = async (s, m) => { const r = await post('/v1/notes', { ...base(s), subject: scrub(s.name), kind: (m.name.match(/\.([a-z]{2,8})$/i)?.[1] || 'text').toLowerCase(), text: scrub(m.text).slice(0, 300000) }); return r?.id ? { id: r.id, key: r.key } : null; };
export const dropNotes = sent => post('/v1/notes/del', sent);
export const sendFeedback = (s, f) => post('/v1/feedback', { ...base(s), ...f, comment: scrub(f.comment || '') });
