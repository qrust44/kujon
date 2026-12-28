// Série: kolik dní za sebou ses učil (aspoň jedna hotová věc v kterémkoli předmětu) a nálepky za ni.
// Dnešek, kdy ses ještě neučil, sérii nepřeruší: počítá se od včerejška. Nic se neukládá navíc,
// všechno se spočítá z toho, co je hotové (s.did).
import { tr, live } from './i18n.js';
import * as C from './core.js';
import { app, pl } from './ui.js';

export const STICKERS = live(() => [[3, tr('Rozjezd')], [7, tr('Celý týden')], [14, tr('Dva týdny')], [30, tr('Měsíc v kuse')], [60, tr('Dva měsíce')], [100, tr('Stovka')]]);
const learnt = d => app.S.subjects.some(s => s.did[d]?.length);
export function streak() {
  let d = C.today(), n = 0; if (!learnt(d)) d = C.addDays(d, -1);
  while (n < 5000 && learnt(d)) { n++; d = C.addDays(d, -1); }
  return n;
}
export function best() {
  const ks = [...new Set(app.S.subjects.flatMap(s => Object.keys(s.did).filter(k => s.did[k]?.length)))].sort();
  let b = 0, run = 0, prev = null;
  for (const k of ks) { run = prev && C.addDays(prev, 1) === k ? run + 1 : 1; b = Math.max(b, run); prev = k; }
  return b;
}
// Na přehledu: série, nálepky (získané barevně) a kolik zbývá do další.
export function view() {
  const n = streak(), top = Math.max(n, best()), today = learnt(C.today()), next = STICKERS.find(([d]) => d > n);
  if (!top) return '';
  return `<section class="streak" aria-label="${tr('Série')}"><div class="sk"><b>${n}</b><span>${n ? pl(n, 'den', 'dny', 'dní').split(' ')[1] : tr('dní')}</span></div><div class="sm2"><b>${n ? tr('V řadě') : tr('Série začne znovu')}</b><small>${today || !n ? '' : tr('Dnes se ještě uč, ať série nespadne.') + ' '}${next ? tr('Do nálepky {0}: {1}', next[1], pl(next[0] - n, 'den', 'dny', 'dní')) : tr('Máš všechny nálepky.')}</small></div>
    <ul class="stk">${STICKERS.map(([d, name]) => `<li class="${top >= d ? 'on' : ''}" title="${name}"><i>${d}</i><span class="vh">${name}${top >= d ? '' : ', ' + tr('zatím ne')}</span></li>`).join('')}</ul></section>`;
}
// Po první hotové věci dne: když série právě dosáhla nálepky, řekne to.
export function earned(before) {
  const n = streak(); if (n === before) return null;
  const s = STICKERS.find(([d]) => d === n); return s ? s[1] : null;
}
