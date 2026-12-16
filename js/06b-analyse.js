/* ---------- v680: Analyse-Paket und Auffälligkeiten mit Rang (Penny als Analystin, Etappe 1) ----------
   Rechnet die App selbst, ohne KI. Liest nur: Archiv (MoneyControl) fließt als Zeitreihe ein, ändert aber nie Salden. */
let ANA_ACC=null;
function anaRows(s,e){const h=histT(),L=RX().filter(x=>x.t>=s&&x.t<e&&x.t>=h);let A=[];try{A=archIn(s,e)}catch(x){}const R=L.concat(A);return ANA_ACC?R.filter(x=>x.b==ANA_ACC):R}
function anaMon(o){const p=period(o),R=anaRows(p.s.getTime(),p.e.getTime()),m={p,inc:0,out:0,cat:{},fix:{},n:{},has:false,arch:false};
  R.forEach(x=>{if(isPlan(x)||isCorrE(x)||x.virt||(x.b&&WH(x.b)))return;m.has=true;if(x.t<histT())m.arch=true;
    if(x.type=='in')m.inc+=x.a;else if(x.type=='out'){m.out+=x.a;const c=x.c||'Sonstiges';m.cat[c]=(m.cat[c]||0)+x.a;m.n[c]=(m.n[c]||0)+1;if(isFixE(x))m.fix[c]=(m.fix[c]||0)+x.a}});return m}
/* Normalwert aus bis zu 12 vollen Monaten davor (App + Archiv); n = Anzahl Monate mit Daten */
function anaNorm(o){const M=[];for(let i=1;i<=12;i++){const m=anaMon(o-i);if(m.has&&m.out>0)M.push(m)}
  const av={},cats=new Set();M.forEach(m=>Object.keys(m.cat).forEach(c=>cats.add(c)));
  cats.forEach(c=>{av[c]=M.reduce((s,m)=>s+Math.max(0,(m.cat[c]||0)-(m.fix[c]||0)),0)/M.length});
  const q=M.filter(m=>m.inc>0).map(m=>(m.inc-m.out)/m.inc);
  return{n:M.length,arch:M.filter(m=>m.arch).length,cat:av,inc:M.length?M.reduce((s,m)=>s+m.inc,0)/M.length:0,out:M.length?M.reduce((s,m)=>s+m.out,0)/M.length:0,q:q.length?q.reduce((s,x)=>s+x,0)/q.length:null}}
function anaSpan(s,e){const R=anaRows(s,e),m={s,e,inc:0,out:0,tr:0,cat:{},fix:{},n:{},it:{},ini:[],fixL:{},acc:{}};
  R.forEach(x=>{if(isPlan(x)||isCorrE(x)||x.virt||(x.b&&WH(x.b)))return;
    if(x.type=='in'){m.inc+=x.a;m.ini.push(x)}
    else if(x.type=='out'){m.out+=x.a;const c=x.c||'Sonstiges';m.cat[c]=(m.cat[c]||0)+x.a;m.n[c]=(m.n[c]||0)+1;(m.it[c]=m.it[c]||[]).push(x);if(x.b)m.acc[x.b]=(m.acc[x.b]||0)+x.a;if(isFixE(x)){m.fix[c]=(m.fix[c]||0)+x.a;const k=x.n||c;m.fixL[k]=(m.fixL[k]||0)+x.a}}
    else if(x.type=='tr')m.tr+=x.a});return m}
