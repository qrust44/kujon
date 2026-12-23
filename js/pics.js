// Obrázky se zakrytými popisky. Každé zakryté místo je jedna kartička.
import { tr } from './i18n.js';
import * as C from './core.js';
import { app, $, esc, pl, cards, save, render, toast, go, dialog, icon } from './ui.js';
let ed = null, moved = false; // ed: { id, draft: { box, id? } }
const cur = () => app.cur(), of = (s, id) => s.cards.filter(c => c.kind === 'pic' && c.p === id);
const lim = x => Math.min(1, Math.max(0, x)), pos = b => `left:${b[0] * 100}%;top:${b[1] * 100}%;width:${b[2] * 100}%;height:${b[3] * 100}%`;
const frame = (p, inner, extra = '', vh = 56) => `<div class="pic" ${extra} style="width:min(100%,calc(${vh}vh*${(p.w / p.h).toFixed(4)}));aspect-ratio:${p.w}/${p.h}"><img src="${p.src}" alt="${esc(p.name)}" draggable="false">${inner}</div>`;
export const close = () => { ed = null; };
// Při učení jsou zakrytá všechna místa, aby ostatní popisky neradily.
export function show(s, c, open) {
  const p = s.pics.find(x => x.id === c.p); if (!p) return '';
  return frame(p, of(s, p.id).map(x => `<span class="bx${x.id === c.id ? open ? ' got' : ' ask' : ''}" style="${pos(x.box)}">${x.id === c.id ? open ? `<b>${esc(x.a)}</b>` : '?' : ''}</span>`).join(''));
}
export const full = (s, id) => { const p = s.pics.find(x => x.id === id); return p ? frame(p, '') : ''; };
export function view(s) {
  const p = ed && s.pics.find(x => x.id === ed.id);
  if (!p) return `<div class="row between"><h2>${tr('Obrázky s popisky')}</h2></div><p>${tr('Schéma, mapa nebo řez z učebnice. Zakryješ popisky a pak je hádáš.')}</p>${s.pics.length ? `<div class="modes">${s.pics.map(x => `<button class="mode on thumb" data-a="picopen" data-id="${x.id}"><img src="${x.src}" alt=""><b>${esc(x.name)}</b><span class="mut sm">${of(s, x.id).length ? cards(of(s, x.id).length) : tr('zatím nic zakrytého')}</span></button>`).join('')}</div>` : ''}<div class="drop"><label for="picfile">${icon('image')}<b>${tr('Přidat obrázek')}</b><span>${tr('Vyber ho, vyfoť, nebo ho sem vlož ze schránky.')}</span></label><input id="picfile" class="hid" type="file" accept="image/*"></div>`;
  const d = ed.draft, l = of(s, p.id);
  return `<div class="row between nowrap"><button class="txt" data-a="picback">${tr('← Všechny obrázky')}</button><button class="icb" data-a="picdel" aria-label="${tr('Smazat obrázek')}" title="${tr('Smazat obrázek')}">${icon('trash')}</button></div><label class="f"><span>${tr('Název')}</span><input type="text" id="picname" maxlength="90" value="${esc(p.name)}"></label>
<p>${tr('Přejeď přes popisek, ať ho zakryju, a napiš, co pod ním je. Hotové políčko můžeš přetáhnout nebo ťuknutím upravit.')}</p>
${frame(p, l.map(c => `<button class="bx${d?.id === c.id ? ' ask' : ''}" id="x-${c.id}" data-a="picbox" data-id="${c.id}" style="${pos(c.box)}" aria-label="${tr('Upravit políčko: {0}. Šipkami posuneš, se Shiftem změníš velikost.', esc(c.a))}"><b>${esc(c.a)}</b></button>`).join('') + (d && !d.id ? `<span class="bx ask" style="${pos(d.box)}">?</span>` : '') + '<span class="bx ask" id="live" hidden></span>', 'id="cv"', 60)}
${d ? `<form data-f="pic" class="sheet gap"><label class="f"><span>${tr('Co je pod otazníkem?')}</span><input type="text" id="piclabel" maxlength="200" autocomplete="off" enterkeyhint="done" value="${esc(d.id ? l.find(c => c.id === d.id)?.a : '')}"></label><div class="row"><button class="btn">${tr('Uložit')}</button><button type="button" class="txt" data-a="piccancel">${tr('Zrušit')}</button>${d.id ? `<button type="button" class="txt" data-a="picunbox">${tr('Smazat políčko')}</button>` : ''}</div></form>`
    : `<div class="row"><button class="btn" data-a="picback">${tr('Hotovo')}</button><button class="btn line" data-a="picadd">${tr('Přidat políčko')}</button><span>${l.length ? cards(l.length) : tr('Zatím nic zakrytého.')}</span></div>`}`;
}
const label = () => { render(); $('#piclabel')?.focus(); };
export const act = {
  picopen: b => { ed = { id: b.dataset.id }; render(); scrollTo(0, 0); }, picback: () => { ed = null; render(); }, piccancel: () => { ed.draft = null; render(); },
  picadd: () => { ed.draft = { box: [.4, .46, .2, .08] }; label(); },
  picbox: b => { if (moved) { moved = false; return; } ed.draft = { id: b.dataset.id }; label(); },
  picunbox: () => { const s = cur(), id = ed.draft.id; s.cards = s.cards.filter(c => c.id !== id); ed.draft = null; save(); render(); },
  picdel: () => { const n = of(cur(), ed.id).length; dialog(`<div class="gap"><h2>${tr('Smazat obrázek?')}</h2><p>${tr('{0}Nejde to vrátit.', n ? `${tr('A s ním {0}.', cards(n))} ` : '')}</p><div class="row"><button class="btn" data-a="picdel2">${tr('Smazat')}</button><button class="txt" data-a="close">${tr('Nechat')}</button></div></div>`); },
  picdel2: () => { const s = cur(), id = ed.id; s.pics = s.pics.filter(p => p.id !== id); s.cards = s.cards.filter(c => c.p !== id); ed = null; $('#dlg').close(); save(); render(); },
};
export function submit() {
  const s = cur(), a = $('#piclabel').value.trim(), d = ed?.draft; if (!a || !d) return toast(tr('Napiš, co je pod políčkem.'));
  if (d.id) { const c = s.cards.find(c => c.id === d.id); if (c) c.a = a; }
  else s.cards.push({ id: C.uid(), kind: 'pic', p: ed.id, box: d.box, q: tr('Co je pod otazníkem?'), a, topic: s.pics.find(p => p.id === ed.id).name, w: 2 });
  ed.draft = null; save(); document.activeElement?.blur(); render();
}
export function rename(v) { const s = cur(), p = s.pics.find(x => x.id === ed?.id); if (!p || !v.trim()) return; p.name = v.trim(); of(s, p.id).forEach(c => c.topic = p.name); save(); }
// Zmenšený obrázek přímo v datech, ať je součástí zálohy.
export async function add(s, file) {
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close?.();
    let src = c.toDataURL('image/webp', .82); if (!src.startsWith('data:image/webp')) src = c.toDataURL('image/jpeg', .84);
    const p = { id: C.uid(), name: (file.name || '').replace(/\.\w+$/, '').slice(0, 90) || tr('Obrázek {0}', s.pics.length + 1), w: c.width, h: c.height, src };
    s.pics.push(p); ed = { id: p.id }; save(); go(`p-${s.id}-obrazky`);
  } catch { toast(tr('Tenhle obrázek se nepodařilo otevřít. Zkus JPG nebo PNG.')); }
}
/* kreslení a posouvání políček */
let g = null;
const at = e => { const r = $('#cv').getBoundingClientRect(); return [lim((e.clientX - r.left) / r.width), lim((e.clientY - r.top) / r.height)]; };
document.addEventListener('pointerdown', e => {
  moved = false; if (!ed || e.button || !e.target.closest?.('#cv')) return; const b = e.target.closest('.bx[data-id]'), [x, y] = at(e);
  g = { x, y, b, c: b && cur().cards.find(c => c.id === b.dataset.id), id: e.pointerId }; if (!b) e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id || !$('#cv')) return; const [x, y] = at(e);
  if (g.c) { if (!g.box && Math.hypot(x - g.x, y - g.y) < .015) return; const [l, t, w, h] = g.c.box; g.box = [Math.min(1 - w, Math.max(0, l + x - g.x)), Math.min(1 - h, Math.max(0, t + y - g.y)), w, h]; g.b.style.cssText = pos(g.box); }
  else { g.box = [Math.min(x, g.x), Math.min(y, g.y), Math.abs(x - g.x), Math.abs(y - g.y)]; const v = $('#live'); v.hidden = false; v.style.cssText = pos(g.box); }
});
document.addEventListener('pointerup', e => {
  if (!g || e.pointerId !== g.id) return; const { c, box, x, y } = g; g = null; if (!ed || !$('#cv')) return;
  if (c) { // ťuknutí otevře úpravu hned tady: po tažení prstem prohlížeč klik někdy nepošle
    moved = true; setTimeout(() => moved = false, 400); if (box) { c.box = box; save(); } else { ed.draft = { id: c.id }; label(); } return;
  }
  const ok = box && box[2] > .015 && box[3] > .01; ed.draft = { box: ok ? [box[0], box[1], Math.max(.03, box[2]), Math.max(.025, box[3])].map((v, i, b) => i < 2 ? Math.min(v, 1 - b[i + 2]) : v) : [Math.min(.8, Math.max(0, x - .1)), Math.min(.92, Math.max(0, y - .04)), .2, .08] }; label();
});
document.addEventListener('pointercancel', () => { g = null; if ($('#live')) $('#live').hidden = true; });
document.addEventListener('keydown', e => {
  const b = e.target.closest?.('.bx[data-id]'), k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !k) return; e.preventDefault();
  const c = cur().cards.find(c => c.id === b.dataset.id), [l, t, w, h] = c.box, [dx, dy] = k.map(v => v * .01);
  c.box = e.shiftKey ? [l, t, Math.min(1 - l, Math.max(.03, w + dx)), Math.min(1 - t, Math.max(.025, h + dy))] : [Math.min(1 - w, Math.max(0, l + dx)), Math.min(1 - h, Math.max(0, t + dy)), w, h]; b.style.cssText = pos(c.box); save();
});
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f && /-obrazky$/.test(location.hash)) { e.preventDefault(); add(cur(), f); } });
