// Fail-closed configuration for a local Enable Banking SANDBOX run. Nothing here is loaded by the app or by Pages.
// Secrets come from files outside the repository. They are never printed, logged or put into errors.
import {readFileSync,statSync,realpathSync} from 'node:fs'
import {resolve,relative,isAbsolute,sep} from 'node:path'
import {createPrivateKey,X509Certificate} from 'node:crypto'

// Exactly one of these must be registered at the provider and set here. Loopback only, fixed port and path.
export const allowedRedirects=Object.freeze(['http://localhost:8787/bank/callback','http://127.0.0.1:8787/bank/callback','https://localhost:8787/bank/callback','https://127.0.0.1:8787/bank/callback'])
export const sandboxBanks=Object.freeze(['Mock ASPSP'])
const uuid=x=>/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x||'')
const forbidden=['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_DB_URL','DATABASE_URL','ANTHROPIC_API_KEY']
const fail=reason=>{throw Error('sandbox config refused: '+reason)}

function secretFile(path,label,repo,secret=true){
  if(!path||!isAbsolute(path))fail(label+' must be an absolute path')
  try{if(realpathSync(path)!==resolve(path))fail(label)}catch{fail(label+' invalid path')}
  const rel=relative(realpathSync(repo),resolve(path))
  if(rel!=='..'&&!rel.startsWith('..'+sep)&&!isAbsolute(rel))fail(label+' must be outside the repository')
  let st;try{st=statSync(path)}catch{fail(label)}
  if(!st.isFile()||st.size>16384)fail(label+' is not a small regular file')
  if(secret&&process.platform!=='win32'&&(st.mode&0o077))fail(label+' must not be readable by group or others')
  try{return readFileSync(path)}catch{fail(label)}
}

export function loadSandboxConfig(env=process.env,{repo=resolve(new URL('../../..',import.meta.url).pathname)}={}){
  if(env.BANK_ENV!=='SANDBOX')fail('BANK_ENV must be exactly SANDBOX')
  if(env.NODE_ENV==='production')fail('production environment')
  for(const k of forbidden)if(env[k])fail('unrelated secret present in environment: '+k)
  if(!allowedRedirects.includes(env.BANK_REDIRECT_URL))fail('redirect URL not in fixed loopback allow-list')
  if(!uuid(env.BANK_APP_ID))fail('application id must be a UUID')
  if(!sandboxBanks.includes(env.BANK_ASPSP))fail('only the mock bank is allowed')
  const pem=secretFile(env.BANK_PRIVATE_KEY_FILE,'private key file',repo)
  let privateKey
  try{privateKey=createPrivateKey(pem)}catch{fail('private key unreadable')}
  if(privateKey.asymmetricKeyType!=='rsa'||privateKey.asymmetricKeyDetails.modulusLength<2048)fail('RS256 key of at least 2048 bits required')
  let tls=null
  if(env.BANK_REDIRECT_URL.startsWith('https:')){
    // Self-made certificate for local HTTPS. Never a public CA key, never inside the repository.
    const key=secretFile(env.BANK_TLS_KEY_FILE,'tls key file',repo),cert=secretFile(env.BANK_TLS_CERT_FILE,'tls certificate file',repo,false)
    try{createPrivateKey(key);new X509Certificate(cert)}catch{fail('tls material unreadable')}
    tls=Object.freeze({key,cert})
  }else if(env.BANK_TLS_KEY_FILE||env.BANK_TLS_CERT_FILE)fail('tls files set for a plain http redirect')
  const pseudonym=secretFile(env.BANK_PSEUDONYM_KEY_FILE,'pseudonym key file',repo)
  if(pseudonym.length<32)fail('pseudonym key too short')
  const cfg={appId:env.BANK_APP_ID,redirect:env.BANK_REDIRECT_URL,aspsp:env.BANK_ASPSP,
    provider:'https://api.enablebanking.com',
    // Read-only AIS only. No payment scope exists in this configuration.
    scope:Object.freeze({transactions:true,balances:false})}
  Object.defineProperties(cfg,{privateKey:{value:privateKey},pseudonym:{value:pseudonym},tls:{value:tls}})
  return Object.freeze(cfg)
}
