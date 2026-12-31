/* v663 Planen neu (Schritt 2): Liste der Planänderungen + EIN Formular für alle Arten.
   Daten: Budget/Wiederkehrende/Rücklage/Sparrate/Einnahme → S.planChg (js/02: chgGet/chgSet); Zins → acc.rates mit Datum ab dem Änderungsmonat (wie Konto › Zinsen);
   Neu einmalig/Einmal-Einzahlung → geplante Buchung in S.exp mit plc:true (zählt über planned()). Konzept: cashflow/planen/konzept.md */
const PCART=[['fix','Fixkosten'],['in','Einnahme'],['bud','Budget'],['rl','Rücklage'],['vm','Vermögen'],['neu','Neu']],PCVM=[['rate','Sparrate'],['zins','Zins'],['einm','Einmalig']];
const pcRec=id=>(S.rec||[]).find(q=>q.id==id);
const pcIsRl=r=>typeof rlOn=='function'&&rlOn(r);
function pcArtOf(key){const[t,id]=[key.slice(0,1),key.slice(2)];if(t=='b')return['bud'];if(t=='z')return['vm','zins'];const r=pcRec(id);if(!r)return['fix'];if(r.type=='in')return['in'];if(pcIsRl(r))return['rl'];if(simSav(pufAcc()).some(x=>x.id==id))return['vm','rate'];return['fix']}
function pcTargets(art,vm){const pa=pufAcc(),R=(S.rec||[]).filter(r=>!r.paused),nm=r=>(r.n||r.c||'Ohne Namen')+(r.type=='tr'?' → '+(SHORT[r.to]||r.to):' · '+(SHORT[r.b]||r.b));
  if(art=='bud')return simBud().map(b=>['b:'+b,SHORT[b]||b]);
  if(art=='fix')return R.filter(r=>r.type=='out'&&!pcIsRl(r)).map(r=>['r:'+r.id,nm(r)]);
  if(art=='in')return R.filter(r=>r.type=='in').map(r=>['r:'+r.id,nm(r)]);
  if(art=='rl')return R.filter(pcIsRl).map(r=>['r:'+r.id,nm(r)]);
  if(art=='vm'&&vm=='rate')return simSav(pa).map(r=>['r:'+r.id,nm(r)]);
  if(art=='vm'&&vm=='zins')return vaultAccs().map(n=>['z:'+n,n]);
  if(art=='vm'&&vm=='einm')return vaultAccs().map(n=>['e:'+n,n]);
  return[]}
/* Betrag/Zins ohne die gerade bearbeitete Änderung */
function pcBase(key,mo,ids){const sv=S.planChg;if(ids&&ids.length)S.planChg=(sv||[]).filter(c=>!ids.includes(c.id));try{const P=period(Math.max(mo,0)),[t,id]=[key.slice(0,1),key.slice(2)];if(t=='b')return budFor(id,P);if(t=='r'){const x=pcRec(id);return x?recA(x,P):0}if(t=='z')return rateNow(id);return 0}finally{S.planChg=sv}}
const pcMoOf=pk=>{for(let o=-2;o<=30;o++)if(pkey(period(o))==pk)return o;return 1};
const pcSg=v=>(v<0?'−':'+')+eur0(Math.abs(v));
/* ---------- Liste ---------- */
function pcRows(){const out=[];
  chgRows().forEach(x=>{const art=x.k=='b'?'Budget':(()=>{const a=pcArtOf('r:'+x.t)[0];return{fix:'Fixkosten',in:'Einnahme',rl:'Rücklage',vm:'Vermögen'}[a]||'Fixkosten'})(),
    base=x.k=='b'?(S.budgets[x.t]||0):((pcRec(x.t)||{}).a||0),isIn=x.k=='r'&&(pcRec(x.t)||{}).type=='in',d=x.a-base,good=isIn?d>0:d<0;
    out.push({ids:x.ids,n:x.n,art,w:x.w,on:x.on,from:x.from,txt:(d>=0?'+':'−')+eur0(Math.abs(d))+(/^nur/.test(x.w)?' einmalig':' / Monat'),cls:Math.abs(d)<.005?'':good?'in':'out'})});
  S.accts.forEach(a=>(a.rates||[]).filter(r=>r.from>today()).forEach(r=>out.push({z:a.n,zf:r.from,n:'Zins '+a.n,art:'Vermögen',w:'ab '+new Date(r.from+'T12:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'}),on:true,from:r.from,txt:String(r.p).replace('.',',')+' %',cls:''})));
  S.exp.filter(e=>e.plc&&isPlan(e)).forEach(e=>out.push({e:e.id,n:e.n||e.c||'Geplant',art:e.type=='tr'?'Vermögen':'Neu',w:'am '+new Date(e.t).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}),on:true,from:ymd(e.t),txt:(e.type=='in'?'+':'−')+eur0(e.a)+' einmalig',cls:e.type=='in'?'in':'out'}));
  return out.sort((x,y)=>x.from<y.from?-1:x.from>y.from?1:0)}
function chgListHtml(){const R=pcRows();
  const row=x=>`<div class="cell plain" data-pced="${x.ids?x.ids.join(','):''}" ${x.z?`data-pcz="${esc(x.z)}|${x.zf}"`:''} ${x.e?`data-pce="${x.e}"`:''} role="button" tabindex="0"><div class="t"><div>${esc(x.n)}</div><div class="s">${x.art} · ${esc(x.w)}${x.on?'':' · aus'}</div></div><b class="${x.cls}">${x.txt}</b>${x.ids?`<input type="checkbox" class="switch" data-pcon="${x.ids.join(',')}" aria-label="Änderung ein oder aus" ${x.on?'checked':''}>`:''}<button class="link" data-pcdel="${x.ids?x.ids.join(','):''}" ${x.z?`data-pcdz="${esc(x.z)}|${x.zf}"`:''} ${x.e?`data-pcde="${x.e}"`:''} aria-label="${esc(x.n)} löschen" style="margin-left:8px;color:var(--bad);font-size:16px">✕</button></div>`;
  return `<div class="sec"><div class="sh"><span>Geplante Änderungen</span>${R.filter(x=>x.ids&&!x.on).length>1?`<button class="link" data-pcoff="1">Alle ausgeschalteten löschen (${R.filter(x=>x.ids&&!x.on).length})</button>`:''}</div><div class="mmcard">${R.map(row).join('')||'<div class="empty">Noch nichts geplant. Zum Beispiel die Miete ab März, ein Budget nur im Dezember oder eine höhere Sparrate.</div>'}</div></div>`}
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-pcon]');if(!t)return;const ids=t.dataset.pcon.split(',');(S.planChg||[]).forEach(c=>{if(ids.includes(c.id))c.on=t.checked});save();render()});
document.addEventListener('click',e=>{const dl=e.target.closest&&e.target.closest('[data-pcdel],[data-pcoff]');if(dl){const pc=JSON.stringify(S.planChg||[]),ac=JSON.stringify(S.accts.map(a=>a.rates||null)),ex=JSON.stringify(S.exp||[]);let n=0;
    if(dl.dataset.pcoff){const off=pcRows().filter(x=>x.ids&&!x.on).flatMap(x=>x.ids);n=off.length;S.planChg=(S.planChg||[]).filter(c=>!off.includes(c.id))}
    else if(dl.dataset.pcdz){const[nm,f]=dl.dataset.pcdz.split('|'),a=acc(nm);a.rates=(a.rates||[]).filter(r=>r.from!=f);a.baseAt=Date.now()}
    else if(dl.dataset.pcde)S.exp=S.exp.filter(q=>q.id!=dl.dataset.pcde);
    else{const ids=dl.dataset.pcdel.split(',');S.planChg=(S.planChg||[]).filter(c=>!ids.includes(c.id))}
    save();render();tell(n>1?n+' Änderungen gelöscht.':'Änderung gelöscht.',()=>{S.planChg=JSON.parse(pc);S.exp=JSON.parse(ex);JSON.parse(ac).forEach((r,i)=>{if(r)S.accts[i].rates=r;else delete S.accts[i].rates});save();render()});return}
  if(e.target.closest&&e.target.closest('.switch'))return;const r=e.target.closest&&e.target.closest('[data-pced]');if(!r)return;
  if(r.dataset.pce){const x=S.exp.find(q=>q.id==r.dataset.pce);if(x)openSheet(x);return}
  if(r.dataset.pcz){const[n,f]=r.dataset.pcz.split('|');openPlanChange(null,{z:n,zf:f});return}
  openPlanChange(null,{ids:r.dataset.pced.split(',')})});
