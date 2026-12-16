/* ---------- v680: Analyse-Paket und Auffälligkeiten mit Rang (Penny als Analystin, Etappe 1) ----------
   Rechnet die App selbst, ohne KI. Liest nur: Archiv (MoneyControl) fließt als Zeitreihe ein, ändert aber nie Salden. */
function anaRows(s,e){const h=histT(),L=RX().filter(x=>x.t>=s&&x.t<e&&x.t>=h);let A=[];try{A=archIn(s,e)}catch(x){}return L.concat(A)}
function anaMon(o){const p=period(o),R=anaRows(p.s.getTime(),p.e.getTime()),m={p,inc:0,out:0,cat:{},fix:{},n:{},has:false,arch:false};
  R.forEach(x=>{if(isPlan(x)||isCorrE(x)||x.virt||(x.b&&WH(x.b)))return;m.has=true;if(x.t<histT())m.arch=true;
    if(x.type=='in')m.inc+=x.a;else if(x.type=='out'){m.out+=x.a;const c=x.c||'Sonstiges';m.cat[c]=(m.cat[c]||0)+x.a;m.n[c]=(m.n[c]||0)+1;if(isFixE(x))m.fix[c]=(m.fix[c]||0)+x.a}});return m}
/* Normalwert aus bis zu 12 vollen Monaten davor (App + Archiv); n = Anzahl Monate mit Daten */
function anaNorm(o){const M=[];for(let i=1;i<=12;i++){const m=anaMon(o-i);if(m.has&&m.out>0)M.push(m)}
  const av={},cats=new Set();M.forEach(m=>Object.keys(m.cat).forEach(c=>cats.add(c)));
  cats.forEach(c=>{av[c]=M.reduce((s,m)=>s+Math.max(0,(m.cat[c]||0)-(m.fix[c]||0)),0)/M.length});
  const q=M.filter(m=>m.inc>0).map(m=>(m.inc-m.out)/m.inc);
  return{n:M.length,arch:M.filter(m=>m.arch).length,cat:av,inc:M.length?M.reduce((s,m)=>s+m.inc,0)/M.length:0,out:M.length?M.reduce((s,m)=>s+m.out,0)/M.length:0,q:q.length?q.reduce((s,x)=>s+x,0)/q.length:null}}
