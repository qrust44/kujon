import { createRequire } from 'module'; import assert from 'assert';
globalThis.FSRS = createRequire(import.meta.url)('../vendor/ts-fsrs.umd.js');
const c = await import('../js/core.js'); const { SAMPLE } = await import('../js/sample.js');
const cards = c.parseNotes(SAMPLE).map(x => ({ ...x, id: c.uid() }));
console.log(cards.map(x => `${x.kind} | ${x.topic} | ${x.q}`).join('\n'));
assert.equal(cards.length, 19);
const ai = c.parseNotes('TÉMA: X\n**OTÁZKA:** Co?\n**ODPOVĚĎ:** To.\nVYSVĚTLI: Proč?\nBODY:\n- a\n- b\n---\n');
assert.equal(ai.length, 2); assert.equal(c.points(ai[1].a).length, 2); assert.equal(ai[0].q, 'Co?'); assert.equal(ai[0].a, 'To.');
assert.equal(c.parseNotes('pes :: zvíře, které štěká').length, 1);
assert.equal(c.unpack(c.pack({ name: 'A', cards })).cards.length, 19); assert.equal(c.unpack('ahoj'), null);
// Co slibuje „Podle čeho poznám, co je důležité“, to musí platit.
const top = t => c.parseNotes(t).filter(x => x.w === 3).map(x => x.q + ' ' + x.a).join('\n');
for (const t of ['‼ Zkouška je ústní a trvá dvacet minut.', '**Celá tahle věta je tučná a platí vždycky.**', 'Důležité: Voda vře při sto stupních.', 'Pozor: Voda vře při sto stupních.', 'Zapamatuj si: Voda vře při sto stupních.', 'Voda vře při sto stupních!!', 'Tohle bude v testu: voda vře při sto stupních.', 'Important: Water boils at one hundred degrees.', 'This will be on the exam: water boils at one hundred degrees.']) assert(top('# Voda\n\nÚvodní věta o vodě.\n\n' + t), 'důležité: ' + t);
for (const t of ['Osmóza – průchod vody membránou', 'Osmóza: průchod vody membránou', 'osmóza = průchod vody membránou', 'Průchod vody membránou se jmenuje **osmóza**.', 'Věta s ==důležitým slovem== uvnitř.', 'Co je osmóza?\nPrůchod vody membránou.', '| Pojem | Význam |\n| --- | --- |\n| Osmóza | průchod vody membránou |', 'Paměť je schopnost uchovávat informace.', 'Samostatné Československo vzniklo v roce 1918 po rozpadu Rakouska-Uherska.', 'Dlouhodobá paměť se dělí na tyto typy:\n- sémantická\n- epizodická\n- procedurální']) assert(c.parseNotes(t).length, 'kartička: ' + t);
assert(!c.parseNotes('# Literatura\n\nNovák, J. (2010). Biologie – úvod. Praha.').length, 'literatura se neučí');
// Učení z toho, co člověk vyhazuje: odhad, který většinou nesedí, přijde odškrtnutý. Vyznačené věci nikdy.
{ const S = {}, mk = no => ({ r: 'd', g: 1, ...(no ? { no: 1 } : {}) }); assert.deepEqual(c.tally(S, [...Array(3).fill(mk(0)), ...Array(17).fill(mk(1))]), { d: [3, 17] }); const n = [{ r: 'd', g: 1 }, { r: 'b' }, { r: 'y', g: 1 }]; c.learned(S, n); assert.deepEqual(n.map(x => x.no), [2, undefined, undefined]); c.tally(S, n); assert.deepEqual(S.learn.d, [3, 17], 'předem odškrtnuté se nepočítá'); }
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
// Tabulky: Quizlet, Anki, CSV
{ const { parseTable: pt } = await import('../js/table.js'), { calendar } = await import('../js/cal.js');
  assert.deepEqual(pt('pes\tdog\nkočka\tcat').map(x => [x.kind, x.q, x.a]), [['term', 'pes', 'dog'], ['term', 'kočka', 'cat']]);
  assert.equal(pt('Obyčejný text, který má čárky.\nA druhý řádek, taky.'), null); assert.equal(pt('a;b\nc;d', 'x.txt'), null);
  assert.deepEqual(pt('Pojem;Význam\n"a;1";"řekl ""ne"""\nc;d', 'x.csv').map(x => [x.q, x.a]), [['a;1', 'řekl "ne"'], ['c', 'd']]);
  const an = pt('#separator:tab\n#html:true\n#guid column:1\n#notetype column:2\n#deck column:3\n#tags column:6\nx1\tBasic\tŠkola::Dějepis\t"<b>Kdo</b> byl&nbsp;Caesar?<br>"\t"<div>Vůdce</div><div>vojevůdce</div>"\tt1\nx2\tCloze\tŠkola::Dějepis\tRoku {{c1::1918}} vznikl {{c2::stát::co}}\t\t');
  assert.deepEqual(an.map(x => [x.kind, x.q, x.a, x.topic]), [['card', 'Kdo byl Caesar?', 'Vůdce\nvojevůdce', 'Dějepis'], ['cloze', 'Roku […] vznikl stát', '1918', 'Dějepis'], ['cloze', 'Roku 1918 vznikl […]', 'stát', 'Dějepis']]);
  // Kalendář: 1. 1. 2027 je pátek, volno v neděli, zkouška v pondělí 18. 1.
  const x = calendar({ id: 'a1', name: 'Dějiny, práva; a politika '.repeat(4), exam: '2027-01-18', off: [0] }, '2027-01-01', { time: '17:00', mins: 20, url: 'https://kujon.hrot.org/', now: new Date(2027, 0, 1, 18) });
  assert.match(x, /DTSTART:20270102T170000/); assert.match(x, /BYDAY=MO,TU,WE,TH,FR,SA;UNTIL=20270117T235959/); assert.match(x, /DTSTART:20270117T170000/, 'neděle těsně před zkouškou'); assert.match(x, /DTSTART;VALUE=DATE:20270118/); assert(x.replace(/\r\n /g, '').includes('Dějiny\\, práva\\;')); assert(x.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); }
