// Uložení v prohlížeči: IndexedDB, náhradně localStorage. Tady se taky čistí data ze zálohy a ze starší verze.
import { tr, getLang, setLang, chosen } from './i18n.js';
import * as C from './core.js';
import { freeCover } from './props.js';
import { SAMPLE, SAMPLE2, SAMPLE_EN, SAMPLE2_EN } from './sample.js';
const KEY = 'kujon.v1';
let db = null;
const open = () => new Promise(ok => { try { const r = indexedDB.open('kujon', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); setTimeout(() => ok(null), 3000); } catch { ok(null); } });
const get = () => new Promise(ok => { const r = db.transaction('s').objectStore('s').get('state'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
// Obrázky leží zvlášť, ať se nepřepisují po každé odpovědi.
const stored = new Set();
const getPics = () => new Promise(ok => { const o = {}, r = db.transaction('s').objectStore('s').openCursor(IDBKeyRange.bound('pic:', 'pic;')); r.onsuccess = () => { const c = r.result; if (!c) return ok(o); o[c.key.slice(4)] = c.value; stored.add(c.key.slice(4)); c.continue(); }; r.onerror = () => ok(o); });
export function save(S) {
  return new Promise(ok => {
    if (db) { try { const t = db.transaction('s', 'readwrite'); const o = t.objectStore('s'), all = S.subjects.flatMap(s => s.pics || []), ids = new Set(all.map(p => p.id)), add = all.filter(p => !stored.has(p.id)), del = [...stored].filter(x => !ids.has(x));
      o.put({ ...S, subjects: S.subjects.map(s => ({ ...s, pics: (s.pics || []).map(({ src, ...p }) => p) })) }, 'state'); add.forEach(p => o.put(p.src, 'pic:' + p.id)); del.forEach(x => o.delete('pic:' + x));
      t.oncomplete = () => { add.forEach(p => stored.add(p.id)); del.forEach(x => stored.delete(x)); ok(true); }; t.onerror = t.onabort = () => ok(false); return; } catch { return ok(false); } }
    try { localStorage.setItem(KEY + '.b', JSON.stringify(S)); ok(true); } catch { ok(false); }
  });
}
const str = (v, n = 1e6) => typeof v === 'string' ? v.slice(0, n) : '', id = v => /^[a-z0-9]{1,20}$/i.test(v) ? v : C.uid();
const day = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : null, num = (v, d) => v === null || v === '' || v === undefined || !Number.isFinite(+v) ? d : +v;
export const newSubject = (o = {}) => ({ id: C.uid(), name: '', level: 'vs', exam: null, start: C.today(), formats: [], methods: C.presetMethods([]), mins: 30, off: [], parts: [{ n: tr('Zkouška'), max: 100, got: null, exam: true }], scale: C.SCALES.vs, examMin: 0, goal: '', topics: [], materials: [], cards: [], inbox: [], pics: [], tests: [], hist: {}, did: {}, ...o });
export function fix(s) {
  const level = C.LEVELS[s.level] ? s.level : 'vs', list = v => Array.isArray(v) ? v : [], mats = list(s.materials).map(m => ({ id: id(m.id), name: str(m.name, 120), text: str(m.text), day: day(m.day) || C.today(), kind: m.kind === 'sylabus' ? 'sylabus' : 'text', missing: num(m.missing, 0), ...(/^[0-9a-f]{24}$/.test(m.sent?.id) && /^[0-9a-f]{48}$/.test(m.sent?.key) ? { sent: { id: m.sent.id, key: m.sent.key } } : {}) }));
  const pics = list(s.pics).filter(p => /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p?.src) && p.w > 0 && p.h > 0).map(p => ({ id: id(p.id), name: str(p.name, 90) || tr('Obrázek'), w: num(p.w, 1), h: num(p.h, 1), src: p.src }));
  return newSubject({
    id: id(s.id), name: str(s.name, 80) || tr('Bez názvu'), level, c: [0, 1, 2, 3, 4].includes(s.c) ? s.c : null, exam: day(s.exam), start: day(s.start) || C.today(), sample: !!s.sample,
    formats: list(s.formats).filter(x => C.FORMATS[x]), methods: Array.isArray(s.methods) ? s.methods.filter(x => C.METHODS[x]) : C.presetMethods([]),
    mins: Math.min(600, Math.max(5, num(s.mins, 30))), off: list(s.off).filter(x => Number.isInteger(x) && x >= 0 && x < 7), skip1: !!s.skip1, ...(typeof s.cram === 'boolean' ? { cram: s.cram } : {}),
    parts: list(s.parts).length ? s.parts.map(p => ({ n: str(p.n, 60), max: Math.max(0, num(p.max, 0)), got: num(p.got, null), exam: !!p.exam })) : newSubject().parts,
    scale: list(s.scale).length ? s.scale.map(([g, m]) => [str(String(g), 3), num(m, 0)]) : C.SCALES[level], examMin: num(s.examMin, 0), goal: str(s.goal, 3), topics: list(s.topics).map(t => str(t, 90)), materials: mats,
    cards: list(s.cards).map(c => { const k = C.safeCard(c); if (!k || (k.kind === 'pic' && !pics.some(p => p.id === k.p))) return null; const o = { ...k, id: id(c.id) }; if (mats.some(m => m.id === c.m)) o.m = c.m; if (c.fs && typeof c.fs === 'object' && day(c.last) && day(c.nd)) Object.assign(o, { fs: c.fs, first: day(c.first) || c.last, last: c.last, nd: c.nd, lr: num(c.lr, 3) }); return o; }).filter(Boolean),
    pics, inbox: list(s.inbox).map(c => { const k = C.safeCard(c); return k && k.kind !== 'pic' ? { ...k, id: id(c.id), ...(mats.some(m => m.id === c.m) ? { m: c.m } : {}), ...(c.g ? { g: 1 } : {}), ...(c.no ? { no: c.no === 2 ? 2 : 1 } : {}) } : null; }).filter(Boolean),
    tests: list(s.tests).filter(t => day(t.day)).map(t => ({ day: t.day, pct: num(t.pct, 0), n: num(t.n, 0) })), best: num(s.best, 0),
    hist: Object.fromEntries(Object.entries(s.hist || {}).filter(([d, v]) => day(d) && Number.isFinite(v))), did: Object.fromEntries(Object.entries(s.did || {}).filter(([d, v]) => day(d) && Array.isArray(v)).map(([d, v]) => [d, v.filter(x => ['den', 'spoj', 'test', 'ustni'].includes(x))])),
  });
}
// Starší předměty obal nemají, dostanou první volný.
export const clean = o => { const l = o.subjects.map(fix); for (const s of l) s.c ??= freeCover(l); const learn = Object.fromEntries(Object.entries(o.learn || {}).filter(([k, x]) => /^[a-z]$/.test(k) && Array.isArray(x)).map(([k, x]) => [k, [num(x[0], 0), num(x[1], 0)]])); return { v: 2, subjects: l, learn }; };
const mk = (text, topics) => C.weigh(C.parseNotes(text), text, topics).map(c => ({ ...c, id: C.uid() }));
export function samples() {
  const t = C.today(), back = n => C.addDays(t, -n), m1 = C.uid(), m2 = C.uid(), en = getLang() === 'en', S1 = en ? SAMPLE_EN : SAMPLE, S2 = en ? SAMPLE2_EN : SAMPLE2;
  const a = newSubject({ name: tr('Úvod do sociologie'), c: 0, sample: true, start: back(9), exam: C.addDays(t, 16), formats: ['abcd', 'open'], methods: C.presetMethods(['abcd', 'open']), goal: 'B',
    parts: [{ n: tr('Závěrečný test'), max: 60, got: null, exam: true }, { n: tr('Esej'), max: 25, got: 19, exam: false }, { n: tr('Aktivita na semináři'), max: 15, got: null, exam: false }],
    materials: [{ id: m1, name: tr('Zakladatelé sociologie.md'), text: S1, day: back(9), kind: 'text', missing: 0 }], tests: [{ day: back(1), pct: .64, n: 10 }], best: 41,
    hist: Object.fromEntries([.07, .13, .2, .19, .27, .33, .38, .44, .5].map((v, i) => [back(9 - i), v])) });
  a.cards = mk(S1).map((c, i) => i < 8 ? C.rate({ ...c, m: m1 }, [3, 3, 2, 1, 3, 4, 2, 3][i], back(1 + i % 5)) : { ...c, m: m1 });
  const b = newSubject({ name: tr('Dějepis: 2. světová válka'), c: 2, sample: true, level: 'ss', scale: C.SCALES.ss, exam: C.addDays(t, 2), formats: ['abcd'], methods: C.presetMethods(['abcd']), mins: 45, goal: en ? 'A' : '1', parts: [{ n: tr('Písemka'), max: 30, got: null, exam: true }], materials: [{ id: m2, name: tr('Zápisky z hodin.md'), text: S2, day: t, kind: 'text', missing: 0 }] });
  b.cards = mk(S2).map(c => ({ ...c, m: m2 }));
  return [a, b];
}
export const touched = s => Object.keys(s.did).length > 0 || s.cards.filter(c => c.fs).length !== (s.level === 'vs' ? 8 : 0) || s.cards.some(c => c.fs?.reps > 1);
export async function load() {
  db = await open(); let o = db ? await get() : null;
  if (!o) try { o = JSON.parse(localStorage.getItem(KEY + '.b')); } catch { }
  if (o && !chosen()) setLang('cs'); // kdo aplikaci používal před angličtinou, zůstane v češtině
  if (o?.v === 2) { if (db) { const src = await getPics(); for (const s of o.subjects) for (const p of s.pics || []) p.src ||= src[p.id]; } return clean(o); }
  try { o = JSON.parse(localStorage.getItem(KEY)); } catch { o = null; } // verze 0.1
  if (o?.v === 1 && Array.isArray(o.subjects)) { const own = o.subjects.filter(s => !s.sample); if (own.length || !o.subjects.length) return clean({ subjects: own }); }
  return { v: 2, subjects: samples() };
}
