// Patička a okno podpory, stejné jako v ostatních Hrotových aplikacích. Buy Me a Coffee vždy první, pak Liberapay, pak kryptoměny.
import { NAME, VERSION, STATE, dialog } from './ui.js';
const PAY = [['Buy Me a Coffee', 'Jednorázově, kartou.', 'https://buymeacoffee.com/hrot', '☕ Kup mi kafe'], ['Liberapay', 'Malý pravidelný dar.', 'https://liberapay.com/qRust44/', '♥ Přispět na Liberapay']];
const COIN = {
  btc: ['Bitcoin', 'Adresa on-chain.', 'bc1q2ad3wgwvg7n7gvlhqsx9dcuwp743g20n052qwy'],
  ln: ['Lightning (BOLT12)', 'Opakovaně použitelná nabídka pro Lightning peněženky.', 'lno1zrxq8pjw7qjlm68mtp7e3yvxee4y5xrgjhhyf2fxhlphpckrvevh50u0qf8wf4dr6hkqmts2jhgcpwdnfqpcraqlqqwqqjk7s42kkpkn8n5jyqsrgzxysd2hzugpf3n3v3vj4zccx5nl9xp54lshmfzvna29kjn2gx5sqvchwf4kwq4lnlh5cn5zmdhherp30zje34wzvhm3252aty7mv6ly3sslpwxmreafwe9sgcw8uq2wy66mereeqtlxwj92lucxztn8hpph78mg3mka9cevx8ghneelfws8vq7c20qlkqqstprv3gz5ewcy5sage5cc05n9yq'],
  xmr: ['Monero', 'Soukromé už v základu.', '88o72i7Kh4nXmn4V6BA5sFc8zXgGzRp5CGmpEByrwvv6Dcmt3yEtfYXfVssFcgQpZRZvhoqNBDXdkYFj7MGzhfnjHdg49Rv'],
};
const X = 'target="_blank" rel="noopener"';
// STATE je prázdný, když je aplikace vydaná. Jinak se ukáže za verzí, třeba „V přípravě“.
export const footer = () => `<div class="wrap"><a class="made" href="https://hrot.org/" ${X}>Made by <img src="icons/hrot-star.svg" width="17" height="23" alt=""> Hrot and Claude</a><button class="supbtn" data-a="support">♥ Podpoř mě</button><span class="ver">Verze ${VERSION}${STATE ? ` · ${STATE}` : ''} · <a href="https://github.com/qrust44/kujon" ${X}>Kód na GitHubu</a></span></div>`;
export const act = {
  support: () => dialog(`<div class="gap"><h2>Podpoř mě</h2><p>${NAME} je a bude zdarma. Jestli ti pomáhá, tady můžeš poděkovat.</p>${PAY.map(([n, d, u, b], i) => `<div class="coin"><div><b>${n}</b><p class="sm mut">${d}</p></div><a class="btn small${i ? ' line' : ''}" href="${u}" ${X}>${b}</a></div>`).join('')}${Object.entries(COIN).map(([k, [n, d, a]]) => `<div class="coin"><div><b>${n}</b><p class="sm mut">${d}</p></div><button class="btn small line" data-a="coin" data-k="${k}" aria-label="Kopírovat adresu: ${n}">Kopírovat</button><code>${a}</code></div>`).join('')}<button class="btn" data-a="close">Zavřít</button></div>`),
  coin: async b => { try { await navigator.clipboard.writeText(COIN[b.dataset.k][2]); b.textContent = 'Zkopírováno'; setTimeout(() => b.textContent = 'Kopírovat', 1500); } catch { const r = document.createRange(); r.selectNodeContents(b.nextElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); } },
};
