import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes,generateKeyPairSync} from 'node:crypto'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {jwtVerify} from 'jose'
import {chromium} from 'playwright'
import {prepare,receiver} from './pilot.mjs'
import {spawnSync} from 'node:child_process'
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const dir=mkdtempSync(join(tmpdir(),'pilot-'))
process.on('exit',()=>rmSync(dir,{force:true,recursive:true}))
const root='http://localhost:8787',entry=root+'/bank/start',cb=root+'/bank/callback'
const env={BANK_APP_ID:randomUUID(),BANK_ENV:'SANDBOX',BANK_PILOT:'MOCK_ONLY',BANK_REDIRECT_URL:cb,
 BANK_PRIVATE_KEY_FILE:join(dir,'signer'),BANK_PSEUDONYM_KEY_FILE:join(dir,'pseudo'),BANK_ASPSP:'Mock ASPSP'}
writeFileSync(env.BANK_PRIVATE_KEY_FILE,privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600})
writeFileSync(env.BANK_PSEUDONYM_KEY_FILE,randomBytes(32),{mode:0o600})
const ui='https://tilisy-sandbox.enablebanking.com/ais/start'
function fixture({app={},bank={},auth={},status=200}={}){
 const calls=[],id=randomUUID()
 let state
 async function send(req){
   const u=new URL(req.url)
   assert.equal(u.origin,'https://api.enablebanking.com')
   assert.equal(req.redirect,'error')
   const {payload,protectedHeader}=await jwtVerify(req.headers.get('authorization').slice(7),publicKey,
     {issuer:'enablebanking.com',audience:'api.enablebanking.com',algorithms:['RS256']})
   assert.equal(protectedHeader.kid,env.BANK_APP_ID)
   assert.equal(payload.exp-payload.iat,60)
   const op=req.method+' '+u.pathname+u.search
   calls.push(op)
   switch(op){
     case 'GET /application':return Response.json({kid:env.BANK_APP_ID,active:true,environment:'SANDBOX',
       services:['AIS','PIS'],redirect_urls:[cb],...app},{status})
     case 'GET /aspsps?country=DE':return Response.json({aspsps:[{name:'Mock ASPSP',country:'DE',
       psu_types:['personal'],maximum_consent_validity:900,...bank}]})
     case 'POST /auth':{
       const b=await req.json()
       assert.deepEqual(b.aspsp,{name:'Mock ASPSP',country:'DE'})
       assert.equal(b.redirect_url,cb)
       assert.equal(b.psu_type,'personal')
       assert.match(b.psu_id,/^[0-9a-f]{64}$/)
       assert.ok(Math.abs(Date.parse(b.access.valid_until)-Date.now()-900000)<5000)
       assert.deepEqual(b.access,{transactions:true,balances:false,valid_until:b.access.valid_until})
       state=b.state
       return Response.json({url:ui+'?sessionid='+id,authorization_id:id,psu_id_hash:'a'.repeat(64),...auth})
     }
     default:throw Error('unexpected operation')
   }
 }
 return {calls,send,state:()=>state}
}
test('CLI disabled by default, no outbound requests or error details',()=>{
 const p=spawnSync(process.execPath,['run-local.mjs','--callback'],{cwd:new URL('.',import.meta.url),env:{},encoding:'utf8'})
 assert.equal(p.status,1)
 assert.equal(p.stdout,'')
 assert.ok(!p.stderr.includes(dir)&&!p.stderr.includes('Error'))
})
test('only active sandbox with registered loopback, German personal Mock, AIS',async()=>{
 for(const opts of [{app:{kid:randomUUID()}},{app:{environment:'PRODUCTION'}},{app:{active:false}},
   {app:{redirect_urls:['https://example.invalid/']}},{app:{services:['PIS']}},{status:429},
   {bank:{country:'FI'}},{bank:{name:'Other'}},{bank:{psu_types:['business']}},{bank:{maximum_consent_validity:899}}]){
   const f=fixture(opts)
   await assert.rejects(prepare(env,f.send))
   assert.ok(f.calls.every(x=>x.startsWith('GET ')))
 }
})
test('reject unconfirmed origin, route, parameters and mismatched start ID',async()=>{
 for(const url of [ui+'?sessionid='+randomUUID(),ui+'/extra',ui.replace('tilisy-sandbox','auth'),
   'https://example.invalid/ais/start',ui+'?sessionid='+randomUUID()+'&extra=1']){
   const f=fixture({auth:{url}}),begin=await prepare(env,f.send)
   await assert.rejects(begin(randomUUID()))
   await assert.rejects(begin(randomUUID()))
   assert.equal(f.calls.length,3)
 }
})
test('loopback requires original browser and state, rejects replay, never redeems',async()=>{
 const f=fixture(),begin=await prepare(env,f.send),app=receiver(begin)
 await app.listen()
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--no-proxy-server']})
 try{
   const context=await browser.newContext({serviceWorkers:'block'})
   let visits=0
   await context.route('**/*',route=>{
     const u=new URL(route.request().url())
     if(u.origin===root)return route.continue()
     if(u.origin+u.pathname!==ui)return route.abort()
     visits++
     return route.fulfill({contentType:'text/html',body:'<p>Mock</p>'})
   })
   const p=await context.newPage()
   p.setDefaultTimeout(8000)
   await p.goto(entry)
   const [post]=await Promise.all([p.waitForResponse(r=>r.request().method()==='POST'),p.getByRole('button').click()]);assert.equal(post.status(),200)
   await p.getByRole('link').click()
   await p.waitForURL(ui+'?**')
   assert.equal(visits,1)
   const target=cb+'?state='+f.state()+'&code=fixture'
   const other=await browser.newPage({serviceWorkers:'block'})
   assert.equal((await other.request.get(target)).status(),403)
   assert.equal((await context.request.get(cb+'?state='+randomUUID()+'&code=fixture')).status(),400)
   assert.equal((await context.request.get(target+'&code=twice')).status(),400)
   const result=await p.goto(target)
   assert.equal(p.url(),root+'/bank/result')
   assert.equal(result.headers()['cache-control'],'no-store')
   assert.ok(await app.finished)
   assert.equal((await context.request.get(target)).status(),403)
   assert.deepEqual(f.calls,['GET /application','GET /aspsps?country=DE','POST /auth'])
 }finally{app.close();await browser.close()}
})
