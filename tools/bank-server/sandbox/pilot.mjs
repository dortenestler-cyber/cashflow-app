// Local evidence collector. This file cannot exchange a code or request account data.
import http from 'node:http'
import {createHmac,randomUUID} from 'node:crypto'
import {SignJWT} from 'jose'
import {loadSandboxConfig} from './config.mjs'

const api='https://api.enablebanking.com'
const local='http://localhost:8787'
const redirect=local+'/bank/callback'
const start='https://tilisy-sandbox.enablebanking.com/ais/start'
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s)
const check=x=>{if(!x)throw Error('sandbox check failed')}
const safe={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff',
 'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}
async function json(response){
 check(response.status===200&&!response.redirected&&/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||''))
 const reader=response.body.getReader(),chunks=[]
 let size=0
 try{
   for(;;){
     const {done,value}=await reader.read()
     if(done)break
     size+=value.length
     check(size<=2*1024*1024)
     chunks.push(value)
   }
   return JSON.parse(Buffer.concat(chunks).toString('utf8'))
 }finally{reader.cancel().catch(()=>{})}
}

export async function prepare(env,send=fetch){
 check(env.BANK_PILOT==='MOCK_ONLY'&&env.BANK_REDIRECT_URL===redirect)
 const cfg=loadSandboxConfig(env)
 check(cfg.provider===api&&cfg.aspsp==='Mock ASPSP')
 const request=async(path,body)=>{
   check(body?path==='/auth':['/application','/aspsps?country=DE'].includes(path))
   const now=Math.floor(Date.now()/1000)
   const jwt=await new SignJWT({}).setProtectedHeader({alg:'RS256',typ:'JWT',kid:cfg.appId})
     .setIssuer('enablebanking.com').setAudience('api.enablebanking.com').setIssuedAt(now)
     .setExpirationTime(now+60).sign(cfg.privateKey)
   const url=api+path
   const response=await send(new Request(url,{method:body?'POST':'GET',redirect:'error',cache:'no-store',
     signal:AbortSignal.timeout(10000),headers:{authorization:'Bearer '+jwt,accept:'application/json',
       ...(body?{'content-type':'application/json'}:{})},body:body&&JSON.stringify(body)}))
   check(!response.url||response.url===url)
   return json(response)
 }
 const app=await request('/application')
 check(app.environment==='SANDBOX'&&app.active===true&&app.kid===cfg.appId&&
   Array.isArray(app.services)&&app.services.includes('AIS')&&Array.isArray(app.redirect_urls)&&
   app.redirect_urls.length===1&&app.redirect_urls[0]===redirect)
 const {aspsps}=await request('/aspsps?country=DE')
 check(Array.isArray(aspsps))
 const banks=aspsps.filter(b=>b.name===cfg.aspsp&&b.country==='DE')
 check(banks.length===1&&Array.isArray(banks[0].psu_types)&&banks[0].psu_types.includes('personal')&&
   Number.isInteger(banks[0].maximum_consent_validity)&&banks[0].maximum_consent_validity>=900)
 let used=false
 return async state=>{
   check(!used&&uuid(state))
   used=true
   const data=await request('/auth',{state,redirect_url:redirect,aspsp:{name:cfg.aspsp,country:'DE'},
     psu_type:'personal',psu_id:createHmac('sha256',cfg.pseudonym).update('mock-pilot-v1').digest('hex'),
     access:{transactions:true,balances:false,valid_until:new Date(Date.now()+900000).toISOString()}})
   // Strict subset of the documented start URL, never follow an arbitrary returned URL.
   check(uuid(data.authorization_id)&&typeof data.psu_id_hash==='string'&&/^[0-9a-f]{64}$/i.test(data.psu_id_hash)&&
     data.url===start+'?sessionid='+data.authorization_id)
   return data.url
 }
}

export function receiver(begin,clock=Date.now){
 const csrf=randomUUID(),cookie='cfMock='+randomUUID(),state=randomUUID()
 const expires=clock()+300000
 let phase='start',resolve
 const finished=new Promise(done=>{resolve=done})
 const server=http.createServer({maxHeaderSize:4096,requestTimeout:10000,headersTimeout:10000},async(req,res)=>{
   const done=(status,body='',headers={})=>{res.writeHead(status,{...safe,...headers});res.end(body)}
   try{
     if(req.headers.host!=='localhost:8787'||clock()>=expires||req.url.length>2048)return done(404)
     if(req.method==='GET'&&req.url==='/bank/start'&&phase==='start'){
       if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='none')return done(403)
       return done(200,'<form action="/bank/start" method="post"><input type="hidden" name="once" value="'+csrf+'"><button>Nur Mock ASPSP testen · 15 Minuten</button></form>',
         {'referrer-policy':'same-origin','set-cookie':cookie+'; Path=/bank/; HttpOnly; SameSite=Lax; Max-Age=300'})
     }
     const cookies=(req.headers.cookie||'').split(/; */).filter(c=>c.startsWith('cfMock='))
     if(cookies.length!==1||cookies[0]!==cookie)return done(403)
     if(req.method==='POST'&&req.url==='/bank/start'&&phase==='start'){
       if(req.headers.origin!==local||req.headers['content-type']!=='application/x-www-form-urlencoded'||
          req.headers['content-length']!=='41')return done(403)
       let body=''
       for await(const chunk of req)body+=chunk
       if(phase!=='start'||body!=='once='+csrf||clock()>=expires)return done(403)
       phase='starting'
       const location=await begin(state)
       check(clock()<expires&&location.startsWith(start+'?sessionid=')&&uuid(location.slice(start.length+11)))
       phase='waiting'
       return done(200,'<a rel="noreferrer" href="'+location+'">Mock ASPSP im Sandbox-Portal öffnen</a>')
     }
     if(req.method==='GET'&&req.url.startsWith('/bank/callback?')&&phase==='waiting'){
       const params=new URL(req.url,local).searchParams
       if(req.url.includes('#')||params.size!==2||params.get('state')!==state||
          !/^[!-~]{1,512}$/.test(params.get('code')||''))return done(400)
       // Consume without forwarding, logging, storing or redeeming the code.
       phase='done'
       return done(303,'',{location:'/bank/result'})
     }
     if(req.method==='GET'&&req.url==='/bank/result'&&phase==='done'){
       phase='closed'
       res.once('finish',()=>resolve(true))
       return done(200,'Rückleitung geprüft. Keine Sitzung eröffnet. Code verworfen.',
         {'set-cookie':'cfMock=; Path=/bank/; HttpOnly; SameSite=Lax; Max-Age=0'})
     }
     return done(404)
   }catch{phase='closed';done(502);resolve(false)}
 })
 server.on('clientError',(_,socket)=>socket.destroy())
 return {
   listen:()=>new Promise((ok,bad)=>{server.once('error',bad);server.listen(8787,'127.0.0.1',ok)}),
   finished,close:()=>{server.close();server.closeIdleConnections()}
 }
}
