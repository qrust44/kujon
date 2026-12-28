import { tr, live, getLang, setLang } from './i18n.js';
import * as C from './core.js';
import * as AI from './ai.js';
import * as Files from './files.js';
import * as store from './store.js';
import * as Run from './run.js';
import * as Streak from './streak.js';
import * as Pics from './pics.js';
import * as Say from './say.js';
import * as Support from './support.js';
import * as Share from './share.js';
import { parseTable } from './table.js';
import { calendar } from './cal.js';
import { blot } from './blot.js';
import { buddy, hop, pose } from './pose.js';
import { mark, label, ring, pencil, nav, COVERS, freeCover } from './props.js';
import { NAME, app, $, esc, fmt, pl, cards, KIND, save, render, toast, go, dialog, copy, find, icon } from './ui.js';

const main = $('#app'), WD = live(() => (getLang() === 'cs' ? 'ne po út st čt pá so' : 'Sun Mon Tue Wed Thu Fri Sat').split(' ')), MON = live(() => (getLang() === 'cs' ? 'leden únor březen duben květen červen červenec srpen září říjen listopad prosinec' : 'January February March April May June July August September October November December').split(' '));
const T = () => C.today(), date = d => { const [, m, x] = d.split('-').map(Number); return getLang() === 'cs' ? `${x}. ${m}.` : `${x} ${MON[m - 1].slice(0, 3)}`; };
const mins = s => s < 60 ? tr('chvilka') : tr('asi {0} min', Math.round(s / 60)).replace(' min', '\u00a0min'), pc = x => Math.round(x * 100) + (getLang() === 'cs' ? ' %' : '%'), nn = x => getLang() === 'cs' ? String(x).replace('.', ',') : String(x);
// Na vysoké zkouška, jinde písemka. e je česká koncovka, angličtina ji nepotřebuje.
const zk = (s, e) => getLang() === 'cs' ? (s.level === 'vs' ? 'zkoušk' : 'písemk') + e : s.level === 'vs' ? 'exam' : 'test', Zk = (s, e) => zk(s, e).replace(/^./, c => c.toUpperCase());
const PARTS = live(() => ({ prehled: tr('Přehled'), plan: tr('Plán'), uceni: tr('Učení'), karticky: tr('Kartičky'), obrazky: tr('Obrázky'), tahak: tr('Tahák'), materialy: tr('Materiály'), kontrola: tr('Ke kontrole'), zkouska: tr('Nastavení') }));
const UNDER = { psat: 'karticky' };
let query = '';
const route = () => { const h = location.hash.slice(1); let m; if (h === 'uceni' && app.run && find(app.run.sid)) return { v: 'uceni' }; if ((m = h.match(/^p-([a-z0-9]+)-([a-z]+)$/i)) && find(m[1])) return { v: 'p', s: find(m[1]), tab: PARTS[m[2]] || UNDER[m[2]] ? m[2] : 'prehled' }; return { v: ['novy', 'data', 'predmety', 'penal', 'kalendar'].includes(h) ? h : 'zkousky' }; };
const cur = app.cur = () => route().s, obj = () => route().v === 'novy' ? app.wiz : cur();
const days = s => s.exam ? C.diff(T(), s.exam) : null;
const left = s => { const D = days(s); return D === null ? tr('bez termínu') : D < 0 ? tr('proběhla') : D === 0 ? tr('dnes') : D === 1 ? tr('zítra') : tr('za {0}', pl(D, 'den', 'dny', 'dní')); };

/* ---------- společné kusy ---------- */
const bar = mark;
const chips = (k, all, sel, multi) => `<div class="pick">${Object.entries(all).map(([v, n]) => `<button type="button" data-a="${multi ? 'tog' : 'setk'}" data-k="${k}" data-v="${v}" aria-pressed="${multi ? sel.includes(v) : String(sel) === v}">${esc(n)}</button>`).join('')}</div>`;
function agenda(s) {
  const t = T(), q = C.queue(s, t), done = s.did[t] || [], out = [], ms = C.milestones(s)[t] || [], D = days(s); if (D !== null && D < 0) return out;
  if (s.inbox.length) out.push({ k: 'kontrola', n: tr('Kontrola nových kartiček'), d: tr('{0} z materiálů, vyházíš ty špatné', cards(s.inbox.length)), sec: Math.min(600, s.inbox.length * 4) });
  const nw = q.filter(c => !c.fs).length;
  if (q.length) out.push({ k: 'den', n: tr('Dnešní dávka'), d: `${cards(q.length)}, ${nw ? `${tr('z toho {0},', pl(nw, 'nová', 'nové', 'nových'))} ` : ''}${mins(q.reduce((a, c) => a + C.seconds(c), 0))}`, sec: q.reduce((a, c) => a + C.seconds(c), 0) });
  else if (done.includes('den')) out.push({ k: 'den', n: tr('Dnešní dávka'), d: tr('hotovo'), done: true, sec: 0 });
  if (s.methods.includes('spoj') && !C.isOff(s, t) && C.active(s).filter(c => c.kind === 'term' && c.fs).length >= 4) out.push({ k: 'spoj', n: tr('Spojovačka'), d: tr('krátká hra na čas, asi minuta'), done: done.includes('spoj'), sec: 60 });
  for (const k of ms) out.push({ k, n: C.METHODS[k][0], d: k === 'test' ? tr('zjistíš, kde ztrácíš body, asi 10 min') : tr('jedna otázka nahlas, asi 10 min'), done: done.includes(k), sec: 600 });
  return out;
}
app.next = id => { for (const s of [find(id), ...byDate()]) if (s) { const x = agenda(s).find(x => !x.done); if (x) return { s, x }; } return null; };
const todo = s => agenda(s).filter(x => !x.done).reduce((a, x) => a + x.sec, 0);
const plan = (fc, lbl) => { const max = Math.max(1, ...fc.map(d => d.sec)); return `<div class="plan${fc.length > 45 ? ' many' : ''}" role="img" aria-label="${tr('Minuty učení po dnech: {0}', fc.slice(0, 14).map(d => `${date(d.day)} ${Math.round(d.sec / 60)}`).join(', '))}">${fc.map((d, i) => `<div data-a="jump" data-v="${d.day}" title="${date(d.day)}: ${d.sec ? mins(d.sec) : tr('volno')}"${i ? '' : ' class="now"'}><i style="height:${d.sec / max * 100}%"></i></div>`).join('')}</div><div class="axis"><b>${tr('dnes {0} min', Math.round(fc[0].sec / 60))}</b><span>${lbl}</span></div>`; };
const needs = (s, r, E) => !r.can ? tr('už nevyjde') : r.worst <= 0 ? tr('máš jistou') : r.best === r.worst ? tr('aspoň {0} z {1} bodů', nn(r.best), nn(E)) : r.sure ? tr('{0} až {1} z {2} bodů', nn(r.best), nn(r.worst), nn(E)) : tr('aspoň {0} z {1} bodů', nn(r.best), nn(E));
function ladder(s) {
  const G = C.grades(s); return `<ul class="ladder">${G.rows.map(r => `<li class="${s.goal === r.g ? 'goal' : ''}${r.can ? '' : ' off'}"><b>${esc(r.g)}</b><div class="rng"><i style="left:${Math.min(100, r.best / (G.E || 1) * 100)}%"></i></div><span>${needs(s, r, G.E)}</span></li>`).join('')}</ul>${G.open ? `<p class="mut sm">${tr('Barevná část začíná u bodů, které stačí, když ze zbylých částí ({0} b.) dostaneš všechno.', nn(G.open))}</p>` : ''}`;
}
function goalLine(s) { const G = C.grades(s), r = G.rows.find(x => x.g === s.goal); return r ? tr('Na {0}{1}: {2}', s.level === 'vs' ? '' : `${tr('známku')} `, esc(r.g), needs(s, r, G.E)) : ''; }

