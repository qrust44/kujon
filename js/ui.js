// Společné: stav, texty, dialog, ukládání.
import * as store from './store.js';
export const NAME = 'Kujon', VERSION = '0.5.0', STATE = 'V přípravě';
export const app = { S: null, run: null, wiz: null, proc: null, render: () => { } };
export const $ = s => document.querySelector(s);
export const render = () => app.render(), find = id => app.S.subjects.find(s => s.id === id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pl = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
export const cards = n => pl(n, 'kartička', 'kartičky', 'kartiček');
export const KIND = { term: 'Pojem', card: 'Otázka', cloze: 'Doplň', open: 'Vysvětli vlastními slovy' };
export const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>');
export const rich = a => { let h = '', ul = false; for (const l of a.split('\n').filter(x => x.trim())) { const m = l.match(/^\s*[-*•]\s+(.*)/); if (m) { h += (ul ? '' : '<ul>') + `<li>${fmt(m[1])}</li>`; ul = true; } else { h += (ul ? '</ul>' : '') + `<p>${fmt(l)}</p>`; ul = false; } } return h + (ul ? '</ul>' : ''); };
let tt, ok = true;
export const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 4200); };
export async function save() { const r = await store.save(app.S); if (!r && ok) toast('Prohlížeč nedovolil uložit data. Udělej si zálohu.'); ok = r; }
export function go(v) { if (location.hash === '#' + v) render(); else location.hash = v; }
export function dialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
export async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { dialog('<div class="gap"><h2>Zkopíruj si text</h2><textarea id="cp" readonly rows="10"></textarea><button class="btn" data-a="close">Zavřít</button></div>'); $('#cp').value = text; $('#cp').select(); }
}