function anaMonOff(t){for(let o=3;o>=-120;o--){const p=period(o);if(p.s.getTime()<=t&&t<p.e.getTime())return o}return 0}
function anaPackSpan(s,e,label){const o0=anaMonOff(s),mo=Math.max(1,Math.round((e-s)/(30.44*864e5))),cur=anaSpan(s,e),one=mo==1&&Math.abs(period(o0).e.getTime()-e)<2*864e5,
    pv=one?[period(o0-1).s.getTime(),period(o0-1).e.getTime()]:[s-(e-s),s],prev=anaSpan(pv[0],pv[1]),nm0=anaNorm(o0),
    f=e<=Date.now()?1:Math.max(.01,(Date.now()-s)/(e-s)),nm={n:nm0.n,arch:nm0.arch,cat:{},inc:nm0.inc*mo,out:nm0.out*mo,q:nm0.q};Object.keys(nm0.cat).forEach(c=>nm.cat[c]=nm0.cat[c]*mo);
  const flags=[],cats=Object.keys(cur.cat).map(c=>{const v=Math.max(0,cur.cat[c]-(cur.fix[c]||0)),a=nm.cat[c]||0;return{c,sum:cur.cat[c],v,n:cur.n[c]||0,avg:a,prev:prev.cat[c]||0,d:nm.n>=3?v-a*f:0}}).sort((x,y)=>y.sum-x.sum);
  const M=mo>1?'Monats-Ø × '+mo:'Ø '+nm.n+' Monate';
  if(nm.n>=3&&f>=.3)cats.forEach(x=>{const base=x.avg*f;if(base<=0)return;
    if(x.v>base*1.25&&x.d>=30*mo)flags.push({k:'cat',rank:x.v>base*1.5||x.d>=100*mo?'r':'y',eur:x.d,c:x.c,t:x.c+' '+eur0(x.v)+' (+'+eur0(x.d)+' über Ø)',s:M+' '+eur0(x.avg)+(f<1?', bis heute üblich '+eur0(base):'')+(nm.arch?' · inkl. Archiv':'')});
    else if(x.v<base*.8&&base-x.v>=40*mo)flags.push({k:'low',rank:'g',eur:base-x.v,c:x.c,t:x.c+' '+eur0(base-x.v)+' unter Ø',s:M+' '+eur0(x.avg)})});
  if(cur.inc>0&&cur.out>cur.inc&&f>=.8)flags.push({k:'def',rank:'r',eur:cur.out-cur.inc,t:'Ausgaben '+eur0(cur.out-cur.inc)+' über den Einnahmen',s:'Einnahmen '+eur0(cur.inc)+', Ausgaben '+eur0(cur.out)});
  const qn=cur.inc>0?(cur.inc-cur.out)/cur.inc:null;
  if(qn!=null&&nm.q!=null&&nm.n>=3&&f>=.8&&qn<nm.q-.05&&cur.out<=cur.inc)flags.push({k:'q',rank:'y',eur:(nm.q-qn)*cur.inc,t:'Übrig '+Math.round(qn*100)+' % der Einnahmen statt Ø '+Math.round(nm.q*100)+' %',s:'Einnahmen '+eur0(cur.inc)+', Ausgaben '+eur0(cur.out)});
  if(one)try{BUDG.filter(b=>!isK(b)&&!isTabu(b)).forEach(b=>{const c=calc(b,o0);if(c.rest<-1&&c.total>0)flags.push({k:'bud',rank:c.rest<-c.total*.1?'r':'y',eur:-c.rest,t:(SHORT[b]||b)+' '+eur0(-c.rest)+' überzogen',s:eur0(c.used)+' von '+eur0(c.total)})})}catch(e){}
  if(o0==0&&one)try{priceWatch().slice(0,2).forEach(x=>flags.push({k:'fix',rank:'y',eur:Math.abs(x.d),t:(x.r.n||x.r.c)+' '+(x.d>0?'+':'')+eur0(x.d)+' gegenüber Plan',s:'Fixkosten-Betrag geändert'}))}catch(e){}
  const W={r:0,y:1,g:2};flags.sort((a,b)=>W[a.rank]-W[b.rank]||b.eur-a.eur);
  const top=flags.filter(x=>x.rank!='g').slice(0,5),good=flags.filter(x=>x.rank=='g').slice(0,1),lever=flags.find(x=>x.k=='cat'&&f==1&&one);
  const amp=top.some(x=>x.rank=='r')?'r':top.length?'y':'g';
  return{s,e,o:o0,mo,one,label,f,cur,prev,nm,inc:cur.inc,out:cur.out,saldo:cur.inc-cur.out,quote:qn,normN:nm.n,archN:nm.arch,cats,flags:top.concat(good),amp,lever}}