/* ---------- předměty podle data ---------- */
const byDate = () => app.S.subjects.slice().sort((a, b) => { const x = days(a), y = days(b); return (x === null ? 1e4 : x < 0 ? 2e4 - x : x) - (y === null ? 1e4 : y < 0 ? 2e4 - y : y); });
const short = s => { const D = days(s); return D === null ? tr('bez data') : D < 0 ? tr('po zkoušce') : D === 0 ? tr('dnes') : D === 1 ? tr('zítra') : `${D} ${pl(D, 'den', 'dny', 'dní').split(' ')[1]}`; };
/* ---------- přehled zkoušek ---------- */
// Celé datum i s dnem v týdnu, ať je jasné, kdy to přesně je.
const full = d => new Intl.DateTimeFormat(getLang() === 'cs' ? 'cs' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T12:00Z')).replace(',', '');
const Full = d => full(d).replace(/^./, c => c.toUpperCase());
const running = () => { const R = app.run, s = R && find(R.sid); return s && (R.q ? R.q.length : R.type === 'test' ? R.stage !== 'hotovo' : R.type === 'ustni' ? R.stage !== 'vysledek' : !R.end) ? s : null; };
// Lištou jde z učení kdykoli odejít, tady se do něj vrátí.
const resume = () => { const s = running(); return s ? `<a class="resume" href="#uceni"><span>${tr('Máš rozdělané učení')}<b>${esc(s.name)}</b></span><span class="btn small">${tr('Pokračovat')}</span></a>` : ''; };
const line = (s, x, big) => x.done ? `<li class="done"><span class="box" aria-hidden="true"></span><span><b>${x.n}</b><small>${tr('hotovo')}</small></span></li>` : `<li><button data-a="${x.k}" data-id="${s.id}"><span class="box" aria-hidden="true"></span><span class="vh">${esc(s.name)}: </span><span><b>${x.n}</b><small>${x.d}</small></span>${big ? `<span class="btn small">${tr('Začít')}</span>` : icon('next')}</button></li>`;

/* Rozvrh všech předmětů na n dní. Počítá se jednou, dokud se neuloží změna. */
const memo = {};
function sched(n) {
  const t = T(), key = `${app.rev}|${t}|${getLang()}`; if (memo.key !== key) { for (const k in memo) delete memo[k]; memo.key = key; } if (memo[n]) return memo[n];
  const D = Array.from({ length: n }, (_, i) => ({ day: C.addDays(t, i), sec: 0, l: [], ex: [] }));
  for (const s of app.S.subjects) {
    const x = days(s); if (x !== null && x < 0) continue; if (x !== null && x < n) D[x].ex.push(s);
    const a = agenda(s).filter(x => !x.done); if (a.length) { D[0].sec += todo(s); D[0].l.push([s, { sec: todo(s), a }]); }
    C.forecast(s, t, n).forEach((d, i) => { if (i && D[i] && (d.n || d.extra.length)) { D[i].sec += d.sec; D[i].l.push([s, d]); } });
  }
  return memo[n] = D;
}
let picked = null, month = 0;
const min = d => Math.max(1, Math.round(d.sec / 60));
const what = d => d.a ? d.a.map(x => x.n).join(', ') : [d.nw && pl(d.nw, 'nová kartička', 'nové kartičky', 'nových kartiček'), d.n - d.nw && tr('{0} k opakování', cards(d.n - d.nw)), ...d.extra.map(k => C.METHODS[k][0].toLowerCase())].filter(Boolean).join(', ');
const says = d => `${full(d.day)}: ${d.sec ? mins(d.sec) : tr('volno')}${d.ex.map(s => `, ${Zk(s, 'a').toLowerCase()} ${esc(s.name)}`).join('')}`;
const daybox = d => `<div class="daybox" role="status"><div class="row between"><h3>${d.day === T() ? tr('Dnes, {0}', full(d.day)) : Full(d.day)}</h3><b class="num">${d.sec ? mins(d.sec) : ''}</b></div>${d.ex.map(s => `<a class="dex" href="#p-${s.id}-prehled"><b>${Zk(s, 'a')}: ${esc(s.name)}</b></a>`).join('')}${d.l.map(([s, x]) => `<a class="dl" href="#p-${s.id}-plan"><i class="chip c${s.c}"></i><span><b>${esc(s.name)}</b><span>${what(x)}</span></span><span class="num">${min(x)} min</span></a>`).join('')}${d.l.length || d.ex.length ? '' : `<p>${tr('Volno, nic tě nečeká.')}</p>`}</div>`;
// Pravítko: den je centimetr, sloupec říká, kolik minut zabere, a praporek, kdy je zkouška.
function ruler(live) {
  const far = Math.max(0, ...live.map(s => days(s) ?? 0)), D = sched(Math.min(35, Math.max(14, far + 3))); if (!D.some(d => d.sec || d.ex.length)) return '';
  const max = Math.max(60, ...D.map(d => d.sec)), sel = D.find(d => d.day === picked) || D[0]; let row = 0;
  return `<section class="wrap sec"><h2>${tr('Jak daleko to je')}</h2><p class="lead">${tr('Praporek je den zkoušky, sloupec minuty učení. Ťukni na den a uvidíš, co tě čeká.')}</p><div class="rscroll" id="ruler"><div class="ruler">${D.map((d, i) => `<button id="d-${d.day}" data-a="pickday" data-v="${d.day}" aria-pressed="${d === sel}" class="rd${i ? '' : ' now'}${d.ex.length ? ' ex' : ''}"><span class="vh">${says(d)}</span><span class="col" aria-hidden="true">${d.ex.map(s => `<span class="flag c${s.c}${i > D.length - 3 ? ' lft' : ''}" style="--r:${row++ % 3}"><b>${esc(s.name)}</b></span>`).join('')}<small>${d.sec ? min(d) : ''}</small><i style="height:${d.sec / max * 100}%"></i></span><span class="cm" aria-hidden="true"><b class="dn">${+d.day.slice(8)}</b><span>${i ? WD[C.weekday(d.day)] : tr('dnes')}</span></span></button>`).join('')}</div></div>${daybox(sel)}</section>`;
}
function count(s) {
  const D = days(s), past = D !== null && D < 0, r = C.readiness(C.active(s), T());
  return `<li class="exam${!past && D !== null && D <= 3 ? ' soon' : ''}"><div class="dn2">${D === null ? '<b>?</b>' : past ? '<b>✓</b>' : D === 0 ? `<b class="w">${tr('dnes')}</b>` : `<b>${D}</b><span>${pl(D, 'den', 'dny', 'dní').split(' ')[1]}</span>`}</div><div><h3><a href="#p-${s.id}-prehled">${esc(s.name)}</a></h3><p>${s.exam ? `${Zk(s, 'a')}, ${full(s.exam)}` : tr('Bez termínu')}${C.isCram(s, T()) ? tr(', nalejvárna') : ''}${s.sample ? ` ${tr('· ukázka')}` : ''}</p><div class="know"><span>${tr('umíš')}</span>${bar(r)}<b class="num">${pc(r)}</b></div>${s.goal && !past ? `<p class="sm mut">${goalLine(s)}</p>` : ''}</div></li>`;
}
function vHome() {
  const L = byDate(), t = T();
  if (!L.length) return `<div class="wrap"><section class="pad"><div class="phead"><div><h1>${tr('Z čeho tě čeká zkouška?')}</h1></div>${buddy('vyhlizi')}</div><p>${tr('Zadej předmět a datum, nahraj materiály a {0} ti udělá plán, kartičky i testy.', NAME)}</p><div class="row"><a class="btn big" href="#novy">${tr('Přidat předmět')}</a><button class="txt" data-a="samples">${tr('Načíst ukázky')}</button></div></section></div>`;
  const live = L.filter(s => days(s) === null || days(s) >= 0), past = L.filter(s => !live.includes(s)), sec = live.reduce((a, s) => a + todo(s), 0);
  const now = live.map(s => [s, agenda(s)]).filter(([, l]) => l.length), first = now.flatMap(([, l]) => l).find(x => !x.done), D = full(t).split(' ');
  return `<div class="wrap desk"><section class="pad${first ? '' : ' fin'}"><div class="phead"><div><p class="wd">${D[0]}</p><h1>${D.slice(1).join(' ')}</h1><p class="sum">${sec ? tr('Dnes {0} učení', mins(sec)) : tr('Na dnešek máš hotovo')}</p></div>${buddy(sec ? 'pise' : 'jasa')}</div>
${now.map(([s, l]) => `<div class="group"><h2><a href="#p-${s.id}-prehled">${esc(s.name)}</a><span>${Zk(s, 'a')} ${left(s)}</span></h2><ol class="check">${l.map(x => line(s, x, x === first)).join('')}</ol>${l.some(x => x.k === 'den' && !x.done) && agenda(s).find(x => x.k === 'den').sec > 360 ? `<button class="btn line small kr" data-a="kratce" data-id="${s.id}">${tr('Mám jen 5 minut')}</button>` : ''}</div>`).join('')}${first ? '' : `<p>${tr('Můžeš si něco procvičit navíc, nebo si dát volno.')}</p><div class="row"><a class="btn" href="#penal">${tr('Procvičit navíc')}</a></div>${now.length ? `<span class="stamp" aria-hidden="true">${tr('Splněno')}</span>` : ''}`}</section>
<div>${resume()}${Streak.view()}${nag() ? `<div class="warn"><p><b>${tr('Dva týdny bez zálohy.')}</b> ${tr('Data jsou jen v tomhle prohlížeči.')}</p><button class="btn small" data-a="savefile">${tr('Uložit zálohu')}</button></div>` : ''}<section class="sec count"><h2>${tr('Do zkoušky zbývá')}</h2>${live.length ? `<ol class="exams">${live.map(count).join('')}</ol>` : `<p>${tr('Žádná zkouška před tebou není.')}</p>`}${past.length ? `<details><summary>${tr('Už za tebou: {0}', past.length)}</summary><ol class="exams">${past.map(count).join('')}</ol></details>` : ''}</section></div></div>
${ruler(live)}${L.some(s => s.sample) ? `<div class="wrap note"><p>${tr('Předměty označené jako ukázka mají vymyšlený průběh.')} <button class="txt" data-a="nosamples">${tr('Smazat ukázky')}</button></p></div>` : ''}`;
}

/* ---------- předměty: sešity se záložkami ---------- */
const parts = (s, on) => Object.entries(PARTS).filter(([k]) => k !== 'kontrola' || s.inbox.length).map(([k, n]) => `<a href="#p-${s.id}-${k}"${on === k ? ' aria-current="page"' : ''}>${n}${k === 'kontrola' ? ` <b class="cnt">${s.inbox.length}</b>` : ''}</a>`).join('');
const facts = s => [[Zk(s, 'a'), s.exam ? `${WD[C.weekday(s.exam)]} ${date(s.exam)}` : ''], [tr('Zbývá'), s.exam ? short(s) : ''], [tr('Umíš'), pc(C.readiness(C.active(s), T()))]];
const vPredmety = () => `<div class="wrap page"><div class="row between ptop"><h1>${tr('Předměty')}</h1>${app.S.subjects.length ? `<a class="btn small" href="#novy">${icon('plus')}${tr('Přidat')}</a>` : ''}</div><div class="shelf">${byDate().map(s => `<article class="book c${s.c}"><a class="cover" href="#p-${s.id}-prehled">${label(s.name, facts(s))}<span class="cfoot">${cards(s.cards.length)}${s.sample ? ` ${tr('· ukázka')}` : ''}</span></a><nav class="flags" aria-label="${tr('Části předmětu {0}', esc(s.name))}">${parts(s)}</nav></article>`).join('')}<a class="book new" href="#novy">${icon('plus')}<b>${tr('Nový sešit')}</b><span>${tr('Předmět, datum a materiály')}</span></a></div></div>`;

/* ---------- učit se: penál ---------- */
function vPenal() {
  const L = byDate().filter(s => s.cards.length), s = L.find(s => s.id === app.pen) || L[0];
  return `<div class="wrap page"><div class="ptop phero"><h1>${tr('Čím se chceš učit')}</h1>${buddy('jede')}</div>${resume()}${!s ? `<p class="lead">${tr('Tužky jsou připravené, chybí kartičky. Přidej předmět a materiály.')}</p><div class="row"><a class="btn big" href="#${app.S.subjects.length ? 'predmety' : 'novy'}">${app.S.subjects.length ? tr('Otevřít předměty') : tr('Přidat předmět')}</a></div>` : `${L.length > 1 ? `<div class="pick who" role="group" aria-label="${tr('Předmět')}">${L.map(x => `<button data-a="pen" data-id="${x.id}" aria-pressed="${x === s}"><i class="chip c${x.c}"></i>${esc(x.name)}</button>`).join('')}</div>` : ''}<div class="row weak"><button class="btn" data-a="cvik" data-id="${s.id}">${tr('Procvičit nejslabší')}</button><span class="mut">${tr('Dvanáct kartiček, které ti jdou nejhůř.')}</span></div>${pens(s)}`}</div>`;
}
function pens(s) {
  const n = k => k === 'test' ? s.cards.length : s.cards.filter(c => C.playable(c, k, s.cards)).length;
  return `<ul class="pens">${Object.entries(C.METHODS).map(([k, [name, d]], i) => `<li>${pencil(i, name, `data-a="${['spoj', 'ustni', 'test'].includes(k) ? k : 'cvik'}" data-id="${s.id}" data-m="${k}"${n(k) ? '' : ' disabled'}`)}<div class="pd"><p>${n(k) ? d : tr('Na tohle tu zatím nejsou vhodné kartičky.')}</p><label class="sw"><input type="checkbox" id="m-${k}" data-a2="method" data-id="${s.id}" data-k="${k}"${s.methods.includes(k) ? ' checked' : ''}><span>${tr('v plánu')}</span></label></div></li>`).join('')}${Say.can ? `<li>${pencil(8, tr('Poslech'), `data-a="poslech" data-id="${s.id}"${s.cards.some(c => c.kind !== 'pic') ? '' : ' disabled'}`)}<div class="pd"><p>${tr('Kartičky ti předčítám, i cestou do školy. Otázka, chvíle ticha, odpověď.')}</p><span class="mut sm">${tr('navíc k plánu')}</span></div></li>` : ''}</ul>`;
}

/* ---------- kalendář ---------- */
function vKalendar() {
  const t = T(), D = sched(120), by = Object.fromEntries(D.map(d => [d.day, d])), [y, m] = t.split('-').map(Number), a = new Date(Date.UTC(y, m - 1 + month, 1)), iso = a.toISOString().slice(0, 10), len = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)).getUTCDate(), lead = (C.weekday(iso) + 6) % 7;
  const inM = Array.from({ length: len }, (_, i) => C.addDays(iso, i)), sel = by[picked] && inM.includes(picked) ? by[picked] : by[t] && inM.includes(t) ? by[t] : inM.map(d => by[d]).find(d => d?.ex.length) || by[inM[0]], max = Math.max(1800, ...D.map(d => d.sec)), M = MON[a.getUTCMonth()];
  const last = app.S.subjects.map(s => s.exam || '').sort().at(-1) || t, more = month < 3 || last.slice(0, 7) > iso.slice(0, 7), did = d => app.S.subjects.some(s => s.did[d]?.length);
  return `<div class="wrap page"><div class="row between nowrap ptop"><h1>${M[0].toUpperCase() + M.slice(1)} <span class="yr">${a.getUTCFullYear()}</span></h1><div class="row nowrap mv"><button class="icb" id="mprev" data-a="month" data-v="-1" aria-label="${tr('Předchozí měsíc')}"${month > -2 ? '' : ' disabled'}>${icon('prev')}</button><button class="icb" id="mnext" data-a="month" data-v="1" aria-label="${tr('Další měsíc')}"${more && month < 4 ? '' : ' disabled'}>${icon('next')}</button></div></div>
<div class="twocal"><div class="cal"><div class="wds" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map(i => `<span>${WD[i]}</span>`).join('')}</div><div class="mon">${inM.map((d, i) => { const x = by[d], st = i ? '' : ` style="grid-column:${lead + 1}"`; return x ? `<button id="c-${d}" data-a="pickday" data-v="${d}" aria-pressed="${x === sel}" class="${d === t ? 'now' : ''}${x.ex.length ? ' ex' : ''}" aria-label="${says(x)}"${st}><b>${i + 1}</b>${x.ex.length ? ring : ''}${x.sec ? `<i style="width:${Math.max(16, Math.sqrt(x.sec / max) * 84)}%"></i>` : ''}</button>` : `<span class="gone"${st}><b>${i + 1}</b>${did(d) ? `<span class="ok" title="${tr('splněno')}">✓</span>` : ''}</span>`; }).join('')}</div><p class="sm mut key"><span><i class="kmark"></i>${tr('učení, čím delší tah, tím víc minut')}</span><span><i class="kring">${ring}</i>${tr('zkouška')}</span></p></div>${sel ? daybox(sel) : `<div class="daybox"><p>${tr('Tenhle měsíc už je za tebou.')}</p></div>`}</div></div>`;
}