/* ---------- Formular ---------- */
/* Einträge für S.planChg aus dem Formularstand (Speichern und Vorschau nutzen dasselbe) */
function pcItems(st,pa){const[t,id]=[st.key[0],st.key.slice(2)],pk=pkey(period(st.mo)),to=st.how=='nur'?pk:st.how=='bis'?pkey(period(st.mo2)):null,lab=period(st.mo).label,lab2=st.how=='bis'?period(st.mo2).label:'',
  mk=(k,x,a)=>{const c={id:uid(),k,t:x,a,from:pk,to,on:st.on,lab};if(lab2)c.lab2=lab2;return c},L=[mk(t,id,st.v)];if(t=='b'&&st.how=='nur')simAlloc(pa,id).forEach(x=>L.push(mk('r',x.id,st.v)));return L}
function pcApplyItems(L){S.planChg=(S.planChg||[]).filter(c=>!L.some(n=>n.k==c.k&&n.t==c.t&&n.from==c.from&&(n.to||null)==(c.to||null))).concat(L)}

function openPlanChange(pre,edit){const pa=pufAcc();if(!pa){tell('Lege zuerst unter Vermögen › Konten verwalten ein Eingangskonto fest.');return}
  const st={art:'fix',vm:'rate',key:'',v:null,how:'ab',mo:1,mo2:3,on:true,ids:null,neu:{n:'',b:ALL.find(n=>!isTabu(n))||ALL[0],dir:'out'},zf:null};
  const init=key=>{const[a,v]=pcArtOf(key);st.art=a;if(v)st.vm=v;st.key=key};
  if(pre)init(pre);
  if(edit&&edit.ids){const L=(S.planChg||[]).filter(c=>edit.ids.includes(c.id));if(!L.length)return;const c=L[0];st.ids=L.map(x=>x.id);init(c.k+':'+c.t);st.v=c.a;st.on=c.on!==false;st.how=chgOnce(c)?'nur':c.to?'bis':'ab';st.mo=pcMoOf(c.from);if(c.to)st.mo2=pcMoOf(c.to)}
  if(edit&&edit.neu){st.art='neu';st.neu.dir=edit.neu}
  if(edit&&edit.z){st.art='vm';st.vm='zins';st.key='z:'+edit.z;st.zf=edit.zf;const r=(acc(edit.z).rates||[]).find(x=>x.from==edit.zf);if(r){st.v=r.p;st.mo=pcMoOf(edit.zf)}}
  const tg=()=>pcTargets(st.art,st.vm);
  const fixKey=()=>{if(st.art=='neu')return;const T=tg();if(!T.some(x=>x[0]==st.key))st.key=T.length?T[0][0]:''};
  const single=()=>st.art=='neu'||(st.art=='vm'&&st.vm=='einm'),zins=()=>st.art=='vm'&&st.vm=='zins';
  const inl=!!$('pcHost')&&tab=='wish'&&zukV=='Chg',put=h=>{(inl?$('pcHost'):$('sheetRoot')).innerHTML=h},draw=()=>{fixKey();if(single())st.how='nur';else if(zins())st.how='ab';
   const T=tg(),cur=st.key&&!single()&&st.art!='neu'?pcBase(st.key,Math.max(st.mo,1),st.ids):0,mos=[...Array(25).keys()],first=(st.how=='ab'&&!single()&&!zins())?0:1;if(st.mo<first)st.mo=first;if(st.mo2<st.mo)st.mo2=st.mo;
   const unit=zins()?'%':'€',ph=cur?String(Math.round(cur*100)/100).replace('.',','):'';
   const mSel=(id,o0,val)=>`<select id="${id}" style="margin-left:auto">${mos.filter(o=>o>=o0).map(o=>`<option value="${o}" ${val==o?'selected':''}>${o==0?'sofort':period(o).label}</option>`).join('')}</select>`;
   let wirk='';const v=st.v;
   if(v!=null&&st.key&&!single()&&st.art!='neu'){
     if(zins())wirk=`Zins ${String(cur).replace('.',',')} % → <b>${String(v).replace('.',',')} %</b> ab ${esc(period(st.mo).label)}`;
     else{const r=st.key[0]=='r'?pcRec(st.key.slice(2)):null,isIn=r&&r.type=='in',d=v-cur,eff=isIn?d:-d,n=st.how=='nur'?1:st.how=='bis'?st.mo2-st.mo+1:Math.max(1,13-st.mo);
       wirk=Math.abs(d)<.005?'Keine Änderung zum bisherigen Betrag.':`<b>${pcSg(eff)}${st.how=='nur'?' einmalig':' pro Monat'}</b> auf dem Konto${n>1?' · in den nächsten 12 Monaten '+pcSg(eff*n):''}`;
       const sv=S.planChg;try{S.planChg=(sv||[]).filter(c=>!(st.ids||[]).includes(c.id));const A0=ausModel(true);pcApplyItems(pcItems(Object.assign({},st,{on:true}),pa));const A1=ausModel(true);if(A0&&A1){const e=A1.L[12].E-A0.L[12].E,m0=Math.min(...A0.L.map(x=>x.E)),m1=Math.min(...A1.L.map(x=>x.E));wirk+=`<br>Konto nach 12 Monaten <b>${pcSg(e)}</b> · tiefster Stand ${eur0(m1)}${m1<0?' <b style="color:var(--bad)">im Minus</b>':''}`}}catch(x){}finally{S.planChg=sv}
       if(st.art=='rl'&&r){const ev=r.every||1;wirk+=`<br>Regelrate ${eur(rlOwn(r,cur)/ev)} → <b>${eur(rlOwn(r,v)/ev)}</b> pro Monat. Die Rate folgt dem Posten; eine Lücke zeigt Zukunft › Rücklagen als einmalige Zahlung.`}}}
   else if(v!=null&&single())wirk=`<b>${st.art=='neu'&&st.neu.dir=='in'?'+':'−'}${eur0(v)}</b> einmalig im ${esc(period(st.mo).label)}`;
   put(`${inl?'':'<div class="scrim" id="scrim"></div>'}<div class="${inl?'mmcard pcin':'sheet'}" ${inl?'':'role="dialog" '}aria-label="Änderung planen"><div class="sheet-h"><button id="pcX">Abbrechen</button><b>${st.ids||st.zf?'Änderung bearbeiten':'Änderung planen'}</b><button id="pcOk" style="font-weight:600">Sichern</button></div><div class="sheet-b">
    <div class="seg" id="pcArt" style="flex-wrap:wrap;overflow:visible">${PCART.map(([k,l])=>`<button class="${st.art==k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div>
    ${st.art=='vm'?`<div class="seg" id="pcVm" style="margin-top:8px">${PCVM.map(([k,l])=>`<button class="${st.vm==k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div>`:''}
    <div class="group" style="margin-top:10px">
     ${st.art=='neu'?`<div class="cell plain"><label for="pcN">Name</label><input id="pcN" value="${esc(st.neu.n)}" placeholder="z. B. Zahnarzt" style="margin-left:auto;text-align:right"></div>
      <div class="cell plain"><label for="pcB">Konto</label><select id="pcB" style="margin-left:auto">${ALL.filter(n=>!isTabu(n)).map(n=>`<option ${st.neu.b==n?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
      <div class="cell plain"><label for="pcD">Art</label><select id="pcD" style="margin-left:auto"><option value="out" ${st.neu.dir=='out'?'selected':''}>Ausgabe</option><option value="in" ${st.neu.dir=='in'?'selected':''}>Einnahme</option></select></div>`
      :`<div class="cell plain"><label for="pcK">${st.vm=='einm'&&st.art=='vm'?'Auf':'Was'}</label>${T.length?`<select id="pcK" style="margin-left:auto;max-width:62%">${T.map(([k,l])=>`<option value="${esc(k)}" ${st.key==k?'selected':''}>${esc(l)}</option>`).join('')}</select>`:`<span class="s" style="margin-left:auto">nichts vorhanden</span>`}</div>`}
     <div class="cell plain"><label for="pcV">${zins()?'Neuer Zins':single()?'Betrag':'Neuer Betrag'}${cur&&!single()?` <span class="s">bisher ${zins()?String(cur).replace('.',',')+' %':eur(cur)}</span>`:''}</label><input id="pcV" inputmode="decimal" placeholder="${ph}" value="${st.v!=null?String(st.v).replace('.',','):''}" style="max-width:110px;text-align:right;margin-left:auto"><span>${unit}</span></div>
    </div>
    ${single()||zins()?'':`<div class="seg" id="pcHow" style="margin-top:10px"><button class="${st.how=='nur'?'on':''}" data-v="nur">1 Monat</button><button class="${st.how=='ab'?'on':''}" data-v="ab">Ab Monat</button><button class="${st.how=='bis'?'on':''}" data-v="bis">Von – bis</button></div>`}
    <div class="group" style="margin-top:8px"><div class="cell plain"><label for="pcMo">${single()?'Im Monat':st.how=='nur'?'Nur im':st.how=='bis'?'Von':'Ab'}</label>${mSel('pcMo',first,st.mo)}</div>
     ${st.how=='bis'&&!single()?`<div class="cell plain"><label for="pcMo2">Bis</label>${mSel('pcMo2',st.mo,st.mo2)}</div>`:''}
     ${single()||zins()?'':`<div class="cell plain"><label for="pcOn">Aktiv</label><input type="checkbox" class="switch" id="pcOn" ${st.on?'checked':''} style="margin-left:auto"></div>`}</div>
    ${wirk?`<div class="note" style="margin-top:8px">${wirk}</div>`:''}
    ${zins()?'':''}
    ${st.ids||st.zf?`<button class="btn danger" id="pcDel" style="margin-top:12px">Änderung löschen</button>`:''}</div></div>`);
   const close=()=>put('');
   if($('scrim'))$('scrim').onclick=close;$('pcX').onclick=close;
   document.querySelectorAll('#pcArt button').forEach(b=>b.onclick=()=>{st.art=b.dataset.v;st.key='';st.v=null;draw()});
   document.querySelectorAll('#pcVm button').forEach(b=>b.onclick=()=>{st.vm=b.dataset.v;st.key='';st.v=null;draw()});
   document.querySelectorAll('#pcHow button').forEach(b=>b.onclick=()=>{st.how=b.dataset.v;draw()});
   if($('pcK'))$('pcK').onchange=()=>{st.key=$('pcK').value;st.v=null;draw()};
   if($('pcN'))$('pcN').onchange=()=>{st.neu.n=$('pcN').value};if($('pcB'))$('pcB').onchange=()=>{st.neu.b=$('pcB').value};if($('pcD'))$('pcD').onchange=()=>{st.neu.dir=$('pcD').value;draw()};
   $('pcMo').onchange=()=>{st.mo=+$('pcMo').value;draw()};if($('pcMo2'))$('pcMo2').onchange=()=>{st.mo2=+$('pcMo2').value;draw()};
   if($('pcOn'))$('pcOn').onchange=()=>{st.on=$('pcOn').checked};
   $('pcV').onchange=()=>{const x=$('pcV').value.trim();st.v=x?Math.max(0,Math.round((pNum(x)||0)*100)/100):null;draw()};
   if($('pcDel'))$('pcDel').onclick=()=>{const b=$('pcDel');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Wirklich löschen?';return}
     const pc=JSON.stringify(S.planChg||[]),ac=JSON.stringify(S.accts.map(a=>a.rates||null));
     if(st.ids)S.planChg=(S.planChg||[]).filter(c=>!st.ids.includes(c.id));
     if(st.zf){const a=acc(st.key.slice(2));a.rates=(a.rates||[]).filter(r=>r.from!=st.zf);a.baseAt=Date.now()}
     save();close();render();tell('Änderung gelöscht.',()=>{S.planChg=JSON.parse(pc);JSON.parse(ac).forEach((r,i)=>{if(r)S.accts[i].rates=r;else delete S.accts[i].rates});save();render()})};
   $('pcOk').onclick=()=>{if($('pcV')&&$('pcV').value.trim()!==''){const x=pNum($('pcV').value);st.v=Math.max(0,Math.round((x||0)*100)/100)}
     if(st.art=='neu'){st.neu.n=$('pcN').value.trim();if(!st.neu.n){tell('Bitte einen Namen eintragen.');return}}else if(!st.key){tell('Hier gibt es noch nichts zu ändern.');return}
     if(st.v==null){tell('Bitte einen Betrag eintragen.');return}
     const pc=JSON.stringify(S.planChg||[]),ac=JSON.stringify(S.accts.map(a=>a.rates||null)),nExp=S.exp.length,lab=period(st.mo).label,lab2=period(st.mo2).label;let msg='';
     const undo=()=>{S.planChg=JSON.parse(pc);JSON.parse(ac).forEach((r,i)=>{if(r)S.accts[i].rates=r;else delete S.accts[i].rates});S.exp=S.exp.filter((e,i)=>i<nExp||!e.plc);save();render()};
     if(st.ids)S.planChg=(S.planChg||[]).filter(c=>!st.ids.includes(c.id));
     if(st.art=='neu'||(st.art=='vm'&&st.vm=='einm')){const t=period(st.mo).s.getTime()+12*36e5,o=st.art=='neu'?{id:uid(),type:st.neu.dir,b:st.neu.b,c:(cats(st.neu.b)[0]||['Sonstiges'])[0],a:st.v,n:st.neu.n,t,plc:true}:{id:uid(),type:'tr',b:pa.n,to:st.key.slice(2),c:'',a:st.v,n:'Einzahlung geplant',t,plc:true};S.exp.push(o);msg=o.n+' · '+eur0(o.a)+' im '+lab+' geplant.'}
     else if(zins()){const a=acc(st.key.slice(2)),f=ymd(period(st.mo).s.getTime());if(st.zf)a.rates=(a.rates||[]).filter(r=>r.from!=st.zf);a.rates=(a.rates||[]).filter(r=>r.from!=f);a.rates.push({from:f,p:st.v});a.baseAt=Date.now();msg='Zins '+String(st.v).replace('.',',')+' % ab '+lab+'.'}
     else{pcApplyItems(pcItems(st,pa));
       msg=(st.on?'':'Ausgeschaltet gespeichert: ')+(st.how=='nur'?'nur im '+lab:st.how=='bis'?'von '+lab+' bis '+lab2:'ab '+lab)+' '+eur(st.v)+'.'}
     save();close();if(st.mo==0&&st.how=='ab')simPending();tab='wish';wishV='Zukunft';zukV='Chg';render();tell(msg,undo)};
  };
  draw();if($('pcHost')&&$('pcHost').firstChild)$('pcHost').scrollIntoView({behavior:'smooth',block:'start'})}

/* ---------- Ausblick (Schritt 3): Konto je Monat und für 12 Monate, mit und ohne Planänderungen ---------- */
let auO=1,auX={},auInit=0,moAu=0;/* v777: Monatswahl rechts (auO) und Vergleichsmonat links (cxO) sind verknüpft */
/* v800: Wer in Buchungen oder Prognose einen Monat wählt, sieht ihn auch in Planen und umgekehrt (moAu = zuletzt übernommener Monat) */
function auSync(){if(!auInit){auInit=1;if(!cxO){const d=cxMonth();cxO=d;auO=d}}const m=Math.max(0,off);if(m!=moAu){moAu=auO=m;cxO=m||-1}}
/* Modell: Eingangskonto Ende je Monat (o 0 = laufender Monat, nur noch Offenes) und Vermögen; Rest bleibt stehen (kein automatisches Verteilen). withChg=false rechnet ohne Planänderungen, Zins-Änderungen und „Neu“-Buchungen. */
function ausModel(withChg){const pa=pufAcc();if(!pa)return null;const svC=S.planChg,svE=S.exp,VA=[...new Set(vaultAccs().concat(depAccs()))];
  if(!withChg){S.planChg=[];S.exp=S.exp.filter(e=>!e.plc)}
  try{const lim=o=>ymd(period(o).e.getTime()-864e5),rateAt=(n,o)=>{if(depAccs().includes(n))return S.fcRate==null?7:S.fcRate;let r=0;(acc(n).rates||[]).filter(x=>x.from<=lim(o)&&(withChg||x.from<=today())).sort((a,b)=>a.from<b.from?-1:1).forEach(x=>{r=x.p});return r},
    v={};VA.forEach(n=>{const D=depot().filter(x=>posAcc(x)==n);v[n]=D.length?D.reduce((s,x)=>s+posVal(x),0):n==avdAccN()?avdVal():calc(n).rest});
    let E=pufBal();const L=[];
    for(let o=0;o<=12;o++){const P=period(o),f=fcRec(pa.n,o,o==0),m={fix:0,plan:0,bud:0,spar:0},dt={fix:[],plan:[],bud:[],spar:[]};f.items.forEach(it=>{const g=it.k=='plan'?'plan':it.k=='bud'?'bud':it.k=='spar'?'spar':'fix';m[g]+=it.a;dt[g].push(it)});
      const into={};f.items.forEach(it=>{if(it.to&&VA.includes(it.to))into[it.to]=(into[it.to]||0)+it.a});
      S.exp.forEach(e=>{if(isPlan(e)&&inP(e,P)&&e.type=='tr'&&e.b==pa.n&&VA.includes(e.to)&&!e.rid)into[e.to]=(into[e.to]||0)+e.a});
      let dsum=0;const dl=[];if(withChg&&o>=1&&distOn(o)){const r=f.inn-f.out;if(r>0)S.planDist.rows.forEach(x=>{const a=Math.min(r-dsum,x.a!=null?x.a:Math.round(r*x.p)/100);if(a>=.5){dsum+=a;dl.push({n:x.t,a});if(VA.includes(x.t))into[x.t]=(into[x.t]||0)+a}})}
      VA.forEach(n=>{v[n]=(v[n]+(into[n]||0))*(o>0?1+rateAt(n,o)/1200:1)});
      E+=f.inn-f.out-dsum;L.push({o,dsum,dist:dl,dt:Object.assign(dt,{inn:f.ins||[]}),lab:monS(P),inn:f.inn,fix:m.fix,plan:m.plan,bud:m.bud,spar:m.spar,out:f.out,rest:f.inn-f.out-dsum,E,V:VA.reduce((s,n)=>s+v[n],0)})}
    return{pa,L}}finally{S.planChg=svC;S.exp=svE}}
/* Änderungen, die im Monat o gelten (aktiv): Zeilen aus chgRows plus Zins/Neu */
function ausChips(o){const pk=pkey(period(o)),R=[];chgRows().filter(x=>x.on&&x.from<=pk&&(!x.to||x.to>=pk)).forEach(x=>R.push({n:x.n,k:x.k,t:x.t,txt:x.w}));
  pcRows().filter(x=>!x.ids&&x.from>=ymd(period(o).s.getTime())&&x.from<ymd(period(o).e.getTime())).forEach(x=>R.push({n:x.n,k:'x',txt:x.w}));return R}
function ausChart(A,B,sel){const W=innerWidth>=900?460:innerWidth>=700?640:330,H=W>330?150:126,pl=14,pr=14,xs=o=>pl+o*(W-pl-pr)/12,all=A.L.concat(B.L).map(x=>x.E),mx=Math.max(...all,1),mn=Math.min(...all,0),Y=v=>12+(mx-v)/(mx-mn||1)*(H-44),line=(M,col,dash,w)=>`<path d="M${M.L.map(x=>xs(x.o).toFixed(1)+' '+Y(x.E).toFixed(1)).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" ${dash?'stroke-dasharray="4 3"':''}/>`,
    st=new Set();(S.planChg||[]).filter(c=>c.on!==false).forEach(c=>st.add(c.from));
  const mk=A.L.filter(x=>x.o>0&&st.has(pkey(period(x.o)))).map(x=>`<circle cx="${xs(x.o).toFixed(1)}" cy="${Y(x.E).toFixed(1)}" r="4" fill="var(--warn)"/>`).join('');
  const tips=A.L.map((x,i)=>{const b=B.L[i],d=x.E-b.E,P=period(x.o);return tcHead(esc(P.m.toLocaleDateString('de-DE',{month:'long',year:'numeric'})))+tcRow('Konto mit Änderungen',x.E,'var(--accent)')+tcRow('ohne Änderungen',b.E,'var(--muted)')+(Math.abs(d)>=.5?`<span class="tr">Unterschied <b>${(d<0?'−':'+')+eur0(Math.abs(d))}</b></span>`:'')});
  return tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Kontostand je Monat, mit und ohne Änderungen">${mn<0?`<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bad)" opacity=".5"/>`:''}${sel>=0?`<line x1="${xs(sel)}" x2="${xs(sel)}" y1="6" y2="${H-24}" stroke="var(--accent)" stroke-dasharray="2 3" opacity=".7"/>`:''}${line(B,'var(--muted)',1,1.6)}${line(A,'var(--accent)',0,2.6)}${mk}${A.L.map(x=>x.o%2==0||x.o==12?`<text x="${xs(x.o)}" y="${H-6}" font-size="11" text-anchor="middle" fill="var(--muted)">${x.lab}</text>`:'').join('')}</svg>`,{W,H,xs:A.L.map(x=>xs(x.o)),y0:H-24,y1:6,tips})}
/* v779: laufender Monat rechts = ganzer Monat (Gebuchtes + Offenes). Gebucht wird nur zur Anzeige addiert, der Kontostand (E) rechnet vom heutigen Stand und bleibt unberührt. Klassifizierung über cls(e). */
function ausBooked(pa){const P=period(0),R={inn:0,fix:0,plan:0,bud:0,spar:0,dt:{inn:[],fix:[],plan:[],bud:[],spar:[]}};
  S.exp.forEach(e=>{if(!inP(e,P))return;const c=cls(e);if(c.plan||c.corr)return;
    if((c.ein&&e.b==pa.n)||(c.umb&&e.to==pa.n&&e.b!=pa.n)){R.inn+=e.a;R.dt.inn.push({n:e.n||e.c,a:e.a});return}
    if(e.b==pa.n&&(c.aus||c.umb)){const r=e.rid&&(S.rec||[]).find(q=>q.id==e.rid),g=r?recKind(r):(c.umb?'spar':'plan');R[g]+=e.a;R.dt[g].push({n:e.n||e.c,a:e.a,to:c.umb?e.to:null})}})
  return R}
function ausHtml(){auSync();const A=ausModel(true);if(!A)return `<div class="tip">Lege zuerst unter Vermögen › Konten verwalten ein Eingangskonto fest.</div>`;const B=ausModel(false),o=auO<0?12:Math.min(12,Math.max(0,auO)),a0=A.L[o],bk=o==0&&auO>=0?ausBooked(A.pa):null,a=bk?Object.assign({},a0,{inn:a0.inn+bk.inn,fix:a0.fix+bk.fix,plan:a0.plan+bk.plan,bud:a0.bud+bk.bud,spar:a0.spar+bk.spar,rest:a0.rest+bk.inn-bk.fix-bk.plan-bk.bud-bk.spar,dt:Object.fromEntries(Object.keys(bk.dt).map(k=>[k,(a0.dt[k]||[]).concat(bk.dt[k])]))}):a0,b=B.L[o],d=a0.E-b.E,min=Math.min(...A.L.map(x=>x.E)),minB=Math.min(...B.L.map(x=>x.E)),minO=A.L.find(x=>x.E==min).o,
    n=(S.planChg||[]).filter(c=>c.on!==false).length+pcRows().filter(x=>!x.ids).length,P=period(o),lab=P.m.toLocaleDateString('de-DE',{month:'long'}),sg=v=>(v<0?'−':'+')+eur0(Math.abs(v)),
    chips=`<div class="seg" id="auMo">${A.L.map(x=>`<button class="${x.o==o&&auO>=0?'on':''}" data-auo="${x.o}">${x.lab}</button>`).join('')}<button class="${auO<0?'on':''}" data-auo="-1">12 M</button></div>`,
    ng=v=>Math.abs(v)<.5?eur0(0):eur0(-v),row=(t,v,cls,k)=>{const L=k&&a.dt?(a.dt[k]||[]).filter(x=>Math.abs(x.a)>=.5):[];if(!L.length)return `<div class="srow"><div class="srow-h"><span>${t}</span><span></span><b class="${cls||''}">${v}</b></div></div>`;const open=!!auX[k];return `<div class="srow"><div class="srow-h" data-aux="${k}" style="cursor:pointer"><span>${t} <span class="a-s">${open?'▾':'▸'}</span></span><span></span><b class="${cls||''}">${v}</b></div>${open?L.map(x=>`<div class="srow-h a-s" style="padding-left:12px"><span>${esc(x.n||x.c||(x.to?'Umbuchung':'Posten'))}${x.to&&x.src!='rl'?' → '+esc(SHORT[x.to]||x.to):''}</span><span></span><span>${k=='inn'?eur0(x.a):eur0(-x.a)}</span></div>`).join(''):''}</div>`},ch=ausChips(o);
  const mL=x=>period(x).m.toLocaleDateString('de-DE',{month:'long'}),dm=min-minB;
  return `<div class="aus"><div class="aus-l"><div class="ktile kpl"><div class="kx-l"><span>${auO<0?'Nach 12 Monaten':'Ende '+esc(lab)+(o==0?' (heute)':'')} auf ${esc(A.pa.n)}</span></div>
   <div class="kx-nr"><div class="kx-n${a.E<0?' neg':''}">${eur0(a.E)}</div><span class="kx-d${Math.abs(d)<.5?'':d<0?' bad':' ok'}">${Math.abs(d)<.5?(n?'Änderungen ohne Wirkung':'ohne Änderungen'):sg(d)+' durch Änderungen'}</span></div>
   <div class="kx-e">Tiefster Stand <b class="${min<0?'bad':''}">${eur0(min)}</b> im ${mL(minO)}${Math.abs(dm)>=.5?' ('+sg(dm)+')':''}</div>
   ${ausChart(A,B,auO<0?-1:o)}${chips}<div class="legend"><span><i style="background:var(--accent)"></i>mit Änderungen</span><span><i style="background:var(--muted)"></i>ohne</span><span><i style="background:var(--warn)"></i>Änderung greift</span></div></div>
   </div><div class="aus-r">${auO<0?`<div class="sec"><div class="sh">Wendepunkte</div><div class="mmcard">${pcRows().filter(x=>x.on).map(x=>`<div class="srow"><div class="srow-h"><span>${esc(x.n)}<br><span class="a-s">${esc(x.art)} · ${esc(x.w)}</span></span><span></span><b class="${x.cls}">${x.txt}</b></div></div>`).join('')||'<div class="srow"><span class="a-s">Noch keine Änderungen geplant.</span></div>'}</div></div>`
   :`<div class="sec"><div class="sh">${esc(P.label)}</div><div class="mmcard">${row('Einnahmen',eur0(a.inn),'in','inn')}${row('Fixkosten',ng(a.fix),'','fix')}${a.plan?row(o==0?'Einmalig (gebucht und geplant)':'Einmalig geplant',ng(a.plan),'','plan'):''}${row('Budgets',ng(a.bud),'','bud')}${row('Sparen und Rücklagen',ng(a.spar),'','spar')}${a.dsum?row('Verteilt (Plan) · '+a.dist.map(x=>esc(x.n)+' '+eur0(x.a)).join(', '),'−'+eur0(a.dsum),''):''}${row('Rest im Monat',sg(a.rest),a.rest<0?'out':'in')}</div>${distBtnH(o)}</div>
   ${ch.length?`<div class="sec"><div class="sh">Änderungen in diesem Monat</div><div class="mmcard">${ch.map(x=>`<div class="srow"><div class="srow-h"><span>${esc(x.n)}</span><span></span><span class="a-s">${esc(x.txt)}</span></div></div>`).join('')}</div></div>`:''}
   <div class="note">${S.planDist&&S.planDist.on!==false?'Der Rest ist im Plan verteilt. Es wird nichts umgebucht.':'Der Rest bleibt auf dem Konto stehen. Du verteilst ihn selbst.'}</div>`}</div></div>`}
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('[data-aux]');if(x){auX[x.dataset.aux]=!auX[x.dataset.aux];render();return}const b=e.target.closest&&e.target.closest('[data-auo]');if(!b)return;auO=+b.dataset.auo;if(auO>=0){cxO=auO==0?-1:auO;off=moAu=auO}render()});

