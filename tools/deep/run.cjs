// Hloubkový test čtení: opravdové soubory projdou čtečkou i jádrem v prohlížeči a porovnají se s tím, co v nich má být.
// python3 tools/deep/make.py <složka> && node tools/deep/run.cjs <složka> [písmena] [-v]   (server v kořeni na 8123)
const {chromium}=require('playwright'),fs=require('fs'),D=process.argv[2]+'/',only=process.argv[3]?.replace(/^-.*/,''),V=process.argv.includes('-v'),src=__dirname+'/src/';
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({locale:'cs-CZ'})).newPage();p.on('pageerror',e=>console.log('CHYBA',e.message));await p.addInitScript(()=>sessionStorage.setItem('kujon.intro','1'));await p.goto('http://localhost:8123/');await p.waitForSelector('#nav a');
const tot={k:0,n:0,s:0,sn:0};
for(const f of fs.readdirSync(src).filter(x=>x.endsWith('.json')&&(!only||only.includes(x[0]))).sort()){const E=JSON.parse(fs.readFileSync(src+f)),files=fs.readdirSync(D).filter(x=>x.startsWith(E.id+'-')&&!x.endsWith('.out.txt'));
const get=async n=>p.evaluate(async([n,d,sy,t])=>{const F=await import('/js/files.js'),C=await import('/js/core.js'),u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));let text;try{text=await F.read(new File([u],n))}catch(e){return{err:e.message}}return sy?{text,r:C.parseSyllabus(text)}:{text,r:C.weigh(C.parseNotes(text),text,t)}},[n,fs.readFileSync(D+n).toString('base64'),/-syl/.test(n),E.syl.tl||[]]);
for(const n of files){const g=await get(n);fs.writeFileSync(D+n+'.out.txt',g.text||g.err);if(g.err){console.log(n,'NEPŘEČTENO',g.err);continue}
if(/-syl/.test(n)){const r=g.r,x=E.syl,bad=[],J=JSON.stringify,ch=(k,ok,v)=>{tot.sn++;ok?tot.s++:bad.push(`${k}: ${J(v)}`)};
ch('název',x.name?r.name===x.name:new RegExp(x.nameAny,'i').test(r.name||''),r.name);ch('datum',x.examAny?new RegExp(x.examAny).test(r.exam||''):r.exam===x.exam,r.exam);
ch('body',r.parts.length===x.parts.length&&x.parts.every(([k,m,e])=>r.parts.some(q=>new RegExp(k,'i').test(q.n)&&q.max===m&&!!q.exam===!!e)),r.parts.map(q=>[q.n,q.max,+q.exam]));
ch('stupnice',J(r.scale||null)===J(x.scale||null),r.scale);if(x.examMin!==undefined)ch('minimum',(r.examMin||0)===x.examMin,r.examMin);ch('forma',J([...r.formats].sort())===J([...x.formats].sort()),r.formats);
ch('témata',r.topics.length===x.topics&&(!x.topic1||r.topics[0]===x.topic1),r.topics);console.log(n,bad.length?'\n   '+bad.join('\n   '):'vše sedí');continue}
const miss=[],c=g.r,hit=new Set();for(const [q,a] of E.keys){const Q=new RegExp(q,'i'),A=new RegExp(a,'i'),i=c.findIndex(x=>Q.test(x.q)&&A.test(x.a)||A.test(x.q)&&Q.test(x.a)||x.kind==='cloze'&&Q.test(x.q)&&A.test(x.a));if(i<0)miss.push(q);else hit.add(i)}
tot.k+=E.keys.length-miss.length;tot.n+=E.keys.length;console.log(`${n}: ${E.keys.length-miss.length}/${E.keys.length} důležitých, celkem ${c.length} kartiček`+(miss.length?'\n   chybí: '+miss.join(' · '):''));
for(const t of E.top||[])if(!c.some(x=>x.w===3&&new RegExp(t,'i').test(x.q+' '+x.a)))console.log('   NEOZNAČENO jako důležité: '+t);
if(V)c.forEach((x,i)=>console.log(`   ${hit.has(i)?'*':' '} [${x.kind}${x.g?'?':''} ${x.w}] {${x.topic}} ${x.q}  =>  ${x.a.replace(/\n/g,' / ').slice(0,170)}`))}}
console.log(`\nMATERIÁLY ${tot.k}/${tot.n} = ${(tot.k/tot.n*100).toFixed(0)} %   SYLABY ${tot.s}/${tot.sn}`);await b.close()})()
