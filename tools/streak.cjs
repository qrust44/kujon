// Série a nálepky na přehledu a „Mám jen 5 minut“: krátká část dnešní dávky, po ní nálepka za sedmý den v řadě.
// Server v kořeni projektu: python3 -m http.server 8123. Použití: node tools/streak.cjs [složka na snímky]
const { chromium } = require('playwright'), assert = require('assert'), OUT = process.argv[2];
const URL = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch();
  for (const [lang, w, h] of [['cs', 390, 844], ['en', 1280, 900]]) {
    const errs = [], p = await (await b.newContext({ locale: lang === 'cs' ? 'cs-CZ' : 'en-GB', viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForSelector('#splash.go'); await p.waitForSelector('.exam'); await p.click('#splash'); await p.waitForSelector('#splash', { state: 'detached' });
    // Šest dní v řadě před dneškem, dnes zatím nic.
    await p.evaluate(async () => { const { app, save, render } = await import('/js/ui.js'), C = await import('/js/core.js');
      for (const s of app.S.subjects) s.did = {}; const s = app.S.subjects[0]; for (let i = 1; i <= 6; i++) s.did[C.addDays(C.today(), -i)] = ['den']; await save(); render(); });
    await p.waitForSelector('.streak');
    assert.equal(await p.textContent('.streak .sk b'), '6', 'série 6 dní');
    assert.equal(await p.locator('.streak .stk li.on').count(), 1, 'jedna nálepka (3 dny)');
    assert.match(await p.textContent('.streak small'), lang === 'cs' ? /Dnes se ještě uč.*Celý týden: 1 den/ : /Study a bit today.*A whole week: 1 day/);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nic nepřetéká do strany');
    if (OUT) await p.screenshot({ path: `${OUT}/streak-${lang}.png` });
    // 5 minut
    const kr = p.locator('[data-a=kratce]').first(); assert(await kr.count(), 'tlačítko Mám jen 5 minut');
    const before = await p.evaluate(async () => { const { app } = await import('/js/ui.js'), C = await import('/js/core.js'); return app.S.subjects.map(s => C.queue(s, C.today()).length); });
    await kr.click(); await p.waitForSelector('.card'); let n = 0;
    while (await p.$('.card')) {
      assert(n++ < 40);
      if (await p.$('.opts')) { await p.click('.opts button'); await p.click('[data-a=next]'); }
      else if (await p.$('[data-a=tf]')) { await p.click('[data-a=tf]'); await p.click('[data-a=next]'); }
      else if (await p.$('form[data-f=write]')) { await p.fill('#mine', 'nesmysl'); await p.keyboard.press('Enter'); await p.click('[data-a=accept1]'); }
      else { await p.click('[data-a=show]'); await p.click('[data-a=rate][data-r="3"]'); }
      await p.waitForTimeout(60);
    }
    const end = await p.textContent('.end h1'), stk = await p.textContent('.end').then(t => /Nová nálepka: Celý týden|New sticker: A whole week/.test(t));
    assert.match(end, lang === 'cs' ? /Pět minut hotovo|Dnešní dávka hotová/ : /Five minutes done|Today’s batch done|done/i, end);
    assert(stk, 'nálepka za sedmý den');
    assert(n >= 3 && n <= Math.max(...before), `krátká dávka: ${n} kartiček z ${before}`);
    if (OUT) await p.screenshot({ path: `${OUT}/kratce-${lang}.png` });
    await p.goto(URL + '#zkousky'); await p.waitForSelector('.streak'); assert.equal(await p.textContent('.streak .sk b'), '7', 'série 7 dní');
    assert.deepEqual(errs, []);
    console.log('OK', lang, n, 'kartiček');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