/* Einstieg aus anderen Seiten (ersetzt den früheren Simulator) */
function goPlanen(){setView=null;curB=null;tab='wish';wishV='Zukunft';zukV='Aus';render();scrollTo(0,0)}

/* ---------- Änderungen-Seite (v668): Jetzt aus der App, „später“ und „bis“ direkt eintragen (wie die Excel-Aufstellung), Fazit, Vergleich, Grafiken ---------- */
let cxO=0;
function cxMonth(){if(cxO>0)return Math.min(12,cxO);const f=(S.planChg||[]).filter(c=>c.on!==false&&!c.end&&!c.to).map(c=>c.from).sort()[0],o=f?pcMoOf(f):0;return o>=1&&o<=12?o:3}
const cxEnd=(k,t)=>(S.planChg||[]).find(c=>c.end&&c.k==k&&c.t==t);
/* v690: „später“-Änderung dieses Postens ab dem Vergleichsmonat (ohne Ende-Eintrag); „bis“ begrenzt sie, danach gilt wieder der aktuelle Betrag */
const cxLater=(k,t,pk)=>(S.planChg||[]).find(c=>!c.end&&c.k==k&&c.t==t&&c.from==pk&&!chgOnce(c));
/* Zeilen: nur das Eingangskonto; Wiederkehrende, die nicht monatlich laufen, als Monatswert (≙) und nur über das Formular änderbar */
function cxRows(o){const pa=pufAcc(),P0=period(0),P=period(o),R=(S.rec||[]).filter(r=>!r.paused&&r.b==pa.n&&!(r.end&&r.end<today())),KN={},mk=r=>{const ev=r.every||1,e=cxEnd('r',r.id),kn=!e&&KN[r.id];return{k:'r',t:r.id,n:r.n||r.c||'Ohne Namen',j:recA(r,P0)/ev,s:recA(r,P)/ev,ev,edit:true,end:e?e.endLab:kn?period(kn.v).label+' ('+kn.why.toLowerCase()+')':'',eo:e?pcMoOf(e.from)-1:kn?kn.v:(c2=>c2&&c2.to?pcMoOf(c2.to):0)(cxLater('r',r.id,pkey(P)))}};cxKnown().forEach(x=>KN[x.r.id]=x);
  return{inc:R.filter(r=>r.type=='in').map(mk),aus:R.filter(r=>r.type=='out'&&!pcIsRl(r)).map(mk),spar:R.filter(r=>r.type=='tr'&&recKind(r)=='spar').map(mk),
    bud:simBud().map(b=>({k:'b',t:b,n:SHORT[b]||b,j:budFor(b,P0),s:budFor(b,P),ev:1,edit:true,end:'',eo:(c2=>c2&&c2.to?pcMoOf(c2.to):0)(cxLater('b',b,pkey(P)))})),rl:{j:typeof rlMonthly=='function'&&rlAccN()?rlMonthly():0,s:typeof rlRateAt=='function'&&rlAccN()&&rlRecs().length?(rlRateAt(o)||(rlMonthly())):0}}}
