#!/usr/bin/env node
/* Plausibilitätsprüfung: lädt die App mit Testdaten unter verschiedenen Stichtagen und Monatsbeginnen
   und prüft die Regeln aus plausiRun in js/06-tools.js (Toleranz 1 Cent).
   node tools/plausi.js            alle Szenarien
   node tools/plausi.js --quick    Kurzlauf (läuft in bump.sh mit)
   node tools/plausi.js --data CashFlow-Sicherung.json   zusätzlich mit echtem Export (bleibt lokal, nie ins Repo!)
   Exit 1 bei Fehlern, Warnungen brechen nicht ab. */
const fs=require('fs'),path=require('path');
let pw;try{pw=require('playwright')}catch(e){console.log('Plausi: Playwright fehlt – Prüfung übersprungen.');process.exit(0)}
const ROOT=path.resolve(__dirname,'..'),URL='file://'+ROOT+'/index.html',RULES='';/* Regeln liegen in js/06-tools.js (plausiRun) */
const A=process.argv.slice(2),quick=A.includes('--quick'),di=A.indexOf('--data'),dataFile=di>=0?A[di+1]:null;
/* Stichtage: heute, Monatsende/-anfang, Schaltjahr, Zeitumstellung (Europe/Berlin) */
const DAYS=quick?['2026-11-17T12:00','2026-11-30T23:30']:['2026-11-17T12:00','2026-11-30T23:30','2026-12-01T00:30','2028-02-29T12:00','2026-10-25T02:30','2027-03-28T03:30','2026-12-31T23:59'];
/* Monatsbeginn: Kalendermonat und Gehaltstag und letzter Werktag ('lw', Gehaltstag) */
const STARTS=quick?[1,'lw']:[1,25,28,'lw'];
/* zusätzliche Buchungen: Umbuchungen, Centbeträge, Geplantes */
const EXTRA=`(()=>{const k=S.accts.find(a=>a.kind=='konto'),bs=S.accts.filter(a=>a.kind!='konto'),sf=S.accts.find(a=>isStock(a.n)),T=Date.now(),D=864e5,P=period(0);
  const t=d=>Math.max(P.s.getTime()+36e5,Math.min(T-6e4,T-d*D));
  if(k&&sf)S.exp.push({id:uid(),type:'tr',b:k.n,to:sf.n,c:'Sparen',a:100,n:'Plausi Umbuchung',t:t(2)});
  if(bs.length>1)S.exp.push({id:uid(),type:'tr',b:bs[0].n,to:bs[1].n,c:'',a:20,n:'Plausi Topf→Topf',t:t(1)});
  if(bs[0])S.exp.push({id:uid(),type:'out',b:bs[0].n,c:'Sonstiges',a:0.1,n:'Plausi 0,10',t:t(1)},{id:uid(),type:'out',b:bs[0].n,c:'Sonstiges',a:0.2,n:'Plausi 0,20',t:t(1)});
  if(bs[0])S.exp.push({id:uid(),type:'out',b:bs[0].n,c:'Sonstiges',a:50,n:'Plausi geplant',t:T+3*D});
  if(k)S.exp.push({id:uid(),type:'in',b:k.n,c:'',a:77,n:'Plausi Abgleich',t:t(1),corr:true},{id:uid(),type:'out',b:k.n,c:'',a:19,n:'Plausi Abgleich',t:t(1),corr:true});/* v513: Kontoabgleich zählt weder in Buchungen noch im Rückblick */
  if(k)S.exp.push({id:uid(),type:'out',b:k.n,c:'Sonstiges',a:5000,n:'Plausi ins Minus',t:t(0)});})()`;

/* Szenario Monatswechsel (Stichtag = letzter Werktag): Gehalt und eine Umbuchung heute, Zuweisungen und Fixkosten morgen */
const WECHSEL=`(()=>{const k=S.accts.find(a=>a.kind=='konto'),bs=S.accts.filter(a=>a.kind=='budget'),T=Date.now(),tm=new Date();tm.setHours(0,0,0,0);const M=tm.getTime()+864e5+12*36e5;
  S.exp=S.exp.filter(e=>e.t<period(0).s.getTime());
  S.exp.push({id:uid(),type:'in',b:k.n,a:3000,n:'Gehalt',t:T-36e5});
  const sa=sinkAcc();if(sa)S.exp.push({id:uid(),type:'tr',b:k.n,to:sa,a:600,c:'',n:'Umbuchung heute',t:T-6e4});
  bs.filter(b=>!isStock(b.n)).forEach(b=>S.exp.push({id:uid(),type:'tr',b:k.n,to:b.n,alloc:true,a:400,n:'Zuteilung',t:M}));
  S.exp.push({id:uid(),type:'out',b:k.n,a:975,c:'Sonstiges',n:'Miete morgen',t:M});if(bs[0])S.exp.push({id:uid(),type:'out',b:bs[0].n,a:30,c:'Sonstiges',n:'Plan morgen',t:M})})()`;
