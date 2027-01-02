import {prepare,receiver} from './pilot.mjs'
try{
 const mode=process.argv[2]
 if(process.argv.length!==3||!['--check','--callback'].includes(mode)||
    process.env.NODE_DEBUG||process.env.NODE_DEBUG_NATIVE||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error()
 const begin=await prepare(process.env)
 process.stdout.write('Sandbox und Mock ASPSP bestätigt.\n')
 if(mode==='--callback'){
   const app=receiver(begin)
   await app.listen()
   let timer
   const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(false),300000)})
   try{
     process.stdout.write('Im privaten Browser auf diesem Rechner http://localhost:8787/bank/start öffnen.\n')
     if(!await Promise.race([app.finished,timeout]))throw Error()
     process.stdout.write('Callback angekommen. Kein Codeaustausch.\n')
   }finally{clearTimeout(timer);app.close()}
 }
}catch{process.stderr.write('Sandbox-Prüfung gestoppt. Konfiguration und Anbieterstatus lokal prüfen.\n');process.exitCode=1}
