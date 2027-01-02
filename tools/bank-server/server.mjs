// Non-deployed, in-process server. No listener, external network or service-role key.
import {SignJWT,jwtVerify} from 'jose'
import {randomUUID,createHmac} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {profiles} from './adapters.mjs'
import bank from '../../js/09b-bank-test.js'

export const origin='https://cashflow.test.invalid'
export const callback='https://callback.test.invalid/return'
export const issuer='https://auth.test.invalid/auth/v1'
export const provider='https://enable.test.invalid'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const requireOk=x=>{if(!x)throw Error('denied')}
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'}
const reply=(value,status=200)=>Response.json(value,{status,headers})

async function bounded(message,limit,signal){
 const reader=message.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
 const cancel=()=>reader.cancel().catch(()=>{})
 signal.addEventListener('abort',cancel,{once:true})
 let total=0,text=''
 try{
   for(;;){
     const {done,value}=await reader.read()
     signal.throwIfAborted()
     if(done)return text+decoder.decode()
     total+=value.byteLength
     requireOk(total<=limit)
     text+=decoder.decode(value,{stream:true})
   }
 }finally{signal.removeEventListener('abort',cancel);cancel()}
}


// Called only by the trusted session issuer after fresh authentication, never by the API.
export function recoverAfterLogin(sessions,user,previous){
 const s=sessions.get(user.session_id)
 requireOk(s&&s===previous&&s.owner===user.sub)
 const replacement={...s,csrf:randomUUID()}
 sessions.set(user.session_id,replacement)
 return replacement.csrf
}

export async function memoryStore(){
 const db=new PGlite()
 await db.exec(await readFile(new URL('./owner.sql',import.meta.url),'utf8'))
 return {
  close:()=>db.close(),
  scoped:(user,fn)=>db.transaction(async tx=>{
   await tx.exec('set local role bank_worker')
   await tx.query("select set_config('bank.owner',$1,true),set_config('bank.sid',$2,true)",[user.sub,user.session_id])
   return fn(async(sql,args=[])=>(await tx.query(sql,args)).rows)
  })
 }
}

