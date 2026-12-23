import * as C from './core.js';
import * as AI from './ai.js';
import * as Files from './files.js';
import * as store from './store.js';
import * as Run from './run.js';
import * as Pics from './pics.js';
import * as Say from './say.js';
import { parseTable } from './table.js';
import { calendar } from './cal.js';
import { blot } from './blot.js';
import { buddy, hop, peek, pose } from './pose.js';
import { NAME, VERSION, STATE, app, $, esc, fmt, pl, cards, KIND, save, render, toast, go, dialog, copy, find, icon } from './ui.js';

const main = $('#app'), WD = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'], MON = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const T = () => C.today(), date = d => { const [, m, x] = d.split('-').map(Number); return `${x}. ${m}.`; };
const mins = s => s < 60 ? 'chvilka' : `asi ${Math.round(s / 60)} min`, pc = x => Math.round(x * 100) + ' %', nn = x => String(x).replace('.', ',');
const zk = (s, e) => (s.level === 'vs' ? 'zkoušk' : 'písemk') + e, Zk = (s, e) => (s.level === 'vs' ? 'Zkoušk' : 'Písemk') + e;
const TABS = { prehled: 'Přehled', plan: 'Plán', uceni: 'Učení', materialy: 'Materiály', zkouska: 'Nastavení' };
const PARTS = { prehled: 'Přehled', plan: 'Plán', uceni: 'Způsoby učení', karticky: 'Kartičky', obrazky: 'Obrázky', tahak: 'Tahák', materialy: 'Materiály', kontrola: 'Ke kontrole', zkouska: 'Nastavení' };
const UNDER = { karticky: 'uceni', psat: 'uceni', obrazky: 'uceni', tahak: 'uceni', kontrola: 'materialy' };
let query = '', seek = '';
const route = () => { const h = location.hash.slice(1); let m; if (h === 'uceni' && app.run && find(app.run.sid)) return { v: 'uceni' }; if ((m = h.match(/^p-([a-z0-9]+)-([a-z]+)$/i)) && find(m[1])) return { v: 'p', s: find(m[1]), tab: TABS[m[2]] || UNDER[m[2]] ? m[2] : 'prehled' }; return { v: ['novy', 'data'].includes(h) ? h : 'zkousky' }; };
const cur = app.cur = () => route().s, obj = () => route().v === 'novy' ? app.wiz : cur();
const days = s => s.exam ? C.diff(T(), s.exam) : null;
const left = s => { const D = days(s); return D === null ? 'bez termínu' : D < 0 ? 'proběhla' : D === 0 ? 'dnes' : D === 1 ? 'zítra' : `za ${pl(D, 'den', 'dny', 'dní')}`; };

/* ---------- společné kusy ---------- */
const leaf = s => { if (!s.exam) return '<div class="leaf"><span>termín</span><b>?</b></div>'; const [, m, d] = s.exam.split('-').map(Number); return `<div class="leaf"><span>${MON[m - 1]}</span><b>${d}</b></div>`; };
const bar = x => `<div class="bar"><i style="width:${x * 100}%"></i></div>`;
const chips = (k, all, sel, multi) => `<div class="pick">${Object.entries(all).map(([v, n]) => `<button type="button" data-a="${multi ? 'tog' : 'setk'}" data-k="${k}" data-v="${v}" aria-pressed="${multi ? sel.includes(v) : String(sel) === v}">${esc(n)}</button>`).join('')}</div>`;
function agenda(s) {
  const t = T(), q = C.queue(s, t), done = s.did[t] || [], out = [], ms = C.milestones(s)[t] || [], D = days(s); if (D !== null && D < 0) return out;
  if (s.inbox.length) out.push({ k: 'kontrola', n: 'Kontrola nových kartiček', d: `${cards(s.inbox.length)} z materiálů, vyházíš ty špatné`, sec: Math.min(600, s.inbox.length * 4) });
  const nw = q.filter(c => !c.fs).length;
  if (q.length) out.push({ k: 'den', n: 'Dnešní dávka', d: `${cards(q.length)}, ${nw ? `z toho ${pl(nw, 'nová', 'nové', 'nových')}, ` : ''}${mins(q.reduce((a, c) => a + C.seconds(c), 0))}`, sec: q.reduce((a, c) => a + C.seconds(c), 0) });
  else if (done.includes('den')) out.push({ k: 'den', n: 'Dnešní dávka', d: 'hotovo', done: true, sec: 0 });
  if (s.methods.includes('spoj') && !C.isOff(s, t) && C.active(s).filter(c => c.kind === 'term' && c.fs).length >= 4) out.push({ k: 'spoj', n: 'Spojovačka', d: 'krátká hra na čas, asi minuta', done: done.includes('spoj'), sec: 60 });
  for (const k of ms) out.push({ k, n: C.METHODS[k][0], d: k === 'test' ? 'zjistíš, kde ztrácíš body, asi 10 min' : 'jedna otázka nahlas, asi 10 min', done: done.includes(k), sec: 600 });
  return out;
}
app.next = id => { for (const s of [find(id), ...byDate()]) if (s) { const x = agenda(s).find(x => !x.done); if (x) return { s, x }; } return null; };
const todo = s => agenda(s).filter(x => !x.done).reduce((a, x) => a + x.sec, 0);
const plan = (fc, lbl) => { const max = Math.max(1, ...fc.map(d => d.sec)); return `<div class="plan" role="img" aria-label="Minuty učení po dnech: ${fc.slice(0, 14).map(d => `${date(d.day)} ${Math.round(d.sec / 60)}`).join(', ')}">${fc.map((d, i) => `<div style="height:${d.sec / max * 100}%" title="${date(d.day)}: ${d.sec ? mins(d.sec) : 'volno'}"${i ? '' : ' class="now"'}></div>`).join('')}</div><div class="axis"><b>dnes ${Math.ceil(fc[0].sec / 60)} min</b><span>${lbl}</span></div>`; };
const needs = (s, r, E) => !r.can ? 'už nevyjde' : r.worst <= 0 ? 'máš jistou' : r.best === r.worst ? `aspoň ${nn(r.best)} z ${nn(E)} bodů` : r.sure ? `${nn(r.best)} až ${nn(r.worst)} z ${nn(E)} bodů` : `aspoň ${nn(r.best)} z ${nn(E)} bodů`;
function ladder(s) {
  const G = C.grades(s); return `<ul class="ladder">${G.rows.map(r => `<li class="${s.goal === r.g ? 'goal' : ''}${r.can ? '' : ' off'}"><b>${esc(r.g)}</b><div class="rng"><i style="left:${Math.min(100, r.best / (G.E || 1) * 100)}%"></i></div><span>${needs(s, r, G.E)}</span></li>`).join('')}</ul>${G.open ? `<p class="mut sm">Tmavá část začíná u bodů, které stačí, když ze zbylých částí (${nn(G.open)} b.) dostaneš všechno.</p>` : ''}`;
}
function goalLine(s) { const G = C.grades(s), r = G.rows.find(x => x.g === s.goal); return r ? `Na ${s.level === 'vs' ? '' : 'známku '}${esc(r.g)}: ${needs(s, r, G.E)}` : ''; }

/* ---------- obsah: stálá orientace, na telefonu pod tlačítkem ---------- */
const byDate = () => app.S.subjects.slice().sort((a, b) => { const x = days(a), y = days(b); return (x === null ? 1e4 : x < 0 ? 2e4 - x : x) - (y === null ? 1e4 : y < 0 ? 2e4 - y : y); });
const short = s => { const D = days(s); return D === null ? 'bez data' : D < 0 ? 'po zkoušce' : D === 0 ? 'dnes' : D === 1 ? 'zítra' : `${D} ${pl(D, 'den', 'dny', 'dní').split(' ')[1]}`; };
function index(r) {
  const a = (h, n, on, x = '', c = '') => `<a href="#${h}"${on ? ' aria-current="page"' : ''}${c ? ` class="${c}"` : ''}><span>${n}</span>${x}</a>`, L = byDate();
  return `<nav class="index" id="index" aria-label="Obsah">${a('zkousky', 'Dnes a zkoušky', r.v === 'zkousky')}
<h2>Předměty</h2>${L.length ? `<ul>${L.map(s => { const on = r.s === s, n = { karticky: s.cards.length, materialy: s.materials.length, ...(s.inbox.length ? { kontrola: s.inbox.length } : {}), ...(s.pics.length ? { obrazky: s.pics.length } : {}) }; return `<li>${a(`p-${s.id}-prehled`, esc(s.name), false, `<i>${short(s)}</i>`, on ? 'sub open' : 'sub')}${on ? `<div class="sect">${Object.entries(PARTS).filter(([k]) => k !== 'kontrola' || s.inbox.length).map(([k, l]) => a(`p-${s.id}-${k}`, l, r.tab === k, k in n ? `<i>${n[k]}</i>` : '')).join('')}</div>` : ''}</li>`; }).join('')}</ul>` : '<p>Zatím žádný.</p>'}
${a('novy', '+ Přidat předmět', r.v === 'novy')}<h2>Aplikace</h2>${a('data', 'Data a nastavení', r.v === 'data')}</nav>`;
}

