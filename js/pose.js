// Pózy maskota do větších ploch. Logo v záhlaví kreslí blot.js, tady má ruce, nohy a rekvizity.
import { tr, live } from './i18n.js';
import { BODY } from './blot.js';
const B = 'var(--blot)', L = 'var(--lens)', I = 'var(--ink)', P = 'var(--paper)', H = 'var(--hi)';
const limb = (d, w = 15) => `<path d="${d}" fill="none" stroke="${B}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ink = (d, w = 5, f = 'none') => `<path d="${d}" fill="${f}" stroke="${I}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const body = '<path d="' + BODY + `" fill="${B}"/><path d="M52 66c3-13 12-20 25-22" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round" opacity=".85"/>`;
const rims = `<g stroke="${H}" stroke-width="8"><circle cx="80" cy="100" r="29" fill="${L}"/><circle cx="146" cy="100" r="29" fill="${L}"/><path d="M109 95q4-6 8 0" fill="none"/></g>`;
const pup = (x, dx, dy, r) => `<g class="pup"><circle cx="${x + dx}" cy="${100 + dy}" r="${r}" fill="var(--pup)"/><circle cx="${x + dx + r * .38}" cy="${100 + dy - r * .38}" r="${r * .32}" fill="${L}"/></g>`;
const lid = x => `<rect class="lid" x="${x - 26}" y="74" width="52" height="52" rx="26" fill="${B}"/>`;
const look = (dx = 0, dy = 0, r = 11) => rims + [80, 146].map(x => pup(x, dx, dy, r) + lid(x)).join('');
const joy = rims + [80, 146].map(x => `<path d="M${x - 14} 106q14-17 28 0" fill="none" stroke="var(--pup)" stroke-width="7" stroke-linecap="round"/>`).join('');
const mouth = d => `<path d="${d}" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const laugh = `<path d="M94 138q19 5 38 0q0 26-19 26t-19-26z" fill="${L}"/>`;
const sheet = (x, y, rot, s = 1, c = '') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g class="${c}">${ink('M-22-28h34l12 12v44h-46z', 5, P)}${ink('M-12-8h24M-12 4h24M-12 16h14', 4)}</g></g>`;
const book = (x, y, w, f) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="7" fill="${f}" stroke="${I}" stroke-width="5"/>${ink(`M${x + 20} ${y}v30M${x + w - 20} ${y}v30`, 4)}`;

const POSE = {
  // jede na zvýrazňovači a táhne za sebou čáru přes celou stránku
  jede: ['-70 -34 352 318', `<path class="trail" d="M-6 262C-90 252-180 272-300 262S-900 254-3000 264" fill="none" stroke="${H}" stroke-width="30" stroke-linecap="round"/>
