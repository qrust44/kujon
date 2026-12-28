// Učení: denní dávka, procvičování, spojovačka, ústní a zkouška nanečisto.
import { tr, getLang } from './i18n.js';
import * as C from './core.js';
import * as AI from './ai.js';
import { blot } from './blot.js';
import { buddy } from './pose.js';
import * as Streak from './streak.js';
import * as Say from './say.js';
import * as Pics from './pics.js';
import { app, $, esc, fmt, rich, pl, cards, KIND, save, render, toast, go, find, icon, dialog } from './ui.js';

const sub = () => find(app.run?.sid), get = id => sub()?.cards.find(c => c.id === id);
// Hotová věc dne. Když tím série dosáhne nálepky, ukáže se hned.
const did = (s, k) => { const t = C.today(), before = Streak.streak(); (s.did[t] ||= []).includes(k) || s.did[t].push(k); s.hist[t] = C.readiness(C.active(s), t); const st = Streak.earned(before); if (st) { app.sticker = st; toast(tr('Nová nálepka: {0}', st)); } };
const known = s => { const seen = C.active(s).filter(c => c.fs); return seen.length >= 4 ? seen : C.active(s); };

export function begin(s, type, mode, force) {
  app.sticker = null;
  const t = C.today(), base = { sid: s.id, type, seed: Math.random().toString(36).slice(2, 6), t0: Date.now() };
  if (type === 'den') {
    let q = C.queue(s, t, force); if (!q.length) return toast(tr('Na dnešek nic nezbývá.'));
    // Pět minut (v tramvaji, ve frontě): jen tolik z dnešní dávky, kolik se vejde, zbytek počká na později.
    if (mode === 'kratce') { let sec = 0; q = q.filter((c, i) => { const ok = i < 3 || sec < 300; sec += C.seconds(c); return ok; }); }
    app.run = { ...base, short: mode === 'kratce', q: q.map(c => ({ id: c.id, mode: C.pickMode(c, s, t) })) };
  } else if (type === 'cvik') {
    const q = known(s).filter(c => mode ? C.playable(c, mode, s.cards) : true).sort((a, b) => C.recall(a, t) - C.recall(b, t)).slice(0, 12);
    if (!q.length) return toast(tr('Na tenhle způsob zatím nemáš vhodné kartičky.'));
    app.run = { ...base, q: C.shuffle(q, base.seed).map(c => ({ id: c.id, mode: mode || C.pickMode(c, s, base.seed) })) };
  } else if (type === 'spoj') {
    const seenA = new Set(), q = C.shuffle(known(s).filter(c => c.kind === 'term'), base.seed).filter(c => !seenA.has(c.a) && seenA.add(c.a)).slice(0, 5);
    if (q.length < 3) return toast(tr('Spojovačka potřebuje aspoň tři pojmy.'));
    app.run = { ...base, ids: q.map(c => c.id), ok: [], bad: 0, sel: null };
  } else if (type === 'poslech') {
    const q = known(s).filter(c => c.kind !== 'pic').sort((a, b) => C.recall(a, t) - C.recall(b, t)).slice(0, 30);
    if (!q.length) return toast(tr('Zatím tu není co číst.'));
    app.run = { ...base, ids: q.map(c => c.id), at: 0, on: false, gap: 4 };
  } else if (type === 'ustni') {
    const q = C.shuffle(C.active(s).filter(c => c.kind === 'open'), base.seed).slice(0, 3);
    if (!q.length) return toast(tr('Zatím tu není žádná otevřená otázka.'));
    app.run = { ...base, ids: q.map(c => c.id), stage: 'tah', log: [], text: '', ticks: {} };
  } else {
    const F = s.formats.length ? s.formats : ['abcd', 'open'], pool = C.shuffle(C.active(s), base.seed), items = [];
    const wantOpen = F.some(f => f !== 'abcd'), opens = wantOpen ? pool.filter(c => c.kind === 'open').slice(0, 3) : [];
    for (const c of pool.filter(c => c.kind !== 'open')) {
      if (items.length >= 15) break;
      const can = [F.includes('abcd') && 'abcd', F.includes('abcd') && items.length % 4 === 3 && 'pravda', wantOpen && 'psani'].filter(m => m && C.playable(c, m, s.cards));
      if (can.length) items.push({ id: c.id, mode: can[items.length % can.length] });
    }
    items.push(...opens.map(c => ({ id: c.id, mode: 'slovy' })));
    if (items.length < 4) return toast(tr('Na zkoušku nanečisto je tu málo kartiček.'));
    app.run = { ...base, items, ans: {}, ticks: {}, notes: {}, stage: 'psani' };
  }
  app.run = { ...blank(), total: app.run.q?.length, done: 0, missed: 0, seen: {}, ...app.run }; go('uceni');
}
// Čte se jazykem kartiček: české poznámky česky, i když je aplikace v angličtině.
const tongue = s => getLang() === 'cs' || C.isCzech(s.cards.slice(0, 60).map(c => c.q + ' ' + c.a).join(' ')) ? 'cs' : 'en';
const blank = () => ({ show: false, text: '', ticks: {}, pick: null, ok: null, note: '', busy: false });