/* ---------- přehled zkoušek ---------- */
const WHEN = s => { const D = days(s); return D === null ? 'Bez termínu' : D < 0 ? 'Po zkoušce' : D <= 7 ? 'Do týdne' : D <= 31 ? 'Do měsíce' : 'Později'; };
function vHome() {
  const L = byDate(), t = T();
  if (!L.length) return `<div class="wrap hero"><div class="gap"><h1>Z čeho tě čeká zkouška?</h1><p>Zadej předmět a datum, nahraj materiály a ${NAME} ti udělá plán, kartičky i testy.</p><div class="row"><a class="btn big" href="#novy">Přidat předmět</a><button class="txt" data-a="samples">Načíst ukázky</button></div></div>${buddy('vyhlizi')}</div>`;
  const live = L.filter(s => days(s) === null || days(s) >= 0), sec = live.reduce((a, s) => a + todo(s), 0), n = live.filter(s => todo(s)).length;
  const sum = Array.from({ length: 14 }, (_, i) => ({ day: C.addDays(t, i), sec: 0 }));
  live.forEach(s => C.forecast(s, t, 14).forEach((d, i) => { if (sum[i]) sum[i].sec += d.sec; }));
  const now = live.flatMap(s => agenda(s).filter(x => !x.done).map(x => [s, x])), G = {}; for (const s of L) (G[WHEN(s)] ||= []).push(s);
  return `<div class="wrap"><div class="hero${sec ? ' jizda' : ''}"><div class="gap"><h1>${sec ? `Dnes ${mins(sec)} učení` : 'Na dnešek máš hotovo'}</h1><p>${sec ? `${n === 1 ? 'Čeká jeden předmět.' : n < 5 ? `Čekají ${n} předměty.` : `Čeká ${n} předmětů.`} Začni tím, co je nejblíž.` : 'Můžeš si něco procvičit navíc, nebo si dát volno.'}</p><div class="row">${sec ? `<button class="btn big" data-a="den" data-id="${(live.find(s => C.queue(s, t).length) || live.find(s => todo(s))).id}">Začít se učit</button>` : ''}</div></div>${buddy(sec ? 'jede' : 'jasa')}</div></div>
${now.length ? `<section class="wrap"><h2>Na dnešek</h2><ol class="todo today">${now.map(([s, x], i) => `<li><div><b>${esc(s.name)}</b><span>${x.n}: ${x.d}</span></div><button class="btn small${i ? ' line' : ''}" data-a="${x.k}" data-id="${s.id}" aria-label="Začít: ${esc(s.name)}, ${x.n}">Začít</button></li>`).join('')}</ol></section>` : ''}
<section class="wrap"><div class="row between"><h2>Zkoušky podle data</h2><a class="btn line small" href="#novy">${icon('plus')}Předmět</a></div>${Object.entries(G).map(([w, l]) => `<div class="when"><h3>${w}</h3><div class="exams">${l.map(s => {
    const D = days(s), r = C.readiness(C.active(s), t), a = agenda(s).filter(x => !x.done); return `<a class="sheet exam" href="#p-${s.id}-prehled">${peek(D !== null && D < 0 ? 'rad' : a.length ? D !== null && D <= 3 ? 'panika' : 'cte' : s.cards.length ? 'spi' : 'cte')}${leaf(s)}<div class="gap sm2"><div><h2>${esc(s.name)}</h2><p class="mut">${Zk(s, 'a')} ${left(s)}${C.isCram(s, t) ? ', nalejvárna' : ''}${s.sample ? ' · ukázka' : ''}</p></div><div class="row nowrap"><span class="sm">umíš</span>${bar(r)}<b class="num">${pc(r)}</b></div>${D !== null && D < 0 || a.length ? '' : `<p>${s.cards.length ? 'Dnes hotovo.' : 'Chybí materiály.'}</p>`}${s.goal ? `<p class="mut sm">${goalLine(s)}</p>` : ''}</div></a>`;
  }).join('')}</div></div>`).join('')}</section>
${sum.some(d => d.sec) ? `<section class="wrap"><div class="sheet"><h2>Příštích 14 dní dohromady</h2><p class="mut sm">Kolik minut denně ti zaberou všechny předměty. Vysoký sloupec znamená, že si máš část přesunout dopředu.</p>${plan(sum, date(sum[13].day))}</div></section>` : ''}
${nag() ? '<section class="wrap"><div class="warn"><p><b>Dva týdny bez zálohy.</b> Data jsou jen v tomhle prohlížeči.</p><button class="btn small" data-a="savefile">Uložit zálohu</button></div></section>' : ''}${L.some(s => s.sample) ? '<section class="wrap"><p>Předměty označené jako ukázka mají vymyšlený průběh. <button class="txt" data-a="nosamples">Smazat ukázky</button></p></section>' : ''}`;
}

