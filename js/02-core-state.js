/* ---------- state ---------- */
function sample(){const ex=[],P0=period(0,1);
  const at=(off,dd,h)=>{const p=period(off,1);return Math.min(new Date(p.s.getFullYear(),p.s.getMonth(),dd,h||12).getTime(),Date.now())};
  const add=(off,b,c,a,n,dd,h,type,extra)=>ex.push(Object.assign({id:uid(),type:type||'out',b,c,a,n,t:at(off,dd,h)},extra||{}));
  add(0,"Flow","Lebensmittel",54.2,"Edeka",1,10);add(0,"Flow","Drogerie",23.9,"DM",1,17);add(0,"Flow","Lebensmittel",32.2,"Rewe",2,18);
  add(0,"Flow","Mobilität",9.8,"VAG Tagesticket",3,8);add(0,"Gönn dir","Restaurant",42,"Italiener",1,20,'out',{p:"Alex"});
  add(0,"Gönn dir","Freizeit",65,"Konzertticket",2,12);add(0,"Gönn dir","Café",7.4,"Flat White",3,9);
  add(0,"Gönn dir","Freizeit",29.9,"Fitnessstudio",1,7,'out',{rid:'r1',pk:pkey(P0)});
  add(0,"Flow","Drogerie",6.5,"Rückgabe DM",2,15,'in');
  let sd=11;const rnd=(lo,hi)=>lo+((sd=(sd*9301+49297)%233280)/233280)*(hi-lo);
  for(let o=-1;o>=-11;o--){const L=period(o,1).len;
    for(let w=0;w<4;w++){add(o,"Flow","Lebensmittel",+rnd(48,78).toFixed(2),["Rewe","Edeka","Aldi","Lidl"][w],Math.floor(rnd(1,7))+w*7,17)}
    for(let k=0;k<2;k++)add(o,"Flow","Drogerie",+rnd(14,32).toFixed(2),"DM",Math.floor(rnd(1,L)),16);
    for(let k=0;k<3;k++)add(o,"Flow","Mobilität",9.8,"VAG Tagesticket",Math.floor(rnd(1,L)),8);
    if(o%2==0)add(o,"Flow","Friseur",48,"Friseur",Math.floor(rnd(5,25)),14);
    if(rnd(0,1)>.5)add(o,"Flow","Gesundheit",+rnd(8,25).toFixed(2),"Apotheke",Math.floor(rnd(1,L)),11);
    add(o,"Gönn dir","Freizeit",29.9,"Fitnessstudio",1,7);
    for(let k=0;k<Math.round(rnd(1,3.4));k++)add(o,"Gönn dir","Restaurant",+rnd(22,48).toFixed(2),"Essen gehen",Math.floor(rnd(1,L)),20,'out',rnd(0,1)>.5?{p:"Alex"}:null);
    for(let k=0;k<5;k++)add(o,"Gönn dir","Café",+rnd(3.5,7).toFixed(2),"Café",Math.floor(rnd(1,L)),10);
    add(o,"Gönn dir","Freizeit",+rnd(15,60).toFixed(2),"Kino & Co.",Math.floor(rnd(1,L)),19);
    if(rnd(0,1)>.35)add(o,"Gönn dir","Shopping",+rnd(20,85).toFixed(2),"Shopping",Math.floor(rnd(1,L)),15);
    if(rnd(0,1)>.6)add(o,"Gönn dir","Geschenke",+rnd(15,40).toFixed(2),"Geschenk",Math.floor(rnd(1,L)),13);
    if(o==-4)add(o,"Sinking Funds","Technik",120,"Neues Handycase & Ladegerät",12,12);
    if(o==-8)add(o,"Sinking Funds","Reise",240,"Wochenendtrip",20,9);}
  return ex.filter(e=>e.a>0)}
const DEF=()=>({ex:true,v5:true,start:1,budgets:{"Flow":400,"Gönn dir":300,"Sinking Funds":100},cats:structuredClone(DEFCATS),
  rec:[{id:'r1',type:'out',b:"Gönn dir",c:"Freizeit",a:29.9,n:"Fitnessstudio",day:1},{id:'r2',type:'out',b:"Flow",c:"Gesundheit",a:12.99,n:"Apotheke Vitamine",day:15}],
  fav:[{b:"Flow",c:"Lebensmittel",n:"Rewe"},{b:"Flow",c:"Drogerie",n:"DM"},{b:"Gönn dir",c:"Café",n:"Kaffee",a:4.2}],
  wish:[{n:"Kopfhörer",p:249,l:"",w:"Alte sind kaputt",g:"gestresst",t:Date.now()-3*864e5,s:"offen"},{n:"Sneaker",p:89,l:"",w:"Sale",g:"gelangweilt",t:Date.now()-3*864e5,s:"offen"}],
  puffer:650,gespart:0,lohn:19.4,pin:"",exp:[],goals:null});
let S,RAW0=null,RAWBAD=null;try{RAW0=localStorage.getItem('dodo4');S=JSON.parse(RAW0)}catch(e){}
/* v835: Nicht lesbarer Hauptwert (kaputt, abgeschnitten, kein Objekt) wird nie still durch Beispieldaten ersetzt: Rohwert merken, Schreiben auf dodo4 sperren, Rettungsansicht in 09b-bestand.js.
   v844: Fehlt der Hauptwert ganz (RAWMISS), gilt dieselbe Sperre, bis 09b-bestand.js die Sicherungskopie in IndexedDB geprüft hat (echter Erststart: Sperre fällt sofort). */
