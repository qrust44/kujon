// Kartičky z Anki („Notes in Plain Text“), Quizletu a tabulek CSV/TSV.
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '–', mdash: '—', hellip: '…' };
const code = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
export const strip = t => t.replace(/\[sound:[^\]]*\]/g, '').replace(/<(br|\/div|\/p|\/li)\b[^>]*>/gi, '\n').replace(/<li\b[^>]*>/gi, '- ').replace(/<\/?[a-z][^>]*>/gi, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => code(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => code(+n)).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
const SEP = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', colon: ':', space: ' ' };
function split(text, sep) {
  const out = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') f += c; else if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
    else if (c === '"' && !f) q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); out.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); out.push(row); }
  return out;
}
// Vrátí kartičky, nebo null, když text nevypadá jako tabulka.
export function parseTable(text, name = '') {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const head = {}; let m;
  while ((m = text.match(/^#([a-z ]+):(.*)(\n|$)/i))) { head[m[1].trim().toLowerCase()] = m[2].trim(); text = text.slice(m[0].length); }
  let sep = head.separator && (SEP[head.separator.toLowerCase()] || head.separator[0]);
  if (!sep) {
    const l = text.split('\n').filter(x => x.trim()), many = s => l.length && l.filter(x => x.includes(s)).length >= l.length * .8;
    sep = l.length >= 2 && many('\t') ? '\t' : /\.(csv|tsv)$/i.test(name) ? [';', ',', '\t'].find(many) : null;
  }
  if (!sep) return null;
  const col = k => (parseInt(head[k + ' column'], 10) || 0) - 1, skip = new Set(['notetype', 'deck', 'tags', 'guid'].map(col)), out = [];
  for (const r of split(text, sep)) {
    const f = r.filter((_, i) => !skip.has(i)).map(strip), deck = strip(r[col('deck')] || '').split('::').pop(), topic = (deck || strip(r[col('tags')] || '').split(' ')[0].split('::').pop().replace(/_/g, ' ')).slice(0, 90);
    const cl = [...(f[0] || '').matchAll(/\{\{c(\d+)::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g)];
    if (cl.length) {
      for (const n of new Set(cl.map(x => x[1]))) out.push({ kind: 'cloze', q: f[0].replace(/\{\{c(\d+)::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g, (_, k, a) => k === n ? '[…]' : a), a: cl.filter(x => x[1] === n).map(x => x[2]).join(', '), topic });
    } else if (f[0] && f[1]) out.push({ kind: /\?$/.test(f[0]) || f[0].length > 60 ? 'card' : 'term', q: f[0], a: f[1], topic });
  }
  if (!head.separator && out.length > 1 && /^(pojem|termín|otázka|term|front|question|slovo|word)$/i.test(out[0].q)) out.shift();
  return out.length ? out : null;
}