/* Szenario-Regeln Monatswechsel: nur Buchungen bis heute, Vormonatsrest bleibt, Zuweisung von morgen zählt nicht */
const WCHK=`(()=>{const R=[],B='Monatswechsel',ok=(regel,c,msg)=>R.push({bereich:B,regel,ok:!!c,msg:c?'':msg}),P=period(0),T=Date.now(),r2=v=>Math.round(v*100)/100;
  const bud=BUDG.filter(b=>!isK(b)&&!isStock(b));
  bud.forEach(b=>{const c=calc(b),pr=calc(b,-1),soll=r2(Math.max(pr.rest,0));ok('Budget '+b+': heute nur Vormonatsrest (Zuweisung von morgen zählt nicht)',Math.abs(c.total-soll)<.01,'total '+c.total+' statt '+soll);
    ok('Budget '+b+': Tagesbetrag = Rest / Tage bis Zuteilung',Math.abs(c.tag-c.rest/Math.max(1,fundLeft(P,b)||1))<.01,'tag '+c.tag)});
  const sa=sinkAcc();if(sa){const c=calc(sa),pr=calc(sa,-1),soll=r2(pr.rest+600);ok('Sinking: Übertrag + heutige Umbuchung, ohne Zuweisung von morgen',Math.abs(c.total-soll)<.01,'total '+c.total+' statt '+soll);ok('Sinking: nur echte Buchungen, keine automatische Monatszuweisung',!S.sinkReal||period(0).s.getTime()<S.sinkReal||Math.abs(budFor(sa,period(0)))<.01,'budFor '+budFor(sa,period(0)))}
  const k=S.accts.find(a=>a.kind=='konto'),A=S.exp.filter(e=>e.t<=T&&!e.corr);
  tab='dash';curB=null;render();const v=(document.querySelector('#app .view')||document.body).innerText;
  ok('Heute: „bis Zuteilung“ statt Monatsende, 1 Tag',/bis Zuteilung/.test(v),'Beschriftung fehlt');
  const TF=todayFree();ok('Heute: Tage = Tage bis Zuteilung',TF.left===1,'Tage '+TF.left);
  bud.forEach(b=>{curB=b;render();const t=document.querySelector('#app .view').innerText,c=calc(b);ok('Detail '+b+': übrig von = Vormonatsrest',t.includes('übrig von '+eur0(c.total)),'Detail zeigt anderes Budget')});curB=null;
  tab='list';render();const l=document.querySelector('#app .view').innerText;const inn=A.filter(e=>e.type=='in'&&inP(e,P)).reduce((s,e)=>s+e.a,0);
  ok('Buchungen: Rein ohne Geplantes',l.includes('Rein '+eur0(inn)),'Rein weicht ab');
  const kb=calc(k.n);ok('Konto: Stand heute ohne Buchungen von morgen',Math.abs(kb.rest-(kb.total))<.01&&kb.rest<=kb.total,'Konto '+kb.rest);
  return R})()`;
