// Text ze souborů, všechno přímo v prohlížeči: md, txt, pdf, docx, pptx.
import { tr } from './i18n.js';
const lib = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function pdf(buf) {
  const p = await import('../vendor/pdf.js');
  p.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.js', import.meta.url).href;
  const d = await p.getDocument({ data: buf, isEvalSupported: false }).promise, out = [];
  for (let i = 1; i <= d.numPages; i++) {
    const t = await (await d.getPage(i)).getTextContent(); let s = '';
    for (const x of t.items) s += x.str + (x.hasEOL ? '\n' : '');
    s = s.trim(); const [h, ...r] = s.split('\n');
    // Stránka jako z prezentace: první krátký řádek je nadpis.
    out.push(s.length < 1100 && h.length < 80 && !/[.,;:]$/.test(h) && r.length ? `## ${h.replace(/^#+/, '')}\n${r.join('\n')}` : s);
  }
  return out.join('\n\n');
}
async function office(buf, ext) {
  if (!self.fflate) await lib(new URL('../vendor/fflate.umd.js', import.meta.url).href);
  const want = ext === 'docx' ? /^word\/document\.xml$/ : /^ppt\/slides\/slide\d+\.xml$/;
  const z = self.fflate.unzipSync(new Uint8Array(buf), { filter: f => want.test(f.name) && f.originalSize < 3e7 });
  const num = n => +(n.match(/(\d+)\.xml$/)?.[1] || 0);
  return Object.keys(z).sort((a, b) => num(a) - num(b)).map(n => {
    const x = new DOMParser().parseFromString(new TextDecoder().decode(z[n]), 'application/xml');
    return [...x.getElementsByTagName(ext === 'docx' ? 'w:p' : 'a:p')].map((p, i) => {
      const t = [...p.getElementsByTagName(ext === 'docx' ? 'w:t' : 'a:t')].map(e => e.textContent).join('');
      if (!t.trim()) return '';
      const st = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || '';
      if (/^(Heading|Nadpis|Title|N.zev)/i.test(st)) return '\n' + '#'.repeat(Math.min(6, +(st.match(/\d/)?.[0] || 1))) + ' ' + t;
      if (ext === 'pptx') return i === 0 ? '\n## ' + t : '- ' + t;
      return p.getElementsByTagName('w:numPr').length ? '- ' + t : t;
    }).join('\n');
  }).join('\n\n');
}
export const ACCEPT = '.md,.markdown,.txt,.pdf,.docx,.pptx,.csv,.tsv,.json';
export async function read(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (file.size > 60e6) throw Error(tr('Soubor je větší než 60 MB.'));
  if (ext === 'apkg' || ext === 'colpkg') throw Error(tr('Z Anki potřebuju textový export, návod je v Materiálech.'));
  if (file.type.startsWith('image/')) throw Error(tr('Obrázky patří do části Obrázky u předmětu.'));
  if (['doc', 'ppt', 'odt', 'odp'].includes(ext)) throw Error(tr('Tenhle formát neumím. Ulož ho jako PDF, DOCX nebo PPTX.'));
  const t = ext === 'pdf' ? await pdf(await file.arrayBuffer()) : ext === 'docx' || ext === 'pptx' ? await office(await file.arrayBuffer(), ext) : await file.text();
  if (/\u0000/.test(t)) throw Error(tr('Tohle nevypadá jako text.'));
  if (t.replace(/\s/g, '').length < 20) throw Error(ext === 'pdf' ? tr('V PDF není text, nejspíš je to sken.') : tr('Soubor je prázdný.'));
  return t.replace(/\n{3,}/g, '\n\n').trim();
}
