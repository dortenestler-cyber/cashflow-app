// Local-only callback receiver for the sandbox consent redirect. Binds to loopback, serves no app files,
// no service worker, no third-party content, and never logs the query string.
import {createHash} from "node:crypto"
import http from 'node:http'
import https from 'node:https'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x)
const page='<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Test</title><p>Sandbox-Test: Du kannst dieses Fenster schließen.'
const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer',
  'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff'}

// Pending states are registered by the backend before the redirect. A code is accepted once, for a known state only.
export function createCallback({port=8787,host='127.0.0.1',ttl=300000,clock=Date.now,tls=null}={}){
  if(!['localhost','127.0.0.1'].includes(host)||!(ttl>0&&ttl<=300000))throw Error('configuration')
  const path='/bank/callback',pending=new Map(),used=new Set(),codes=new Set()
  const purge=()=>{for(const [id,row] of pending)if(row.until<=clock())pending.delete(id)}
  const handler=(req,res)=>{
    const done=(status,body='')=>{res.writeHead(status,headers);res.end(body)}
    try{
      purge()
      if(req.method!=='GET'||req.headers.host!==host+':'+server.address().port||
         !req.url.startsWith(path+'?')||req.url.includes('#')||req.url.length>2048)return done(404)
      const params=new URL(req.url,'http://localhost').searchParams
      const state=params.get('state'),code=params.get('code'),row=pending.get(state)
      if(!row||row.code||params.size!==2||!code||!/^[!-~]{1,512}$/.test(code))return done(400)
      const digest=createHash('sha256').update(code).digest('hex')
      if(codes.has(digest))return done(400)
      codes.add(digest)
      row.code=code
      return done(200,page)
    }catch{return done(400)}
  }
  const server=tls?https.createServer({key:tls.key,cert:tls.cert,minVersion:'TLSv1.2'},handler):http.createServer(handler)
  return {
    // Only the initiating process holds this one-use capability. Never returned over HTTP.
    expect:state=>{
      purge()
      if(!uuid(state)||used.has(state)||used.size>=256)throw Error('state')
      used.add(state)
      const row={until:clock()+ttl}
      pending.set(state,row)
      return Object.freeze({
        cancel:()=>pending.delete(state),
        take:()=>{
          purge()
          if(!row.code||pending.get(state)!==row)return
          pending.delete(state)
          return row.code
        }
      })
    },
    listen:()=>new Promise((ok,bad)=>{server.once('error',bad);server.listen(port,'127.0.0.1',()=>ok(server.address().port))}),
    close:()=>{pending.clear();return new Promise(ok=>server.close(ok))}
  }
}