/* ---------- předmět ---------- */
function head(s, tab) {
  const D = days(s);
  return `<div class="bhead c${s.c}"><div class="wrap"><div class="lab"><h1>${esc(s.name)}</h1><p>${s.exam ? `${Zk(s, 'a')} ${WD[C.weekday(s.exam)]} ${date(s.exam)}` : tr('Datum zatím chybí')}${s.formats.length ? `<span class="fmts"> · ${s.formats.map(f => C.FORMATS[f].toLowerCase()).join(', ')}</span>` : ''}</p></div>${D === null || D < 0 ? '' : `<div class="cd"><b>${D || tr('dnes')}</b>${D ? `<span>${pl(D, 'den', 'dny', 'dní').split(' ')[1]}</span>` : ''}</div>`}</div></div>
<nav class="tabs" aria-label="${tr('Části předmětu {0}', esc(s.name))}"><div class="wrap">${parts(s, UNDER[tab] || tab)}</div></nav>`;
}
function trend(s, fc) {
  const h = Object.entries(s.hist).sort(), t = T(); if (!s.exam || fc.length < 2) return '';
  const a = h[0]?.[0] < s.start ? h[0][0] : s.start, W = Math.max(1, C.diff(a, s.exam)), x = d => C.diff(a, d) / W * 100, y = v => 100 - v * 100, now = C.readiness(C.active(s), t);
  const past = [...h.filter(([d]) => d < t), [t, now]], fut = [[t, now], ...fc.map(d => [C.addDays(d.day, 1), d.ready])], P = l => l.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<div class="sheet"><h3>${tr('Jak roste, co umíš')}</h3><p class="mut sm">${tr('Plná čára je, co máš za sebou. Přerušovaná je nejlepší případ: plán dodržíš a na všechno odpovíš správně.')}</p><div class="trend"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${tr('Teď {0}, v den {1} odhadem {2}', pc(now), zk(s, 'y'), pc(fc.at(-1).ready))}"><path d="M0 0H100M0 50H100" class="grid"/><polyline points="${P(fut)}" class="fut"/><polyline points="${P(past)}" class="past"/></svg><span style="left:${x(t)}%;top:${y(now)}%" class="dot"></span></div><div class="axis"><span>${date(a)}</span><span>${tr('dnes {0}', pc(now))}</span><span>${tr('{0} až {1}', date(s.exam), pc(fc.at(-1).ready))}</span></div></div>`;
}
const gaps = s => { const o = {}; for (const c of C.active(s)) (o[c.topic || tr('Bez tématu')] ||= []).push(c); return Object.entries(o).map(([n, c]) => [n, C.readiness(c, T()), c]).sort((a, b) => a[1] - b[1]); };
function vPrehled(s) {
  const t = T(), D = days(s), a = agenda(s), act = C.active(s), cram = C.isCram(s, t), fc = C.forecast(s, t), r = C.readiness(act, t), seen = act.filter(c => c.fs).length;
  if (D !== null && D < 0) return `<div class="wrap hero"><div class="gap"><h2 class="mid">${tr('Máš po všem')}</h2><p>${tr('Kartičky ti tu zůstanou. Když jdeš na další termín, nastav nové datum.')}</p><div class="row"><a class="btn big" href="#p-${s.id}-zkouska">${tr('Nové datum')}</a></div></div>${buddy('absolvent')}</div>`;
  if (!s.cards.length && s.inbox.length) return `<div class="wrap hero"><div class="gap"><h2 class="mid">${tr('Mrkni, co jsem našel')}</h2><p>${tr('{0} z tvých materiálů. Vyhoď, co nedává smysl, a ze zbytku postavím plán.', cards(s.inbox.length))}</p><div class="row"><button class="btn big" data-a="kontrola">${tr('Zkontrolovat')}</button></div></div>${buddy('cte')}</div>`;
  if (!s.cards.length) return `<div class="wrap hero"><div class="gap"><h2 class="mid">${tr('Dej mi materiály')}</h2><p>${tr('Poznámky, prezentace nebo skripta. Udělám z nich kartičky a testy a rozvrhnu je do dní.')}</p><div class="row"><a class="btn big" href="#p-${s.id}-materialy">${tr('Nahrát materiály')}</a><a class="txt" href="#p-${s.id}-psat">${tr('Napsat kartičky ručně')}</a></div></div>${buddy('ji')}</div>`;
  const open = a.filter(x => !x.done), off = C.isOff(s, t), pick = cram ? C.cramPick(s, t).length : 0, un = act.length - seen;
  const title = !open.length ? off ? tr('Dnes máš volno') : tr('Na dnešek hotovo') : cram ? tr('Nalejvárna') : tr('Co dnes');
  const over = !cram && Math.max(0, ...fc.map(d => d.sec)) > s.mins * 60 * 1.25;
  const fb = vFb(s); return `${fb ? `<div class="wrap" style="margin-bottom:20px">${fb}</div>` : ''}<div class="wrap"><div class="sheet nowbox"><div class="gap"><h2>${title}</h2>
${cram ? `<p>${un ? tr('Do {0} stihneš ještě {1}. {2}', zk(s, 'y'), pick === un ? tr('všechno, co ti chybí') : tr('{0} z {1}', pl(pick, 'kartičku', 'kartičky', 'kartiček'), un), pick < un ? tr('Beru je od nejdůležitějších, zbytek vynechávám.') : tr('Beru je od nejdůležitějších.')) : tr('Všechno už máš jednou za sebou, teď opakuj.')}</p>` : !open.length ? `<p>${off ? tr('Kdyby se ti chtělo, můžeš něco procvičit.') : tr('Zítra pokračujeme. Procvičovat můžeš i navíc.')}</p>` : ''}
${a.length ? `<ol class="check todo">${a.map(x => line(s, x, x === open[0])).join('')}</ol>` : `<div class="row">${off ? `<button class="btn" data-a="denf">${tr('Učit se i tak')}</button>` : ''}<button class="btn line" data-a="cvik">${tr('Procvičit nejslabší')}</button></div>`}
${cram ? `<div class="row"><a class="btn line" href="#p-${s.id}-tahak">${tr('Tahák na jednu stránku')}</a><button class="txt" data-a="cram" data-v="">${tr('Učit se normálně')}</button></div>` : D !== null && D <= 3 && D >= 0 && un ? `<div class="row"><button class="btn line" data-a="cram" data-v="1">${tr('Přepnout na nalejvárnu')}</button></div>` : ''}</div>${buddy(open.length ? cram ? 'panika' : 'cte' : off ? 'spi' : 'jasa')}</div>
${over ? `<div class="warn"><p><b>${tr('Do {0} minut denně se to nevejde.', s.mins)}</b> ${tr('V nejplnější den to vychází na {0} min.', Math.round(Math.max(...fc.map(d => d.sec)) / 60))}</p>${act.some(c => c.w === 1) ? `<button class="btn small" data-a="skip1">${tr('Vynechat okrajové')}</button>` : ''}<a class="btn line small" href="#p-${s.id}-zkouska">${tr('Upravit čas')}</a></div>` : ''}</div>
<section class="wrap sec"><h2>${tr('Jak na tom jsi')}</h2><div class="know huge"><b>${pc(r)}</b>${bar(r)}</div><p class="lead">${tr('látky si teď nejspíš vybavíš. Je to odhad podle odpovědí a co je neprobrané, počítá se jako nula.')}</p><p class="lead"><b>${tr('{0} z {1}', seen, act.length)}</b> ${tr('kartiček už máš za sebou.')}</p><div class="two">${trend(s, fc)}<div class="sheet"><h3>${tr('Kde máš mezery')}</h3><p class="mut sm">${tr('Klikni na téma a uvidíš jeho kartičky.')}</p><ul class="topics">${gaps(s).slice(0, 8).map(([n, x, c]) => `<li><button data-a="topic" data-v="${esc(c[0].topic || '')}">${esc(n)} <span class="mut sm">${c.length}×</span></button>${bar(x)}<b>${pc(x)}</b></li>`).join('')}</ul></div></div></section>
<section class="wrap sec"><h2>${tr('Body a známka')}</h2><div class="two"><div class="sheet gap"><h3>${s.goal ? tr('Co ti chybí na {0}{1}', s.level === 'vs' ? '' : `${tr('známku')} `, esc(s.goal)) : tr('Kolik bodů potřebuješ')}</h3>${ladder(s)}<div class="row"><a class="btn line small" href="#p-${s.id}-zkouska">${tr('Doplnit body nebo změnit cíl')}</a></div></div>${s.tests.length ? `<div class="sheet"><h3>${tr('Zkoušky nanečisto')}</h3><div class="tests">${s.tests.slice(-6).map(x => `<div><span>${date(x.day)}</span>${bar(x.pct)}<b>${pc(x.pct)}</b></div>`).join('')}</div></div>` : ''}</div></section>`;
}
function vPlan(s) {
  const t = T(); if (!s.cards.length) return `<div class="wrap page gap"><h2>${tr('Plán vznikne z materiálů')}</h2><p>${tr('Jakmile nějaké nahraješ, rozdělím je do dní.')}</p><a class="btn" href="#p-${s.id}-materialy">${tr('Nahrát materiály')}</a></div>`;
  const fc = C.forecast(s, t); if (!fc.length) return `<div class="wrap page"><p>${days(s) === 0 ? tr('{0} je dnes, plán končí. Hodně štěstí!', Zk(s, 'a')) : tr('Plán skončil.')}</p></div>`;
  const doneT = s.did[t] || [];
  return `<div class="wrap page gap"><div class="sheet"><h2>${tr('Kolik času ti to denně vezme')}</h2><p class="mut sm">${tr('Počítá s tím, že budeš většinou odpovídat správně. Když něco nepůjde, plán se sám přepočítá.')}</p>${plan(fc, s.exam ? `${zk(s, 'a')} ${date(s.exam)}` : date(fc.at(-1).day))}</div>
<ol class="days">${fc.map((d, i) => {
    const last = s.exam && C.diff(d.day, s.exam) <= C.FINAL, tp = Object.entries(d.topics), rev = d.n - d.nw;
    return `<li id="pd-${d.day}" class="${d.off ? 'off' : ''}"><div class="dd"><b>${i === 0 ? tr('Dnes') : i === 1 ? tr('Zítra') : WD[C.weekday(d.day)]}</b><span>${date(d.day)}</span></div><div>${d.off ? `<p class="mut">${tr('Volno')}</p>` : !d.n && !d.extra.length ? `<p class="mut">${doneT.includes('den') && !i ? tr('Hotovo') : tr('Nic na opakování')}</p>` : `${tp.length ? `<p><b>${tr('Nové:')}</b> ${tp.map(([n, c]) => `${esc(n)} (${c})`).join(', ')}</p>` : ''}${rev ? `<p>${last ? `<b>${tr('Závěrečné opakování:')}</b>` : tr('Opakování:')} ${cards(rev)}</p>` : ''}${d.extra.map(k => `<p><mark>${C.METHODS[k][0]}</mark></p>`).join('')}`}</div><span class="num">${d.sec ? `${Math.max(1, Math.round(d.sec / 60))} min` : ''}</span></li>`;
  }).join('')}${s.exam ? `<li class="fin"><div class="dd"><b>${WD[C.weekday(s.exam)]}</b><span>${date(s.exam)}</span></div><div><p><b>${Zk(s, 'a')}</b></p></div><span></span></li>` : ''}</ol>
${s.exam && days(s) > 0 && (!window.claude || app.dl) ? `<div class="sheet gap"><h2>${tr('Připomínky v kalendáři')}</h2><p>${tr('Přidá ti do kalendáře v telefonu učení na každý den, kdy nemáš volno, a {0} s upozorněním den předem.', zk(s, 'u'))}</p><div class="row end2"><label class="f"><span>${tr('V kolik se chceš učit')}</span><input type="time" id="caltime" value="${LS('kujon.cas') || '17:00'}"></label><button class="btn line" data-a="ics">${tr('Stáhnout do kalendáře')}</button></div><p class="sm mut">${tr('Když změníš datum {0}, staré události smaž a stáhni si nové.', zk(s, 'y'))}</p></div>` : ''}</div>`;
}
const vUceni = s => `<div class="wrap page"><h2>${tr('Čím se chceš učit')}</h2><p class="lead">${tr('Zapnuté způsoby ti {0} střídá v denním plánu. Cvičit můžeš kdykoli kterýkoli.', NAME)}</p>${pens(s)}</div>`;
let filt = 'vse';
const FILT = live(() => ({ vse: [tr('Všechny'), () => true], dnes: [tr('Na řadě'), (c, s, t) => { const d = c.fs && C.dueDay(c, s.exam, C.isCram(s, t)); return d && d <= t; }], tezke: [tr('Nejdou mi'), c => c.fs?.lapses > 0], dul: [tr('Důležité'), c => c.w === 3], nove: [tr('Nové'), c => !c.fs] }));
const rows = s => { const k = query.toLowerCase(), t = T(), cram = C.isCram(s, t), l = s.cards.filter(c => (c.q + c.a + c.topic).toLowerCase().includes(k) && FILT[filt][1](c, s, t)); return l.slice(0, 200).map(c => { const d = C.dueDay(c, s.exam, cram); return `<li><button class="star" data-a="star" data-id="${c.id}" aria-pressed="${c.w === 3}" aria-label="${tr('Důležité: {0}', esc(c.q))}">${icon('star')}</button><div><div class="kind">${KIND[c.kind]}${c.topic ? ' · ' + esc(c.topic) : ''} · ${!c.fs ? tr('nová') : !d ? tr('hotovo') : d <= t ? tr('na řadě dnes') : tr('znovu {0}', date(d))}${c.w === 1 ? ` ${tr('· okrajové')}` : ''}</div>${c.kind === 'pic' ? `<b>${fmt(c.a)}</b>` : `<b>${fmt(c.q)}</b><div class="a">${fmt(c.a)}</div>`}</div><button class="icb" data-a="edit" data-id="${c.id}" aria-label="${tr('Upravit: {0}', esc(c.q))}" title="${tr('Upravit')}">${icon('edit')}</button></li>`; }).join('') + (l.length > 200 ? `<li><div style="grid-column:1/4">${tr('Zobrazuju prvních 200 z {0}. Upřesni hledání.', l.length)}</div></li>` : '') || `<li><div style="grid-column:1/4">${tr('Nic takového tu není.')}</div></li>`; };
const crumb = (s, to, n) => `<a class="crumb" href="#p-${s.id}-${to}">← ${n}</a>`;
const vKarty = s => `<div class="wrap page gap"><div class="row between"><h2>${cards(s.cards.length)}</h2><div class="row"><a class="btn small" href="#p-${s.id}-psat">${tr('Psát kartičky')}</a><button class="btn line small" data-a="share">${tr('Sdílet balíček')}</button></div></div><input type="search" id="find" aria-label="${tr('Hledat v kartičkách')}" placeholder="${tr('Hledat v kartičkách')}" value="${esc(query)}"><div class="pick" role="group" aria-label="${tr('Které kartičky ukázat')}">${Object.entries(FILT).map(([k, [n, f]]) => `<button data-a="filt" data-v="${k}" aria-pressed="${filt === k}">${n} <small>${s.cards.filter(c => f(c, s, T())).length}</small></button>`).join('')}</div><p class="sm">${tr('Hvězdička znamená důležité. Podle ní se řídí tahák i nalejvárna.')}</p><div class="sheet"><ul class="items" id="rows">${rows(s)}</ul></div></div>`;
/* ---------- rychlé psaní a kontrola ---------- */
let done = [];
const F = () => app.fast ||= { q: '', a: '', t: '' };
const fastList = s => { const l = done.map(id => s.cards.find(c => c.id === id)).filter(Boolean); return l.length ? `<h2>${tr('Právě přidané: {0}', l.length)}</h2><div class="sheet"><ul class="items two2">${l.slice().reverse().map(c => `<li><div><b>${fmt(c.q)}</b><div class="a">${fmt(c.a)}</div></div><button class="icb" data-a="edit" data-id="${c.id}" aria-label="${tr('Upravit: {0}', esc(c.q))}" title="${tr('Upravit')}">${icon('edit')}</button></li>`).join('')}</ul></div>` : ''; };
const vPsat = s => `<div class="wrap page gap">${crumb(s, 'karticky', tr('Kartičky'))}<h2>${tr('Psát kartičky')}</h2><p>${tr('Pojem, Enter, význam, Enter a píšeš další. Otázka končí otazníkem.')}</p><form class="sheet gap" data-f="fast"><label class="f"><span>${tr('Pojem nebo otázka')}</span><input type="text" id="fq" autocomplete="off" enterkeyhint="next" value="${esc(F().q)}"></label><label class="f"><span>${tr('Význam nebo odpověď')}</span><textarea id="fa" rows="2" enterkeyhint="send">${esc(F().a)}</textarea></label><label class="f"><span>${tr('Téma, zůstane i pro další')}</span><input type="text" id="ft" list="topics" autocomplete="off" maxlength="90" value="${esc(F().t)}"></label><datalist id="topics">${[...new Set(s.cards.map(c => c.topic).filter(Boolean))].slice(0, 60).map(t => `<option value="${esc(t)}">`).join('')}</datalist><div class="row"><button class="btn">${tr('Přidat')}</button><button type="button" class="txt" data-a="edit">${tr('Podrobnější kartička')}</button></div></form><div class="gap" id="fastlist">${fastList(s)}</div></div>`;
function addFast() {
  const s = cur(), f = F(), q = f.q.trim(), a = f.a.trim(); if (!q) return $('#fq').focus(); if (!a) return $('#fa').focus();
  if (s.cards.some(c => c.q.toLowerCase() === q.toLowerCase())) { toast(tr('Tuhle kartičku už máš.')); return $('#fq').focus(); }
  const c = { id: C.uid(), kind: /\?$/.test(q) ? 'card' : 'term', q, a, topic: f.t.trim(), w: 2 }; s.cards.push(c); done.push(c.id); save();
  f.q = f.a = $('#fq').value = $('#fa').value = ''; $('#fastlist').innerHTML = fastList(s); $('#fq').focus();
}
const SHOW = 300, okN = s => s.inbox.filter(c => !c.no).length, addTxt = n => n ? tr('Přidat {0}', pl(n, 'kartičku', 'kartičky', 'kartiček')) : tr('Zahodit všechny');
function vKontrola(s) {
  const P = app.proc?.sid === s.id; if (!s.inbox.length) return `<div class="wrap page gap"><h2>${P ? tr('Ještě čtu materiály') : tr('Není co kontrolovat')}</h2><p>${P ? tr('Za chvilku je to tady.') : tr('Nové kartičky z materiálů se ukážou nejdřív tady.')}</p><div class="row"><a class="btn line" href="#p-${s.id}-materialy">${tr('Materiály')}</a></div></div>`;
  const li = c => `<li class="${c.no ? 'no' : ''}"><label class="keep"><input type="checkbox" id="k-${c.id}" data-a2="keep" data-id="${c.id}"${c.no ? '' : ' checked'} aria-label="${tr('Nechat: {0}', esc(c.q))}"></label><label for="k-${c.id}"><span class="kind">${KIND[c.kind]}${c.topic ? ' · ' + esc(c.topic) : ''}</span><b>${fmt(c.q)}</b><span class="a">${fmt(c.a)}</span></label><button class="icb" data-a="edit" data-id="${c.id}" aria-label="${tr('Upravit: {0}', esc(c.q))}" title="${tr('Upravit')}">${icon('edit')}</button></li>`;
  const g = s.inbox.filter(c => c.g), r = s.inbox.filter(c => !c.g), box = l => `<div class="sheet"><ul class="items">${l.slice(0, SHOW).map(li).join('')}</ul>${l.length > SHOW ? `<p class="mut">${tr('A dalších {0}. Přidají se taky, najdeš je pak v Kartičkách.', l.length - SHOW)}</p>` : ''}</div>`;
  return `<div class="wrap page gap"><div><h2>${tr('Zkontroluj, co jsem našel')}</h2><p>${tr('Odškrtni, co nedává smysl. Do plánu půjde jen to, co necháš.')}</p>${s.inbox.some(c => c.no === 2) ? `<p class="mine">${tr('Některé kartičky jsem odškrtl předem, protože takové většinou vyhazuješ.')}</p>` : ''}</div>${g.length ? `<div class="row between"><h3>${tr('Tady jsem hádal ze souvislého textu')}</h3><button class="txt" data-a="nog">${g.every(c => c.no) ? tr('Zaškrtnout všechny') : tr('Odškrtnout všechny')}</button></div>${box(g)}` : ''}${r.length ? `${g.length ? `<h3>${tr('Tohle bylo v materiálech vyznačené')}</h3>` : ''}${box(r)}` : ''}<div class="foot"><button class="btn big wide" data-a="accept" id="accept">${addTxt(okN(s))}</button></div></div>`;
}
const vObr = s => `<div class="wrap page gap">${Pics.view(s)}</div>`;
function vTahak(s) {
  const all = C.active(s).filter(c => c.w === 3), l = all.filter(c => c.kind !== 'pic'), pics = [...new Set(all.map(c => c.p).filter(Boolean))], o = {}; for (const c of l) (o[c.topic || tr('Bez tématu')] ||= []).push(c);
  return `<div class="wrap page gap"><div class="row between"><h2>${tr('Tahák')}</h2><button class="btn line small" data-a="copytahak">${tr('Zkopírovat')}</button></div><p>${tr('Jen kartičky s hvězdičkou. Na poslední projití před {0}, ne do rukávu.', s.level === 'vs' ? tr('zkouškou') : tr('písemkou'))}</p>${all.length ? `<div class="crib">${pics.map(p => `<div class="sheet">${Pics.full(s, p)}</div>`).join('')}${Object.entries(o).map(([n, c]) => `<div class="sheet"><h3>${esc(n)}</h3><dl>${c.map(x => `<dt>${fmt(x.kind === 'cloze' ? x.q.replace('[…]', `==${x.a}==`) : x.q)}</dt>${x.kind === 'cloze' ? '' : `<dd>${x.kind === 'open' ? `<ul>${C.points(x.a).map(p => `<li>${fmt(p)}</li>`).join('')}</ul>` : fmt(x.a)}</dd>`}`).join('')}</dl></div>`).join('')}</div>` : `<p>${tr('Zatím nic důležitého. Označ kartičky hvězdičkou.')}</p>`}</div>`;
}
const drop = (id, big) => `<div class="drop"><label for="${id}">${blot('kouka', false)}<b>${big}</b><span>${tr('PDF, Word, PowerPoint, text nebo tabulka CSV. Klidně víc souborů najednou.')}</span></label><input id="${id}" class="hid" type="file" accept="${Files.ACCEPT}" multiple></div>`;
const aiNote = () => AI.has() ? tr('Materiály přečte Claude přes tvůj účet a počítá se to do tvého limitu. Jinam nejdou.') : tr('{0} čte materiály přímo ve tvém prohlížeči, bez tvého zaškrtnutí se nic nikam neposílá. Najde pojmy, definice, letopočty, otázky a body pod nadpisy.', NAME);
// Souhlas platí jen pro soubory, které se právě nahrávají, pak se zase vypne.
const consent = () => Share.on() ? `<div class="gap consent"><label class="row nowrap"><input type="checkbox" id="share" data-a2="share"${app.share ? ' checked' : ''}><span>${tr('Ano, pošli tyhle zápisky i na server, ať se z nich {0} učí', NAME)}</span></label><p class="sm mut">${tr('Bez zaškrtnutí se nic neodešle a zápisky zůstanou jen v tomhle prohlížeči. Se zaškrtnutím se jejich text odešle a uloží na server.')}</p><details class="sm"><summary>${tr('Co přesně se odešle a kdo to uvidí')}</summary><p>${tr('Text zápisků, název předmětu, typ souboru, úroveň školy, jazyk a verze aplikace, ne soubor samotný. Co vypadá jako mail nebo mobil, se předtím vyškrtne. Server běží u Cloudflare a zápisky čte jen autor aplikace a AI Claude, se kterou ji vylepšuje. Posílej jen svoje a bez cizích jmen. Kdykoli je tu ze serveru smažeš, jinak zmizí po roce.')}</p></details></div>` : '';
const guide = open => `<details class="sheet guide"${open ? ' open' : ''}><summary><b>${tr('Podle čeho poznám, co je důležité')}</b></summary><div class="gap"><p>${tr('Nerozumím textu jako člověk, řídím se tím, jak je vyznačený. Než zápisky nahraješ, můžeš si je podle toho upravit.')}</p>${[
  [tr('Nejvyšší důležitost'), [[tr('Rámeček, podbarvený odstavec nebo celá tučná věta'), tr('vždycky z toho něco bude')], [tr('„Důležité:“, „Pozor:“, „Zapamatuj si:“, dva vykřičníky, „bude v testu“'), tr('totéž')], [tr('Nadpis a pod ním text nebo odrážky'), tr('otázka na vysvětlení')], [tr('Pojem ze sylabu, z nadpisu nebo takový, který se pořád opakuje'), tr('dostane hvězdičku')]]],
  [tr('Udělám z toho kartičku'), [[tr('Tučné, barevné, zvýrazněné nebo podtržené slovo'), tr('pojem, nebo vynechané slovo ve větě')], [tr('Pojem – vysvětlení, Pojem: vysvětlení, pojem = vysvětlení'), tr('pojem')], [tr('Tabulka se záhlavím'), tr('kartička z každého řádku')], [tr('Věta uvozená dvojtečkou a pod ní seznam'), tr('vyjmenuj')], [tr('Otázka? a odpověď na dalším řádku'), tr('otázka')], [tr('otázka :: odpověď'), tr('otázka')], [tr('Věta s ==důležitým slovem=='), tr('doplňovačka')]]],
  [tr('Tady jen hádám'), [[tr('Věty jako „Paměť je schopnost…“'), tr('pojem')], [tr('Věty s letopočtem'), tr('doplň rok')]]],
  [tr('Tohle vynechám'), [[tr('Obrázky, skeny a rukopis'), tr('text v nich nepřečtu')], [tr('Literatura, obsah, záhlaví a čísla stránek'), tr('neučí se')], [tr('Barva, když je barevná velká část textu'), tr('beru ji jako vzhled')]]]
].map(([h, l]) => `<h3>${h}</h3><ul class="topics">${l.map(([a, b]) => `<li class="t2"><span>${esc(a)}</span><span class="mut">${b}</span></li>`).join('')}</ul>`).join('')}</div></details>`;
/* ---------- hodnocení ---------- */
const SCORE = live(() => [tr('Vůbec'), tr('Spíš ne'), tr('Napůl'), tr('Skoro všechno'), tr('Přesně')]);
const FTAG = live(() => ({ miss: tr('Chybělo důležité'), junk: tr('Moc zbytečností'), wrong: tr('Špatné otázky nebo odpovědi'), read: tr('Špatně přečtený soubor') }));
const fbMats = s => s.materials.filter(m => m.kind === 'text' && (app.fb?.m || []).includes(m.id));
function vFb(s) {
  const f = app.fb; if (!Share.on() || !f || f.sid !== s.id) return ''; const un = fbMats(s).filter(m => !m.sent);
  return `<form class="sheet gap fb" data-f="fb"><div class="row between nowrap"><h2>${tr('Našel jsem to důležité?')}</h2>${pose(f.score > 3 ? 'jasa' : 'pise')}</div><div class="pick" role="group" aria-label="${tr('Hodnocení')}">${SCORE.map((n, i) => `<button type="button" data-a="fbs" id="fb${i + 1}" data-v="${i + 1}" aria-pressed="${f.score === i + 1}">${n}</button>`).join('')}</div>${f.score ? `<div class="f"><span>${tr('Co nesedělo (nemusíš nic)')}</span><div class="pick">${Object.entries(FTAG).map(([k, n]) => `<button type="button" data-a="fbt" id="fbt-${k}" data-v="${k}" aria-pressed="${f.tags.includes(k)}">${n}</button>`).join('')}</div></div><label class="f" for="fbc">${tr('Komentář pro autora')}<textarea id="fbc" maxlength="2000" style="min-height:90px" placeholder="${tr('Třeba: přeskočilo to celou tabulku, nebo co mělo být důležité')}">${esc(f.text)}</textarea></label>${un.length ? `<label class="row nowrap"><input type="checkbox" id="fbn" data-a2="fbn"${f.notes ? ' checked' : ''}><span>${tr('Přiložit i zápisky, ať je vidět, kde byla chyba: {0}', un.map(m => esc(m.name)).join(', '))}</span></label>` : ''}<p class="sm mut">${tr('Odešle se hodnocení, komentář, počty nechaných a vyhozených kartiček, úroveň školy, jazyk a verze aplikace. Uloží se to na dva roky a čte to jen autor a AI Claude. Když jsou na serveru i zápisky, přidá se k nim seznam vyhozených kartiček.')}</p>` : ''}<div class="row">${f.score ? `<button class="btn"${f.busy ? ' disabled' : ''}>${f.busy ? tr('Odesílám…') : tr('Odeslat hodnocení')}</button>` : ''}<button type="button" class="txt" data-a="fbx">${tr('Teď ne')}</button></div></form>`;
}
async function sendMats(s, l) { let n = 0; for (const m of l) { if (m.sent) { n++; continue; } const r = await Share.sendNotes(s, m); if (r) { m.sent = r; n++; } } await save(); return n; }
async function sendFb() {
  const f = app.fb, s = f && find(f.sid); if (!s || !f.score || f.busy) return; f.busy = 1; render();
  const l = fbMats(s); let ok = true; if (f.notes) ok = await sendMats(s, l) === l.length; const note = l.find(m => m.sent)?.sent;
  const r = ok && await Share.sendFeedback(s, { score: f.score, tags: f.tags, comment: f.text, stats: f.stats, ...(note ? { note, dropped: f.dropped } : {}) });
  f.busy = 0; if (r) { app.fb = null; toast(tr('Díky, dorazilo to.')); } else toast(tr('Neodeslalo se to. Zkus to za chvíli, nic se neztratilo.')); render();
}
function vMat(s) {
  const P = app.proc?.sid === s.id ? app.proc : null;
  return `<div class="wrap page gap">${s.inbox.length && !P ? `<div class="warn"><p><b>${tr('{0} na kontrolu.', pl(s.inbox.length, 'nová kartička čeká', 'nové kartičky čekají', 'nových kartiček čeká'))}</b> ${tr('Do plánu půjdou, až je projdeš.')}</p><button class="btn small" data-a="kontrola">${tr('Zkontrolovat')}</button></div>` : ''}${s.materials.length ? `<h2>${tr('Nahrané')}</h2><div class="sheet"><ul class="items">${s.materials.map(m => { const w = s.inbox.filter(c => c.m === m.id).length, n = s.cards.filter(c => c.m === m.id).length + w; return `<li><span class="tag">${m.kind === 'sylabus' ? tr('sylabus') : tr('materiál')}</span><div><b>${esc(m.name)}</b><div class="mut sm">${date(m.day)} · ${m.kind === 'sylabus' ? pl(s.topics.length, 'téma', 'témata', 'témat') : cards(n)}${w ? tr(', čeká na kontrolu') : ''}${m.sent ? ` · ${tr('i na serveru')} <button class="txt" data-a="unsend" data-id="${m.id}">${tr('Smazat ze serveru')}</button>` : ''}${m.missing ? ` · ${pl(m.missing, 'část chybí', 'části chybí', 'částí chybí')}` : ''}</div></div><div class="row">${m.kind === 'sylabus' || P || (n && !AI.has()) ? '' : `<button class="txt" data-a="redo" data-id="${m.id}">${n ? tr('Doplnit další') : tr('Zkusit znovu')}</button>`}<button class="icb" data-a="delmat" data-id="${m.id}" aria-label="${tr('Smazat {0}', esc(m.name))}" title="${tr('Smazat')}">${icon('trash')}</button></div></li>`; }).join('')}</ul></div><h2>${tr('Přidat další')}</h2>` : ''}
${P ? '' : guide() + consent()}
${P ? `<div class="sheet gap work">${pose('ji')}<div class="gap" role="status"><h2>${P.step ? tr('Dělám z toho kartičky') : tr('Čtu soubor')}</h2><p>${esc(P.name)}${P.of > 1 ? tr(', část {0} z {1}', Math.min(P.of, P.step + 1), P.of) : ''}</p>${bar(P.of ? (P.step + .3) / P.of : .1)}</div></div>` : `<div class="steps">${drop('file', tr('Nahraj materiály'))}<div class="gap"><label class="f" for="paste">${tr('Nebo vlož text')}</label><textarea id="paste" style="min-height:120px" placeholder="${tr('Poznámky, balíček od spolužáka nebo odpověď od AI')}">${esc(app.paste || '')}</textarea><div class="row"><button class="btn" data-a="paste">${tr('Zpracovat')}</button></div></div></div>`}<p class="sm">${aiNote()}</p>${vFb(s) || (Share.on() && s.materials.some(m => m.kind === 'text') && !P ? `<p><button class="txt" data-a="fbo">${tr('Ohodnotit, jak jsem to přečetl')}</button></p>` : '')}
<div class="modes"><a class="mode on out" href="#p-${s.id}-psat"><h3>${tr('Napsat ručně')}</h3><p>${tr('Pojem, Enter, význam, Enter. Nejrychlejší cesta k dobrým kartičkám.')}</p></a><a class="mode on out" href="#p-${s.id}-obrazky"><h3>${tr('Obrázek s popisky')}</h3><p>${tr('Schéma nebo mapa. Popisky zakryješ a hádáš.')}</p></a></div>
<details class="sheet"><summary><b>${tr('Máš kartičky v Anki nebo Quizletu? Přenes je')}</b></summary><div class="gap"><h3>Quizlet</h3><p>${tr('Otevři svůj set, v nabídce se třemi tečkami zvol Export, text zkopíruj a vlož sem do pole pro text. Oddělovače nech tak, jak jsou. Exportovat jdou jen sety, které jsou tvoje.')}</p><h3>Anki</h3><p>${tr('Na počítači zvol File, Export a formát')} <b>Notes in Plain Text (.txt)</b>${tr('. Soubor pak nahraj sem. Obrázky, zvuky a to, jak je umíš, se nepřenesou.')}</p><h3>${tr('Tabulka')}</h3><p>${tr('V prvním sloupci pojem, ve druhém význam. Ulož ji jako CSV, nebo buňky zkopíruj a vlož rovnou sem.')}</p></div></details>
<details class="sheet"><summary><b>${tr('Chceš lepší otázky? Půjč si svou AI, zdarma')}</b></summary><div class="gap"><p>${tr('{0} souvislému textu nerozumí, jen v něm hledá vzory. Jakákoli AI s chatem, i bezplatná, z něj udělá lepší otázky a chytáky do testů.', NAME)}</p><ol class="how"><li>${tr('Zkopíruj prompt.')}</li><li>${tr('Vlož ho do své AI a přilož stejné soubory.')}</li><li>${tr('Její odpověď vlož sem do pole pro text.')}</li></ol><div class="row"><button class="btn line" data-a="prompt">${tr('Zkopírovat prompt')}</button><button class="btn line" data-a="promptt"${s.materials.some(m => m.kind === 'text') ? '' : ' disabled'}>${tr('Prompt i s textem materiálů')}</button></div><p class="sm mut">${tr('AI se může splést, kartičky si pak projdi. Materiály v tom případě uvidí její provozovatel.')}</p></div></details>
</div>`;
}