// Obrázkové kartičky neprojdou balíčkem, špatné souřadnice neprojdou vůbec
assert.equal(c.safeCard({ kind: 'pic', q: 'a', a: 'b', p: 'x', box: [0, 0, 2, 1] }), null); assert.equal(c.unpack(c.pack({ name: 'x', cards: [{ kind: 'pic', q: 'a', a: 'b', p: 'x', box: [0, 0, .2, .1] }, { kind: 'card', q: 'c', a: 'd' }] })).cards.length, 1);
// Odrážky z PDF (písmo Symbol) se nesmí slepit s definicí.
{ const l = c.parseNotes('# Strany\nStranický systém je soubor vztahů mezi politickými stranami v jednom státě.\n\uF0B7 Dvoustranický systém\n\uF0B7 Mnohostranický systém\n'); assert(!l.some(x => /\uF0B7/.test(x.q + x.a))); assert(!l.some(x => x.kind === 'term' && /Dvoustranický/.test(x.a))); }
console.log('OK');
// Angličtina: každý text z kódu má překlad se stejnými místy {0} a nic nepřebývá.
{
  const fs = await import('fs'), I = await import('../js/i18n.js'), EN = (await import('../js/en.js')).default, store = await import('../js/store.js'), used = new Set(), dir = new URL('../js/', import.meta.url);
  const S = `'((?:[^'\\\\]|\\\\.)*)'`, un = s => s.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1');
  for (const f of fs.readdirSync(dir)) { if (f === 'en.js') continue; const x = fs.readFileSync(new URL(f, dir), 'utf8');
    for (const m of x.matchAll(new RegExp(`\\btr\\(${S}`, 'g'))) used.add(un(m[1]));
    for (const m of x.matchAll(new RegExp(`${S}, ${S}, ${S}\\)`, 'g'))) if (m.input.slice(0, m.index).match(/pl\([^']*$/)) [m[1], m[2], m[3]].forEach(k => used.add(k));
    const h = x.match(/HEAD = '([^']+)'/) || x.match(/OURS = '([^']+)'/); if (h) h[1].split('|').forEach(k => used.add(k)); }
  // Interní hodnoty se překládat nesmí, jinak se rozbijí data.
  for (const f of ['app.js', 'run.js', 'store.js', 'pics.js', 'core.js']) assert(!/(\b(kind|stage|type|mode|k|level): |stage = |includes\(|[!=]== )tr\(|tr\('den'\)/.test(fs.readFileSync(new URL(f, dir), 'utf8')), f + ' překládá interní hodnotu');
  const holes = s => [...new Set(s.match(/\{\d\}/g))].sort().join();
  for (const k of used) { assert(k in EN, 'chybí překlad: ' + k); assert.equal(holes(EN[k]), holes(k), k); }
  for (const k in EN) assert(used.has(k), 'překlad navíc: ' + k);
  I.setLang('en'); assert.equal(c.METHODS.karty[0], 'Cards'); assert.equal(c.SCALES.ss[0][0], 'A');
  const [a, b] = store.samples(); assert.equal(a.cards.length, 19); assert.equal(b.cards.length, 11); assert(!store.touched(a) && !store.touched(b)); assert(!/[ěščřžů]/.test(JSON.stringify([a.name, a.parts, b.name])));
  const own = c.parseNotes(c.prompt('X', '')); assert.deepEqual(own.map(x => [x.kind, x.w]), [['card', 2], ['open', 3]], 'formát z anglického promptu jde načíst'); assert.equal(own[0].wrong.length, 3); assert.equal(c.points(own[1].a).length, 2);
  const pr = c.parseNotes('# Cells\nMitosis is the process by which a cell divides into two identical daughter cells. The main reason is that the body needs to grow over time. The Berlin Wall fell in 1989 after weeks of protests across the country. A ribosome is a small structure that builds proteins from amino acids. This is a sentence that should not be used as a term.');
  assert.deepEqual(pr.filter(x => x.g).map(x => x.q), ['Mitosis', 'The Berlin Wall fell in […] after weeks of protests across the country.', 'Ribosome']);
  const y = c.parseSyllabus('Course: Modern History\nFinal exam: January 12, 2027, 60 points, multiple choice\nEssay 25 points\nParticipation 15 points\nA: 90-100\nB: 80-89\nC: 70-79\nWeek 1: The French Revolution\nWeek 2: Napoleon');
  assert.equal(y.name, 'Modern History'); assert.equal(y.exam, '2027-01-12'); assert.deepEqual(y.parts.map(p => [p.n, p.max, p.exam]), [['Exam', 60, true], ['Essay', 25, false], ['Participation', 15, false]]); assert.equal(y.scale.length, 3); assert.deepEqual(y.formats, ['abcd']); assert.deepEqual(y.topics, ['The French Revolution', 'Napoleon']);
  assert.equal(c.parseSyllabus('Exam on 3rd March 2027').exam, '2027-03-03'); assert(c.same('munich agreement', 'The Munich Agreement'));
  I.setLang('cs'); assert.equal(c.METHODS.karty[0], 'Kartičky'); assert.equal(c.SCALES.ss[0][0], '1'); assert.equal(store.samples()[0].cards.length, 19);
  console.log('angličtina:', used.size, 'textů');
}