const cxSum=a=>a.reduce((s,x)=>s+x.j,0),cxSumS=a=>a.reduce((s,x)=>s+x.s,0);
function cxTot(Rw){const j={inn:cxSum(Rw.inc),aus:cxSum(Rw.aus)+Rw.rl.j,spar:cxSum(Rw.spar),bud:cxSum(Rw.bud)},s={inn:cxSumS(Rw.inc),aus:cxSumS(Rw.aus)+Rw.rl.s,spar:cxSumS(Rw.spar),bud:cxSumS(Rw.bud)};[j,s].forEach(x=>{x.rest=x.inn-x.aus-x.spar;x.puf=x.rest-x.bud});return{j,s}}
const cxN=v=>Math.round(v).toLocaleString('de-DE'),cxD=v=>Math.abs(v)<.5?'–':(v>0?'+':'−')+cxN(Math.abs(v));
function cxStack(T,inn){const C=[['Ausgaben','var(--out)','aus'],['Sparen','#3a7bd5','spar'],['Budgets','var(--accent)','bud'],['Puffer','var(--warn)','puf']],bar=(t,l)=>{const tot=Math.max(1,C.reduce((a,[,,k])=>a+Math.max(0,t[k]),0));return `<div class="a-s" style="margin-top:6px">${l} · ${eur0(t.inn)}</div><div class="cxstk" role="button" title="Tippen: Prozent / Euro">${C.map(([n,c,k])=>`<i title="${n} ${eur0(Math.max(0,t[k]))}" style="width:${Math.max(0,t[k])/tot*100}%;background:${c}" data-p="${Math.round(Math.max(0,t[k])/tot*100)} %" data-e="${eur0(Math.max(0,t[k]))}">${Math.max(0,t[k])/tot>=.07?(window.cxEur?eur0(Math.max(0,t[k])):Math.round(Math.max(0,t[k])/tot*100)+' %'):''}</i>`).join('')}</div>`};
  return bar(T.j,'Jetzt')+bar(T.s,esc(period(cxMonth()).label))+`<div class="legend" style="margin-top:8px">${C.map(([n,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>`}
