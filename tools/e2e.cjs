// Server v kořeni projektu: python3 -m http.server 8123. Použití: node tools/e2e.cjs [složka na snímky] [složka se soubory s.docx, s.pdf, p.pptx]
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), OUT = process.argv[2], FX = process.argv[3];
const URL = 'http://localhost:8123/', iso = n => { const d = new Date(Date.now() - 4 * 3600e3 + n * 864e5); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
async function run(b, tag, w, h, scheme) {
  const errs = [], p = await (await b.newContext({ locale: 'cs-CZ', viewport: { width: w, height: h }, colorScheme: scheme })).newPage(); p.setDefaultTimeout(6000);
  await p.addInitScript(() => { window.said = []; speechSynthesis.speak = u => { said.push(u.text); setTimeout(() => u.onend?.({}), 5); }; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const shot = async n => { await p.evaluate(() => document.fonts.ready); const o = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg,.rscroll,.tabs')).slice(0, 3).map(e => e.tagName + '.' + e.className)); assert.deepEqual(o, [], `${tag} ${n} přetéká`); assert.equal(await p.locator('#nav a').count(), 5, n + ': lišta'); assert.equal(await p.locator('#nav a[aria-current]').count(), 1, n + ': vybraná záložka'); assert((await p.locator('#nav').boundingBox()).y < h - 60, n + ': lišta je vidět'); if (OUT) await p.screenshot({ path: `${OUT}/${tag}-${n}.png`, fullPage: true }); };
  const tab = async t => { await p.click(`.tabs a[href$="-${t}"]`); await p.waitForFunction(t => location.hash.endsWith(t), t); };
  const nav = async t => { await p.click(`#nav a[href="#${t}"]`); await p.waitForFunction(t => location.hash === '#' + t && document.body.dataset.v === t, t); };
  await p.goto(URL); await p.waitForSelector('#splash.go'); await p.waitForSelector('.exam'); await p.click('#splash'); await p.waitForSelector('#splash', { state: 'detached' }); assert.equal(await p.locator('.exam').count(), 2); await shot('zkousky');
  await p.waitForTimeout(100); assert.equal(await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0, 'v klidu se nic nehýbe');
  assert.match(await p.textContent('#foot'), /^Vytvořili\s+Hrot a Claude♥ Podpoř měVerze [\d.]+ · Kód na GitHubu$/); await p.click('[data-a=support]'); assert.deepEqual((await p.locator('.coin b').allTextContents()).slice(0, 2), ['Buy Me a Coffee', 'Liberapay']); await shot('podpora'); await p.click('dialog [data-a=close]');
  // sešity: do každé části předmětu vede záložka rovnou
  await nav('predmety'); await shot('predmety'); const book = p.locator('.book:has-text("sociologie")'); assert.deepEqual(await book.locator('.flags a').allTextContents(), ['Přehled', 'Plán', 'Učení', 'Kartičky', 'Obrázky', 'Tahák', 'Materiály', 'Nastavení']);
  await book.locator('.flags a[href$=-plan]').click(); await p.waitForSelector('.days'); await p.locator('.plan div').nth(3).click(); await p.waitForSelector('.days li.hit'); await shot('plan-den');
  // penál: přepnutí předmětu, zapnutí způsobu
  await nav('penal'); await p.click('.who button:has-text("sociologie")'); assert.equal(await p.locator('.pencil').count(), 9); const was = await p.isChecked('#m-psani'); await p.click('#m-psani'); await p.waitForTimeout(80); assert.equal(await p.isChecked('#m-psani'), !was); await p.click('#m-psani'); await shot('penal');
  // kalendář: zkouška zakroužkovaná, den jde rozkliknout, za rok se listovat nedá
  await nav('kalendar'); for (let i = 0; i < 3 && !await p.$('.mon .ex'); i++) await p.click('#mnext'); assert(await p.$('.mon .ex .ring')); await p.click('.mon .ex'); assert.match(await p.textContent('.dex'), /Dějepis|sociologie/); await shot('kalendar'); while (await p.isEnabled('#mprev')) await p.click('#mprev'); await shot('kalendar-min'); await nav('zkousky');
  // pravítko: dnešek sedí s nadpisem a každý den jde rozkliknout
  const min = x => +x.match(/(\d+)\s*min/)[1]; assert.equal(min(await p.textContent('.daybox .between b')), min(await p.textContent('.sum')));
  for (let i = 0; i < 14; i++) { const d = p.locator('.rd').nth(i), n = await d.locator('.dn').textContent(); await d.click(); assert.equal(await d.getAttribute('aria-pressed'), 'true'); assert(await d.evaluate(e => e === document.activeElement), 'fokus zůstane na dni'); assert.match(await p.textContent('.daybox h3'), new RegExp('\\b' + n + '\\. ')); assert((await p.locator('.daybox a, .daybox p').count()) > 0); }
  await p.click('.rd.ex'); assert.match(await p.textContent('.dex'), /Písemka: Dějepis/); await shot('den');
  // maskot: deset hlášek po sobě bez opakování
  const lines = []; for (let i = 0; i < 12; i++) { await p.click('.pad .mas'); lines.push(await p.textContent('.pad .say')); } assert(new Set(lines).size >= 11, 'hlášky se opakují'); await p.waitForTimeout(100);
  // téma s mezerou otevře svoje kartičky
  await p.click('.exam h3:has-text("sociologie") a'); await p.click('.topics button >> nth=0'); await p.waitForSelector('#rows li'); assert((await p.inputValue('#find')).length > 0); await nav('zkousky');
  await p.click('.exam h3:has-text("sociologie") a'); await p.waitForSelector('.todo'); await shot('prehled');
  for (const t of ['plan', 'uceni', 'materialy', 'zkouska']) { await tab(t); await shot(t); }
  // denní dávka
  await nav('zkousky'); await p.click('.group:has-text("sociologie") [data-a=den]'); await p.waitForSelector('.card'); await nav('penal'); await p.click('.resume'); await p.waitForSelector('.card'); let n = 0; const modes = new Set();
  while (await p.$('.card')) {
    assert(n++ < 60);
    const m = await p.$('.opts') ? 'abcd' : await p.$('[data-a=tf]') ? 'pravda' : await p.$('form[data-f=write]') ? 'psani' : 'show';
    if (!modes.has(m)) { modes.add(m); await shot('dav-' + m); }
    if (m === 'abcd') { await p.click('.opts button'); await shot('dav-abcd2'); await p.click('[data-a=next]'); }
    else if (m === 'pravda') { await p.click('[data-a=tf]'); await p.click('[data-a=next]'); }
    else if (m === 'psani') { await p.fill('#mine', 'nesmysl'); await p.keyboard.press('Enter'); await p.click('[data-a=accept1]'); }
    else { if (await p.$('#mine')) await p.fill('#mine', 'Moje <b>x</b>'); await p.click('[data-a=show]'); await shot('dav-odpoved'); if (n === 1) { await p.keyboard.press('3'); await p.click('[data-a=undo]'); await p.waitForSelector('.rates'); } await p.click('[data-r="3"]'); }
  }
  await p.click('.end [data-a=endrun]'); await p.waitForSelector('.pad .done'); await shot('odskrtnuto'); await p.click('.exam h3:has-text("sociologie") a'); await p.waitForSelector('.todo .done');
  await p.reload(); await p.waitForSelector('.todo .done');
  // jednotlivé způsoby
  for (const m of ['karty', 'abcd', 'psani', 'pravda', 'slovy']) { await tab('uceni'); await p.click(`.pencil[data-m=${m}]`); await p.waitForSelector('.card'); await p.click('#top [data-a=endrun]'); await p.waitForSelector('.tabs'); }
  await tab('uceni'); await p.click('.pencil[data-m=spoj]'); await p.waitForSelector('.match'); await shot('spoj');
  for (const id of await p.$$eval('.match>div:first-child button', l => l.map(x => x.dataset.id))) { await p.click(`[data-side=l][data-id="${id}"]`); await p.click(`[data-side=r][data-id="${id}"]`); }
  await p.waitForSelector('.end'); await p.click('[data-a=endrun]');
  await tab('uceni'); await p.click('.pencil[data-m=ustni]'); await p.waitForSelector('.lots'); await shot('ustni'); await p.click('.lots button'); await shot('ustni2'); await p.fill('#mine', 'osnova'); await p.click('[data-a=oralend]'); await p.click('.ticks label'); await p.click('[data-a=oralsave]'); await p.waitForSelector('.tabs');
  await tab('uceni'); await p.click('.pencil[data-m=test]'); await p.waitForSelector('.paper'); await p.locator('.paper input[type=radio]').first().check(); await shot('test'); await nav('penal'); await p.click('.pencil[data-m=karty]'); await p.waitForSelector('dialog [data-a=dropgo]'); await shot('zahodit'); await p.click('dialog a[href="#uceni"]'); await p.waitForSelector('.paper'); assert(await p.locator('.paper input[type=radio]').first().isChecked(), 'odpovědi přežijí odchod'); await p.click('[data-a=submit]'); await p.waitForSelector('[data-a=testsave]'); if (await p.$('.paper .ticks label')) await p.click('.paper .ticks label'); await shot('test2'); await p.click('[data-a=testsave]'); await p.waitForSelector('.end'); await shot('test3'); await p.click('[data-a=endrun]'); await tab('prehled'); await p.waitForSelector('.tests');
  await tab('karticky'); await p.waitForSelector('#rows'); await p.fill('#find', 'weber'); await shot('karticky'); await p.click('#rows [data-a=edit]'); await p.fill('#et', 'Nové'); await p.click('dialog .btn');
  await tab('tahak'); await p.waitForSelector('.crib'); await shot('tahak');
  // nalejvárna
  await nav('zkousky'); await p.click('.exam h3:has-text("Dějepis") a'); await p.waitForSelector('text=Nalejvárna'); await shot('nalejvarna');
  // průvodce
  await p.goto(URL + '#novy'); await p.waitForSelector('#syl'); await shot('w0');
  await p.fill('#syl', `Předmět: Politika <img src=x onerror=alert(1)>\nHodnocení:\n- Závěrečný test 60 bodů, otevřené otázky a možnosti\n- Esej 25 bodů\n- Aktivita 15 bodů\nA: 90–100\nB: 80–89\nC: 70–79\n1. Politické strany`); await p.click('[data-a=syl]'); await p.waitForSelector('#f-name');
  assert.match(await p.inputValue('#f-name'), /Politika/); await p.fill('#f-exam', iso(12)); await p.click('.covers .c3'); await p.fill('#f-name', 'Politika <b>x</b>'); assert.equal(await p.textContent('.wizh .lab p >> nth=0'), 'Politika <b>x</b>'); await shot('w1'); await p.click('[data-a=wnext]');
  await p.fill('#p1g', '20'); await p.keyboard.press('Tab'); await p.click('[data-k=goal]:has-text("B")'); assert.match(await p.textContent('.mine:has-text("potřebuješ")'), /45 až 60 z 60/); await shot('w2'); await p.click('[data-a=wnext]');
  assert.equal(await p.getAttribute('[data-v=open]', 'aria-pressed'), 'true'); await p.click('[data-k=mins][data-v="45"]'); await p.click('[data-k=off]:has-text("ne")'); assert.equal(await p.getAttribute('[data-k=off]:has-text("ne")', 'aria-pressed'), 'true', 'volný den'); await shot('w3'); await p.click('[data-a=wnext]');
  if (FX) { await p.setInputFiles('#wfile', ['s.docx', 's.pdf', 'p.pptx'].map(f => `${FX}/${f}`).filter(f => fs.existsSync(f))); await p.waitForSelector('.wiz .items li'); await p.waitForTimeout(700); } await shot('w4');
  await p.click('[data-a=wdone]'); await p.waitForSelector('.tabs'); assert(await p.$('.bhead.c3'), 'obal'); await p.waitForTimeout(500);
  if (FX) { await tab('materialy'); await shot('hotovo'); console.log(tag, (await p.locator('.items li').allTextContents()).join(' | ')); }
  await tab('materialy'); await p.fill('#paste', 'TÉMA: X\nOTÁZKA: Jedna?\nODPOVĚĎ: Ano\nŠPATNĚ: a | b | c\nDŮLEŽITOST: 3\nVYSVĚTLI: Proč?\nBODY:\n- a\n- b'); await p.click('[data-a=paste]'); await p.waitForSelector('text=Vložený text'); await p.waitForFunction(() => /2 kartičky/.test(document.querySelector('#toast').textContent));
  // kontrola po nahrání: nic není v plánu, dokud to neprojde
  await p.waitForFunction(() => location.hash.endsWith('-kontrola')); await p.waitForSelector('#accept'); await shot('kontrola');
  const all = await p.locator('.items .keep').count(); await p.locator('.items .keep').first().click(); assert.match(await p.textContent('#accept'), new RegExp('Přidat ' + (all - 1) + ' ')); assert.equal(await p.locator('.items .no').count(), 1);
  await p.locator('.items [data-a=edit]').last().click(); await p.fill('#ea', 'Opravená odpověď'); await p.click('dialog .btn'); await p.waitForTimeout(150); await p.reload(); await p.waitForSelector('#accept'); assert.equal(await p.locator('.items .no').count(), 1, 'odškrtnutí přežije obnovení');
  await p.click('#accept'); await p.waitForSelector('.todo'); const base = p.url().replace(/-prehled$/, '');
  // rychlé psaní
  await p.goto(base + '-psat'); await p.fill('#ft', 'Slovíčka'); await p.click('#fq');
  for (const [q, a] of [['pes', 'dog'], ['kočka', 'cat'], ['Kolik je 2 + 2?', '4']]) { await p.keyboard.type(q); await p.keyboard.press('Enter'); await p.keyboard.type(a); await p.keyboard.press('Enter'); }
  await p.waitForSelector('text=Právě přidané: 3'); assert.equal(await p.evaluate(() => document.activeElement.id), 'fq'); assert.equal(await p.inputValue('#ft'), 'Slovíčka'); await shot('psat');
  // Quizlet
  await p.goto(base + '-materialy'); await p.fill('#paste', 'pes\tdog\nkrava\tcow\nkůň\thorse\n'); await p.click('[data-a=paste]'); await p.waitForSelector('#accept'); assert.match(await p.textContent('#accept'), /Přidat 2 /, 'pes už existuje'); await p.click('#accept'); await p.waitForSelector('.todo');
  // obrázek s popisky
  await p.goto(base + '-obrazky'); const png = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1800; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#cde'; x.fillRect(0, 0, 1800, 1200); x.fillStyle = '#123'; x.font = '90px sans-serif'; ['jádro', 'plášť', 'kůra'].forEach((t, i) => x.fillText(t, 300, 260 + i * 350)); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
  await p.setInputFiles('#picfile', { name: 'Země.png', mimeType: 'image/png', buffer: png }); await p.waitForSelector('#cv');
  for (const [i, l] of ['jádro', 'plášť', 'kůra'].entries()) {
    await p.locator('#cv').scrollIntoViewIfNeeded(); const b = await p.locator('#cv').boundingBox(), y = b.y + b.height * (.12 + i * .29);
    await p.mouse.move(b.x + b.width * .15, y); await p.mouse.down(); await p.mouse.move(b.x + b.width * .3, y + 10); await p.mouse.move(b.x + b.width * .4, y + b.height * .13); await p.mouse.up();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'piclabel'); await p.keyboard.type(l); await p.keyboard.press('Enter'); await p.waitForSelector('#piclabel', { state: 'detached' });
  }
  assert.equal(await p.locator('#cv .bx[data-id]').count(), 3); await p.locator('#cv .bx[data-id]').first().focus(); await p.keyboard.press('ArrowRight'); await shot('obrazek');
  { const x = p.locator('#cv .bx[data-id]').last(); await x.scrollIntoViewIfNeeded(); const b = await x.boundingBox(); await p.mouse.move(b.x + 9, b.y + 9); await p.mouse.down(); await p.mouse.move(b.x + 30, b.y + 9); await p.mouse.move(b.x + 50, b.y + 9); await p.mouse.up(); await p.waitForTimeout(150); assert((await x.boundingBox()).x > b.x + 30, 'posun políčka'); assert(!await p.$('#piclabel'), 'posun neotevře úpravu'); }
  await p.reload(); await p.waitForSelector('.thumb img'); assert(await p.evaluate(() => { const i = document.querySelector('.thumb img'); return i.decode().then(() => i.naturalWidth === 1400); }), 'obrázek přežije obnovení'); await shot('obrazky');
  // obrázek při učení a předčítání; opakuje se, dokud obrázek nepřijde na řadu
  let sawPic = 0; for (let k = 0; k < 6 && !sawPic; k++) {
    await p.goto(base + '-uceni'); await p.click('.pencil[data-m=karty]'); await p.waitForSelector('.card');
    for (let i = 0; i < 25 && !sawPic && await p.$('.card'); i++) { const pic = await p.$('.card .bx.ask'); if (pic) await shot('pic1'); await p.click('.card [data-a=speak]'); await p.click('[data-a=show]'); if (pic) { assert(await p.$('.card .bx.got')); sawPic++; await shot('pic2'); } await p.click('[data-r="3"]'); }
    await p.click('#top [data-a=endrun]'); await p.waitForSelector('.tabs');
  }
  assert(sawPic, 'obrázková kartička'); assert((await p.evaluate(() => said.length)) > 0, 'předčítání');
  // poslech
  await p.goto(base + '-uceni'); await p.click('[data-a=poslech]'); await p.waitForSelector('[data-a=pause]'); await p.click('[data-a=gap][data-v="2"]'); await p.waitForSelector('.ans', { timeout: 7000 }); await shot('poslech'); await p.click('[data-a=skip]'); await p.click('[data-a=pause]'); await p.waitForSelector('[data-a=play]'); const k = await p.evaluate(() => said.length); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => said.length), k, 'po zastavení ticho'); await p.click('#top [data-a=endrun]'); await p.waitForSelector('.tabs');
  // kalendář
  await p.goto(base + '-plan'); await p.fill('#caltime', '18:30'); { const [f] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=ics]')]); assert.match(f.suggestedFilename(), /\.ics$/); const x = fs.readFileSync(await f.path(), 'utf8'); assert.match(x, /T183000/); assert.match(x, /RRULE/); } await shot('plan2');
  // záloha tam a zpět
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await p.goto(URL + '#data'); await p.waitForSelector('#restfile', { state: 'attached' }); await shot('data'); { const [f] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=savefile]')]); assert.match(f.suggestedFilename(), /^kujon-zaloha-/); } await p.click('summary'); await p.click('[data-a=backup]'); const d = await p.evaluate(() => navigator.clipboard.readText()); { const o = JSON.parse(d); assert.equal(o.subjects.length, 3); assert(o.subjects.at(-1).pics[0].src.startsWith('data:image/'), 'obrázek v záloze'); }
  await p.fill('#rest', '{"v":2}'); await p.click('[data-a=restore]'); assert.match(await p.textContent('#toast'), /nevypadá/); if (!await p.isVisible('#rest')) await p.click('summary'); await p.fill('#rest', d); await p.click('[data-a=restore]'); await p.click('[data-a=restore2]'); await p.waitForSelector('.exam'); assert.equal(await p.locator('.exam').count(), 3); await p.waitForTimeout(150); await p.goto(base + '-obrazky'); await p.reload(); await p.waitForSelector('.thumb img[src^=data]'); await nav('zkousky'); await p.waitForSelector('.exam');
  await p.click('[data-a=nosamples]'); await p.click('.exam h3 a'); await tab('zkouska'); await p.click('[data-a=delsub]'); await p.click('[data-a=delsub2]'); await p.waitForSelector('text=Z čeho tě čeká'); await shot('prazdno');
  assert.deepEqual(errs, [], tag); console.log(tag, 'OK', [...modes].join(','));
}
(async () => { const b = await chromium.launch(); const r = await Promise.allSettled([run(b, 'pc', 1200, 850, 'light'), run(b, 'tel', 390, 800, 'dark'), run(b, 'mini', 360, 700, 'light')]); await b.close(); for (const x of r) if (x.status === 'rejected') { console.error(x.reason); process.exitCode = 1; } })();
