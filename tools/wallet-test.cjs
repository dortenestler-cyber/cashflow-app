// Local iPhone-sized browser, generated push handler and in-memory Inbox.
// All HTTP requests stay in Playwright or in the in-process handler.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const vm=require('node:vm'),path=require('node:path')
const {webcrypto}=require('node:crypto')
let checks=0
function eq(actual,expected,name){assert.deepEqual(actual,expected,name);checks++}
const rows=[],notices=[],calls=[]
let handler
function install(source){
 const sb={auth:{getUser:async()=>({data:{user:{id:'demo'}}})},from(table){
   let status,ids,patch
   const q={
     select(){return q},eq(k,v){if(k==='status')status=v;return q},
     gte(){return q},order(){return q},limit(){return q},
     in(k,v){ids=v;return q},update(v){patch=v;return q},
     single:async()=>({data:{vapid_public:'dummy'}}),
     maybeSingle:async()=>({data:table==='siri_keys'?{user_id:'demo'}:{data:{opt:{p:true,a:true}}}}),
     insert:async x=>{assert.equal(table,'inbox');rows.push({...x,status:'offen',id:rows.length+1,created_at:'2026-12-31T09:00:00Z'});return {}},
     then(resolve){
       if(table==='push_subs')return resolve({data:[{sub:{}}]})
       assert.equal(table,'inbox')
       const data=rows.filter(x=>(!status||status===x.status)&&(!ids||ids.includes(x.id)))
       if(patch)data.forEach(x=>Object.assign(x,patch))
       resolve({data,count:data.length})
     }
   };return q
 }}
 vm.runInNewContext(source.replace(/^import .*$/gm,''),{
   Deno:{env:{get:()=>''},serve:f=>{handler=f}},createClient:()=>sb,
   webpush:{setVapidDetails(){},sendNotification:async(_,m)=>notices.push(JSON.parse(m))},
   Request,Response,URL,TextEncoder,crypto:webcrypto
 })
}
;(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const c=await b.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',userAgent:'Mozilla/5.0 (iPhone)',viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const p=await c.newPage(),errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 await c.route('**/*',r=>{const u=new URL(r.request().url());return u.origin==='http://localhost:8721'?r.fulfill({path:path.join(__dirname,'..',u.pathname)}):r.abort()})
 await p.clock.install({time:new Date('2026-12-31T12:00:00+01:00')})
 await p.goto('http://localhost:8721/index.html')
 await p.clock.fastForward(5000)
 install(await p.evaluate(()=>PUSH_FN))
 let fail=false
 await p.exposeFunction('fakeInbox',async body=>{
   const op=JSON.parse(body).op;calls.push(op)
   if(fail&&op==='inbox')throw Error('offline fixture')
   const r=await handler(new Request('https://test.invalid/functions/v1/push',{method:'POST',body}))
   return {ok:r.ok,data:await r.json()}
 })
 const url=await p.evaluate(()=>{
   S.onb=true;S.exp=[];S.rec=[];S.ru={on:false};S.start=30;S.startLW=S.startSal=false
   S.catRules={[bKey('Studio 24')]:{c:'Testkategorie',b:BUDG[0]}}
   $('sheetRoot').replaceChildren();$('modalRoot').replaceChildren()
   SY={url:'https://test.invalid',key:'demo',refresh:'demo',uid:'demo'}
   syFetch=async(url,opt)=>{if(url!=='/functions/v1/push')throw Error('offline');const r=await fakeInbox(opt.body);return {ok:r.ok,json:async()=>r.data}}
   siriSet({k:'synthetic-wallet-test'});localStorage.setItem('cfPayV','11')
   tab='more';setView='siri';siriSel='4';render()
   const address=$('siP').textContent,key=$('siPk').textContent;siriSel='';render();return {address,key}
 })
 /* v862: Wallet-Vorlage sendet den Schlüssel im POST-Body, nicht in der Adresse */
 const mkReq=text=>new Request(url.address,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'siri',k:url.key,txt:text})})
 eq(url.address.includes(url.key)||url.address.includes('?'),false,'Schlüssel nicht in der Adresse')
 const pay=async text=>{const r=await handler(mkReq(text));eq(r.status,200,'Shortcut response')}
 const text='Apple Pay Studio 24 12,34 € · Karte: Visa 1234 · 30.12.2026, 18:55'
 await pay(text)
 eq(rows[0].txt,text,'WebHook stores text')
 eq(notices[0]?.title.replace(/\s/g,' '),'Studio 24 12,34 €','Push amount')
 await c.setOffline(true)
 await p.evaluate(()=>siriPull())
 eq(calls.filter(x=>x!=='siri_keys').length,0,'offline')/* v861: die Schlüsselübersicht fragt einmal beim Öffnen nach siri_keys */
 eq(await p.locator('#inboxStatus').textContent().then(x=>x.includes('Offline')),true,'visible offline notice')
 await c.setOffline(false)
 await p.waitForFunction(()=>AQ.msgs.at(-1)?.ad?.recs?.length===1)
 await p.clock.fastForward(4000)
 const current=()=>p.evaluate(()=>AQ.msgs.at(-1).ad.recs)
 const [r]=await current()
 eq([r.a,r.n,r.card,r.dt,r.c],[12.34,'Studio 24','Visa 1234','2026-12-30','Testkategorie'],'proposal')
 eq(r.b,await p.evaluate(()=>BUDG[0]),'learned budget')
 eq(await p.evaluate(()=>payQOpen().length),1,'no copy from chat rescue')
 const tap=name=>p.getByRole('button',{name,exact:true}).last().tap({timeout:6000})
 await tap('Bearbeiten')
 eq(rows[0].status,'offen','edit does not consume')
 await p.locator('#cancel').tap({timeout:5000})
 eq(await p.evaluate(()=>[S.exp.length,payQOpen().length]),[0,1],'cancel')
 await p.evaluate(()=>siriPull(true))
 await tap('Bearbeiten');await p.locator('#ok').tap({timeout:5000})
 await p.waitForFunction(()=>payQOpen().length===0)
 eq(await p.evaluate(()=>[S.exp.length,S.exp[0].a,inP(S.exp[0],period(0))]),[1,12.34,true],'save once and period')
 eq(rows[0].status,'gebucht','acknowledged')
 await pay(text);await pay(text)
 fail=true
 await p.evaluate(()=>siriPull())
 eq(await p.evaluate(()=>inboxNotice.includes('fehlgeschlagen')),true,'transport failure visible')
 fail=false;await p.clock.fastForward(5500)
 await p.waitForFunction(()=>AQ.msgs.at(-1)?.ad?.recs?.length===2)
 eq((await current()).length,2,'same merchant/amount with separate IDs')
 await tap('Alle 2 buchen')
 await p.evaluate(()=>siriPull(true))
 eq(await p.evaluate(()=>[S.exp.length,payQOpen().length]),[3,0],'repeat pull')
 eq(await p.evaluate(()=>inboxNotice.includes('Keine offene')),true,'successful empty result')
 eq(await p.evaluate(()=>['12,34 € Studio 24','Laden 1.234,56 EUR','Laden'].map(x=>clipPay('Apple Pay '+x+' · Karte: Visa 1234 · 31.12.2026, 11:30')?.a||null)),[12.34,1234.56,null],'amount and metadata')
 await p.evaluate(()=>{setView='siri';tab='more';render()})
 await p.locator('#payLogBtn').tap({timeout:5000})
 await p.waitForFunction(()=>PAYLOG?.items.length===3)
 eq(await p.evaluate(()=>PAYLOG.items.map(x=>x.status)),['gebucht','gebucht','gebucht'],'protocol')
 await pay('Studio 24 8,90 € · Karte: Test 1234 · 29.12.2026, 19:45')
 await p.locator('#siriChkNow').tap({timeout:5000})
 await p.waitForFunction(()=>AQ.msgs.at(-1)?.ad?.recs?.[0]?.a===8.9)
 eq(await p.evaluate(()=>inP(AQ.msgs.at(-1).ad.recs[0],period(-1))),true,'previous period via Karte marker')
 eq(await p.evaluate(()=>payQOpen().length),1,'manual pull')
 await tap('Verwerfen')
 await p.waitForFunction(()=>payQOpen().length===0)
 eq(rows.at(-1).status,'verworfen','explicit discard')
 await pay(text)
 await p.evaluate(()=>{window.SHOPM=false;setView=null;tab='dash';render()})
 await c.setOffline(true);await p.evaluate(()=>siriPull())
 const before=calls.length
 await p.evaluate(()=>{window.SHOPM=true})
 await c.setOffline(false);await p.clock.fastForward(100)
 eq(calls.length,before,'no retry in PIN-free mode')
 await p.evaluate(()=>{window.SHOPM=false})
 await p.evaluate(()=>siriPull(true))
 eq(await p.evaluate(()=>payQOpen().length),1,'still pending')
 fail=true;await p.evaluate(()=>siriPull(true))
 eq(await p.evaluate(()=>payQOpen().length),1,'keep cached pending on error')
 fail=false
 const limit=await handler(mkReq(''))
 eq((await limit.text()).includes('nichts verstanden'),true,'empty shortcut text cannot create payment')
 eq(rows.length,5,'no extra row')
 while(rows.filter(r=>r.status==='offen').length<200)rows.push({id:1000+rows.length,status:'offen',txt:'Test'})
 const full=await handler(mkReq(text))
 eq((await full.text()).includes('voll'),true,'inbox capacity returned to shortcut')
 eq(errs,[],'browser')
 console.log('Wallet:',checks,'checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