/* Stufe 2: dieselbe Zahl an jedem Ort – Heute gegen calc() */
const DASH=`(()=>{tab='dash';render();const v=(document.querySelector('#app .view')||document.body).innerText,R=[],B='Konten & Budgets · Heute',P=period(0),T=new Date().setHours(0,0,0,0),HZ=BUDG.filter(b=>!isK(b)&&!isTabu(b)&&!isStock(b)).map(b=>fundAt(P,b)).filter(Boolean).sort((x,y)=>x-y)[0]||0,left=HZ?Math.max(1,Math.round((HZ-T)/864e5)):Math.max(P.left||1,1);
  const after=l=>{const m=v.match(new RegExp(l+'\\\\s*\\\\n\\\\s*([^\\\\n]+)'));return m?m[1].trim():null};
  const sp=BUDG.filter(b=>!isK(b)&&!isTabu(b)&&!isStock(b)),tot=sp.reduce((s,b)=>s+calc(b).rest,0);
  const FU=expV(Date.now(),P.e.getTime()).filter(e=>e.t>Date.now()&&inP(e,P)&&(!HZ||e.t<HZ)&&!e.corr);/* v501: Geplantes bis Monatsende ist reserviert */const frei=sp.reduce((s,b)=>{const c=calc(b),td=S.exp.filter(e=>e.type=='out'&&e.b==b&&!e.corr&&e.t>=T&&e.t<=Date.now()&&inP(e,P)).reduce((x,e)=>x+e.a,0),pl=FU.filter(e=>e.b==b&&(e.type=='out'||(e.type=='tr'&&!e.alloc&&!BUDG.includes(e.to)))).reduce((x,e)=>x+(+e.a||0),0),d=Math.max(0,c.rest-pl+td)/left;return s+d-td},0)-FU.reduce((s,e)=>s+(isSpar(e)&&!sp.includes(e.b)?(+e.a||0):0),0)/left;/* v509: geplante Umbuchung aufs Vermögen aus Konten ohne Tagesbudget */
  const chk=(regel,ist,soll)=>R.push({bereich:B,regel,ok:ist==soll,msg:ist==soll?'':'angezeigt '+ist+', berechnet '+soll});
  if(v.includes('Übrig im Monat'))chk('„Übrig im Monat“ = Summe der Budget-Reste',(v.match(/Übrig im Monat[^\\n]*\\n(?:[^\\n]*Tage?\\n)?\\s*([^\\n]*€)/)||[])[1],eur(tot));
  if(v.includes('Heute noch frei'))chk('„Heute noch frei“ = Summe der Tagesbeträge',after('Heute noch frei'),eur(frei));
  const miss=sp.filter(b=>!WH(b)&&!v.includes(eur(calc(b).rest))).map(b=>b+' '+eur(calc(b).rest));
  R.push({bereich:B,regel:'Budget-Reste wie berechnet angezeigt',ok:!miss.length,msg:miss.join(' | ')});return R})()`;
