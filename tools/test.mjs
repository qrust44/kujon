import { createRequire } from 'module'; import assert from 'assert';
globalThis.FSRS = createRequire(import.meta.url)('../vendor/ts-fsrs.umd.js');
const c = await import('../js/core.js'); const { SAMPLE } = await import('../js/sample.js');
const cards = c.parseNotes(SAMPLE).map(x => ({ ...x, id: c.uid() }));
console.log(cards.map(x => `${x.kind} | ${x.topic} | ${x.q}`).join('\n'));
assert.equal(cards.length, 14);
const ai = c.parseNotes('TÉMA: X\n**OTÁZKA:** Co?\n**ODPOVĚĎ:** To.\nVYSVĚTLI: Proč?\nBODY:\n- a\n- b\n---\n');
assert.equal(ai.length, 2); assert.equal(c.points(ai[1].a).length, 2); assert.equal(ai[0].q, 'Co?'); assert.equal(ai[0].a, 'To.');
assert.equal(c.parseNotes('pes :: zvíře, které štěká').length, 1);
assert.equal(c.unpack(c.pack({ name: 'A', cards })).cards.length, 14); assert.equal(c.unpack('ahoj'), null);
const day = '2026-12-23'; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const many = n => Array.from({ length: n }, (_, i) => ({ id: c.uid(), kind: 'card', q: 'q', a: 'a' + i, w: 1 + i % 3 }));
// Simulace: vše se probere i zopakuje na konci, i s volnými dny.
for (const D of [1, 2, 3, 5, 10, 18, 45, 120]) for (const good of [1, .7]) for (const off of [[], [0, 6]]) {
  const exam = c.addDays(day, D), s = { exam, off, cram: false, cards: many(100) }; let max = 0;
  for (let i = 0; i < D; i++) { const d = c.addDays(day, i), q = c.queue(s, d); max = Math.max(max, q.length); if (c.isOff(s, d)) assert.equal(q.length, 0);
    for (const x of q) s.cards[s.cards.findIndex(y => y.id === x.id)] = c.rate(x, rnd() < good ? 3 : 1, d);
    assert.equal(c.queue(s, d).length, 0, 'po dokončení dne nic nezbývá'); }
  assert(s.cards.every(x => x.fs), 'vše probráno D=' + D); assert(s.cards.every(x => x.last >= c.addDays(exam, -c.FINAL)), 'zopakováno na konci D=' + D);
  if (!off.length) console.log('dní', D, 'úspěšnost', good, 'max/den', max, 'připravenost', c.readiness(s.cards, exam).toFixed(2));
}
// Nalejvárna: vejde se do času, bere nejdůležitější a den před zkouškou všechno zopakuje.
for (const D of [1, 2, 3]) for (const mins of [20, 60, 300]) {
  const exam = c.addDays(day, D), s = { exam, start: day, mins, cards: many(300) }; assert(c.isCram(s, day)); let sec = 0;
  for (let i = 0; i < D; i++) { const d = c.addDays(day, i); for (const x of c.queue(s, d)) { sec += c.seconds(x); s.cards[s.cards.findIndex(y => y.id === x.id)] = c.rate(x, 3, d); } }
  const seen = s.cards.filter(x => x.fs), n3 = seen.filter(x => x.w === 3).length;
  assert(sec <= D * mins * 60, `čas ${D} ${mins}: ${sec}`); assert(n3 === Math.min(seen.length, 100), 'nejdřív důležité'); assert(seen.every(x => x.last === c.addDays(exam, -1)), 'zopakováno den předem');
  console.log('nalejvárna', D, 'dny po', mins, 'min: probráno', seen.length);
}
// Body
const s = { parts: [{ n: 'Test', max: 60, exam: true }, { n: 'Esej', max: 25, got: 19 }, { n: 'Aktivita', max: 15, got: null }], scale: c.SCALES.vs };
const B = c.grades(s).rows[1]; assert.deepEqual([B.best, B.worst, B.can, B.sure], [46, 61, true, false]);
s.parts[2].got = 0; assert.equal(c.grades(s).rows[0].can, false); assert.equal(c.gradeFor(s, 1), 'C');
// Sylabus
const y = c.parseSyllabus('Předmět: Politická filozofie\nHodnocení:\n- Závěrečný test 60 bodů, otevřené otázky a možnosti\n- Esej 25 bodů\n- Aktivita v semináři: 15 bodů\nA: 90–100\nB: 80–89\nC: 70–79\nTermín zkoušky 14. 1. 2027\n1. Platón a spravedlnost\n2. Hobbes a společenská smlouva');
console.log(JSON.stringify(y)); assert.equal(y.parts.length, 3); assert.equal(y.exam, '2027-01-14'); assert.deepEqual(y.scale, [['A', 90], ['B', 80], ['C', 70]]); assert.equal(y.topics.length, 2); assert.equal(y.name, 'Politická filozofie');
// Způsoby
const all = { cards, methods: Object.keys(c.METHODS) }; for (const x of cards) for (let i = 0; i < 9; i++) { const m = c.pickMode({ ...x, fs: { reps: i } }, all, i); assert(c.playable(x, m, cards), m); }
assert(c.options(cards[0], cards, 1).filter(o => o.ok).length === 1 && c.options(cards[0], cards, 1).length === 4);
assert(c.same('pozitivizmus', 'Pozitivismus')); assert(!c.same('1938', '1939')); assert(!c.same('', 'x'));
const ti = c.parseNotes('OTÁZKA: a?\nODPOVĚĎ: b\nŠPATNĚ: x | y | z\nDŮLEŽITOST: 3')[0]; assert.deepEqual([ti.wrong.length, ti.w, ti.a], [3, 3, 'b']);
const pr = c.parseNotes('Legitimita je přesvědčení lidí, že vláda má právo vládnout. To je důležité vědět pro každého studenta.\nVersailleská smlouva byla podepsána v roce 1919 v zámku nedaleko Paříže. Cílem je ukázat, že na tom záleží úplně všem.\n\nSuverenita označuje nejvyšší a nezávislou moc na daném území.');
console.log(pr.map(x => `${x.kind}: ${x.q} = ${x.a}`).join('\n')); assert.equal(pr.length, 3); assert.equal(c.wrongs({ ...pr.find(x => x.kind === 'cloze'), id: 'a' }, []).length, 3);
const t = performance.now(); c.forecast({ exam: c.addDays(day, 60), methods: [], cards: many(600) }, day); console.log('odhad 600 karet, 60 dní:', Math.round(performance.now() - t), 'ms');
console.log('OK');
