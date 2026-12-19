/* ---------- v734: Anschaffungen – „Lohnt sich das?“ (Rückblick › Weitere Werkzeuge › Anschaffungen, ersetzt dort „Größere Ausgaben“) ----------
   S.ans = {min, no:[Schlüssel abgelehnter Vorschläge], items:[{id,n,a,d,life?,x?,rep?:{n,pm,run},use?:{on,log:[Datum]},sold?:{d,a}}]}.
   Anschaffungen sind keine Buchungen: nur Auswertung (Kosten pro Monat seit Kauf, je Nutzung, Break-even). Vorschläge kommen aus den Ausgaben-Buchungen
   ab Mindestbetrag (vsRows, ohne Miete/Versicherung/Barauslage …), nichts wird gebucht oder verändert (Feste Entscheidungen 3, 4, 14). */
const ANS_MIN=200,ANS_LIFE=3;
function ansGet(){if(!S.ans||!Array.isArray(S.ans.items))S.ans={min:ANS_MIN,no:[],items:[]};S.ans.no=S.ans.no||[];if(!(S.ans.min>=0))S.ans.min=ANS_MIN;return S.ans}
const ansNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const ansDate=d=>new Date(String(d).slice(0,10)+'T12:00');
const ansMonths=(d,at)=>Math.max(1,((at||Date.now())-ansDate(d).getTime())/(30.4375*864e5));
const ansTot=it=>(+it.a||0)+(it.more||[]).reduce((s,m)=>s+(+m.a||0),0);
const ansLinked=k=>((S.ans&&S.ans.items)||[]).find(i=>i.x==k||(i.more||[]).some(m=>m.k==k))||null;
const ansF=n=>String(n).replace('.',',');
/* Rechnung je Anschaffung: Kosten pro Monat (Preis abzüglich Verkaufserlös ÷ Monate), je Nutzung, Break-even bei Ersatz, Fortschritt gegen die erwartete Nutzungsdauer */
function ansCalc(it,at){const mo=ansMonths(it.d,at),net=Math.max(0,ansTot(it)-(it.sold?+it.sold.a||0:0)),per=net/mo,L=it.life>0?it.life:ANS_LIFE,prog=mo/(L*12),
  uses=it.use&&it.use.on?it.use.log.length:0,perUse=uses?net/uses:null,s=it.rep?(+it.rep.pm||0)-(+it.rep.run||0):0;
  let st,saved=0,rest=0,beMo=0;
  if(it.rep&&s>0){saved=s*mo;rest=Math.max(0,net-saved)/s;beMo=net/s;st=saved>=net?'ok':saved>=.85*net?'fast':'run'}
  else st=prog>=1?'ok':prog<.25?'dear':'run';
  if(it.sold)st='sold';
  const score=it.rep&&s>0?saved/Math.max(net,1):prog;
  return{mo,net,per,L,prog,uses,perUse,s,saved,rest,beMo,st,score,bar:Math.min(1,it.rep&&s>0?saved/Math.max(net,1):prog)}}
