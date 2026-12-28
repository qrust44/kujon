// Společné: stav, texty, dialog, ukládání.
import { tr, live, getLang } from './i18n.js';
import * as store from './store.js';
export const NAME = 'Kujon', VERSION = '2.3.1', STATE = '';
export const app = { S: null, rev: 0, run: null, wiz: null, proc: null, render: () => { } };
export const $ = s => document.querySelector(s);
export const render = () => app.render(), find = id => app.S.subjects.find(s => s.id === id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// V angličtině stačí jednotné a množné číslo, to druhé je přeložené z tvaru pro pět a víc.
export const pl = (n, a, b, c) => `${n} ${n === 1 ? tr(a) : getLang() === 'cs' && n > 1 && n < 5 ? b : tr(c)}`;
export const cards = n => pl(n, 'kartička', 'kartičky', 'kartiček');
export const KIND = live(() => ({ term: tr('Pojem'), card: tr('Otázka'), cloze: tr('Doplň'), open: tr('Vysvětli vlastními slovy'), pic: tr('Obrázek') }));
export const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>');
export const rich = a => { let h = '', ul = false; for (const l of a.split('\n').filter(x => x.trim())) { const m = l.match(/^\s*[-*•]\s+(.*)/); if (m) { h += (ul ? '' : '<ul>') + `<li>${fmt(m[1])}</li>`; ul = true; } else { h += (ul ? '</ul>' : '') + `<p>${fmt(l)}</p>`; ul = false; } } return h + (ul ? '</ul>' : ''); };
let tt, ok = true;
const ICON = { next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', undo: 'M9 5L4 10l5 5M4 10h10a5.500 5.500 0 010 11h-3', edit: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', plus: 'M12 5v14M5 12h14', sound: 'M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01', star: 'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z' };
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
export const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 4200); };
export async function save() { app.rev++; const r = await store.save(app.S); if (!r && ok) toast(tr('Prohlížeč nedovolil uložit data. Udělej si zálohu.')); ok = r; }
export function go(v) { if (location.hash === '#' + v) render(); else location.hash = v; }
export function dialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
export async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); }
  catch { dialog(`<div class="gap"><h2>${tr('Zkopíruj si text')}</h2><textarea id="cp" readonly rows="10"></textarea><button class="btn" data-a="close">${tr('Zavřít')}</button></div>`); $('#cp').value = text; $('#cp').select(); }
}
