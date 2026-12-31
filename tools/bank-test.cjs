const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const {read,reconcile,fixture,account}=require('../js/09b-bank-test')
let n=0
function eq(x,y){assert.deepEqual(x,y);n++}
function deny(f){assert.throws(f,/denied/);n++}
async function run(){
 const start='2026-12-30',end='2027-01-28',a=fixture('a','Markt','12.34'),b={...a,entry_reference:'b'}
 const status=(rows,local=[])=>reconcile(rows,local,start,end).map(x=>x.result)
 const paid={merchant:'Markt',type:'out',currency:'EUR',amount:1234,day:a.transaction_date}
 eq(status([a,b,a]),['Vorschlag','Vorschlag'])
 eq(status([a],[paid]),['Passende Buchung'])
 eq(status([a,b],[paid]),['Zuordnung prüfen','Zuordnung prüfen'])
 eq(status([a],[{...paid,type:'tr'},{...paid,ruOf:'x'}]),['Vorschlag'])
 eq(status([{...a,status:'PDNG'}]),['Vorgemerkt'])
 eq(status([{...a,status:'PDNG'},a]),['Vorschlag'])
 eq(status([a,{...a,status:'CNCL'}]),['Storniert oder abgelehnt'])
 eq(status([a,{...a,creditor:{name:'Anders'}}]),['Geändert · prüfen'])
 eq(status([{...a,entry_reference:null,transaction_id:'unstable'}]),['Prüfen'])
 eq(status([{...a,credit_debit_indicator:'CRDT'}]),['Gutschrift'])
 for(const description of ['Transfer','Top up','Robo Advisor','Round up'])eq(status([{...a,bank_transaction_code:{description}}]),['Andere Umsatzart prüfen'])
 eq(status([{...a,transaction_amount:{currency:'USD',amount:'2'}}]),['Währung prüfen'])
 eq(status([{...a,transaction_amount:{currency:'EUR',amount:'1.001'}}]),['Prüfen'])
 for(const [day,expected] of [['2026-12-29',0],[start,1],[end,1],['2027-01-29',0]])eq(status([{...a,transaction_date:day}]).length,expected)
 eq(status([{...a,transaction_date:start,booking_date:'2027-01-03'}],[paid]),['Zuordnung prüfen'])
 const ctrl=new AbortController(),load=(fn,signal=ctrl.signal)=>read(fn,account,start,end,signal)
 const page=(transactions,continuation_key)=>({status:200,json:async()=>({transactions,continuation_key})})
 const get=async(url,q)=>{
   eq(url,'/accounts/'+account+'/transactions')
   eq([q.date_from,q.date_to],[start,end])
   return q.continuation_key?page([a,b]):page([a],'next')
 }
 for(let i=0;i<2;i++)eq(status(await load(get)),['Vorschlag','Vorschlag'])
 let calls=0
 await assert.rejects(load(async()=>{calls++;return {status:429}}),/limit/);eq(calls,1)
 await assert.rejects(load(async()=>page([a],'loop')),/pagination/);n++
 await assert.rejects(load(async()=>{ctrl.abort();return page([a])}),/AbortError/);n++
 eq(status(await load(async()=>page([a]),new AbortController().signal)),['Vorschlag'])
 console.log('Reconciliation + transport',n)
 let now=0,seq=0
 const origin='https://test.invalid',request={session:'demo',method:'POST',origin,op:'transactions'}
 const guard=require('./bank-policy.cjs')({clock:()=>now,nonce:()=>String(++seq),origin,verify:key=>key==='demo'?{id:'A',expires:900000}:key==='other'?{id:'B',expires:900000}:null})
 const provider={account,expires:600000},begin=()=>guard.begin(request),finish=s=>guard.finish(request,s,provider)
 const expired=begin();now=300001;deny(()=>finish(expired))
 const state=begin();deny(()=>finish('wrong'));deny(()=>guard.finish({...request,session:'other'},state,provider))
 finish(state);deny(()=>finish(state));eq(guard.access(request),account)
 for(const change of [{session:null},{session:'invalid'},{session:'other'},{account:'other'},{method:'GET'},{origin:'https://other.invalid'},{op:'payments'},{op:'balances'}])deny(()=>guard.access({...request,...change}))
 const pending=begin()
 guard.access({...request,op:'revoke'});deny(()=>guard.access(request));deny(()=>finish(pending))
 finish(begin());now=600000;deny(()=>guard.access(request));now=900000;deny(begin)
 const src=require('fs').readFileSync(path.join(__dirname,'../js/09b-bank-test.js'),'utf8')
 eq(/fetch\s*\(|console\.|localStorage|sessionStorage|indexedDB|Authorization|PRIVATE KEY|\/payments/.test(src),false)
 console.log('Policy + static checks cumulative',n)
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',timezoneId:'Europe/Berlin'})
 const p=await c.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await c.route('**/*',r=>{const u=new URL(r.request().url());return u.origin==='http://localhost:8721'?r.fulfill({path:path.join(__dirname,'..',u.pathname)}):r.abort()})
 p.setDefaultTimeout(9000)
 await p.goto('http://localhost:8721/index.html')
 const initial=await p.evaluate(()=>{S.onb=true;$('sheetRoot').replaceChildren();$('modalRoot').replaceChildren();tab='more';setView=null;render();return JSON.stringify(S.exp)})
 const tap=s=>p.locator(s+':visible').first().tap()
 await tap('[data-set="g:data"]');await tap('[data-set="bankTest"]')
 eq(await p.locator('#bankRun').count(),0)
 await tap('#bankStart')
 const count=async()=>p.locator('[data-bank-review]').count()
 eq(await count(),2)
 await tap('#bankRun');eq(await count(),2)
 await tap('#bankApple');eq(await count(),1)
 await c.setOffline(true);await tap('#bankRun');eq(await count(),0)
 eq((await p.locator('#app').innerText()).includes('Offline'),true)
 await c.setOffline(false);await tap('#bankRun');eq(await count(),1)
 eq(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await tap('#bankAmb');eq(await count(),1)
 await tap('#bankExtra');eq(await count(),2)
 await tap('#bankAmb');await tap('#bankSame');eq(await count(),1)
 await tap('#bankStop');eq(await count(),0)
 await tap('#bankStart');await tap('#setBack');await tap('[data-set="bankTest"]')
 eq(await p.locator('#bankStart').count(),1)
 eq(await p.evaluate(()=>JSON.stringify(S.exp)),initial)
 eq(await p.evaluate(()=>JSON.stringify(localStorage).includes('Markt am Park')),false)
 // Render inert markup as plain merchant text in the isolated demo.
 await p.route('**/09b-bank-test.js*',route=>route.fulfill({
   contentType:'text/javascript',
   body:require('fs').readFileSync(path.join(__dirname,'../js/09b-bank-test.js'),'utf8').replace('Markt am Park','<b id="bankFixture">Test</b>')
 }))
 await p.reload()
 await p.evaluate(()=>{S.onb=true;$('sheetRoot').replaceChildren();$('modalRoot').replaceChildren();tab='more';setView='bankTest';render()})
 await tap('#bankStart')
 eq(await p.locator('#bankFixture').count(),0)
 eq((await p.locator('#app').innerText()).includes('<b id="bankFixture">Test</b>'),true)
 eq(errors,[])
 console.log('Bank checks passed',n)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
