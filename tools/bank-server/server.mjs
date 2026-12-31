// Non-deployed, in-process server. No listener, external network or service-role key.
import {SignJWT,jwtVerify} from 'jose'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {profiles} from './adapters.mjs'
import bank from '../../js/09b-bank-test.js'

export const origin='https://cashflow.test.invalid'
export const callback=origin+'/bank/callback'
export const issuer='https://auth.test.invalid/auth/v1'
export const provider='https://enable.test.invalid'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const requireOk=x=>{if(!x)throw Error('denied')}
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'}
const reply=(value,status=200)=>Response.json(value,{status,headers})

async function bounded(message,limit){
 const reader=message.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
 let total=0,text=''
 try{
   for(;;){
     const {done,value}=await reader.read()
     if(done)return text+decoder.decode()
     total+=value.byteLength
     requireOk(total<=limit)
     text+=decoder.decode(value,{stream:true})
   }
 }finally{await reader.cancel().catch(()=>{})}
}
const json=async response=>JSON.parse(await bounded(response,512*1024))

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
export function createServer({store,keys,transport,sessions,clock,profile='detailed'}){
 requireOk(Object.hasOwn(profiles,profile))
 const adapter=profiles[profile]
 const now=()=>Math.floor(clock()/1000)
 async function call(method,path,body){
   requireOk((method==='POST'&&['/auth','/sessions'].includes(path))||
    (method==='DELETE'&&/^\/sessions\/[a-f0-9-]{36}$/.test(path))||
    (method==='GET'&&/^\/accounts\/[a-f0-9-]{36}\/transactions$/.test(path)))
   const key=keys.provider
   requireOk(uuid(key.id)&&key.privateKey?.algorithm?.modulusLength>=2048)
   const t=now()
   const token=await new SignJWT({}).setProtectedHeader({alg:'RS256',typ:'JWT',kid:key.id})
     .setIssuer('enablebanking.com').setAudience('api.enablebanking.com')
     .setIssuedAt(t).setExpirationTime(t+60).sign(key.privateKey)
   const url=new URL(path,provider)
   if(method==='GET')url.search=new URLSearchParams(body)
   const res=await transport(new Request(url,{method,redirect:'error',cache:'no-store',
     headers:{authorization:'Bearer '+token,'content-type':'application/json'},
     body:method==='POST'?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)}))
   requireOk(res.ok&&!res.redirected)
   return res
 }
 async function execute(user,body,live){
   const scoped=fn=>store.scoped(user,fn)
   const op=body.op
   const fields={begin:['op','consent'],finish:['op','code','state'],read:['op'],revoke:['op']}
   requireOk(Object.hasOwn(fields,op)&&Object.keys(body).every(k=>fields[op].includes(k)))
   if(op==='begin'){
     requireOk(body.consent===true)
     const state=randomUUID(),expires=now()+300
     await scoped(async q=>{
       await q('delete from bank_consent where state is not null')
       await q('insert into bank_consent(owner_id,sid,state,expires) values($1,$2,$3,$4)',[user.sub,user.session_id,state,expires])
     })
     const data=await json(await call('POST','/auth',{access:{balances:false,transactions:true,
       valid_until:new Date((now()+900)*1000).toISOString()},aspsp:{country:'DE',name:adapter.name},
       psu_type:'personal',state,redirect_url:callback}))
     requireOk(data.url===provider+'/consent/'+state&&live())
     return {url:data.url}
   }
   if(op==='finish'){
     requireOk(uuid(body.state)&&uuid(body.code))
     // Consume once before exchanging. Reserve the row to fence a concurrent revoke.
     const marker=randomUUID()
     const claimed=await scoped(q=>q('update bank_consent set state=$1,blocked=true where state=$2 and expires>$3 and not blocked returning expires',[marker,body.state,now()]))
     requireOk(claimed.length===1)
     const data=await json(await call('POST','/sessions',{code:body.code}))
     requireOk(uuid(data.session_id))
     try{
       requireOk(live()&&data.accounts?.length===1&&uuid(data.accounts[0].uid))
       const end=Math.floor(Date.parse(data.access?.valid_until)/1000)
       requireOk(end>now()&&data.access.transactions===true&&data.access.balances===false)
       const saved=await scoped(q=>q('update bank_consent set state=null,blocked=false,account_id=$1,provider_session=$2,expires=$3 where state=$4 and expires>$5 returning owner_id',
        [data.accounts[0].uid,data.session_id,Math.min(end,now()+600),marker,now()]))
       requireOk(saved.length===1)
       return {connected:true}
     }catch{
       await call('DELETE','/sessions/'+data.session_id)
       throw Error('denied')
     }
   }
   if(op==='revoke'){
     const [row]=await scoped(async q=>{
       await q('delete from bank_consent where state is not null')
       return q('update bank_consent set blocked=true returning provider_session')
     })
     if(row){
       await call('DELETE','/sessions/'+row.provider_session)
       await scoped(q=>q('delete from bank_consent where provider_session=$1',[row.provider_session]))
     }
     return {connected:false}
   }
   const current=async()=> (await scoped(q=>q('select account_id,provider_session from bank_consent where not blocked and state is null and expires>$1',[now()])))[0]
   const row=await current()
   requireOk(row)
   const valid=async()=>live()&&(await current())?.provider_session===row.provider_session
   const day=n=>new Date(clock()+n*86400000).toISOString().slice(0,10)
   const start=day(-34),end=day(0)
   let pages=0
   const rows=await bank.read(async(path,query)=>{
     requireOk(++pages<=4&&await valid()&&(query.continuation_key?.length??0)<=512)
     const res=await call('GET',path,query)
     const message=await json(res)
     requireOk(Array.isArray(message.transactions)&&message.transactions.length<=500)
     return {status:200,json:async()=>message}
   },row.account_id,start,end,AbortSignal.timeout(15000))
   requireOk(await valid())
   // Return only the small projection needed for a separate synthetic comparison.
   return {items:adapter.project(rows,start,end)}
 }
 return async req=>{
   try{
     requireOk(req.method==='POST'&&req.url===origin+'/bank/api'&&req.headers.get('origin')===origin&&
      req.headers.get('content-type')==='application/json')
     const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
     requireOk(token&&token.length<4096)
     const {payload:user}=await jwtVerify(token,keys.app,{issuer,audience:'authenticated',algorithms:['ES256'],
       requiredClaims:['sub','session_id','iat','exp'],maxTokenAge:300,currentDate:new Date(clock())})
     const s=sessions.get(user.session_id)
     const live=()=>s&&sessions.get(user.session_id)===s&&s.owner===user.sub&&s.expires>now()&&user.exp>now()
     requireOk(uuid(user.sub)&&uuid(user.session_id)&&user.role==='authenticated'&&live())
     const raw=await bounded(req,1024)
     requireOk(raw.length<1024&&live()&&uuid(s.csrf)&&req.headers.get('x-csrf-token')===s.csrf)
     // One-use value delivered via trusted server session, never a browser URL.
     s.csrf=randomUUID()
     const value=await execute(user,JSON.parse(raw),live)
     requireOk(live())
     const result=reply(value)
     result.headers.set('x-csrf-next',s.csrf)
     return result
   }catch{return reply({error:'denied'},403)}
 }
}