/* ---------- formuláře (předmět i průvodce) ---------- */
const inp = (o, k, type, label, extra = '') => { const v = k.split('.').reduce((a, x) => a?.[x], o); return `<label class="f"><span>${label}</span><input type="${type}" id="f-${k.replace(/\./g, '-')}" data-b="${k}" value="${esc(v ?? '')}" ${extra}></label>`; };
const fBasic = o => `${inp(o, 'name', 'text', tr('Předmět'), 'maxlength="80"')}<div class="f"><span>${tr('Kde to studuješ')}</span>${chips('level', C.LEVELS, o.level)}</div>${inp(o, 'exam', 'date', tr('Kdy je {0}', zk(o, 'a')))}`;
const fParts = o => `<div class="parts"><div class="ph sm mut" aria-hidden="true"><span>${tr('Část')}</span><span>Max</span><span>${tr('Už mám')}</span><span></span></div>${o.parts.map((p, i) => `<div class="pr"><input type="text" id="p${i}n" data-b="parts.${i}.n" aria-label="${tr('Název části')}" value="${esc(p.n)}"><input type="number" inputmode="decimal" min="0" step="any" id="p${i}m" data-b="parts.${i}.max" aria-label="${tr('Maximum bodů: {0}', esc(p.n))}" value="${p.max}">${p.exam ? `<span class="tag">${zk(o, 'a')}</span>` : `<input type="number" inputmode="decimal" min="0" step="any" id="p${i}g" data-b="parts.${i}.got" aria-label="${tr('Kolik už mám: {0}', esc(p.n))}" placeholder="${tr('nevím')}" value="${p.got ?? ''}">`}${p.exam ? '<span></span>' : `<button type="button" class="txt" data-a="delpart" data-i="${i}" aria-label="${tr('Odebrat {0}', esc(p.n))}">${icon('x')}</button>`}</div>`).join('')}</div><div class="row"><button type="button" class="btn line small" data-a="addpart">${tr('Přidat část')}</button></div>`;
const fGoal = o => `<div class="f"><span>${tr('Jakou známku chceš')}</span>${chips('goal', Object.fromEntries(o.scale.map(([g]) => [' ' + g, g])), ' ' + o.goal)}</div>`;
const fScale = o => `<details><summary>${tr('Stupnice a minimum')}</summary><div class="scale">${o.scale.map(([g, m], i) => `<label class="f"><span>${tr('{0} od %', esc(g))}</span><input type="number" min="0" max="100" id="s${i}" data-b="scale.${i}.1" value="${m}"></label>`).join('')}</div>${inp(o, 'examMin', 'number', tr('Minimum ze samotné {0} v %', zk(o, 'y')), 'min="0" max="100"')}</details>`;
const fForm = o => `<div class="f"><span>${tr('Jaká {0} bude (klidně víc)', zk(o, 'a'))}</span>${chips('formats', C.FORMATS, o.formats, true)}</div>`;
const fTime = o => `<div class="f"><span>${tr('Kolik minut denně chceš dát')}</span>${chips('mins', { 15: '15', 30: '30', 45: '45', 60: '60', 90: '90', 120: '120', 180: '180' }, o.mins)}</div><div class="f"><span>${tr('Kdy máš volno')}</span>${chips('off', Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map(i => [' ' + i, WD[i]])), o.off.map(i => ' ' + i), true)}</div>`;
const fCover = o => `<div class="f"><span>${tr('Obal sešitu')}</span><div class="pick covers">${COVERS.map((n, i) => `<button type="button" class="c${i}" data-a="setk" data-k="c" data-v="${i}" aria-pressed="${o.c === i}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>`;
const vNast = s => `<div class="wrap page"><div class="steps"><div class="sheet gap"><h2>${Zk(s, 'a')}</h2>${fBasic(s)}${fForm(s)}${fCover(s)}</div><div class="sheet gap"><h2>${tr('Body a známka')}</h2>${fParts(s)}${fGoal(s)}${fScale(s)}</div><div class="sheet gap"><h2>${tr('Čas')}</h2>${fTime(s)}<label class="row nowrap"><input type="checkbox" id="skip1" data-a2="skip1"${s.skip1 ? ' checked' : ''}><span>${tr('Vynechat okrajové kartičky')}</span></label></div><div class="sheet gap"><h2>${tr('Kolik potřebuješ')}</h2>${ladder(s)}</div></div><p style="margin-top:22px"><button class="txt" data-a="delsub">${tr('Smazat předmět')}</button></p></div>`;

