// Školní potřeby, ze kterých je Kujon složený: sešit se štítkem, zvýrazňovač, tužka, kroužek od ruky.
import { tr, live } from './i18n.js';
import { esc } from './ui.js';
// Obaly sešitů. Číslo je uložené u předmětu (s.c), vzhled je v app.css pod .c0 až .c4.
export const COVERS = live(() => [tr('fialový'), tr('žlutý'), tr('růžový'), tr('tmavý'), tr('bílý')]);
// Volný obal pro nový předmět: první, který ještě nikdo nemá, jinak nejméně používaný.
export const freeCover = l => COVERS.map((_, i) => [l.filter(s => s.c === i).length, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
// Kolik toho umíš: tah zvýrazňovačem po lince.
export const mark = x => `<span class="mark"><i style="width:${Math.max(0, Math.min(1, x)) * 100}%"></i></span>`;
export const label = (name, rows, h = 'h3') => `<div class="lab"><${h}>${name ? esc(name) : '<span class="blank"></span>'}</${h}>${rows.map(([k, v]) => `<p><span>${k}</span><b>${v || '<span class="blank"></span>'}</b></p>`).join('')}</div>`;
// Kroužek kolem dne zkoušky, jako propiskou v kalendáři.
export const ring = '<svg class="ring" viewBox="0 0 60 60" preserveAspectRatio="none" aria-hidden="true"><path d="M44 9C27 1 6 10 5 30s14 26 29 24 23-14 20-29S34 4 15 11"/></svg>';
export const pencil = (i, name, attrs) => `<button class="pencil k${i % 4}" ${attrs}><span>${name}</span></button>`;
const NAV = { zkousky: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', predmety: 'M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2zM9 3v18M12 8h4', penal: 'M4 20l1.500-5.500L16 4l4 4L9.500 18.500zM13.500 6.500l4 4', kalendar: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', data: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5' };
export const nav = on => [['zkousky', tr('Dnes')], ['predmety', tr('Předměty')], ['penal', tr('Učit se')], ['kalendar', tr('Kalendář')], ['data', tr('Nastavení')]].map(([k, n]) => `<a href="#${k}" data-a="tab"${on === k ? ' aria-current="page"' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV[k]}"/></svg><span>${n}</span></a>`).join('');
