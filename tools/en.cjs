// Angličtina v prohlížeči: projde stránky, hlídá zapomenutou češtinu a přetékání, přepne jazyk tam a zpět. node tools/en.cjs [složka na snímky]
const { chromium } = require('playwright'), assert = require('assert'), OUT = process.argv[2], URL = 'http://localhost:8123/';
const iso = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
async function run(b, tag, w, h, scheme) {
  const errs = [], ctx = await b.newContext({ locale: 'en-GB', viewport: { width: w, height: h }, colorScheme: scheme }), p = await ctx.newPage(); p.setDefaultTimeout(6000);
  await p.addInitScript(() => { sessionStorage.setItem('kujon.intro', '1'); window.said = []; speechSynthesis.speak = u => { said.push(u.lang + ' ' + u.text); setTimeout(() => u.onend?.({}), 5); }; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  let own = false; const shot = async n => {
    await p.evaluate(() => document.fonts.ready); const r = await p.evaluate(() => {
      const t = [], ok = /Heydrichiáda|Čeština|Émile|Dějiny umění|Gotika|Katedrála|gotick|lomen/, bad = /[ěščřžýůúťďňáíóé]|\b(z|na|je|se|dnes|hotovo|nic|pojem|za|dny|bod|bodu|asi)\b/i, W = document.createTreeWalker(document.body, 4); let x;
      while (x = W.nextNode()) if (!x.parentElement.closest('script,.say:not(.on)') && x.data.trim()) t.push(x.data.trim());
      document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => t.push(e.ariaLabel || '', e.title || '', e.placeholder || ''));
      return { cz: t.filter(s => bad.test(s) && !ok.test(s)), wide: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg,.rscroll,.tabs')).slice(0, 3).map(e => e.tagName + '.' + e.className), braces: t.filter(s => /\{\d\}|undefined|\[object/.test(s)) };
    });
    assert.deepEqual(r, { cz: [], wide: [], braces: [] }, `${tag} ${n}`); if (OUT) await p.screenshot({ path: `${OUT}/en-${tag}-${n}.png`, fullPage: true });
  };
  await p.goto(URL); await p.waitForSelector('.exam'); assert.equal(await p.getAttribute('html', 'lang'), 'en'); await shot('home');
  assert.match(await p.textContent('#foot'), /^Made by\s+Hrot and Claude♥ Support meVersion [\d.]+ · Code on GitHub$/); await p.click('[data-a=support]'); await shot('support'); await p.click('dialog [data-a=close]');
  const id = (await p.getAttribute('.exam h3 a >> nth=1', 'href')).split('-')[1], id2 = (await p.getAttribute('.exam h3 a >> nth=0', 'href')).split('-')[1], to = async x => { await p.goto(URL + '#' + x); await p.waitForTimeout(60); };
  for (const s of [id, id2]) for (const t of ['prehled', 'plan', 'uceni', 'karticky', 'obrazky', 'tahak', 'materialy', 'psat', 'zkouska', 'kontrola']) { await to(`p-${s}-${t}`); await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); await shot(t + (s === id ? '' : '2')); }
  for (const m of ['karty', 'abcd', 'psani', 'pravda', 'slovy', 'spoj', 'ustni', 'test']) {
    await to(`p-${id}-uceni`); await p.click(`.pencil[data-m=${m}]`); await p.waitForSelector('.study'); await shot('m-' + m);
    if (m === 'karty' || m === 'slovy') { await p.click('[data-a=show]'); await shot('m-' + m + '2'); } if (m === 'abcd') { await p.click('.opts button'); await shot('m-abcd2'); } if (m === 'psani') { await p.fill('#mine', 'x'); await p.keyboard.press('Enter'); await p.waitForSelector('.verdict'); await shot('m-psani2'); }
    if (m === 'ustni') { await p.click('.lots button'); await shot('m-ustni2'); await p.click('[data-a=oralend]'); await shot('m-ustni3'); }
    if (m === 'test') { await p.locator('.paper input[type=radio]').first().check(); await p.click('[data-a=submit]'); await shot('m-test2'); await p.click('[data-a=testsave]'); await shot('m-test3'); }
    await p.locator('[data-a=endrun],[data-a=askend]').first().click(); await p.waitForSelector('.tabs');
  }
  await to(`p-${id}-uceni`); await p.click('[data-a=poslech]'); await p.waitForFunction(() => said.length); assert.match(await p.evaluate(() => said[0]), /^en-GB /); await shot('listen'); await p.click('#top [data-a=endrun]');
  // denní dávka se zapíše stejně v obou jazycích
  await to(`p-${id}-prehled`); await p.click('[data-a=den]'); await p.waitForSelector('.card'); for (let n = 0; await p.$('.card'); n++) { assert(n < 80); const x = await p.$('.opts') ? '.opts button' : await p.$('[data-a=tf]') ? '[data-a=tf]' : ''; if (x) { await p.click(x); await p.click('[data-a=next]'); } else if (await p.$('form[data-f=write]')) { await p.click('[data-a=check]'); await p.click('[data-a=accept1]'); } else { await p.click('[data-a=show]'); await p.click('[data-r="3"]'); } } await shot('done'); await p.click('.end [data-a=endrun]'); await p.waitForSelector('.todo .done'); await shot('done2'); for (const x of ['predmety', 'penal', 'kalendar']) { await to(x); await shot(x); }
  // průvodce a materiály
  await to('novy'); await shot('w0'); await p.fill('#syl', 'Course: Art History\nFinal exam: 60 points, oral\nEssay 25 points\nParticipation 15 points\nA: 90-100\nB: 80-89\nC: 70-79'); await p.click('[data-a=syl]'); await p.waitForSelector('#f-name'); assert.equal(await p.inputValue('#f-name'), 'Art History'); await p.fill('#f-exam', iso(12)); await shot('w1'); await p.click('[data-a=wnext]');
  await p.click('[data-k=goal]:has-text("B")'); await shot('w2'); await p.click('[data-a=wnext]'); await shot('w3'); await p.click('[data-a=wnext]'); await shot('w4'); await p.click('[data-a=wdone]'); await p.waitForSelector('.tabs'); await shot('empty');
  const mine = p.url().match(/p-([^-]+)-/)[1]; await to(`p-${mine}-materialy`); await p.fill('#paste', 'TOPIC: X\nQUESTION: One?\nANSWER: Yes\nWRONG: a | b | c\nIMPORTANCE: 3\nEXPLAIN: Why?\nPOINTS:\n- a\n- b'); await p.click('[data-a=paste]'); await p.waitForSelector('#accept'); assert.match(await p.textContent('#toast'), /2 cards in “Pasted text”/); await shot('review'); assert.equal(await p.textContent('#accept'), 'Add 2 cards'); await p.click('#accept'); await p.waitForSelector('.todo'); await shot('mine');
  // přepnutí do češtiny a zpět bez obnovení stránky
  await to('data'); await shot('data'); assert.deepEqual(await p.locator('[data-a=lang]').allTextContents(), ['English', 'Čeština']);
  await p.click('#lang-cs'); await p.waitForSelector('h1:has-text("Nastavení")'); assert.equal(await p.getAttribute('html', 'lang'), 'cs'); assert.match(await p.textContent('#foot'), /Podpoř mě/); assert.equal(await p.evaluate(() => document.activeElement.id), 'lang-cs'); if (OUT) await p.screenshot({ path: `${OUT}/en-${tag}-datacs.png`, fullPage: true });
  await to(`p-${mine}-zkouska`); assert.equal(await p.inputValue('#p0n'), 'Zkouška'); await to(`p-${mine}-materialy`); await p.waitForSelector('text=Vložený text'); await p.reload(); await p.waitForSelector('text=Vložený text');
  await to('zkousky'); assert.match(await p.textContent('#app'), /Zkouška za 12 dní|Zkouška za 1[23] dní/); await to('data'); await p.click('#lang-en'); await p.waitForSelector('h1:has-text("Settings")'); await to(`p-${mine}-zkouska`); assert.equal(await p.inputValue('#p0n'), 'Exam'); await shot('back');
  assert.deepEqual(errs, []); await ctx.close();
  console.log('OK', tag);
}
// Kdo aplikaci používal před angličtinou, má i v anglickém prohlížeči dál češtinu.
async function old(b) {
  const p = await (await b.newContext({ locale: 'en-US' })).newPage(); await p.goto(URL); await p.waitForSelector('.exam'); await p.evaluate(() => { localStorage.setItem('kujon.v1.b', JSON.stringify({ v: 2, subjects: [{ name: 'Dějiny umění', cards: [] }] })); });
  await p.reload(); await p.waitForSelector('text=Dějiny umění'); assert.equal(await p.getAttribute('html', 'lang'), 'cs'); assert.match(await p.textContent('#foot'), /Verze/);
  const s = await (await b.newContext({ locale: 'sk-SK' })).newPage(); await s.goto(URL); await s.waitForSelector('#splash p'); assert.match(await s.textContent('#splash p'), /Dáš to/); assert.equal(await s.getAttribute('html', 'lang'), 'cs'); console.log('OK starší data a slovenština');
}
(async () => { const b = await chromium.launch(); const r = await Promise.allSettled([run(b, 'pc', 1280, 900, 'light'), run(b, 'tel', 390, 844, 'dark'), run(b, 'mini', 320, 640, 'light'), old(b)]); await b.close(); const bad = r.filter(x => x.status === 'rejected'); bad.forEach(x => console.log(x.reason.message.slice(0, 1500), x.reason.stack.split('\n').filter(l => /en\.cjs/.test(l))[0])); process.exit(bad.length ? 1 : 0); })();
