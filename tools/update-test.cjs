#!/usr/bin/env node
/* Update-Test: Bestand der alten App-Version (z. B. main) bleibt nach dem Update auf diesen Stand unverändert.
   Aufruf: OLD_ROOT=/pfad/zu/main-checkout node tools/update-test.cjs
   Ablauf: alte App starten, synthetischen Bestand inkl. Altersvorsorge-Depot anlegen, speichern, DANN auf denselben Ursprung die neue App laden
   (gleicher localStorage/IndexedDB) und den Zustand vergleichen. Nur synthetische Daten, nichts aus echten Sicherungen. */
const path=require('path'),http=require('http'),fs=require('fs');let pw;try{pw=require('playwright')}catch(e){console.error('Playwright fehlt');process.exit(1)}
const NEW=path.resolve(__dirname,'..'),OLD=process.env.OLD_ROOT;if(!OLD){console.log('Update-Test übersprungen (OLD_ROOT nicht gesetzt)');process.exit(0)}
let root=OLD;const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,b)=>{if(e){r.statusCode=404;r.end();return}r.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');r.end(b)})}).listen(0);
(async()=>{const br=await pw.chromium.launch(),ctx=await br.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'}),pg=await ctx.newPage(),URL='http://localhost:'+srv.address().port+'/index.html';
 await pg.clock.setFixedTime(new Date('2026-12-31T12:00'));await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const errs=[];pg.on('pageerror',e=>errs.push(e.message.slice(0,120)));
 await pg.goto(URL);await pg.waitForFunction(()=>typeof S=='object'&&typeof calc=='function');
 const old=await pg.evaluate(async()=>{S.zzmark='update-test';if(typeof AVD=='function'){const a=AVD();Object.assign(a,{rate:150,start:'2027-01',chg:[{d:'2027-06',rate:200}],pause:[{from:'2027-08',to:'2027-09'}],extra:[{d:'2027-03',a:500}],paid:[{d:'2027-01',a:150}],zul:[{y:2027,a:50}],kids:2,val:{v:1234.5,d:'2027-02-01'}})}
  await docPutL('upd1',new Blob(['BELEG'.repeat(500)]));saveNow();await new Promise(r=>setTimeout(r,300));return{v:APP_VER,raw:localStorage.getItem('dodo4'),rest:BUDG.map(b=>Math.round(calc(b).rest*100)/100),hasAv:typeof AVD=='function'}});
 /* Die alte App setzt beim zweiten Start eigene Migrationen (schema, sinkIn). Darum einmal mit der alten App neu starten, damit der Vergleich nur den Update-Schritt misst. */
 await pg.reload();await pg.waitForFunction(()=>typeof S=='object'&&typeof calc=='function');await pg.waitForTimeout(1500);
 old.raw=await pg.evaluate(()=>localStorage.getItem('dodo4'));old.rest=await pg.evaluate(()=>BUDG.map(b=>Math.round(calc(b).rest*100)/100));
 root=NEW;await pg.reload();await pg.waitForFunction(()=>typeof S=='object'&&typeof bakApply=='function'&&typeof calc=='function');await pg.waitForTimeout(1500);
 const nw=await pg.evaluate(async()=>({v:APP_VER,raw:localStorage.getItem('dodo4'),rest:BUDG.map(b=>Math.round(calc(b).rest*100)/100),rescue:!!document.getElementById('rescue'),lock:!!window.__lsRaw,doc:!!(await docGetL('upd1')),last:!!(await SLOTG('last')),sy:typeof syOn=='function'?syOn():null}));
 const a=JSON.parse(old.raw),b=JSON.parse(nw.raw),diff=[];const strip=o=>{const c=JSON.parse(JSON.stringify(o));delete c._m;delete c._km;return c};
 const A=strip(a),B=strip(b);for(const k of new Set([...Object.keys(A),...Object.keys(B)]))if(JSON.stringify(A[k])!==JSON.stringify(B[k]))diff.push(k);
 const bad=[];if(diff.length)bad.push('Felder verändert: '+diff.join(', '));if(JSON.stringify(old.rest)!==JSON.stringify(nw.rest))bad.push('Budgetreste verändert');if(nw.rescue||nw.lock)bad.push('Rettungsansicht/Sperre erschien');if(!nw.doc)bad.push('Beleg-Datei weg');if(!nw.last)bad.push('Sicherungsslot last fehlt');if(!old.hasAv)bad.push('Alte App ohne AV-Depot: Test ohne Depot-Daten');if(errs.length)bad.push('Fehler: '+errs.join('; '));
 console.log('Update-Test: '+old.v+' → '+nw.v+' · Budgetreste '+nw.rest.length+' · Felder verglichen '+new Set([...Object.keys(A),...Object.keys(B)]).size+' · '+(bad.length?'FEHLER '+bad.join(' | '):'Bestand unverändert'));
 await br.close();srv.close();process.exit(bad.length?1:0)})();
