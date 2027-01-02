const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const files=new Set([...fs.readFileSync(path.join(root,'sw.js'),'utf8').split('\n')[0].matchAll(/'\.([^']+)'/g)].map(m=>m[1].split('?')[0]).concat('/sw.js'))
const server=http.createServer((req,res)=>{
 let f=req.url.split('?')[0]
 if(f==='/jump'){res.writeHead(302,{Location:'/bank/callback'});res.end();return}
 if(f==='/bank/callback'||f==='/alt/callback'){res.writeHead(200,{'Cache-Control':'no-store'});res.end('demo');return}
 if(f==='/')f='/index.html'
 if(!files.has(f)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html'})[f.split('.').pop()]||'application/octet-stream')
 res.end(fs.readFileSync(root+f))
})
server.listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{})
 try{
 const c=await b.newContext(),url='http://127.0.0.1:'+server.address().port+'/'
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
 const p=await c.newPage()
 await p.addInitScript(()=>{if(!sessionStorage.seeded){sessionStorage.seeded=1;caches.open('cashflow-v828')}})
 await p.goto(url)
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 const version=await p.evaluate(()=>APP_VER.split(' ')[0])
 const check=(x,m)=>{assert.ok(x,m);console.log('OK',m)}
 const keys=await p.evaluate(()=>caches.keys())
 check(keys.includes('cashflow-v'+version)&&!keys.includes('cashflow-v828'),'Cachewechsel')
 await p.evaluate(()=>{S.onb=true;S.rec=[];S.exp=[{id:'dummy',a:3.5,b:BUDG[0],type:'out',t:Date.now(),c:'Test'}];save();saveNow()})
 const probe='bank/callback?state=fixture'
 check(await p.evaluate(async path=>(await fetch(path)).ok,probe),'Callback online')
 const denied=['alt/callback?v='+version,'jump','index.html?state=test','js/09b-bank-test.js?v='+version+'&code=test','?auth=test']
 await p.evaluate(async paths=>{for(const path of paths)await fetch(path)},denied)
 await c.setOffline(true)
 check(await p.evaluate(async paths=>{
   for(const path of paths){
     if(await caches.match(path))return false
     try{await fetch(path);return false}catch{}
   }
   return true
 },denied),'Keine Shell für abweichende URLs, Redirects oder Parameter')
 await c.setOffline(true)
 check(await p.evaluate(async path=>{
   try{await fetch(path);return false}catch{return !(await caches.match(path))}
 },probe),'Callback weder gespeichert noch durch App-Shell ersetzt')
 await p.reload()
 check(await p.evaluate(v=>APP_VER.startsWith(v)&&!depShow&&S.exp.length===1&&S.exp[0].a===3.5,version),'Offline-Neustart')
 await c.setOffline(false);await p.reload()
 check(await p.evaluate(()=>S.exp.length===1&&S.exp[0].id==='dummy'),'Wiederverbindung')
 }catch(e){console.error(e);process.exitCode=1}finally{await b.close();server.close()}
})