/* ---------- průvodce ---------- */
const newWiz = () => ({ ...store.newSubject(), ...(({ level, scale, mins, off } = {}) => level ? { level, scale, mins, off: [...off] } : {})(app.S.subjects.findLast(s => !s.sample)), c: freeCover(app.S.subjects), step: 0, files: [], syl: '', busy: false });
const STEPS = live(() => [tr('Máš sylabus?'), tr('Co a kdy tě čeká?'), tr('Z čeho se skládá známka?'), tr('Jak to bude vypadat?'), tr('Dej mi materiály')]);
function vNovy() {
  const w = app.wiz ||= newWiz(), i = w.step, G = C.grades(w), g = G.rows.find(r => r.g === w.goal), D = days(w);
  const body = [
    () => `<p>${tr('Přečtu si z něj datum, body, stupnici i témata a na zbytek se zeptám. {0}', w.level === 'vs' ? tr('Na střední nebo základní stačí zadání od učitele, nebo tenhle krok přeskoč.') : '')}</p><textarea id="syl" aria-label="${tr('Text sylabu')}" placeholder="${tr('Vlož text sylabu nebo podmínky předmětu')}">${esc(w.syl)}</textarea><div class="row"><button class="btn big" data-a="syl"${w.busy ? ' disabled' : ''}>${w.busy ? tr('Čtu…') : tr('Přečíst sylabus')}</button><label class="btn big line" for="sylfile">${tr('Vybrat soubor')}</label><input id="sylfile" class="hid" type="file" accept="${Files.ACCEPT}"></div>`,
    () => `${w.found ? `<p class="mine">${esc(w.found)}</p>` : ''}${fBasic(w)}${D !== null && D >= 0 && D <= 3 ? `<p class="mine">${tr('Máš na to {0}. Udělám nalejvárnu: nejdřív to nejdůležitější a co se nevejde, vynechám.', D ? pl(D, 'den', 'dny', 'dní') : tr('jen dnešek'))}</p>` : ''}${fCover(w)}`,
    () => `<p>${tr('Kolik bodů už máš z úkolů, aktivity a podobně? Co nevíš, nech prázdné. Když je všechno jen {0}, stačí vybrat známku.', w.level === 'vs' ? tr('zkouška') : tr('písemka'))}</p>${fParts(w)}${fGoal(w)}${fScale(w)}${g ? `<p class="mine"><b>${tr('Na {0} potřebuješ {1}: {2}.', esc(g.g), w.level === 'vs' ? tr('ze zkoušky') : tr('z písemky'), needs(w, g, G.E))}</b></p>` : ''}`,
    () => `${fForm(w)}<div class="f"><span>${tr('Čím se chceš učit. Vybral jsem, co se k tomu hodí')}</span>${chips('methods', Object.fromEntries(Object.entries(C.METHODS).map(([k, v]) => [k, v[0]])), w.methods, true)}</div>${fTime(w)}`,
    () => `${guide()}${drop('wfile', tr('Nahraj poznámky, prezentace nebo skripta'))}${w.files.length ? `<ul class="items">${w.files.map((f, j) => `<li><span class="tag">${tr('materiál')}</span><b>${esc(f.name)}</b><button class="txt" data-a="unfile" data-i="${j}" aria-label="${tr('Odebrat {0}', esc(f.name))}">${tr('Odebrat')}</button></li>`).join('')}</ul>` : ''}${consent()}<p class="sm mut">${aiNote()}</p>`,
  ][i]();
  // Nahoře leží nový sešit a jeho štítek se vyplňuje podle odpovědí.
  return `<div class="bhead wizh c${w.c}"><div class="wrap">${label(w.name, [[Zk(w, 'a'), w.exam ? `${WD[C.weekday(w.exam)]} ${date(w.exam)}` : ''], [tr('Chci'), esc(w.goal)]], 'p')}${buddy(['cte', 'kalendar', 'pise', 'vyhlizi', 'ji'][i])}</div></div><div class="wrap wiz gap"><p class="stepn">${tr('Krok {0} z 5', i + 1)}</p><h1 class="mid">${STEPS[i]}</h1><div class="gap">${body}</div><div class="row between wnav">${i ? `<button class="txt" data-a="wback">${tr('Zpět')}</button>` : `<a class="txt" href="#predmety">${tr('Zrušit')}</a>`}${i === 0 ? `<button class="btn line" data-a="wnext">${tr('Nemám, vyplním ručně')}</button>` : i < 4 ? `<button class="btn big" data-a="wnext">${tr('Dál')}</button>` : `<button class="btn big" data-a="wdone"${w.busy ? ' disabled' : ''}>${w.files.length ? tr('Postavit plán') : tr('Založit bez materiálů')}</button>`}</div></div>`;
}
async function readSyl(text) {
  const w = app.wiz; w.syl = text; if (text.trim().length < 20) return toast(tr('Vlož text sylabu, nebo krok přeskoč.'));
  w.busy = true; render(); let r = null;
  if (AI.has()) try { r = await AI.readSyllabus(text, T()); } catch (e) { toast(AI.why(e) + ` ${tr('Zkouším to bez ní.')}`); }
  r ||= C.parseSyllabus(text); w.busy = false; applySyl(w, r);
  const f = [r.name && tr('název'), r.exam && tr('datum'), r.parts.length && tr('hodnocení'), r.scale && tr('stupnici'), r.formats.length && tr('formu {0}', zk(w, 'y')), r.topics.length && pl(r.topics.length, 'téma', 'témata', 'témat')].filter(Boolean);
  w.found = f.length ? tr('Našel jsem {0}. Zkontroluj to prosím, můžu se splést.', f.join(', ')) : tr('Nic použitelného jsem nenašel, doplň to prosím ručně.'); w.step = 1; if (app.wiz === w) render();
}
function applySyl(o, r) {
  if (r.name && !o.name) o.name = r.name; if (r.exam && r.exam >= T() && !o.exam) o.exam = r.exam; if (r.parts.length) o.parts = r.parts; if (r.scale) { o.scale = r.scale; if (!r.scale.some(x => x[0] === o.goal)) o.goal = ''; }
  if (r.examMin) o.examMin = r.examMin; if (r.formats.length) { o.formats = r.formats; o.methods = C.presetMethods(r.formats); } if (r.topics.length) o.topics = r.topics;
}