// Po dokončení nabídne rovnou další věc na dnešek, ať není potřeba ji hledat.
const back = () => { const n = app.next?.(app.run.sid); return `${n ? `<button class="btn big" data-a="${n.x.k}" data-id="${n.s.id}">${tr('Dál: {0}{1}', esc(n.x.n.toLowerCase()), n.s.id === app.run.sid ? '' : `, ${esc(n.s.name)}`)}</button>` : ''}<button class="btn${n ? ' line' : ' big'}" data-a="endrun">${tr('Hotovo')}</button>`; };
const end = (h, p, extra = '') => `<div class="wrap end">${buddy('jasa')}<h1>${h}</h1><p>${p}</p>${app.sticker ? `<p class="newstk"><i aria-hidden="true">★</i><span>${tr('Nová nálepka: {0}', esc(app.sticker))}</span></p>` : ''}<div class="row">${back()}${extra}</div></div>`;
const top = (n, of, right = '') => `<div class="row nowrap"><div class="prog" role="progressbar" aria-label="${tr('Postup')}" aria-valuemin="0" aria-valuemax="${of}" aria-valuenow="${n}"><i style="width:${n / of * 100}%"></i></div><span class="sm">${tr('{0} z {1}', n, of)}</span>${right}</div>`;
const ticks = (c, st, pre = '') => `<div class="ticks">${C.points(c.a).map((p, i) => `<label><input type="checkbox" id="t${pre}${i}" data-tick="${pre}${i}"${st[pre + i] ? ' checked' : ''}><span>${fmt(p)}</span></label>`).join('')}</div>`;
const share = (c, st, pre = '') => { const n = C.points(c.a).length; let k = 0; for (let i = 0; i < n; i++) if (st[pre + i]) k++; return k / n; };
const suggest = x => x < .5 ? 1 : x < 1 ? 2 : 3;
const truth = (c, seed) => C.hash(c.id + seed) % 2 === 0;
const claim = (c, s, seed) => truth(c, seed) ? c.a : C.wrongs(c, s.cards)[C.hash(seed + c.id) % C.wrongs(c, s.cards).length];
const LET = ['A', 'B', 'C', 'D'];

function gap(c, r) {
  const R = app.run, s = sub(); if (R.type !== 'den') return ''; if (r === 1) return tr('ještě dnes'); if (R.seen[c.id]) return tr('hotovo');
  const t = C.today(), d = C.dueDay(C.rate(c, r, t), s.exam, C.isCram(s, t)); if (!d) return tr('do zkoušky hotovo');
  const n = C.diff(t, d); return n === 1 ? tr('zítra') : tr('za {0}', pl(n, 'den', 'dny', 'dní'));
}
const rates = (c, sug) => `<div class="rates">${[tr('Nevím'), tr('Těžké'), tr('Vím'), tr('Snadné')].map((n, i) => `<button data-a="rate" data-r="${i + 1}" class="${sug === i + 1 ? 'sug' : ''}">${n}<small>${gap(c, i + 1)}</small></button>`).join('')}</div>`;