const ANS_ST={ok:['lohnt sich','g'],fast:['Break-even fast','g'],run:['läuft','n'],dear:['noch teuer','w'],sold:['verkauft','n']};
function ansPill(st){const p=ANS_ST[st]||ANS_ST.run;return `<span class="pill" style="font-size:11px;border-radius:10px;padding:2px 8px;white-space:nowrap;background:${p[1]=='g'?'color-mix(in srgb,var(--accent) 16%,transparent)':p[1]=='w'?'color-mix(in srgb,#C58A2B 22%,transparent)':'var(--fill)'};color:${p[1]=='g'?'var(--accent)':p[1]=='w'?'#8a5f12':'var(--muted)'}">${p[0]}</span>`}
/* Vorschläge: Ausgaben ab Mindestbetrag, nicht schon eingetragen, nicht abgelehnt, die neuesten zuerst */
const ansKey=e=>e.id||('a'+e.t+'|'+e.a+'|'+(e.n||e.c||''));
const ANS_NO=/etf|fonds|depot|sparplan|wertpapier|aktie|\bvl\b|vermögenswirk|krypto|bitcoin/i;
function ansSuggest(){const A=ansGet();return vsRows().filter(e=>e.a>=A.min&&!ANS_NO.test((e.c||'')+' '+(e.n||''))&&!A.no.includes(ansKey(e))&&!ansLinked(ansKey(e))).sort((a,b)=>b.t-a.t).slice(0,8)}
const ansName=e=>String(e.n||e.c||'Anschaffung').trim()||'Anschaffung';
const ansYmd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function ansAddFrom(e){const A=ansGet();if(A.items.some(i=>i.x==ansKey(e)))return null;const it={id:uid(),n:ansName(e),a:e.a,d:ansYmd(e.t),x:ansKey(e)};A.items.push(it);return it}
/* Penny: einmal im Jahr (Dezember/Januar) die besten und schlechtesten Käufe; ab 3 Monaten Nutzung, mindestens zwei Käufe */
function ansPenny(force){const m=new Date().getMonth();if(!force&&m!=11&&m!=0)return null;const A=ansGet(),L=A.items.filter(i=>!i.sold&&ansMonths(i.d)>=3).map(i=>({i,c:ansCalc(i)}));if(L.length<2)return null;
  L.sort((a,b)=>b.c.score-a.c.score);return{best:L[0],worst:L[L.length-1]}}
function ansPennyHtml(P){if(!P)return '';const b=P.best,w=P.worst,t=x=>esc(x.i.n)+' ('+eur(x.c.per)+' im Monat'+(x.c.perUse!=null?', '+eur(x.c.perUse)+' je Nutzung':'')+')';
  return `<div class="mmcard anac"><div class="anah"><i class="ana-dot ana-g"></i><div><b>Penny: Jahresbilanz</b><span>Am besten gelohnt: ${t(b)}.${w.i.id!=b.i.id?` Bisher am teuersten: ${t(w)}.`:''}</span></div></div></div>`}
function ansTotals(){const L=ansGet().items,C=L.map(i=>ansCalc(i));return{n:L.length,sum:L.reduce((s,i)=>s+ansTot(i),0),per:C.reduce((s,c,k)=>s+(L[k].sold?0:c.per),0)}}
let ansFlt='all';
function ansRow(it){const c=ansCalc(it),sub=it.rep&&c.s>0&&!it.sold?`${eur0(c.saved)} von ${eur0(c.net)} zurückgespart${c.st=='ok'?'':' · noch ~'+Math.max(1,Math.ceil(c.rest))+' Monat'+(Math.ceil(c.rest)>1?'e':'')}`:`<b style="color:var(--fg)">${eur(c.per)} / Monat</b>${c.perUse!=null?' · '+eur(c.perUse)+' je Nutzung':''}`;
  return `<button class="srow" data-ans="o:${it.id}" style="display:block;width:100%;text-align:left;padding:10px 14px;border:0;background:none;color:inherit;font:inherit"><div class="srow-h"><b>${esc(it.n)}</b><span></span>${ansPill(c.st)}</div><div class="a-s">${eur0(ansTot(it))}${(it.more||[]).length?' ('+(1+it.more.length)+' Buchungen)':''} · ${ansDate(it.d).toLocaleDateString('de-DE',{month:'short',year:'numeric'})} · ${Math.floor(c.mo)} Monat${Math.floor(c.mo)==1?'':'e'}${it.rep?' · ersetzt '+esc(it.rep.n):''}</div>
   <div style="height:7px;border-radius:4px;background:var(--fill);margin:6px 0 4px;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(c.bar*100)}%;background:${c.st=='dear'?'#C58A2B':'var(--accent)'}"></i></div><div class="a-s">${sub}${it.rep&&c.s>0&&!it.sold?` · <b style="color:var(--fg)">${eur(c.per)} / Monat</b>`:''}</div></button>`}
