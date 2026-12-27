// Text ze souborů, všechno přímo v prohlížeči: md, txt, pdf, docx, pptx, odt.
// Výsledek je jednoduchý Markdown: nadpisy, tučné pojmy, odrážky a tabulky. Podle nich pak core.js pozná, co je důležité.
import { tr } from './i18n.js';
const lib = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
// Nadpis tečkou nekončí, leda krátký jako „Témata.“ nebo „Cíl předmětu:“.
const endOk = t => { t = t.replace(/^\d+(\.\d+)*\.?\s/, '').trim(); return !/[.,;:!]$/.test(t) || /[.:]$/.test(t) && t.length < 45 && t.split(/\s+/).length < 6; };
const cell = t => t.replace(/\s+/g, ' ').replace(/\|/g, '/').trim(), row = l => `| ${l.map(cell).join(' | ')} |`;
// Úseky [text, tučně] spojí a tučné obalí hvězdičkami. Word trhá slova na kousky, proto se nejdřív slévají sousedé.
export function bold(runs) {
  const l = []; for (const [t, b] of runs) { if (!t) continue; const p = l.at(-1); if (p && (p[1] === !!b || !t.trim())) p[0] += t; else l.push([t, !!b]); }
  return l.map(([t, b]) => { const x = t.trim(); return b && /[\p{L}\p{N}]/u.test(x) ? t.match(/^\s*/)[0] + '**' + x.replace(/\*/g, '') + '**' + t.match(/\s*$/)[0] : t; }).join('').replace(/\*\*(\s*)\*\*/g, '$1');
}
const MARK = /^\s*(?:[•▪●‣◦■□➢➤✓\uE000-\uF8FF·*]|[-–](?=\s)|o(?=\s\S))\s*/u;