function vCards() {
  const R = app.run, s = sub();
  while (R.q.length && !get(R.q[0].id)) R.q.shift();
  if (!R.q.length) return end(R.short ? (C.queue(s, C.today()).length ? tr('Pět minut hotovo') : tr('Dnešní dávka hotová')) : R.type === 'den' ? tr('Dnešní dávka hotová') : tr('Procvičeno'), `${cards(R.total)}, ${R.missed ? `${tr('z toho')} ` + pl(R.missed, 'napoprvé nevyšla', 'napoprvé nevyšly', 'napoprvé nevyšlo') : tr('všechno na první pokus')}.`, R.undo ? `<button class="txt" data-a="undo">${tr('Vrátit poslední')}</button>` : '');
  const { id, mode } = R.q[0], c = get(id), seed = R.seed + (R.seen[id] || 0), w = C.written(c); let q = c.q, body = '', foot = '';
  const next = `<div class="row"><button class="btn big grow" data-a="next">${tr('Dál')}</button>${R.ok && mode !== 'psani' ? `<button class="btn line" data-a="guess">${tr('Byl to jen tip')}</button>` : ''}${R.ok === false && mode === 'psani' ? `<button class="btn line" data-a="accept1">${tr('Uznat jako správné')}</button>` : ''}</div>`;
  const verdict = R.ok === null ? '' : `<p class="verdict" role="status"><b>${R.ok ? tr('Správně.') : tr('Vedle.')}</b>${R.ok ? '' : ` ${tr('Správně je: {0}', fmt(mode === 'psani' ? w.a : c.a))}`}</p>`;
  if (mode === 'abcd') { body = `<div class="opts">${C.options(c, s.cards, seed).map((o, i) => `<button data-a="pick" data-i="${i}" ${R.pick !== null ? 'disabled' : ''} class="${R.pick === null ? '' : o.ok ? 'good' : R.pick === i ? 'bad' : ''}"><b>${LET[i]}</b><span>${fmt(o.t)}</span></button>`).join('')}</div>${verdict}`; foot = R.ok === null ? '' : next; }
  else if (mode === 'pravda') { body = `<div class="claim">${fmt(claim(c, s, seed))}</div>${verdict}`; foot = R.ok === null ? `<div class="duo"><button class="btn big" data-a="tf" data-v="1">${tr('Pravda')}</button><button class="btn big line" data-a="tf" data-v="">${tr('Lež')}</button></div>` : next; }
  else if (mode === 'psani') { q = w.q; body = R.ok === null ? `<form data-f="write"><label class="f"><span>${c.kind === 'term' ? tr('Který pojem to je?') : tr('Tvoje odpověď')}</span><input type="text" id="mine" autocomplete="off" autocapitalize="off" value="${esc(R.text)}"></label></form>` : `<p>${tr('Tvoje odpověď:')} <b>${esc(R.text) || tr('nic')}</b></p>${verdict}`; foot = R.ok === null ? `<button class="btn big wide" data-a="check">${tr('Zkontrolovat')}</button>` : next; }
  else if (mode === 'slovy') {
    body = !R.show ? `<label class="f"><span>${tr('Napiš, co víš. Klidně v bodech.')}</span><textarea id="mine">${esc(R.text)}</textarea></label>`
      : `${R.text.trim() ? `<div><div class="mut sm">${tr('Tvoje odpověď')}</div><div class="mine">${esc(R.text)}</div></div>` : ''}<div class="ans"><div class="row between"><b>${tr('Co z toho zaznělo?')}</b>${AI.has() && R.text.trim() && !R.note ? `<button class="btn line small" data-a="aigrade"${R.busy ? ' disabled' : ''}>${R.busy ? tr('Opravuju…') : tr('Nechat opravit AI')}</button>` : ''}</div>${ticks(c, R.ticks)}${R.note ? `<p class="mine">${esc(R.note)}</p>` : ''}</div>`;
    foot = R.show ? rates(c, suggest(share(c, R.ticks))) : `<button class="btn big wide" data-a="show">${tr('Porovnat s odpovědí')}</button>`;
  } else { body = R.show && c.kind !== 'pic' ? `<div class="ans">${rich(c.a)}</div>` : ''; foot = R.show ? rates(c, 3) : `<button class="btn big wide" data-a="show">${tr('Ukázat odpověď')}</button>`; }
  const label = mode === 'pravda' ? tr('Pravda, nebo lež?') : mode === 'psani' ? tr('Napiš odpověď') : mode === 'abcd' ? tr('Vyber správnou možnost') : KIND[c.kind];
  return `<div class="wrap study"><article class="card${R.flip ? ' flip' : R.show || R.ok !== null ? '' : ' deal'}" style="--left:${Math.min(2, R.q.length - 1)}"><div class="row between nowrap top"><div class="mut sm">${label}${c.topic ? ' · ' + esc(c.topic) : ''}</div>${Say.can ? `<button class="icb ear" data-a="speak" aria-label="${tr('Přečíst nahlas')}" title="${tr('Přečíst nahlas')}">${icon('sound')}</button>` : ''}</div><div class="q${q.length > 80 ? ' long' : ''}">${fmt(q)}</div>${c.kind === 'pic' ? Pics.show(s, c, R.show || R.ok !== null) : ''}${body}</article>${mode === 'psani' && R.ok === null ? foot : `<div class="foot">${foot}</div>`}</div>`;
}
function rateIt(r) {
  Say.stop(); const R = app.run, s = sub(), it = R.q[0], c = get(it.id), t = C.today(), i = s.cards.indexOf(c), first = !R.seen[c.id], { undo, ...prev } = R;
  R.undo = { run: structuredClone(prev), card: structuredClone(c), did: structuredClone(s.did) };
  // Do plánu se počítá jen první odpověď dne v denní dávce.
  if (first && R.type === 'den') { s.cards[i] = C.rate(c, r, t); s.hist[t] = C.readiness(C.active(s), t); }
  if (first && r === 1) R.missed++;
  R.seen[c.id] = (R.seen[c.id] || 0) + 1; R.q.shift();
  if (r === 1 && R.seen[c.id] < 6) R.q.splice(Math.min(4, R.q.length), 0, it); else R.done++;
  Object.assign(R, blank()); if (!R.q.length && R.type === 'den') did(s, R.short && C.queue(s, t).length ? 'kratce' : 'den'); save(); render(); scrollTo(0, 0);
}