/* ---------- zpracování materiálů ---------- */
async function readFiles(list) {
  const out = []; for (const f of list) try { out.push({ name: f.name.slice(0, 120), text: await Files.read(f) }); } catch (e) { toast(`${f.name}: ${e.message?.length < 90 ? e.message : tr('soubor se nepodařilo přečíst.')}`); } return out;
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
    else if (/^\s*\**(OTÁZKA|VYSVĚTLI|QUESTION|EXPLAIN)\**\s*:/mi.test(m.text)) list = C.parseNotes(m.text);
    else if (AI.has()) {
      app.proc = { ...app.proc, step: .1, of: AI.chunks(m.text).length }; render();
      const r = await AI.makeCards(m.text, s, (n, of) => { app.proc = { ...app.proc, step: n, of }; render(); }); list = r.cards; m.missing = r.missing;
      if (r.err) { note = AI.why(r.err); if (!list.length) { list = C.parseNotes(m.text); note += ` ${tr('Vzal jsem aspoň to, co je v poznámkách vyznačené.')}`; } }
    } else list = C.parseNotes(m.text);
    const have = new Set([...s.cards, ...s.inbox].filter(c => c.kind !== 'pic').map(c => c.q.toLowerCase())), add = C.weigh(list, s.materials.map(x => x.text).join('\n'), s.topics).filter(c => !have.has(c.q.toLowerCase()) && have.add(c.q.toLowerCase())).map(c => ({ ...c, id: C.uid(), m: m.id }));
    C.learned(app.S, add); s.inbox.push(...add); await save();
    toast(add.length ? tr('Našel jsem {0} v „{1}“. {2}', pl(add.length, 'kartičku', 'kartičky', 'kartiček'), m.name, note)   : note || (list.length ? tr('Všechno z „{0}“ už tu máš.', m.name) : tr('Nic nového jsem v tom nenašel. Zkus níž prompt pro svou AI.')));
  }
  app.proc = null; busy = false; const r = route(); r.tab === 'materialy' && r.s.inbox.length && !app.paste ? go(`p-${r.s.id}-kontrola`) : render();
}
function addText(s, name, text, share) { const m = { id: C.uid(), name, text, day: T(), kind: 'text', missing: 0 }; s.materials.push(m); save(); process(s, m); return share ? m : null; }
// Přidá víc textů najednou. Odejdou jen ty, u kterých bylo zaškrtnuté políčko, a políčko se hned zase vypne.
async function addAll(s, l) {
  const share = Share.on() && app.share; app.share = false; const out = l.map(f => addText(s, f.name, f.text, share)).filter(Boolean); if (!out.length) return;
  const n = await sendMats(s, out); toast(n === out.length ? tr('Zápisky jsou i na serveru, díky.') : tr('Na server se zápisky neodeslaly. Tady je máš v pořádku.')); if (route().v !== 'uceni') render();
}
const forget = l => { const x = l.filter(m => m.sent).map(m => m.sent); if (x.length) Promise.all(x.map(Share.dropNotes)).then(r => { if (r.some(q => !q)) toast(tr('Ze serveru se to teď nesmazalo. Samo to zmizí po roce.')); }); };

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
    saved(); toast(tr('Záloha je hotová.'));
  } catch (e) { if (e?.name !== 'AbortError') toast(tr('Soubor se neuložil. Zkus zkopírovat text.')); }
}
async function ics() {
  const s = cur(), time = $('#caltime').value || '17:00'; LS('kujon.cas', time);
  const l = C.forecast(s, T()).filter(d => d.sec), avg = l.reduce((a, d) => a + d.sec, 0) / 60 / (l.length || 1), len = Math.min(s.mins, Math.max(15, Math.ceil(avg / 5) * 5));
  try { await give(`kujon-${s.name.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'plan'}.ics`, calendar(s, T(), { time, mins: len, what: Zk(s, 'a'), url: 'https://kujon.hrot.org/' }), 'text/calendar'); toast(tr('Hotovo. Soubor otevři a kalendář se zeptá, jestli to má přidat.')); }
  catch (e) { if (e?.name !== 'AbortError') toast(tr('Soubor se neuložil. Zkus to znovu.')); }
}
const lastSave = () => { const d = LS('kujon.zaloha'); return !d ? tr('Zatím nemáš žádnou zálohu.') : d === T() ? tr('Poslední záloha: dnes.') : tr('Poslední záloha: {0}', date(d)); };
const nag = () => { const d = LS('kujon.zaloha'), own = app.S.subjects.filter(s => !s.sample && s.cards.some(c => c.fs)); return own.length && C.diff(d || own.map(s => s.start).sort()[0], T()) >= 14; };
const vData = () => { const l = LS('kujon.vzhled') || 'auto', files = !window.claude || app.dl, ios = /iPhone|iPad/.test(navigator.userAgent), inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone; return `<div class="wrap page gap"><h1>${tr('Nastavení')}</h1><div class="setrow"><h2>${tr('Jazyk')}</h2><div class="pick">${[['en', 'English'], ['cs', 'Čeština']].map(([k, n]) => `<button data-a="lang" id="lang-${k}" lang="${k}" data-v="${k}" aria-pressed="${getLang() === k}">${n}</button>`).join('')}</div></div>
<div class="setrow"><h2>${tr('Vzhled')}</h2><div class="pick">${[['auto', tr('Podle zařízení')], ['light', tr('Světlý')], ['dark', tr('Tmavý')]].map(([k, n]) => `<button data-a="look" data-v="${k}" aria-pressed="${l === k}">${n}</button>`).join('')}</div></div>
<h2 class="data">${tr('Tvoje data')}</h2><p>${tr('{0} nemá účty. Všechno je uložené v tomhle prohlížeči, takže když smažeš jeho data, přijdeš o ně. Zálohou je přeneseš i do jiného zařízení. Na server jdou jen zápisky, u kterých to zaškrtneš, a hodnocení, které odešleš. {1}', NAME, AI.has() ? tr('K AI jdou jen texty, které jí dáš zpracovat nebo opravit.') : '')}</p>
<div class="steps"><div class="sheet gap"><h2>${tr('Zálohovat')}</h2><p>${tr('{0}, {1} a celý plán.', pl(app.S.subjects.length, 'předmět', 'předměty', 'předmětů'), cards(app.S.subjects.reduce((n, s) => n + s.cards.length, 0)))} <span id="lastsave">${lastSave()}</span></p><div class="row">${files ? `<button class="btn" data-a="savefile">${tr('Uložit soubor')}</button>` : ''}<button class="${files ? 'txt' : 'btn'}" data-a="backup">${tr('Zkopírovat jako text')}</button></div></div>
<div class="sheet gap"><h2>${tr('Obnovit ze zálohy')}</h2><p>${tr('Nahradí všechno, co tu teď máš.')}</p><div class="row"><label class="btn line" for="restfile">${tr('Vybrat soubor')}</label><input id="restfile" class="hid" type="file" accept=".json,application/json"></div><details><summary>${tr('Mám zálohu jako text')}</summary><textarea id="rest" aria-label="${tr('Text zálohy')}" style="min-height:90px;margin:8px 0 12px"></textarea><button class="btn line small" data-a="restore">${tr('Obnovit z textu')}</button></details></div></div>
${inst || window.claude ? '' : app.inst || ios ? `<h2>${tr('Mít {0}a na ploše', NAME)}</h2>${app.inst ? `<div class="row"><button class="btn line" data-a="install">${tr('Přidat na plochu')}</button></div>` : `<p>${tr('V Safari klepni na Sdílet a pak na Přidat na plochu. Otevře se jako aplikace, i bez internetu. Data ze Safari se do ní nemusí přenést, proto to udělej na začátku nebo použij zálohu.')}</p>`}` : ''}
<p><button class="txt" data-a="intro">${tr('Přehrát úvodní animaci')}</button></p></div>`; };
function restore(sure) { let o; try { o = JSON.parse($('#rest').value); } catch { } if (![1, 2].includes(o?.v) || !Array.isArray(o.subjects)) return toast(tr('Tohle nevypadá jako záloha. Nic se nezměnilo.'));
  if (sure !== true && app.S.subjects.some(s => !s.sample)) return dialog(`<div class="gap"><h2>${tr('Nahradit všechno zálohou?')}</h2><p>${tr('V záloze: {0}. Teď tu máš: {1}, ty zmizí. Nejde to vrátit.', pl(o.subjects.length, 'předmět', 'předměty', 'předmětů'), pl(app.S.subjects.length, 'předmět', 'předměty', 'předmětů'))}</p><div class="row"><button class="btn" data-a="restore2">${tr('Nahradit')}</button><button class="txt" data-a="close">${tr('Nechat, co tu je')}</button></div></div>`);
  try { app.S = store.clean(o); } catch { return toast(tr('Záloha je poškozená. Nic se nezměnilo.')); } app.run = null; save(); toast(tr('Obnoveno.')); go('zkousky'); }

