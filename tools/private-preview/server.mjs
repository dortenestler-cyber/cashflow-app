// Only for an owner-authenticated Codex HTTP Preview. No bank transport or application imports.
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const headers={
 'Cache-Control':'no-store, private',
 'Content-Type':'text/html; charset=utf-8',
 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; worker-src 'none'",
 'Referrer-Policy':'same-origin',
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
}
const cookieName='__Host-cfFixture'
const cookie=(sid,ttl)=>cookieName+'='+sid+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+ttl
const page=body=>`<!doctype html><html lang="de"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rückleitung testen</title><style>
body{margin:0;background:#101e19;color:#f7f8ef;font:17px/1.5 system-ui}
main{margin:10vh auto;padding:24px;max-width:440px}
section{border:1px solid #40584a;background:#1e3028;padding:22px;border-radius:22px}
small{color:#ffce89;font-weight:600;letter-spacing:.07em}
p{color:#c8d7cd}h1{font-size:1.6rem;line-height:1.2;overflow-wrap:anywhere}
button,a{display:block;box-sizing:border-box;width:100%;font:inherit;font-weight:600;border:none;border-radius:14px;background:#ffce89;color:#18231d;padding:13px;margin-top:12px;cursor:pointer;text-align:center;text-decoration:none}
button.cancel{background:transparent;color:#ffce89;border:1px solid #677b6f}
</style><main><small>CASHFLOW · SIMULATION</small><h1>Rückleitung testen</h1><section>${body}</section>
<p>Nur künstliche Testwerte. Keine Bankverbindung, keine Anmeldung bei einem Anbieter. Nach fünf Minuten verfällt der Test.</p></main></html>`
const form=(action,nonce,label)=>`<form method="post" action="/${action}"><input type="hidden" name="once" value="${nonce}"><button class="${action}">${label}</button></form>`
export function preview(host,clock=Date.now){
 if(!host||!/^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(host))throw Error('Missing verified preview host')
 const origin='https://'+host
 const sessions=new Map()
 const sweep=()=>{for(const [id,row] of sessions)if(row.until<=clock())sessions.delete(id)}
 const server=createServer({maxHeaderSize:16384,requestTimeout:10000,headersTimeout:10000},async(req,res)=>{
   const send=(status,body='',extra={})=>{res.writeHead(status,{...headers,...extra});res.end(body)}
   const fail=()=>send(403,page('Dieser Test ist ungültig oder abgelaufen.<a href="/">Neu beginnen</a>'),{'Referrer-Policy':'no-referrer'})
   try{
     sweep()
     if(req.headers.host!==host||req.url.length>512)return fail()
     const cookies=(req.headers.cookie||'').split(/;\s*/).filter(c=>c.startsWith(cookieName+'='))
     if(cookies.length>1)return fail()
     const id=cookies[0]?.slice(cookieName.length+1)
     const row=sessions.get(id)
     if(req.method==='GET'&&req.url==='/'){
       if(!row&&sessions.size>=128)return send(429)
       if(row)sessions.delete(id)
       const sid=randomUUID(),nonce=randomUUID()
       sessions.set(sid,{nonce,until:clock()+300000,stage:'ready'})
       return send(200,page('<b>Privater Funktionstest</b><p>Starte eine Testfreigabe. Anschließend kannst du die Rückleitung auslösen oder den Test widerrufen.</p>'+form('start',nonce,'Test starten')),{'Set-Cookie':cookie(sid,300)})
     }
     if(req.method==='GET'&&req.url==='/favicon.ico')return send(204)
     if(req.method==='GET'&&req.url==='/result'&&row?.stage==='done'){
       sessions.delete(id)
       return send(200,page('<b>Rückleitung erfolgreich</b><p>Testwert einmal verwendet und Sitzung beendet.</p><a href="/">Neuer Test</a>'),{'Set-Cookie':cookie('',0)})
     }
     if(req.method==='GET'&&req.url.startsWith('/simulation/return?')){
       if(!row||row.stage!=='issued'||req.url!==row.route)return fail()
       row.stage='done'
       delete row.route
       return send(303,'',{Location:'/result','Referrer-Policy':'no-referrer'})
     }
     if(req.method!=='POST'||!['/start','/cancel','/simulate'].includes(req.url))return send(404)
     if(!row||req.headers.origin!==origin||req.headers['content-type']!=='application/x-www-form-urlencoded')return fail()
     let body=''
     for await(const part of req){body+=part;if(body.length>64)return fail()}
     if(sessions.get(id)!==row||row.until<=clock()||body!=='once='+row.nonce)return fail()
     if(req.url==='/cancel'){
       sessions.delete(id)
       return send(200,page('<b>Test widerrufen</b><a href="/">Neuer Test</a>'),{'Set-Cookie':cookie('',0)})
     }
     if(req.url==='/start'&&row.stage==='ready'){
       row.stage='pending'
       row.nonce=randomUUID()
       row.route='/simulation/return?state=demo-'+randomUUID()+'&code=demo-'+randomUUID()
       return send(200,page('<b>Testfreigabe aktiv</b><p>Die Rückleitung bleibt auf dieser Seite.</p>'+form('simulate',row.nonce,'Rückleitung testen')+form('cancel',row.nonce,'Test widerrufen')))
     }
     if(req.url==='/simulate'&&row.stage==='pending'){
       row.stage='issued'
       return send(303,'',{Location:row.route,'Referrer-Policy':'no-referrer'})
     }
     return fail()
   }catch{return fail()}
 })
 const timer=setInterval(sweep,15000).unref()
 server.on('close',()=>{clearInterval(timer);sessions.clear()})
 server.on('clientError',(_,socket)=>socket.destroy())
 return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 preview(process.env.CODEX_PREVIEW_HOST).listen(3000,'0.0.0.0')
}