function vSpoj() {
  const R = app.run, s = sub(), l = R.ids.map(get).filter(Boolean);
  if (R.end) return end(tr('{0} sekund', R.end), `${R.bad ? pl(R.bad, 'chyba', 'chyby', 'chyb') : tr('Bez chyby')}. ${R.rec ? tr('To je nový rekord!') : s.best ? tr('Rekord je {0} s.', s.best) : ''}`, `<button class="btn line" data-a="again">${tr('Ještě jednou')}</button>`);
  const it = (c, side) => `<button data-a="match" data-side="${side}" data-id="${c.id}" aria-pressed="${R.sel === side + c.id}" ${R.ok.includes(c.id) ? 'disabled class="good"' : ''}>${fmt(side === 'l' ? c.q : c.a)}</button>`;
  return `<div class="wrap study wide1"><div class="row between"><h2>${tr('Spoj pojem s významem')}</h2><b id="clock" class="num"></b></div><div class="match" id="match"><div>${C.shuffle(l, R.seed).map(c => it(c, 'l')).join('')}</div><div>${C.shuffle(l, R.seed + 'x').map(c => it(c, 'r')).join('')}</div></div></div>`;
}
function match(b) {
  const R = app.run, s = sub(), k = b.dataset.side + b.dataset.id;
  if (!R.sel || R.sel[0] === k[0]) { R.sel = R.sel === k ? null : k; return render(); }
  if (R.sel.slice(1) === b.dataset.id) {
    R.ok.push(b.dataset.id); R.sel = null;
    if (R.ok.length === R.ids.length) { R.end = Math.max(1, Math.round((Date.now() - R.t0) / 1000)); R.rec = !R.bad && (!s.best || R.end < s.best); if (R.rec) s.best = R.end; did(s, 'spoj'); save(); }
    return render();
  }
  R.bad++; R.sel = null; render(); $('#match').classList.add('no'); toast(tr('Tohle k sobě nepatří.'));
}