// Only the test harness supplies signing handles, active sessions and an in-memory provider.
// One active consent per test identity. Never accept account identifiers from the browser.
export function createMockServer({history,store,keys,transport,sessions,clock,attest,deadline=15000,profile='detailed'}){
 requireOk(provider.endsWith('.test.invalid')&&typeof attest==='function'&&history&&Object.hasOwn(profiles,profile))
 const adapter=profiles[profile]
 const now=()=>Math.floor(clock()/1000)
 // Provider only ever sees a keyed pseudonym, never the app's user id. Secret from the server secret store.
 requireOk(Buffer.isBuffer(keys.pseudonym)&&keys.pseudonym.length>=32)
 const pseudonym=sub=>createHmac('sha256',keys.pseudonym).update('psu-v1:'+sub).digest('hex')
 async function execute(user,body,live,signal){
 const json=async response=>JSON.parse(await bounded(response,512*1024,signal))
 async function call(method,path,body){
   signal.throwIfAborted()
   requireOk((method==='POST'&&['/auth','/sessions'].includes(path))||
    (['GET','DELETE'].includes(method)&&/^\/sessions\/[a-f0-9-]{36}$/.test(path))||
    (method==='GET'&&/^\/accounts\/[a-f0-9-]{36}\/transactions$/.test(path)))
   const key=keys.provider
   requireOk(uuid(key.id)&&key.privateKey?.algorithm?.modulusLength>=2048)
   const t=now()
   const token=await new SignJWT({}).setProtectedHeader({alg:'RS256',typ:'JWT',kid:key.id})
     .setIssuer('enablebanking.com').setAudience('api.enablebanking.com')
     .setIssuedAt(t).setExpirationTime(t+60).sign(key.privateKey)
   const url=new URL(path,provider)
   if(method==='GET')url.search=new URLSearchParams(body)
   signal.throwIfAborted()
   const res=await transport(new Request(url,{method,redirect:'error',cache:'no-store',
     headers:{authorization:'Bearer '+token,'content-type':'application/json'},
     body:method==='POST'?JSON.stringify(body):undefined,signal}))
   signal.throwIfAborted()
   requireOk(!res.redirected&&(!res.url||res.url===url.href))
   if(path.endsWith('/transactions')&&res.status===429)return res
   requireOk((res.ok||(method==='DELETE'&&res.status===404))&&!res.redirected)
   return res
 }

   const scoped=fn=>store.scoped(user,fn)
   const op=body.op
   requireOk(typeof op==='string'&&live())
   const fields={begin:['op','consent'],finish:['op','code','state'],read:['op'],status:['op'],revoke:['op','generation']}
   requireOk(Object.hasOwn(fields,op)&&Object.keys(body).every(k=>fields[op].includes(k)))
   // Remote deletion is retried by owner. Never remove a newer grant on retry.
   async function drain(){
     for(const {handle} of await scoped(q=>q('select handle from cleanup'))){
       await call('DELETE','/sessions/'+handle)
       await scoped(q=>q('delete from cleanup where handle=$1',[handle]))
     }
   }
   if(op==='status'){
     const [row]=await scoped(q=>q('select generation from bank_consent'))
     return {generation:row?.generation??null}
   }
   if(op==='revoke'){
     requireOk(body.generation===null||uuid(body.generation))
     await scoped(async q=>{
       const [row]=await q('delete from bank_consent where generation=$1 returning coalesce(provider_session,reserved) as provider_session',[body.generation])
       requireOk(row||!(await q('select generation from bank_consent')).length)
       if(row?.provider_session)await q('insert into cleanup values($1,$2) on conflict do nothing',[user.sub,row.provider_session])
     })
     await drain()
     return {connected:false}
   }
   if(op==='begin'){
     requireOk(body.consent===true)
     await drain()
     const state=randomUUID(),until=now()+900
     await scoped(async q=>{
       await q('delete from bank_consent where state is not null and not blocked')
       await q('insert into bank_consent(owner_id,sid,state,expires,bank_name,requested_until) values($1,$2,$3,$4,$5,$6)',
         [user.sub,user.session_id,state,now()+300,adapter.name,until])
     })
     const data=await json(await call('POST','/auth',{access:{balances:false,transactions:true,
       valid_until:new Date(until*1000).toISOString()},aspsp:{country:'DE',name:adapter.name},
       psu_type:'personal',psu_id:pseudonym(user.sub),state,redirect_url:callback}))
     requireOk(data.url===provider+'/consent/'+state&&live()&&uuid(data.authorization_id)&&/^[a-f0-9]{64}$/.test(data.psu_id_hash))
     const saved=await scoped(q=>q('update bank_consent set authorization_id=$1,psu_hash=$2 where state=$3 and not blocked returning sid',
       [data.authorization_id,data.psu_id_hash,state]))
     requireOk(saved.length===1)
     return {url:data.url}
   }
   if(op==='finish'){
     requireOk(uuid(body.state)&&uuid(body.code))
     const [grant]=await scoped(q=>q('update bank_consent set blocked=true where state=$1 and sid=$2 and expires>$3 and not blocked and authorization_id is not null and bank_name=$4 returning *',
       [body.state,user.session_id,now(),adapter.name]))
     requireOk(grant)
     // Isolated mock attestation only. No such assertion assumed on the live API.
     const proof=await attest(body.code)
     requireOk(proof?.state===body.state&&proof.owner===pseudonym(user.sub)&&proof.authorization_id===grant.authorization_id&&
       proof.psu_id_hash===grant.psu_hash&&typeof proof.hash==='string'&&proof.hash.trim()&&proof.hash.length<=256&&uuid(proof.account)&&uuid(proof.session))
     requireOk((await scoped(q=>q('update bank_consent set reserved=$1 where state=$2 and blocked returning sid',[proof.session,body.state]))).length===1)
     const data=await json(await call('POST','/sessions',{code:body.code}))
     requireOk(data.session_id===proof.session)
     const access=data.access,end=Math.floor(Date.parse(access?.valid_until)/1000)
     const hash=data.accounts?.[0]?.identification_hash
     // Compare only documented GET session fields. This does not authenticate the returned code.
     const session=await json(await call('GET','/sessions/'+data.session_id))
     const account=session.accounts_data?.[0]
     const verified=session.status==='AUTHORIZED'&&session.psu_type==='personal'&&
       session.aspsp?.name===adapter.name&&session.aspsp?.country==='DE'&&
       Array.isArray(session.accounts)&&session.accounts.length===1&&session.accounts[0]===proof.account&&
       Array.isArray(session.accounts_data)&&session.accounts_data.length===1&&
       account.uid===proof.account&&account.identification_hash===hash&&
       Date.parse(session.access?.valid_until)===Date.parse(access?.valid_until)
     const ok=verified&&typeof hash==='string'&&hash.length>0&&hash===proof.hash&&live()&&Array.isArray(data.accounts)&&data.accounts.length===1&&data.accounts[0].uid===proof.account&&
       data.aspsp?.country==='DE'&&data.aspsp.name===adapter.name&&data.psu_type==='personal'&&
       end>now()&&end<=grant.requested_until&&access.transactions===true&&access.balances===false&&
       Object.keys(access).every(k=>['valid_until','transactions','balances'].includes(k))
     const saved=await scoped(async q=>{
       if(ok&&(await q('update bank_consent set state=null,blocked=false,account_scope=$6,account_id=$1,provider_session=$2,expires=$3 where state=$4 and blocked and expires>$5 returning sid',
         [proof.account,proof.session,Math.min(end,now()+600),body.state,now(),history.account(history.scope(user.sub,adapter.name),hash)])).length)return true
       await q('insert into cleanup values($1,$2) on conflict do nothing',[user.sub,proof.session])
       await q('delete from bank_consent where state=$1',[body.state])
       return false
     })
     if(!saved){await drain();throw Error('denied')}
     return {connected:true}
   }
   const current=async()=> (await scoped(q=>q('select account_scope,account_id,provider_session from bank_consent where not blocked and state is null and expires>$1 and sid=$2 and bank_name=$3',[now(),user.session_id,adapter.name])))[0]
   const row=await current()
   requireOk(row)
   const valid=async()=>live()&&(await current())?.provider_session===row.provider_session
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(clock())
   const day=n=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10)
   const start=day(-34),end=day(0)
   let pages=0
   const rows=await bank.read(async(path,query)=>{
     requireOk(++pages<=4&&await valid()&&(query.continuation_key?.length??0)<=512)
     const scope=history.scope(user.sub,adapter.name)
     history.reserve(scope,now())
     const res=await call('GET',path,query)
     if(res.status===429){
       const delay=res.headers.get('retry-after')
       const seconds=delay&&/^\d{1,9}$/.test(delay)?Number(delay):Math.ceil(Date.parse(delay)/1000)-now()
       history.wait(scope,now()+Math.max(60,seconds||86400))
       throw Error('denied')
     }
     const message=await json(res)
     requireOk(Array.isArray(message.transactions)&&message.transactions.length<=500)
     return {status:200,json:async()=>message}
   },row.account_id,start,end,signal)
   requireOk(await valid())
   // Return only the small projection needed for a separate synthetic comparison.
   return {items:history.project(row.account_scope,adapter.project(rows,start,end))}
 }
 return async req=>{
   const signal=AbortSignal.any([req.signal,AbortSignal.timeout(deadline)])
   const run=async()=>{
   try{
     requireOk(req.method==='POST'&&req.url===origin+'/bank/api'&&req.headers.get('origin')===origin&&
      req.headers.get('content-type')==='application/json')
     const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
     requireOk(token&&token.length<4096)
     const {payload:user}=await jwtVerify(token,keys.app,{issuer,audience:'authenticated',algorithms:['ES256'],
       requiredClaims:['sub','session_id','iat','exp'],maxTokenAge:300,currentDate:new Date(clock())})
     const s=sessions.get(user.session_id)
     const live=()=>!signal.aborted&&s&&sessions.get(user.session_id)===s&&s.owner===user.sub&&s.expires>now()&&user.exp>now()
     requireOk(uuid(user.sub)&&uuid(user.session_id)&&user.role==='authenticated'&&live())
     const raw=await bounded(req,1024,signal)
     requireOk(raw.length<1024&&live()&&uuid(s.csrf)&&req.headers.get('x-csrf-token')===s.csrf)
     // One-use value delivered via trusted server session, never a browser URL.
     s.csrf=randomUUID()
     const next=s.csrf
     const value=await Promise.resolve().then(()=>execute(user,JSON.parse(raw),live,signal)).catch(()=>null)
     requireOk(live())
     const result=value?reply(value):reply({error:'denied'},403)
     result.headers.set('x-csrf-next',next)
     return result
   }catch{return reply({error:'denied'},403)}
   }
   if(signal.aborted)return reply({error:'denied'},403)
   return Promise.race([run(),new Promise(resolve=>signal.addEventListener('abort',()=>resolve(reply({error:'denied'},403)),{once:true}))])
 }
}