function anaPack(o){const cur=anaMon(o),prev=anaMon(o-1),nm=anaNorm(o),P=cur.p,f=o==0?Math.max(P.idx,1)/P.len:1;
  const flags=[],cats=Object.keys(cur.cat).map(c=>{const v=Math.max(0,cur.cat[c]-(cur.fix[c]||0)),a=nm.cat[c]||0;return{c,sum:cur.cat[c],v,n:cur.n[c]||0,avg:a,prev:prev.cat[c]||0,d:nm.n>=3?v-a*f:0}}).sort((x,y)=>y.sum-x.sum);
  if(nm.n>=3&&f>=.3)cats.forEach(x=>{const base=x.avg*f;if(base<=0)return;
    if(x.v>base*1.25&&x.d>=30)flags.push({k:'cat',rank:x.v>base*1.5||x.d>=100?'r':'y',eur:x.d,c:x.c,t:x.c+' '+eur0(x.v)+' (+'+eur0(x.d)+' über Ø)',s:'Ø '+nm.n+' Monate '+eur0(x.avg)+(f<1?', bis heute üblich '+eur0(base):'')+(nm.arch?' · inkl. Archiv':'')});
    else if(x.v<base*.8&&base-x.v>=40)flags.push({k:'low',rank:'g',eur:base-x.v,c:x.c,t:x.c+' '+eur0(base-x.v)+' unter Ø',s:'Ø '+nm.n+' Monate '+eur0(x.avg)})});
  if(cur.inc>0&&cur.out>cur.inc&&f>=.8)flags.push({k:'def',rank:'r',eur:cur.out-cur.inc,t:'Ausgaben '+eur0(cur.out-cur.inc)+' über den Einnahmen',s:'Einnahmen '+eur0(cur.inc)+', Ausgaben '+eur0(cur.out)});
  const qn=cur.inc>0?(cur.inc-cur.out)/cur.inc:null;
  if(qn!=null&&nm.q!=null&&nm.n>=3&&f>=.8&&qn<nm.q-.05&&cur.out<=cur.inc)flags.push({k:'q',rank:'y',eur:(nm.q-qn)*cur.inc,t:'Übrig '+Math.round(qn*100)+' % der Einnahmen statt Ø '+Math.round(nm.q*100)+' %',s:'Einnahmen '+eur0(cur.inc)+', Ausgaben '+eur0(cur.out)});
  try{BUDG.filter(b=>!isK(b)&&!isTabu(b)).forEach(b=>{const c=calc(b,o);if(c.rest<-1&&c.total>0)flags.push({k:'bud',rank:c.rest<-c.total*.1?'r':'y',eur:-c.rest,t:(SHORT[b]||b)+' '+eur0(-c.rest)+' überzogen',s:eur0(c.used)+' von '+eur0(c.total)})})}catch(e){}
  if(o==0)try{priceWatch().slice(0,2).forEach(x=>flags.push({k:'fix',rank:'y',eur:Math.abs(x.d),t:(x.r.n||x.r.c)+' '+(x.d>0?'+':'')+eur0(x.d)+' gegenüber Plan',s:'Fixkosten-Betrag geändert'}))}catch(e){}
  const W={r:0,y:1,g:2};flags.sort((a,b)=>W[a.rank]-W[b.rank]||b.eur-a.eur);
  const top=flags.filter(x=>x.rank!='g').slice(0,5),good=flags.filter(x=>x.rank=='g').slice(0,1),lever=flags.find(x=>x.k=='cat'&&f==1);
  const amp=top.some(x=>x.rank=='r')?'r':top.length?'y':'g';
  return{o,label:P.label,f,inc:cur.inc,out:cur.out,saldo:cur.inc-cur.out,quote:qn,normN:nm.n,archN:nm.arch,cats,flags:top.concat(good),amp,lever}}
function anaCardHtml(o){let A;try{A=anaPack(o)}catch(e){return''}if(!A.inc&&!A.out)return'';
  const T={r:'Rot',y:'Gelb',g:'Grün'},H={r:'Hier sollte etwas passieren.',y:'Solide, aber '+(A.flags.filter(x=>x.rank!='g').length==1?'ein Punkt fällt':A.flags.filter(x=>x.rank!='g').length+' Punkte fallen')+' auf.',g:'Alles im üblichen Rahmen.'};
  const rows=A.flags.map(x=>`<div class="anaf"><i class="ana-${x.rank}"></i><div><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div></div>`).join('');
  return `<div class="sec"><div class="sh">Penny bewertet</div><div class="mmcard anac"><div class="anah"><i class="ana-dot ana-${A.amp}"></i><div><b>${T[A.amp]}: ${H[A.amp]}</b><span>${A.quote!=null?'Übrig '+Math.round(A.quote*100)+' % der Einnahmen · ':''}Einnahmen ${eur0(A.inc)}, Ausgaben ${eur0(A.out)}${A.f<1?' (bis heute)':''}</span></div></div>
   ${rows?`<div class="anas">Auffälligkeiten</div>${rows}`:`<div class="anas">${A.normN<3?'Für Vergleiche fehlen noch Vormonate.':'Keine Abweichung vom üblichen Ausgabeverhalten.'}</div>`}
   ${A.lever?`<div class="anas">Hebel</div><div class="anaf"><i class="ana-y"></i><div><b>${esc(A.lever.c)} zurück auf Ø: +${eur0(A.lever.eur)} im Monat</b><span>${eur0(A.lever.eur*12)} im Jahr</span></div></div>`:''}
   <div class="anap">Zahlen rechnet die App${A.archN?' (inkl. MoneyControl-Archiv)':''}. Normal = Ø der letzten ${A.normN} Monate.</div></div></div>`}