let RAWMISS=false;
function lsLock(){try{const _si=Storage.prototype.setItem,_ri=Storage.prototype.removeItem;Storage.prototype.setItem=function(k){return k==='dodo4'?undefined:_si.apply(this,arguments)};Storage.prototype.removeItem=function(k){return k==='dodo4'?undefined:_ri.apply(this,arguments)};window.__lsRaw=[_si,_ri]}catch(e){}}
if(RAW0!=null&&RAW0!==''&&(!S||typeof S!='object'||Array.isArray(S))){RAWBAD=RAW0;S=null;lsLock()}
else if(RAW0==null){RAWMISS=true;lsLock()}
const SCHEMA=236;
function bakDB(){return new Promise((res,rej)=>{try{const r=indexedDB.open('cf-bak',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
function preBakPut(raw,from){return bakDB().then(db=>new Promise(res=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put({t:Date.now(),from:from||0,to:SCHEMA,data:raw},'pre');tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)})).catch(()=>false)}
function baseBakGet(){return bakDB().then(db=>new Promise(res=>{const q=db.transaction('s').objectStore('s').get('base');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})).catch(()=>null)}
function baseBakEnsure(raw){if(!raw)return;baseBakGet().then(b=>{if(b)return;bakDB().then(db=>{db.transaction('s','readwrite').objectStore('s').put({t:Date.now(),ver:'255',data:raw},'base')}).catch(()=>{})})}
function preBakGet(){return bakDB().then(db=>new Promise(res=>{const q=db.transaction('s').objectStore('s').get('pre');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})).catch(()=>null)}
if(S&&RAW0)baseBakEnsure(RAW0);if(S&&RAW0&&(S.schema||0)<SCHEMA){preBakPut(RAW0,S.schema||0);S.schema=SCHEMA;try{localStorage.setItem('dodo4',JSON.stringify(S))}catch(e){}}
if(S&&(S.fut||S.futPlan||S.futOff1||(S.featO&&'fut' in S.featO))){delete S.fut;delete S.futPlan;delete S.futOff1;if(S.featO)delete S.featO.fut;try{localStorage.setItem('dodo4',JSON.stringify(S))}catch(e){}} 
if(S&&S.exp&&S.exp.some(e=>e.sh&&e.sh.by!='me'&&e.a)){S.exp.forEach(e=>{if(e.sh&&e.sh.by!='me')e.a=0});try{localStorage.setItem('dodo4',JSON.stringify(S))}catch(e){}} 
const HOLC={};function holBY(y){if(HOLC[y])return HOLC[y];const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1,E=new Date(y,mo-1,da),o=n=>{const x=new Date(E);x.setDate(x.getDate()+n);return (x.getMonth()+1)+'-'+x.getDate()};
  return HOLC[y]=new Set(['1-1','1-6','5-1','8-15','10-3','11-1','12-25','12-26',o(-2),o(1),o(39),o(50),o(60)])}
const isHol=d=>holBY(d.getFullYear()).has((d.getMonth()+1)+'-'+d.getDate()),isWD=d=>d.getDay()!=0&&d.getDay()!=6&&!isHol(d);
/* Lastschriften/Daueraufträge auf den nächsten Werktag, Einnahmen vorziehen; Sparpläne nicht. Bleibt im eigenen Finanzmonat. */
const recIsSp=r=>{try{return typeof depot=='function'&&depot().some(h=>h.rid==r.id)||typeof avdAccN=='function'&&r.type=='tr'&&!!r.to&&r.to==avdAccN()/* v844: Rate ins Altersvorsorge-Depot = Sparplan wie bei den anderen Depots */}catch(e){return false}};
const recWdOn=r=>r.wd===false?false:r.wd===true?true:!recIsSp(r);
function recWD(r,d,p){if(!d||!recWdOn(r)||isWD(d))return d;const dir=r.type=='in'?-1:1,mv=n=>{const x=new Date(d);while(!isWD(x))x.setDate(x.getDate()+n);return x};let x=mv(dir);if(x>=p.e||x<p.s)x=mv(-dir);if(x>=p.e||x<p.s)return d;x.mv=d.getDate();return x}
function mStartCal(y,m,start){if(!start&&S.startLW){const d=new Date(y,m+1,0);while(!isWD(d))d.setDate(d.getDate()-1);return d}return new Date(y,m,start||S.start)}
/* v809: Finanzmonat „Mit Gehaltseingang“ (S.startSal): Start = Tag der gebuchten Gehaltseinnahme (frühestens 10 Tage vor, spätestens S.salWait Tage nach dem erwarteten Tag).
   Wartet das Gehalt, läuft der alte Monat weiter (Start vorläufig = erwarteter Tag + Wartezeit); ohne Gehalt gilt danach der erwartete Tag. */
let MSC=null;const salWait=()=>Math.max(1,Math.min(21,+S.salWait||7));
const isSalE=e=>e.type=='in'&&e.a>=300&&!isCorrE(e)&&e.t<=Date.now()&&(/gehalt|lohn/i.test(e.c||'')||/gehalt|lohn/i.test(e.n||''));
function salTimes(){const k=DV+'|'+S.exp.length+'|'+dayStart0(Date.now());if(!MSC||MSC.k!=k)MSC={k,t:S.exp.filter(isSalE).map(e=>dayStart0(e.t)).sort((a,b)=>a-b),c:{}};return MSC}
// Gehaltsfenster nach lokalen Kalendertagen, inklusive letztem Eingangstag.
function salWindow(N){
  const day=delta=>new Date(N.getFullYear(),N.getMonth(),N.getDate()+delta).getTime();
  const from=day(-10),until=day(salWait()),today=dayStart0(Date.now());
  const paid=salTimes().t.find(t=>t>=from&&t<=until);
  return {paid,until,waiting:paid==null&&N.getTime()<=today&&today<until};
}
function mStart(y,m,start){const N=mStartCal(y,m,start);if(start||!S.startSal)return N;const C=salTimes(),key=y+'-'+m;if(C.c[key])return new Date(C.c[key]);
  const {paid,until,waiting}=salWindow(N);
  C.c[key]=paid??(waiting?until:N.getTime());return new Date(C.c[key])}
/* Auch über den Monatswechsel kann das vorherige Gehaltsfenster noch offen sein. */
function salWaiting(){if(!S.startSal)return null;const t=new Date(Date.now());
  for(const offset of [0,-1]){
    const N=mStartCal(t.getFullYear(),t.getMonth()+offset),w=salWindow(N);
    if(w.waiting)return{seit:N,bis:new Date(w.until)};
  }
  return null}
function period(off,start){const P=start||S.start,LW=!start&&(S.startLW||S.startSal);let y=now.getFullYear(),mi=now.getMonth(),s=mStart(y,mi,start);/* Gehalt kann noch im Vormonat fehlen: mehrere Kandidaten prüfen, bis der Zeitraum heute tatsächlich enthält. */while(now<s){mi--;s=mStart(y,mi,start)}while(mStart(y,mi+1,start)<=now){mi++;s=mStart(y,mi,start)}
  mi+=off;s=mStart(y,mi,start);const e=mStart(y,mi+1,start);
  const len=Math.round((e-s)/864e5),idx=off==0?Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-s)/864e5)+1:off<0?len:0;
  const label=P==1&&!LW?s.toLocaleDateString('de-DE',{month:'long',year:'numeric'}):s.toLocaleDateString('de-DE',{day:'numeric',month:'short'})+' – '+dayAt(e,-1).toLocaleDateString('de-DE',{day:'numeric',month:'short'});
  const m=new Date(s.getTime()+Math.floor(len/2)*864e5);
  return{s,e,m,len,idx,left:Math.max(len-idx+1,0),label}}
const pkey=p=>p.s.toISOString().slice(0,10);
if(!S){S=DEF();S.exp=sample()}
if(S.ex&&!S.v5){S.exp=sample();S.v5=true}
ensureAccts();
ALL.forEach(b=>(S.cats[b]||[]).forEach(c=>{if(!IC[c[1]])c[1]=EMO[c[1]]||'dot'}));
if(!S.goals){S.goals=[];if(S.ex){const D=864e5;
  S.goals.push({id:uid(),n:"Reisekoffer",ziel:160,t:Date.now()-24*D,from:"Wunsch",g:"Belohnung",w:"Für den Sommerurlaub",dep:[{a:50,t:Date.now()-20*D},{a:40,t:Date.now()-2*D}]});
  S.wish.push({n:"Reisekoffer",p:160,l:"",w:"Für den Sommerurlaub",g:"Belohnung",t:Date.now()-31*D,s:"Sparziel",dt:Date.now()-24*D},
    {n:"Dritte Winterjacke",p:139,l:"",w:"Influencer-Video",g:"gelangweilt",t:Date.now()-40*D,s:"verworfen",dt:Date.now()-33*D},
    {n:"Duftkerzen-Set",p:34.9,l:"",w:"Schlechter Tag",g:"traurig",t:Date.now()-18*D,s:"verworfen",dt:Date.now()-16*D},
    {n:"Laufschuhe",p:95,l:"",w:"Alte sind durch",g:"neutral",t:Date.now()-14*D,s:"gekauft",dt:Date.now()-12*D});
  S.gespart=(S.gespart||0)+139+34.9}}
function ensureFlags(){if(!S.lila){const C={'Flow':'#4F6BED','Gönn dir':'#F0657A','Sinking Funds':'#22A699','Comdirect':'#5C6B8A','Vermögensaufbau':'#1F9D6B','ETFs':'#D4A23A','ETF':'#D4A23A'},G={'Gesamt':0,'Flow':2,'Gönn dir':3,'Sinking Funds':4,'Comdirect':10,'Vermögensaufbau':5,'ETFs':6,'ETF':6};
  S.accts.forEach(a=>{if(C[a.n])a.col=C[a.n]});S.bg=S.bg||{};Object.keys(S.bg).forEach(k=>{if(!S.bg[k].img)delete S.bg[k]});Object.entries(G).forEach(([k,g])=>{if(!(S.bg[k]&&S.bg[k].img))S.bg[k]={g}});S.lila=true;setTimeout(()=>{try{save()}catch(e){}},0)}
  if(!S.flags3)S.accts.forEach(a=>{if((a.n=='Flow'||a.n=='Gönn dir')&&a.roll==null)a.roll=true;if(a.n=='Sinking Funds'&&a.carry==null)a.carry=true;if(a.n=='Gönn dir'&&a.lock==null)a.lock=true;if((a.verm||a.n=='Vermögensaufbau')&&a.tabu==null)a.tabu=true});
  if(!S.sinkReal){S.sinkReal=period(0).s.getTime();setTimeout(()=>{try{save()}catch(e){}},0)}
  if(!S.zielMig){S.zielMig=1;if(!S.accts.some(a=>a.zl||a.n=='Ziele')){S.accts.push({n:'Ziele',kind:'budget',stufe:'sparen',zl:true,rest:'bleibt',col:'#A8637F',vis:true,tot:true});S.budgets['Ziele']=0;refreshA()}setTimeout(()=>{try{save()}catch(e){}},0)}/* v670: eigenes Konto „Ziele“ (Bestand, Rest bleibt, ohne Zinsen, nur echte Buchungen); Sinking Funds bleibt unverändert (#20) */
  if(!S.carryAll2){S.accts.forEach(a=>{if(a.kind=='budget'&&a.rolle!='vermoegen'&&a.rest!='bleibt'&&a.n!='Vermögensaufbau')a.rest='bleibt'});S.carryAll2=true;setTimeout(()=>{try{save()}catch(e){}},0)}/* v646: Nutzer 11.12. – alle Budgets/Töpfe übertragen den Rest (Korrekturen älterer Monate zählen so im Bestand); Monat im Minus wird nicht übertragen */
  if(!S.bzRf1){S.bzRf1=1;try{if(migBzSh())setTimeout(()=>{try{save()}catch(e){}},0)}catch(e){cfWarn('Reise-Umstellung',e)}}/* v806: geteilte Buchungen tragen den vollen Betrag + offene Rückzahlung */
  if(S.monthOv||S.planNext)migPlanChg();/* v662: monthOv/planNext → planChg (Sicherung vorher über SCHEMA-Zähler, Kopie in planChgOld) */
  if(!S.carryAll1){S.accts.forEach(a=>{if(a.kind=='budget'&&a.rolle!='vermoegen'&&a.rest!='bleibt'&&a.n!='Vermögensaufbau')a.rest='bleibt'});S.carryAll1=true;setTimeout(()=>{try{save()}catch(e){}},0)}
  if(!S.sinkFix2)S.sinkFix2=true;/* v597: v596-Umstellung auf Budget entfernt, Art bleibt wie gewählt */
  if(!S.sinkFix3){S.accts.forEach(a=>{if(a.kind=='budget'&&/^sinking/i.test(a.n||'')&&!a.rolle&&(a.rates||[]).some(r=>r.p>0)){a.kind='konto';a.tot=false;a.start=a.start||0;delete a.stufe;delete a.konsum}});S.sinkFix3=true;setTimeout(()=>{try{save()}catch(e){}},0)}
  if(!S.sinkFix1){S.accts.forEach(a=>{if(a.kind=='budget'&&/sinking/i.test(a.n||'')&&a.stufe&&a.stufe!='sparen'){a.stufe='sparen';delete a.konsum}});S.sinkFix1=true;setTimeout(()=>{try{save()}catch(e){}},0)}
  if(!S.flags3&&!S.accts.some(a=>a.puffer)){const c=S.accts.find(a=>a.n=='Comdirect');if(c)c.puffer=true}
  migFlags(S);
  if(!S.kwhfix1){const fx=(o,a)=>{if(o&&o.kwh>=1000&&a>0&&a/o.kwh<.05)o.kwh=Math.round(o.kwh/10)/100};(S.exp||[]).forEach(e=>{fx(e,e.a);if(e.sam){(e.sam.it||[]).forEach(x=>fx(x,x.a));if(e.sam.inv)fx(e.sam.inv,e.sam.inv.a)}});(S.sam||[]).forEach(p=>(p.hist||[]).forEach(h=>fx(h,h.a)));S.kwhfix1=true}
  if(!S.kwhfix2){const fx=(o,a)=>{if(o&&o.kwh>=1000&&a>0&&a/o.kwh<.05)o.kwh=Math.round(o.kwh)/1000};(S.exp||[]).forEach(e=>{fx(e,e.a);if(e.sam){(e.sam.it||[]).forEach(x=>fx(x,x.a));if(e.sam.inv)fx(e.sam.inv,e.sam.inv.a)}});(S.sam||[]).forEach(p=>(p.hist||[]).forEach(h=>fx(h,h.a)));S.kwhfix2=true}
  if(!S.carkd1){S.carkd1=1;(S.cars||[]).forEach(c=>{if(!c.kd){const d=new Date();c.kd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}})}/* v613: kein ymd() hier – ymd steht erst in 08-render.js, Migration läuft schon beim Laden (Absturz „Can't find variable: ymd“) *//* v605: Startstand gilt ab dem Tag der Eingabe, nicht ab „Seit“ */
  if(!S.carkd2){S.carkd2=1;(S.cars||[]).forEach(c=>{if(c.kd&&c.kd>c.from)c.kd=c.from})}/* v606: v605 setzte den Stand fälschlich auf den Tag der Aktualisierung zurück */
  if(!S.since)S.since=period(0).s.getTime();S.closed=S.closed||[];if(S.rollTo===undefined)S.rollTo=ALL.includes('Sinking Funds')?'Sinking Funds':null;S.checkins=S.checkins||[]}
function ensureAccts(){if(S.accts){refreshA();ensureFlags();return}
  S.accts=[{n:"Flow",kind:'budget',col:'#4F6BED',vis:true,tot:true},{n:"Gönn dir",kind:'budget',col:'#F0657A',vis:true,tot:true},{n:"Sinking Funds",kind:'budget',col:'#22A699',vis:true,tot:true},
    {n:"Comdirect",kind:'konto',col:'#5C6B8A',vis:true,tot:false,start:S.ex?400:0}];
  S.cats=S.cats||{};S.cats["Comdirect"]=[["Gehalt","bolt"],["Fixkosten","home"],["Versicherung","lifebuoy"],["Abos","repeat"],["Budgets & Sparen","target"],["Sonstiges","dot"]];
  S.budgets=S.budgets||{};if(S.bg&&!S.bg.Comdirect)S.bg.Comdirect={g:8};
  if(S.ex){const p=period(0),t=(d,h)=>Math.min(new Date(p.s.getFullYear(),p.s.getMonth(),d,h).getTime(),Date.now());
    S.exp.push({id:uid(),type:'in',b:'Comdirect',c:'Gehalt',a:3000,n:'Gehalt',t:t(1,7)},{id:uid(),type:'out',b:'Comdirect',c:'Fixkosten',a:1000,n:'Miete & Nebenkosten',t:t(1,8)},
      {id:uid(),type:'out',b:'Comdirect',c:'Budgets & Sparen',a:1000,n:'Monatsverteilung auf Konten',t:t(1,9)},{id:uid(),type:'out',b:'Comdirect',c:'Abos',a:45,n:'Handy, Streaming, Cloud',t:t(2,10)},
      {id:uid(),type:'out',b:'Comdirect',c:'Versicherung',a:90,n:'Haftpflicht & Hausrat',t:t(3,9)})}
  refreshA();ensureFlags()}
let saveWarn=0,DV=0,svT=0,SVOFF=false;const saveNow=()=>{clearTimeout(svT);svT=0;if(SVOFF)return;try{localStorage.setItem('dodo4',JSON.stringify(S))}catch(e){if(Date.now()-saveWarn>6e4){saveWarn=Date.now();setTimeout(()=>{try{toast('Speicher voll: Änderungen konnten auf diesem Gerät nicht gesichert werden. Belegfotos entfernen oder Online-Sync nutzen.')}catch(_){}},0)}}try{syDirty()}catch(e){}};
/* v652: Kündigung gilt überall – das Vertragsende wird zum „bis“-Datum der Buchung (endC = von der Kündigung gesetzt), Aufheben nimmt es zurück */
function ctrSyncEnd(){let ch=false;(S.rec||[]).forEach(r=>{const c=(S.contracts||[]).find(c=>c.rid==r.id),e=c&&c.state=='cancelled'?(c.next||c.start):null;if(e){if(!r.end||r.end>e||r.endC){if(r.end!==e||!r.endC){r.end=e;r.endC=1;ch=true}}}else if(r.endC){delete r.end;delete r.endC;ch=true}});return ch}
const save=()=>{try{ctrSyncEnd()}catch(e){}DV++;clearTimeout(svT);svT=setTimeout(saveNow,250);try{pushSoon()}catch(e){}};
addEventListener('pagehide',()=>{if(svT)saveNow()});/* Ein Ablauf beim Verlassen/Zurückkehren: onHide/onShow sammeln, ein Listener ruft alles in Reihenfolge auf (PIN-Sperre zuerst) */const VISH={show:[],hide:[]},onShow=f=>VISH.show.push(f),onHide=f=>VISH.hide.push(f);document.addEventListener('visibilitychange',()=>{const L=document.visibilityState==='hidden'?VISH.hide:VISH.show;L.forEach(f=>{try{f()}catch(e){console.warn(e)}})});onHide(()=>{if(svT)saveNow()});

/* recurring entries become real bookings once due */
function recAnc(r){if((r.every||1)<=1)return '';if(r.anc)return r.anc;const L=(S.exp||[]).filter(e=>e.rid==r.id&&!isCorrE(e));const t=L.length?Math.min(...L.map(e=>e.t)):Date.now(),d=new Date(t);r.anc=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';try{save()}catch(e){}return r.anc}
/* v844: Uhrzeit, ab der Wiederkehrende am Fälligkeitstag buchen (Wunsch des Nutzers 01.01.2027: 9 statt 12 Uhr) */
const REC_H=9;
function recDue(r,p){const dim=(y,m)=>new Date(y,m+1,0).getDate(),mk=(y,m)=>new Date(y,m,Math.min(r.day,dim(y,m)),REC_H),ev=r.every||1,st=r.start||recAnc(r),s=st?new Date(st+'T00:00'):null,en=r.end?new Date(r.end+'T23:59'):null;
  for(let i=0;i<3;i++){const d=mk(p.s.getFullYear(),p.s.getMonth()+i);if(d<p.s)continue;if(d>=p.e)break;if(s){if(d<s)continue;const md=(d.getFullYear()-s.getFullYear())*12+d.getMonth()-s.getMonth();if(ev>1&&md%ev!==0)continue}
    if(en&&d>en)return null;return recWD(r,d,p)}return null}
/* v847: Hinweis, wenn „Ab“ nach dem Buchungstag desselben Monats liegt und dieser Monat deshalb ausfällt (nur laufende und künftige Starts) */
function recLate(r){if(!r.start||r.paused)return '';const s=new Date(r.start+'T00:00'),n=new Date();if(isNaN(s)||s<new Date(n.getFullYear(),n.getMonth(),1))return '';const dim=new Date(s.getFullYear(),s.getMonth()+1,0).getDate();if(Math.min(r.day,dim)>=s.getDate())return '';
  const o0=Math.max(0,(s.getFullYear()-n.getFullYear())*12+s.getMonth()-n.getMonth()-1);for(let o=o0;o<o0+16;o++){const p=period(o),d=recDue(r,p);if(!d||(r.skip||[]).includes(pkey(p)))continue;
   return s.toLocaleDateString('de-DE',{month:'long'})+' wird ausgelassen, erste Buchung am '+d.toLocaleDateString('de-DE',Object.assign({day:'numeric',month:'long'},d.getFullYear()!=s.getFullYear()?{year:'numeric'}:{}))+'.'}return ''}
/* v662 Planen neu: EINE Liste der Planänderungen S.planChg=[{id,k:'b'|'r',t:Ziel,a:Betrag,from:Monatsschlüssel,to:Monatsschlüssel|null,on:Schalter,lab:Monatsname}] (ersetzt monthOv/planNext).
   k 'b' = Budget (t = Kontoname), 'r' = Wiederkehrende (t = rec.id). Vorrang: ein Monat > von–bis > ab Monat (spätester Start). */
const chgOnce=c=>c.to&&c.to==c.from;
function chgGet(k,t,p){const pk=pkey(p);let best=null,sc=-1;(S.planChg||[]).forEach(c=>{if(c.on===false||c.k!=k||c.t!=t||pk<c.from||(c.to&&pk>c.to))return;const n=+c.from.replace(/-/g,''),s=chgOnce(c)?2e9+n:c.to?1e9+n:n;if(s>sc){sc=s;best=c}});return best}
function chgSet(k,t,a,from,to,lab,lab2){S.planChg=(S.planChg||[]).filter(c=>!(c.k==k&&c.t==t&&c.from==from&&(c.to||null)==(to||null)));const c={id:uid(),k,t,a,from,to:to||null,on:true,lab:lab||''};if(lab2)c.lab2=lab2;S.planChg.push(c);return c}
function migPlanChg(){const L=S.planChg=S.planChg||[],ov=S.monthOv||{},pn=S.planNext,add=(k,t,a,from,to,lab)=>L.push({id:uid(),k,t,a,from,to,on:true,lab:lab||''});
  Object.entries(ov).forEach(([pk,o])=>{Object.entries(o.b||{}).forEach(([t,a])=>add('b',t,a,pk,pk,o.label));Object.entries(o.r||{}).forEach(([t,a])=>add('r',t,a,pk,pk,o.label))});
  if(pn){Object.entries(pn.b||{}).forEach(([t,a])=>add('b',t,a,pn.pk,null,pn.label));Object.entries(pn.r||{}).forEach(([t,a])=>add('r',t,a,pn.pk,null,pn.label))}
  S.planChgOld={ov:S.monthOv||null,pn:pn||null,t:Date.now()};delete S.monthOv;delete S.planNext}
const budFor=(b,p)=>{if(S.sinkReal&&b==sinkAcc()&&p.s.getTime()>=S.sinkReal)return 0;if(S.sink3&&b==sinkAcc()&&p.s.getTime()>=S.sink3){const k=pkey(p),past=p.e.getTime()<Date.now();if(past&&S.sinkIn&&S.sinkIn[k]!=null)return S.sinkIn[k];const v=sinkSum()+(+S.sinkExtra||0);if(!past&&p.s.getTime()<=Date.now())(S.sinkIn||(S.sinkIn={}))[k]=v;return v}const c=chgGet('b',b,p);if(c)return c.a;return S.budgets[b]||0};
const monS=p=>p.m.toLocaleDateString('de-DE',{month:'short'}).replace('.','');
/* Eine Quelle für den Betrag einer wiederkehrenden Buchung in einem Monat: normal · Monats-Ausnahme · Vormerkung · neuer Betrag */
function recView(r,p){const k=pkey(p),base=r.a;let a=r.a,kind=null,lab='',src=null,late=0;const mn=c=>String(c.lab||'').split(' ')[0],c=chgGet('r',r.id,p);
  if(c){a=c.a;src=c.id;if(chgOnce(c)){kind='once';lab='nur '+monS(p)}else{kind='next';lab='ab '+mn(c)+(c.to?' bis '+(c.lab2||''):'');if(k!=c.from)late=1}}
  else{const pa=pufAcc();if(r.type=='tr'&&pa&&r.b==pa.n&&(r.every||1)==1){const cb=chgGet('b',r.to,p);if(cb&&!chgOnce(cb)){a=cb.a;kind='next';src='b:'+cb.id;lab='ab '+mn(cb);if(k!=cb.from)late=1}}}
  if(!kind&&r.hist&&r.hist.length>1){const L=r.hist[r.hist.length-1],pv=r.hist[r.hist.length-2];if(L.ab&&pv.a!==L.a&&L.ab>=ymd(p.s.getTime())&&L.ab<ymd(p.e.getTime()))return{a,base:pv.a,d:a-pv.a,kind:'new',lab:'neu seit '+new Date(L.ab+'T12:00').toLocaleDateString('de-DE',{day:'numeric',month:'numeric'})+'.'}}
  if(!kind||late||Math.abs(a-base)<.005)return{a,base,d:0,kind:null};return{a,base,d:a-base,kind,lab,pk:k,src}}
/* v621: EINE Auswahl der Fälligkeiten eines Monats: nicht pausiert, fällig, nicht übersprungen, (ohne all) noch nicht gebucht. Gibt [{r,d}] zurück. Alle Ansichten nutzen das statt eigener recDue-Schleifen. */
/* v844: nächster noch nicht gebuchter Termin als Text, mit Grund, wenn Wochenende/Feiertag den Tag verschiebt (d.mv = eigentlicher Tag) */
/* Zurückgehaltene Fälligkeit (Konto nicht gedeckt), getrennt vom nächsten Termin; gebucht wird sie nur über Pennys Hinweis */
function recHeld(r){const h=(S.recHold||[]).find(h=>h.rid==r.id);return h?new Date(h.d||h.x.t).toLocaleDateString('de-DE',{day:'numeric',month:'numeric'})+' nicht gebucht, '+(SHORT[h.x.b]||h.x.b)+' ist nicht gedeckt. Penny fragt, ob trotzdem gebucht werden soll.':''}
function recNext(r){for(let o=0;o<=13;o++){const P=period(o),x=recOpen(P,false,[r])[0];if(!x||(S.recHold||[]).some(h=>h.rid==r.id&&h.pk==pkey(P)))continue;if(x.d<new Date().setHours(0,0,0,0))continue;return{d:x.d,txt:x.d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric',year:'numeric'})+' ab '+REC_H+' Uhr'+(x.d.mv?' (der '+x.d.mv+'. ist kein Werktag)':'')}}return null}
function recOpen(P,all,only){const k=pkey(P),L=[];(only||S.rec||[]).forEach(r=>{if(r.paused||(r.skip||[]).includes(k))return;const d=recDue(r,P);if(!d)return;if(!all&&S.exp.some(e=>e.rid==r.id&&e.pk==k))return;L.push({r,d})});return L}
const recA=(r,p)=>recView(r,p).a,adjOf=(r,p)=>{const v=recView(r,p);return v.kind?v:null};
const eurS=v=>Math.abs(v%1)<.005?eur0(v):eur(v);
const adjTag=e=>{const v=e&&e.adj;return v?`<span class="adjb">${I('pen',10)} angepasst · ${esc(v.lab||'')} · ${v.d>0?'+':'−'}${eurS(Math.abs(v.d))} (statt ${eurS(v.base)})</span>`:''};
function recAdjNext(r){for(let o=0;o<=12;o++){const p=period(o);if(!recDue(r,p))continue;const v=recView(r,p);if(v.kind&&v.kind!='new')return 'angepasst · '+monS(p)+': '+eurS(v.a)+' (sonst '+eurS(v.base)+')'}return ''}
const periodAt=t=>{for(let k=-36;k<=24;k++){const p=period(k);if(t>=p.s.getTime()&&t<p.e.getTime())return p}return period(0)};
function adjReset(rid,v){if(!v)return;const r=(S.rec||[]).find(x=>x.id==rid),snap=JSON.stringify(S.planChg||[]),sid=String(v.src||'').replace(/^b:/,''),pa=pufAcc();
  const hit=(S.planChg||[]).find(c=>c.id==sid),once=hit&&chgOnce(hit);S.planChg=(S.planChg||[]).filter(c=>c.id!=sid&&!(once&&r&&pa&&r.b==pa.n&&c.k=='b'&&c.t==r.to&&c.from==hit.from&&c.to==hit.to));
  save();render();tell('Anpassung entfernt – es gilt wieder '+eur(v.base)+'.',()=>{S.planChg=JSON.parse(snap);save();render()})}
function applyRec(){try{avdWdOnce()}catch(e){}try{rlTick()}catch(e){}try{if(ctrSyncEnd())save()}catch(e){}const cur=pkey(period(0)),run=S.recRun,ids=(run&&run.ids)||[];S.recHold=(S.recHold||[]).filter(h=>(S.rec||[]).some(r=>r.id==h.rid));
  const R=[...S.rec].sort((a,b)=>(a.type=='in'?0:1)-(b.type=='in'?0:1));
  for(let o=-3;o<=0;o++){const p=period(o),k=pkey(p);if(o<0&&(!run||k<=run.pk||p.e.getTime()<=S.since))continue;
    R.forEach(r=>{if(r.paused||(o<0&&!ids.includes(r.id)))return;const d=recDue(r,p);
      if(!d||d>now||(r.skip||[]).includes(k)||S.exp.some(e=>e.rid==r.id&&e.pk==k)||S.recHold.some(h=>h.rid==r.id&&h.pk==k))return;
      const v=recView(r,p),x={id:uid(),type:r.type,b:r.b,to:r.to,alloc:r.alloc,c:r.c,a:v.a,n:r.n,t:d.getTime()>=dayStart0(Date.now())?Date.now():d.getTime(),rid:r.id,pk:k};if(r.type=='out'&&r.rf&&+r.rf.a>0){x.rf={who:r.rf.who||'',due:'',got:'',a:+r.rf.a};{const pp=(r.rf.parts||[]).filter(q=>q.a>0);if(pp.length>1)x.rf.parts=pp.map(q=>({who:q.who,a:q.a}))}}if(v.kind)x.adj=v;if(d.mv)x.mv=d.mv;
      const rf=typeof rlOn=='function'&&rlOn(r)&&S.exp.some(e=>e.rlp==r.id&&e.pk==k)?1:0;
      if(r.type!='in'&&!r.neg&&!rf&&ALL.includes(r.b)&&calc(r.b).rest-v.a<-0.005){S.recHold.push({rid:r.id,pk:k,x,d:d.getTime()});return}
      S.exp.push(x)})}
  S.recRun={pk:cur,ids:S.rec.map(r=>r.id)};save()}

/* month close: leftovers of roll-accounts move to the roll target on the last minute of the month */
function closeMonths(){if(!S.rollTo||!ALL.includes(S.rollTo))return;const done=[];
  for(let o=-1;o>-25;o--){const p=period(o);if(p.s.getTime()<S.since)break;const k=pkey(p);if(S.closed.includes(k))continue;
    const it=[];S.accts.filter(a=>isRoll(a)&&a.kind=='budget'&&a.n!=S.rollTo&&!isStock(a.n)).forEach(a=>{const c=calc(a.n,o);if(c.rest>0.004)it.push([a.n,Math.round(c.rest*100)/100])});
    if(it.length){S.restProp=(S.restProp||[]).filter(x=>x.pk!=k);S.restProp.push({pk:k,t:p.e.getTime()-60000,label:p.label,to:S.rollTo,items:it});done.push(k)}S.closed.push(k)}
  save()}
function restPropDo(i,take){const x=(S.restProp||[])[i];if(!x)return;if(take){const sn=snap();x.items.forEach(([b,v])=>{if(ALL.includes(b)&&ALL.includes(x.to))S.exp.push({id:uid(),type:'tr',b,to:x.to,c:'',a:v,n:'Monatsabschluss',t:x.t,roll:true,closeOf:x.pk})});
  S.restProp.splice(i,1);save();render();tell(eur(x.items.reduce((s,y)=>s+y[1],0))+' nach '+(SHORT[x.to]||x.to)+' umgebucht.',()=>{restore(sn);render()})}else{S.restProp.splice(i,1);save();render();tell('Vorschlag verworfen. Das Restgeld bleibt, wo es ist.')}}
const pufAcc=()=>S.accts.find(a=>a.rolle=='eingang');
function pufOpen(){const a=pufAcc();if(!a)return{list:[],sum:0};/* v621: Puffer-Liste = planned() ab heute, keine eigene Rechnung mehr */
  const t0=new Date();t0.setHours(0,0,0,0);const F=planned(a.n,0,true).filter(x=>x.d>=t0).map(x=>({n:x.n,a:x.a,d:x.d,in:x.dir=='in'}));
  F.sort((x,y)=>x.d-y.d);return{list:F,sum:F.reduce((s,x)=>s+(x.in?-x.a:x.a),0)}}
const pufBal=()=>{const a=pufAcc();return a?calc(a.n).rest:0};
const pufZiel=()=>(+S.pufZiel>0?+S.pufZiel:1000);
const pufVal=()=>pufAcc()?pufBal()-pufOpen().sum:0;
function vermAcc(){let a=S.vermZiel&&S.accts.find(x=>x.n==S.vermZiel);if(!a){a=S.accts.find(x=>x.n=='Vermögensaufbau');if(!a){a={n:'Vermögensaufbau',kind:'konto',col:'#2fb36b',vis:false,tot:false,start:0};S.accts.push(a);S.cats[a.n]=[["Sparen","target"],["Sonstiges","dot"]];S.bg=S.bg||{};S.bg[a.n]={g:5}}S.vermZiel=a.n;a.rolle='vermoegen';a.sperre={art:'tabu'};refreshA();save()}return a.n}
function streak(){const bs=TOTM;if(!bs.length)return 0;let n=0;
  for(let i=1;i<=90;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i),t=d.getTime();if(t<S.since&&!S.ex)break;
    let o=0;while(!inP({t},period(o))&&o>-30)o--;const p=period(o),lim=budOf(bs)/p.len,ds=d.toDateString();
    const sp=S.exp.filter(e=>new Date(e.t).toDateString()==ds&&e.type=='out'&&bs.includes(e.b)).reduce((s,e)=>s+e.a,0);if(sp<=lim)n++;else break}return n}
const cats=b=>b==zielAcc()?[['Sparziel','target']]:S.sink3&&b==sinkAcc()?[['Sparziel','target'],['Sonstiges','dot']]:S.cats[b]||[];
const icoOf=(b,c)=>{const ok=x=>x&&x[0]==c&&x[1]&&x[1]!='dot';let k=((cats(b)||[]).find(ok)||(S.cats[b]||[]).find(ok)||[])[1];if(!k)for(const L of Object.values(S.cats||{})){const x=(L||[]).find(ok);if(x){k=x[1];break}}if(!k&&c&&typeof iconFor=='function')k=iconFor(c);return I(k||'dot')};
const std=p=>{const x=p/S.lohn;return x<1?Math.round(x*60)+' Min. Arbeit':x.toLocaleString('de-DE',{maximumFractionDigits:1})+' Std. Arbeit'};
const WAITD=14,wait=p=>WAITD*864e5;
const ANCHOR='Mein Geld hat bereits einen Job. Mein Gönn-dir-Budget ist mein bewusstes, erlaubtes Limit. Ist es leer, ist es leer.';
const KONSUM=['Restaurant','Café','Freizeit','Shopping','Beauty','Hobby','Geschenke','Restaurant/Café','Barbesuch','Veranstaltungen','Ausflüge','Klettergear','Sportkleidung','Schmuck','Accessoires','Taschen','Elektronik','Wellness','Essen bestellen','Kleidung','Schuhe'];
function migAcct(a,S0){const OLDF=['tabu','untabu','lock','vault','verm','puffer','roll','carry'];if(!OLDF.some(k=>k in a))return false;const vh=a.vault!=null?!!a.vault:!!(a.verm||a.tabu||/etf/i.test(a.n||''));
  if(a.tabu)a.sperre=Object.assign({art:'tabu'},a.untabu?{frei:a.untabu}:{});else if(a.lock)a.sperre={art:'bremse'};else if('tabu' in a||'lock' in a)delete a.sperre;
  if(a.puffer)a.rolle='eingang';else if(vh)a.rolle='vermoegen';else if('puffer' in a||'vault' in a||'verm' in a||'tabu' in a)delete a.rolle;
  if(a.verm)S0.vermZiel=a.n;if(a.roll)a.rest='umbuchen';else if(a.carry)a.rest='bleibt';else if('roll' in a||'carry' in a)delete a.rest;
  OLDF.forEach(k=>delete a[k]);return true}
function stufeOf(a){if(!a)return '';if(a.stufe)return a.stufe;if(a.rolle=='eingang')return 'eingang';if(a.rolle=='vermoegen')return 'vermoegen';return a.kind=='budget'?(/sinking/i.test(a.n||'')?'sparen':'ausgeben'):''}
function migStufe(S0){if(!S0||!S0.accts||S0.stufen1)return false;S0.accts.forEach(a=>{if(!a.stufe){const s=stufeOf(a);if(s)a.stufe=s}if(a.kind=='budget'&&/g[öo]nn/i.test(a.n||'')&&!S0.accts.some(x=>x.konsum))a.konsum=true});S0.stufen1=true;return true}
function migFlags(S0){if(!S0||!S0.accts)return;let ch=false;S0.accts.forEach(a=>{if(migAcct(a,S0))ch=true});if(migStufe(S0))ch=true;if(!S0.vermZiel){const v=S0.accts.find(x=>x.n=='Vermögensaufbau');if(v)S0.vermZiel=v.n}if(!S0.flags3){S0.flags3=true;ch=true}if(!S0.featAll){S0.featAll=1;if(S0.featP==null||S0.featP==1)S0.featP=2;ch=true}if(ch&&S0===S)setTimeout(()=>{try{save()}catch(e){}},0)}
const sperOf=a=>{const s=a&&a.sperre;if(!s)return null;const t=Date.now();if((s.frei&&t>=s.frei)||(s.bis&&t>=s.bis)){delete a.sperre;setTimeout(save,0);return null}return s};
const isTabu=n=>{const s=sperOf(acc(n));return !!(s&&s.art=='tabu')};const isLock=n=>{const s=sperOf(acc(n));return !!(s&&s.art=='bremse')};
const tabuFrei=a=>{const s=sperOf(a);return s&&s.art=='tabu'&&s.frei?s.frei:null};
const isCarry=a=>!!a&&a.rest=='bleibt',isRoll=a=>!!a&&a.rest=='umbuchen',isVerm=a=>!!a&&a.rolle=='vermoegen';
function setSperre(a,art,on){if(on){a.sperre=Object.assign({},a.sperre&&a.sperre.art==art?a.sperre:{},{art});delete a.sperre.frei}else if(a.sperre&&a.sperre.art==art)delete a.sperre}
const inP=(e,p)=>e.t>=p.s.getTime()&&e.t<p.e.getTime();
let NOWT=Date.now();const isPlan=e=>e.t>Date.now();
/* v621: zentrale Klassifizierung einer Buchung – Ansichten fragen hier, filtern nie selbst (CLAUDE.md „Neue Buchungsart“) */
const isCorrE=e=>{if(e.corr||e.c=='Korrektur')return true;const n=e.n;return !!n&&n.length>12&&n.length<24&&n.trim().toLowerCase()=='kontoabgleich'};/* v608: Kontoabgleich/Korrektur nie als Ausgabe */
/* v621 (Etappe 4): Felder (FELDER; Versionszähler der Migrationen ist SCHEMA oben) – eine Stelle, die sagt, welche Felder eine Buchung (exp) und eine Wiederkehrende (rec) haben dürfen.
   Neues Feld: hier eintragen (Typ s=Text, n=Zahl, b=Wahr/Falsch, o=Objekt, a=Liste; ?=optional) und bei Bedarf Migration in ensureFlags(). invChecks() prüft damit die Daten beim Start und im Selbsttest. */
/* v835–v858: Herkunft einer Buchung ist ein strukturiertes Feld `src` (Chip), kein Text. Als Quelle gilt NUR, was nachweisbar ist: `src` aus einem serverseitig authentifizierten Eingang (Feld `source` der Inbox, siehe supabase/drafts/inbox-source.md) und die app-internen Herkunftsmarker einkaufszettel/wechselgeld. Nie aus Text geraten: tg „siri“/„applepay“ aus Altbestand, ein „Apple Pay:“-Präfix oder „Dot“ im Namen sind KEINE Quelle (kein Chip, Text bleibt unverändert; alte tg-Einträge erscheinen wie früher als einfache Tags). */
const SRCL={siri:'Siri',applepay:'Apple Pay',dot:'Dot',einkaufszettel:'Einkaufszettel',wechselgeld:'Wechselgeld'},SRCTG=['einkaufszettel','wechselgeld'];
const srcOf=e=>{if(!e)return[];const o=new Set();if(e.src&&SRCL[e.src])o.add(e.src);(e.tg||[]).forEach(t=>{if(SRCTG.includes(t))o.add(t)});return[...o]};
const userTags=e=>((e&&e.tg)||[]).filter(t=>!SRCTG.includes(t)&&t!==(e&&e.src)),nShow=e=>String((e&&e.n)||'');
const FELDER={exp:{id:'s',type:'s',b:'s',to:'s?',a:'n',t:'n',c:'s?',n:'s?',corr:'b?',rid:'s?',pk:'s?',rf:'o?',rfOf:'s?',proj:'s?',bz:'s?',sh:'o?',alloc:'b?',adj:'o?',plc:'b?',pmv:'s?',mv:'b?',rlp:'s?',rlc:'s?',kwh:'n?',km:'n?',img:'s?',doc:'s?',ctr:'o?',art:'s?',zp:'o?',dn:'s?',src:'s?',avd:'s?'},
 rec:{id:'s',type:'s',b:'s',to:'s?',a:'n',day:'n',every:'n?',start:'s?',end:'s?',endC:'n?',paused:'b?',skip:'a?',n:'s?',c:'s?',hist:'a?',anc:'s?',rf:'o?'}};
const TYPES=['in','out','tr'];
function invChecks(){const R=[],names=new Set((S.accts||[]).map(a=>a.n)),fin=v=>typeof v=='number'&&isFinite(v),add=(regel,list,warn)=>{if(list.length)R.push({regel,msg:list.length+'× · z. B. '+list.slice(0,3).join(', '),warn:!!warn})};
  const chk=(L,kind,sch)=>{const ids=new Set(),dup=[],bad=[],unk=[],typ=[];(L||[]).forEach(e=>{if(!e||typeof e!='object'){bad.push('leerer Eintrag');return}const lab=(e.n||e.c||e.id||'?')+'';
    if(ids.has(e.id))dup.push(lab);else if(e.id!=null)ids.add(e.id);
    if(!TYPES.includes(e.type))typ.push(lab+' ('+e.type+')');
    if(!fin(e.a))bad.push(lab+' Betrag');if(kind=='exp'&&!fin(e.t))bad.push(lab+' Datum');if(kind=='rec'&&!(e.day>=1&&e.day<=31))bad.push(lab+' Tag');
    if(e.type=='tr'&&!e.to)bad.push(lab+' ohne Ziel');
    if(e.rf&&((e.rf.a!=null&&e.rf.a!==''&&!fin(+e.rf.a))||(e.rf.due&&!/^\d{4}-\d\d-\d\d$/.test(e.rf.due))))bad.push(lab+' Rückzahlung');
    if(e.b&&!names.has(e.b))unk.push(lab+' → '+e.b);
    Object.keys(sch).forEach(k=>{if(sch[k].slice(-1)!='?'&&e[k]==null&&!(k=='b'&&e.proj))bad.push(lab+' ohne '+k)})});
    add('Doppelte Kennung ('+kind+')',dup);add('Ungültiger Typ ('+kind+')',typ);add('Fehlende oder ungültige Werte ('+kind+')',bad);add('Unbekanntes Konto ('+kind+')',unk,true)};
  chk(S.exp,'exp',FELDER.exp);chk(S.rec,'rec',FELDER.rec);return R}
/* Fehlerlog: statt leerer catch-Blöcke; die letzten 30 Einträge bleiben lokal, sichtbar unter Einstellungen › Nutzung */
const ERRLOG_K='cf_errlog';
function cfWarn(ort,e){try{const L=JSON.parse(localStorage.getItem(ERRLOG_K)||'[]');L.push({t:Date.now(),o:ort,m:String(e&&e.message||e).slice(0,160)});localStorage.setItem(ERRLOG_K,JSON.stringify(L.slice(-30)))}catch(x){}}
function errLogGet(){try{return JSON.parse(localStorage.getItem(ERRLOG_K)||'[]')}catch(e){return[]}}
function cls(e){const corr=isCorrE(e),t=e.type;return{corr,plan:isPlan(e),aus:!corr&&t=='out',ein:!corr&&t=='in',umb:t=='tr',rf:!!e.rf,rid:!!e.rid}}
const isSpar=e=>!!e&&e.type=='tr'&&!e.alloc&&!!e.to&&e.b!=e.to&&!isCorrE(e)&&(isVerm(acc(e.to))||isStock(e.to))&&!(isVerm(acc(e.b))||isStock(e.b));
const isSparIn=e=>!!e&&e.type=='in'&&!isCorrE(e)&&isVerm(acc(e.b));
function flowSum(L){let inc=0,out=0,sv=0;(L||[]).forEach(e=>{if(!e||e.corr||isCorrE(e))return;if(e.type=='in')inc+=e.a;else if(e.type=='out')out+=e.a;if(isSpar(e)||isSparIn(e))sv+=e.a});const r2=v=>Math.round(v*100)/100;inc=r2(inc);out=r2(out);sv=r2(sv);return{inc,out,sv,rest:r2(inc-out-sv)}}
function dayAt(t,i){const d=new Date(t);d.setDate(d.getDate()+i);return d}
const dayStart0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
function fundAt(p,b){const T=Date.now();if(p.s.getTime()>T||p.e.getTime()<=T)return 0;const k=pkey(p),lim=p.s.getTime()+5*864e5;if(T>lim)return 0;
  const toB=e=>e.type=='tr'&&e.to==b&&!isCorrE(e)&&inP(e,p);
  /* eine heute schon gebuchte Umbuchung (z. B. manuell) hebt das Warten auf die Zuweisung nicht auf */
  const pl=S.exp.filter(e=>toB(e)&&isPlan(e)&&e.t<=lim&&(e.alloc||e.rid)&&dayStart0(e.t)>T).map(e=>e.t);
  const R=(S.rec||[]).filter(r=>!r.paused&&r.type=='tr'&&r.to==b&&r.alloc);
  R.forEach(r=>{if((r.skip||[]).includes(k)||S.exp.some(e=>e.rid==r.id&&e.pk==k))return;const d=recDue(r,p);if(d&&dayStart0(d)>T&&d.getTime()<=lim)pl.push(d.getTime())});
  if(pl.length)return dayStart0(Math.min(...pl));
  /* Bestand (Sinking Funds) ohne eigene Zuweisung: Monatszufluss kommt mit der Zuteilung der anderen Budgets */
  if(isStock(b)){const o=BUDG.filter(x=>x!=b&&!isK(x)&&!isStock(x)).map(x=>fundAt(p,x)).filter(Boolean);if(o.length)return Math.min(...o)}
  if(R.length||S.exp.some(e=>toB(e)&&!isPlan(e)))return 0;
  /* keine Zuweisung hinterlegt: am Gehalt festmachen (≥ 300 €) */
  const big=e=>e.type=='in'&&!isCorrE(e)&&e.a>=300&&inP(e,p)&&!WH(e.b);
  if(S.exp.some(e=>big(e)&&!isPlan(e)))return 0;
  /* Zuweisung/Gehalt ist für heute erfasst (z. B. 12:00): Tag hat begonnen, nicht mehr warten */
  if(S.exp.some(e=>isPlan(e)&&e.t<=lim&&dayStart0(e.t)<=T&&((toB(e)&&(e.alloc||e.rid))||big(e)))||R.some(r=>{if((r.skip||[]).includes(k)||S.exp.some(e=>e.rid==r.id&&e.pk==k))return false;const d=recDue(r,p);return !!d&&dayStart0(d)<=T&&d.getTime()>T}))return 0;
  const tm=dayStart0(T)+864e5;
  if(S.startLW||S.startSal)return tm;
  if(S.exp.some(e=>big(e)&&isPlan(e)&&e.t<=lim&&dayStart0(e.t)>T))return tm;
  return (S.rec||[]).some(r=>{if(r.paused||r.type!='in'||!(r.a>=300)||(r.skip||[]).includes(k)||S.exp.some(e=>e.rid==r.id&&e.pk==k))return false;const d=recDue(r,p);return !!d&&dayStart0(d)>T&&d.getTime()<=lim})?tm:0}
const fundWait=(p,b)=>!!fundAt(p,b);
const fundLeft=(p,b)=>{const a=fundAt(p,b);return a?Math.max(1,Math.round((a-dayStart0(Date.now()))/864e5)):0};
function calc(b,off=0){const p=period(off),L=S.exp.filter(e=>inP(e,p)&&!isPlan(e));
  if(isK(b)){const _a=acc(b),_an=ancD(_a)&&p.e.getTime()>_a.baseD,A=S.exp.filter(e=>e.t<p.e.getTime()&&!isPlan(e)&&(!_an||e.t>=_a.baseD)),sm=(f)=>A.filter(f).reduce((s,e)=>s+e.a,0);
    const bal=(typeof zinsAt=='function'?zinsAt(b,Math.min(p.e.getTime(),Date.now())):0)+(_an?+_a.baseVal:(_a.start||0))+sm(e=>e.type=='in'&&e.b==b)+sm(e=>e.type=='tr'&&e.to==b)-sm(e=>e.type=='out'&&e.b==b)-sm(e=>e.type=='tr'&&e.b==b);
    const ps=(f)=>L.filter(f).reduce((s,e)=>s+e.a,0);
    return{p,konto:true,list:L.filter(e=>e.b==b||e.to==b),out:ps(e=>e.type=='out'&&e.b==b),inc:ps(e=>e.type=='in'&&e.b==b),trO:ps(e=>e.type=='tr'&&e.b==b),trI:ps(e=>e.type=='tr'&&e.to==b),total:bal,used:0,rest:bal,tag:0,woche:0,pct:0}}
  const out=L.filter(e=>e.type=='out'&&e.b==b).reduce((s,e)=>s+e.a,0),inc=L.filter(e=>e.type=='in'&&e.b==b).reduce((s,e)=>s+e.a,0);
  const trO=L.filter(e=>e.type=='tr'&&e.b==b&&!e.alloc).reduce((s,e)=>s+e.a,0),trI=L.filter(e=>e.type=='tr'&&e.to==b&&!e.alloc).reduce((s,e)=>s+e.a,0);
  const stk=isStock(b);const fw=fundWait(p,b);let carry=0;if(stk){if(p.s.getTime()>S.since)carry=calc(b,off-1).rest}else if((isCarry(acc(b))||fw)&&p.s.getTime()>S.since){const pr=calc(b,off-1).rest;carry=fw&&!isCarry(acc(b))?Math.max(pr,0):pr}/* v647: Budgets sind echte Konten – Minus wandert mit */const sa=acc(b),st=(sa.start&&sa.startT===p.s.getTime())?sa.start:0;
  const total=(fw?0:budFor(b,p))+inc+trI+carry+st,used=out+trO,rest=total-used,tag=stk?0:p.left?Math.max(rest,0)/(fw?Math.min(fundLeft(p,b),p.left):p.left):0;
  return{p,stock:stk,list:L.filter(e=>e.b==b||e.to==b),out,inc,trO,trI,carry,st,total,used,rest,tag,woche:stk?0:Math.min(tag*7,Math.max(rest,0)),pct:stk?0:total?used/total:0}}
const isSinkN=n=>!!n&&(isStock(n)||/^sinking/i.test(n))/* v625: auch Sinking als Art „Konto“ (isStock ist dann false) */;
function isStock(b){if(!b||isK(b))return false;const a=S.accts.find(x=>x.n==b);return a&&a.stufe?a.stufe=='sparen':/sinking/i.test(b)}
const zone=p=>p<.6?'var(--ok)':p<.85?'var(--warn)':'var(--bad)';
/* budget state: ok, über Plan (more used than the plan allows by today), aufgebraucht (nothing left) */
function stat(c){const P=c.p,soll=c.total*Math.min((P.idx||P.len)/P.len,1),over=c.used-soll;
  if(c.stock)return c.rest<0?{k:'bad',col:'var(--bad)',txt:'Bestand im Minus',over:0}:{k:'ok',col:'var(--ok)',txt:'Bestand',over:0};
  if(c.rest<=0)return{k:'bad',col:'var(--bad)',txt:c.rest<0?'Überzogen um '+eur(-c.rest):'Budget aufgebraucht',over};
  if(over>0.5)return{k:'warn',col:'var(--warn)',txt:eur(over)+' über Plan',over};
  return{k:'ok',col:'var(--ok)',txt:'Im Plan',over}}
const badge=(s,onbg)=>s.k=='ok'?'':`<span class="badge ${s.k}${onbg?' onb':''}">${I(s.k=='bad'?'alert':'up',13)}${s.txt}</span>`;

function gTip(g,d){const today=g.idx>0&&g.idx<=g.len?g.idx:0,dt=dayAt(g.s,d-1),soll=g.t*d/g.len,fut=today&&d>today,spent=fut||!g.cum.length?g.u:g.cum[Math.min(d,g.cum.length)-1],diff=soll-spent;
  return tcHead((d==today?'Heute · ':'Bis ')+dt.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'})+` · Tag ${d}/${g.len}`)+tcRow('Ausgeben erlaubt',soll,'')+tcRow(fut?'Ausgegeben bis heute':'Ausgegeben',spent,'')+`<span class="tr" style="color:color-mix(in srgb,${diff>=0?'var(--ok)':'var(--bad)'} 80%,var(--bg))">${diff>=0?'Noch im Plan':'Über Plan'} <b>${eur(Math.abs(diff))}</b></span>`+(fut&&soll>g.u?`<span class="tr">Ab heute pro Tag <b>${eur(Math.max(0,(soll-g.u)/(d-today+1)))}</b></span>`:'')}
function tankFx(c,k){const P=c.p||period(0),r=c.total>0?Math.max(0,Math.min(1,c.rest/c.total)):0,pl=1-Math.min((P.idx||P.len)/P.len,1);
  const sc=k&&!S.scnOff?`<i class="tk-sc" aria-hidden="true">${scene(k)}</i>`:'';
  return sc+`<i class="tk-f" style="height:${(r*100).toFixed(1)}%" aria-hidden="true"></i>${pl>0.005&&pl<0.995?`<i class="tk-p" style="bottom:${(pl*100).toFixed(1)}%" aria-hidden="true"><span>heute</span></i>`:''}`}
function gauge(pct,col,big,max,sc,gd){const P=gd?{idx:gd.idx,len:gd.len}:period(0),soll=(P.idx-.5)/P.len,r=78,cx=100,cy=92,a=p=>Math.PI*(1-Math.max(0,Math.min(p,1)));
  const pt=(p,rr)=>[cx+rr*Math.cos(a(p)),cy-rr*Math.sin(a(p))];
  const arc=(p0,p1,c)=>{const[x1,y1]=pt(p0,r),[x2,y2]=pt(p1,r);return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/>`};
  const rest=Math.max(0,Math.min(1,1-pct)),sr=1-soll,[s1x,s1y]=pt(sr,r-12),[s2x,s2y]=pt(sr,r+12);
  return `<svg viewBox="0 0 200 ${big?120:104}" width="100%" role="img" aria-label="${Math.round(rest*100)} Prozent übrig"${gd?` class="gg" data-g="${esc(JSON.stringify(gd))}" style="cursor:pointer"`:''}>
   ${arc(0,1,'var(--fill)')}${rest>0.005?arc(0,rest,sc||zone(pct)):''}
   <line x1="${s1x.toFixed(1)}" y1="${s1y.toFixed(1)}" x2="${s2x.toFixed(1)}" y2="${s2y.toFixed(1)}" stroke="var(--fg)" stroke-width="2.5" stroke-linecap="round"/>
   ${gd?`<line class="gmk" x1="0" y1="0" x2="0" y2="0" stroke="${col=='#fff'?'#fff':'var(--accent)'}" stroke-width="4" stroke-linecap="round" style="display:none"/>`:''}
   ${big?`<text x="22" y="114" text-anchor="middle" font-size="10" style="fill:var(--muted)">0 €</text><text x="178" y="114" text-anchor="middle" font-size="10" style="fill:var(--muted)">${eur0(max)}</text>`:''}</svg>`}