function cxChart(A,B){const M=A.L.slice(0,12).map(x=>({P:period(x.o),v:Math.abs(x.rest-B.L[x.o].rest),N:[]})),h=rlChartH(M,A.L.slice(0,12).map(x=>x.E),B.L.slice(0,12).map(x=>x.E),['mit Änderungen','ohne']);return h.replace('</span> fällig</span>','</span> Änderung im Monat</span>')}
const cxShort=P=>monS(P)+(P.m.getFullYear()!=new Date().getFullYear()?' '+String(P.m.getFullYear()).slice(2):'');
function cxRowH(x){const ni=x.edit?`<input class="cxi" inputmode="decimal" data-cxa="${x.k}:${esc(x.t)}" value="${String(Math.round(x.s*100)/100).replace('.',',')}" aria-label="${esc(x.n)} später">`:`<span class="cxi ro">${eur0(x.s)}</span>`,
    ch=Math.abs(x.s-x.j)>.005,endSel=x.edit?`<select class="cxe" data-cxe="${x.k}:${esc(x.t)}" aria-label="${esc(x.n)} endet nach">${[`<option value="0">kein Ende</option>`,...[...Array(24).keys()].map(i=>`<option value="${i+1}" ${x.eo==i+1?'selected':''}>bis ${esc(cxShort(period(i+1)))}</option>`)].join('')}</select>`:'';
  return `<div class="cxr"><div class="cxn">${esc(x.n)}${x.ev>1?` <span class="a-s">alle ${x.ev} Monate · Eingabe pro Monat</span>`:''}${x.end?` <span class="cxend">endet nach ${esc(x.end)}</span>`:''}</div><span class="cxj">${eur0(x.j)}</span>${ni}<div class="cxl">${ch?`<b class="${x.s<x.j?'in':'out'}">${x.s<x.j?'−':'+'}${eur0(Math.abs(x.s-x.j))}</b>`:''}${endSel}</div></div>`}