function ansView(){const A=ansGet(),T=ansTotals(),sg=ansSuggest(),F=ansFlt,
  L=A.items.filter(i=>{const s=ansCalc(i).st;return F=='all'||(F=='ok'?s=='ok':s!='ok'&&s!='sold')}).sort((a,b)=>ansDate(b.d)-ansDate(a.d));
  return `${appbar({title:'Anschaffungen',back:'setBack',noGear:true,slim:true})}<div class="sec" style="text-align:left">
   ${ansPennyHtml(ansPenny())}
   <div class="mmcard anac"><div class="anah"><i class="ana-dot ana-g"></i><div><b>${T.n?T.n+' Anschaffung'+(T.n==1?'':'en')+' · '+eur0(T.sum):'Noch keine Anschaffungen'}</b><span>${T.n?'Zusammen kosten sie dich aktuell '+eur0(T.per)+' im Monat – je länger du sie nutzt, desto weniger.':'Trage teure Käufe ein, dann siehst du, wie sie sich über die Zeit lohnen.'}</span></div></div></div>
   ${T.n?`<div class="seg" style="margin:10px 0 4px">${[['all','Alle'],['ok','Lohnt sich'],['open','Offen']].map(x=>`<button class="${F==x[0]?'on':''}" data-ans="f:${x[0]}">${x[1]}</button>`).join('')}</div><div class="mmcard">${L.map(ansRow).join('')||'<div class="tip">Nichts in dieser Auswahl.</div>'}</div>`:''}
   ${sg.length?`<div class="sh" style="margin-top:12px"><span>Aus deinen Buchungen gefunden</span><span class="a-s">ab ${eur0(A.min)}</span></div><div class="mmcard">${sg.map(e=>`<div class="srow" style="flex-direction:row;align-items:center;gap:8px;padding:9px 14px"><div style="flex:1;min-width:0"><b>${esc(ansName(e))}</b><div class="a-s">${eur0(e.a)} · ${new Date(e.t).toLocaleDateString('de-DE')}${e.c?' · '+esc(e.c):''}</div></div><button class="chip" style="flex:none;width:auto" data-ans="y:${esc(ansKey(e))}">Ja</button><button class="chip" style="flex:none;width:auto" data-ans="n:${esc(ansKey(e))}">Nein</button></div>`).join('')}</div><div class="note">„Nein“ merkt sich die Buchung, sie wird nicht erneut vorgeschlagen.</div>`:''}
   <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" data-ans="add" style="flex:1;white-space:nowrap;font-size:15px">+ Anschaffung hinzufügen</button><button class="btn soft" data-ans="min" style="width:auto;flex:none;white-space:nowrap;font-size:15px">Ab ${eur0(A.min)}</button></div>
   <div class="note">Nur Auswertung: Anschaffungen sind keine Buchungen und ändern keine Konten oder Budgets. Mindestbetrag für Vorschläge einstellbar.</div></div>`}
function ansChart(it,c){const W=330,H=120,P=8,mo=Math.max(c.mo,1),end=Math.max(mo+12,24),pts=[];for(let m=1;m<=end;m+=Math.max(1,end/40))pts.push([m,c.net/m]);
  const mx=Math.max(c.net/4,1),x=m=>P+(W-2*P)*(m-1)/(end-1),y=v=>P+(H-2*P)*(1-Math.min(v,mx)/mx),d=pts.map((p,i)=>(i?'L':'M')+x(p[0]).toFixed(1)+' '+y(p[1]).toFixed(1)).join(' '),nx=x(Math.min(mo,end));
  return `<svg viewBox="0 0 ${W} ${H+14}" style="display:block;width:100%;margin-top:8px"><line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}" stroke="var(--sep)"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><line x1="${nx}" y1="${P}" x2="${nx}" y2="${H-P}" stroke="var(--muted)" stroke-dasharray="3 3"/><circle cx="${nx}" cy="${y(c.per)}" r="4" fill="var(--accent)"/><text x="${Math.min(nx+4,W-40)}" y="${P+8}" font-size="9" fill="var(--muted)">heute</text><text x="${P}" y="${H+8}" font-size="9" fill="var(--muted)">Kauf</text><text x="${W-P}" y="${H+8}" font-size="9" text-anchor="end" fill="var(--muted)">+${Math.round(end-mo)} Mon.</text></svg>`}