/* poslech: otázka, pauza, odpověď, a dál sám od sebe */
let loop = 0, lock = null;
const wait = s => new Promise(ok => setTimeout(ok, s * 1000));
export const quiet = () => { loop++; Say.stop(); lock?.release?.().catch(() => { }); lock = null; if (app.run?.on) app.run.on = false; };
async function play() {
  quiet(); const R = app.run, me = loop, live = () => me === loop && app.run === R; R.on = true; R.end = false;
  navigator.wakeLock?.request('screen').then(l => live() ? lock = l : l.release()).catch(() => { });
  while (live()) {
    const c = get(R.ids[R.at]);
    if (c) {
      R.show = false; render(); await Say.say(c.kind === 'cloze' ? (tongue(sub()) === 'cs' ? 'Doplň: ' : 'Fill in: ') + c.q : c.q, tongue(sub())); if (!live()) return; await wait(R.gap); if (!live()) return;
      R.show = true; render(); await Say.say(c.a, tongue(sub())); if (!live()) return; await wait(1.2); if (!live()) return;
    }
    if (R.at + 1 >= R.ids.length) { quiet(); R.end = true; return render(); }
    R.at++;
  }
}
const skip = n => () => { const R = app.run, on = R.on; quiet(); R.at = Math.min(R.ids.length - 1, Math.max(0, R.at + n)); R.show = false; on ? play() : render(); };
function vPoslech() {
  const R = app.run; if (R.end) return end(tr('Doposloucháno'), tr('{0}. Do plánu se to nepočítá, je to opakování navíc.', cards(R.ids.length)), `<button class="btn line" data-a="again">${tr('Pustit znovu')}</button>`);
  const c = get(R.ids[R.at]); if (!c) return end(tr('Kartička zmizela'), tr('Mezitím je smazaná.'));
  return `<div class="wrap study"><article class="card"><div class="mut sm">${tr('Poslech{0}', c.topic ? ' · ' + esc(c.topic) : '')}</div><div class="q${c.q.length > 80 ? ' long' : ''}">${fmt(c.q)}</div>${R.show ? `<div class="ans">${rich(c.a)}</div>` : ''}</article>
<div class="f"><span>${tr('Pauza na přemýšlení')}</span><div class="pick">${[2, 4, 8].map(n => `<button data-a="gap" data-v="${n}" aria-pressed="${R.gap === n}">${n} s</button>`).join('')}</div></div>${Say.speaks(tongue(sub())) ? '' : `<p class="mine" style="margin-top:14px">${tr('Zařízení nemá český hlas, výslovnost bude divná. Přidáš ho v nastavení telefonu nebo počítače u převodu textu na řeč.')}</p>`}<p class="sm mut" style="margin-top:14px">${tr('Nech rozsvícenou obrazovku, po zamčení telefon čtení většinou zastaví.')}</p>
<div class="foot"><div class="trio"><button class="btn line" data-a="prev"${R.at ? '' : ' disabled'}>${tr('Zpět')}</button><button class="btn big" data-a="${R.on ? 'pause' : 'play'}">${R.on ? tr('Zastavit') : tr('Pustit')}</button><button class="btn line" data-a="skip"${R.at + 1 < R.ids.length ? '' : ' disabled'}>${tr('Další')}</button></div></div></div>`;
}

function vUstni() {
  const R = app.run, s = sub(), c = R.id && get(R.id);
  if (R.stage === 'tah') return `<div class="wrap study wide1 gap"><h1>${tr('Vytáhni si otázku')}</h1><p>${tr('Jako u zkoušky: nevíš, co na tebe čeká. Pak odpovídej nahlas.')}</p><div class="lots">${R.ids.map((id, i) => `<button data-a="draw" data-id="${id}" aria-label="${tr('Lístek {0}', i + 1)}">${blot('kouka', false)}<span>${i + 1}</span></button>`).join('')}</div></div>`;
  if (!c) return end(tr('Otázka zmizela'), tr('Kartička je mezitím smazaná.'));
  const head = `<div class="row between"><span class="mut2">${tr('Ústní nanečisto')}</span><b id="clock" class="num"></b></div>`;
  if (R.stage === 'odpoved') return `<div class="wrap study">${head}<article class="card"><div class="mut sm">${esc(c.topic)}</div><div class="q">${fmt(c.q)}</div><p class="mut">${tr('Pár minut si to rozmysli, pak mluv nahlas aspoň tři minuty. {0}', AI.has() ? tr('Když odpověď zkráceně napíšeš, zkoušející se tě doptá.') : tr('Sem si můžeš psát osnovu.'))}</p><label class="f"><span>${tr('Osnova nebo odpověď')}</span><textarea id="mine">${esc(R.text)}</textarea></label></article><div class="row">${AI.has() ? `<button class="btn big" data-a="ask"${R.busy ? ' disabled' : ''}>${R.busy ? tr('Zkoušející přemýšlí…') : tr('Odpovědět zkoušejícímu')}</button>` : ''}<button class="btn big ${AI.has() ? 'line' : ''}" data-a="oralend">${tr('Porovnat s tím, co mělo zaznít')}</button></div></div>`;
  if (R.stage === 'doptani') return `<div class="wrap study">${head}<article class="card"><div class="q long">${fmt(c.q)}</div><div class="talk">${R.log.map((t, i) => `<div class="${i % 2 ? 'ex' : 'me'}"><span class="mut sm">${i % 2 ? tr('Zkoušející') : tr('Ty')}</span><p>${esc(t)}</p></div>`).join('')}</div><label class="f"><span>${tr('Tvoje odpověď')}</span><textarea id="mine" style="min-height:100px">${esc(R.text)}</textarea></label></article><div class="row"><button class="btn big" data-a="ask"${R.busy ? ' disabled' : ''}>${R.busy ? tr('Zkoušející přemýšlí…') : R.log.length >= 4 ? tr('Odpovědět a skončit') : tr('Odpovědět')}</button><button class="btn big line" data-a="oralend">${tr('Ukončit zkoušku')}</button></div></div>`;
  return `<div class="wrap study"><article class="card"><div class="mut sm">${tr('Co mělo zaznít')}</div><div class="q long">${fmt(c.q)}</div><div class="ans">${ticks(c, R.ticks)}${R.busy ? `<p>${tr('Zkoušející hodnotí…')}</p>` : ''}${R.note ? `<p class="mine">${esc(R.note)}</p>` : ''}</div></article><div class="row"><button class="btn big" data-a="oralsave">${tr('Hotovo')}</button><button class="btn line" data-a="again">${tr('Vytáhnout další')}</button></div></div>`;
}
async function ai(fn) { const R = app.run; R.busy = true; render(); try { await fn(R); } catch (e) { toast(AI.why(e)); } R.busy = false; if (app.run === R) render(); }
const oralEnd = () => { const R = app.run, c = get(R.id); if (R.text.trim()) { R.log.push(R.text.trim()); R.text = ''; } R.stage = 'vysledek'; const said = R.log.filter((_, i) => !(i % 2)).join('\n'); if (AI.has() && said) ai(async r => { const g = await AI.grade(c.q, C.points(c.a), said); g.hit.forEach(i => r.ticks[i] = true); r.note = g.note; }); else render(); };