/* v668: bereits bekannte Enden (Kündigung, Vertragsende, Enddatum) als Liste zum Übernehmen oder Ändern */
function cxKnown(){const pa=pufAcc();if(!pa)return[];const t0=today(),L=[],seen={};
  const add=(r,d,why)=>{if(!r||seen[r.id]||r.paused||r.b!=pa.n||cxEnd('r',r.id))return;const ds=typeof d=='string'?d:ymd(d.getTime());if(ds<t0)return;/* letzte Fälligkeit bis zum Enddatum */
    let last=0;for(let o=1;o<=24;o++){const dd=recDue(r,period(o));if(dd&&ymd(period(o).s.getTime())<=ds)last=o}
    if(last<1||last>=24)return;seen[r.id]=1;L.push({r,ds,why,v:last})};
  (S.contracts||[]).forEach(c=>{const r=(S.rec||[]).find(x=>x.id==c.rid);if(!r)return;if(c.state=='cancelled')add(r,ctrEndD(c),'Gekündigt');else if(!c.auto)add(r,ctrEndD(c),'Vertrag endet')});
  (S.rec||[]).forEach(r=>{if(r.end)add(r,r.end,'Enddatum')});
  return L.sort((a,b)=>a.ds<b.ds?-1:1)}
function cxKnownH(){const L=cxKnown();if(!L.length)return '';
  return `<div class="sec"><div class="sh"><span>Bereits geplant</span><span class="a-s">${L.length} bekannt</span></div><div class="mmcard cxc"><div class="a-s" style="padding:0 0 6px">Kündigungen und Enddaten aus deinen Verträgen. Übernehmen, dann fließen sie in den Vergleich ein; Monat ändern geht in der Liste.</div>${L.map(x=>`<div class="cxr"><div class="cxn">${esc(x.r.n||x.r.c)} <span class="cxend">${x.why} · ${new Date(x.ds+'T12:00').toLocaleDateString('de-DE')}</span></div><span class="cxj">${eur0(recA(x.r,period(0)))}</span><select class="cxe" data-cxe="r:${esc(x.r.id)}" aria-label="${esc(x.r.n||'')} endet nach"><option value="0">nicht übernommen</option>${[...Array(24).keys()].map(i=>`<option value="${i+1}" ${x.v==i+1?'selected':''}>bis ${esc(period(i+1).label)}</option>`).join('')}</select><button class="link" data-cxk="${esc(x.r.id)}:${x.v}">Übernehmen</button></div>`).join('')}</div></div>`}