(async()=>{const br=await pw.chromium.launch();let fail=0,warn=0,runs=0;const seen={};
  const run=async(label,day,start,raw,more)=>{const ctx=await br.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'}),pg=await ctx.newPage(),errs=[];
    pg.on('pageerror',e=>errs.push(e.message));await pg.clock.setFixedTime(new Date(day));
    await pg.route(/^https?:/,r=>r.abort());
    if(raw)await pg.addInitScript(s=>{if(!sessionStorage.getItem('pl')){sessionStorage.setItem('pl',1);localStorage.setItem('dodo4',s)}},raw);
    await pg.goto(URL);await pg.waitForFunction(()=>typeof S=='object'&&typeof calc=='function');
    if(!raw){await pg.evaluate(`${start=='lw'?'S.startLW=true':'S.start='+start};S.since=period(-12).s.getTime();S.closed=[];${EXTRA};${more||''};applyRec();saveNow()`);await pg.reload();await pg.waitForFunction(()=>typeof calc=='function')}
    let res;try{res=await pg.evaluate(RULES+'\nplausiRun()')}catch(e){res=[{bereich:'Ablauf',regel:'Prüfung lief durch',ok:false,msg:e.message.split('\n')[0]}]}
    if(more)try{res.push(...await pg.evaluate(WCHK))}catch(e){res.push({bereich:'Monatswechsel',regel:'Szenario lesbar',ok:false,msg:e.message.split('\n')[0]})}
    try{res.push(...await pg.evaluate(DASH))}catch(e){res.push({bereich:'Ansichten',regel:'Heute lesbar',ok:false,msg:e.message.split('\n')[0]})}
    if(errs.length)res.push({bereich:'Ablauf',regel:'Keine JS-Fehler',ok:false,msg:errs.slice(0,3).join(' | ')});
    runs++;res.filter(r=>!r.ok).forEach(r=>{const key=r.regel+'|'+r.msg;r.warn?warn++:fail++;if(seen[key]){seen[key]++;return}seen[key]=1;
      console.log(`${r.warn?'WARNUNG':'FEHLER '} [${label}] ${r.bereich} · ${r.regel}\n         ${r.msg}`)});
    await ctx.close();return res.length};
  let n=0;for(const d of DAYS)for(const s of STARTS)n=await run(`${d.replace('T',' ')} · Beginn ${s}.`,d,s,null);
  /* Monatswechsel: neuer Finanzmonat hat heute begonnen, Zuweisungen/Fixkosten kommen morgen, einzelne Umbuchungen schon heute */
  for(const d of ['2026-11-30T12:00','2026-11-30T23:30'])n=await run(`${d.replace('T',' ')} · Monatswechsel, Zuweisung morgen`,d,'lw',null,WECHSEL);
  /* Regressionen: Sommerzeit-Tagesindex (v531), Nachholbuchung am Monatsletzten bleibt im eigenen Monat (v531), Schuldenfrei mit Sonderzeichen (v531) */
  const REG=async(label,day,js)=>{const ctx=await br.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'}),pg=await ctx.newPage();await pg.clock.setFixedTime(new Date(day));await pg.route(/^https?:/,r=>r.abort());
    await pg.goto(URL);await pg.waitForFunction(()=>typeof S=='object'&&typeof calc=='function');runs++;let m='';try{m=await pg.evaluate(js)}catch(e){m='Fehler: '+e.message.split('\n')[0]}
    if(m){fail++;console.log(`FEHLER  [${label}] ${m}`)}await ctx.close()};
  /* v533: Zuweisungstag erreicht (01.12., Zuweisung/Gehalt als „morgen“ vom 30.11. erfasst, Uhrzeit 12:00): schon ab 0 Uhr gilt das neue Budget */
  /* v536: Budgets als Konten – Rest des Vormonats wird übertragen (auch nach Umstellung von „umbuchen“) */
  await REG('Budget-Restübertrag','2026-12-02T09:00',`(()=>{const o=[];S.since=period(-1).s.getTime();S.carryAll1=false;S.accts.forEach(a=>{if(a.kind=='budget')a.rest='umbuchen'});ensureFlags();S.accts.filter(a=>a.kind=='budget'&&!isStock(a.n)&&a.rolle!='vermoegen').forEach(a=>{if(!isCarry(a))o.push(a.n+' überträgt nicht');const c=calc(a.n,0),v=calc(a.n,-1);if(Math.abs((c.carry||0)-Math.max(v.rest,0))>0.005)o.push(a.n+': Übertrag '+c.carry+' statt '+Math.max(v.rest,0))});return o.join('; ')})()`);
  /* v535: über Rücklagen angesparte Zahlung, heute fällig (250 €): Rückbuchung aus der Rücklage senkt „verplant“, Heute zeigt nicht −250 */
  await REG('Rücklagen-Zahlung heute','2026-12-01T07:53',`(()=>{S.start=1;S.startLW=true;const bs=S.accts.filter(a=>a.kind=='budget'&&!isStock(a.n));if(!bs.length)return '';const b=bs[0].n,M=new Date();M.setHours(12,0,0,0);const p0=todayFree().B.find(y=>y.b==b).plan;S.accts.push({n:'RL-Test',kind:'budget',rolle:'ruecklage'});S.exp.push({id:uid(),type:'out',b,c:'Versicherung',a:250,n:'Jahresbeitrag',t:M.getTime()},{id:uid(),type:'tr',b:'RL-Test',to:b,a:250,n:'Rücklagen: Jahresbeitrag',c:'',t:M.getTime()+1,rlp:'x',pk:'x'});const x=todayFree().B.find(y=>y.b==b);return x&&Math.abs(x.plan-p0)>0.005?'verplant '+x.plan+' statt '+p0+' trotz Rückbuchung aus der Rücklage':''})()`);
  for(const d of ['2026-12-01T00:30','2026-12-01T06:13'])await REG('Zuweisungstag '+d,d,`(()=>{S.start=1;S.startLW=true;const k=S.accts.find(a=>a.kind=='konto'),bs=S.accts.filter(a=>a.kind=='budget'&&!isStock(a.n)),M=new Date();M.setHours(12,0,0,0);const o=[];S.exp=S.exp.filter(e=>e.t<period(0).s.getTime());bs.forEach(b=>S.exp.push({id:uid(),type:'tr',b:k.n,to:b.n,alloc:true,a:400,n:'Zuteilung',t:M.getTime()}));S.exp.push({id:uid(),type:'in',b:k.n,a:3000,n:'Gehalt',t:M.getTime()});bs.forEach(b=>{if(fundWait(period(0),b.n))o.push(b.n+' wartet noch auf die Zuweisung von heute')});return o.join('; ')})()`);
  for(const d of ['2027-03-29T10:00','2027-03-30T23:30','2026-10-26T00:30'])await REG('Tagesindex '+d,d,`(()=>{const o=[];for(const st of [1,25,28]){S.start=st;S.startLW=false;const p=period(0),dd=new Date(now.getFullYear(),now.getMonth(),now.getDate()),k=Math.round((Date.UTC(dd.getFullYear(),dd.getMonth(),dd.getDate())-Date.UTC(p.s.getFullYear(),p.s.getMonth(),p.s.getDate()))/864e5)+1;if(p.idx!=k)o.push('Beginn '+st+': Tag '+p.idx+' statt '+k);if(p.left!=p.len-k+1)o.push('Beginn '+st+': noch '+p.left+' Tage statt '+(p.len-k+1));for(let i=0;i<p.len;i++){const d=dayAt(p.s,i);if(d.getHours()!==0){o.push('Beginn '+st+': Tag '+(i+1)+' beginnt nicht um 0 Uhr');break}}const l=dayAt(p.e,-1),ex=new Date(p.e.getFullYear(),p.e.getMonth(),p.e.getDate()-1);if(l.getDate()!==ex.getDate())o.push('Beginn '+st+': letzter Tag falsch')}return o.join('; ')})()`);
  await REG('Nachholbuchung am Monatsletzten','2026-12-03T10:00',`(()=>{S.start=1;S.startLW=false;S.since=period(-12).s.getTime();const b=S.accts.find(a=>a.kind=='budget'&&!isStock(a.n)).n;S.rec=S.rec||[];S.rec.push({id:'rt',type:'out',b,a:10,day:31,n:'PLAUSI Miete',c:'Sonstiges'});S.recRun={pk:'2026-10-01',ids:S.rec.map(r=>r.id)};applyRec();const e=S.exp.find(x=>x.rid=='rt');if(!e)return 'nicht gebucht';const p=period(-1);return inP(e,p)?'':'Buchung vom 30.11. liegt im falschen Monat'})()`);
  await REG('Schuldenfrei Sonderzeichen','2026-11-17T12:00',`(()=>{const o=[];for(const m of ['C++','Kredit (alt','[x','a.b']){try{debtInfo({id:'dx',n:'T',total:100,rate:10,start:'2026-10-01',match:m})}catch(e){o.push('Suchbegriff '+m+': '+e.message)}}return o.join('; ')})()`);
  for(const d of ['2026-11-30T12:00','2027-03-30T12:00'])await REG('Zinsen Tageszahl '+d,d,`(()=>{const a=S.accts[0];S.exp=[];a.start=36500;a.baseD=0;a.rates=[{from:'2026-10-01',p:3.65}];Object.keys(ZM).forEach(k=>delete ZM[k]);const n=Math.round((dayStart(Date.now())-new Date('2026-10-01T00:00'))/864e5),soll=36500*(Math.pow(1.0001,n)-1),ist=zinsAt(a.n,Date.now());return Math.abs(ist-soll)<.02?'':'Zinsen '+ist+' statt '+soll.toFixed(2)})()`);
  /* v581: Rückzahlungen (auch mit Zukunftsdatum, mit/ohne Fälligkeit) zählen in Buchungen › Geplant (Anzahl, +Betrag, Summe) und auf Heute („erwartet“) */
  await REG('Rückzahlungen in Geplant und Heute','2026-12-06T12:00',`(()=>{const o=[],b=S.accts.find(a=>a.kind=='budget'&&!isStock(a.n)).n,D=864e5,T=Date.now(),d=n=>new Date(T+n*D).toISOString().slice(0,10);S.start=1;S.startLW=false;S.exp=[];
    const rf=(id,a,due,t)=>({id,type:'out',b,c:'Sonstiges',a,t,n:'RF '+id,rf:{who:'Lisa',a,due}});
    S.exp.push(rf('r1',50,d(10),T-D),rf('r2',40,d(12),T+3*D));const base=todayFree();
    tab='list';off=0;curB=null;render();const v=document.querySelector('#app .view').innerText;
    const gm=v.match(/Geplant\\s*\\n\\s*(\\d+)/);if(!gm||+gm[1]<3)o.push('Geplant-Zeile zählt Rückzahlungen nicht ('+(v.match(/Geplant[^\\n]*\\n[^\\n]*/)||[''])[0]+')');
    if(!v.replace(/\\s/g,'').includes('+90€'))o.push('Geplant-Zeile ohne +90 €: '+JSON.stringify(v.slice(0,300)));
    if(!(todayFree().rf>=90))o.push('Heute „erwartet“ ohne Rückzahlungen: '+todayFree().rf);
    S.exp.forEach(e=>{if(e.rf)e.rf.got=true});if(todayFree().rf!==0)o.push('erhaltene Rückzahlung zählt noch');return o.join('; ')})()`);
  /* Sinking Funds ist ein Bestand (isStock), kein Monatsbudget, steht nicht in BUDG (CLAUDE.md, v579) */
  await REG('Sinking Funds ist Bestand','2026-12-06T12:00',`(()=>{const o=[],sa=sinkAcc();if(!sa)return '';if(!isStock(sa))o.push('sinkAcc nicht isStock');if(BUDG.includes(sa))o.push('Sinking steht in BUDG');if(todayFree().B.some(x=>x.b==sa))o.push('Sinking im Tagesbudget');return o.join('; ')})()`);
  /* Umbuchung Konto → Sinking ist weder Ausgabe noch Einnahme in Buchungen (Rein/Raus bleiben) */
  await REG('Umbuchung zählt nicht als Raus/Rein','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto'),sa=sinkAcc();if(!k||!sa)return '';const T=Date.now();S.exp=[];tab='list';off=0;curB=null;render();const a=document.querySelector('#app .view').innerText.match(/Raus\\s*([\\d.]+)/);S.exp.push({id:'u1',type:'tr',b:k.n,to:sa,c:'',a:123,n:'Umb',t:T-6e4});render();const z=document.querySelector('#app .view').innerText.match(/Raus\\s*([\\d.]+)/);return (a&&z&&a[1]!==z[1])?'Umbuchung ändert Raus ('+a[1]+' → '+z[1]+')':''})()`);
  /* v582: Rückzahlungen erscheinen auch im Konto-/Budget-Detail (Erwartet am Monatsende, Zeile „Rückzahlungen erwartet“) */
  await REG('Rückzahlungen im Konto-/Budget-Detail','2026-12-06T12:00',`(()=>{const o=[],b=S.accts.find(a=>a.kind=='budget'&&!isStock(a.n)).n,D=864e5,T=Date.now(),d=n=>new Date(T+n*D).toISOString().slice(0,10);S.start=1;S.startLW=false;S.exp=[{id:'r9',type:'out',b,c:'Sonstiges',a:60,t:T-D,n:'RF9',rf:{who:'Lisa',a:60,due:d(8)}}];
    const p=period(0),h=planSecH(b,calc(b),'x');if(!h.includes('Rückzahlungen erwartet'))o.push('Detail ohne Rückzahlungszeile');
    const h0=(S.exp[0].rf.got=true,planSecH(b,calc(b),'x'));if(h0.includes('Rückzahlungen erwartet'))o.push('erhaltene Rückzahlung bleibt stehen');
    S.exp[0].rf.got=false;const k=planSecH(b,calc(b),'x').match(/<b class="[^"]*">([^<]*)<\\/b>/);S.exp[0].rf.got=true;const k0=planSecH(b,calc(b),'x').match(/<b class="[^"]*">([^<]*)<\\/b>/);
    if(k&&k0&&k[1]===k0[1])o.push('Erwartet-Stand ändert sich nicht durch Rückzahlung');return o.join('; ')})()`);
  /* v586/587: Vermögens-Prognose reicht standardmäßig 12 Monate, egal welcher Zeitraum gewählt ist; Horizont 3/6/12/24/60 einstellbar */
  await REG('Vermögens-Prognose 12 Monate','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto');k.rolle='vermoegen';k.start=1000;k.baseD=0;k.rates=[{from:'2026-01-01',p:4}];S.exp=[];S.rec=[{id:'p1',type:'in',b:k.n,a:100,n:'Rate',c:'x',day:15,freq:'m',start:'2026-01-01'}];Object.keys(ZM).forEach(x=>delete ZM[x]);const o=[];for(const r of ['1m','3m','ytd']){vRange=r;const h=vaultChart(vaultSeries(),vaultCash(),true);if(!/12 Monaten/.test(h)||!/Prognose/.test(h))o.push(r+' ohne 12-Monats-Prognose')}for(const m of [3,24,60]){S.vaultHz=m;vRange='3m';const h=vaultChart(vaultSeries(),vaultCash(),true);if(!new RegExp('In '+m+' Monaten').test(h))o.push('Horizont '+m+' fehlt')}S.vaultHz=60;vRange='3m';{const m=vaultChart(vaultSeries(),vaultCash(),true).match(/Sparplan &amp; geplant<.span><b>([^<]*)</),v=m?parseInt(m[1].replace(/[.]/g,'')):0;if(v<5500)o.push('60 Monate: geplante Raten nur '+v+' statt ca. 5.900')}S.vaultHz=7;vRange='3m';if(!/In 12 Monaten/.test(vaultChart(vaultSeries(),vaultCash(),true)))o.push('ungültiger Horizont nicht auf 12 gesetzt');return o.join('; ')})()`);
  /* v589: Chart, Prognose, Kacheln und Zinsinfo des Vermögens liegen im Kontodetail des Sparkontos, auf dem Vermögen-Reiter nur die Kontozeile; Zinsen bleiben anpassbar */
  await REG('Vermögens-Chart im Kontodetail','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto');k.rolle='vermoegen';k.start=1000;k.baseD=0;k.rates=[{from:'2026-01-01',p:4}];S.exp=[];S.rec=[];Object.keys(ZM).forEach(x=>delete ZM[x]);const o=[];tab='geld';const sec=vaultSecHtml(true)+viewGeld(),det=viewKonto(k.n);if(/Vermögensverlauf aria|data-vhz|data-vr=|zprog/.test(sec.replace(/aria-label="Vermögensverlauf [^"]*"/,'')))o.push('Reiter zeigt noch Chart');if(/id="depRef"|class="wtot"/.test(sec))o.push('Depot-Block noch auf dem Reiter');for(const [re,t] of [[/<svg/,'Chart'],[/data-vhz/,'Prognose-Auswahl'],[/data-vr=/,'Zeitraum'],[/zprog/,'Kacheln'],[/id=.vbOpen./,'Zinsen anpassen']])if(!re.test(det))o.push('Detail ohne '+t);return o.join('; ')})()`);
  /* v591: Vermögensaufbau zählt nur gewählte Posten (Standard Sparkonten + Depot), Reserven stehen separat und nicht in der Summe */
  await REG('Vermögensaufbau vs. Reserven','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto'&&!isVerm(a));const v=S.accts.find(a=>a.kind=='konto');v.rolle='vermoegen';v.start=1000;v.baseD=0;S.exp=[];S.rec=[];S.debts=[];S.vzIn=null;Object.keys(ZM).forEach(x=>delete ZM[x]);const o=[],pa=pufAcc();if(!pa)return '';const T=()=>wParts().reduce((x,p)=>x+p.v,0);if(wParts().some(p=>p.k=='giro'))o.push('Puffer zählt im Standard zum Aufbau');if(!wRes().some(r=>r.id=='puf'))o.push('Puffer fehlt in Reserven');const t0=T();S.vzIn=['puf'];if(!wParts().some(p=>p.k=='giro'))o.push('Auswahl Puffer wirkt nicht');if(wRes().some(r=>r.id=='puf'))o.push('Puffer doppelt in Reserven');S.vzIn=null;const h=wealthCard();if(h&&/Gesamt inkl. Reserven/.test(h)===false&&wRes().length)o.push('Gesamt inkl. Reserven fehlt');if(Math.abs(T()-t0)>0.005)o.push('Summe schwankt');return o.join('; ')})()`);
  /* v592: Vermögenskonto mit Tabu-Sperre zeigt im Detail Chart und Prognose, sobald der Reiter per Auge eingeblendet ist (nicht „ist tabu“) */
  await REG('Tabu-Vermögenskonto im Detail sichtbar','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto');k.rolle='vermoegen';k.sperre={art:'tabu'};k.start=1000;k.rates=[{from:'2026-01-01',p:4}];S.exp=[];S.rec=[];S.showWealth=false;Object.keys(ZM).forEach(x=>delete ZM[x]);tab='geld';const o=[];depShow=false;if(!/ist tabu/.test(viewKonto(k.n)))o.push('verborgen zeigt keinen Hinweis');depShow=true;const h=viewKonto(k.n);depShow=false;if(/ist tabu/.test(h))o.push('trotz Einblenden nur Tabu-Hinweis');if(!/data-vhz/.test(h)||!/Vermögensverlauf/.test(h))o.push('Chart/Prognose fehlt');return o.join('; ')})()`);
  await REG('Depot gesamt zeigt Bestand und G/V je Position (v593)','2026-12-06T12:00',`(()=>{const o=[],s0=S.depot,sh=S.showSold;S.depot=[{id:'a',n:'Test ETF',type:'etf',qty:10,price:120,inv:1000},{id:'b',n:'Test Robo',type:'robo',price:0,inv:500,pendVal:450}];S.showSold=false;const V=x=>x,h=posOvHtml(S.depot,V);S.depot=s0;S.showSold=sh;if(!/gvsum/.test(h))o.push('Summenzeile fehlt');if(!/1\\.200\\s€\\s· 10 Stk\\./.test(h))o.push('Bestand/Stück fehlt');if(!/\\+200\\s€/.test(h)||!/\\+20,0\\s%/.test(h))o.push('Gewinn € / % fehlt');if(!/−50\\s€/.test(h)||!/−10,0\\s%/.test(h))o.push('Verlust fehlt');if(/class="gbar"/.test(h))o.push('alter Balken noch da');if(!/Bestand<\\/small><b>1\\.650\\s€/.test(h))o.push('Summe Bestand falsch');return o.join('; ')})()`);
  /* v593: Kontodetail vom Vermögen-Reiter zeigt in der Konto-Leiste nur Vermögenskonten, von anderen Reitern unverändert */
  await REG('Vermögen einblenden: höchstens 3 pro Tag, Limit erst ab morgen, kein Umweg (v595)','2026-12-06T12:00',`(()=>{const o=[],w0=S.wl,sw=S.showWealth,d0=depShow;S.wl=null;S.showWealth=true;depShow=false;let n=0;for(let i=0;i<5;i++){if(wlReveal())n++;wlHide()}if(n!=3)o.push('Einblenden '+n+'× statt 3×');if(wlLeft()!=0)o.push('Rest nicht 0');if(depShow)o.push('Hide ohne Wirkung');if(S.showWealth)o.push('Dauer-Schalter noch aktiv');if(!/Morgen wieder/.test(wlNote()))o.push('Hinweistext fehlt');
 wlSetLim(5);if(wlLim()!=3||!S.wl.next||S.wl.next.v!=5)o.push('Limit wirkt sofort statt ab morgen');if(S.wl.next&&S.wl.next.from<=wlDay())o.push('next.from nicht morgen');S.wl.next.from=wlDay();if(wlLim()!=5)o.push('Limit gilt nicht ab Stichtag');
 S.wl.seen='2099-01-01';if(wlDay()!='2099-01-01')o.push('Zurückstellen der Uhr umgeht Zähler');
 S.wl=null;depShow=false;if(pnHint('verm')!=='')o.push('Penny nennt Vermögen im Verborgenen');if(wParts().length&&JSON.stringify(window.__x||'').length<0)o.push('');
 S.wl=w0;S.showWealth=sw;depShow=d0;return o.join('; ')})()`);
  await REG('Konto-Leiste vom Vermögen nur Vermögenskonten','2026-12-06T12:00',`(()=>{const k=S.accts.find(a=>a.kind=='konto');k.rolle='vermoegen';S.vzIn=null;const o=[];tab='geld';curB=k.n;const L=swL();if(!L.includes(k.n))o.push('Vermögenskonto fehlt');if(L.some(n=>!vzCand().some(c=>c.b==n&&vzOn(c.id))))o.push('Fremdes Konto in der Leiste');if(L.length>=ALL.length)o.push('Leiste nicht eingeschränkt');tab='dash';if(swL().length!=ALL.length&&swL().length!=BN.length)o.push('anderer Reiter verändert');return o.join('; ')})()`);
  await REG('Sinking Funds mit Art „Konto“ wird zum Bestand zurückgestellt (v596)','2026-12-06T12:00',`(()=>{const o=[],a=S.accts.find(x=>/sinking/i.test(x.n));a.kind='konto';delete a.stufe;S.sinkFix2=false;ensureFlags();if(a.kind!='budget'||a.stufe!='sparen')o.push('Art nicht zurückgesetzt');if(!isStock(a.n))o.push('kein Bestand');if(BUDG.includes(a.n))o.push('in BUDG');return o.join('; ')})()`);
  await REG('Korrekturbuchungen erscheinen in der Buchungsliste, sind löschbar und zählen nicht in Tagessummen (v597)','2026-12-06T12:00',`(()=>{const o=[],b=BUDG[0],n0=S.exp.length;const e={id:uid(),type:'in',b,c:'Korrektur',a:12.34,n:'Kontoabgleich',t:Date.now(),corr:true};S.exp.push(e);const h=dayBlocks0([e]);if(!/Korrektur/.test(h)||h.indexOf('data-id="'+e.id+'"')<0)o.push('Korrektur nicht in Liste');if(/class="in">[^<]*12/.test(h))o.push('Korrektur in Tagessumme');if(rowOf(e,true)==='')o.push('rowOf blendet aus');if(txList([e],true).indexOf('data-sw="'+e.id+'"')<0)o.push('txList ohne Korrektur');S.exp=S.exp.filter(x=>x.id!=e.id);if(S.exp.length!=n0)o.push('nicht löschbar');return o.join('; ')})()`);
  if(dataFile){const raw=fs.readFileSync(dataFile,'utf8');const S0=JSON.parse(raw);S0.pin='';await run('Export',new Date().toISOString(),S0.start,JSON.stringify(S0))}
  await br.close();
  console.log(`Plausi: ${runs} Szenarien × ${n} Regeln · ${fail?fail+' Fehler':'keine Fehler'}${warn?' · '+warn+' Warnungen':''}`);process.exit(fail?1:0)})();
