const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
let tests=0,failed=0
function check(name,actual,expected){
 const ok=JSON.stringify(actual)===JSON.stringify(expected)
 tests++;if(!ok)failed++
 console.log(ok?'OK':'FAIL',name,JSON.stringify(actual),ok?'':'expected '+JSON.stringify(expected))
}
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 for(const width of [390,1366]){
 const c=await browser.newContext({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,locale:'de-DE',timezoneId:'Europe/Berlin',serviceWorkers:'block'})
 const p=await c.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await c.route('**/*',r=>{
 const u=new URL(r.request().url())
 return u.origin==='http://localhost:8721'?r.fulfill({path:root+u.pathname}):r.abort()
 })
 p.setDefaultTimeout(12000)
 p.setDefaultNavigationTimeout(60000)
 await p.clock.setFixedTime(new Date('2026-12-31T12:00:00+01:00'))
 await p.goto('http://localhost:8721/index.html')
 await p.evaluate(()=>{S.onb=true;S.start=1;S.startLW=S.startSal=false;S.exp=[];S.rec=[];$('sheetRoot').replaceChildren();$('modalRoot').replaceChildren();tab='dash';setView=null;render()})
 if(width===390){
 const vals=await p.evaluate(()=>{
 const b=BUDG[0],z=BUDG[1],t=Date.now()-1000,base=calc(b).rest
 S.exp=[{type:'out',a:33.33},{type:'in',a:2.15},{type:'tr',a:10,to:z},{type:'tr',b:z,a:4,to:b},{type:'out',a:12,t:Date.now()+60000}].map((x,i)=>({id:'t'+i,t,b,...x}))
 const k=calc(b),result=[Math.round((k.rest-base)*100),k.list.length,Math.round(posVal({qty:1.25,price:12.4})*100),parseCSV('A;B\r\n"X;Y";"1,23"').rows[1]]
 const orig=structuredClone(S),L=structuredClone(S),R=structuredClone(S)
 L.exp.push({id:'L',t,b,type:'out',a:1});R.exp.push({id:'R',t,b,type:'out',a:2})
 L.shop={items:[{id:'x',q:1,done:true}]};R.shop={items:[{id:'x',q:3,done:false}]};orig.shop={items:[{id:'x',q:1,done:false}]}
 L._m=2;R._m=3
 const merged=syMerge(L,R,syBase(orig))
 result.push(merged.exp.length,merged.shop.items[0])
 S.startSal=true;S.start=25;S.salWait=7;S.exp=[];MSC=null
 const date=d=>[d.getMonth()+1,d.getDate()]
 result.push(date(mStart(2026,10)))
 S.exp=[{type:'in',a:500,n:'Gehalt',t:+new Date(2026,11,29,12)}];MSC=null
 result.push(date(mStart(2026,11)))
 S.exp[0].t=+new Date(2026,10,1,12);MSC=null
 result.push(date(mStart(2026,9)))
 S.exp=[];S.start=1;S.startSal=false;MSC=null;render();return result
 })
 ;['Budget netto Cent','Ist-Zeilen','Depot Cent','CSV','zwei Geräte Buchungen','gleichzeitige Liste','Gehalt fehlt nach Frist','Gehalt spät','Gehalt Fristende Winterzeit'].forEach((n,i)=>check(n,vals[i],[-3718,4,1550,['X;Y','1,23'],7,{id:'x',q:3,done:true},[11,25],[12,29],[11,1]][i]))
 const extra=await p.evaluate(()=>{
 const b=BUDG[0],t=Date.now()-1000
 S.exp=[{id:'i',type:'out',n:'Musterkredit',c:'Test',a:60,b,t},{id:'j',type:'out',n:'Plan',c:'Test',a:7.11,b,t:t+60000}]
 const d=debtInfo({n:'Musterkredit',match:'Musterkredit',total:600,start:'2026-12-01',rate:60})
 const m=monthEndLeft(),r=reportData([b])
 const brief=briefData(),a=brief.acc.find(x=>x.n===(SHORT[b]||b))
 const data=[d.rest,Math.round((m.end-m.now)*100),r.out,a?.v===Math.round(calc(b).rest),pnHint('verm'),[ymd(period(0).s.getTime()),ymd(period(0).e.getTime())]]
 const before=calc(b).rest
 S.exp.push({id:'n',type:'out',b,t,a:10000})
 data.push(Math.round((calc(b).rest-before)*100))
 S.exp=[];render();return data
 })
 ;['Kredit','Prognose Cent','Rückblick Ist','Briefing vs Budget','Penny verborgen','Jahreswechsel','Überziehung Cent'].forEach((n,i)=>check(n,extra[i],[540,-711,60,true,'',['2026-12-01','2027-01-01'],-1000000][i]))
 }
 const tap=async s=>p.locator(s).first()[width===390?'tap':'click']()
 const amounts=()=>p.evaluate(()=>S.exp.map(x=>x.a))
 await tap('#tbNew:visible,#tbPlus:visible')
 const enter=async digits=>{
 if(!await p.locator('.bk-pad').isVisible())await tap('#bkAmt')
 for(const d of digits)await tap('.bk-pad [data-k="'+d+'"]')
 if(!await p.evaluate(()=>!!E.c))await tap('#sheetRoot [data-c]:visible')
 await tap('#ok')
 }
 await enter('0');check(width+' Nullbetrag blockiert',await p.evaluate(()=>S.exp.length===0&&!!$('eerr')?.textContent),true);await tap('.bk-pad [data-k=AC]')
 await enter('12,34')
 check(width+' neu',await amounts(),[12.34])
 await tap('#tabbar [data-t=list]')
 await tap('[data-id]')
 await enter(['AC','9',',','9','9'])
 check(width+' geändert',await amounts(),[9.99])
 await p.evaluate(()=>saveNow());await p.reload()
 check(width+' reload',await amounts(),[9.99])
 await tap('#tabbar [data-t=list]');await tap('[data-id]');await tap('#delE')
 check(width+' gelöscht',await amounts(),[])
 check(width+' Fehler',errors,[])
 await c.close()
 }
 }finally{await browser.close()}
 console.log({tests,failed});if(failed)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
