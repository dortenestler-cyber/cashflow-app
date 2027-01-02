// Synthetic foreground preview. No fetch, persistence, ledger access or booking action.
const bankTest=(()=>{
 const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)
 const name=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
 function cents(s){
   if(typeof s!=='string'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(s))return null
   const [a,b='']=s.split('.')
   return Number(a)*100+Number(b.padEnd(2,'0'))
 }
 // An injected server-side transport must bind the account to one consent.
 async function read(get,account,from,to,signal){
   if(!date(from)||!date(to)||from>to||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(account))throw Error('input')
   const seen=new Set(),rows=[]
   let cursor
   do{
     signal.throwIfAborted()
     if(seen.size>=100||seen.has(cursor))throw Error('pagination')
     seen.add(cursor)
     const query={date_from:from,date_to:to}
     if(cursor)query.continuation_key=cursor
     const res=await get('/accounts/'+account+'/transactions',query,signal)
     signal.throwIfAborted()
     if(res.status!==200)throw Error(res.status===429?'limit':'unavailable')
     const data=await res.json()
     signal.throwIfAborted()
     if(!Array.isArray(data.transactions))throw Error('invalid')
     rows.push(...data.transactions)
     cursor=data.continuation_key
     if(cursor!=null&&(typeof cursor!=='string'||!cursor))throw Error('pagination')
   }while(cursor)
   return rows
 }
 // One complete snapshot for one account. Replace results, never append to an older scan.
 function reconcile(rows,expenses,from,to){
   if(!date(from)||!date(to)||from>to)throw Error('period')
   const groups=new Map(),output=[]
   for(const row of rows){
     const id=typeof row.entry_reference==='string'&&row.entry_reference.trim()?row.entry_reference:null
     const key=id||Symbol()
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push({id,reviewChange:row.reviewChange===true,status:row.status,day:row.transaction_date||row.booking_date,
       merchant:row.creditor?.name||'',amount:cents(row.transaction_amount?.amount),
       currency:row.transaction_amount?.currency,flow:row.credit_debit_indicator,
       mcc:row.merchant_category_code,kind:row.bank_transaction_code?.description})
   }
   for(const group of groups.values()){
     const booked=group.filter(r=>r.status==='BOOK')
     const r=booked[0]||group[0]
     const conflict=group.some(x=>x.reviewChange)||booked.some(b=>JSON.stringify(b)!==JSON.stringify(r))
     const cancelled=group.some(b=>['CNCL','RJCT'].includes(b.status))
     if(!conflict&&date(r.day)&&(r.day<from||r.day>to))continue
     let result='Prüfen'
     if(cancelled)result='Storniert oder abgelehnt'
     else if(conflict)result='Geändert · prüfen'
     else if(!booked.length)result=['PDNG','HOLD'].includes(r.status)?'Vorgemerkt':'Ungeklärt'
     else if(r.flow==='CRDT')result='Gutschrift'
     else if(r.currency!=='EUR')result='Währung prüfen'
     // Explicit synthetic allow-list only. No assumption about Revolut production codes.
     else if(r.kind!=='Card payment'||!['5411','5812','5942'].includes(r.mcc))result='Andere Umsatzart prüfen'
     else if(r.id&&r.flow==='DBIT'&&date(r.day)&&r.amount>0&&name(r.merchant)){
       const near=x=>x.amount===r.amount&&date(x.day)&&Math.abs(Date.parse(x.day)-Date.parse(r.day))<=3*86400000
       const candidates=expenses.filter(x=>x.type==='out'&&!x.ruOf&&x.currency==='EUR'&&near(x))
       const peers=[...groups.values()].filter(g=>g.some(x=>x.status==='BOOK'&&x.flow==='DBIT'&&x.currency==='EUR'&&near(x)))
       if(!candidates.length)result='Vorschlag'
       else if(peers.length===1&&candidates.length===1&&candidates[0].day===r.day&&name(candidates[0].merchant)===name(r.merchant))result='Passende Buchung'
       else result='Zuordnung prüfen'
     }
     output.push({...r,result})
   }
   return output
 }
 function fixture(id,merchant,amount,day='2026-12-31'){
   return {entry_reference:id,creditor:{name:merchant},transaction_amount:{currency:'EUR',amount},transaction_date:day,
     status:'BOOK',credit_debit_indicator:'DBIT',merchant_category_code:'5411',bank_transaction_code:{description:'Card payment'}}
 }
 const account='00000000-0000-4000-8000-000000000001'
 const a=fixture('a','Markt am Park','12.45'),b=fixture('b','Buchladen','8.20','2027-01-02'),c=fixture('c','Café Nord','4.50')
 async function demo(path,q){
   return {status:200,json:async()=>q.continuation_key?
     {transactions:[a,b,c]}:{transactions:[a,{...b,status:'PDNG'}],continuation_key:'second'}}
 }
 function compareJournal(rows,journal,from,to){
   const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'})
   return reconcile(rows,journal.map(x=>({day:fmt.format(x.t),amount:Math.round(x.a*100),
     currency:x.currency??'EUR',merchant:x.n,type:x.type,ruOf:x.ruOf})),from,to)
 }
 if(typeof window==='undefined')return {read,reconcile,compareJournal,fixture,account}
 let active=false,job,items=[],notice='',linked=false,unclear=false,choice='',decided=new Set()
 function reset(){
   job?.abort();job=null;active=false;items=[];notice='';linked=false;unclear=false;choice='';decided.clear()
 }
 const allowed=()=>setView==='bankTest'&&!document.hidden&&!window.SHOPM&&!$('lockRoot').innerHTML
 function view(){
   if(!allowed()){reset();return ''}
   const count=items.filter(x=>x.result==='Vorschlag'&&!decided.has(x.id)).length
   return '<div class="sec"><div class="sh">Revolut · Testmodus</div><div class="mmcard" style="padding:16px">'+
     '<p>Nur erfundene Umsätze. Kein Bankzugriff, keine Änderung deiner Buchungen. Beim Verlassen endet der Test.</p>'+
     (!active?'<button class="btn" id="bankStart">Test mit Beispieldaten starten</button>':
     '<button class="btn soft" id="bankStop">Test beenden</button><p>Beispielmonat 30.12.2026 – 28.01.2027</p>'+
     '<div role="status">'+esc(notice|| (job?'Prüfe …':count+' offene Vorschläge'))+'</div>'+
     (job?'':'<button class="btn soft" id="bankRun">Erneut abgleichen</button>'+
       '<button class="btn soft" id="bankApple">'+(linked?'Testbuchung entfernen':'Apple-Pay-Buchung simulieren')+'</button>')+
     '<button class="btn soft" id="bankAmb">Unklare Zuordnung simulieren</button>'+
     items.map((x,i)=>'<div class="cell plain"><div class="t"><b>'+esc(x.merchant)+' · '+eur(x.amount/100)+'</b><div class="s">'+esc(x.day)+' · '+(decided.has(x.id)?'Zurückgestellt':esc(x.result))+'</div></div>'+
       (x.result==='Zuordnung prüfen'?'<div class="s">Gleicher Betrag am Vortag. Gehört die Buchung dazu?</div><button class="btn soft" id="bankSame">Ja</button><button class="btn soft" id="bankExtra">Nein</button>':'')+
       (x.result==='Vorschlag'?'<button class="btn soft" data-bank-review="'+i+'">'+(decided.has(x.id)?'Zurück':'Später')+'</button>':'')+'</div>').join(''))+'</div></div>'
 }
 async function run(){
   job?.abort()
   const current=job=new AbortController()
   items=[];notice='';render()
   try{
     if(!navigator.onLine)throw Error('offline')
     const rows=await read(demo,account,'2026-12-26','2027-02-02',current.signal)
     if(current!==job||!allowed())return
     const expenses=[{t:Date.parse('2026-12-31T12:00Z'),a:4.50,n:'Café Nord',currency:'EUR',type:'out'}]
     if(unclear)expenses.push({...expenses[0],a:12.45,t:Date.parse('2026-12-30T12:00Z')})
     if(linked)expenses.push({...expenses[0],a:12.45,n:'Markt am Park'})
     items=compareJournal(rows,expenses,'2026-12-30','2027-01-28')
     for(const x of items)if(choice&&x.id==='a'&&x.result==='Zuordnung prüfen')x.result=choice
   }catch(e){
     if(current!==job)return
     notice=e.message==='offline'?'Offline. Bitte später erneut abgleichen.':'Abruf unvollständig. Bitte später erneut versuchen.'
   }finally{if(job===current){job=null;if(allowed())render();else reset()}}
 }
 document.addEventListener('click',e=>{
   if(!allowed())return
   const el=e.target.closest('button')
   if(!el)return
   if(el.id==='bankStart'){active=true;run();return}
   if(!active)return
   if(el.id==='bankStop'){reset();render()}
   if(el.id==='bankRun')run()
   if(el.id==='bankApple'||el.id==='bankAmb'){
     unclear=el.id==='bankAmb';linked=!unclear&&!linked;choice='';decided.clear();run()
   }
   if(el.id==='bankSame'||el.id==='bankExtra'){
     choice=el.id==='bankSame'?'Manuell zugeordnet':'Vorschlag';run()
   }
   if(el.dataset.bankReview){const id=items[+el.dataset.bankReview].id;decided.has(id)?decided.delete(id):decided.add(id);render()}
 })
 function leave(){if(active){reset();if(setView==='bankTest')render()}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
 window.addEventListener('pagehide',leave)
 return {view,reset}
})()
if(typeof module!=='undefined')module.exports=bankTest