<g class="ride"><g transform="translate(-6 262) rotate(-17)"><path d="M0-10L34-26V26L4 12z" fill="${H}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M34-28h34v56h-34z" fill="${P}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><rect x="66" y="-34" width="214" height="68" rx="15" fill="${H}" stroke="${I}" stroke-width="5"/><path d="M232-34v68" stroke="${I}" stroke-width="5"/><path d="M92-18h64" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
<g transform="translate(18 -14) rotate(-7 113 110)">${limb('M196 120q30 8 34 42')}${limb('M28 100Q-22 84-34 40')}<path d="M-34 40l-12-12M-34 40l1-18M-34 40l12-11" stroke="${B}" stroke-width="9" stroke-linecap="round"/>${body}${look(8, -3)}${laugh}${limb('M84 176q-6 26 4 46h16')}${limb('M140 174q0 26 10 40h16')}</g></g>${ink('M-62 92h34M-52 126h40M-60 160h24', 6)}`],
  // stojí na knihách a vyhlíží
  vyhlizi: ['-44 -44 316 354', `<g transform="rotate(5 232 60)"><path d="M232 24v158" stroke="${I}" stroke-width="9" stroke-linecap="round"/><rect x="190" y="-34" width="80" height="76" rx="10" fill="${H}" stroke="${I}" stroke-width="5"/><text x="230" y="22" text-anchor="middle" font-family="Kujon Display,Georgia,serif" font-size="62" fill="var(--hit)">?</text></g><g class="stack">${book(4, 276, 220, P)}${book(26, 246, 184, H)}${book(14, 216, 176, P)}</g><g class="sway">${limb('M90 176v34h-14')}${limb('M134 176v34h14')}${limb('M26 122Q-22 118-28 74')}${limb('M200 126q36 12 28 6')}${body}${look(6, -5)}${mouth('M100 146q14 10 28 0')}</g><circle cx="228" cy="134" r="12" fill="${B}"/>`],
  // cpe se materiály
  ji: ['-48 -30 330 290', `${sheet(232, 24, 18, 1, 'float')}${sheet(-12, 34, -20, .85, 'float f2')}${sheet(254, 116, -8, .75, 'float f3')}<g class="munch">${limb('M88 178v48h-16')}${limb('M138 178v48h16')}${body}${look(-3, 9)}<path d="M84 140q29-8 58 0q4 40-29 40t-29-40z" fill="${L}"/></g><g transform="translate(116 190) rotate(9)">${ink('M-29-32h58v62h-58z', 5, P)}${ink('M-16-6h32M-16 6h32M-16 18h18', 4)}</g>${limb('M30 128q-14 66 56 72')}${limb('M200 130q4 62-54 72')}${ink('M54 236h1M178 240h1M196 224h1', 8)}`],
  // spí pod sešitem
  spi: ['-34 -6 316 246', `<g class="breath"><g transform="translate(-13 58) scale(1.12 .86)">${body}${rims}<path d="M66 100q14 13 28 0M132 100q14 13 28 0" fill="none" stroke="var(--pup)" stroke-width="7" stroke-linecap="round"/><ellipse cx="113" cy="145" rx="8" ry="9" fill="${L}"/></g><path d="M52 92Q70 20 150 26q56 6 62 62l-14 2q-10-24-36-32l12 34q-60-22-122 0z" fill="${H}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><circle cx="206" cy="96" r="12" fill="${P}" stroke="${I}" stroke-width="5"/></g>
