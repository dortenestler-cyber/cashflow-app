import {continuity} from './continuity.mjs'
import {generateKeyPair,SignJWT,jwtVerify} from 'jose'
import {randomUUID,randomBytes,createHmac} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import bank from "../../js/09b-bank-test.js"
import {recoverAfterLogin,createMockServer,memoryStore,issuer,origin,provider,callback} from './server.mjs'
import {profiles} from './adapters.mjs'
let count=0
function check(ok,label){assert.ok(ok,label);count++}
let t=Date.parse('2026-12-31T12:00Z')
const clock=()=>t,now=()=>t/1000
const store=await memoryStore(),sessions=new Map()
const app=await generateKeyPair('ES256'),other=await generateKeyPair('ES256')
const signing=async()=>({...await generateKeyPair('RS256',{modulusLength:2048}),id:randomUUID()})
const keys={app:app.publicKey,provider:await signing(),pseudonym:randomBytes(32)}
const psuOf=u=>createHmac('sha256',keys.pseudonym).update('psu-v1:'+u.sub).digest('hex')
const alice={sub:randomUUID(),session_id:randomUUID()},bob={sub:randomUUID(),session_id:randomUUID()}
const register=u=>sessions.set(u.session_id,{owner:u.sub,expires:now()+1800,csrf:randomUUID()})
register(alice);register(bob)
const mint=(u,key=app,exp=180)=>new SignJWT({...u,role:'authenticated'}).setProtectedHeader({alg:'ES256'})
 .setIssuedAt(now()).setIssuer(issuer).setAudience('authenticated').setExpirationTime(now()+exp).sign(key.privateKey)