function chgPageHtml(w){auSync();const pa=pufAcc();if(!pa)return `<div class="tip">Lege zuerst unter Vermögen › Konten verwalten ein Eingangskonto fest.</div>`;const o=cxMonth(),Rw=cxRows(o),T=cxTot(Rw),A=ausModel(true),B=ausModel(false),lab=period(o).label,mn=Math.min(...A.L.map(x=>x.E)),mi=A.L.find(x=>x.E==mn),
    dA=T.s.aus-T.j.aus,dS=T.s.spar-T.j.spar,dI=T.s.inn-T.j.inn,none=Math.abs(dA)<.5&&Math.abs(dS)<.5&&Math.abs(dI)<.5,bad=T.s.rest<0||mn<0;
  const part=[];if(Math.abs(dI)>=.5)part.push(`die Einnahmen ${dI>0?'steigen':'sinken'} um <b>${eur0(Math.abs(dI))}</b>`);if(Math.abs(dA)>=.5)part.push(`die Ausgaben ${dA<0?'sinken':'steigen'} um <b>${eur0(Math.abs(dA))}</b>`);if(Math.abs(dS)>=.5)part.push(`du sparst <b>${eur0(Math.abs(dS))}</b> ${dS>0?'mehr':'weniger'}`);
  const fz=none?`Noch nichts geplant. Trag unten in der Spalte „später“ ein, was ab <b>${esc(lab)}</b> gelten soll.`:`${bad?'<b>Achtung.</b>':'<b>Passt.</b>'} Ab ${esc(lab)} ${part.join(', ')}. Der Rest ${Math.abs(T.s.rest-T.j.rest)<.5?'bleibt bei':T.s.rest<T.j.rest?'sinkt auf':'steigt auf'} <b>${eur0(T.s.rest)}</b>.`;
  const sec=(t,rows,sum,extra,add)=>`<div class="sec"><div class="sh"><span>${t}</span><span class="a-s">${eur0(sum.j)} → ${eur0(sum.s)}</span></div><div class="mmcard cxc"><div class="cxh"><span></span><span>jetzt</span><span>${esc(period(o).m.toLocaleDateString('de-DE',{month:'short'}))}</span><span>Ende</span></div>${rows.map(cxRowH).join('')}${extra||''}${add?`<button class="link cxadd" data-cxadd="${add}">+ Hinzufügen</button>`:''}</div></div>`,
    rlRow=Rw.rl.j||Rw.rl.s?`<div class="cxr"><div class="cxn">Rücklagen <button class="link" data-zuk="Rl" style="font-size:12px">ändern</button></div><span class="cxj">${eur0(Rw.rl.j)}</span><span class="cxi ro">${eur0(Rw.rl.s)}</span><div class="cxl"></div></div>`:'';
  const R=pcRows().filter(x=>!x.ids||true),dez=cxO==-1,sel=`<select id="cxMo" class="cxm" aria-label="Vergleichsmonat"><option value="0" ${dez?'selected':''}>${esc(period(0).label)} (laufend)</option>${[...Array(12).keys()].map(i=>`<option value="${i+1}" ${!dez&&o==i+1?'selected':''}>${esc(period(i+1).label)}</option>`).join('')}</select>`;
  if(dez)return `<div class="sec"><div class="sh"><span>Änderungen</span><span class="a-s">Vergleich: Jetzt ↔ ${sel}</span></div><div class="mmcard" style="padding:14px 16px"><div class="a-s">Fazit</div><div style="font-size:19px;line-height:1.35;margin-top:2px">${esc(period(0).label)} läuft noch: Es gilt der <b>aktuelle Stand</b>, geplante Änderungen greifen erst ab ${esc(period(1).label)}. Wähle rechts oder oben einen späteren Monat, um zu vergleichen.</div></div></div>${chgListHtml()}<div id="pcHost"></div>`;
  return `<div class="sec"><div class="sh"><span>Änderungen</span><span class="a-s">Vergleich: Jetzt ↔ ${sel}</span></div>
   <div class="mmcard" style="padding:14px 16px"><div class="a-s">Fazit</div><div style="font-size:19px;line-height:1.35;margin-top:2px">${fz}</div><div class="a-s" style="margin-top:4px">Tiefster Kontostand im Plan: ${eur0(mn)} im ${esc(period(mi.o).m.toLocaleDateString('de-DE',{month:'long'}))}${mn<0?' – <b style="color:var(--bad)">im Minus</b>':''}.</div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px"><div class="rlwk"><span>Ausgaben</span><b>${eur0(T.j.aus)} → ${eur0(T.s.aus)}</b><span>${cxD(dA)} € pro Monat</span></div><div class="rlwk"><span>Spareinlagen</span><b>${eur0(T.j.spar)} → ${eur0(T.s.spar)}</b><span>${cxD(dS)} € pro Monat</span></div></div></div></div>
   ${w?sec('Gehalt planen',Rw.inc,{j:T.j.inn,s:T.s.inn},'<button class="link cxadd" data-cxsz="1">+ Sonderzahlung (einmalig)</button>','in'):''}
   <div class="sec"><div class="mmcard" style="padding:12px 16px"><div class="a-s" style="margin-bottom:4px">Jetzt gegen ${esc(lab)}</div><table class="cxt"><tr><th></th><th>Jetzt</th><th>${esc(period(o).m.toLocaleDateString('de-DE',{month:'short'}))}</th><th>Diff.</th></tr>${[['Einkommen','inn'],['Ausgaben','aus'],['Spareinlagen','spar'],['Rest','rest'],['Budgets','bud'],['Puffer','puf']].map(([n,k])=>`<tr${k=='rest'?' class="tot"':''}><td>${n}</td><td>${cxN(T.j[k])}</td><td>${cxN(T.s[k])}</td><td class="${Math.abs(T.s[k]-T.j[k])<.5?'':((k=='aus'||k=='bud')?T.s[k]<T.j[k]:T.s[k]>T.j[k])?'in':'out'}">${cxD(T.s[k]-T.j[k])}</td></tr>`).join('')}</table></div>
   <div class="mmcard" style="padding:12px 16px;text-align:left"><div class="a-s">Verteilung des Einkommens (${eur0(T.j.inn)})</div>${cxStack(T,Math.max(T.j.inn,T.s.inn))}</div></div>
   ${w?'':sec('Einkommen',Rw.inc,{j:T.j.inn,s:T.s.inn},'','in')}${sec('Ausgaben',Rw.aus,{j:T.j.aus,s:T.s.aus},rlRow,'out')}${sec('Spareinlagen',Rw.spar,{j:T.j.spar,s:T.s.spar},'','spar')}${sec('Budgets',Rw.bud,{j:T.j.bud,s:T.s.bud})}
   ${w?'':`<div class="sec"><div class="sh"><span>Konto in den nächsten 12 Monaten</span><span class="a-s">Ende ${eur0(A.L[12].E)}</span></div><div class="mmcard" style="padding:12px 16px">${cxChart(A,B)}</div></div>`}${chgListHtml()}<div id="pcHost"></div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest)return;
  if(t.id=='cxMo'){off=moAu=auO=+t.value;cxO=auO==0?-1:auO;render();return}
  const a=t.closest('[data-cxa]'),en=t.closest('[data-cxe]');if(!a&&!en)return;const key=(a||en).dataset[a?'cxa':'cxe'],k=key[0],id=key.slice(2),o=cxMonth(),P=period(o),pk=pkey(P),pc=JSON.stringify(S.planChg||[]);let msg='';
  if(a){S.planChg=(S.planChg||[]).filter(c=>!(c.k==k&&c.t==id&&c.from==pk&&!c.to&&!c.end));const rr=k=='r'?pcRec(id):null,ev=rr?(rr.every||1):1,base=pcBase(key,o),x0=pNum(a.value),x=x0==null||isNaN(x0)?x0:x0*ev;
    if(x!=null&&!isNaN(x)&&a.value.trim()!==''&&Math.abs(x-base)>=.005*ev+.005){const oe=cxEnd(k,id),nc=chgSet(k,id,Math.max(0,Math.round(x*100)/100),pk,null,P.label);if(oe){S.planChg=S.planChg.filter(q=>q!==oe);nc.to=pkey(period(pcMoOf(oe.from)-1));nc.lab2=oe.endLab}msg='ab '+P.label+' '+eur(Math.round(x*100)/100)+' statt '+eur(base)+(ev>1?' pro Zahlung':'')+'.'}else msg='Änderung ab '+P.label+' entfernt.'}
  else{S.planChg=(S.planChg||[]).filter(c=>!(c.end&&c.k==k&&c.t==id));const v=+t.value,lc=cxLater(k,id,pk);if(lc){if(v>0){lc.to=pkey(period(Math.max(v,o)));lc.lab2=period(Math.max(v,o)).label;msg='Gilt bis '+lc.lab2+', danach wieder der aktuelle Betrag.'}else{lc.to=null;delete lc.lab2;msg='Gilt wieder ohne Ende.'}}else if(v>0){const c=chgSet(k,id,0,pkey(period(v+1)),null,period(v+1).label);c.end=true;c.endLab=period(v).label;msg='Endet nach '+period(v).label+'.'}else msg='Ende entfernt.'}
  save();render();tell(msg,()=>{S.planChg=JSON.parse(pc);save();render()})});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.cxstk')){window.cxEur=!window.cxEur;document.querySelectorAll('.cxstk i').forEach(i=>{if(i.textContent)i.textContent=window.cxEur?i.dataset.e:i.dataset.p});return}if(e.target.closest&&e.target.closest('[data-cxsz]')){openPlanChange(null,{neu:'in'});return}
  const ad=e.target.closest&&e.target.closest('[data-cxadd]');if(ad){const pa=pufAcc(),w=ad.dataset.cxadd,st=ymd(period(cxMonth()).s.getTime()),to=(S.accts||[]).find(a=>a.kind!='budget'&&a.n!=pa.n&&!isTabu(a.n));openRec(-1,w=='spar'?{type:'tr',b:pa.n,to:to?to.n:'',start:st,c:''}:{type:w,b:pa.n,start:st});return}
  const k=e.target.closest&&e.target.closest('[data-cxk]');if(k){const[id,v]=k.dataset.cxk.split(':'),n=+v,pc=JSON.stringify(S.planChg||[]);S.planChg=(S.planChg||[]).filter(c=>!(c.end&&c.k=='r'&&c.t==id));const c=chgSet('r',id,0,pkey(period(n+1)),null,period(n+1).label);c.end=true;c.endLab=period(n).label;save();render();tell('Übernommen: endet nach '+period(n).label+'.',()=>{S.planChg=JSON.parse(pc);save();render()});return}
  const b=e.target.closest&&e.target.closest('[data-zuk]');if(!b)return;zukV=b.dataset.zuk;render();scrollTo(0,0)});

/* ---------- v676: Desktop-Seite „Planung“ (Ausblick und Änderungen nebeneinander) ---------- */
function planWideHtml(){return `<div class="plw"><div class="pw-l">${chgPageHtml(true)}</div><div class="pw-r">${ausHtml()}</div></div>`}
const zukWide=()=>window.matchMedia&&matchMedia('(min-width:900px)').matches;
(()=>{let w=zukWide();window.addEventListener('resize',()=>{const n=zukWide();if(n!=w){w=n;if(typeof tab!='undefined'&&tab=='wish'&&wishV=='Zukunft'&&!document.querySelector('.sheet'))render()}})})();

/* ---------- v678: Rest verteilen – nur in der Planung (S.planDist), keine echten Umbuchungen ---------- */
const distTargets=()=>{const pa=pufAcc();return[...new Set(vaultAccs().concat(depAccs()).concat((S.accts||[]).filter(a=>a.n=='Sinking Funds'||a.n=='Ziele').map(a=>a.n)))].filter(n=>!pa||n!=pa.n)};
function distOn(o){const d=S.planDist;if(!d||d.on===false||!d.rows||!d.rows.length)return false;const pk=pkey(period(o));return pk>=d.from&&(!d.to||pk<=d.to)}
function distBtnH(o){const d=S.planDist,on=d&&d.on!==false&&d.rows&&d.rows.length;return `<div style="display:flex;gap:10px;align-items:center;padding:8px 0 2px"><button class="btn soft" data-dist="1">${on?'Verteilung ändern':'Rest verteilen …'}</button><span class="a-s" style="background:var(--fill);border-radius:8px;padding:3px 8px">nur Planung</span></div>`}
function openDist(){const T=distTargets();if(!T.length){tell('Keine Konten zum Verteilen vorhanden.');return}
  const d=S.planDist||{},st={how:d.from?(d.to?(d.to==d.from?'nur':'bis'):'ab'):'ab',mo:d.from?Math.max(1,pcMoOf(d.from)):Math.max(1,auO>=1?auO:1),mo2:d.to?pcMoOf(d.to):12,mode:d.mode||'pct',one:(d.rows&&d.rows[0]&&d.rows[0].t)||T[0],v:{}};
  T.forEach(n=>{const x=(d.rows||[]).find(r=>r.t==n);st.v[n]=x?(d.mode=='eur'?x.a:x.p):0});if(!d.rows)st.v[T[0]]=50;
  const rowsOf=()=>st.mode=='eq'?T.map(n=>({t:n,p:100/T.length})):st.mode=='one'?[{t:st.one,p:100}]:st.mode=='eur'?T.filter(n=>st.v[n]>0).map(n=>({t:n,a:st.v[n]})):T.filter(n=>st.v[n]>0).map(n=>({t:n,p:st.v[n]})),
   draft=()=>({on:true,mode:st.mode,rows:rowsOf(),from:pkey(period(st.mo)),to:st.how=='nur'?pkey(period(st.mo)):st.how=='bis'?pkey(period(st.mo2)):null}),
   prev=()=>{const sv=S.planDist;try{S.planDist=draft();const A=ausModel(true);S.planDist=null;const B=ausModel(true);return{k:A.L[12].E,k0:B.L[12].E,v:A.L[12].V,v0:B.L[12].V}}finally{S.planDist=sv}},
   close=()=>$('sheetRoot').innerHTML='',mSel=(id,v,o0)=>`<select id="${id}" style="margin-left:auto">${[...Array(12).keys()].map(i=>i+1).filter(o=>o>=o0).map(o=>`<option value="${o}" ${v==o?'selected':''}>${esc(period(o).label)}</option>`).join('')}</select>`;
  const draw=()=>{if(st.how=='bis'&&st.mo2<st.mo)st.mo2=st.mo;const pv=prev(),sum=st.mode=='pct'?T.reduce((a,n)=>a+(+st.v[n]||0),0):0;
    $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Rest verteilen"><div class="sheet-h"><button id="pdX">Abbrechen</button><b>Rest verteilen</b><button id="pdOk" style="font-weight:600">Sichern</button></div><div class="sheet-b">
     
     <div class="seg" id="pdHow" style="margin-top:8px">${[['nur','Nur ein Monat'],['ab','Jeden Monat ab'],['bis','Von – bis']].map(([k,l])=>`<button class="${st.how==k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div>
     <div class="group" style="margin-top:8px"><div class="cell plain"><label for="pdMo">${st.how=='nur'?'Im Monat':st.how=='bis'?'Von':'Ab'}</label>${mSel('pdMo',st.mo,1)}</div>${st.how=='bis'?`<div class="cell plain"><label for="pdMo2">Bis</label>${mSel('pdMo2',st.mo2,st.mo)}</div>`:''}</div>
     <div class="seg" id="pdMode" style="margin-top:8px;flex-wrap:wrap;overflow:visible">${[['pct','Prozent'],['eur','Betrag'],['eq','Gleichmäßig'],['one','Ein Topf']].map(([k,l])=>`<button class="${st.mode==k?'on':''}" data-v="${k}">${l}</button>`).join('')}</div>
     <div class="group" style="margin-top:8px">${st.mode=='one'?`<div class="cell plain"><label for="pdOne">Alles auf</label><select id="pdOne" style="margin-left:auto">${T.map(n=>`<option ${st.one==n?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`:st.mode=='eq'?`<div class="cell plain"><span class="s">Gleich auf ${T.length} Konten: ${T.map(esc).join(', ')}</span></div>`:T.map((n,i)=>`<div class="cell plain"><label for="pdv${i}">${esc(n)}</label><input id="pdv${i}" data-pdv="${esc(n)}" inputmode="decimal" value="${st.v[n]?String(st.v[n]).replace('.',','):''}" placeholder="0" style="max-width:90px;text-align:right;margin-left:auto"><span>${st.mode=='pct'?'%':'€'}</span></div>`).join('')}</div>
     ${st.mode=='pct'?`<div class="note" style="${sum>100?'color:var(--bad)':''}">${sum>100?'Über 100 %: die Prozente werden bis zum Rest gekappt.':'Auf dem Konto bleiben '+String(Math.round((100-sum)*10)/10).replace('.',',')+' %.'}</div>`:''}
     <div class="tiles" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><div class="kpi">Konto nach 12 Monaten<b>${eur0(pv.k)}</b><span>statt ${eur0(pv.k0)}</span></div><div class="kpi">Vermögen nach 12 Monaten<b>${eur0(pv.v)}</b><span>statt ${eur0(pv.v0)}</span></div></div>
     ${S.planDist?`<button class="btn danger" id="pdDel" style="margin-top:12px">Verteilung entfernen</button>`:''}</div></div>`;
    $('scrim').onclick=$('pdX').onclick=close;
    document.querySelectorAll('#pdHow button').forEach(b=>b.onclick=()=>{st.how=b.dataset.v;draw()});document.querySelectorAll('#pdMode button').forEach(b=>b.onclick=()=>{st.mode=b.dataset.v;draw()});
    $('pdMo').onchange=()=>{st.mo=+$('pdMo').value;draw()};if($('pdMo2'))$('pdMo2').onchange=()=>{st.mo2=+$('pdMo2').value;draw()};if($('pdOne'))$('pdOne').onchange=()=>{st.one=$('pdOne').value;draw()};
    document.querySelectorAll('[data-pdv]').forEach(i=>i.onchange=()=>{const x=pNum(i.value);st.v[i.dataset.pdv]=x>0?Math.round(x*100)/100:0;draw()});
    if($('pdDel'))$('pdDel').onclick=()=>{const pc=S.planDist;delete S.planDist;save();close();render();tell('Verteilung entfernt.',()=>{S.planDist=pc;save();render()})};
    $('pdOk').onclick=()=>{document.querySelectorAll('[data-pdv]').forEach(i=>{const x=pNum(i.value);st.v[i.dataset.pdv]=x>0?Math.round(x*100)/100:0});const dr=draft();if(!dr.rows.length){tell('Bitte mindestens ein Konto mit Anteil eintragen.');return}const pc=S.planDist;S.planDist=dr;save();close();render();tell('Rest wird im Plan verteilt. Es wird nichts umgebucht.',()=>{if(pc)S.planDist=pc;else delete S.planDist;save();render()})}};
  draw()}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-dist]'))openDist()});
