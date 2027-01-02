import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {preview} from './server.mjs'
const host='fixture.test.invalid',origin='https://'+host
async function setup(t){
 let now=0
 const server=preview(host,()=>now)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();server.closeAllConnections()})
 function request(path,headers={},body=null){
   return new Promise((resolve,reject)=>{
     const req=http.request({host:'127.0.0.1',port:server.address().port,path,
       method:body===null?'GET':'POST',headers:{host,...headers}},res=>{
       let html=''
       res.on('data',chunk=>html+=chunk)
       res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:html}))
     })
     req.on('error',reject)
     req.end(body)
   })
 }
 return {request,expire:()=>{now+=300000}}
}
test('session, host, origin, single use, cancellation, expiry and isolation',async t=>{
 const {request,expire}=await setup(t)
 assert.throws(()=>preview(''))
 assert.equal((await request('/',{host:'other.invalid'})).status,403)
 for(const path of ['/sw.js','/bank/callback?code=foreign','/index.html','/?code=foreign','/bank/api'])assert.equal((await request(path)).status,404)
 const cookie=r=>r.headers['set-cookie'][0].split(';')[0]
 const nonce=r=>'once='+r.body.match(/value="([^"]+)"/)[1]
 async function begin(){
   const r=await request('/')
   assert.match(r.headers['set-cookie'][0],/Secure; HttpOnly; SameSite=Lax/)
   assert.equal(r.headers['cache-control'],'no-store, private')
   const h={origin,cookie:cookie(r),'content-type':'application/x-www-form-urlencoded'}
   assert.equal((await request('/start',{...h,origin:'https://other.invalid'},nonce(r))).status,403)
   const active=await request('/start',h,nonce(r))
   assert.equal(active.status,200)
   assert.equal((await request('/start',h,nonce(r))).status,403)
   const issued=await request('/simulate',h,nonce(active))
   assert.equal(issued.status,303)
   return {h,path:issued.headers.location,cancel:()=>request('/cancel',h,nonce(active))}
 }
 const a=await begin(),b=await begin()
 for(const [path,h] of [[a.path,b.h],[a.path,{}],[a.path+'&code=demo',a.h],[a.path.replace('state=demo','state=wrong'),a.h],[a.path.replace('code=demo','code=wrong'),a.h]]){
   assert.equal((await request(path,h)).status,403)
 }
 assert.equal((await a.cancel()).status,200)
 assert.equal((await request(a.path,a.h)).status,403)
 const ok=await request(b.path,b.h)
 assert.equal(ok.headers.location,'/result')
 assert.equal(ok.headers['referrer-policy'],'no-referrer')
 assert.equal((await request(b.path,b.h)).status,403)
 assert.equal((await request('/result',b.h)).status,200)
 assert.equal((await request('/result',b.h)).status,404)
 const c=await begin()
 expire()
 assert.equal((await request(c.path,c.h)).status,403)
})
test('mobile browser follows both redirects through isolated fixture proxy',async t=>{
 const {request}=await setup(t)
 // Chromium does not consistently intercept subsequent 303s in route.fulfill.
 // Restrict the fixture to a random loopback port and translate only its exact origin.
 let base
 const redirects=[]
 const proxy=http.createServer(async(req,res)=>{
   if('http://'+req.headers.host!==base){res.writeHead(403);return res.end()}
   const headers={}
   if(req.headers.cookie)headers.cookie=req.headers.cookie
   if(req.headers.origin)headers.origin=req.headers.origin===base?origin:req.headers.origin
   if(req.headers['content-type'])headers['content-type']=req.headers['content-type']
   let body=null
   if(req.method==='POST'){body='';for await(const part of req)body+=part}
   const response=await request(req.url,headers,body)
   if(response.status===303)redirects.push(response.headers.location.split('?')[0])
   res.writeHead(response.status,response.headers)
   res.end(response.body)
 })
 proxy.listen(0,'127.0.0.1')
 await once(proxy,'listening')
 base='http://127.0.0.1:'+proxy.address().port
 t.after(()=>proxy.close())
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-proxy-server']})
 t.after(()=>browser.close())
 const ctx=await browser.newContext({viewport:{width:320,height:700},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(7000)
 await p.goto(base)
 const tap=name=>p.getByRole('button',{name}).tap()
 await tap('Test starten')
 await tap('Test widerrufen')
 await p.getByText('Test widerrufen').waitFor()
 await p.getByRole('link').tap()
 await tap('Test starten')
 await tap('Rückleitung testen')
 await p.getByText('Rückleitung erfolgreich').waitFor()
 assert.equal(p.url(),base+'/result')
 assert.deepEqual(redirects,['/simulation/return','/result'])
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
})
