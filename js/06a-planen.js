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
  const row=x=>`<div class="cell plain" data-pced="${x.ids?x.ids.join(','):''}" ${x.z?`data-pcz="${esc(x.z)}|${x.zf}"`:''} ${x.e?`data-pce="${x.e}"`:''} role="button" tabindex="0"><div class="t"><div>${esc(x.n)}</div><div class="s">${x.art} · ${esc(x.w)}${x.on?'':' · aus'}</div></div><b class="${x.cls}">${x.txt}</b>${x.ids?`<input type="checkbox" class="switch" data-pcon="${x.ids.join(',')}" aria-label="Änderung ein oder aus" ${x.on?'checked':''}>`:''}</div>`;
  return `<div class="sec"><div class="sh"><span>Geplante Änderungen</span></div><div class="mmcard">${R.map(row).join('')||'<div class="empty">Noch nichts geplant. Zum Beispiel die Miete ab März, ein Budget nur im Dezember oder eine höhere Sparrate.</div>'}</div></div>`}
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-pcon]');if(!t)return;const ids=t.dataset.pcon.split(',');(S.planChg||[]).forEach(c=>{if(ids.includes(c.id))c.on=t.checked});save();render()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.switch'))return;const r=e.target.closest&&e.target.closest('[data-pced]');if(!r)return;
  if(r.dataset.pce){const x=S.exp.find(q=>q.id==r.dataset.pce);if(x)openSheet(x);return}
  if(r.dataset.pcz){const[n,f]=r.dataset.pcz.split('|');openPlanChange(null,{z:n,zf:f});return}
  openPlanChange(null,{ids:r.dataset.pced.split(',')})});
/* ---------- Formular ---------- */
function openPlanChange(pre,edit){const pa=pufAcc();if(!pa){tell('Lege zuerst unter Vermögen › Konten verwalten ein Eingangskonto fest.');return}
  const st={art:'fix',vm:'rate',key:'',v:null,how:'ab',mo:1,mo2:3,on:true,ids:null,neu:{n:'',b:ALL.find(n=>!isTabu(n))||ALL[0],dir:'out'},zf:null};
  const init=key=>{const[a,v]=pcArtOf(key);st.art=a;if(v)st.vm=v;st.key=key};
  if(pre)init(pre);
  if(edit&&edit.ids){const L=(S.planChg||[]).filter(c=>edit.ids.includes(c.id));if(!L.length)return;const c=L[0];st.ids=L.map(x=>x.id);init(c.k+':'+c.t);st.v=c.a;st.on=c.on!==false;st.how=chgOnce(c)?'nur':c.to?'bis':'ab';st.mo=pcMoOf(c.from);if(c.to)st.mo2=pcMoOf(c.to)}
  if(edit&&edit.z){st.art='vm';st.vm='zins';st.key='z:'+edit.z;st.zf=edit.zf;const r=(acc(edit.z).rates||[]).find(x=>x.from==edit.zf);if(r){st.v=r.p;st.mo=pcMoOf(edit.zf)}}
  const tg=()=>pcTargets(st.art,st.vm);
  const fixKey=()=>{if(st.art=='neu')return;const T=tg();if(!T.some(x=>x[0]==st.key))st.key=T.length?T[0][0]:''};
  const single=()=>st.art=='neu'||(st.art=='vm'&&st.vm=='einm'),zins=()=>st.art=='vm'&&st.vm=='zins';
  const draw=()=>{fixKey();if(single())st.how='nur';else if(zins())st.how='ab';
   const T=tg(),cur=st.key&&!single()&&st.art!='neu'?pcBase(st.key,Math.max(st.mo,1),st.ids):0,mos=[...Array(25).keys()],first=(st.how=='ab'&&!single()&&!zins())?0:1;if(st.mo<first)st.mo=first;if(st.mo2<st.mo)st.mo2=st.mo;
   const unit=zins()?'%':'€',ph=cur?String(Math.round(cur*100)/100).replace('.',','):'';
   const mSel=(id,o0,val)=>`<select id="${id}" style="margin-left:auto">${mos.filter(o=>o>=o0).map(o=>`<option value="${o}" ${val==o?'selected':''}>${o==0?'sofort':period(o).label}</option>`).join('')}</select>`;
   let wirk='';const v=st.v;
   if(v!=null&&st.key&&!single()&&st.art!='neu'){
     if(zins())wirk=`Zins ${String(cur).replace('.',',')} % → <b>${String(v).replace('.',',')} %</b> ab ${esc(period(st.mo).label)}`;
     else{const r=st.key[0]=='r'?pcRec(st.key.slice(2)):null,isIn=r&&r.type=='in',d=v-cur,eff=isIn?d:-d,n=st.how=='nur'?1:st.how=='bis'?st.mo2-st.mo+1:Math.max(1,13-st.mo);
       wirk=Math.abs(d)<.005?'Keine Änderung zum bisherigen Betrag.':`<b>${pcSg(eff)}${st.how=='nur'?' einmalig':' pro Monat'}</b> auf dem Konto${n>1?' · in den nächsten 12 Monaten '+pcSg(eff*n):''}`;
       if(st.art=='rl'&&r){const ev=r.every||1;wirk+=`<br>Regelrate ${eur(rlOwn(r,cur)/ev)} → <b>${eur(rlOwn(r,v)/ev)}</b> pro Monat. Die Rate folgt dem Posten; eine Lücke zeigt Zukunft › Rücklagen als einmalige Zahlung.`}}}
   else if(v!=null&&single())wirk=`<b>${st.art=='neu'&&st.neu.dir=='in'?'+':'−'}${eur0(v)}</b> einmalig im ${esc(period(st.mo).label)}`;
   $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Änderung planen"><div class="sheet-h"><button id="pcX">Abbrechen</button><b>${st.ids||st.zf?'Änderung bearbeiten':'Änderung planen'}</b><button id="pcOk" style="font-weight:600">Sichern</button></div><div class="sheet-b">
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
    ${zins()?'<div class="note">Der Zins gilt ab dem Monat und steht danach auch in Konto › Zinsen.</div>':''}
    ${st.ids||st.zf?`<button class="btn danger" id="pcDel" style="margin-top:12px">Änderung löschen</button>`:''}</div></div>`;
   const close=()=>$('sheetRoot').innerHTML='';
   $('scrim').onclick=$('pcX').onclick=close;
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
     else{const[t,id]=[st.key[0],st.key.slice(2)],pk=pkey(period(st.mo)),to=st.how=='nur'?pk:st.how=='bis'?pkey(period(st.mo2)):null,put=(k,x,a)=>{const c=chgSet(k,x,a,pk,to,lab,st.how=='bis'?lab2:'');c.on=st.on;return c};
       put(t,id,st.v);if(t=='b'&&st.how=='nur')simAlloc(pa,id).forEach(x=>put('r',x.id,st.v));
       msg=(st.on?'':'Ausgeschaltet gespeichert: ')+(st.how=='nur'?'nur im '+lab:st.how=='bis'?'von '+lab+' bis '+lab2:'ab '+lab)+' '+eur(st.v)+'.'}
     save();close();if(st.mo==0&&st.how=='ab')simPending();tab='wish';wishV='Zukunft';zukV='Chg';render();tell(msg,undo)};
  };
  draw()}
