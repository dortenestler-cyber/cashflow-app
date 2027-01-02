import assert from 'node:assert/strict'
import {rmSync,mkdtempSync,writeFileSync,chmodSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {generateKeyPairSync,randomBytes,randomUUID} from 'node:crypto'
import {loadSandboxConfig} from './config.mjs'
import {createCallback} from './callback.mjs'
let n=0;const ok=(c,l)=>{assert.ok(c,l);n++}
const dir=mkdtempSync(join(tmpdir(),'sbx-'))
process.on('exit',()=>rmSync(dir,{recursive:true,force:true}))
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const pem=join(dir,'app.pem'),psu=join(dir,'psu.key')
writeFileSync(pem,privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600});writeFileSync(psu,randomBytes(32),{mode:0o600})
const good={BANK_ENV:'SANDBOX',BANK_REDIRECT_URL:'http://localhost:8787/bank/callback',BANK_APP_ID:randomUUID(),BANK_ASPSP:'Mock ASPSP',BANK_PRIVATE_KEY_FILE:pem,BANK_PSEUDONYM_KEY_FILE:psu}
const cfg=loadSandboxConfig(good);ok(cfg.scope.transactions&&!cfg.scope.balances&&Object.isFrozen(cfg),'valid sandbox config')
ok(!/PRIVATE|pseudonym|privateKey|Buffer|tls/.test(JSON.stringify(cfg)),'no key text in serialized config')
const refuse=(patch,label)=>{assert.throws(()=>loadSandboxConfig({...good,...patch}),/sandbox config refused/,label);n++}
for(const r of ['https://localhost:8787/bank/callback','https://127.0.0.1:8787/bank/callback'])refuse({BANK_REDIRECT_URL:r},'https needs tls files')
refuse({BANK_TLS_KEY_FILE:pem},'tls files with plain http')
refuse({BANK_ENV:undefined},'missing env');refuse({BANK_ENV:'PRODUCTION'},'production env');refuse({BANK_ENV:'sandbox'},'case')
refuse({NODE_ENV:'production'},'node production')
refuse({SUPABASE_SERVICE_ROLE_KEY:'x'},'service key present');refuse({DATABASE_URL:'postgres://x'},'database url')
for(const r of ['https://callback.example.com/x','http://localhost:8787/other','http://localhost:9999/bank/callback','http://localhost:8787/bank/callback?x=1','http://evil.localhost:8787/bank/callback','http://[::1]:8787/bank/callback',undefined])refuse({BANK_REDIRECT_URL:r},'redirect '+r)
refuse({BANK_APP_ID:'not-a-uuid'},'app id');refuse({BANK_ASPSP:'Revolut'},'live bank');refuse({BANK_ASPSP:undefined},'no bank')
refuse({BANK_PRIVATE_KEY_FILE:'relative.pem'},'relative key path');refuse({BANK_PRIVATE_KEY_FILE:new URL('../../../package.json',import.meta.url).pathname},'inside repo')
const loose=join(dir,'loose.pem');writeFileSync(loose,privateKey.export({type:'pkcs8',format:'pem'}));chmodSync(loose,0o644)
refuse({BANK_PRIVATE_KEY_FILE:loose},'group/world readable key')
const junk=join(dir,'junk.pem');writeFileSync(junk,'nope',{mode:0o600});refuse({BANK_PRIVATE_KEY_FILE:junk},'unreadable key')
const small=join(dir,'small.key');writeFileSync(small,randomBytes(8),{mode:0o600});refuse({BANK_PSEUDONYM_KEY_FILE:small},'short pseudonym key')
try{loadSandboxConfig({...good,BANK_PRIVATE_KEY_FILE:junk})}catch(e){ok(!e.message.includes('nope')&&!e.message.includes(dir),'error leaks no secret or path')}
// callback receiver
let t=1e6;const cb=createCallback({port:0,clock:()=>t})
const port=await cb.listen()
const base=`http://127.0.0.1:${port}`
const get=(p,h)=>fetch(base+p,{headers:h,redirect:'manual'})
const state=randomUUID(),code=randomUUID()
// port 0 means ephemeral, so the Host check must use the real port
await cb.close()
const fixed=createCallback({port:18787,clock:()=>t});await fixed.listen()
const f=(p,m='GET',h={})=>fetch('http://127.0.0.1:18787'+p,{method:m,headers:h})
const first=fixed.expect(state)
ok((await f('/bank/callback?state='+state+'&code='+code)).status===200,'known state accepted')
const r=await f('/bank/callback?state='+state+'&code='+code);ok(r.status===400,'replayed state rejected')
ok(first.take()===code&&first.take()===undefined,'code handed over once')
ok((await f('/bank/callback?state='+randomUUID()+'&code='+code)).status===400,'unknown state rejected')
const s2=randomUUID();fixed.expect(s2)
for(const q of ['?state='+s2,'?code='+code,'?state='+s2+'&code='+code+'&x=1','?state='+s2+'&error=access_denied','?state='+s2+'&code='+'x'.repeat(513)])ok((await f('/bank/callback'+q)).status===400,'bad query')
assert.throws(()=>fixed.expect(s2))
const fresh=randomUUID(),once=fixed.expect(fresh)
const route='/bank/callback?state='+fresh
for(const tail of ['&code='+code,'&code=a&code=b','&code=a&state='+fresh,'&code=%00']){
 ok((await f(route+tail)).status===400,'replay or malformed callback')
}
ok((await f(route+'&code=test-ok')).ok,'clean callback')
t+=300000
ok(once.take()===undefined,'receipt expires even after arrival')
ok((await f('/bank/callback?state='+s2+'&code='+code)).status===400,'expired state')
ok((await f('/bank/callback?state='+s2,'POST')).status===404,'POST rejected')
ok((await f('/index.html')).status===404&&(await f('/sw.js')).status===404,'no app files, no service worker')
ok((await f('/bank/callback',  'GET',{host:'evil.example'})).status!==200,'foreign host header')
const h=(await f('/nothing')).headers;ok(/no-store/.test(h.get('cache-control'))&&h.get('referrer-policy')==='no-referrer','safe headers')
await fixed.close()
// local HTTPS fallback with a self-made certificate
const tlsKey=join(dir,'tls.key'),tlsCert=join(dir,'tls.crt')
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',tlsKey,'-out',tlsCert,'-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'})
chmodSync(tlsKey,0o600)
const sec={...good,BANK_REDIRECT_URL:'https://localhost:8787/bank/callback',BANK_TLS_KEY_FILE:tlsKey,BANK_TLS_CERT_FILE:tlsCert}
const scfg=loadSandboxConfig(sec);ok(scfg.tls&&scfg.redirect.startsWith('https://localhost:'),'https redirect config')
assert.throws(()=>loadSandboxConfig({...sec,BANK_TLS_CERT_FILE:junk}),/refused/);n++
assert.throws(()=>loadSandboxConfig({...sec,BANK_REDIRECT_URL:'https://localhost:8787/bank/callback/'}),/refused/);n++
process.env.NODE_TLS_REJECT_UNAUTHORIZED='1'
const tcb=createCallback({port:18788,host:'localhost',clock:()=>t,tls:scfg.tls});await tcb.listen()
const st=randomUUID();const secure=tcb.expect(st)
const {request}=await import('node:https'),{readFileSync}=await import('node:fs')
const via=(path,ca)=>new Promise(res=>{const q=request({host:'localhost',port:18788,path,ca,rejectUnauthorized:true},r=>{r.resume();r.on('end',()=>res(r.statusCode))});q.on('error',e=>res(e.code));q.end()})
ok(typeof await via('/bank/callback?state='+st+'&code='+code)==='string','self-made certificate is rejected unless pinned')
ok(await via('/bank/callback?state='+st+'&code='+code,readFileSync(tlsCert))===200,'https callback with pinned local certificate')
ok(secure.take()===code,'code via https')
await tcb.close()
console.log('Sandbox config + callback checks passed:',n)