/* ---------- vykreslení ---------- */
app.render = () => {
  if (!app.S) return; const r = route(), id = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  const on = { zkousky: 'zkousky', predmety: 'predmety', novy: 'predmety', p: 'predmety', penal: 'penal', kalendar: 'kalendar', data: 'data', uceni: app.run?.type === 'den' ? 'zkousky' : 'penal' }[r.v];
  $('#top').innerHTML = r.v === 'uceni' ? `<div class="topbar">${Run.bar()}</div>` : r.v === 'zkousky' ? `<div class="topbar wrap"><a class="logo" href="#zkousky" aria-label="${tr('{0}, dnes a zkoušky', NAME)}">${blot('kouka', false)}${NAME.toLowerCase()}</a></div>` : '';
  $('#nav').innerHTML = nav(on); $('#nav').setAttribute('aria-label', tr('Hlavní nabídka')); const ro = $('#ruler')?.scrollLeft, tb = $('.tabs')?.scrollLeft;
  main.innerHTML = r.v === 'uceni' ? Run.view() : r.v === 'novy' ? vNovy() : r.v === 'data' ? vData() : r.v === 'predmety' ? vPredmety() : r.v === 'penal' ? vPenal() : r.v === 'kalendar' ? vKalendar() : r.v === 'p' ? head(r.s, r.tab) + { prehled: vPrehled, plan: vPlan, uceni: vUceni, materialy: vMat, zkouska: vNast, karticky: vKarty, tahak: vTahak, psat: vPsat, kontrola: vKontrola, obrazky: vObr }[r.tab](r.s) : vHome();
  $('#foot').innerHTML = ['zkousky', 'data'].includes(r.v) ? Support.footer() : ''; if (ro) $('#ruler')?.scrollTo(ro, 0);
  const ct = $('.tabs [aria-current]'), bx = $('.tabs'); if (ct) bx.scrollLeft = ct.offsetLeft + ct.offsetWidth > (tb || 0) + bx.clientWidth || ct.offsetLeft < (tb || 0) ? ct.offsetLeft - 40 : tb || 0;
  document.body.dataset.v = r.v; document.body.classList.toggle('studying', r.v === 'uceni');
  const e = id && document.getElementById(id); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); try { if (pos != null) e.setSelectionRange(pos, pos); } catch { } }
  else if (r.v === 'uceni' && app.run.q?.[0]?.mode === 'psani' && app.run.ok === null) $('#mine')?.focus({ preventScroll: true });
};
const sure = (h, p, a, id = '') => dialog(`<div class="gap"><h2>${h}</h2><p>${p}</p><div class="row"><button class="btn" data-a="${a}" data-id="${id}">${tr('Smazat')}</button><button class="txt" data-a="close">${tr('Nechat')}</button></div></div>`);
const home = id => { const s = cur(); return s.inbox.some(x => x.id === id) ? s.inbox : s.cards; };
function editCard(id) {
  const c = home(id).find(x => x.id === id) || { kind: 'card', q: '', a: '', topic: '' };
  dialog(`<form class="gap" data-f="card" data-id="${id || ''}"><h2>${id ? tr('Upravit kartičku') : tr('Nová kartička')}</h2><label class="f">${tr('Otázka nebo pojem')}<textarea id="eq" required style="min-height:80px">${esc(c.q)}</textarea></label><label class="f">${tr('Odpověď')}<textarea id="ea" required style="min-height:110px">${esc(c.a)}</textarea></label><label class="f">${tr('Chybné možnosti do testu, každá na řádek')}<textarea id="ew" style="min-height:90px" placeholder="${tr('Když je nevyplníš, vezmu odpovědi jiných kartiček')}">${esc((c.wrong || []).join('\n'))}</textarea></label><label class="f">${tr('Téma')}<input type="text" id="et" value="${esc(c.topic)}"></label><label class="row nowrap"><input type="checkbox" id="eo"${c.kind === 'open' ? ' checked' : ''}><span>${tr('Vysvětlit vlastními slovy (odpověď piš v bodech s pomlčkou)')}</span></label><div class="row"><button class="btn">${tr('Uložit')}</button><button type="button" class="txt" data-a="close">${tr('Zrušit')}</button>${id ? `<button type="button" class="txt" data-a="delcard" data-id="${id}">${tr('Smazat')}</button>` : ''}</div></form>`);
}
const commit = () => { if (route().v !== 'novy') save(); render(); };
// Rozdělaný test má odpovědi jen v paměti, nový způsob učení ho nesmí potichu zahodit.
let pend = null;
const start = (type, mode, force) => b => { const R = app.run; if (R?.type === 'test' && R.stage !== 'hotovo' && Object.values(R.ans).some(Boolean) && route().v !== 'uceni') { pend = () => { app.run = null; start(type, mode, force)(b); }; return dialog(`<div class="gap"><h2>${tr('Zahodit rozdělaný test?')}</h2><p>${tr('Odpovědi se neuloží.')}</p><div class="row"><a class="btn" href="#uceni" data-a="close">${tr('Pokračovat v testu')}</a><button class="btn line" data-a="dropgo">${tr('Zahodit')}</button></div></div>`); }
  const from = route().v === 'uceni' ? R?.from : location.hash.slice(1), had = R; begin(type, mode, force, b); if (app.run && app.run !== had) app.run.from = from; };