function ansDetail(id){const A=ansGet(),it=A.items.find(i=>i.id==id);if(!it)return ansView();const c=ansCalc(it),inYear=c.net/(c.mo+12);
  const be=it.rep&&c.s>0&&!it.sold?`<div class="sh" style="margin-top:10px"><span>Break-even</span></div><div class="mmcard anac"><div class="a-s">Ersetzt: ${esc(it.rep.n||'etwas')} · spart ${eur(+it.rep.pm||0)} im Monat${+it.rep.run>0?', laufende Kosten '+eur(+it.rep.run):''} → <b style="color:var(--fg)">${eur(c.s)} im Monat</b></div>
    <div style="height:7px;border-radius:4px;background:var(--fill);margin:8px 0 4px;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(c.bar*100)}%;background:var(--accent)"></i></div><div class="a-s"><b style="color:var(--fg)">${eur0(c.saved)} von ${eur0(c.net)} zurückgespart</b> · ${c.st=='ok'?'Break-even nach '+Math.round(c.beMo)+' Monaten erreicht. Seitdem sparst du ca. <b style="color:var(--in)">'+eur0(c.s*12)+' pro Jahr</b>.':'Break-even in ca. '+Math.max(1,Math.ceil(c.rest))+' Monat(en). Danach sparst du ca. <b style="color:var(--in)">'+eur0(c.s*12)+' pro Jahr</b>.'}</div></div>`:'';
  const use=it.use&&it.use.on?(()=>{const k=ansYmd(Date.now()).slice(0,7),m=it.use.log.filter(d=>String(d).startsWith(k)).length;return `<div class="sh" style="margin-top:10px"><span>Nutzung</span></div><div class="mmcard anac"><div style="display:flex;justify-content:space-between;align-items:center"><div class="a-s">Insgesamt <b style="color:var(--fg)">${c.uses}×</b> · diesen Monat <b style="color:var(--fg)">${m}×</b></div><span style="display:flex;gap:6px">${c.uses?`<button class="chip" data-ans="u-:${it.id}" aria-label="Eine Nutzung zurücknehmen">−</button>`:''}<button class="btn" data-ans="u:${it.id}" style="width:auto;white-space:nowrap;font-size:15px;padding:10px 16px">+ benutzt</button></span></div></div>`})():'';
  return `${appbar({title:esc(it.n),back:'setBack',noGear:true,slim:true})}<div class="sec" style="text-align:left">
   <div class="mmcard anac"><div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(it.n)} · ${eur0(ansTot(it))}</b>${ansPill(c.st)}</div><div class="a-s">Gekauft ${ansDate(it.d).toLocaleDateString('de-DE')} · ${Math.floor(c.mo)} Monat${Math.floor(c.mo)==1?'':'e'}${it.sold?' · verkauft für '+eur0(+it.sold.a||0):''}</div>${ansChart(it,c)}
    <div class="a-s">Kosten pro Monat sinken mit der Zeit: heute ${eur(c.per)}, in einem Jahr ${eur(inYear)}.</div></div>
   <div class="vst" style="margin-top:8px;grid-template-columns:1fr 1fr"><div class="kpi">Kosten pro Monat<b>${eur(c.per)}</b><span>seit dem Kauf</span></div><div class="kpi">${c.perUse!=null?'Kosten je Nutzung':'Nutzungsdauer'}<b>${c.perUse!=null?eur(c.perUse):Math.round(c.prog*100)+' %'}</b><span>${c.perUse!=null?c.uses+'× genutzt':'von erwarteten '+ansF(c.L)+' Jahren'}</span></div></div>
   ${be}${use}${(it.more||[]).length?`<div class="sh" style="margin-top:10px"><span>Enthaltene Buchungen</span></div><div class="mmcard">${[{k:it.x,a:it.a,d:it.d,n:it.n}].concat(it.more).map(m=>`<div class="srow" style="flex-direction:row;align-items:center;gap:8px;padding:9px 14px"><div style="flex:1;min-width:0"><b>${esc(m.n||'Buchung')}</b><div class="a-s">${ansDate(m.d).toLocaleDateString('de-DE')} · ${eur(m.a)}</div></div>${m.k!=it.x?`<button class="chip" style="flex:none;width:auto" data-ans="mx:${it.id}|${esc(m.k)}" aria-label="Buchung entfernen">✕</button>`:''}</div>`).join('')}</div>`:''}
   <button class="btn soft" data-ans="e:${it.id}" style="margin-top:12px">Bearbeiten</button>
   <div class="note">Nur Auswertung. Preis abzüglich Verkaufserlös ÷ Monate seit dem Kauf (mindestens 1 Monat).</div></div>`}