/* ---------- PDF: řádky podle polohy, nadpisy podle velikosti a řezu písma ---------- */
async function pdf(buf) {
  const p = await import('../vendor/pdf.js');
  p.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.js', import.meta.url).href;
  const d = await p.getDocument({ data: buf, isEvalSupported: false }).promise, pages = [];
  for (let i = 1; i <= d.numPages; i++) {
    const g = await d.getPage(i), v = g.getViewport({ scale: 1 }), t = await g.getTextContent(), heavy = {};
    // Jména písem („Times-Bold“) zná knihovna až po rozboru stránky.
    if (d.numPages <= 150) try { await g.getOperatorList(); for (const x of t.items) if (x.fontName && !(x.fontName in heavy)) heavy[x.fontName] = g.commonObjs.has(x.fontName) && /bold|black|heavy|semibold|demi|-bd|bx\d|cmbx/i.test(g.commonObjs.get(x.fontName).name || ''); pdfMarks(p, await g.getOperatorList(), await g.getAnnotations(), t.items, v); } catch { }
    pages.push({ w: v.width, h: v.height, l: pdfLines(t.items, heavy) }); g.cleanup();
  }
  // Když je barevná velká část textu, je to jen vzhled dokumentu, ne zvýraznění.
  const L = pages.flatMap(p => p.l), n = L.reduce((a, l) => a + l.t.length, 0), part = k => L.flatMap(l => l.c.flatMap(c => c.runs)).filter(r => r[2]?.[k]).reduce((a, r) => a + r[0].length, 0) / Math.max(1, n);
  const col = part('c') < .3, hl = part('m') < .4, box = L.filter(l => l.box).length < L.length * .4; for (const l of L) { if (!box) l.box = 0; for (const c of l.c) c.runs = c.runs.map(([t, b, k]) => [t, b || col && k?.c || hl && k?.m]); l.b = l.c.every(c => c.runs.every(([t, b]) => b || !/[\p{L}\p{N}]/u.test(t))); }
  return pdfText(pages);
}
// Barva písma, podbarvení, rámečky a zvýrazňovač z prohlížeče PDF. Výsledek se zapíše k úsekům textu.
const vivid = c => { const m = String(c).match(/^#(..)(..)(..)/); if (!m) return false; const [r, g, b] = m.slice(1).map(x => parseInt(x, 16)); return Math.max(r, g, b) - Math.min(r, g, b) > 40; };
function pdfMarks(lib, ops, notes, items, v) {
  const O = lib.OPS, mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  let st = { m: [1, 0, 0, 1, 0, 0], f: '#000000', s: '#000000' }; const stack = [], cols = [], boxes = [], put = (mm, fill, stroke) => { if (!mm || mm.length < 4) return; const [a, b, c, d] = mm, P = [[a, b], [c, b], [a, d], [c, d]].map(([x, y]) => [st.m[0] * x + st.m[2] * y + st.m[4], st.m[1] * x + st.m[3] * y + st.m[5]]), X = P.map(q => q[0]), Y = P.map(q => q[1]); boxes.push({ x: Math.min(...X), X: Math.max(...X), y: Math.min(...Y), Y: Math.max(...Y), fill, stroke, c: st.f }); };
  const FILL = [O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke], STROKE = [O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke]; let path = null;
  ops.fnArray.forEach((f, i) => {
    const a = ops.argsArray[i];
    if (f === O.save) stack.push({ ...st }); else if (f === O.restore) st = stack.pop() || st; else if (f === O.transform) st.m = mul(st.m, a); else if (f === O.paintFormXObjectBegin) { stack.push({ ...st }); if (a?.[0]) st.m = mul(st.m, a[0]); } else if (f === O.paintFormXObjectEnd) st = stack.pop() || st;
    else if (f === O.setFillRGBColor) st.f = typeof a[0] === 'string' ? a[0] : '#' + [...a].slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    else if (f === O.constructPath) { if (typeof a[0] === 'number') put(a[2], FILL.includes(a[0]), STROKE.includes(a[0])); else path = a[2]; }
    else if (path && (FILL.includes(f) || STROKE.includes(f))) { put(path, FILL.includes(f), STROKE.includes(f)); path = null; }
    else if (f === O.showText) for (const g of a[0]) if (g?.unicode?.trim()) for (const ch of g.unicode) cols.push([ch, vivid(st.f)]);
  });
  for (const n of notes) if (['Highlight', 'Underline'].includes(n.subtype)) { const q = n.quadPoints, r = q?.length ? (typeof q[0] === 'number' ? Array.from({ length: q.length / 8 }, (_, k) => [...q.slice(k * 8, k * 8 + 8)]) : q.map(z => z.flatMap(p => [p.x, p.y]))) : [[n.rect[0], n.rect[1], n.rect[2], n.rect[3]]]; for (const z of r) { const X = z.filter((_, k) => !(k % 2)), Y = z.filter((_, k) => k % 2); boxes.push({ x: Math.min(...X), X: Math.max(...X), y: Math.min(...Y), Y: Math.max(...Y), fill: 1, c: '#ffee00' }); } }
  let k = 0; const W = v.width, H = v.height;
  for (const x of items) {
    if (!x.str?.trim()) continue; const from = k; k += [...x.str.replace(/\s/g, '')].length;
    const [, , , , e, f] = x.transform, h = Math.hypot(x.transform[0], x.transform[1]) || 1, cy = f + h * .3, w = x.width, I = boxes.filter(b => b.y < cy && b.Y > cy && b.X - b.x < W * .97 && b.Y - b.y > h * .8);
    // Úzký barevný pruh přes slova je zvýrazňovač, větší obdélník rámeček.
    // Knihovna slévá různě barevná slova do jednoho úseku, proto se rozhoduje po slovech.
    let j = from, at = 0; const len = x.str.length; x.parts = x.str.split(/(\s+)/).filter(Boolean).map(t => {
      const a = e + w * at / len, z = e + w * (at += t.length) / len; if (!t.trim()) return [t]; const n = [...t].length; let on = 0; for (let q = 0; q < n; q++) if (cols[j + q]?.[1]) on++; j += n;
      return [t, { c: on > n * .6, m: I.some(b => b.fill && vivid(b.c) && b.Y - b.y < h * 2 && Math.min(b.X, z) - Math.max(b.x, a) > (z - a) * .5) }];
    });
    x.parts.forEach((p, i) => { if (!p[1]) { const l = x.parts[i - 1]?.[1], r = x.parts[i + 1]?.[1]; p[1] = { c: l?.c && r?.c, m: l?.m && r?.m }; } });
    x.box = I.some(b => b.Y - b.y > h * 1.7 && b.Y - b.y < H * .5 && b.X - b.x > W * .2 && b.x < e && b.X > e + w * .8 && (b.stroke || b.fill && !/^#(?:f[c-f]){3}/i.test(b.c)));
  }
}
function pdfLines(items, heavy) {
  // Úsek: souvislý text na jednom řádku. Velká mezera uvnitř řádku znamená další buňku tabulky.
  const seg = []; let cur = null;
  for (const x of items) {
    const [a, b, , , e, f] = x.transform, h = Math.hypot(a, b) || x.height || 1, up = Math.abs(b) > Math.abs(a); if (up) continue;
    if (x.str && (x.str.trim() || cur)) {
      const near = cur && Math.abs(f - cur.y) < Math.max(cur.h, h) * .45, gap = near ? e - cur.r : 0;
      if (!x.str.trim()) { if (near && x.width < cur.h * .7) { cur.runs.push([' ', 0]); cur.r = Math.max(cur.r, e + x.width); } }
      else {
        if (!cur || !near || gap > h * .9 || gap < -h * 2) seg.push(cur = { x: e, y: f, h, r: e, runs: [] });
        else if (gap > h * .17 && !/\s$/.test(cur.runs.at(-1)?.[0] || '')) cur.runs.push([' ', 0]);
        for (const [t, m] of x.parts || [[x.str]]) cur.runs.push([t.replace(/\u00ad/g, ''), heavy[x.fontName], m]); if (x.box) cur.box = 1; if (x.str.trim().length > 1) cur.h = Math.max(cur.h, h); cur.r = Math.max(cur.r, e + x.width);
      }
    }
    if (x.hasEOL) cur = null;
  }
  // Buňky jednoho řádku tabulky leží v souboru blízko sebe, sloupce stránky daleko.
  const out = [];
  for (const s of seg) {
    s.t = s.runs.map(r => r[0]).join('').trim(); if (!s.t) continue; let m = null;
    for (let k = out.length - 1; k >= Math.max(0, out.length - 4) && !m; k--) if (Math.abs(out[k].y - s.y) < s.h * .35 && out[k].c.every(c => s.x >= c.r - 1 || s.r <= c.x + 1)) m = out[k];
    if (m) { m.c.push(s); m.c.sort((a, b) => a.x - b.x); m.r = Math.max(m.r, s.r); m.x = Math.min(m.x, s.x); m.h = Math.max(m.h, s.h); } else out.push({ y: s.y, h: s.h, x: s.x, r: s.r, c: [s] });
  }
  for (const l of out) while (l.c.length > 1 && (/^([•▪●‣◦■□➢➤·\uE000-\uF8FF–-]|o|\(?[\da-z]{1,3}[.)])$/iu.test(l.c[0].t) || /^\d+(\.\d+)+\.?$/.test(l.c[0].t))) { const [a, b, ...r] = l.c; l.c = [{ ...b, x: a.x, t: a.t + ' ' + b.t, runs: [[a.t + ' ', b.runs[0][1], b.runs[0][2]], ...b.runs] }, ...r]; }
  for (const l of out) { l.t = l.c.map(c => c.t).join(' '); l.box = l.c.every(c => c.box); l.b = l.c.every(c => c.runs.every(([t, b]) => b || !/[\p{L}\p{N}]/u.test(t))); }
  return out;
}
function pdfText(pages) {
  // Záhlaví, zápatí a čísla stránek: stejný text na stejném místě u okraje.
  const sig = l => l.t.replace(/\d+/g, '#').trim(), seen = {}, N = pages.length;
  const edge = (p, l) => l.y > p.h * .9 || l.y < p.h * .1;
  pages.forEach(p => new Set(p.l.filter(l => edge(p, l)).map(sig)).forEach(k => seen[k] = (seen[k] || 0) + 1));
  const size = {}; for (const l of pages.flatMap(p => p.l)) { const k = Math.round(l.h * 2) / 2; size[k] = (size[k] || 0) + l.t.length; }
  const base = +(Object.entries(size).sort((a, b) => b[1] - a[1])[0]?.[0] || 10);
  for (const p of pages) p.l = p.l.filter(l => !(edge(p, l) && l.h < base * .85) && !(edge(p, l) && (N > 1 && seen[sig(l)] >= Math.max(2, N * .4) || /^[-–\s]*(?:(?:strana|str\.|page)\s*)?\d+(?:\s*(?:\/|z|of)\s*\d+)?[-–\s]*$/i.test(l.t))) && !/\.{4,}\s*\d+\s*$|(?:\. ){4,}\d+\s*$/.test(l.t));
  const all = pages.flatMap(p => p.l), big = [...new Set(all.filter(l => l.h > base * 1.09 && l.t.length < 160).map(l => Math.round(l.h * 2) / 2))].sort((a, b) => b - a);
  const out = []; let para = null, tab = null, last = null;
  const endPara = () => { if (para) { const t = (para.box ? '‼ ' : '') + bold(para.runs).replace(/[ \t]+/g, ' ').trim(); if (t) out.push(para.li ? { li: t } : { p: t }); para = null; } };
  const endTab = () => { if (tab) { const w = Math.max(...tab.rows.map(r => r.length)); if (tab.rows.length > 1) tab.rows.forEach(r => out.push({ row: row(Array.from({ length: w }, (_, i) => r[i] || '')) })); else out.push({ p: tab.rows[0].join(' ') }); tab = null; out.push({ gap: 1 }); } };
  for (const [pn, p] of pages.entries()) {
    const over = pages[pn + 1]?.l[0], L = p.l, row1 = L.slice(1).map((l, i) => ({ g: L[i].y - l.y, t: l.c.length > 1 || L[i].c.length > 1 })), near = f => row1.filter(x => f(x) && x.g > base * .9 && x.g < base * 4).map(x => x.g).sort((a, b) => a - b), gaps = near(x => !x.t), some = gaps.length > 3 ? gaps : near(() => 1), low = some.find((g, i) => some[i + 1] - g < .8), step = low && (low < base * 1.95 || gaps.filter(g => Math.abs(g - low) < 1).length > gaps.length * .5) ? low : some[0] < base * 1.95 ? some[0] : base * 1.45;
    // Pravý okraj sloupce: nejdelší řádek poblíž, na stránce s jedním sloupcem aspoň zrcadlo levého okraje.
    const one = L.filter(l => l.c.length === 1), left = Math.min(...L.map(l => l.x)), two = one.filter(l => l.x > p.w * .45).length > one.length * .25, longs = one.filter(l => l.r > p.w * .7).length;
    const right = l => { let m = l.r; for (const o of one) if (Math.abs(o.x - l.x) < 60 && (!two || o.r < p.w * .55 || l.x > p.w * .45)) m = Math.max(m, o.r); return two || longs > 7 ? m : Math.max(m, p.w - left); };
    const edgeL = l => { let m = l.x; for (const o of one) if (Math.abs(o.x - l.x) < 60) m = Math.min(m, o.x); return m; };
    // Vešlo by se první slovo řádku ještě na předchozí? Pak je to nový odstavec, ne pokračování.
    const fits = (a, l) => { const w = l.t.split(/\s/)[0]; return right(a) - a.r > (l.r - l.x) / Math.max(1, l.t.length) * (w.length + 1.5) + 3; };
    L.forEach((l, i) => {
      const prev = L[i - 1], gap = prev ? prev.y - l.y : 0, h2 = Math.round(l.h * 2) / 2, isBig = l.h > base * 1.09 && l.t.length < 160;
      // tabulka: aspoň dva řádky pod sebou s buňkami na stejných místech
      const same = (a, b) => a && b && a.c.length > 1 && b.c.length > 1 && b.c.filter(c => a.c.some(q => Math.abs(q.x - c.x) < 6)).length >= Math.min(2, a.c.length, b.c.length);
      if (tab && gap < 0 && l.c.length === tab.x.length && !l.c.some(c => tab.x.some(x => Math.abs(x - c.x) < 6)) && l.c.every((c, k) => Math.abs(c.x - l.c[0].x - tab.x[k] + tab.x[0]) < 6)) tab.x = l.c.map(c => c.x); // pokračuje ve vedlejším sloupci
      if (tab && l.c.length > 1 && !l.c.some(c => tab.x.some(x => Math.abs(x - c.x) < 6))) endTab();
      if (tab && l.c.length > 1 && l.c.some(c => tab.x.some(x => Math.abs(x - c.x) < 6)) || !tab && !isBig && (same(l, L[i + 1] || over) || same(l, L[i + 2]) && L[i + 1].c.length === 1)) {
        endPara(); tab ||= { rows: [], x: l.c.map(c => c.x) }; const at = c => { let k = tab.x.findIndex(x => Math.abs(x - c.x) < 6); if (k < 0 && c.x < tab.x[0]) { tab.x.unshift(c.x); tab.rows.forEach(r => r.unshift('')); k = 0; } if (k < 0) { k = tab.x.filter(x => x < c.x).length; if (k === tab.x.length) tab.x.push(c.x); else k = Math.max(0, k - 1); } return k; };
        const r = []; for (const c of l.c) { const k = at(c); r[k] = r[k] ? r[k] + ' ' + c.t : c.t; } 
        if (tab.rows.length && !r[0] && gap < step * 1.15) r.forEach((t, k) => t && (tab.rows.at(-1)[k] = ((tab.rows.at(-1)[k] || '') + ' ' + t).trim())); else tab.rows.push(r);
        tab.y = l.y; last = l; return;
      }
      if (tab && l.c.length === 1 && !isBig && Math.abs(tab.y - l.y) < l.h * 1.9 && tab.x.some(x => Math.abs(x - l.x) < 6)) { const k = tab.x.findIndex(x => Math.abs(x - l.x) < 6), R = tab.rows.at(-1); if (R[k] && (k || !/^\p{Lu}/u.test(l.t) || !R[1])) { R[k] += ' ' + l.t; tab.y = l.y; last = l; return; } }
      endTab();
      const runs = l.c.flatMap((c, k) => k ? [['   ', 0], ...c.runs] : c.runs), next = L[i + 1], bul = MARK.test(l.t), num = /^\(?\d{1,2}[.)]\s/.test(l.t);
      const alone = !prev || gap > step * 1.25 || gap < 0 || prev.head, short = l.r < right(l) - (right(l) - l.x) * .12 || l.t.length < 60;
      const head = isBig && /\p{L}/u.test(l.t) && !bul ? big.indexOf(h2) + 1 || big.length : l.b && !bul && l.t.length < 90 && /\p{L}{2}/u.test(l.t) && endOk(l.t) && !(l.c.length > 1 && same(l, next)) && alone && short && next && !(next.b && Math.abs(next.h - l.h) < .3 && L[i + 2]?.b) ? Math.min(5, big.length + 1) : 0;
      if (head) {
        endPara(); l.head = head; const o = out.at(-1);
        if (o?.h === Math.min(5, head) && prev?.head === head && gap > 0 && gap < l.h * 1.75 && !/^\d+(\.\d+)*\.?\s/.test(l.t)) o.t += ' ' + l.t; else out.push({ h: Math.min(5, head), t: l.t.replace(/[.:]$/, '') }); last = l; return;
      }
      const cont = para && last && !bul && !(para.inn && /^[\p{L}][\p{L}\s()-]{2,34}:\s/u.test(l.t) && /^[\p{L}][\p{L}\s()-]{2,34}:\s/u.test(para.runs.map(r => r[0]).join(''))) && !!para.box === !!l.box && !(para.inn && /^\p{Lu}/u.test(l.t) && Math.abs(l.x - last.x) < 3) && !(num && (para.li || last.r < right(last) - 20)) && (gap > 0 && gap <= step * 1.3 || gap <= 0 || i === 0) && (!fits(last, l) || para.li && l.x > last.x + 3 || /^\p{Ll}/u.test(l.t) && !/[.!?:;)]$/.test(last.t) && last.r - last.x > (right(last) - last.x) * .6) && Math.abs(l.h - last.h) < 1.5;
      if (cont) {
        const e = para.runs.at(-1); let f = runs;
        if (/\p{L}[-\u2010]\s*$/u.test(last.t) && /^\p{Ll}/u.test(l.t)) { while (para.runs.length && !para.runs.at(-1)[0].trim()) para.runs.pop(); const z = para.runs.at(-1); z[0] = z[0].replace(/[-\u2010]\s*$/, ''); } else if (!/\s$/.test(e?.[0] || '')) f = [[' ', 0], ...runs];
        para.runs.push(...f);
      } else {
        endPara(); if (prev && gap > step * 1.3) out.push({ gap: 1 });
        let r = runs; if (bul) { const m = l.t.match(MARK)[0].trim(); let cut = m.length; r = runs.map(([t, b]) => { if (!cut) return [t, b]; const s = t.trimStart(), k = Math.min(cut, s.length); cut -= k; return [s.slice(k), b]; }); }
        // odsazený řádek pod textem je odrážka, jejíž tečka je v PDF jen nakreslená
        const inn = !bul && !num && l.x - edgeL(l) > 8 && !(next && next.c.length === 1 && l.y - next.y < step * 1.3 && next.x < l.x - 5 && next.x > l.x - 60);
        para = { runs: r, li: bul || inn, inn, box: l.box };
      }
      last = l;
    });
    // Tabulka může pokračovat na další stránce.
    if (!(tab && over?.c.length > 1 && over.c.some(c => tab.x.some(x => Math.abs(x - c.x) < 6)))) endTab();
  }
  endPara(); endTab();
  const hs = out.some(o => o.h);
  let t = ''; for (const o of out) t += o.gap ? '\n' : o.h ? `\n${'#'.repeat(o.h)} ${o.t}\n` : o.li ? `- ${o.li}\n` : o.row ? o.row + '\n' : (/\n\|[^\n]*\n$/.test(t) ? '\n' : '') + o.p + (/^\d{1,2}[.)]\s/.test(o.p) || o.p.length < 70 ? '\n' : '\n\n');
  return hs ? t : t.replace(/^\n+/, '');
}

/* ---------- Word, PowerPoint, OpenDocument ---------- */
const kids = (e, n) => [...e.children].filter(c => c.localName === n), all = (e, n) => [...e.getElementsByTagNameNS('*', n)], att = (e, n) => { for (const a of e?.attributes || []) if (a.localName === n) return a.value; };
const isOn = e => !!e && !/^(0|false|none|off)$/i.test(att(e, 'val') ?? '1');
const parse = b => new DOMParser().parseFromString(new TextDecoder().decode(b), 'application/xml');
const HEAD = /^(heading|nadpis|title|n[aá]zev|titul|chapter|kapitola)/i;
function docx(z) {
  const st = {}, num = {}; const S = z['word/styles.xml'], N = z['word/numbering.xml'];
  if (S) for (const s of all(parse(S), 'style')) { const pr = kids(s, 'pPr')[0], rp = kids(s, 'rPr')[0]; st[att(s, 'styleId')] = { name: att(kids(s, 'name')[0], 'val') || '', up: att(kids(s, 'basedOn')[0], 'val'), lvl: pr && kids(pr, 'outlineLvl')[0] ? +att(kids(pr, 'outlineLvl')[0], 'val') + 1 : 0, num: pr && kids(pr, 'numPr')[0], b: rp && kids(rp, 'b')[0] ? isOn(kids(rp, 'b')[0]) : undefined, sz: rp && kids(rp, 'sz')[0] ? +att(kids(rp, 'sz')[0], 'val') : 0 }; }
  if (N) { const x = parse(N), ab = {}; for (const a of all(x, 'abstractNum')) ab[att(a, 'abstractNumId')] = kids(a, 'lvl').map(l => att(kids(l, 'numFmt')[0], 'val')); for (const n of kids(x.documentElement, 'num')) num[att(n, 'numId')] = ab[att(kids(n, 'abstractNumId')[0], 'val')] || []; }
  const of = (id, k) => { for (let i = 0; id && i < 9; i++, id = st[id]?.up) if (st[id]?.[k]) return st[id][k]; };
  const level = id => { for (let i = 0, x = id; x && i < 9; i++, x = st[x]?.up) { const s = st[x], n = s?.name || x; if (/subtitle|podtitul|podnadpis/i.test(n)) return 0; if (s?.lvl) return s.lvl; if (HEAD.test(n)) return Math.min(6, +(n.match(/\d/)?.[0] || 1)); } return 0; };
  const out = []; let cnt = {}, big = {};
  const text = p => { const runs = []; for (const r of all(p, 'r')) { if (r.closest?.('Fallback') || up(r, 'Fallback')) continue; const rp = kids(r, 'rPr')[0], b = rp && kids(rp, 'b')[0], hl = rp && kids(rp, 'highlight')[0], ps = att(kids(kids(p, 'pPr')[0] || p, 'pStyle')[0], 'val'), rs = rp && att(kids(rp, 'rStyle')[0], 'val'); let t = ''; for (const c of r.children) t += c.localName === 't' ? c.textContent : c.localName === 'tab' ? '\t' : c.localName === 'br' || c.localName === 'cr' ? '\n' : c.localName === 'noBreakHyphen' ? '-' : ''; runs.push([t, (b ? isOn(b) : 0) || hl && !/none|white/.test(att(hl, 'val')) || colored(rp) || rs && of(rs, 'b') || of(ps, 'b'), rp && kids(rp, 'sz')[0] ? +att(kids(rp, 'sz')[0], 'val') : of(ps, 'sz') || 0]); } return runs; };
  const up = (e, n) => { for (; e; e = e.parentElement) if (e.localName === n) return true; };
  // Barva a podtržení se počítají, jen když je jich v textu málo. Rámeček a podbarvený odstavec dostanou značku ‼.
  const hue = rp => { const c = rp && kids(rp, 'color')[0], v = c && '#' + att(c, 'val'), sh = rp && kids(rp, 'shd')[0], u = rp && kids(rp, 'u')[0]; return !!(v && vivid(v) || sh && vivid('#' + att(sh, 'fill')) || u && att(u, 'val') !== 'none'); };
  const DOC = parse(z['word/document.xml']); let cn = 0, ct = 1; for (const r of all(DOC, 'r')) { const n = all(r, 't').map(t => t.textContent).join('').length; ct += n; if (hue(kids(r, 'rPr')[0]) && r.parentElement.localName !== 'hyperlink') cn += n; } const useHue = cn / ct < .3, colored = rp => useHue && hue(rp) && rp.parentElement.parentElement.localName !== 'hyperlink';
  const framed = pr => { const b = pr && kids(pr, 'pBdr')[0], s = pr && kids(pr, 'shd')[0]; return !!(b && kids(b, 'left')[0] && !/nil|none/.test(att(kids(b, 'left')[0], 'val')) || s && /^[0-9a-f]{6}$/i.test(att(s, 'fill') || '') && !/^f[a-f]f[a-f]f[a-f]$/i.test(att(s, 'fill'))); };
  const block = (el, inT) => { for (const e of el.children) {
    if (e.localName === 'tbl') {
      const rows = kids(e, 'tr').map(r => kids(r, 'tc').map(c => all(c, 'p').map(p => text(p).map(x => x[0]).join('')).join(' ')));
      if (rows.every(r => r.length < 2)) { for (const c of all(e, 'tc')) block(c, rows.length < 3); continue; } out.push({ s: '\n' + rows.filter(r => r.some(c => c.trim())).map(row).join('\n') + '\n' });
    } else if (['sdt', 'sdtContent', 'ins', 'smartTag'].includes(e.localName)) block(e, inT);
    else if (e.localName === 'p') {
      const runs = text(e), t = runs.map(r => r[0]).join('').trim(); if (!t) { out.push({ s: '' }); continue; }
      const pr = kids(e, 'pPr')[0], id = pr && att(kids(pr, 'pStyle')[0], 'val'), nm = st[id]?.name || id || '', box = inT || framed(pr) ? '‼ ' : ''; if (/^(toc|obsah) ?\d/i.test(nm) || /\t\d+$/.test(t) && all(e, 'hyperlink').length) continue;
      const h = level(id) || (pr && kids(pr, 'outlineLvl')[0] && +att(kids(pr, 'outlineLvl')[0], 'val') < 6 ? +att(kids(pr, 'outlineLvl')[0], 'val') + 1 : 0); if (h) { out.push({ h, s: t.replace(/\s+/g, ' ') }); cnt = {}; continue; }
      const np = pr && kids(pr, 'numPr')[0] || of(id, 'num'), ni = np && att(kids(np, 'numId')[0], 'val');
      if (np && ni !== '0' || /^(list (bullet|number|paragraph)|seznam)/i.test(nm) && np) { const lv = +(att(kids(np, 'ilvl')[0], 'val') || 0), f = num[ni]?.[lv]; const n = f && !/bullet|none/.test(f) ? (cnt[ni + '.' + lv] = (cnt[ni + '.' + lv] || 0) + 1) + '. ' : '- '; out.push({ li: 1, s: n + box + bold(runs).trim(), all: runs.every(r => r[1] || !r[0].trim()), t }); continue; }
      const full = runs.every(r => r[1] || !r[0].trim()), sz = Math.max(...runs.filter(r => r[0].trim()).map(r => r[2])); 
      if (!box && full && t.length < 100 && endOk(t) && !/\n/.test(t)) { out.push({ fake: sz || 1, s: t.replace(/[.:]$/, '') }); big[sz || 1] = 1; } else out.push({ s: box + bold(runs).trim().replace(MARK, m => /[•▪●‣◦\uE000-\uF8FF–-]/u.test(m) ? '- ' : m) });
    }
  } };
  block(all(DOC, 'body')[0]);
  // Kdo nepoužívá styly, píše nadpisy tučně. Úroveň se pozná podle velikosti písma.
  const top = Math.max(0, ...out.filter(o => o.h).map(o => o.h)), sizes = Object.keys(big).map(Number).sort((a, b) => b - a);
  return out.map((o, i) => o.h ? `\n${'#'.repeat(o.h)} ${o.s}` : o.fake ? `\n${'#'.repeat(Math.min(6, top + 1 + sizes.indexOf(o.fake)))} ${o.s}` : o.li ? o.s + (out[i + 1]?.li ? '' : '\n') : out[i + 1]?.li ? o.s : o.s + (o.s ? '\n' : '')).join('\n');
}
function pptx(z) {
  const num = n => +(n.match(/(\d+)\.xml$/)?.[1] || 0);
  const line = p => bold(all(p, 'r').map(r => [all(r, 't').map(t => t.textContent).join(''), /^(1|true)$/.test(att(kids(r, 'rPr')[0], 'b') || '') || kids(r, 'rPr')[0] && (kids(kids(r, 'rPr')[0], 'highlight')[0] || kids(kids(r, 'rPr')[0], 'solidFill').some(f => all(f, 'srgbClr').some(c => vivid('#' + att(c, 'val')))))])).replace(/\s+/g, ' ').trim();
  return Object.keys(z).filter(n => /slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)).map(n => {
    const body = []; let title = '';
    const walk = e => { for (const s of e.children) {
      if (s.localName === 'grpSp') walk(s);
      else if (s.localName === 'graphicFrame') { const r = all(s, 'tr').map(r => kids(r, 'tc').map(c => all(c, 't').map(t => t.textContent).join(''))); if (r.length) body.push('\n' + r.map(row).join('\n') + '\n'); }
      else if (s.localName === 'sp') { const ph = att(all(s, 'ph')[0], 'type') || ''; if (/sldNum|ftr|dt|hdr/.test(ph)) continue; const l = all(s, 'p').map(line).filter(Boolean); if (/title/i.test(ph) && !/sub/i.test(ph) && !title) title = l.join(' ').replace(/\*\*/g, ''); else l.forEach(t => body.push('- ' + t.replace(MARK, ''))); }
    } };
    const tree = all(parse(z[n]), 'spTree')[0]; if (tree) walk(tree); if (!title && body.length && body[0].length < 90) title = body.shift().replace(/^- |\*\*/g, '');
    return `## ${title || '…'}\n${body.join('\n')}`;
  }).join('\n\n');
}
function odt(z) {
  const x = parse(z['content.xml']), b = {}; for (const s of all(x, 'style')) if (/bold|[6-9]00/.test(att(all(s, 'text-properties')[0], 'font-weight') || '') || vivid(att(all(s, 'text-properties')[0], 'background-color')) || att(s, 'family') === 'text' && vivid(att(all(s, 'text-properties')[0], 'color'))) b[att(s, 'name')] = 1;
  const runs = (e, on) => [...e.childNodes].flatMap(c => c.nodeType === 3 ? [[c.data, on]] : c.localName === 's' || c.localName === 'tab' ? [[' ', on]] : c.localName === 'line-break' ? [['\n', on]] : c.localName === 'note' ? [] : c.nodeType === 1 ? runs(c, on || b[att(c, 'style-name')]) : []);
  const walk = (e, li) => [...e.children].map(c => c.localName === 'h' ? `\n${'#'.repeat(Math.min(6, +att(c, 'outline-level') || 1))} ${c.textContent.trim()}` : c.localName === 'table' ? '\n' + all(c, 'table-row').map(r => row(kids(r, 'table-cell').map(q => q.textContent))).join('\n') + '\n' : c.localName === 'p' ? (() => { const on = b[att(c, 'style-name')], r = runs(c, on), t = r.map(q => q[0]).join('').trim(); return !t ? '' : !li && t.length < 100 && r.every(q => q[1] || !q[0].trim()) && !/[.,;:]$/.test(t) ? '\n## ' + t : (li ? '- ' : '') + bold(r).trim() + (li ? '' : '\n'); })() : ['list', 'list-item', 'section'].includes(c.localName) ? walk(c, li || c.localName !== 'section') : '').join('\n');
  return walk(all(x, 'text')[0] || all(x, 'body')[0]);
}
async function office(buf, ext) {
  if (!self.fflate) await lib(new URL('../vendor/fflate.umd.js', import.meta.url).href);
  const want = { docx: /^word\/(document|styles|numbering)\.xml$/, pptx: /^ppt\/slides\/slide\d+\.xml$/, odt: /^content\.xml$/ }[ext];
  return { docx, pptx, odt }[ext](self.fflate.unzipSync(new Uint8Array(buf), { filter: f => want.test(f.name) && f.originalSize < 3e7 }));
}
// Starší texty z Windows bývají v kódování 1250.
async function plain(file) { const b = await file.arrayBuffer(); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder(new Uint8Array(b, 0, 2).join() === '255,254' ? 'utf-16le' : 'windows-1250').decode(b); } }
export const ACCEPT = '.md,.markdown,.txt,.pdf,.docx,.pptx,.odt,.csv,.tsv,.json';
export async function read(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (file.size > 60e6) throw Error(tr('Soubor je větší než 60 MB.'));
  if (ext === 'apkg' || ext === 'colpkg') throw Error(tr('Z Anki potřebuju textový export, návod je v Materiálech.'));
  if (file.type.startsWith('image/')) throw Error(tr('Obrázky patří do části Obrázky u předmětu.'));
  if (['doc', 'ppt', 'odp', 'rtf'].includes(ext)) throw Error(tr('Tenhle formát neumím. Ulož ho jako PDF, DOCX nebo PPTX.'));
  const t = ext === 'pdf' ? await pdf(await file.arrayBuffer()) : ['docx', 'pptx', 'odt'].includes(ext) ? await office(await file.arrayBuffer(), ext) : await plain(file);
  if (/\u0000/.test(t)) throw Error(tr('Tohle nevypadá jako text.'));
  if (t.replace(/\s/g, '').length < 20) throw Error(ext === 'pdf' ? tr('V PDF není text, nejspíš je to sken.') : tr('Soubor je prázdný.'));
  return t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