const begin = (type, mode, force, b) => { const s = b.dataset.id ? find(b.dataset.id) : cur(); if (type === 'den' && !force && !C.queue(s, T()).length && s.inbox.length) return go(`p-${s.id}-kontrola`); Run.begin(s, type === 'den' && !C.queue(s, T()).length && !force ? agenda(s).find(x => !x.done)?.k || 'den' : type, mode || b.dataset.m, force); };
// Přepne texty hned a bez obnovení stránky. Přejmenuje i to, co do dat napsala sama aplikace; co napsal člověk, zůstává.
const OURS = 'Zkouška|Docházka|Aktivita|Domácí úkoly|Esej|Seminární práce|Referát|Průběžný test|Sylabus|Vložený text|Bez názvu'.split('|');
function language(v) {
  if (v === getLang()) return; const was = OURS.map(k => tr(k)); setLang(v); $('#toast').textContent = ''; const re = x => { const i = was.indexOf(x); return i < 0 ? x : tr(OURS[i]); };
  if (app.wiz && !app.wiz.step && !app.wiz.syl) app.wiz = null;
  // Ukázky, na které nikdo nesáhl, se vymění za ukázky v druhém jazyce.
  const fresh = store.samples(); app.S.subjects = app.S.subjects.map(s => s.sample && !store.touched(s) ? fresh.find(x => x.level === s.level) || s : s);
  for (const s of [...app.S.subjects, app.wiz].filter(Boolean)) { s.name = re(s.name); s.parts.forEach(p => p.n = re(p.n)); s.materials.forEach(m => m.name = re(m.name)); }
  save(); render();
}
const act = {
  pickday: b => { picked = b.dataset.v; render(); },
  jump: b => { const e = document.getElementById('pd-' + b.dataset.v); if (!e) return; document.querySelector('.days .hit')?.classList.remove('hit'); e.classList.add('hit'); e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  pen: b => { app.pen = b.dataset.id; render(); }, month: b => { month += +b.dataset.v; picked = null; render(); },
  // Ťuknutí na otevřenou záložku vrátí na začátek stránky.
  tab: b => { const h = b.getAttribute('href'); if (location.hash === h) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); else location.hash = h; },
  topic: b => { app.seek = b.dataset.v; filt = 'vse'; go(`p-${cur().id}-karticky`); },
  lang: b => language(b.dataset.v),
  ...Run.act, ...Pics.act, ...Support.act, poslech: b => { start('poslech')(b); if (app.run?.type === 'poslech') Run.act.play(); }, ics,
  kontrola: b => go(`p-${b.dataset.id || cur().id}-kontrola`),
  nog: () => { const g = cur().inbox.filter(c => c.g), all = g.every(c => c.no); g.forEach(c => { if (all) delete c.no; else c.no = 1; }); commit(); },
  unsend: async b => { const s = cur(), m = s.materials.find(x => x.id === b.dataset.id); if (!m?.sent) return; const r = await Share.dropNotes(m.sent); if (r) { delete m.sent; await save(); toast(tr('Smazáno ze serveru.')); } else toast(tr('Nepovedlo se to, zkus to za chvíli.')); render(); },
  fbs: b => { app.fb.score = +b.dataset.v; render(); }, fbt: b => { const t = app.fb.tags, k = b.dataset.v; t.includes(k) ? t.splice(t.indexOf(k), 1) : t.push(k); render(); }, fbx: () => { app.fb = null; render(); }, fbo: () => { const s = cur(); app.fb = { sid: s.id, m: s.materials.filter(m => m.kind === 'text').slice(-1).map(m => m.id), stats: {}, dropped: [], tags: [], text: '' }; render(); $('.fb')?.scrollIntoView({ block: 'center' }); },
  accept: () => { const s = cur(), st = C.tally(app.S, s.inbox); if (Share.on()) app.fb = { sid: s.id, m: [...new Set(s.inbox.map(c => c.m).filter(Boolean))], stats: st, dropped: s.inbox.filter(c => c.no).map(c => c.q), tags: [], text: '' }; const l = s.inbox.filter(c => !c.no).map(({ no, g, ...c }) => c); s.cards.push(...l); s.inbox = []; save(); go(`p-${s.id}-${l.length ? 'prehled' : 'materialy'}`); toast(l.length ? tr('{0} v plánu.', pl(l.length, 'kartička je', 'kartičky jsou', 'kartiček je')) : tr('Zahozeno.')); },
  dropgo: () => { $('#dlg').close(); pend?.(); pend = null; }, den: start('den'), denf: start('den', null, true), kratce: start('den', 'kratce'), cvik: start('cvik'), spoj: start('spoj'), ustni: start('ustni'), test: start('test'),
  hop, filt: b => { filt = b.dataset.v; render(); }, intro: () => window.kujonIntro(true), close: () => $('#dlg').close(), samples: () => { app.S.subjects.push(...store.samples()); save(); render(); }, nosamples: () => { app.S.subjects = app.S.subjects.filter(s => !s.sample); save(); render(); },
  cram: b => { cur().cram = !!b.dataset.v; commit(); }, skip1: () => { cur().skip1 = true; commit(); },
  star: b => { const c = cur().cards.find(x => x.id === b.dataset.id); c.w = c.w === 3 ? 2 : 3; b.setAttribute('aria-pressed', c.w === 3); save(); },
  setk: b => { const o = obj(), k = b.dataset.k, v = b.dataset.v.trim(); o[k] = k === 'mins' || k === 'c' ? +v : k === 'goal' && o.goal === v ? '' : v; if (k === 'level') { o.scale = C.SCALES[v]; if (!o.scale.some(x => x[0] === o.goal)) o.goal = ''; } commit(); },
  tog: b => { const o = obj(), k = b.dataset.k, v = k === 'off' ? +b.dataset.v : b.dataset.v; o[k] = o[k].includes(v) ? o[k].filter(x => x !== v) : [...o[k], v]; if (k === 'formats' && route().v === 'novy') o.methods = C.presetMethods(o.formats); commit(); },
  addpart: () => { obj().parts.push({ n: tr('Domácí úkoly'), max: 20, got: null, exam: false }); commit(); }, delpart: b => { obj().parts.splice(+b.dataset.i, 1); commit(); },
  wnext: () => { const w = app.wiz; if (w.step === 1 && !w.name.trim()) return toast(tr('Napiš název předmětu.')); if (w.step === 1 && w.exam && w.exam < T()) return toast(tr('Tohle datum už bylo.')); if (w.step === 1 && w.exam && days(w) <= 3 && !w.t) { w.mins = 120; w.t = 1; } w.step++; render(); scrollTo(0, 0); }, wback: () => { app.wiz.step--; render(); },
  syl: () => readSyl($('#syl').value), unfile: b => { app.wiz.files.splice(+b.dataset.i, 1); render(); },
  wdone: () => { const { step, files, syl, found, busy: _, t, ...o } = app.wiz, s = store.fix({ ...o, start: T() }); if (syl.trim()) s.materials.push({ id: C.uid(), name: tr('Sylabus'), text: syl, day: T(), kind: 'sylabus', missing: 0 }); app.S.subjects.push(s); app.wiz = null; save(); navigator.storage?.persist?.().catch(() => { }); go(`p-${s.id}-${files.length ? 'materialy' : 'prehled'}`); addAll(s, files);  },
  paste: () => { const v = $('#paste').value; if (v.trim().length < 5) return toast(tr('Nejdřív vlož text.')); app.paste = ''; addAll(cur(), [{ name: C.unpack(v)?.name || tr('Vložený text'), text: v }]); },
  prompt: () => copy(C.prompt(cur().name, ''), tr('Prompt je zkopírovaný. Přilož k němu soubory.')), promptt: () => copy(C.prompt(cur().name, cur().materials.filter(m => m.kind === 'text').map(m => m.text).join('\n\n')), tr('Prompt i s materiály je zkopírovaný.')),
  redo: b => { const s = cur(), m = s.materials.find(x => x.id === b.dataset.id); process(s, m); },
  delmat: b => { const m = cur().materials.find(x => x.id === b.dataset.id), n = cur().cards.filter(c => c.m === m.id).length; sure(tr('Smazat materiál?'), tr('{0}{1}. Nejde to vrátit.', esc(m.name), n ? ` ${tr('a s ním {0}', cards(n))}` : ''), 'delmat2', m.id); },
  delmat2: b => { const s = cur(); forget(s.materials.filter(m => m.id === b.dataset.id)); s.materials = s.materials.filter(m => m.id !== b.dataset.id); s.cards = s.cards.filter(c => c.m !== b.dataset.id); s.inbox = s.inbox.filter(c => c.m !== b.dataset.id); $('#dlg').close(); commit(); },
  edit: b => { const c = cur().cards.find(x => x.id === b.dataset.id); if (c?.kind === 'pic') { go(`p-${cur().id}-obrazky`); return Pics.act.picopen({ dataset: { id: c.p } }); } editCard(b.dataset.id); }, share: () => cur().cards.length ? copy(C.pack(cur()), tr('Balíček{0} je zkopírovaný. Spolužák ho vloží do Materiálů.', cur().pics.length ? ` ${tr('bez obrázků')}` : '')) : toast(tr('Zatím tu nic není.')),
  copytahak: () => copy(C.active(cur()).filter(c => c.w === 3 && c.kind !== 'pic').map(c => `**${c.q}**\n${c.a}`).join('\n\n'), tr('Tahák je zkopírovaný.')),
  delcard: b => { const s = cur(), k = home(b.dataset.id) === s.inbox ? 'inbox' : 'cards'; s[k] = s[k].filter(c => c.id !== b.dataset.id); $('#dlg').close(); commit(); },
  delsub: () => sure(tr('Smazat celý předmět?'), tr('{0}: {1}, materiály i plán. Nejde to vrátit.', esc(cur().name), cards(cur().cards.length)), 'delsub2'), delsub2: () => { const s = cur(); forget(s.materials); app.S.subjects = app.S.subjects.filter(x => x !== s); $('#dlg').close(); save(); go('zkousky'); },
  backup: () => { copy(JSON.stringify(app.S), tr('Záloha je zkopírovaná.')); saved(); }, restore: () => restore(), restore2: () => { $('#dlg').close(); restore(true); }, savefile,
  look: b => { window.kujonLook(b.dataset.v); render(); }, install: async () => { const e = app.inst; app.inst = null; await e?.prompt(); render(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'tab') { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); } act[b.dataset.a](b); });
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.dataset.f === 'fb') return sendFb(); if (e.target.dataset.f === 'write') return act.check(); if (e.target.dataset.f === 'pic') return Pics.submit(); if (e.target.dataset.f === 'fast') return addFast();
  const f = e.target, q = $('#eq').value.trim(), a = $('#ea').value.trim(), topic = $('#et').value.trim(), wrong = $('#ew').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3), s = cur(), L = home(f.dataset.id), i = L.findIndex(c => c.id === f.dataset.id), old = L[i]; if (!q || !a) return;
  const kind = $('#eo').checked ? 'open' : old && old.kind !== 'open' ? old.kind : 'card', n = { ...(old || { id: C.uid(), w: 2 }), q, a, topic, kind, wrong: wrong.length ? wrong : undefined };
  delete n.no; if (old) L[i] = n; else { s.cards.push(n); done.push(n.id); } $('#dlg').close(); commit();
});
function bind(t) { // data-b="cesta.k.hodnotě"
  const o = obj(), p = t.dataset.b.split('.'), k = p.pop(), x = p.reduce((a, y) => a[y], o); let v = t.value;
  if (t.type === 'number') v = v === '' ? (k === 'got' ? null : 0) : Math.max(0, +v || 0); if (t.type === 'date') v = v || null;
  if (p[0] === 'scale') o.scale = o.scale.map(r => r.slice()), o.scale[+p[1]][1] = v; else x[k] = v;
}
document.addEventListener('input', e => { const t = e.target; if (t.id === 'fbc') { app.fb.text = t.value; return; } if (Run.input(t)) return; if (t.dataset.b && t.type !== 'date') { bind(t); if (t.id === 'f-name' && $('.wizh .lab')) $('.wizh .lab').firstElementChild.textContent = t.value; } else if (t.id === 'fq' || t.id === 'fa' || t.id === 'ft') F()[t.id[1]] = t.value; else if (t.id === 'picname') Pics.rename(t.value); else if (t.id === 'syl') app.wiz.syl = t.value; else if (t.id === 'paste') app.paste = t.value; else if (t.id === 'find') { query = t.value; $('#rows').innerHTML = rows(cur()); } });
async function gotFiles(id, files) {
  if (!files.length) return; if (id === 'picfile') return Pics.add(cur(), files[0]);
  if (id === 'file' && files[0].type.startsWith('image/')) return Pics.add(cur(), files[0]);
  const l = await readFiles(files);
  if (id === 'sylfile') { if (l[0]) readSyl(l[0].text); } else if (id === 'wfile') { app.wiz?.files.push(...l); render(); } else if (id === 'restfile') { if (l[0]) { $('#rest').value = l[0].text; restore(); } } else { const s = cur(); if (s) addAll(s, l); }
}
document.addEventListener('change', e => {
  const t = e.target; if (t.type === 'file') return gotFiles(t.id, [...t.files]); if (t.dataset.b) { bind(t); setTimeout(commit); }
  else if (t.dataset.a2 === 'method') { const s = find(t.dataset.id), k = t.dataset.k; s.methods = t.checked ? [...s.methods, k] : s.methods.filter(x => x !== k); commit(); } else if (t.dataset.a2 === 'skip1') { cur().skip1 = t.checked; commit(); }
  else if (t.dataset.a2 === 'share') app.share = t.checked; else if (t.dataset.a2 === 'fbn') app.fb.notes = t.checked;
  else if (t.dataset.a2 === 'keep') { const s = cur(), c = s.inbox.find(x => x.id === t.dataset.id); if (t.checked) delete c.no; else c.no = 1; t.closest('li').classList.toggle('no', !t.checked); $('#accept').textContent = addTxt(okN(s)); save(); }
});
for (const ev of ['dragover', 'dragleave', 'drop']) document.addEventListener(ev, e => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); const z = $('.drop'); z?.classList.toggle('over', ev === 'dragover'); if (ev === 'drop') { const id = route().v === 'novy' ? app.wiz.step === 0 ? 'sylfile' : app.wiz.step === 4 ? 'wfile' : '' : cur() ? 'file' : ''; if (id) gotFiles(id, [...e.dataTransfer.files]); } });
document.addEventListener('keydown', e => { if (e.target.id === 'fa' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); return addFast(); } if (route().v === 'uceni' && !$('#dlg').open) Run.key(e); });
addEventListener('hashchange', () => { const r = route(); if (r.tab !== 'obrazky') Pics.close(); if (r.tab !== 'psat') { done = []; app.fast = null; } if (r.v !== 'uceni') Run.quiet(); query = app.seek || ''; app.seek = ''; if (r.v !== 'kalendar') month = 0; render(); scrollTo(0, 0); });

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
