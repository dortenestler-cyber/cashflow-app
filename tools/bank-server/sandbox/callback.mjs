// Local-only callback receiver for the sandbox consent redirect. Binds to loopback, serves no app files,
// no service worker, no third-party content, and never logs the query string.
import http from 'node:http'
import https from 'node:https'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const page='<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Test</title><p>Sandbox-Test: Du kannst dieses Fenster schließen.'
const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer',
  'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff'}

// Pending states are registered by the backend before the redirect. A code is accepted once, for a known state only.
export function createCallback({port=8787,path='/bank/callback',ttl=300000,clock=Date.now,tls=null}={}){
  const pending=new Map(),received=new Map()
  const handler=(req,res)=>{
    const done=(status,body='')=>{res.writeHead(status,headers);res.end(body)}
    try{
      const url=new URL(req.url,'http://localhost')
      if(req.method!=='GET'||url.pathname!==path||req.headers.host!==`localhost:${port}`&&req.headers.host!==`127.0.0.1:${port}`)return done(404)
      const state=url.searchParams.get('state'),code=url.searchParams.get('code')
      const until=pending.get(state)
      if(!uuid(state)||!until||until<clock()||url.searchParams.has('error')||!code||code.length>512||[...url.searchParams.keys()].some(k=>!['state','code'].includes(k))){pending.delete(state);return done(400)}
      pending.delete(state)
      received.set(state,code)
      return done(200,page)
    }catch{return done(400)}
  }
  const server=tls?https.createServer({key:tls.key,cert:tls.cert,minVersion:'TLSv1.2'},handler):http.createServer(handler)
  return {
    expect:state=>{if(!uuid(state))throw Error('state');pending.set(state,clock()+ttl)},
    take:state=>{const c=received.get(state);received.delete(state);return c},
    listen:()=>new Promise((ok,bad)=>{server.once('error',bad);server.listen(port,'127.0.0.1',()=>ok(server.address().port))}),
    close:()=>new Promise(ok=>server.close(ok))
  }
}