function score(R, s) {
  let got = 0, max = 0; const rows = R.items.map((it, i) => {
    const c = s.cards.find(x => x.id === it.id); if (!c) return null; const a = R.ans[i], sd = R.seed + i; let v = 0, m = 1;
    if (it.mode === 'abcd') v = +!!C.options(c, s.cards, sd)[a]?.ok; else if (it.mode === 'pravda') v = +(a !== undefined && a !== '' && (a === '1') === truth(c, sd)); else if (it.mode === 'psani') v = +(R.ticks['w' + i] || C.same(a || '', C.written(c).a)); else { m = 3; v = 3 * share(c, R.ticks, i + '-'); }
    got += v; max += m; return { c, a, v, m, it, i, sd };
  }).filter(Boolean); return { rows, got, max, pct: max ? got / max : 0 };
}
function vTest() {
  const R = app.run, s = sub(), { rows, pct } = score(R, s);
  if (R.stage === 'hotovo') { const g = C.gradeFor(s, pct), G = C.grades(s); return `<div class="wrap end">${buddy(pct >= .5 ? 'absolvent' : 'rozlity')}<h1>${Math.round(pct * 100)} %</h1><p>${tr('U skutečné zkoušky by to bylo asi {0} z {1} bodů{2}.{3}', Math.round(pct * G.E), G.E, g ? `${tr(', celkem na')} <b>${esc(g)}</b>` : tr(', a to by na složení nestačilo'), G.open ? ` ${tr('Části, které ještě nemáš obodované, v tom nejsou.')}` : '')}</p><div class="row">${back()}<button class="btn line" data-a="again">${tr('Jiný test')}</button></div></div>`; }
  const done = R.stage !== 'psani', openTxt = rows.some(r => r.it.mode === 'slovy' && (r.a || '').trim());
  return `<div class="wrap study"><div class="row between"><h1 class="mid">${tr('Zkouška nanečisto')}</h1><b id="clock" class="num"></b></div><p>${done ? tr('Opravené. U otevřených otázek odškrtni, co ti zaznělo.') : tr('{0}. Odpovědi se ukážou až po odevzdání.', pl(rows.length, 'otázka', 'otázky', 'otázek'))}</p>${done && AI.has() && openTxt && !R.graded ? `<button class="btn line" data-a="aitest"${R.busy ? ' disabled' : ''}>${R.busy ? tr('Opravuju…') : tr('Otevřené nechat opravit AI')}</button>` : ''}
<div class="sheet paper"><ol>${rows.map(({ c, a, v, m, it, i, sd }) => {
    const w = C.written(c), q = it.mode === 'psani' ? w.q : c.q; let b;
    if (it.mode === 'abcd') b = C.options(c, s.cards, sd).map((o, j) => `<label class="${done ? o.ok ? 'good' : +a === j ? 'bad' : '' : ''}"><input type="radio" name="q${i}" id="q${i}-${j}" value="${j}" data-ans="${i}"${String(a) === String(j) ? ' checked' : ''}${done ? ' disabled' : ''}><span>${fmt(o.t)}</span></label>`).join('');
    else if (it.mode === 'pravda') b = `<p class="claim">${fmt(claim(c, s, sd))}</p>` + [['1', tr('Pravda')], ['0', tr('Lež')]].map(([k, n]) => `<label class="${done ? (k === '1') === truth(c, sd) ? 'good' : a === k ? 'bad' : '' : ''}"><input type="radio" name="q${i}" id="q${i}-${k}" value="${k}" data-ans="${i}"${a === k ? ' checked' : ''}${done ? ' disabled' : ''}><span>${n}</span></label>`).join('') + (done && !truth(c, sd) ? `<p class="mut">${tr('Správně: {0}', fmt(c.a))}</p>` : '');
    else if (it.mode === 'psani') b = done ? `<p>${tr('Tvoje odpověď:')} <b>${esc(a) || tr('nic')}</b>${v ? '' : `${tr('. Správně:')} <b>${fmt(w.a)}</b>`}</p>${!C.same(a || '', w.a) && a ? `<label><input type="checkbox" id="w${i}" data-tick="w${i}"${R.ticks['w' + i] ? ' checked' : ''}><span>${tr('Uznat')}</span></label>` : ''}` : `<input type="text" id="a${i}" data-ans="${i}" autocomplete="off" aria-label="${tr('Odpověď')}" value="${esc(a)}">`;
    else b = done ? `${a ? `<div class="mine">${esc(a)}</div>` : ''}${ticks(c, R.ticks, i + '-')}${R.notes[i] ? `<p class="mine">${esc(R.notes[i])}</p>` : ''}` : `<textarea id="a${i}" data-ans="${i}" aria-label="${tr('Odpověď')}">${esc(a)}</textarea>`;
    return `<li><div class="row between nowrap top"><b>${fmt(q)}</b><span class="mut sm pts">${done ? tr('{0} z {1}', Math.round(v * 10) / 10, m) : tr('{0} b.', m)}</span></div>${c.kind === 'pic' ? Pics.show(s, c, done) : ''}${b}</li>`;
  }).join('')}</ol></div>${done ? `<button class="btn big wide" data-a="testsave">${tr('Uložit výsledek {0} %', Math.round(pct * 100))}</button>` : `<button class="btn big wide" data-a="submit">${tr('Odevzdat')}</button>`}</div>`;
}

