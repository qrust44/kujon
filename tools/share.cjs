// Zaškrtávátko a hodnocení proti napodobenému serveru, na ostrý nic nejde. Server v kořeni: python3 -m http.server 8123, pak node tools/share.cjs
const { chromium } = require('playwright'), a=require('assert');
(async()=>{const b=await chromium.launch();for(const [loc,w,h] of [['cs-CZ',390,844],['en-GB',1200,900]]){
const p=await(await b.newContext({locale:loc,viewport:{width:w,height:h},colorScheme:w>500?'light':'dark'})).newPage();p.setDefaultTimeout(8000);const errs=[],req=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://api.test/**',r=>{req.push([r.request().url(),r.request().postDataJSON()]);r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(r.request().url().endsWith('/notes')?{id:'a'.repeat(24),key:'b'.repeat(48)}:{ok:1})})});
await p.addInitScript(()=>{self.KUJON_API='https://api.test'});
await p.goto('http://localhost:8123/');await p.waitForSelector('.exam');await p.click('#splash');await p.waitForSelector('#splash',{state:'detached'});
await p.click('.exam h3 a >> nth=1');await p.waitForSelector('.tabs');await p.click('.tabs a[href$=-materialy]');await p.waitForSelector('#share');a(!await p.isChecked('#share'));
await p.click('.guide summary');
const over=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);a(over<=0,'přetéká '+over);
const N='# Osmóza\n**Osmóza** – průchod vody membránou\nDifuze – samovolný pohyb částic\n\nNapiš na jan.novak@seznam.cz nebo 777 123 456.';
await p.fill('#paste',N);await p.click('[data-a=paste]');await p.waitForSelector('#accept');a.equal(req.length,0,'bez zaškrtnutí nic neodejde');
await p.click('.items .keep >> nth=0');await p.click('#accept');await p.waitForTimeout(300);a(await p.$('.fb'),'hodnocení hned po kontrole');
await p.click('#fb4');await p.click('#fbt-miss');await p.fill('#fbc','Chybí difuze');await p.click('.fb button.btn');await p.waitForSelector('.fb',{state:'detached'});
a.equal(req.length,1);a(req[0][0].endsWith('/feedback'));a(!('dropped' in req[0][1])&&!('note' in req[0][1]));console.log(JSON.stringify(req[0][1]));
await p.click('.tabs a[href$=-materialy]');await p.check('#share');await p.fill('#paste',N+' x');await p.click('[data-a=paste]');await p.waitForTimeout(700);a.equal(req.length,2);console.log(JSON.stringify(req[1][1]));a(!/seznam|777/.test(req[1][1].text));
await p.click('.tabs a[href$=-materialy]').catch(()=>{});await p.goBack().catch(()=>{});await p.evaluate(()=>{location.hash=location.hash.replace(/-[a-z]+$/,'-materialy')});await p.waitForSelector('#share');a(!await p.isChecked('#share'),'zase vypnuté');
await p.click('[data-a=unsend]');await p.waitForSelector('[data-a=unsend]',{state:'detached'});a(req[2][0].endsWith('/del'));console.log(w,'OK',errs)}await b.close()})().catch(e=>{console.log(e.message.slice(0,900));process.exit(1)});