/* ---------- předmět ---------- */
function head(s, tab) {
  return `<div class="wrap"><div class="shead">${leaf(s)}<div><h1 class="mid">${esc(s.name)}</h1><p>${s.exam ? `${Zk(s, 'a')} ${left(s)}, ${WD[C.weekday(s.exam)]} ${date(s.exam)}` : 'Datum zatím chybí'}${s.formats.length ? `<span class="fmts"> · ${s.formats.map(f => C.FORMATS[f].toLowerCase()).join(', ')}</span>` : ''}</p></div></div>
<nav class="tabs" aria-label="${esc(s.name)}">${Object.entries(TABS).map(([k, n]) => `<a href="#p-${s.id}-${k}"${tab === k || k === UNDER[tab] ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div>`;
}
function trend(s, fc) {
  const h = Object.entries(s.hist).sort(), t = T(); if (!s.exam || fc.length < 2) return '';
  const a = h[0]?.[0] < s.start ? h[0][0] : s.start, W = Math.max(1, C.diff(a, s.exam)), x = d => C.diff(a, d) / W * 100, y = v => 100 - v * 100, now = C.readiness(C.active(s), t);
  const past = [...h.filter(([d]) => d < t), [t, now]], fut = [[t, now], ...fc.map(d => [C.addDays(d.day, 1), d.ready])], P = l => l.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<div class="sheet"><h2>Jak roste, co umíš</h2><p class="mut sm">Plná čára je, co máš za sebou. Přerušovaná je nejlepší případ: plán dodržíš a na všechno odpovíš správně.</p><div class="trend"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Teď ${pc(now)}, v den ${zk(s, 'y')} odhadem ${pc(fc.at(-1).ready)}"><path d="M0 0H100M0 50H100" class="grid"/><polyline points="${P(fut)}" class="fut"/><polyline points="${P(past)}" class="past"/></svg><span style="left:${x(t)}%;top:${y(now)}%" class="dot"></span></div><div class="axis"><span>${date(a)}</span><span>dnes ${pc(now)}</span><span>${date(s.exam)} až ${pc(fc.at(-1).ready)}</span></div></div>`;
}
const gaps = s => { const o = {}; for (const c of C.active(s)) (o[c.topic || 'Bez tématu'] ||= []).push(c); return Object.entries(o).map(([n, c]) => [n, C.readiness(c, T()), c]).sort((a, b) => a[1] - b[1]); };
function vPrehled(s) {
  const t = T(), D = days(s), a = agenda(s), act = C.active(s), cram = C.isCram(s, t), fc = C.forecast(s, t), r = C.readiness(act, t), seen = act.filter(c => c.fs).length;
  if (D !== null && D < 0) return `<div class="wrap hero"><div class="gap"><h1>Máš po všem</h1><p>Kartičky ti tu zůstanou. Když jdeš na další termín, nastav nové datum.</p><div class="row"><a class="btn big" href="#p-${s.id}-zkouska">Nové datum</a></div></div>${buddy('absolvent')}</div>`;
  if (!s.cards.length && s.inbox.length) return `<div class="wrap hero"><div class="gap"><h1>Mrkni, co jsem našel</h1><p>${cards(s.inbox.length)} z tvých materiálů. Vyhoď, co nedává smysl, a ze zbytku postavím plán.</p><div class="row"><button class="btn big" data-a="kontrola">Zkontrolovat</button></div></div>${buddy('cte')}</div>`;
  if (!s.cards.length) return `<div class="wrap hero"><div class="gap"><h1>Dej mi materiály</h1><p>Poznámky, prezentace nebo skripta. Udělám z nich kartičky a testy a rozvrhnu je do dní.</p><div class="row"><a class="btn big" href="#p-${s.id}-materialy">Nahrát materiály</a><a class="txt" href="#p-${s.id}-psat">Napsat kartičky ručně</a></div></div>${buddy('ji')}</div>`;
  const open = a.filter(x => !x.done), off = C.isOff(s, t), pick = cram ? C.cramPick(s, t).length : 0, un = act.length - seen;
  const title = !open.length ? off ? 'Dnes máš volno' : 'Na dnešek hotovo' : cram ? 'Nalejvárna' : 'Co dnes';
  const over = !cram && Math.max(0, ...fc.map(d => d.sec)) > s.mins * 60 * 1.25;
  return `<div class="wrap"><div class="hero den"><div class="gap"><h1>${title}</h1>
${cram ? `<p>${un ? `Do ${zk(s, 'y')} stihneš ještě ${pick === un ? 'všechno, co ti chybí' : `${pl(pick, 'kartičku', 'kartičky', 'kartiček')} z ${un}`}. ${pick < un ? 'Beru je od nejdůležitějších, zbytek vynechávám.' : 'Beru je od nejdůležitějších.'}` : 'Všechno už máš jednou za sebou, teď opakuj.'}</p>` : !open.length ? `<p>${off ? 'Kdyby se ti chtělo, můžeš něco procvičit.' : 'Zítra pokračujeme. Procvičovat můžeš i navíc.'}</p>` : ''}
${a.length ? `<ol class="todo">${a.map(x => `<li class="${x.done ? 'done' : ''}"><div><b>${x.n}</b><span>${x.done ? 'hotovo' : x.d}</span></div>${x.done ? '<span class="tick" aria-hidden="true">✓</span>' : `<button class="btn${x === open[0] ? '' : ' line'}" data-a="${x.k}">Začít</button>`}</li>`).join('')}</ol>` : `<div class="row">${off ? '<button class="btn" data-a="denf">Učit se i tak</button>' : ''}<button class="btn line" data-a="cvik">Procvičit nejslabší</button></div>`}
${cram ? `<div class="row"><a class="btn line" href="#p-${s.id}-tahak">Tahák na jednu stránku</a><button class="txt" data-a="cram" data-v="">Učit se normálně</button></div>` : D !== null && D <= 3 && D >= 0 && un ? '<div class="row"><button class="btn line" data-a="cram" data-v="1">Přepnout na nalejvárnu</button></div>' : ''}</div>${buddy(open.length ? cram ? 'panika' : 'cte' : off ? 'spi' : 'jasa')}</div>
${over ? `<div class="warn"><p><b>Do ${s.mins} minut denně se to nevejde.</b> V nejplnější den to vychází na ${Math.round(Math.max(...fc.map(d => d.sec)) / 60)} min.</p>${act.some(c => c.w === 1) ? '<button class="btn small" data-a="skip1">Vynechat okrajové</button>' : ''}<a class="btn line small" href="#p-${s.id}-zkouska">Upravit čas</a></div>` : ''}</div>
<section class="wrap two"><div class="sheet"><h2>${s.goal ? `Co ti chybí na ${s.level === 'vs' ? '' : 'známku '}${esc(s.goal)}` : 'Kolik bodů potřebuješ'}</h2>${ladder(s)}<a class="txt" href="#p-${s.id}-zkouska">Doplnit body nebo změnit cíl</a></div>
<div class="gap"><div><div class="big disp">${pc(r)}</div><p>látky si teď nejspíš vybavíš. Je to odhad podle odpovědí a co je neprobrané, počítá se jako nula.</p></div><div><div class="big disp">${seen} z ${act.length}</div><p>kartiček už máš za sebou.</p></div>${s.tests.length ? `<div><h3>Zkoušky nanečisto</h3><div class="tests">${s.tests.slice(-6).map(x => `<div><span>${date(x.day)}</span>${bar(x.pct)}<b>${pc(x.pct)}</b></div>`).join('')}</div></div>` : ''}</div></section>
<section class="wrap two even">${trend(s, fc)}<div class="sheet"><h2>Kde máš mezery</h2><ul class="topics">${gaps(s).slice(0, 8).map(([n, x, c]) => `<li><span>${esc(n)} <span class="mut sm">${c.length}×</span></span>${bar(x)}<b>${pc(x)}</b></li>`).join('')}</ul></div></section>`;
}
function vPlan(s) {
  const t = T(); if (!s.cards.length) return `<div class="wrap page gap"><h2>Plán vznikne z materiálů</h2><p>Jakmile nějaké nahraješ, rozdělím je do dní.</p><a class="btn" href="#p-${s.id}-materialy">Nahrát materiály</a></div>`;
  const fc = C.forecast(s, t); if (!fc.length) return `<div class="wrap page"><p>${days(s) === 0 ? `${Zk(s, 'a')} je dnes, plán končí. Hodně štěstí!` : 'Plán skončil.'}</p></div>`;
  const doneT = s.did[t] || [];
  return `<div class="wrap page gap"><div class="sheet"><h2>Kolik času ti to denně vezme</h2><p class="mut sm">Počítá s tím, že budeš většinou odpovídat správně. Když něco nepůjde, plán se sám přepočítá.</p>${plan(fc, s.exam ? `${zk(s, 'a')} ${date(s.exam)}` : date(fc.at(-1).day))}</div>
<ol class="days">${fc.map((d, i) => {
    const last = s.exam && C.diff(d.day, s.exam) <= C.FINAL, tp = Object.entries(d.topics), rev = d.n - d.nw;
    return `<li class="${d.off ? 'off' : ''}"><div class="dd"><b>${i === 0 ? 'Dnes' : i === 1 ? 'Zítra' : WD[C.weekday(d.day)]}</b><span>${date(d.day)}</span></div><div>${d.off ? '<p class="mut">Volno</p>' : !d.n && !d.extra.length ? `<p class="mut">${doneT.includes('den') && !i ? 'Hotovo' : 'Nic na opakování'}</p>` : `${tp.length ? `<p><b>Nové:</b> ${tp.map(([n, c]) => `${esc(n)} (${c})`).join(', ')}</p>` : ''}${rev ? `<p>${last ? '<b>Závěrečné opakování:</b>' : 'Opakování:'} ${cards(rev)}</p>` : ''}${d.extra.map(k => `<p><mark>${C.METHODS[k][0]}</mark></p>`).join('')}`}</div><span class="num">${d.sec ? `${Math.max(1, Math.round(d.sec / 60))} min` : ''}</span></li>`;
  }).join('')}${s.exam ? `<li class="fin"><div class="dd"><b>${WD[C.weekday(s.exam)]}</b><span>${date(s.exam)}</span></div><div><p><b>${Zk(s, 'a')}</b></p></div><span></span></li>` : ''}</ol>
${s.exam && days(s) > 0 && (!window.claude || app.dl) ? `<div class="sheet gap"><h2>Připomínky v kalendáři</h2><p>Přidá ti do kalendáře v telefonu učení na každý den, kdy nemáš volno, a ${zk(s, 'u')} s upozorněním den předem.</p><div class="row end2"><label class="f"><span>V kolik se chceš učit</span><input type="time" id="caltime" value="${LS('kujon.cas') || '17:00'}"></label><button class="btn line" data-a="ics">Stáhnout do kalendáře</button></div><p class="sm mut">Když změníš datum ${zk(s, 'y')}, staré události smaž a stáhni si nové.</p></div>` : ''}</div>`;
}
function vUceni(s) {
  const n = k => k === 'test' ? s.cards.length : s.cards.filter(c => C.playable(c, k, s.cards)).length, act = C.active(s);
  return `<div class="wrap page gap"><h2>Čím se chceš učit</h2><p>Zapnuté způsoby ti ${NAME} střídá v denním plánu. Cvičit můžeš kdykoli kterýkoli.</p><div class="modes">${Object.entries(C.METHODS).map(([k, [name, d]]) => `<div class="mode${s.methods.includes(k) ? ' on' : ''}"><h3>${name}</h3><p>${d}</p><div class="row between"><button class="btn small" data-a="${['spoj', 'ustni', 'test'].includes(k) ? k : 'cvik'}" data-m="${k}"${n(k) ? '' : ' disabled'}>Cvičit</button><label class="sw"><input type="checkbox" id="m-${k}" data-a2="method" data-k="${k}"${s.methods.includes(k) ? ' checked' : ''}><span>v plánu</span></label></div></div>`).join('')}${Say.can ? `<div class="mode"><h3>Poslech</h3><p>Kartičky ti předčítám, i cestou do školy. Otázka, chvíle ticha, odpověď.</p><div class="row between"><button class="btn small" data-a="poslech"${s.cards.some(c => c.kind !== 'pic') ? '' : ' disabled'}>Pustit</button><span class="mut sm">navíc k plánu</span></div></div>` : ''}</div>
<h2 style="margin-top:20px">Co je hotové z materiálů</h2><div class="steps"><a class="sheet out" href="#p-${s.id}-karticky"><div class="big disp">${s.cards.length}</div><h3>Kartičky</h3><p class="mut">Projdi si je, uprav, přidej vlastní.</p></a><a class="sheet out" href="#p-${s.id}-tahak"><div class="big disp">${act.filter(c => c.w === 3).length}</div><h3>Tahák</h3><p class="mut">Jen to nejdůležitější, na jednu stránku.</p></a><a class="sheet out" href="#p-${s.id}-obrazky"><div class="big disp">${s.pics.length}</div><h3>Obrázky</h3><p class="mut">Zakryješ popisky na schématu nebo mapě a hádáš je.</p></a></div></div>`;
}
let filt = 'vse';
const FILT = { vse: ['Všechny', () => true], dnes: ['Na řadě', (c, s, t) => { const d = c.fs && C.dueDay(c, s.exam, C.isCram(s, t)); return d && d <= t; }], tezke: ['Nejdou mi', c => c.fs?.lapses > 0], dul: ['Důležité', c => c.w === 3], nove: ['Nové', c => !c.fs] };
const rows = s => { const k = query.toLowerCase(), t = T(), cram = C.isCram(s, t), l = s.cards.filter(c => (c.q + c.a + c.topic).toLowerCase().includes(k) && FILT[filt][1](c, s, t)); return l.slice(0, 200).map(c => { const d = C.dueDay(c, s.exam, cram); return `<li><button class="star" data-a="star" data-id="${c.id}" aria-pressed="${c.w === 3}" aria-label="Důležité: ${esc(c.q)}">${icon('star')}</button><div><div class="kind">${KIND[c.kind]}${c.topic ? ' · ' + esc(c.topic) : ''} · ${!c.fs ? 'nová' : !d ? 'hotovo' : d <= t ? 'na řadě dnes' : 'znovu ' + date(d)}${c.w === 1 ? ' · okrajové' : ''}</div>${c.kind === 'pic' ? `<b>${fmt(c.a)}</b>` : `<b>${fmt(c.q)}</b><div class="a">${fmt(c.a)}</div>`}</div><button class="icb" data-a="edit" data-id="${c.id}" aria-label="Upravit: ${esc(c.q)}" title="Upravit">${icon('edit')}</button></li>`; }).join('') + (l.length > 200 ? `<li><div style="grid-column:1/4">Zobrazuju prvních 200 z ${l.length}. Upřesni hledání.</div></li>` : '') || '<li><div style="grid-column:1/4">Nic takového tu není.</div></li>'; };
const crumb = (s, to = 'uceni', n = 'Způsoby učení') => `<a class="crumb" href="#p-${s.id}-${to}">← ${n}</a>`;
const vKarty = s => `<div class="wrap page gap">${crumb(s)}<div class="row between"><h2>${cards(s.cards.length)}</h2><div class="row"><a class="btn small" href="#p-${s.id}-psat">Psát kartičky</a><button class="btn line small" data-a="share">Sdílet balíček</button></div></div><input type="search" id="find" aria-label="Hledat v kartičkách" placeholder="Hledat v kartičkách" value="${esc(query)}"><div class="pick" role="group" aria-label="Které kartičky ukázat">${Object.entries(FILT).map(([k, [n, f]]) => `<button data-a="filt" data-v="${k}" aria-pressed="${filt === k}">${n} <small>${s.cards.filter(c => f(c, s, T())).length}</small></button>`).join('')}</div><p class="sm">Hvězdička znamená důležité. Podle ní se řídí tahák i nalejvárna.</p><div class="sheet"><ul class="items" id="rows">${rows(s)}</ul></div></div>`;
/* ---------- rychlé psaní a kontrola ---------- */
let done = [];
const F = () => app.fast ||= { q: '', a: '', t: '' };
const fastList = s => { const l = done.map(id => s.cards.find(c => c.id === id)).filter(Boolean); return l.length ? `<h2>Právě přidané: ${l.length}</h2><div class="sheet"><ul class="items two2">${l.slice().reverse().map(c => `<li><div><b>${fmt(c.q)}</b><div class="a">${fmt(c.a)}</div></div><button class="icb" data-a="edit" data-id="${c.id}" aria-label="Upravit: ${esc(c.q)}" title="Upravit">${icon('edit')}</button></li>`).join('')}</ul></div>` : ''; };
const vPsat = s => `<div class="wrap page gap">${crumb(s, 'karticky', 'Kartičky')}<h2>Psát kartičky</h2><p>Pojem, Enter, význam, Enter a píšeš další. Otázka končí otazníkem.</p><form class="sheet gap" data-f="fast"><label class="f"><span>Pojem nebo otázka</span><input type="text" id="fq" autocomplete="off" enterkeyhint="next" value="${esc(F().q)}"></label><label class="f"><span>Význam nebo odpověď</span><textarea id="fa" rows="2" enterkeyhint="send">${esc(F().a)}</textarea></label><label class="f"><span>Téma, zůstane i pro další</span><input type="text" id="ft" list="topics" autocomplete="off" maxlength="90" value="${esc(F().t)}"></label><datalist id="topics">${[...new Set(s.cards.map(c => c.topic).filter(Boolean))].slice(0, 60).map(t => `<option value="${esc(t)}">`).join('')}</datalist><div class="row"><button class="btn">Přidat</button><button type="button" class="txt" data-a="edit">Podrobnější kartička</button></div></form><div class="gap" id="fastlist">${fastList(s)}</div></div>`;
function addFast() {
  const s = cur(), f = F(), q = f.q.trim(), a = f.a.trim(); if (!q) return $('#fq').focus(); if (!a) return $('#fa').focus();
  if (s.cards.some(c => c.q.toLowerCase() === q.toLowerCase())) { toast('Tuhle kartičku už máš.'); return $('#fq').focus(); }
  const c = { id: C.uid(), kind: /\?$/.test(q) ? 'card' : 'term', q, a, topic: f.t.trim(), w: 2 }; s.cards.push(c); done.push(c.id); save();
  f.q = f.a = $('#fq').value = $('#fa').value = ''; $('#fastlist').innerHTML = fastList(s); $('#fq').focus();
}
const SHOW = 300, okN = s => s.inbox.filter(c => !c.no).length, addTxt = n => n ? `Přidat ${pl(n, 'kartičku', 'kartičky', 'kartiček')}` : 'Zahodit všechny';
function vKontrola(s) {
  const P = app.proc?.sid === s.id; if (!s.inbox.length) return `<div class="wrap page gap"><h2>${P ? 'Ještě čtu materiály' : 'Není co kontrolovat'}</h2><p>${P ? 'Za chvilku je to tady.' : 'Nové kartičky z materiálů se ukážou nejdřív tady.'}</p><div class="row"><a class="btn line" href="#p-${s.id}-materialy">Materiály</a></div></div>`;
  const li = c => `<li class="${c.no ? 'no' : ''}"><label class="keep"><input type="checkbox" id="k-${c.id}" data-a2="keep" data-id="${c.id}"${c.no ? '' : ' checked'} aria-label="Nechat: ${esc(c.q)}"></label><label for="k-${c.id}"><span class="kind">${KIND[c.kind]}${c.topic ? ' · ' + esc(c.topic) : ''}</span><b>${fmt(c.q)}</b><span class="a">${fmt(c.a)}</span></label><button class="icb" data-a="edit" data-id="${c.id}" aria-label="Upravit: ${esc(c.q)}" title="Upravit">${icon('edit')}</button></li>`;
  const g = s.inbox.filter(c => c.g), r = s.inbox.filter(c => !c.g), box = l => `<div class="sheet"><ul class="items">${l.slice(0, SHOW).map(li).join('')}</ul>${l.length > SHOW ? `<p class="mut">A dalších ${l.length - SHOW}. Přidají se taky, najdeš je pak v Kartičkách.</p>` : ''}</div>`;
  return `<div class="wrap page gap">${crumb(s, 'materialy', 'Materiály')}<div><h2>Zkontroluj, co jsem našel</h2><p>Odškrtni, co nedává smysl. Do plánu půjde jen to, co necháš.</p></div>${g.length ? `<div class="row between"><h3>Tady jsem hádal ze souvislého textu</h3><button class="txt" data-a="nog">${g.every(c => c.no) ? 'Zaškrtnout všechny' : 'Odškrtnout všechny'}</button></div>${box(g)}` : ''}${r.length ? `${g.length ? '<h3>Tohle bylo v materiálech vyznačené</h3>' : ''}${box(r)}` : ''}<div class="foot"><button class="btn big wide" data-a="accept" id="accept">${addTxt(okN(s))}</button></div></div>`;
}
const vObr = s => `<div class="wrap page gap">${crumb(s, 'karticky', 'Kartičky')}${Pics.view(s)}</div>`;
function vTahak(s) {
  const all = C.active(s).filter(c => c.w === 3), l = all.filter(c => c.kind !== 'pic'), pics = [...new Set(all.map(c => c.p).filter(Boolean))], o = {}; for (const c of l) (o[c.topic || 'Bez tématu'] ||= []).push(c);
  return `<div class="wrap page gap">${crumb(s)}<div class="row between"><h2>Tahák</h2><button class="btn line small" data-a="copytahak">Zkopírovat</button></div><p>Jen kartičky s hvězdičkou. Na poslední projití před ${s.level === 'vs' ? 'zkouškou' : 'písemkou'}, ne do rukávu.</p>${all.length ? `<div class="crib">${pics.map(p => `<div class="sheet">${Pics.full(s, p)}</div>`).join('')}${Object.entries(o).map(([n, c]) => `<div class="sheet"><h3>${esc(n)}</h3><dl>${c.map(x => `<dt>${fmt(x.kind === 'cloze' ? x.q.replace('[…]', `==${x.a}==`) : x.q)}</dt>${x.kind === 'cloze' ? '' : `<dd>${x.kind === 'open' ? `<ul>${C.points(x.a).map(p => `<li>${fmt(p)}</li>`).join('')}</ul>` : fmt(x.a)}</dd>`}`).join('')}</dl></div>`).join('')}</div>` : '<p>Zatím nic důležitého. Označ kartičky hvězdičkou.</p>'}</div>`;
}
const drop = (id, big) => `<div class="drop"><label for="${id}">${blot('kouka', false)}<b>${big}</b><span>PDF, Word, PowerPoint, text nebo tabulka CSV. Klidně víc souborů najednou.</span></label><input id="${id}" class="hid" type="file" accept="${Files.ACCEPT}" multiple></div>`;
const aiNote = () => AI.has() ? 'Materiály přečte Claude přes tvůj účet a počítá se to do tvého limitu. Jinam nejdou.' : `${NAME} čte materiály přímo ve tvém prohlížeči, nic se nikam neposílá. Najde pojmy, definice, letopočty, otázky a body pod nadpisy.`;
function vMat(s) {
  const P = app.proc?.sid === s.id ? app.proc : null;
  return `<div class="wrap page gap">${s.inbox.length && !P ? `<div class="warn"><p><b>${pl(s.inbox.length, 'nová kartička čeká', 'nové kartičky čekají', 'nových kartiček čeká')} na kontrolu.</b> Do plánu půjdou, až je projdeš.</p><button class="btn small" data-a="kontrola">Zkontrolovat</button></div>` : ''}${s.materials.length ? `<h2>Nahrané</h2><div class="sheet"><ul class="items">${s.materials.map(m => { const w = s.inbox.filter(c => c.m === m.id).length, n = s.cards.filter(c => c.m === m.id).length + w; return `<li><span class="tag">${m.kind === 'sylabus' ? 'sylabus' : 'materiál'}</span><div><b>${esc(m.name)}</b><div class="mut sm">${date(m.day)} · ${m.kind === 'sylabus' ? pl(s.topics.length, 'téma', 'témata', 'témat') : cards(n)}${w ? ', čeká na kontrolu' : ''}${m.missing ? ` · ${pl(m.missing, 'část chybí', 'části chybí', 'částí chybí')}` : ''}</div></div><div class="row">${m.kind === 'sylabus' || P || (n && !AI.has()) ? '' : `<button class="txt" data-a="redo" data-id="${m.id}">${n ? 'Doplnit další' : 'Zkusit znovu'}</button>`}<button class="icb" data-a="delmat" data-id="${m.id}" aria-label="Smazat ${esc(m.name)}" title="Smazat">${icon('trash')}</button></div></li>`; }).join('')}</ul></div><h2>Přidat další</h2>` : ''}${P ? `<div class="sheet gap work">${pose('ji')}<div class="gap" role="status"><h2>${P.step ? 'Dělám z toho kartičky' : 'Čtu soubor'}</h2><p>${esc(P.name)}${P.of > 1 ? `, část ${Math.min(P.of, P.step + 1)} z ${P.of}` : ''}</p>${bar(P.of ? (P.step + .3) / P.of : .1)}</div></div>` : `<div class="steps">${drop('file', 'Nahraj materiály')}<div class="gap"><label class="f" for="paste">Nebo vlož text</label><textarea id="paste" style="min-height:120px" placeholder="Poznámky, balíček od spolužáka nebo odpověď od AI">${esc(app.paste || '')}</textarea><div class="row"><button class="btn" data-a="paste">Zpracovat</button></div></div></div>`}<p class="sm">${aiNote()}</p>
<div class="modes"><a class="mode on out" href="#p-${s.id}-psat"><h3>Napsat ručně</h3><p>Pojem, Enter, význam, Enter. Nejrychlejší cesta k dobrým kartičkám.</p></a><a class="mode on out" href="#p-${s.id}-obrazky"><h3>Obrázek s popisky</h3><p>Schéma nebo mapa. Popisky zakryješ a hádáš.</p></a></div>
<details class="sheet"><summary><b>Máš kartičky v Anki nebo Quizletu? Přenes je</b></summary><div class="gap"><h3>Quizlet</h3><p>Otevři svůj set, v nabídce se třemi tečkami zvol Export, text zkopíruj a vlož sem do pole pro text. Oddělovače nech tak, jak jsou. Exportovat jdou jen sety, které jsou tvoje.</p><h3>Anki</h3><p>Na počítači zvol File, Export a formát <b>Notes in Plain Text (.txt)</b>. Soubor pak nahraj sem. Obrázky, zvuky a to, jak je umíš, se nepřenesou.</p><h3>Tabulka</h3><p>V prvním sloupci pojem, ve druhém význam. Ulož ji jako CSV, nebo buňky zkopíruj a vlož rovnou sem.</p></div></details>
<details class="sheet"><summary><b>Chceš lepší otázky? Půjč si svou AI, zdarma</b></summary><div class="gap"><p>${NAME} souvislému textu nerozumí, jen v něm hledá vzory. Jakákoli AI s chatem, i bezplatná, z něj udělá lepší otázky a chytáky do testů.</p><ol class="how"><li>Zkopíruj prompt.</li><li>Vlož ho do své AI a přilož stejné soubory.</li><li>Její odpověď vlož sem do pole pro text.</li></ol><div class="row"><button class="btn line" data-a="prompt">Zkopírovat prompt</button><button class="btn line" data-a="promptt"${s.materials.some(m => m.kind === 'text') ? '' : ' disabled'}>Prompt i s textem materiálů</button></div><p class="sm mut">AI se může splést, kartičky si pak projdi. Materiály v tom případě uvidí její provozovatel.</p></div></details>
<details class="sheet"><summary><b>Jak si poznámky vyznačit, ať poznám všechno</b></summary><ul class="topics">${[['**Pojem** – vysvětlení', 'pojem'], ['Otázka? a odpověď na dalším řádku', 'otázka'], ['otázka :: odpověď', 'otázka'], ['Věta s ==důležitým slovem==', 'doplňovačka'], ['# Nadpis a pod ním body', 'vysvětlování']].map(([a, b]) => `<li class="t2"><span>${esc(a)}</span><span class="mut">${b}</span></li>`).join('')}</ul></details></div>`;
}

/* ---------- formuláře (předmět i průvodce) ---------- */
const inp = (o, k, type, label, extra = '') => { const v = k.split('.').reduce((a, x) => a?.[x], o); return `<label class="f"><span>${label}</span><input type="${type}" id="f-${k.replace(/\./g, '-')}" data-b="${k}" value="${esc(v ?? '')}" ${extra}></label>`; };
const fBasic = o => `${inp(o, 'name', 'text', 'Předmět', 'maxlength="80"')}<div class="f"><span>Kde to studuješ</span>${chips('level', C.LEVELS, o.level)}</div>${inp(o, 'exam', 'date', `Kdy je ${zk(o, 'a')}`)}`;
const fParts = o => `<div class="parts"><div class="ph sm mut" aria-hidden="true"><span>Část</span><span>Max</span><span>Už mám</span><span></span></div>${o.parts.map((p, i) => `<div class="pr"><input type="text" id="p${i}n" data-b="parts.${i}.n" aria-label="Název části" value="${esc(p.n)}"><input type="number" inputmode="decimal" min="0" step="any" id="p${i}m" data-b="parts.${i}.max" aria-label="Maximum bodů: ${esc(p.n)}" value="${p.max}">${p.exam ? `<span class="tag">${zk(o, 'a')}</span>` : `<input type="number" inputmode="decimal" min="0" step="any" id="p${i}g" data-b="parts.${i}.got" aria-label="Kolik už mám: ${esc(p.n)}" placeholder="nevím" value="${p.got ?? ''}">`}${p.exam ? '<span></span>' : `<button type="button" class="txt" data-a="delpart" data-i="${i}" aria-label="Odebrat ${esc(p.n)}">${icon('x')}</button>`}</div>`).join('')}</div><div class="row"><button type="button" class="btn line small" data-a="addpart">Přidat část</button></div>`;
const fGoal = o => `<div class="f"><span>Jakou známku chceš</span>${chips('goal', Object.fromEntries(o.scale.map(([g]) => [' ' + g, g])), ' ' + o.goal)}</div>`;
const fScale = o => `<details><summary>Stupnice a minimum</summary><div class="scale">${o.scale.map(([g, m], i) => `<label class="f"><span>${esc(g)} od %</span><input type="number" min="0" max="100" id="s${i}" data-b="scale.${i}.1" value="${m}"></label>`).join('')}</div>${inp(o, 'examMin', 'number', `Minimum ze samotné ${zk(o, 'y')} v %`, 'min="0" max="100"')}</details>`;
const fForm = o => `<div class="f"><span>Jaká ${zk(o, 'a')} bude (klidně víc)</span>${chips('formats', C.FORMATS, o.formats, true)}</div>`;
const fTime = o => `<div class="f"><span>Kolik minut denně chceš dát</span>${chips('mins', { 15: '15', 30: '30', 45: '45', 60: '60', 90: '90', 120: '120', 180: '180' }, o.mins)}</div><div class="f"><span>Kdy máš volno</span>${chips('off', Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map(i => [' ' + i, WD[i]])), o.off.map(i => ' ' + i), true)}</div>`;
const vNast = s => `<div class="wrap page"><div class="steps"><div class="sheet gap"><h2>${Zk(s, 'a')}</h2>${fBasic(s)}${fForm(s)}</div><div class="sheet gap"><h2>Body a známka</h2>${fParts(s)}${fGoal(s)}${fScale(s)}</div><div class="sheet gap"><h2>Čas</h2>${fTime(s)}<label class="row nowrap"><input type="checkbox" id="skip1" data-a2="skip1"${s.skip1 ? ' checked' : ''}><span>Vynechat okrajové kartičky</span></label></div><div class="sheet gap"><h2>Kolik potřebuješ</h2>${ladder(s)}</div></div><p style="margin-top:22px"><button class="txt" data-a="delsub">Smazat předmět</button></p></div>`;

/* ---------- průvodce ---------- */
const newWiz = () => ({ ...store.newSubject(), ...(({ level, scale, mins, off } = {}) => level ? { level, scale, mins, off: [...off] } : {})(app.S.subjects.findLast(s => !s.sample)), step: 0, files: [], syl: '', busy: false });
const STEPS = ['Máš sylabus?', 'Co a kdy tě čeká?', 'Z čeho se skládá známka?', 'Jak to bude vypadat?', 'Dej mi materiály'];
function vNovy() {
  const w = app.wiz ||= newWiz(), i = w.step, G = C.grades(w), g = G.rows.find(r => r.g === w.goal), D = days(w);
  const body = [
    () => `<p>Přečtu si z něj datum, body, stupnici i témata a na zbytek se zeptám. ${w.level === 'vs' ? 'Na střední nebo základní stačí zadání od učitele, nebo tenhle krok přeskoč.' : ''}</p><textarea id="syl" aria-label="Text sylabu" placeholder="Vlož text sylabu nebo podmínky předmětu">${esc(w.syl)}</textarea><div class="row"><button class="btn big" data-a="syl"${w.busy ? ' disabled' : ''}>${w.busy ? 'Čtu…' : 'Přečíst sylabus'}</button><label class="btn big line" for="sylfile">Vybrat soubor</label><input id="sylfile" class="hid" type="file" accept="${Files.ACCEPT}"></div>`,
    () => `${w.found ? `<p class="mine">${esc(w.found)}</p>` : ''}${fBasic(w)}${D !== null && D >= 0 && D <= 3 ? `<p class="mine">Máš na to ${D ? pl(D, 'den', 'dny', 'dní') : 'jen dnešek'}. Udělám nalejvárnu: nejdřív to nejdůležitější a co se nevejde, vynechám.</p>` : ''}`,
    () => `<p>Kolik bodů už máš z úkolů, aktivity a podobně? Co nevíš, nech prázdné. Když je všechno jen ${w.level === 'vs' ? 'zkouška' : 'písemka'}, stačí vybrat známku.</p>${fParts(w)}${fGoal(w)}${fScale(w)}${g ? `<p class="mine"><b>Na ${esc(g.g)} potřebuješ ${w.level === 'vs' ? 'ze zkoušky' : 'z písemky'}: ${needs(w, g, G.E)}.</b></p>` : ''}`,
    () => `${fForm(w)}<div class="f"><span>Čím se chceš učit. Vybral jsem, co se k tomu hodí</span>${chips('methods', Object.fromEntries(Object.entries(C.METHODS).map(([k, v]) => [k, v[0]])), w.methods, true)}</div>${fTime(w)}`,
    () => `${drop('wfile', 'Nahraj poznámky, prezentace nebo skripta')}${w.files.length ? `<ul class="items">${w.files.map((f, j) => `<li><span class="tag">materiál</span><b>${esc(f.name)}</b><button class="txt" data-a="unfile" data-i="${j}" aria-label="Odebrat ${esc(f.name)}">Odebrat</button></li>`).join('')}</ul>` : ''}<p class="sm mut">${aiNote()}</p>`,
  ][i]();
  return `<div class="wrap wiz"><div class="ask">${buddy(['cte', 'kalendar', 'pise', 'vyhlizi', 'ji'][i])}</div><div class="gap"><div class="dots" role="img" aria-label="Krok ${i + 1} z 5">${STEPS.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><div class="sheet gap"><h1 class="mid">${STEPS[i]}</h1>${body}</div><div class="row between">${i ? '<button class="txt" data-a="wback">Zpět</button>' : '<a class="txt" href="#zkousky">Zrušit</a>'}${i === 0 ? '<button class="btn line" data-a="wnext">Nemám, vyplním ručně</button>' : i < 4 ? '<button class="btn big" data-a="wnext">Dál</button>' : `<button class="btn big" data-a="wdone"${w.busy ? ' disabled' : ''}>${w.files.length ? 'Postavit plán' : 'Založit bez materiálů'}</button>`}</div></div></div>`;
}
async function readSyl(text) {
  const w = app.wiz; w.syl = text; if (text.trim().length < 20) return toast('Vlož text sylabu, nebo krok přeskoč.');
  w.busy = true; render(); let r = null;
  if (AI.has()) try { r = await AI.readSyllabus(text, T()); } catch (e) { toast(AI.why(e) + ' Zkouším to bez ní.'); }
  r ||= C.parseSyllabus(text); w.busy = false; applySyl(w, r);
  const f = [r.name && 'název', r.exam && 'datum', r.parts.length && 'hodnocení', r.scale && 'stupnici', r.formats.length && `formu ${zk(w, 'y')}`, r.topics.length && pl(r.topics.length, 'téma', 'témata', 'témat')].filter(Boolean);
  w.found = f.length ? `Našel jsem ${f.join(', ')}. Zkontroluj to prosím, můžu se splést.` : 'Nic použitelného jsem nenašel, doplň to prosím ručně.'; w.step = 1; if (app.wiz === w) render();
}
function applySyl(o, r) {
  if (r.name && !o.name) o.name = r.name; if (r.exam && r.exam >= T() && !o.exam) o.exam = r.exam; if (r.parts.length) o.parts = r.parts; if (r.scale) { o.scale = r.scale; if (!r.scale.some(x => x[0] === o.goal)) o.goal = ''; }
  if (r.examMin) o.examMin = r.examMin; if (r.formats.length) { o.formats = r.formats; o.methods = C.presetMethods(r.formats); } if (r.topics.length) o.topics = r.topics;
}

/* ---------- zpracování materiálů ---------- */
async function readFiles(list) {
  const out = []; for (const f of list) try { out.push({ name: f.name.slice(0, 120), text: await Files.read(f) }); } catch (e) { toast(`${f.name}: ${e.message?.length < 90 ? e.message : 'soubor se nepodařilo přečíst.'}`); } return out;
}
const jobs = []; let busy = false;
function process(s, m) { jobs.push([s, m]); if (!busy) work(); }
async function work() {
  busy = true;
  while (jobs.length) {
    const [s, m] = jobs.shift(); if (!find(s.id)) continue; let list, note = '';
    const pack = C.unpack(m.text); app.proc = { sid: s.id, name: m.name, step: 0, of: 1 }; render();
    const table = !pack && parseTable(m.text, m.name);
    if (pack) list = pack.cards;
    else if (table) list = table;
    else if (/^\s*\**(OTÁZKA|VYSVĚTLI)\**\s*:/mi.test(m.text)) list = C.parseNotes(m.text);
    else if (AI.has()) {
      app.proc = { ...app.proc, step: .1, of: AI.chunks(m.text).length }; render();
      const r = await AI.makeCards(m.text, s, (n, of) => { app.proc = { ...app.proc, step: n, of }; render(); }); list = r.cards; m.missing = r.missing;
      if (r.err) { note = AI.why(r.err); if (!list.length) { list = C.parseNotes(m.text); note += ' Vzal jsem aspoň to, co je v poznámkách vyznačené.'; } }
    } else list = C.parseNotes(m.text);
    const have = new Set([...s.cards, ...s.inbox].filter(c => c.kind !== 'pic').map(c => c.q.toLowerCase())), add = C.weigh(list, s.materials.map(x => x.text).join('\n'), s.topics).filter(c => !have.has(c.q.toLowerCase()) && have.add(c.q.toLowerCase())).map(c => ({ ...c, id: C.uid(), m: m.id }));
    s.inbox.push(...add); await save();
    toast(add.length ? `Našel jsem ${pl(add.length, 'kartičku', 'kartičky', 'kartiček')} v „${m.name}“. ${note}`   : note || (list.length ? `Všechno z „${m.name}“ už tu máš.` : 'Nic nového jsem v tom nenašel. Zkus níž prompt pro svou AI.'));
  }
  app.proc = null; busy = false; const r = route(); r.tab === 'materialy' && r.s.inbox.length && !app.paste ? go(`p-${r.s.id}-kontrola`) : render();
}
function addText(s, name, text) { const m = { id: C.uid(), name, text, day: T(), kind: 'text', missing: 0 }; s.materials.push(m); save(); process(s, m); }

/* ---------- data ---------- */
const LS = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const saved = () => { LS('kujon.zaloha', T()); if ($('#lastsave')) $('#lastsave').textContent = lastSave(); else if (route().v === 'zkousky') render(); };
async function give(name, data, type, share) {
    if (app.dl) await app.dl.save({ filename: name, data });
    else {
      const f = new File([data], name, { type }), touch = share && matchMedia('(pointer: coarse)').matches;
      if (touch && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
    }
}
async function savefile() {
  try {
    await give(`kujon-zaloha-${T()}.json`, JSON.stringify(app.S), 'application/json', true);
    saved(); toast('Záloha je hotová.');
  } catch (e) { if (e?.name !== 'AbortError') toast('Soubor se neuložil. Zkus zkopírovat text.'); }
}
async function ics() {
  const s = cur(), time = $('#caltime').value || '17:00'; LS('kujon.cas', time);
  const l = C.forecast(s, T()).filter(d => d.sec), avg = l.reduce((a, d) => a + d.sec, 0) / 60 / (l.length || 1), len = Math.min(s.mins, Math.max(15, Math.ceil(avg / 5) * 5));
  try { await give(`kujon-${s.name.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'plan'}.ics`, calendar(s, T(), { time, mins: len, what: Zk(s, 'a'), url: 'https://kujon.hrot.org/' }), 'text/calendar'); toast('Hotovo. Soubor otevři a kalendář se zeptá, jestli to má přidat.'); }
  catch (e) { if (e?.name !== 'AbortError') toast('Soubor se neuložil. Zkus to znovu.'); }
}
const lastSave = () => { const d = LS('kujon.zaloha'); return !d ? 'Zatím nemáš žádnou zálohu.' : d === T() ? 'Poslední záloha: dnes.' : `Poslední záloha: ${date(d)}`; };
const nag = () => { const d = LS('kujon.zaloha'), own = app.S.subjects.filter(s => !s.sample && s.cards.some(c => c.fs)); return own.length && C.diff(d || own.map(s => s.start).sort()[0], T()) >= 14; };
const vData = () => { const l = LS('kujon.vzhled') || 'auto', files = !window.claude || app.dl, ios = /iPhone|iPad/.test(navigator.userAgent), inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone; return `<div class="wrap page gap"><h1>Data a nastavení</h1><p>${NAME} nemá účet ani server. Všechno je uložené jen v tomhle prohlížeči, takže když smažeš jeho data, přijdeš o ně. Zálohou je přeneseš i do jiného zařízení. ${AI.has() ? 'K AI jdou jen texty, které jí dáš zpracovat nebo opravit.' : ''}</p>
<div class="steps"><div class="sheet gap"><h2>Zálohovat</h2><p>${pl(app.S.subjects.length, 'předmět', 'předměty', 'předmětů')}, ${cards(app.S.subjects.reduce((n, s) => n + s.cards.length, 0))} a celý plán. <span id="lastsave">${lastSave()}</span></p><div class="row">${files ? '<button class="btn" data-a="savefile">Uložit soubor</button>' : ''}<button class="${files ? 'txt' : 'btn'}" data-a="backup">Zkopírovat jako text</button></div></div>
<div class="sheet gap"><h2>Obnovit ze zálohy</h2><p>Nahradí všechno, co tu teď máš.</p><div class="row"><label class="btn line" for="restfile">Vybrat soubor</label><input id="restfile" class="hid" type="file" accept=".json,application/json"></div><details><summary>Mám zálohu jako text</summary><textarea id="rest" aria-label="Text zálohy" style="min-height:90px;margin:8px 0 12px"></textarea><button class="btn line small" data-a="restore">Obnovit z textu</button></details></div></div>
<h2>Vzhled</h2><div class="pick">${[['auto', 'Podle zařízení'], ['light', 'Světlý'], ['dark', 'Tmavý']].map(([k, n]) => `<button data-a="look" data-v="${k}" aria-pressed="${l === k}">${n}</button>`).join('')}</div>
${inst || window.claude ? '' : app.inst || ios ? `<h2>Mít ${NAME}a na ploše</h2>${app.inst ? '<div class="row"><button class="btn line" data-a="install">Přidat na plochu</button></div>' : '<p>V Safari klepni na Sdílet a pak na Přidat na plochu. Otevře se jako aplikace, i bez internetu. Data ze Safari se do ní nemusí přenést, proto to udělej na začátku nebo použij zálohu.</p>'}` : ''}
<p><button class="txt" data-a="intro">Přehrát úvodní animaci</button></p></div>`; };
function restore(sure) { let o; try { o = JSON.parse($('#rest').value); } catch { } if (![1, 2].includes(o?.v) || !Array.isArray(o.subjects)) return toast('Tohle nevypadá jako záloha. Nic se nezměnilo.');
  if (sure !== true && app.S.subjects.some(s => !s.sample)) return dialog(`<div class="gap"><h2>Nahradit všechno zálohou?</h2><p>V záloze: ${pl(o.subjects.length, 'předmět', 'předměty', 'předmětů')}. Teď tu máš: ${pl(app.S.subjects.length, 'předmět', 'předměty', 'předmětů')}, ty zmizí. Nejde to vrátit.</p><div class="row"><button class="btn" data-a="restore2">Nahradit</button><button class="txt" data-a="close">Nechat, co tu je</button></div></div>`);
  try { app.S = store.clean(o); } catch { return toast('Záloha je poškozená. Nic se nezměnilo.'); } app.run = null; save(); toast('Obnoveno.'); go('zkousky'); }

/* ---------- vykreslení ---------- */
app.render = () => {
  if (!app.S) return; const r = route(), id = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  $('#top').innerHTML = `<div class="topbar">${r.v === 'uceni' ? Run.bar() : `<a class="logo" href="#zkousky" aria-label="${NAME}, dnes a zkoušky">${blot('kouka', false)}${NAME.toLowerCase()}</a><button class="icb menu" data-a="menu" aria-controls="index" aria-label="Obsah" title="Obsah" aria-expanded="${$('#top').classList.contains('open')}">${icon('menu')}${icon('x')}</button>`}</div>${r.v === 'uceni' ? '' : index(r)}`;
  main.innerHTML = r.v === 'uceni' ? Run.view() : r.v === 'novy' ? vNovy() : r.v === 'data' ? vData() : r.v === 'p' ? head(r.s, r.tab) + { prehled: vPrehled, plan: vPlan, uceni: vUceni, materialy: vMat, zkouska: vNast, karticky: vKarty, tahak: vTahak, psat: vPsat, kontrola: vKontrola, obrazky: vObr }[r.tab](r.s) : vHome();
  $('#foot').innerHTML = `<div class="wrap"><span>Made by <a href="https://hrot.org">⭐ Hrot</a> and Claude</span><a href="https://buymeacoffee.com/hrot">♥ Podpoř mě</a><span>Verze ${VERSION} · ${STATE} · <a href="https://github.com/qrust44/kujon">GitHub</a></span></div>`;
  document.body.classList.toggle('studying', r.v === 'uceni');
  const e = id && document.getElementById(id); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); try { if (pos != null) e.setSelectionRange(pos, pos); } catch { } }
  else if (r.v === 'uceni' && app.run.q?.[0]?.mode === 'psani' && app.run.ok === null) $('#mine')?.focus({ preventScroll: true });
};
const sure = (h, p, a, id = '') => dialog(`<div class="gap"><h2>${h}</h2><p>${p}</p><div class="row"><button class="btn" data-a="${a}" data-id="${id}">Smazat</button><button class="txt" data-a="close">Nechat</button></div></div>`);
const home = id => { const s = cur(); return s.inbox.some(x => x.id === id) ? s.inbox : s.cards; };
function editCard(id) {
  const c = home(id).find(x => x.id === id) || { kind: 'card', q: '', a: '', topic: '' };
  dialog(`<form class="gap" data-f="card" data-id="${id || ''}"><h2>${id ? 'Upravit kartičku' : 'Nová kartička'}</h2><label class="f">Otázka nebo pojem<textarea id="eq" required style="min-height:80px">${esc(c.q)}</textarea></label><label class="f">Odpověď<textarea id="ea" required style="min-height:110px">${esc(c.a)}</textarea></label><label class="f">Chybné možnosti do testu, každá na řádek<textarea id="ew" style="min-height:90px" placeholder="Když je nevyplníš, vezmu odpovědi jiných kartiček">${esc((c.wrong || []).join('\n'))}</textarea></label><label class="f">Téma<input type="text" id="et" value="${esc(c.topic)}"></label><label class="row nowrap"><input type="checkbox" id="eo"${c.kind === 'open' ? ' checked' : ''}><span>Vysvětlit vlastními slovy (odpověď piš v bodech s pomlčkou)</span></label><div class="row"><button class="btn">Uložit</button><button type="button" class="txt" data-a="close">Zrušit</button>${id ? `<button type="button" class="txt" data-a="delcard" data-id="${id}">Smazat</button>` : ''}</div></form>`);
}
const commit = () => { if (route().v !== 'novy') save(); render(); };
const start = (type, mode, force) => b => { const s = b.dataset.id ? find(b.dataset.id) : cur(); if (type === 'den' && !force && !C.queue(s, T()).length && s.inbox.length) return go(`p-${s.id}-kontrola`); Run.begin(s, type === 'den' && !C.queue(s, T()).length && !force ? agenda(s).find(x => !x.done)?.k || 'den' : type, mode || b.dataset.m, force); };
const act = {
  ...Run.act, ...Pics.act, poslech: b => { start('poslech')(b); if (app.run?.type === 'poslech') Run.act.play(); }, ics,
  kontrola: b => go(`p-${b.dataset.id || cur().id}-kontrola`),
  nog: () => { const g = cur().inbox.filter(c => c.g), all = g.every(c => c.no); g.forEach(c => { if (all) delete c.no; else c.no = 1; }); commit(); },
  accept: () => { const s = cur(), l = s.inbox.filter(c => !c.no).map(({ no, g, ...c }) => c); s.cards.push(...l); s.inbox = []; save(); go(`p-${s.id}-${l.length ? 'prehled' : 'materialy'}`); toast(l.length ? `${pl(l.length, 'kartička je', 'kartičky jsou', 'kartiček je')} v plánu.` : 'Zahozeno.'); },
  den: start('den'), denf: start('den', null, true), cvik: start('cvik'), spoj: start('spoj'), ustni: start('ustni'), test: start('test'),
  hop, filt: b => { filt = b.dataset.v; render(); }, menu: b => { const o = $('#top').classList.toggle('open'); b.setAttribute('aria-expanded', o); }, intro: () => window.kujonIntro(true), close: () => $('#dlg').close(), samples: () => { app.S.subjects.push(...store.samples()); save(); render(); }, nosamples: () => { app.S.subjects = app.S.subjects.filter(s => !s.sample); save(); render(); },
  cram: b => { cur().cram = !!b.dataset.v; commit(); }, skip1: () => { cur().skip1 = true; commit(); },
  star: b => { const c = cur().cards.find(x => x.id === b.dataset.id); c.w = c.w === 3 ? 2 : 3; b.setAttribute('aria-pressed', c.w === 3); save(); },
  setk: b => { const o = obj(), k = b.dataset.k, v = b.dataset.v.trim(); o[k] = k === 'mins' ? +v : k === 'goal' && o.goal === v ? '' : v; if (k === 'level') { o.scale = C.SCALES[v]; if (!o.scale.some(x => x[0] === o.goal)) o.goal = ''; } commit(); },
  tog: b => { const o = obj(), k = b.dataset.k, v = k === 'off' ? +b.dataset.v : b.dataset.v; o[k] = o[k].includes(v) ? o[k].filter(x => x !== v) : [...o[k], v]; if (k === 'formats' && route().v === 'novy') o.methods = C.presetMethods(o.formats); commit(); },
  addpart: () => { obj().parts.push({ n: 'Domácí úkoly', max: 20, got: null, exam: false }); commit(); }, delpart: b => { obj().parts.splice(+b.dataset.i, 1); commit(); },
  wnext: () => { const w = app.wiz; if (w.step === 1 && !w.name.trim()) return toast('Napiš název předmětu.'); if (w.step === 1 && w.exam && w.exam < T()) return toast('Tohle datum už bylo.'); if (w.step === 1 && w.exam && days(w) <= 3 && !w.t) { w.mins = 120; w.t = 1; } w.step++; render(); scrollTo(0, 0); }, wback: () => { app.wiz.step--; render(); },
  syl: () => readSyl($('#syl').value), unfile: b => { app.wiz.files.splice(+b.dataset.i, 1); render(); },
  wdone: () => { const { step, files, syl, found, busy: _, t, ...o } = app.wiz, s = store.fix({ ...o, start: T() }); if (syl.trim()) s.materials.push({ id: C.uid(), name: 'Sylabus', text: syl, day: T(), kind: 'sylabus', missing: 0 }); app.S.subjects.push(s); app.wiz = null; save(); navigator.storage?.persist?.().catch(() => { }); go(`p-${s.id}-${files.length ? 'materialy' : 'prehled'}`); files.forEach(f => addText(s, f.name, f.text)); },
  paste: () => { const v = $('#paste').value; if (v.trim().length < 5) return toast('Nejdřív vlož text.'); app.paste = ''; addText(cur(), C.unpack(v)?.name || 'Vložený text', v); },
  prompt: () => copy(C.prompt(cur().name, ''), 'Prompt je zkopírovaný. Přilož k němu soubory.'), promptt: () => copy(C.prompt(cur().name, cur().materials.filter(m => m.kind === 'text').map(m => m.text).join('\n\n')), 'Prompt i s materiály je zkopírovaný.'),
  redo: b => { const s = cur(), m = s.materials.find(x => x.id === b.dataset.id); process(s, m); },
  delmat: b => { const m = cur().materials.find(x => x.id === b.dataset.id), n = cur().cards.filter(c => c.m === m.id).length; sure('Smazat materiál?', `${esc(m.name)}${n ? ` a s ním ${cards(n)}` : ''}. Nejde to vrátit.`, 'delmat2', m.id); },
  delmat2: b => { const s = cur(); s.materials = s.materials.filter(m => m.id !== b.dataset.id); s.cards = s.cards.filter(c => c.m !== b.dataset.id); s.inbox = s.inbox.filter(c => c.m !== b.dataset.id); $('#dlg').close(); commit(); },
  edit: b => { const c = cur().cards.find(x => x.id === b.dataset.id); if (c?.kind === 'pic') { go(`p-${cur().id}-obrazky`); return Pics.act.picopen({ dataset: { id: c.p } }); } editCard(b.dataset.id); }, share: () => cur().cards.length ? copy(C.pack(cur()), `Balíček${cur().pics.length ? ' bez obrázků' : ''} je zkopírovaný. Spolužák ho vloží do Materiálů.`) : toast('Zatím tu nic není.'),
  copytahak: () => copy(C.active(cur()).filter(c => c.w === 3 && c.kind !== 'pic').map(c => `**${c.q}**\n${c.a}`).join('\n\n'), 'Tahák je zkopírovaný.'),
  delcard: b => { const s = cur(), k = home(b.dataset.id) === s.inbox ? 'inbox' : 'cards'; s[k] = s[k].filter(c => c.id !== b.dataset.id); $('#dlg').close(); commit(); },
  delsub: () => sure('Smazat celý předmět?', `${esc(cur().name)}: ${cards(cur().cards.length)}, materiály i plán. Nejde to vrátit.`, 'delsub2'), delsub2: () => { const s = cur(); app.S.subjects = app.S.subjects.filter(x => x !== s); $('#dlg').close(); save(); go('zkousky'); },
  backup: () => { copy(JSON.stringify(app.S), 'Záloha je zkopírovaná.'); saved(); }, restore: () => restore(), restore2: () => { $('#dlg').close(); restore(true); }, savefile,
  look: b => { window.kujonLook(b.dataset.v); render(); }, install: async () => { const e = app.inst; app.inst = null; await e?.prompt(); render(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a](b); });
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.dataset.f === 'write') return act.check(); if (e.target.dataset.f === 'pic') return Pics.submit(); if (e.target.dataset.f === 'fast') return addFast();
  const f = e.target, q = $('#eq').value.trim(), a = $('#ea').value.trim(), topic = $('#et').value.trim(), wrong = $('#ew').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3), s = cur(), L = home(f.dataset.id), i = L.findIndex(c => c.id === f.dataset.id), old = L[i]; if (!q || !a) return;
  const kind = $('#eo').checked ? 'open' : old && old.kind !== 'open' ? old.kind : 'card', n = { ...(old || { id: C.uid(), w: 2 }), q, a, topic, kind, wrong: wrong.length ? wrong : undefined };
  delete n.no; if (old) L[i] = n; else { s.cards.push(n); done.push(n.id); } $('#dlg').close(); commit();
});
function bind(t) { // data-b="cesta.k.hodnotě"
  const o = obj(), p = t.dataset.b.split('.'), k = p.pop(), x = p.reduce((a, y) => a[y], o); let v = t.value;
  if (t.type === 'number') v = v === '' ? (k === 'got' ? null : 0) : Math.max(0, +v || 0); if (t.type === 'date') v = v || null;
  if (p[0] === 'scale') o.scale = o.scale.map(r => r.slice()), o.scale[+p[1]][1] = v; else x[k] = v;
}
document.addEventListener('input', e => { const t = e.target; if (Run.input(t)) return; if (t.dataset.b && t.type !== 'date') bind(t); else if (t.id === 'fq' || t.id === 'fa' || t.id === 'ft') F()[t.id[1]] = t.value; else if (t.id === 'picname') Pics.rename(t.value); else if (t.id === 'syl') app.wiz.syl = t.value; else if (t.id === 'paste') app.paste = t.value; else if (t.id === 'find') { query = t.value; $('#rows').innerHTML = rows(cur()); } });
async function gotFiles(id, files) {
  if (!files.length) return; if (id === 'picfile') return Pics.add(cur(), files[0]);
  if (id === 'file' && files[0].type.startsWith('image/')) return Pics.add(cur(), files[0]);
  const l = await readFiles(files);
  if (id === 'sylfile') { if (l[0]) readSyl(l[0].text); } else if (id === 'wfile') { app.wiz?.files.push(...l); render(); } else if (id === 'restfile') { if (l[0]) { $('#rest').value = l[0].text; restore(); } } else { const s = cur(); if (s) l.forEach(f => addText(s, f.name, f.text)); }
}
document.addEventListener('change', e => {
  const t = e.target; if (t.type === 'file') return gotFiles(t.id, [...t.files]); if (t.dataset.b) { bind(t); setTimeout(commit); }
  else if (t.dataset.a2 === 'method') { const s = cur(), k = t.dataset.k; s.methods = t.checked ? [...s.methods, k] : s.methods.filter(x => x !== k); commit(); } else if (t.dataset.a2 === 'skip1') { cur().skip1 = t.checked; commit(); }
  else if (t.dataset.a2 === 'keep') { const s = cur(), c = s.inbox.find(x => x.id === t.dataset.id); if (t.checked) delete c.no; else c.no = 1; t.closest('li').classList.toggle('no', !t.checked); $('#accept').textContent = addTxt(okN(s)); save(); }
});
for (const ev of ['dragover', 'dragleave', 'drop']) document.addEventListener(ev, e => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); const z = $('.drop'); z?.classList.toggle('over', ev === 'dragover'); if (ev === 'drop') { const id = route().v === 'novy' ? app.wiz.step === 0 ? 'sylfile' : app.wiz.step === 4 ? 'wfile' : '' : cur() ? 'file' : ''; if (id) gotFiles(id, [...e.dataTransfer.files]); } });
document.addEventListener('keydown', e => { if (e.target.id === 'fa' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); return addFast(); } if (e.key === 'Escape' && $('#top.open')) { $('#top').classList.remove('open'); const m = $('.menu'); m.setAttribute('aria-expanded', 'false'); m.focus(); } if (route().v === 'uceni' && !$('#dlg').open) Run.key(e); });
addEventListener('hashchange', () => { const r = route(); if (r.tab !== 'obrazky') Pics.close(); if (r.tab !== 'psat') { done = []; app.fast = null; } if (r.v !== 'uceni') Run.quiet(); query = ''; $('#top').classList.remove('open'); render(); scrollTo(0, 0); });

// Nová verze stránky nesmí smazat rozdělanou práci.
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ run: app.run, wiz: app.wiz, paste: app.paste || '' }));
const boot = async d => { app.S = await store.load(); if (d?.run) app.run = d.run; if (d?.wiz) app.wiz = { ...d.wiz, busy: false }; app.paste = d?.paste || ''; render(); AI.ready.then(ok => ok && render()); window.claude?.use?.('downloads').then(x => { app.dl = x; if (x && route().v === 'data') render(); }).catch(() => { }); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
// Offline kopie jen na vlastní adrese, v artefaktu service worker nejde.
if (!window.claude && 'serviceWorker' in navigator && location.protocol === 'https:') {
  const had = navigator.serviceWorker.controller; let once = false; navigator.serviceWorker.register('sw.js').catch(() => { });
  // Po vydání nové verze se stránka sama jednou obnoví, ale nikdy uprostřed práce.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && !['uceni', 'novy'].includes(route().v) && !$('#dlg').open && !app.proc && !app.paste) { once = true; location.reload(); } });
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.inst = e; if (route().v === 'data') render(); });