function ansSheet(h,lab){$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="${lab}"><div class="sheet-h"><button id="anX">Abbrechen</button><b>${lab}</b><button id="anOk" style="font-weight:600">Fertig</button></div><div class="sheet-b">${h}</div></div>`;$('scrim').onclick=$('anX').onclick=()=>{$('sheetRoot').innerHTML=''}}
function ansEdit(id){const A=ansGet(),old=id?A.items.find(i=>i.id==id):null,it=old||{n:'',a:'',d:today()};
  const row=(l,i,v,ex)=>`<div class="cell plain"><label for="${i}">${l}</label><input id="${i}" ${ex||'inputmode="decimal"'} value="${esc(v)}" style="text-align:right"></div>`,chk=(l,i,on)=>`<div class="cell plain"><label for="${i}">${l}</label><input id="${i}" type="checkbox" class="switch" ${on?'checked':''}></div>`;
  ansSheet(`<div class="group">${row('Name','anN',it.n,'placeholder="z. B. Kaffeemaschine"')}${row('Preis (€)','anA',it.a===''?'':ansF(it.a),'inputmode="decimal" placeholder="0"')}<div class="cell plain"><label for="anD">Gekauft am</label><input id="anD" type="date" value="${esc(String(it.d).slice(0,10))}" max="${today()}"></div>${row('Erwartete Nutzung (Jahre)','anL',it.life>0?ansF(it.life):'',`inputmode="decimal" placeholder="${ANS_LIFE}"`)}</div>
   <div class="group">${chk('Ersetzt etwas?','anR',!!it.rep)}<div id="anRb" style="display:${it.rep?'':'none'}">${row('Was (z. B. Coffee to go)','anRn',it.rep?it.rep.n:'','placeholder="Was wird ersetzt?"')}${row('Spart im Monat (€)','anRp',it.rep&&it.rep.pm?ansF(it.rep.pm):'')}${row('Laufende Kosten im Monat (€)','anRr',it.rep&&it.rep.run?ansF(it.rep.run):'')}</div>${chk('Nutzung zählen','anU',!!(it.use&&it.use.on))}</div>
   <div class="group">${row('Verkauft für (€, leer = behalten)','anS',it.sold?ansF(it.sold.a):'','inputmode="decimal" placeholder="–"')}</div>${old?'<button class="btn soft" id="anDel" style="margin:12px 0;color:var(--bad)">Anschaffung löschen</button>':''}`,old?'Anschaffung ändern':'Anschaffung hinzufügen');
  $('anR').onchange=()=>{$('anRb').style.display=$('anR').checked?'':'none'};
  if(old)$('anDel').onclick=()=>{const i=A.items.findIndex(x=>x.id==id),o=A.items[i];A.items.splice(i,1);save();$('sheetRoot').innerHTML='';setView='ans';render();tell('Anschaffung gelöscht.',()=>{A.items.push(o);save();render()})};
  $('anOk').onclick=()=>{const n=$('anN').value.trim(),a=ansNum($('anA').value);if(!n||!(a>0)){toast('Bitte Name und Preis eintragen.');return}
    const o=old||{id:uid()};o.n=n;o.a=a;o.d=$('anD').value||today();const L=ansNum($('anL').value);if(L>0)o.life=L;else delete o.life;
    if($('anR').checked)o.rep={n:$('anRn').value.trim(),pm:ansNum($('anRp').value),run:ansNum($('anRr').value)};else delete o.rep;
    const lg=o.use&&o.use.log||[];if($('anU').checked)o.use={on:true,log:lg};else if(o.use)o.use.on=false;
    const sv=$('anS').value.trim();if(sv&&ansNum(sv)>=0)o.sold={d:o.sold?o.sold.d:today(),a:ansNum(sv)};else delete o.sold;
    if(!old)A.items.push(o);save();$('sheetRoot').innerHTML='';render();toast('Gespeichert.')}}
function ansMinSheet(){const A=ansGet();ansSheet(`<div class="group"><div class="cell plain"><label for="anM">Vorschläge ab (€)</label><input id="anM" inputmode="decimal" value="${ansF(A.min)}" style="text-align:right"></div></div><div class="note">Ausgaben ab diesem Betrag schlägt die App als Anschaffung vor.</div>`,'Mindestbetrag');
  $('anOk').onclick=()=>{const v=ansNum($('anM').value);A.min=v>0?v:ANS_MIN;save();$('sheetRoot').innerHTML='';render()}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ans]');if(!b)return;const k=b.dataset.ans,i=k.indexOf(':'),a=i<0?k:k.slice(0,i),id=i<0?'':k.slice(i+1),A=ansGet();
  if(a=='f'){ansFlt=id;render();return}if(a=='add'){ansEdit();return}if(a=='min'){ansMinSheet();return}if(a=='o'){setParent=setView;setView='ansp:'+id;render();scrollTo(0,0);return}if(a=='e'){ansEdit(id);return}
  if(a=='y'){const e=vsRows().find(x=>ansKey(x)==id);if(e&&ansAddFrom(e)){save();render();toast('Anschaffung eingetragen.')}return}
  if(a=='n'){if(!A.no.includes(id))A.no.push(id);save();render();return}
  if(a=='mx'){const [iid,k]=id.split('|'),t=A.items.find(x=>x.id==iid);if(t){t.more=(t.more||[]).filter(m=>m.k!=k);save();render()}return}
  const it=A.items.find(x=>x.id==id);if(!it)return;
  if(a=='u'){it.use=it.use||{on:true,log:[]};it.use.log.push(today());save();render()}
  if(a=='u-'){if(it.use&&it.use.log.length){it.use.log.pop();save();render()}}});

/* v735: Buchungen den Anschaffungen zuweisen (aus der Buchungsmaske und aus der Suche über alle Zeiträume). Eine Anschaffung kann aus mehreren Buchungen bestehen (it.more). */
const ansBk=id=>S.exp.find(e=>e.id==id);
function ansBtnHtml(id){const e=ansBk(id);if(!e||e.type!='out'||e.corr)return '';const A=ansGet(),L=ansLinked(id);
  return `<div class="sec"><div class="group">${L?`<button class="cell" data-ansb="open:${L.id}" style="width:100%;text-align:left">Anschaffung: ${esc(L.n)} ›</button>`:`<button class="cell" data-ansb="new:${id}" style="width:100%;text-align:left">Als Anschaffung eintragen</button>${A.items.length?`<button class="cell" data-ansb="pick:${id}" style="width:100%;text-align:left">Zu Anschaffung hinzufügen …</button>`:''}`}</div></div>`}
function ansTag(e){const L=e&&e.id?ansLinked(e.id):null;return L?` <span style="font-size:10px;border-radius:8px;padding:1px 6px;background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent)">Anschaffung</span>`:''}
function ansGo(id){$('sheetRoot').innerHTML='';prevTab=tab;tab='more';setView='ansp:'+id;render();scrollTo(0,0)}
function ansAddMore(it,e){if(ansLinked(ansKey(e)))return false;it.more=it.more||[];it.more.push({k:ansKey(e),a:e.a,d:ansYmd(e.t),n:ansName(e)});if(ansDate(ansYmd(e.t))<ansDate(it.d)){/* ältester Kauf bestimmt das Datum */it.d=ansYmd(e.t)}return true}
/* Treffer der Suche zu einer Anschaffung bündeln: der älteste Beleg wird die Hauptbuchung, die anderen kommen dazu */
function ansFromRows(name,rows){const L=rows.filter(e=>e.type=='out'&&!ansLinked(ansKey(e))).sort((a,b)=>a.t-b.t);if(!L.length)return null;const A=ansGet(),e0=L[0],it={id:uid(),n:name||ansName(e0),a:e0.a,d:ansYmd(e0.t),x:ansKey(e0)};L.slice(1).forEach(e=>{it.more=it.more||[];it.more.push({k:ansKey(e),a:e.a,d:ansYmd(e.t),n:ansName(e)})});A.items.push(it);return it}
function ansGroupSheet(rows,name){const L=rows.filter(e=>e.type=='out'&&!ansLinked(ansKey(e))).sort((a,b)=>b.t-a.t).slice(0,60);
  ansSheet(`<div class="group"><div class="cell plain"><label for="agN">Name</label><input id="agN" value="${esc(name)}" style="text-align:right"></div></div><div class="group">${L.map((e,i)=>`<div class="cell plain"><label for="ag${i}" style="flex:1;min-width:0"><b>${esc(ansName(e))}</b><br><small>${new Date(e.t).toLocaleDateString('de-DE')} · ${eur(e.a)}</small></label><input id="ag${i}" type="checkbox" class="switch" checked></div>`).join('')}</div><div class="note">Der älteste gewählte Beleg bestimmt das Kaufdatum, die Preise werden zusammengezählt. Es wird nichts gebucht oder verändert.</div>`,'Als Anschaffung eintragen');
  $('anOk').onclick=()=>{const sel=L.filter((e,i)=>$('ag'+i).checked),n=$('agN').value.trim();if(!sel.length){toast('Bitte mindestens eine Buchung wählen.');return}const it=ansFromRows(n,sel);if(it){save();ansGo(it.id);toast('Anschaffung eingetragen.')}}}
function ansPickSheet(id){const A=ansGet(),e=ansBk(id);if(!e)return;ansSheet(`<div class="group">${A.items.map(i=>`<button class="cell" data-ansb="to:${id}|${i.id}" style="width:100%;text-align:left">${esc(i.n)} · ${eur0(ansTot(i))}</button>`).join('')}</div>`,'Zu Anschaffung hinzufügen');$('anOk').style.visibility='hidden'}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ansb]');if(!b)return;const k=b.dataset.ansb,i=k.indexOf(':'),a=k.slice(0,i),id=k.slice(i+1),A=ansGet();
  if(a=='open'){ansGo(id);return}
  if(a=='new'){const e=ansBk(id);if(!e)return;const it=ansAddFrom(e);if(it){save();ansGo(it.id);toast('Anschaffung eingetragen.')}return}
  if(a=='pick'){ansPickSheet(id);return}
  if(a=='to'){const [bid,iid]=id.split('|'),e=ansBk(bid),it=A.items.find(x=>x.id==iid);if(e&&it&&ansAddMore(it,e)){save();ansGo(it.id);toast('Buchung zur Anschaffung hinzugefügt.')}return}
  if(a=='grp'){ansGroupSheet(qAllRows(),String(q).replace(/^#/,'').replace(/^./,c=>c.toUpperCase()))}});
