// Patička a okno podpory, stejné jako v ostatních Hrotových aplikacích. Buy Me a Coffee vždy první, pak Liberapay, pak kryptoměny.
import { tr, live } from './i18n.js';
import { NAME, VERSION, STATE, dialog } from './ui.js';
const PAY = live(() => [['Buy Me a Coffee', tr('Jednorázové spropitné kartou, na pár kliknutí.'), 'https://buymeacoffee.com/hrot', tr('☕ Kup mi kafe')], ['Liberapay', tr('Platba kartou. Liberapay je open source a nebere si vlastní provizi.'), 'https://liberapay.com/qRust44/', tr('♥ Přispět')]]);
const COIN = live(() => ({
  btc: ['Bitcoin', tr('Přímo na blockchainu (on-chain), nativní SegWit adresa.'), 'bc1q2ad3wgwvg7n7gvlhqsx9dcuwp743g20n052qwy'],
  ln: ['Lightning (BOLT12)', tr('Opakovaně použitelná platební nabídka (offer) přes Lightning. Rychlé a levné.'), 'lno1zrxq8pjw7qjlm68mtp7e3yvxee4y5xrgjhhyf2fxhlphpckrvevh50u0qf8wf4dr6hkqmts2jhgcpwdnfqpcraqlqqwqqjk7s42kkpkn8n5jyqsrgzxysd2hzugpf3n3v3vj4zccx5nl9xp54lshmfzvna29kjn2gx5sqvchwf4kwq4lnlh5cn5zmdhherp30zje34wzvhm3252aty7mv6ly3sslpwxmreafwe9sgcw8uq2wy66mereeqtlxwj92lucxztn8hpph78mg3mka9cevx8ghneelfws8vq7c20qlkqqstprv3gz5ewcy5sage5cc05n9yq'],
  xmr: ['Monero', tr('Soukromé už z principu: částky i adresy zůstanou skryté.'), '88o72i7Kh4nXmn4V6BA5sFc8zXgGzRp5CGmpEByrwvv6Dcmt3yEtfYXfVssFcgQpZRZvhoqNBDXdkYFj7MGzhfnjHdg49Rv'],
}));
const X = 'target="_blank" rel="noopener"';
// STATE je prázdný, když je aplikace vydaná. Jinak se ukáže za verzí, třeba „V přípravě“.
export const footer = () => `<div class="wrap"><a class="made" href="https://hrot.org/" ${X}>${tr('Vytvořili')} <img src="icons/hrot-star.svg" width="17" height="23" alt=""> Hrot ${tr('a')} Claude</a><button class="supbtn" data-a="support">${tr('♥ Podpoř mě')}</button><span class="ver">${tr('Verze {0}{1} ·', VERSION, STATE ? ` · ${STATE}` : '')} <a href="https://github.com/qrust44/kujon" ${X}>${tr('Kód na GitHubu')}</a></span></div>`;
export const act = {
  support: () => dialog(`<div class="gap"><h2>${tr('Podpoř mě')}</h2><p>${tr('{0} je zdarma, bez reklam a předplatného, a tak to i zůstane. Jestli ti pomáhá, můžeš přispět. Díky!', NAME)}</p>${PAY.map(([n, d, u, b], i) => `<div class="coin"><div><b>${n}</b><p class="sm mut">${d}</p></div><a class="btn small${i ? ' line' : ''}" href="${u}" ${X}>${b}</a></div>`).join('')}${Object.entries(COIN).map(([k, [n, d, a]]) => `<div class="coin"><div><b>${n}</b><p class="sm mut">${d}</p></div><button class="btn small line" data-a="coin" data-k="${k}" aria-label="${tr('Kopírovat adresu: {0}', n)}">${tr('Kopírovat')}</button><code>${a}</code></div>`).join('')}<button class="btn" data-a="close">${tr('Zavřít')}</button></div>`),
  coin: async b => { try { await navigator.clipboard.writeText(COIN[b.dataset.k][2]); b.textContent = tr('Zkopírováno'); setTimeout(() => b.textContent = tr('Kopírovat'), 1500); } catch { const r = document.createRange(); r.selectNodeContents(b.nextElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); } },
};