export const view = () => { const R = app.run; if (!R || !sub()) return ''; return { den: vCards, cvik: vCards, spoj: vSpoj, ustni: vUstni, test: vTest, poslech: vPoslech }[R.type](); };
const auto = ok => { const R = app.run; if (R.ok !== null) return; R.ok = ok; render(); };
// Lišta při učení: zavřít, postup, vrátit.
export const bar = () => { const R = app.run, s = sub(); return `<button class="icb" data-a="${R.type === 'test' && R.stage !== 'hotovo' ? 'askend' : 'endrun'}" aria-label="${tr('Ukončit učení')}" title="${tr('Ukončit učení')}">${icon('x')}</button>${R.q?.length ? top(R.done, R.total) : R.type === 'poslech' && !R.end ? top(R.at + 1, R.ids.length) : `<b class="grow">${esc(s?.name)}</b>`}${R.undo && R.q?.length ? `<button class="icb" data-a="undo" aria-label="${tr('Vrátit poslední kartičku')}" title="${tr('Vrátit poslední kartičku')}">${icon('undo')}</button>` : ''}`; };
export const act = {
  askend: () => Object.values(app.run.ans).some(Boolean) ? dialog(`<div class="gap"><h2>${tr('Zahodit rozdělaný test?')}</h2><p>${tr('Odpovědi se neuloží.')}</p><div class="row"><button class="btn" data-a="close">${tr('Pokračovat v testu')}</button><button class="btn line" data-a="dropend">${tr('Zahodit')}</button></div></div>`) : act.endrun(), dropend: () => { $('#dlg').close(); act.endrun(); },
  show: () => { app.run.show = true; app.run.flip = 1; render(); app.run.flip = 0; }, rate: b => rateIt(+b.dataset.r), next: () => rateIt(app.run.ok ? 3 : 1), guess: () => rateIt(1), accept1: () => rateIt(3),
  pick: b => { const R = app.run, c = get(R.q[0].id); if (R.pick !== null) return; R.pick = +b.dataset.i; auto(C.options(c, sub().cards, R.seed + (R.seen[c.id] || 0))[R.pick].ok); },
  tf: b => { const R = app.run, c = get(R.q[0].id); auto(!!b.dataset.v === truth(c, R.seed + (R.seen[c.id] || 0))); },
  check: () => auto(C.same(app.run.text, C.written(get(app.run.q[0].id)).a)),
  undo: () => { const u = app.run.undo, s = sub(), i = s.cards.findIndex(c => c.id === u.card.id); if (i >= 0) s.cards[i] = u.card; s.did = u.did; app.run = { ...u.run, undo: null }; save(); render(); },
  aigrade: () => { const c = get(app.run.q[0].id); ai(async R => { const g = await AI.grade(c.q, C.points(c.a), R.text); g.hit.forEach(i => R.ticks[i] = true); R.note = g.note || tr('Opraveno.'); }); },
  match, again: () => { const R = app.run, s = sub(); begin(s, R.type); render(); },
  draw: b => { Object.assign(app.run, { id: b.dataset.id, stage: 'odpoved', t0: Date.now() }); render(); },
  ask: () => { const R = app.run, c = get(R.id); if (!R.text.trim()) return toast(tr('Napiš aspoň stručnou odpověď.')); if (R.log.length >= 4) return oralEnd(); const said = R.text.trim(); ai(async r => { const q = await AI.examiner(sub(), c, [...r.log, said]); r.log.push(said, q); r.text = ''; r.stage = 'doptani'; }); },
  oralend: oralEnd, oralsave: () => { did(sub(), 'ustni'); save(); act.endrun(); },
  submit: () => { app.run.stage = 'oprava'; app.run.time = Date.now() - app.run.t0; render(); scrollTo(0, 0); },
  aitest: () => ai(async R => { const s = sub(); for (const [i, it] of R.items.entries()) if (it.mode === 'slovy' && (R.ans[i] || '').trim()) { const c = get(it.id), g = await AI.grade(c.q, C.points(c.a), R.ans[i]); g.hit.forEach(k => R.ticks[i + '-' + k] = true); R.notes[i] = g.note; } R.graded = true; }),
  testsave: () => { const s = sub(), R = app.run, x = score(R, s); s.tests.push({ day: C.today(), pct: Math.round(x.pct * 1000) / 1000, n: x.rows.length }); did(s, 'test'); R.stage = 'hotovo'; save(); render(); scrollTo(0, 0); },
  play, pause: () => { quiet(); render(); }, skip: skip(1), prev: skip(-1), gap: b => { app.run.gap = +b.dataset.v; render(); },
  speak: () => { const R = app.run, c = get(R.q[0].id); Say.say((R.q[0].mode === 'psani' ? C.written(c).q : c.q) + (R.show || R.ok !== null ? '\n' + (R.q[0].mode === 'psani' ? C.written(c).a : c.a) : ''), tongue(sub())); },
  endrun: () => { quiet(); const f = app.run?.from; app.run = null; go(f || 'zkousky'); },
};
export function input(t) {
  const R = app.run; if (!R) return false;
  if (t.id === 'mine') R.text = t.value; else if (t.dataset.ans) R.ans[t.dataset.ans] = t.value;
  else if (t.dataset.tick) { R.ticks[t.dataset.tick] = t.checked; if (R.type === 'test') render(); else if (R.q) { const g = suggest(share(get(R.q[0].id), R.ticks)); document.querySelectorAll('.rates button').forEach(b => b.classList.toggle('sug', +b.dataset.r === g)); } }
  else return false; return true;
}
export function key(e) {
  const R = app.run; if (!R?.q?.length || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('textarea,input')) return;
  const { mode } = R.q[0], go1 = e.key === ' ' || e.key === 'Enter';
  if (e.target.closest('button') && go1) return;
  if (R.show && /^[1-4]$/.test(e.key)) rateIt(+e.key);
  else if (R.ok !== null && go1) { e.preventDefault(); act.next(); }
  else if (mode === 'abcd' && R.pick === null) { const i = ['1', '2', '3', '4'].indexOf(e.key) + 1 || 'abcd'.indexOf(e.key.toLowerCase()) + 1; const b = i && document.querySelectorAll('.opts button')[i - 1]; if (b) act.pick(b); }
  else if (['karty', 'slovy'].includes(mode) && !R.show && go1) { e.preventDefault(); act.show(); }
}
setInterval(() => { const e = $('#clock'), R = app.run; if (!e || !R) return; const s = Math.floor((R.time ?? Date.now() - R.t0) / 1000); e.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