function anaPack(o){const P=period(o);return anaPackSpan(P.s.getTime(),P.e.getTime(),P.label)}
function anaCardHtml(o){let A;try{A=anaPack(o)}catch(e){return''}if(!A.inc&&!A.out)return'';
  const T={r:'Rot',y:'Gelb',g:'Grün'},H={r:'Hier sollte etwas passieren.',y:'Solide, aber '+(A.flags.filter(x=>x.rank!='g').length==1?'ein Punkt fällt':A.flags.filter(x=>x.rank!='g').length+' Punkte fallen')+' auf.',g:'Alles im üblichen Rahmen.'};
  const rows=A.flags.map(x=>`<div class="anaf"><i class="ana-${x.rank}"></i><div><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div></div>`).join('');
  return `<div class="sec"><div class="sh">Penny bewertet</div><div class="mmcard anac"><div class="anah"><i class="ana-dot ana-${A.amp}"></i><div><b>${T[A.amp]}: ${H[A.amp]}</b><span>${A.quote!=null?'Übrig '+Math.round(A.quote*100)+' % der Einnahmen · ':''}Einnahmen ${eur0(A.inc)}, Ausgaben ${eur0(A.out)}${A.f<1?' (bis heute)':''}</span></div></div>
   ${rows?`<div class="anas">Auffälligkeiten</div>${rows}`:`<div class="anas">${A.normN<3?'Für Vergleiche fehlen noch Vormonate.':'Keine Abweichung vom üblichen Ausgabeverhalten.'}</div>`}
   ${A.lever?`<div class="anas">Hebel</div><div class="anaf"><i class="ana-y"></i><div><b>${esc(A.lever.c)} zurück auf Ø: +${eur0(A.lever.eur)} im Monat</b><span>${eur0(A.lever.eur*12)} im Jahr</span></div></div>`:''}
   ${(()=>{const r=anaCachedFor(A);return r?anaAiHtml(r):aiOn()?`<button class="btn soft" data-ana="ki:${o}" style="margin-top:10px">Von Penny bewerten lassen</button>`:''})()}
   <div class="anap">Zahlen rechnet die App${A.archN?' (inkl. MoneyControl-Archiv)':''}. Normal = Ø der letzten ${A.normN} Monate.</div></div></div>`}
/* ---------- Etappe 2: KI-Bewertung (nur Aggregate), Fazit, Penny-Fenster, PDF-Bericht ---------- */
const AIA={},ANA_O={verm:true,ki:true,alle:false};let ANA_BUSY=false;
const anaR2=v=>Math.round((+v||0)*100)/100;
function anaAiData(A){const c=aiCfg();let w=null,g=null;try{if(ANA_O.verm){w=aiTools.wealth_status();g=aiTools.goals_status()}}catch(e){}
  return{name:uName()||undefined,zeitraum:A.label,monate_im_zeitraum:A.mo,bis_heute_nur_anteilig:A.f<1||undefined,einnahmen:anaR2(A.inc),ausgaben:anaR2(A.out),uebrig_quote_prozent:A.quote!=null?Math.round(A.quote*100):null,
   vorperiode:{einnahmen:anaR2(A.prev.inc),ausgaben:anaR2(A.prev.out)},normal_fuer_diesen_zeitraum:{ausgaben:anaR2(A.nm.out),einnahmen:anaR2(A.nm.inc),uebrig_quote_prozent:A.nm.q!=null?Math.round(A.nm.q*100):null,monate_basis:A.normN,mit_archiv:A.archN>0},
   kategorien:A.cats.slice(0,14).map(x=>({name:x.c,summe:anaR2(x.sum),anzahl:x.n,davon_fix:anaR2(A.cur.fix[x.c]||0),vorperiode:anaR2(x.prev),normal:anaR2(x.avg*(A.f<1?A.f:1))})),
   toepfe:Object.keys(A.cur.acc).map(b=>({name:SHORT[b]||b,ausgegeben:anaR2(A.cur.acc[b])})),
   auffaelligkeiten_der_app:A.flags.map(x=>({rang:{r:'rot',y:'gelb',g:'gut'}[x.rank],text:x.t,detail:x.s})),vermoegen:w,ziele_und_kredite:g}}
const ANA_SCHEMA={type:'object',additionalProperties:false,required:['ampel','fazit','auffaelligkeiten','hebel'],properties:{ampel:{type:'string',enum:['rot','gelb','gruen']},fazit:{type:'string'},auffaelligkeiten:{type:'array',items:{type:'object',additionalProperties:false,required:['titel','begruendung'],properties:{titel:{type:'string'},begruendung:{type:'string'}}}},hebel:{type:'array',items:{type:'object',additionalProperties:false,required:['text'],properties:{text:{type:'string'}}}}}};
function anaNums(t){return(String(t).match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>parseFloat(x.replace(/\./g,'').replace(',','.')))}
/* Prüft, ob die genannten Euro-Beträge aus den Daten ableitbar sind (Wert, Summe, Differenz, ×12); sonst Hinweis statt Erfindung */
function anaCheck(text,data){const base=[...new Set(anaNums(JSON.stringify(data)).filter(x=>isFinite(x)))].slice(0,80),ok=new Set(base);
  base.forEach(a=>{ok.add(a*12);base.forEach(b=>{ok.add(a+b);ok.add(Math.abs(a-b))})});const near=v=>{for(const x of ok)if(Math.abs(x-v)<=Math.max(1,x*.01))return true;return false};
  const bad=[];(String(text).match(/\d[\d.]*(?:,\d+)?\s*(?:€|Euro)/g)||[]).forEach(m=>{const v=anaNums(m)[0];if(v>=10&&!near(v))bad.push(m.trim())});return bad}
