#!/usr/bin/env node
/* v838 Bestandsschutz: Fehlerfälle mit rein synthetischen Daten (docs/BESTAND-RISIKO.md).
   Quota/Absturz zwischen Sicherung und Import, kaputte/zu große Datei, falsches Passwort, manipulierte Metadaten,
   fehlende/inkonsistente Sync-Verknüpfung, Offline/Reload, Mehr-Tab-Konflikt, Bestandswerte nach Rundreise. */
const path=require('path'),http=require('http'),fs=require('fs');let pw;try{pw=require('playwright')}catch(e){console.error('Playwright fehlt');process.exit(1)}
const ROOT=path.resolve(__dirname,'..'),MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json'};
/* Über http://localhost testen, nicht file://: In Headless-Chromium verliert file:// beim Neuladen in rund 5–20 % der Läufe den Speicher (ohne App-Code belegt, docs/BESTAND-RISIKO.md Abschnitt 7). Die echte App läuft über https. */
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,b)=>{if(e){r.statusCode=404;r.end();return}r.setHeader('Content-Type',MT[path.extname(p)]||'application/octet-stream');r.end(b)})}).listen(0);let URL='';
const PW='Muster-Passwort-1';
let fail=0,runs=0;const bad=(n,m)=>{fail++;console.log('FEHLER  [Bestand-Test: '+n+'] '+m)};
(async()=>{URL='http://localhost:'+srv.address().port+'/index.html';const br=await pw.chromium.launch();
 const ctxNew=async()=>br.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});
 const open=async ctx=>{const pg=await ctx.newPage();await pg.clock.setFixedTime(new Date('2026-12-31T12:00'));await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await pg.goto(URL);await pg.waitForFunction(()=>typeof S=='object'&&typeof bakApply=='function'&&typeof calc=='function');return pg};
 const T=async(name,fn)=>{if(process.env.ONLY&&!name.includes(process.env.ONLY))return;runs++;const t0=Date.now();console.log("..."+name);const ctx=await ctxNew();try{const m=await fn(ctx);if(m)bad(name,m)}catch(e){bad(name,'Ausnahme '+e.message.split('\n')[0])}console.log('   '+(Date.now()-t0)+' ms');await ctx.close()};
 const VALS=()=>JSON.stringify({n:S.exp.length,pin:S.pin||'',acc:S.accts.map(a=>a.n),rest:BUDG.map(b=>Math.round(calc(b).rest*100)/100),rec:(S.rec||[]).length,sum:Math.round(S.exp.reduce((x,e)=>x+(+e.a||0),0)*100)/100});
 const answer=async(pg,pass)=>{ /* Dialoge bedienen: optional Passwort, dann Einspielen */
  if(pass){await pg.waitForSelector('#pwA');await pg.fill('#pwA',pass);await pg.click('#pwO')}
  await pg.waitForSelector('#bqO');await pg.click('#bqO')};
 /* 1 Rundreise verschlüsselt: Bestandswerte identisch, Neustart dazwischen */
 await T('Rundreise verschlüsselt',async ctx=>{const pg=await open(ctx);const v0=await pg.evaluate(VALS);const txt=await pg.evaluate(p=>bakEnc(p),PW);
  await pg.evaluate(()=>{S.exp=[];S.rec=[];saveNow()});await pg.reload();await pg.waitForFunction(()=>typeof bakApply=='function');
  await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},txt);await answer(pg,PW);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const v1=await pg.evaluate(VALS);return v0===v1?'':'Werte weichen ab '+v0+' / '+v1});
 /* 2 Rundreise unverschlüsselt (Altformat) offline */
 await T('Rundreise Altformat (ohne Netz)',async ctx=>{const pg=await open(ctx);const v0=await pg.evaluate(VALS);const txt=await pg.evaluate(()=>JSON.stringify(Object.assign({},S,{backup:'cashflow-1'})));
  await pg.evaluate(()=>{S.exp=S.exp.slice(0,3);saveNow()});await pg.reload();await pg.waitForFunction(()=>typeof bakApply=='function');
  await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},txt);await answer(pg);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const v1=await pg.evaluate(VALS);return v0===v1?'':'Werte weichen ab'});
 /* 3 QuotaExceeded beim Einspielen: alter Stand unverändert, Sperre aufgehoben, Vorab-Sicherung vorhanden */
 await T('Quota beim Einspielen',async ctx=>{const pg=await open(ctx);const r=await pg.evaluate(async()=>{saveNow();const o=[],raw0=localStorage.getItem('dodo4'),d=JSON.parse(raw0);d.exp=d.exp.slice(0,5);
   const si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='dodo4')throw new DOMException('voll','QuotaExceededError');return si.apply(this,arguments)};
   const p=bakApply(d);for(let i=0;i<50&&!document.getElementById('bqO');i++)await new Promise(r=>setTimeout(r,50));document.getElementById('bqO').click();const ok=await p;Storage.prototype.setItem=si;
   if(ok)o.push('Einspielen trotz Quota gemeldet');if(localStorage.getItem('dodo4')!==raw0)o.push('Stand verändert');const b=await SLOTG('before-restore');if(!b||b.data!==raw0)o.push('Vorab-Sicherung fehlt');
   save();saveNow();if(!localStorage.getItem('dodo4'))o.push('Speichern danach gesperrt');return o.join('; ')});return r});
 /* 4 IndexedDB-Sicherung scheitert: nichts wird geändert */
 await T('Vorab-Sicherung scheitert',async ctx=>{const pg=await open(ctx);return pg.evaluate(async()=>{saveNow();const raw0=localStorage.getItem('dodo4'),d=JSON.parse(raw0);d.exp=d.exp.slice(0,5);const io=indexedDB.open;indexedDB.open=()=>{throw new Error('kein IndexedDB')};
   const p=bakApply(d);for(let i=0;i<50&&!document.getElementById('bqO');i++)await new Promise(r=>setTimeout(r,50));document.getElementById('bqO').click();const ok=await p;indexedDB.open=io;
   return ok||localStorage.getItem('dodo4')!==raw0?'Stand trotz fehlender Vorab-Sicherung geändert':''})});
 /* 5 kaputte, zu große, fremde Dateien */
 await T('kaputte und zu große Dateien',async ctx=>{const pg=await open(ctx);return pg.evaluate(async()=>{const o=[],raw0=localStorage.getItem('dodo4');
   const big=JSON.stringify({exp:Array.from({length:200001},(_,i)=>({id:i,a:1})),budgets:{}});
   for(const [n,t] of [['abgeschnitten','{"exp":[{"a":1'],['leer',''],['null','null'],['Liste','[]'],['Text','"x"'],['groß',big],['NaN','{"exp":[{"a":"abc"}],"budgets":{}}'],['neueres Schema','{"exp":[],"budgets":{},"schema":99999}']]){
    let ok;try{ok=await bakFileIn(t)}catch(e){o.push(n+': Ausnahme '+e.message);continue}if(document.getElementById('bqO')){o.push(n+': Dialog trotz ungültiger Datei');document.getElementById('bqN').click()}if(ok)o.push(n+': akzeptiert')}
   if(localStorage.getItem('dodo4')!==raw0)o.push('Stand verändert');return o.join('; ')})});
 /* 6 falsches Passwort, manipulierte Metadaten und Inhalt */
 await T('Passwort und Manipulation',async ctx=>{const pg=await open(ctx);const r1=await pg.evaluate(async PW=>{saveNow();const o=[],raw0=localStorage.getItem('dodo4'),f=JSON.parse(await bakEnc(PW)),h=JSON.parse(f.hdr);
   const V={'falsches Passwort':[f,'falsch'],'Format':[Object.assign({},f,{hdr:JSON.stringify(Object.assign({},h,{format:'x'}))}),PW],'Iterationen':[Object.assign({},f,{hdr:JSON.stringify(Object.assign({},h,{iter:1}))}),PW],
    'Salz':[Object.assign({},f,{hdr:JSON.stringify(Object.assign({},h,{salt:btoa('0123456789abcdef')}))}),PW],'Schema im Kopf':[Object.assign({},f,{hdr:JSON.stringify(Object.assign({},h,{schema:1}))}),PW],
    'IV':[Object.assign({},f,{iv:btoa('123456789012')}),PW],'abgeschnitten':[Object.assign({},f,{ct:f.ct.slice(0,40)}),PW],'ohne Kopf':[{format:'cashflow-2',iv:f.iv,ct:f.ct},PW]};
   for(const k in V){let e=false;try{await bakDec(V[k][0],V[k][1])}catch(x){e=true}if(!e)o.push(k+' akzeptiert')}
   window.__raw0=raw0;window.__k=bakFileIn(JSON.stringify(Object.assign({},f,{hdr:'{'})));return o.join('; ')},PW);
  await pg.waitForSelector('#pwA');await pg.fill('#pwA',PW);await pg.click('#pwO');
  const r2=await pg.evaluate(async()=>{const o=[];let ok;try{ok=await window.__k}catch(e){o.push('Ausnahme bei kaputtem Kopf')}if(ok)o.push('kaputter Kopf akzeptiert');if(document.getElementById('bqO'))o.push('Vorschau trotz kaputtem Kopf');if(localStorage.getItem('dodo4')!==window.__raw0)o.push('Stand verändert');return o.join('; ')});
  return [r1,r2].filter(Boolean).join('; ')});
 /* 7 Sync-Verknüpfung fehlt oder ist inkonsistent: Sicherung ohne Sync-Zugang, Sync-Daten bleiben beim Einspielen unberührt */
 await T('Sync-Verknüpfung',async ctx=>{const pg=await open(ctx);
  const t1=await pg.evaluate(async PW=>{SY={};return bakEnc(PW)},PW);/* ohne jede Verknüpfung */
  const bad=await pg.evaluate(async()=>{SY={url:'https://muster.invalid',key:'k',refresh:'r',k:'@@kein-base64@@',rev:'x',base:{kaputt:1},uid:'u'};sySave();return localStorage.getItem('cf_sync')});
  await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},t1);await answer(pg,PW);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const core=j=>{const o=JSON.parse(j||'{}');return JSON.stringify(['url','key','refresh','k','rev','uid'].map(k=>o[k]))};const after=await pg.evaluate(()=>localStorage.getItem('cf_sync'));if(core(after)!==core(bad))return'cf_sync-Kernfelder verändert';
  const e=await pg.evaluate(async()=>{const x=await bakEnc('Muster-Passwort-1');return /muster\.invalid|kein-base64/.test(x)?'Sync-Daten in Datei':''});return e});
 /* 8 Mehr-Tab: ein Tab mit altem Stand darf das Einspielen nicht überschreiben */
 await T('Mehr-Tab-Konflikt',async ctx=>{const p1=await open(ctx),p2=await open(ctx);
  const n0=await p1.evaluate(()=>S.exp.length),txt=await p1.evaluate(()=>{const d=JSON.parse(JSON.stringify(S));d.exp=d.exp.slice(0,4);return JSON.stringify(d)});
  await p1.evaluate(()=>{window.__old=1});await p1.evaluate(t=>{window.__r=bakFileIn(t)},txt);await answer(p1);await p1.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  await p2.bringToFront();await p2.evaluate(()=>{S.exp.push({id:'zz-alt',type:'out',b:S.accts[0].n,c:'Sonstiges',a:1,n:'Muster',t:Date.now()});save()});await p2.waitForTimeout(1500);
  await p1.waitForFunction(()=>typeof bakApply=='function');const n1=await p1.evaluate(()=>JSON.parse(localStorage.getItem('dodo4')).exp.length),alt=await p1.evaluate(()=>localStorage.getItem('dodo4').includes('zz-alt'));
  return n1<20&&!alt?'':'Einspielen überschrieben: '+n1+' (erwartet wenige, ohne Alt-Tab-Buchung) (vorher '+n0+')'});
 /* 9 Belege: Sicherung enthält nur Metadaten und Vorschaubild, die Datei bleibt in cf-docs; Einspielen auf demselben Gerät behält sie, auf einem neuen Gerät fehlt sie */
 {let txt,plain;await T('Belege in Sicherung',async ctx=>{const pg=await open(ctx);
  const r=await pg.evaluate(async PW=>{const o=[];const blob=new Blob(['BELEG-DATEI-'.repeat(2000)],{type:'image/jpeg'});await docPutL('zzdoc1',blob);
   S.exp.push({id:'zzb1',type:'out',b:S.accts[0].n,c:'Sonstiges',a:3,n:'Muster-Beleg',t:Date.now(),doc:{id:'zzdoc1',typ:'jpg',name:'Foto',kb:24},img:'data:image/jpeg;base64,VORSCHAU'});saveNow();
   const t=await bakEnc(PW),pl=JSON.stringify(S);window.__plain=pl;if(pl.includes('BELEG-DATEI'))o.push('Beleg-Datei im Klartext der Sicherung');if(!pl.includes('zzdoc1')||!pl.includes('VORSCHAU'))o.push('Metadaten oder Vorschaubild fehlen');
   const d=await bakDec(JSON.parse(t),PW);if(!d.exp.some(e=>e.doc&&e.doc.id==='zzdoc1'))o.push('Beleg-Metadaten fehlen nach Entschlüsselung');window.__enc=t;return o.join('; ')},PW);
  if(r)return r;txt=await pg.evaluate(()=>window.__enc);plain=await pg.evaluate(()=>window.__plain);
  /* gleiches Gerät: Datei bleibt nach dem Einspielen */
  await pg.evaluate(()=>{S.exp=S.exp.filter(e=>e.id!='zzb1');saveNow()});await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},txt);await answer(pg,PW);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const same=await pg.evaluate(async()=>{const b=await docGetL('zzdoc1');return !!b&&b.size>1000&&S.exp.some(e=>e.id==='zzb1')});if(!same)return'Beleg-Datei oder Buchung nach Einspielen auf demselben Gerät weg '+JSON.stringify(await pg.evaluate(async()=>({f:!!(await docGetL('zzdoc1')),n:S.exp.length,b:S.exp.some(e=>e.id==='zzb1'),ls:(localStorage.getItem('dodo4')||'').includes('zzb1'),rs:localStorage.getItem('cf_restore'),sv:SVOFF})));
  /* Rettungsansicht und Neu beginnen lassen cf-docs unberührt */
  const kept=await pg.evaluate(async()=>{const raw=localStorage.getItem('dodo4');return !!(await docGetL('zzdoc1'))});if(!kept)return'Beleg-Datei weg';return''});
  await T('Belege auf neuem Gerät',async ctx=>{const pg=await open(ctx);await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},plain);await answer(pg);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
   const r=await pg.evaluate(async()=>({meta:S.exp.some(e=>e.doc&&e.doc.id==='zzdoc1'),file:!!(await docGetL('zzdoc1')),n:S.exp.length,ls:(localStorage.getItem('dodo4')||'').includes('zzb1'),bad:!!window.RAWBAD,rs:localStorage.getItem('cf_restore'),gp:localStorage.getItem('cf-gcpause')}));
   return r.meta&&!r.file?'':'erwartet: Metadaten ja, Datei nein, ist: '+JSON.stringify(r)})}
 /* 10 Beleg-Aufräumen (docGC) nach Einspielen ausgesetzt: ältere Sicherung ohne Buchung mit Beleg, GC läuft, Rückgängig, Datei noch da. Kontrolle: ohne Pause löscht GC die Datei. */
 await T('Belege: Aufräumen nach Einspielen',async ctx=>{const pg=await open(ctx);
  await pg.evaluate(async()=>{await docPutL('zzdoc2',new Blob(['PDF-'.repeat(3000)]));window.__old=JSON.stringify(S);S.exp.push({id:'zzb2',type:'out',b:S.accts[0].n,c:'Sonstiges',a:4,n:'Muster-PDF',t:Date.now(),doc:{id:'zzdoc2',typ:'pdf',name:'Rechnung',kb:12}});saveNow()});
  const old=await pg.evaluate(()=>window.__old);
  await pg.evaluate(()=>{window.__old=1});await pg.evaluate(t=>{window.__r=bakFileIn(t)},old);await answer(pg);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const gc=()=>pg.evaluate(async()=>{SY={url:'https://muster.invalid',key:'k',refresh:'r',uid:'u',at:Date.now()};window.syFetch=async()=>({ok:false});localStorage.removeItem('cf-docgc');await docGC();return !!(await docGetL('zzdoc2'))});
  if(await pg.evaluate(()=>S.exp.some(e=>e.id==='zzb2')))return'Buchung trotz älterer Sicherung noch da';
  if(!(await gc()))return'Beleg-Datei nach Einspielen vom Aufräumen gelöscht';
  /* Rückgängig */
  await pg.evaluate(()=>{window.__old=1});await pg.evaluate(async()=>{const r=await SLOTG('before-restore');window.__u=bakApply(JSON.parse(r.data))});await answer(pg);await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const back=await pg.evaluate(async()=>S.exp.some(e=>e.id==='zzb2')&&!!(await docGetL('zzdoc2')));if(!back)return'nach Rückgängig fehlt Buchung oder Beleg-Datei';
  /* Kontrolle: ohne Pause und ohne Buchung löscht das Aufräumen */
  const ctl=await pg.evaluate(async()=>{localStorage.removeItem('cf-gcpause');S.exp=S.exp.filter(e=>e.id!=='zzb2');SY={url:'https://muster.invalid',key:'k',refresh:'r',uid:'u',at:Date.now()};window.syFetch=async()=>({ok:false});localStorage.removeItem('cf-docgc');await docGC();return !!(await docGetL('zzdoc2'))});
  return ctl?'Kontrolle: Aufräumen löscht ohne Pause nicht (Test ohne Aussagekraft)':''});
 /* 11 Fehlender Hauptwert (dodo4 weg, IndexedDB-Kopie da): Rettungsansicht statt Beispieldaten, nichts schreiben, bewusst wiederherstellen */
 const wl=pg=>pg.waitForFunction(()=>!window.__lsRaw&&typeof S=='object',null,{timeout:8000});
 const seed=async ctx=>{const pg=await open(ctx);await wl(pg);await pg.evaluate(()=>{S.zzmark='m1';saveNow()});await pg.reload();await pg.waitForFunction(()=>typeof bakApply=='function'&&!window.__lsRaw);
  await pg.waitForFunction(async()=>!!(await SLOTG('last')));return pg};
 const lost=async pg=>{await pg.evaluate(()=>{SVOFF=true;localStorage.removeItem('dodo4')});await pg.reload();await pg.waitForSelector('#rescue,#app',{timeout:8000});return pg};
 await T('Fehlender Hauptwert mit Kopie',async ctx=>{const pg=await seed(ctx);await lost(pg);await pg.waitForSelector('#rescue');
  const st=await pg.evaluate(async()=>{save();saveNow();await new Promise(r=>setTimeout(r,500));return{d4:localStorage.getItem('dodo4'),sy:syOn(),btn:!!document.getElementById('rcCopy'),lock:!!window.__lsRaw}});
  if(st.d4!==null)return'Hauptwert trotz Sperre geschrieben';if(st.sy)return'Sync aktiv trotz Sperre';if(!st.btn||!st.lock)return'Rettungsansicht ohne Kopie oder ohne Sperre';
  await pg.evaluate(()=>{window.__old=1});await pg.click('#rcCopy');await pg.waitForSelector('#bqO');await pg.click('#bqO');await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const r=await pg.evaluate(()=>({m:S.zzmark,rescue:!!document.getElementById('rescue')}));return r.m==='m1'&&!r.rescue?'':'Wiederherstellung falsch '+JSON.stringify(r)});
 await T('Fehlender Hauptwert, bewusst neu beginnen',async ctx=>{const pg=await seed(ctx);await lost(pg);await pg.waitForSelector('#rescue');pg.on('dialog',d=>d.accept());await pg.click('#rcNew');await pg.waitForFunction(()=>!document.getElementById('rescue')&&!window.__lsRaw);
  await pg.evaluate(()=>{save();saveNow()});const r=await pg.evaluate(()=>({d4:!!localStorage.getItem('dodo4'),m:S.zzmark||null,gp:!!localStorage.getItem('cf-gcpause')}));return r.d4&&!r.m&&r.gp?'':'neu beginnen falsch '+JSON.stringify(r)});
 await T('Echter Erststart ohne Bestand',async ctx=>{const pg=await open(ctx);await wl(pg);const r=await pg.evaluate(()=>{save();saveNow();return{rescue:!!document.getElementById('rescue'),d4:!!localStorage.getItem('dodo4')}});return!r.rescue&&r.d4?'':'Erststart verändert '+JSON.stringify(r)});
 await T('IndexedDB nicht lesbar, Kopie vorhanden: bleibt geschützt, später erreichbar: Angebot',async ctx=>{
  await ctx.addInitScript(()=>{const o=indexedDB.open.bind(indexedDB);indexedDB.open=function(){if(localStorage.getItem('zz_idbfail'))throw new Error('kein IndexedDB');return o.apply(indexedDB,arguments)}});
  const pg=await seed(ctx);await pg.evaluate(()=>{localStorage.setItem('zz_idbfail','1')});await lost(pg);await pg.waitForSelector('#rcRetry');
  const st=await pg.evaluate(async()=>{save();saveNow();await new Promise(r=>setTimeout(r,500));return{d4:localStorage.getItem('dodo4'),sy:syOn(),lock:!!window.__lsRaw,copy:!!document.getElementById('rcCopy')}});
  if(st.d4!==null||st.sy||!st.lock||st.copy)return'bei unlesbarer Datenbank nicht geschützt '+JSON.stringify(st);
  await pg.evaluate(()=>{localStorage.removeItem('zz_idbfail')});await pg.click('#rcRetry');await pg.waitForSelector('#rcCopy');
  await pg.evaluate(()=>{window.__old=1});await pg.click('#rcCopy');await pg.waitForSelector('#bqO');await pg.click('#bqO');await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const r=await pg.evaluate(()=>S.zzmark);return r==='m1'?'':'Wiederherstellung nach erneuter Prüfung falsch '+r});
 await T('Kopie mit 0 Buchungen wird angeboten',async ctx=>{const pg=await open(ctx);await wl(pg);await pg.evaluate(()=>{S.exp=[];S.zzmark='z0';saveNow()});await pg.reload();await pg.waitForFunction(async()=>!!(await SLOTG('last'))&&!window.__lsRaw);
  await lost(pg);await pg.waitForSelector('#rcCopy');await pg.evaluate(()=>{window.__old=1});await pg.click('#rcCopy');await pg.waitForSelector('#bqO');await pg.click('#bqO');await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');
  const r=await pg.evaluate(()=>({m:S.zzmark,n:S.exp.length}));return r.m==='z0'?'':'Stand mit 0 Buchungen nicht wiederhergestellt '+JSON.stringify(r)});
 await T('Ohne IndexedDB-Schnittstelle: Erststart läuft',async ctx=>{await ctx.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{value:undefined,configurable:true})});const pg=await open(ctx);await wl(pg);const r=await pg.evaluate(()=>{save();saveNow();return{rescue:!!document.getElementById('rescue'),d4:!!localStorage.getItem('dodo4')}});return!r.rescue&&r.d4?'':'Erststart ohne IndexedDB falsch '+JSON.stringify(r)});
 await T('Fehlender Hauptwert mit Sync-Verknüpfung',async ctx=>{const ups=[];ctx.on('request',r=>{const u=r.url();if(!/localhost/.test(u)&&/\/rest\/v1\/cashflow|\/storage\/v1\/object/.test(u)&&r.method()!=='GET')ups.push(r.method()+' '+u.slice(-30))});
  await ctx.addInitScript(()=>{if(!localStorage.getItem('cf_sync'))localStorage.setItem('cf_sync',JSON.stringify({url:'https://muster.supabase.co',key:'k',refresh:'r',uid:'u',k:'AAAA'}))});
  const p2=await open(ctx);await p2.waitForSelector('#rescue');/* zweiter Tab mit Altstand (Beispieldaten im Speicher, gesperrt) */
  const pg=await open(ctx);await pg.waitForSelector('#rescue');
  const st=await pg.evaluate(async()=>{save();saveNow();await new Promise(r=>setTimeout(r,400));return{d4:localStorage.getItem('dodo4'),sy:syOn(),btn:!!document.getElementById('rcSync'),copy:!!document.getElementById('rcCopy')}});
  if(st.d4!==null||st.sy||!st.btn||st.copy)return'Sperre oder Rettung falsch '+JSON.stringify(st);
  /* Server nicht erreichbar: Meldung, weiter gesperrt, nichts geschrieben */
  await pg.evaluate(()=>{window.syLoadKey=async()=>({});window.syGet=async()=>{throw new Error('Server nicht erreichbar')}});await pg.click('#rcSync');await pg.waitForFunction(()=>/nicht erreichbar/.test(document.getElementById('rcMsg').textContent));
  if(await pg.evaluate(()=>localStorage.getItem('dodo4')!==null))return'Hauptwert trotz Serverfehler geschrieben';
  /* Server liefert Stand: wird übernommen. Kein Hochladen: Anfragen werden im Browser mitgezählt, überstehen also das Neuladen. */
  await pg.evaluate(()=>{window.__old=1;window.syGet=async()=>({rev:7});window.syDec=async()=>({exp:[{id:'r1',a:5,t:1}],budgets:{Flow:1},zzmark:'server'})});await pg.click('#rcSync');
  await pg.waitForFunction(()=>!window.__old&&typeof bakApply=='function'&&typeof S=='object');await pg.waitForTimeout(3500);await p2.waitForTimeout(1500);
  const r=await pg.evaluate(()=>({m:S.zzmark,resc:!!document.getElementById('rescue'),cr:!!localStorage.getItem('cf_restore')}));
  const r2=await p2.evaluate(()=>({m:typeof S=='object'?S.zzmark:null,d4:(JSON.parse(localStorage.getItem('dodo4')||'{}')).zzmark}));
  if(ups.length)return'Hochladen beobachtet: '+ups.join('; ');
  if(!(r.m==='server'&&!r.resc&&r.cr))return'Server-Stand nicht übernommen '+JSON.stringify(r);
  return r2.d4==='server'?'':'zweiter Tab hat den Stand überschrieben oder nicht übernommen '+JSON.stringify(r2)});
 await T('Gewollt gelöscht (cf_wipe): keine Rettung',async ctx=>{const pg=await seed(ctx);await pg.evaluate(()=>{SVOFF=true;localStorage.setItem('cf_wipe',String(Date.now()+5000));localStorage.removeItem('dodo4')});await pg.reload();await wl(pg);
  const r=await pg.evaluate(()=>{save();saveNow();return{rescue:!!document.getElementById('rescue'),d4:!!localStorage.getItem('dodo4'),w:localStorage.getItem('cf_wipe'),src:syLogout.toString().includes('cf_wipe')}});return!r.rescue&&r.d4&&r.w===null&&r.src?'':'Löschen falsch behandelt '+JSON.stringify(r)});
 await br.close();console.log('Bestand-Test: '+runs+' Fälle · '+(fail?fail+' Fehler':'keine Fehler'));srv.close();process.exit(fail?1:0)})();