const codes=new Map(),proofs=new Map(),handles=new Set(),accounts=new Map()
let sessionPatch={},lost=false,rate=false,stall=false,rotate=false,mode='',cancelled=false,wrong={}
const attest=code=>codes.get(code)
const sample={transaction_amount:{amount:'2.75',currency:'EUR'},booking_date:'2026-12-30'}
let scope,failDelete=false,wide=false,sparse=false,redirect=false,hold,requests=0,reads=0
async function transport(req){
 requests++
 const url=new URL(req.url)
 assert.equal(url.origin,provider)
 assert.equal(req.redirect,'error')
 const {payload,protectedHeader}=await jwtVerify(req.headers.get('authorization').slice(7),keys.provider.publicKey,
   {algorithms:['RS256'],issuer:'enablebanking.com',audience:'api.enablebanking.com',currentDate:new Date(t)})
 assert.equal(protectedHeader.kid,keys.provider.id)
 assert.equal(payload.exp-payload.iat,60)
 switch(req.method+' '+url.pathname){
   case 'POST /auth':{
     const b=await req.json()
     assert.equal(b.redirect_url,callback)
     assert.equal(b.aspsp.name,sparse?'Mock Sparse':'Mock Bank')
     assert.equal(b.psu_type,'personal')
     assert.match(b.psu_id,/^[a-f0-9]{64}$/)
     assert.ok(![alice,bob].some(u=>JSON.stringify(b).includes(u.sub)),'raw user id must not reach provider')
     scope=b.access
     if(rotate||!accounts.has(b.psu_id))accounts.set(b.psu_id,randomUUID())
     const proof={hash:b.psu_id,state:b.state,owner:b.psu_id,account:accounts.get(b.psu_id),session:randomUUID(),
       authorization_id:randomUUID(),psu_id_hash:createHmac('sha256','mock-hash').update(b.psu_id).digest('hex'),request:b}
     proofs.set(b.state,proof)
     return Response.json({authorization_id:proof.authorization_id,psu_id_hash:proof.psu_id_hash,url:(redirect?'https://other.invalid':provider)+'/consent/'+b.state})
   }
   case 'POST /sessions':{
     const {code}=await req.json()
     const proof=codes.get(code)
     assert.ok(codes.delete(code))
     handles.add(proof.session)
     if(lost)throw Error("simulated lost response")
     return Response.json({access:{...proof.request.access,balances:wide},session_id:proof.session,accounts:[{uid:proof.account,identification_hash:proof.hash}],aspsp:proof.request.aspsp,psu_type:'personal',...wrong})
   }
   case 'GET '+url.pathname.match(/^\/sessions\/[a-f0-9-]{36}$/)?.[0]:{
     const id=url.pathname.split('/').pop()
     const proof=[...proofs.values()].find(x=>x.session===id)
     assert.ok(proof&&handles.has(id))
     return Response.json({status:'AUTHORIZED',psu_type:'personal',aspsp:proof.request.aspsp,
       accounts:[proof.account],accounts_data:[{uid:proof.account,identification_hash:proof.hash}],
       access:{valid_until:proof.request.access.valid_until},...sessionPatch})
   }
   case 'GET /accounts/'+accounts.get(psuOf(alice))+'/transactions':{
     reads++
     if(rate)return new Response(null,{status:429,headers:{'Retry-After':'120'}})
     if(mode==='cont')return Response.json({transactions:[],continuation_key:'x'.repeat(513)})
     if(mode==='many')return Response.json({transactions:Array(501).fill(sample)})
     if(mode==='huge')return Response.json({transactions:[],pad:'x'.repeat(600*1024)})
     if(stall)return new Response(new ReadableStream({cancel(){cancelled=true}}))
     if(hold)await hold
     if(sparse)return Response.json({transactions:[sample,sample]})
     return Response.json({transactions:[{...sample,entry_reference:'x',status:'BOOK',credit_debit_indicator:'DBIT',
       creditor:{name:'Testladen'},note:'not-for-client',merchant_category_code:'5411',bank_transaction_code:{description:'Card payment'}}]})
   }
   case 'DELETE '+url.pathname:{
     const id=url.pathname.split('/').pop()
     assert.equal(url.pathname,'/sessions/'+id)
     return new Response(null,{status:failDelete?503:handles.delete(id)?204:404})
   }
   default:throw Error('unexpected route')
 }
}
const history=continuity(":memory:",Buffer.alloc(32,1))
const config={history,attest,store,keys,transport,sessions,clock}
assert.throws(()=>createMockServer({...config,attest:undefined}))
let server=createMockServer(config)
const begin={op:'begin',consent:true},read={op:'read'},revoke={op:'revoke'}
async function send(body,opts={}){
 const u=opts.user||alice
 if(body===revoke)body={...revoke,...await (await send({op:'status'},opts)).json()}
 const token=opts.token??await mint(u)
 const res=await server(new Request(origin+'/bank/api',{method:opts.method||'POST',headers:{
   'content-type':'application/json',origin:opts.origin??origin,authorization:'Bearer '+token,
   'x-csrf-token':opts.csrf??sessions.get(u.session_id).csrf},body:JSON.stringify(body)}))
 assert.match(res.headers.get('cache-control'),/no-store/)
 if(!res.ok)assert.deepEqual(await res.clone().json(),{error:'denied'})
 return res
}
async function deny(body,opts){check((await send(body,opts)).status===403,'expected rejection')}
async function start(user=alice){
 const r=await send(begin,{user})
 assert.equal(r.status,200)
 const state=(await r.json()).url.split('/').pop(),code=randomUUID()
 codes.set(code,proofs.get(state))
 return {op:'finish',state,code}
}
async function connect(){check((await send(await start())).ok,'consent')}
try{
 for(const opts of [{token:''},{token:await mint(alice,other)},{token:await mint(alice,app,-1)},
   {token:await mint(alice,app,900),origin:'https://other.invalid'},{method:'PUT'},{csrf:'invalid'}])await deny(begin,opts)
 for(const body of [{op:'begin'},{...begin,redirect_url:'https://other.invalid'},{op:'payments'},{op:'balances'},read])await deny(body)
 check(requests===0,'no provider request before consent')
 redirect=true;await deny(begin);redirect=false
 const expired=await start()
 const outdated=await (await send({op:'status'})).json()
 t+=301000;await deny(expired)
 const second={...alice,session_id:randomUUID()}
 register(second)
 const foreign=await start(bob),local=await start()
 await deny({...local,code:foreign.code})
 await send(revoke)
 check((await send(foreign,{user:bob})).ok,'other consent intact')
 await send(revoke,{user:bob})
 for(const [field,value] of [['authorization_id',randomUUID()],['psu_id_hash',randomUUID()],['owner',randomUUID()],['owner',alice.sub],['owner',psuOf(bob)],['state',randomUUID()],['session','not-a-uuid']]){
   const candidate=await start()
   codes.get(candidate.code)[field]=value
   await deny(candidate)
   await send(revoke)
 }
 lost=true;await deny(await start());lost=false
 check(handles.size===1,'lost exchange')
 check((await send(revoke,{user:second})).ok&&!handles.size,'reserved handle cleanup')
 for(const patch of [{accounts:[randomUUID()]},{accounts_data:[]},{status:'EXPIRED'},{access:{}},{psu_type:'business'}]){
   sessionPatch=patch
   await deny(await start())
   check(!handles.size,'inconsistent session removed')
 }
 sessionPatch={}
 const grant=await start()
 await deny({...revoke,...outdated},{user:second})
 check(scope.transactions===true&&scope.balances===false&&Object.keys(scope).length===3,'minimal consent')
 await deny({...grant,state:randomUUID()})
 await deny(grant,{user:bob})
 check((await send(grant)).ok,'exchange')
 await deny(grant)
 await deny(read,{user:bob});await deny({...read,account_id:randomUUID()})
 const visible=u=>store.scoped(u,q=>q('select * from bank_consent'))
 check((await visible(bob)).length===0,'RLS owner')
 await deny(read,{user:second})
 await assert.rejects(store.scoped(bob,q=>q('insert into bank_consent(owner_id,sid,state,expires) values($1,$2,$3,1)',[alice.sub,bob.session_id,randomUUID()])),/row-level security/)
 count++
 await deny({...read,extra:'x'.repeat(1024)})
 const csrf=sessions.get(alice.session_id).csrf
 const res=await send(read,{csrf})
 check(res.ok&&res.headers.get('x-csrf-next')!==csrf,'read and rotate')
 const data=await res.json()
 const journal=[{id:'demo',n:'Testladen',t:Date.parse('2026-12-29T23:01Z'),type:'out',a:2.75}]
 const compare=entries=>bank.compareJournal(data.items,entries,'2026-12-30','2027-01-28')[0]
 check(compare(journal).result==='Passende Buchung'&&compare(journal).id.length===64&&compare(journal).id!=='x','local journal and reference')
 check(compare([{...journal[0],ruOf:'parent'}]).result==='Vorschlag','roundup excluded')
 check(compare([{...journal[0],currency:'USD'}]).result==='Vorschlag','currency')
 check(!JSON.stringify(data).includes('not-for-client'),'projection')
 const stale=sessions.get(alice.session_id)
 const renewed=recoverAfterLogin(sessions,alice,stale)
 await deny(read,{csrf:res.headers.get('x-csrf-next')})
 assert.throws(()=>recoverAfterLogin(sessions,alice,stale))
 check((await send({op:'invalid'},{csrf:renewed})).headers.has('x-csrf-next'),'csrf after error')
 await deny(read,{csrf})
 check(reads===1,'no repeated read')
 check(!JSON.stringify(await visible(alice)).includes('Testladen'),'no ledger persistence')
 keys.provider=await signing()
 check((await send(read)).ok,'rotated provider key')
 const old=await mint(alice);keys.app=other.publicKey;await deny(read,{token:old});keys.app=app.publicKey
 let resume
 hold=new Promise(resolve=>{resume=resolve})
 const outstanding=send(read)
 for(let i=0;i<100&&reads<3;i++)await new Promise(r=>setTimeout(r,10))
 assert.equal(reads,3)
 failDelete=true;await deny(revoke);resume()
 check(!(await outstanding).ok,'discard delayed data')
 await deny(read);failDelete=false
 check((await send(revoke,{user:second})).ok&&!handles.size,'second device retry deletion')
 await connect()
 rate=true;await deny(read);rate=false
 await deny(read);check(reads===4,'backoff')
 t+=121000
 await deny(read);check(reads===4,'rolling quota survives reauth')
 await send(revoke)
 // Real providers may issue a new account id per session. Quota must not reset with it.
 rotate=true;await connect();rotate=false
 await deny(read);check(reads===4,'quota survives new provider account id')
 await send(revoke)
 for(const mismatch of [{aspsp:{name:'Mock Bank',country:'FR'}},{aspsp:{name:'Other',country:'DE'}},{psu_type:'business'},{accounts:[{uid:randomUUID()}]}]){
   wrong=mismatch;failDelete=true;await deny(await start());failDelete=false;wrong={}
   check((await send(revoke)).ok&&!handles.size,'retry cleanup after rejected finish')
 }
 t+=86400000;register(alice);register(second)
 await connect()
 stall=true;server=createMockServer({...config,deadline:150})
 const timer=setTimeout(()=>{},500)
 await deny(read);clearTimeout(timer)
 check(cancelled,'body cancelled on global deadline')
 stall=false;server=createMockServer(config)
 for(const m of ['cont','many','huge']){
   mode=m
   const before=reads
   await deny(read)
   check(reads===before+1,'bounds test reached transport')
 }
 mode=''
 check(reads>=4,'provider response bounds enforced')
 await send(revoke)
 await deny(read)
 wide=true;await deny(await start());wide=false
 await connect();t+=601000;await deny(read);await send(revoke)
 // Lost device: old session gone, owner signs in again and can still revoke the provider grant.
 t=Date.parse('2026-12-31T12:00Z');register(alice)
 await connect()
 check(handles.size===1,'grant active before device loss')
 const fresh={...alice,session_id:randomUUID()}
 register(fresh);sessions.delete(alice.session_id)
 await deny(read,{user:alice,csrf:randomUUID(),token:await mint(alice)})
 await deny(read,{user:fresh})
 check((await send(revoke,{user:fresh})).ok&&!handles.size,'revoke after device loss from new session')
 assert.throws(()=>createMockServer({...config,keys:{...keys,pseudonym:Buffer.alloc(8)}}));count++
 register(alice)
 t=Date.parse('2026-12-31T12:00Z')
 sparse=true;server=createMockServer({...config,profile:'sparse'})
 await connect()
 const limited=await (await send(read)).json()
 check(limited.items.length===2&&limited.items.every(x=>x.result==='Manuell prüfen'&&!('merchant' in x)),'two sparse rows')
 assert.deepEqual(profiles.sparse.project([sample],'2026-12-31','2027-01-01'),[]);count++
 const replay=await mint(alice)
 sessions.get(alice.session_id).expires=now()
 await deny(read,{token:replay})
 for(const file of ['server.mjs','adapters.mjs','../../js/09b-bank-test.js']){
   const code=await readFile(new URL(file,import.meta.url),'utf8')
   check(!/console\.|fetch\s*\(|BEGIN .*PRIVATE KEY|localStorage|sessionStorage|indexedDB|\/payments/.test(code),'static data handling')
 }
 const shell=await readFile(new URL('../../index.html',import.meta.url),'utf8')
 check(!shell.includes('bank-server')&&!shell.includes('bank-policy')&&!shell.includes('jose'),'backend excluded')
 const scanned=new Set()
 for(const [,file] of shell.matchAll(/<script src="(js\/[^"?]+)[^"]*"/g)){
   const code=await readFile(new URL('../../'+file,import.meta.url),'utf8')
   assert.doesNotMatch(code,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[A-Za-z0-9_-]{20,}|github_pat_[A-Za-z0-9_]{30,}/)
   scanned.add(file)
 }
 check(scanned.has('js/09b-bank-test.js')&&scanned.size>10,'bundle pattern check')
 console.log('Bank server checks passed:',count)
}finally{history.close();await store.close()}