async function anaAiRun(A,force){const key=A.s+'|'+A.e+'|'+Math.round(A.inc)+'|'+Math.round(A.out)+'|'+(ANA_O.verm?1:0);if(!force&&AIA[key])return AIA[key];const c=aiCfg(),data=anaAiData(A);
  const r=await aiOnce(c.deep,[{type:'text',text:AISYS+'\n\n'+(typeof pnKnowTxt=='function'?pnKnowTxt():'')+'Du bist jetzt Finanzanalystin. Bewerte den Zeitraum als JSON: ampel (rot nur bei echtem Handlungsbedarf, gelb bei Auffälligkeiten, gruen sonst), fazit (3 bis 4 Sätze, Zahl zuerst, ehrlich aber ermutigend, am Ende ein konkreter nächster Schritt), auffaelligkeiten (höchstens 3, nur aus auffaelligkeiten_der_app oder klar aus den Zahlen, mit Vergleich zum Normal), hebel (höchstens 3, jeweils mit Euro-Betrag pro Monat). Nenne nur Beträge, die in den Daten stehen oder daraus einfach berechnet sind. Fixkosten (davon_fix) nicht als Sparpotenzial werten. Kein Moralisieren, keine Anlage-, Steuer- oder Rechtsberatung. Bei bis_heute_nur_anteilig ist der Zeitraum noch nicht vorbei.\n\nDaten:\n'+JSON.stringify(data)}],ANA_SCHEMA,2500,'medium');
  r.bad=anaCheck([r.fazit].concat((r.auffaelligkeiten||[]).map(x=>x.titel+' '+x.begruendung),(r.hebel||[]).map(x=>x.text)).join('\n'),data);AIA[key]=r;return r}
function anaAiHtml(r){const T={rot:'Rot',gelb:'Gelb',gruen:'Grün'};
  return `<div class="anaki"><b>Fazit von Penny · ${T[r.ampel]||''}</b><p>${esc(r.fazit)}</p>${(r.auffaelligkeiten||[]).map(x=>`<p><b>${esc(x.titel)}</b><br>${esc(x.begruendung)}</p>`).join('')}${(r.hebel||[]).length?'<p><b>Hebel</b></p><ul class="ai-ul">'+r.hebel.map(x=>'<li>'+esc(x.text)+'</li>').join('')+'</ul>':''}${r.bad&&r.bad.length?`<p class="anap">Diese Beträge konnte die App nicht nachrechnen: ${esc(r.bad.join(', '))}. Bitte prüfen.</p>`:''}</div>`}
function anaCachedFor(A){return AIA[A.s+'|'+A.e+'|'+Math.round(A.inc)+'|'+Math.round(A.out)+'|'+(ANA_O.verm?1:0)]}
/* Penny-Fenster: ersetzt den festen KI-Rückblick durch die Auswertung */
async function aiReview(){const m={q:'Auswertung',h:`<p class="a-s aq-pf">${penny('gruebelt',22)} Penny wertet aus …</p>`};PTHINK=true;AQ.msgs.push(m);if(AQ.msgs.length>20)AQ.msgs.shift();asstOpen=true;renderAsst();aiScroll();
  try{const A=anaPack(0),r=await anaAiRun(A);m.f=['Wo kann ich sparen?','Vergleich zum Vormonat','Was kommt diese Woche?'];m.h=anaAiHtml(r)+`<p class="a-s aq-pf">${penny(r.ampel=='rot'?'minus':r.ampel=='gruen'?'plus':pMood(),20)} Penny${aiUse().usd>=aiCfg().lim*.8?' · KI-Limit: '+usd(aiUse().usd)+' von '+usd(aiCfg().lim):''}</p>`}
  catch(e){m.h=`<p>${esc(aiErr(e))}</p>`}PTHINK=false;renderAsst();aiScroll()}