<path d="M-14 200Q50 168 112 190T242 186L254 232H-26z" fill="${P}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>${ink('M14 206q50-16 98-2t106-2M4 220q60-10 110 0t116-2', 3)}<g class="zz" fill="${I}" font-family="Kujon Display,Georgia,serif"><text x="216" y="58" font-size="30">z</text><text x="234" y="36" font-size="42">z</text><text x="262" y="14" font-size="24">z</text></g>`],
  // jásá: výskok s papírem nad hlavou
  jasa: ['-52 -66 336 330', `<ellipse class="shade" cx="113" cy="254" rx="62" ry="7" fill="${I}" opacity=".22"/><g class="hop">${limb('M88 176q-10 24-34 26')}${limb('M140 176q8 30 34 24')}${limb('M30 92Q-10 50 4 2')}${limb('M200 92Q244 50 224 2')}<g transform="translate(113 -18) rotate(-3)">${ink('M-112-26h224v44h-224z', 5, P)}<path d="M-96-4H30" stroke="${H}" stroke-width="18" stroke-linecap="round"/>${ink('M-92-4h112', 4)}${ink('M56-6l12 12 24-26', 8)}</g>${limb('M2 8l2-14M226 8l-2-14', 17)}${body}${joy}${laugh}</g>
<g class="conf"><circle cx="-34" cy="66" r="7" fill="${H}"/><circle cx="262" cy="96" r="8" fill="${H}"/><circle cx="-26" cy="150" r="6" fill="${B}"/><circle cx="252" cy="164" r="5" fill="${B}"/><path d="M-44 110l12 8M262 44l12-8M250 206l12 4M-30 208l-10 8" stroke="${I}" stroke-width="7" stroke-linecap="round"/></g>`],
  // po zkoušce: čepice a frčí
  absolvent: ['-44 -44 316 310', `${limb('M88 178v50h-16')}${limb('M138 178v50h16')}${limb('M28 120Q-20 108-26 62')}<g transform="translate(240 182) rotate(24)"><rect x="-13" y="-36" width="26" height="72" rx="9" fill="${P}" stroke="${I}" stroke-width="5"/><path d="M-13 0h26" stroke="${H}" stroke-width="12"/></g>${limb('M200 126q44 4 38 46')}<path d="M230 168l18 8" stroke="${B}" stroke-width="12" stroke-linecap="round"/>${body}${joy}${laugh}<g class="cap"><path d="M66 24v26q46 18 92 0V24z" fill="${I}" stroke="var(--bg)" stroke-width="5"/><path d="M112-34L212 4 112 40 12 4z" fill="${I}" stroke="var(--bg)" stroke-width="5" stroke-linejoin="round"/><path d="M112 2L190 20v40" fill="none" stroke="${H}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="190" cy="64" r="9" fill="${H}"/></g>`],
  // nalejvárna: kafe a panika
  panika: ['-58 -40 372 302', `${sheet(-18, 14, -24, .8, 'float')}${sheet(238, 0, 22, .9, 'float f2')}<g class="shake">${limb('M88 178v48h-16')}${limb('M138 178v48h16')}${limb('M28 124Q-14 118-22 158')}${body}${look(0, 0, 6)}${mouth('M90 148l9-8 9 8 9-8 9 8 9-8')}</g>
<path d="M240 146h56v44q0 16-16 16h-24q-16 0-16-16z" fill="${P}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/><path d="M243 158h50" stroke="${B}" stroke-width="9"/>${ink('M240 158q-22 0-22 15t24 15', 7)}${limb('M198 128q-4 44 18 46')}<g class="steam">${ink('M257 130q-8-10 0-20t0-20M280 130q-8-10 0-20t0-20', 5)}</g><path d="M22 34q-12 16-1 23t13-6-12-17zM-8 84q-10 14-1 19t11-5-10-14z" fill="${H}" stroke="${I}" stroke-width="4" stroke-linejoin="round"/>`],
  // nevyšlo to: rozteklý, ale palec nahoru
  rozlity: ['-54 30 340 214', `<path d="M-42 216q-4-20 28-22 26-2 40-34l10-30h152l12 32q14 30 40 32 30 4 24 22-6 16-50 14H8q-44 2-50-14z" fill="${B}"/><g transform="translate(2 26)">${body}${look(4, 6)}${mouth('M100 150q14-9 28 0')}<g transform="translate(160 46) rotate(32)"><rect x="-24" y="-9" width="48" height="18" rx="9" fill="${H}"/><path d="M-6-3h1M5-3h1M-6 4h1M5 4h1" stroke="var(--hit)" stroke-width="4" stroke-linecap="round"/></g></g>${limb('M206 170q46-6 46-52')}<circle cx="252" cy="110" r="16" fill="${B}"/>${limb('M250 104l-3-28', 12)}`],
  // čte
  cte: ['-34 6 296 236', `${limb('M36 142Q-4 156 6 194')}${limb('M192 142q38 16 28 52')}${body}<circle cx="113" cy="172" r="24" fill="${B}"/>${look(0, 11)}${mouth('M103 146q10 7 21 0')}<g class="page">${ink('M113 188Q75 166 14 176v52q60-9 99 6 39-15 99-6v-52q-61-10-99 12z', 5, P)}${ink('M113 188v44M34 190q36-3 62 7M34 206q36-3 62 7M192 190q-36-3-62 7M192 206q-36-3-62 7', 3.5)}</g>${limb('M4 196q6 8 16 6M222 196q-6 8-16 6', 17)}`],
  // drží kalendář s kolečkem na dni zkoušky
  kalendar: ['-34 6 296 262', `${limb('M34 138Q-8 160 26 204')}${limb('M194 138q40 22 6 66')}${body}${look(0, 11)}${mouth('M103 146q10 7 21 0')}<g transform="rotate(-3 113 210)"><rect x="34" y="166" width="158" height="94" rx="8" fill="${P}" stroke="${I}" stroke-width="5"/><path d="M34 190v-16q0-8 8-8h142q8 0 8 8v16z" fill="${I}"/><circle cx="142" cy="228" r="15" fill="${H}"/>${ink('M58 206h1M86 206h1M114 206h1M142 206h1M170 206h1M58 228h1M86 228h1M114 228h1M142 228h1M170 228h1M58 248h1M86 248h1M114 248h1', 9)}<path d="M72 158v16M154 158v16" stroke="${H}" stroke-width="7" stroke-linecap="round"/></g>${limb('M24 200l14 6M202 200l-14 6', 17)}`],
  // píše si
  pise: ['-44 6 330 240', `${limb('M88 178v46h-16')}${limb('M138 178v46h16')}<path d="M182 206h84l14 30H166z" fill="${P}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>${ink('M196 218h28M190 227h20', 3.5)}${limb('M26 124Q-22 128-10 172')}${body}${look(9, 8)}${mouth('M103 146q10 7 21 0')}<g class="write"><g transform="translate(240 170) rotate(24)"><path d="M-9-62h18v90l-9 18-9-18z" fill="${H}" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>${ink('M-9 28h18', 4)}</g>${limb('M198 126q44 0 42 40')}<path d="M232 160l16 14M229 170l15 12" stroke="${B}" stroke-width="10" stroke-linecap="round"/></g>`],
};
export const pose = n => `<svg class="blot pose p-${n}" viewBox="${POSE[n][0]}" aria-hidden="true">${POSE[n][1]}</svg>`;
// vykukuje zpoza horní hrany karty
export const peek = m => `<svg class="blot peek k-${m}" viewBox="-6 10 238 124" aria-hidden="true"><svg x="-6" y="10" width="238" height="112" viewBox="-6 10 238 112">${body}${m === 'spi' ? rims + [80, 146].map(x => `<path d="M${x - 14} 98q14 13 28 0" fill="none" stroke="var(--pup)" stroke-width="7" stroke-linecap="round"/>`).join('') : m === 'rad' ? joy : m === 'panika' ? look(0, 0, 6) : look(-3, 4)}</svg><path d="M18 126V112M36 126V108M190 126V108M208 126V112" stroke="${B}" stroke-width="15" stroke-linecap="round"/></svg>`;
// Postava, na kterou se dá ťuknout: poskočí a něco řekne.
const SAY = live(() => ({
  jede: [tr('Zvýrazni jen to důležité.'), tr('Pět minut je víc než nula.'), tr('Nejdřív to nejbližší.')],
  vyhlizi: [tr('Tak co to bude?'), tr('Ptám se první já.'), tr('Otázky mám rád. Odpovědi víc.')],
  kalendar: [tr('Kroužkuju si to.'), tr('Od data počítám celý plán.'), tr('Nevíš přesně? Změníš to potom.')],
  ji: [tr('Skripta? Dám si dvakrát.'), tr('Poznámky z přednášek jsou nejlepší.'), tr('Ještě něco k zakousnutí?')],
  spi: [tr('Chrr… mitochondrie… chrr…'), tr('Ještě pět minut.'), tr('I spánek je učení. Vážně.')],
  jasa: [tr('Dneska máš splněno!'), tr('Tohle si vystavím.'), tr('A teď jdi ven.')],
  absolvent: [tr('Gratuluju, máš to za sebou!'), tr('Titul mi sluší, ne?'), tr('Střapec si nechám.')],
  panika: [tr('Klid. KLID. Já jsem v klidu.'), tr('Čtvrté kafe. To nic není.'), tr('Bereme jen to důležité.')],
  rozlity: [tr('Nanečisto se to počítá jako trénink.'), tr('Vyschnu a jdeme znovu.'), tr('Lepší tady než tam.')],
  cte: [tr('Ššš, čtu.'), tr('Tohle bude v testu.'), tr('Moment, dočtu odstavec.')],
  pise: [tr('Píšu si to.'), tr('Začínáme od konce: od zkoušky.'), tr('Kdy že to je?')],
}));
let nth = 0;
export const buddy = n => `<button type="button" class="mas" data-a="hop" data-p="${n}" aria-label="${tr('Ťuknout na Kujona')}">${pose(n)}<span class="say" role="status"></span></button>`;
export function hop(b) {
  const l = SAY[b.dataset.p], s = b.querySelector('.say'); s.textContent = l[nth++ % l.length]; s.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(() => s.classList.remove('on'), 3200);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) b.querySelector('svg').animate([{ transform: 'none' }, { transform: 'scale(1.06,.9)', offset: .18 }, { transform: 'translateY(-26px) scale(.96,1.05)', offset: .5 }, { transform: 'scale(1.05,.93)', offset: .8 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
// Oči sledují kurzor, jen když je přímo na postavě.
if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  let last; const rest = () => { last?.querySelectorAll('.pup').forEach(g => g.style.transform = ''); last = null; };
  addEventListener('pointermove', e => {
    const m = e.target.closest?.('.mas'); if (m !== last) rest(); if (!m) return; last = m;
    const r = m.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 80) * 5;
    m.querySelectorAll('.pup').forEach(g => g.style.transform = `translate(${(x / d * k).toFixed(1)}px,${(y / d * k).toFixed(1)}px)`);
  }, { passive: true });
}