document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-ana]');if(!b)return;const k=b.dataset.ana;
  if(k.startsWith('ki:')){if(ANA_BUSY)return;ANA_BUSY=true;toast('Penny bewertet …');try{await anaAiRun(anaPack(+k.slice(3)),true)}catch(e){toast(aiErr(e))}ANA_BUSY=false;render()}
  else if(k.startsWith('opt:')){const o=k.slice(4);ANA_O[o]=!ANA_O[o];render()}
  else if(k=='pdf'){if(ANA_BUSY)return;ANA_BUSY=true;try{await anaPdf()}catch(e){toast('PDF nicht möglich: '+(e&&e.message||e))}ANA_BUSY=false}});

/* ---------- PDF-Bericht (Systemdruck › Als PDF sichern); Zeitraum und Konto wie im Finanzbericht ---------- */
const anaE=eur0,anaT=(h,rows,al)=>`<table class="apt"><tr>${h.map((x,i)=>`<th${i?' class="r"':''}>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map((x,i)=>`<td${i?' class="r"':''}>${x}</td>`).join('')}</tr>`).join('')}</table>`;
function anaPdfHtml(A,res,O){const d=t=>new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}),dd=t=>new Date(t).toLocaleDateString('de-DE'),T={r:'Rot',y:'Gelb',g:'Grün',rot:'Rot',gelb:'Gelb',gruen:'Grün'},amp=res?{rot:'r',gelb:'y',gruen:'g'}[res.ampel]:A.amp,cur=A.cur,mon=[];
  for(let i=11;i>=0;i--)mon.push(anaMon(A.o-i));const mx=Math.max(1,...mon.map(m=>Math.max(m.inc,m.out)));
  const chart=mon.map(m=>`<div class="apb"><i style="height:${Math.round(m.inc/mx*100)}%;background:#9CC7B0"></i><i style="height:${Math.round(m.out/mx*100)}%;background:${m.out>m.inc&&m.inc>0?'#B5525E':'#5E7F6C'}"></i><span>${m.p.label.slice(0,3)}</span></div>`).join('');
  const nmo=A.nm,sav=A.quote!=null?Math.round(A.quote*100)+' %':'–';
  const flags=A.flags.map(x=>`<div class="apf"><i class="c${x.rank}"></i><div><b>${esc(x.t)}</b><br><span>${esc(x.s)}</span></div></div>`).join('')||'<div class="m">Keine Abweichung vom üblichen Ausgabeverhalten.</div>';
  const catRows=A.cats.slice(0,12).map(x=>[esc(x.c),anaE(x.sum),anaE(x.prev),x.avg?anaE(x.avg*A.f):'–',A.normN>=3&&x.avg?(x.d>=0?'+':'')+anaE(x.d):'–']);
  const topA=Object.keys(cur.it).sort((a,b)=>cur.cat[b]-cur.cat[a]).slice(0,12).map(c=>{const L=cur.it[c].slice().sort((a,b)=>b.a-a.a),show=O.alle?L.slice().sort((a,b)=>a.t-b.t):L.slice(0,5),rest=O.alle?0:L.slice(5).reduce((s,x)=>s+x.a,0),X=A.cats.find(y=>y.c==c)||{};
    return `<div class="apc"><b>${esc(c)}</b><span>${anaE(cur.cat[c])} · ${cur.n[c]} Buchungen${A.normN>=3&&X.d>=30?' · '+anaE(X.d)+' über Ø':''}</span></div>${anaT(['Datum','Name','Topf','Betrag'],show.map(x=>[d(x.t),esc(x.n||c),esc(SHORT[x.b]||x.b||''),anaE(x.a)]).concat(rest?[['',`… ${L.length-5} weitere`,'',anaE(rest)]]:[]))}`}).join('');
  const inc=anaT(['Datum','Name','Betrag'],cur.ini.slice().sort((a,b)=>a.t-b.t).slice(0,14).map(x=>[d(x.t),esc(x.n||x.c||'Einnahme'),anaE(x.a)]).concat([['','<b>Summe</b>','<b>'+anaE(cur.inc)+'</b>']]));
  const fx=Object.entries(cur.fixL).sort((a,b)=>b[1]-a[1]).slice(0,12),fixT=fx.length?anaT(['Fixkosten und Abos','Betrag'],fx.map(([k,v])=>[esc(k),anaE(v)]).concat([['<b>Summe Fixkosten im Zeitraum</b>','<b>'+anaE(fx.reduce((s,x)=>s+x[1],0))+'</b>']])):'';
  const tops=A.one?BUDG.filter(b=>!isK(b)&&!isTabu(b)).map(b=>{const c=calc(b,A.o);return[esc(SHORT[b]||b),anaE(c.total),anaE(c.used),(c.rest<0?'<span class="bad">':'<span>')+anaE(c.rest)+'</span>']}):Object.keys(cur.acc).map(b=>[esc(SHORT[b]||b),'–',anaE(cur.acc[b]),'']);
  const topT=anaT(A.one?['Topf','Budget','Ausgegeben','Rest']:['Topf','','Ausgegeben',''],tops);
  let kon=[];try{kon=S.accts.filter(a=>!isTabu(a.n)).map(a=>{const x=balAt(a.n,A.s-1),y=balAt(a.n,Math.min(A.e,Date.now())-1);return[esc(SHORT[a.n]||a.n),anaE(x),anaE(y),(y-x>=0?'+':'')+anaE(y-x)]}).filter(r=>r[1]!=anaE(0)||r[2]!=anaE(0))}catch(e){}
  let verm='';if(O.verm&&depShow&&!ANA_ACC)try{const W=wParts(),M=30.44*864e5,E=Math.min(A.e,Date.now()),at=t=>W.reduce((s,x)=>s+(x.f?x.f(t):0),0),debts=(S.debts||[]).filter(x=>!x.done).map(x=>{const i=debtInfo(x);return[esc(x.n)+' (Rest)',anaE(i.rest),'','']});
    verm=`<h2>Vermögen und Schulden</h2>${anaT(['','Ende','vor 1 Mon.','vor 12 Mon.'],[['Netto-Vermögen',anaE(at(E)),anaE(at(E-M)),anaE(at(E-12*M))]].concat(debts))}`}catch(e){}
  const ki=res?`<div class="apfz"><b>Fazit von Penny · ${A.label}</b> <span>${T[res.ampel]||''}</span><p>${esc(res.fazit)}</p>${(res.hebel||[]).length?'<p><b>Hebel:</b> '+res.hebel.map(x=>esc(x.text)).join(' · ')+'</p>':''}${res.bad&&res.bad.length?'<p class="m">Nicht nachgerechnete Beträge: '+esc(res.bad.join(', '))+'</p>':''}</div>`:'';
  const css=`<style>#printRoot .ap{font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact}#printRoot .ap h1{font-size:20px;margin:0}.ap .apt{width:100%;border-collapse:collapse}#printRoot .ap h2{font-size:13px;border-bottom:1px solid #ccc;padding-bottom:3px;margin:14px 0 5px}.ap .m,.ap .apf span,.ap .apc span{color:#666}.ap .hd{display:flex;justify-content:space-between;border-bottom:2px solid #3E7A5C;padding-bottom:6px}.ap .am{display:flex;gap:8px;align-items:center;background:#EEF2EF;border-radius:8px;padding:8px;margin-top:8px}.ap .dot{width:20px;height:20px;border-radius:50%;flex:none}.ap .cr,.ap .dot.r{background:#B5525E}.ap .cy,.ap .dot.y{background:#C58A2B}.ap .cg,.ap .dot.g{background:#2F7A52}.ap .k{display:flex;gap:6px;margin-top:8px}.ap .k div{flex:1;background:#EEF2EF;border-radius:6px;padding:6px}.ap .k b{display:block;font-size:14px}.ap .apf{display:flex;gap:6px;margin:5px 0}.ap .apf i{width:5px;border-radius:3px;flex:none}.ap .apt td,.ap .apt th{padding:2px 3px;border-bottom:1px solid #e2e2e2}.ap .r{text-align:right!important}.ap .apch{display:flex;gap:4px;height:80px;align-items:flex-end;margin:6px 0 16px}.ap .apb{flex:1;display:flex;gap:1px;align-items:flex-end;height:100%;position:relative}.ap .apb i{flex:1;display:block}.ap .apb span{position:absolute;bottom:-12px;left:0;right:0;text-align:center;font-size:7px;color:#666}.ap .apc{display:flex;justify-content:space-between;background:#EEF2EF;padding:3px 5px;border-radius:4px;margin-top:8px;font-weight:700}.ap .apc span{font-weight:400}.ap .apfz{border:1.5px solid #3E7A5C;border-radius:8px;padding:6px 10px;background:#F4F9F6;margin-top:10px;page-break-inside:avoid}.ap .bad{color:#B5525E}.ap .pg{page-break-after:always}.ap .ft{color:#666;font-size:9px;margin-top:10px}</style>`;
  return `${css}<div class="ap"><div class="pg"><div class="hd"><div><h1>Finanzbericht ${esc(A.label)}</h1><div class="m">${ANA_ACC?esc(ANA_ACC):'Alle Konten'} · erstellt am ${dd(Date.now())} mit CashFlow</div></div><div style="text-align:right"><b>Penny</b><div class="m">Auswertung</div></div></div>
   <div class="am"><i class="dot ${amp}"></i><div><b>${T[amp]}: ${A.flags.some(x=>x.rank!='g')?A.flags.filter(x=>x.rank!='g').length+' Auffälligkeit'+(A.flags.filter(x=>x.rank!='g').length==1?'':'en'):'keine Auffälligkeit'}.</b><br>Übrig ${sav} der Einnahmen${A.normN>=3&&nmo.q!=null?' (Ø '+Math.round(nmo.q*100)+' %)':''}.</div></div>
   <div class="k"><div><span class="m">Einnahmen</span><b>${anaE(A.inc)}</b></div><div><span class="m">Ausgaben</span><b>${anaE(A.out)}</b></div><div><span class="m">Saldo</span><b>${anaE(A.saldo)}</b></div><div><span class="m">Umbuchungen</span><b>${anaE(cur.tr)}</b></div></div>
   <h2>Auffälligkeiten</h2>${flags}${A.lever?`<h2>Hebel</h2><div>${esc(A.lever.c)} zurück auf Ø: <b>+${anaE(A.lever.eur)}</b> im Monat (${anaE(A.lever.eur*12)} im Jahr).</div>`:''}
   <h2>Einnahmen und Ausgaben der letzten 12 Monate</h2><div class="m">Hell: Einnahmen · dunkel: Ausgaben · rot: Ausgaben über Einnahmen</div><div class="apch">${chart}</div>
   ${anaT(['','Zeitraum','Vorperiode','Normal'],[['Einnahmen',anaE(A.inc),anaE(A.prev.inc),nmo.n?anaE(nmo.inc):'–'],['Ausgaben',anaE(A.out),anaE(A.prev.out),nmo.n?anaE(nmo.out):'–'],['Saldo',anaE(A.saldo),anaE(A.prev.inc-A.prev.out),nmo.n?anaE(nmo.inc-nmo.out):'–']])}</div>
   <div class="pg"><h2 style="margin-top:0">Kategorien im Vergleich</h2>${anaT(['Kategorie','Zeitraum','Vorperiode','Ø normal','Abw.'],catRows)}${verm}${ki}<div class="ft">Zahlen berechnet von CashFlow${A.archN?' (inkl. MoneyControl-Archiv)':''}${res?', Bewertung von Penny (KI)':''}. Keine Anlage-, Steuer- oder Rechtsberatung. Umbuchungen und Korrekturen zählen nicht als Ausgabe.</div></div>
   <div class="pg"><h2 style="margin-top:0">Ausgaben nach Kategorie, mit Buchungen</h2>${topA||'<div class="m">Keine Ausgaben im Zeitraum.</div>'}</div>
   <div><h2 style="margin-top:0">Einnahmen</h2>${inc}${fixT?'<h2>Fixkosten und Abos</h2>'+fixT:''}<h2>${A.one?'Budgets':'Ausgaben je Topf'}</h2>${topT}${kon.length?'<h2>Konten und Bestände</h2>'+anaT(['Konto','Anfang','Ende','Änderung'],kon):''}</div></div>`}
async function anaPdf(){const[s,e,label]=rpRange(),O=ANA_O;ANA_ACC=repB!='Alle'&&repB?repB:null;let html;try{const A=anaPackSpan(s,e,label);let res=null;if(O.ki&&aiOn()){toast('Penny bewertet …');try{res=await anaAiRun(A)}catch(x){toast(aiErr(x))}}html=anaPdfHtml(A,res,O)}finally{ANA_ACC=null}printDoc(html)}
