/* ---------- Gehalt: Verlauf und TVöD-Prognose (v725, Release 1.74) ----------
   S.sal = {on,eg,st,seit,nxt,tz,zul:[{id,n,a,von,bis}],ev:[{id,d,art,br,net,n,eg,st,tz}],tar,tarAb,jsz}
   Tabelle TVöD-VKA ab 01.05.2026 (öffentlich, ohne Gewähr). Persönliche Werte nur lokal. Nur Anzeige: ändert nie Buchungen, Pläne oder Budgets.
   Einmalig = Prämie, Leistungsentgelt, Jahressonderzahlung, Einmalzahlung (nur Verlauf). Dauerhaft = Höhergruppierung, Stunden (ändern die Basis ab Datum).
   Stufenaufstieg und Zulage laufen automatisch aus „in Stufe seit“ und den Zulagen (fester Betrag). */
const SAL_EG=['15Ü','15','14','13','12','11','10','9c','9b','9a','8','7','6','5','4','3','2Ü','2','1'];
const SAL_T={'15Ü':[0,7149.93,7901.07,8612.70,9087.16,9197.81],'15':[5827.86,6208.96,6634.05,7214.39,7811.37,8204.11],'14':[5298.27,5643.35,6094.01,6594.12,7151.57,7551.78],'13':[4901.11,5279.32,5709.87,6177.31,6727.38,7025.87],'12':[4415.70,4850.91,5359.50,5923.82,6586.00,6900.18],'11':[4269.64,4669.92,5046.03,5454.10,6012.56,6326.77],'10':[4124.53,4438.16,4794.69,5181.37,5611.95,5753.35],'9c':[4010.72,4290.50,4594.76,4922.61,5275.05,5527.70],'9b':[3779.84,4039.01,4203.56,4690.55,4979.11,5313.37],'9a':[3658.61,3877.94,4097.67,4586.77,4697.43,4979.97],'8':[3486.40,3697.29,3843.36,3992.40,4153.50,4230.97],'7':[3294.98,3537.94,3682.69,3828.76,3969.05,4045.24],'6':[3240.30,3440.25,3580.46,3719.22,3855.50,3926.20],'5':[3124.08,3318.04,3449.05,3587.78,3716.70,3783.33],'4':[2994.17,3190.45,3355.14,3457.66,3560.17,3620.20],'3':[2953.13,3164.20,3215.57,3332.99,3421.10,3501.81],'2Ü':[2787.52,3028.30,3116.51,3234.12,3314.92,3433.49],'2':[2767.54,2975.32,3027.12,3101.04,3263.52,3433.49],'1':[0,2534.55,2568.83,2611.69,2651.64,2754.50]};
const SAL_ART=[['Prämie',1],['Leistungsentgelt',1],['Jahressonderzahlung',1],['Einmalzahlung',1],['Höhergruppierung',0],['Stunden',0]];
const salR2=v=>Math.round(v*100)/100;
function salGet(){if(!S.sal)S.sal={on:false,eg:'9b',st:1,seit:'',tz:100,zul:[],ev:[],tar:2.5,tarAb:'2027-04',jsz:1};const s=S.sal;s.zul=s.zul||[];s.ev=s.ev||[];return s}
const salD=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);return m?new Date(+m[1],+m[2]-1,+(m[3]||1),12):null};
const salYrs=(eg,st)=>st<4?st:st==4?4:(/^(2|2Ü|3|4|5|6|7|8)$/.test(eg)?4:5);/* Jahre in Stufe st bis st+1: 1,2,3,4, Stufe 5→6: EG 2–8 vier, ab 9a fünf Jahre */
const salMs=(d)=>new Date(d.getFullYear(),d.getMonth(),1,12);
/* Tariffaktor: Tabelle gilt ab 05/2026; davor zurückgerechnet (+2,8 % 05/2026, +3,0 % 04/2025), danach Annahme je Jahr ab tarAb */
function salF(d){let f=1;const t=salMs(d).getTime();if(t<new Date(2026,4,1).getTime())f/=1.028;if(t<new Date(2025,3,1).getTime())f/=1.03;
  const S0=salGet(),a=salD(S0.tarAb);if(a&&+S0.tar&&t>=salMs(a).getTime()){const mo=(d.getFullYear()-a.getFullYear())*12+d.getMonth()-a.getMonth();f*=Math.pow(1+S0.tar/100,Math.floor(mo/12)+1)}return f}
/* Basis am Tag d: Gruppe, Stufe (mit automatischem Aufstieg zum Monatsersten), Umfang */
function salBase(d){const s=salGet(),nx0=salD(s.nxt),b0=(nx0&&(+s.st||1)<6?new Date(nx0.getFullYear()-salYrs(s.eg,+s.st||1),nx0.getMonth(),1,12):null)||salD(s.seit)||new Date(d.getFullYear(),d.getMonth(),1,12);
  let cur={d:b0,eg:s.eg,st:+s.st||1,tz:+s.tz||100,sd:b0};
  s.ev.filter(e=>(e.art=='Höhergruppierung'||e.art=='Stunden')&&salD(e.d)).sort((a,b)=>a.d<b.d?-1:1).forEach(e=>{const x=salD(e.d);if(x.getTime()>d.getTime())return;
    cur=e.art=='Höhergruppierung'?{d:x,eg:e.eg||cur.eg,st:+e.st||1,tz:cur.tz,sd:x}:Object.assign({},cur,{d:x,tz:+e.tz||cur.tz})});
  let st=cur.st,since=salMs(cur.sd),nx=null;
  while(st<6){const n=new Date(since.getFullYear()+salYrs(cur.eg,st),since.getMonth(),1,12);if(n.getTime()<=d.getTime()){st++;since=n}else{nx={d:n,st:st+1};break}}
  return{eg:cur.eg,st,tz:cur.tz,next:nx}}
function salAt(d){const s=salGet(),B=salBase(d),row=SAL_T[B.eg]||SAL_T['9b'],t=salR2((row[B.st-1]||row[row.length-1]||0)*salF(d)*B.tz/100),k=salMs(d).getTime();
  const z=s.zul.filter(x=>{const v=salD(x.von),b=salD(x.bis);return(!v||salMs(v).getTime()<=k)&&(!b||salMs(b).getTime()>=k)}).reduce((a,x)=>a+(+x.a||0),0);
  return{eg:B.eg,st:B.st,tz:B.tz,next:B.next,tab:t,zul:salR2(z),br:salR2(t+z)}}
const salJszPct=eg=>/^(1|2|2Ü|3|4|5|6|7|8)$/.test(eg)?90:/^(9a|9b|9c|10|11|12)$/.test(eg)?80:60;
/* Gehaltsbuchungen: Einnahmen der Kategorie „Gehalt“, echt (nicht geplant, keine Korrektur) */
/* v729: auch Buchungen mit Zahltag später im Monat zählen sofort (Nutzer ändert die geplante Buchung und der Balken füllt sich) */
const salIn=(s,e)=>S.exp.filter(x=>{const c=cls(x);return c.ein&&x.c=='Gehalt'&&x.t>=s&&x.t<e});
const salMk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
/* v750: Gehalt gehört in den Finanzmonat (Zahltag = Monatsbeginn, z. B. letzter Werktag), nicht in den Kalendermonat: Fenster = Finanzmonat, der die Monatsmitte enthält */
const salW=m=>{const p=periodAt(m.s+14*864e5);return{s:p.s.getTime(),e:p.e.getTime(),k:salMk(p.m)}};
/* Plan-Gehalt des laufenden Monats aus den Wiederkehrenden (nur über planned()), solange noch nichts gebucht ist */
function salPlan(m){m=salW(m);if(m.e<=Date.now())return 0;let a=0;[...new Set((S.rec||[]).filter(r=>r.type=='in'&&!r.paused&&/gehalt/i.test(r.c||r.n||'')).map(r=>r.b))].forEach(b=>[0,1].forEach(o=>planned(b,o,true).forEach(x=>{if(x.dir=='in'&&x.src=='rec'&&/gehalt/i.test(x.n||'')&&x.d.getTime()>=m.s&&x.d.getTime()<m.e)a+=x.a})));return salR2(a)}
const salEv=(s,e)=>salGet().ev.filter(x=>SAL_ART.some(a=>a[0]==x.art&&a[1])&&salD(x.d)&&salD(x.d).getTime()>=s&&salD(x.d).getTime()<e);
/* Typisches Monatsnetto: Median der Gehaltsbuchungen je Monat der letzten 12 Monate (v728). Ein Monat mit > 25 % darüber und ohne erfasste Besonderheit gilt als Einmalzahlung (erkannt), der Überschuss zählt nicht zum regelmäßigen Netto. */
function salMed(){const n=new Date(),L=[];for(let i=0;i<12;i++){const d=new Date(n.getFullYear(),n.getMonth()-i,1);const w=salW({s:d.getTime()}),v=salIn(w.s,w.e).reduce((a,x)=>a+x.a,0);if(v>0)L.push(v)}L.sort((a,b)=>a-b);return L.length?L[Math.floor((L.length-1)/2)]:0}
function salDetect(m,med){m=salW(m);const bk=salIn(m.s,m.e).reduce((a,x)=>a+x.a,0);return med>0&&bk>med*1.25?salR2(bk-med):0}
function salMonth(m,med){m=salW(m);const bk=salIn(m.s,m.e).reduce((a,x)=>a+x.a,0),ev=salEv(m.s,m.e);let one=ev.reduce((a,x)=>a+(+x.net||0),0),auto=ev.some(e=>e.auto);if(med==null)med=salMed();if(!ev.length){one=salDetect(m,med);auto=one>0}
  return{tot:salR2(bk),one:salR2(Math.min(one,bk)),reg:salR2(Math.max(0,bk-one)),ev,auto,plan:bk>0?0:salPlan(m)}}
/* Erkannte Einmalzahlungen werden als Besonderheit angelegt (Begründung folgt von Nutzer) und folgen der Buchung, bis sie bearbeitet oder entfernt werden */
function salSync(){const s=salGet();if(!s.on)return;s.evOff=s.evOff||[];const med=salMed(),n=new Date();let ch=0;
  for(let i=0;i<12;i++){const d=new Date(n.getFullYear(),n.getMonth()-i,1),m=salW({s:d.getTime()}),k=m.k,mine=s.ev.filter(e=>e.mk==k&&e.auto),other=s.ev.some(e=>!e.auto&&SAL_ART.some(a=>a[0]==e.art&&a[1])&&salD(e.d)&&salD(e.d).getTime()>=m.s&&salD(e.d).getTime()<m.e),det=salDetect({s:d.getTime()},med);
    if(other||s.evOff.includes(k)){continue}
    if(det>0&&!mine.length){const L=salIn(m.s,m.e).sort((a,b)=>b.t-a.t);s.ev.push({id:'e'+uid(),d:new Date(L[0].t).toISOString().slice(0,10),art:'Einmalzahlung',net:det,n:'',auto:1,mk:k});ch=1}
    else if(mine.length&&det>0&&Math.abs(mine[0].net-det)>.004){mine[0].net=det;ch=1}
    else if(mine.length&&!(det>0)){s.ev=s.ev.filter(e=>e!==mine[0]);ch=1}}
  if(ch)save()}
/* Nettoquote: regelmäßiges Netto ÷ Tabellen-Brutto der letzten bis zu 6 vollen Monate mit Gehaltsbuchung */
function salQuote(){const n=new Date(),L=[],med=salMed();for(let i=1;i<=6;i++){const d=new Date(n.getFullYear(),n.getMonth()-i,1,12),m=salMonth({s:d.getTime(),e:new Date(d.getFullYear(),d.getMonth()+1,1).getTime()},med);if(m.reg>0)L.push(m.reg/salAt(d).br)}return L.length?L.reduce((a,x)=>a+x,0)/L.length:0}
/* Prognose: Jahre ab heute, Ø Brutto/Monat und Netto/Monat (Nettoquote), Jahressonderzahlung im November brutto, Termine */
function salProg(years){const n=new Date(),q=salQuote(),s=salGet(),Y=[],T=[];
  for(let y=0;y<years;y++){const y0=n.getFullYear()+y;let br=0,k=0,jsz=0;for(let mo=0;mo<12;mo++){const d=new Date(y0,mo,1,12);if(y==0&&d<new Date(n.getFullYear(),n.getMonth(),1))continue;const a=salAt(d);br+=a.br;k++;if(mo==10&&s.jsz)jsz=salR2(a.tab*salJszPct(a.eg)/100)}
    Y.push({y:y0,br:salR2(br/k),net:q?salR2(br/k*q):0,jsz,k})}
  const end=new Date(n.getFullYear()+years,0,1,12);let p=salAt(new Date(n.getFullYear(),n.getMonth(),1,12));
  for(let d=new Date(n.getFullYear(),n.getMonth()+1,1,12);d<end;d=new Date(d.getFullYear(),d.getMonth()+1,1,12)){const a=salAt(d);
    if(a.st!=p.st||a.eg!=p.eg)T.push({d:new Date(d),t:a.eg!=p.eg?'Höhergruppierung E '+a.eg+' Stufe '+a.st:'Stufe '+a.st+' (E '+a.eg+')',br:a.br,old:p.br});
    else if(a.zul!=p.zul)T.push({d:new Date(d),t:'Zulage '+(a.zul>p.zul?'steigt':'endet'),br:a.br,old:p.br});
    else if(Math.abs(a.tab-p.tab)>.01&&d.getMonth()==new Date(salD(s.tarAb)||0).getMonth())T.push({d:new Date(d),t:'Tariferhöhung (Annahme '+String(s.tar).replace('.',',')+' %)',br:a.br,old:p.br});
    p=a}
  return{Y,T,q}}
const salM=d=>d.toLocaleDateString('de-DE',{month:'2-digit',year:'numeric'});
function salCardHtml(ms,lab,detail){const s=salGet();salSync();const hd=`<div class="dch"><i class="c3"></i><b>Gehalt</b><span style="display:flex;gap:14px">${s.on&&!detail?`<button class="link" data-set="sal">Mehr</button>`:''}<button class="link" data-sal="set">Einstellungen</button></span></div>`;
  if(!s.on)return `<div class="dcard">${hd}<div class="mmcard"><div class="srow" style="color:var(--muted);font-size:13px">Verlauf deines Gehalts mit Prognose nach TVöD (VKA): Entgeltgruppe, Stufe, persönliche Zulage und Besonderheiten wie Prämien. Unter „Einstellungen“ einrichten.</div></div></div>`;
  const med=salMed(),M=ms.map(m=>Object.assign({},m,{x:salMonth(m,med)})),vals=M.map(m=>m.x.reg),have=M.filter(m=>m.x.tot>0),one=M.reduce((a,m)=>a+m.x.one,0),reg=have.length?have.reduce((a,m)=>a+m.x.reg,0)/have.length:0;
  const half=Math.floor(M.length/2),A=M.slice(0,half).filter(m=>m.x.reg>0),B=M.slice(half).filter(m=>m.x.reg>0),av=L=>L.length?L.reduce((a,m)=>a+m.x.reg,0)/L.length:0,ch=av(A)>0&&av(B)>0?av(B)/av(A)-1:null;
  const T=(l,v)=>`<div class="dt">${l}<b>${v}</b></div>`,cur=salAt(new Date(now.getFullYear(),now.getMonth(),1,12)),P=salProg(5);
  const tl=i=>{const x=M[i].x;return M[i].ll+(x.one?' ★ gesamt '+eur0(x.tot)+', davon '+(x.auto?'Einmalzahlung (erkannt) ':'Einmalzahlung ')+eur0(x.one):'')+(x.plan?' · geplant (noch nicht gebucht)':'')+(x.tot&&salIn(salW(M[i]).s,salW(M[i]).e).some(b=>b.t>Date.now())?' · gebucht, Zahltag '+new Date(Math.max(...salIn(salW(M[i]).s,salW(M[i]).e).map(b=>b.t))).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}):'')};
  const evs=s.ev.slice().sort((a,b)=>a.d<b.d?1:-1);
  return `<div class="dcard">${hd}<div class="dgrid">${T('Ø netto / Monat',reg?eur0(reg):'–')}${T('Einmalzahlungen',one?eur0(one):'–')}${T('Brutto laut Tabelle',eur0(cur.br))}${ch==null?'':T('Veränderung',(ch>=0?'+':'−')+String(Math.abs(ch*100).toFixed(1)).replace('.',',')+' %')}</div>
   <div class="dgrp">Verlauf netto (regelmäßig)</div><div class="chartbox">${barChart({vals,col:'var(--accent)',labels:lab,ref:reg?{v:reg,label:'Ø '+eur0(reg)}:null,flat:true,h:150,tipLab:tl,tipName:'Regelmäßig',ext:M.map(m=>m.x.one),plan:M.map(m=>m.x.plan)})}</div>
   <div class="dgrp">Entgelt jetzt</div><div class="mmcard"><div class="srow"><div class="srow-h"><span>E ${cur.eg} · Stufe ${cur.st}${cur.tz<100?' · '+cur.tz+' %':''}</span><span></span><b>${eur(cur.tab)}</b></div></div>${cur.zul?`<div class="srow"><div class="srow-h"><span>Persönliche Zulage</span><span></span><b>+ ${eur(cur.zul)}</b></div></div>`:''}${cur.next?`<div class="srow"><div class="srow-h"><span>Nächste Stufe ${cur.next.st}</span><span></span><b>${salM(cur.next.d)}</b></div></div>`:''}</div>
   <div class="dgrp">Prognose ${P.q?'netto':'brutto'} je Monat</div>${barChart({vals:P.Y.map(y=>P.q?y.net:y.br),col:'var(--accent)',labels:P.Y.map((y,i)=>({i,t:String(y.y)})),flat:true,h:130,tipLab:i=>String(P.Y[i].y)+(P.q?' · brutto '+eur0(P.Y[i].br):''),tipName:P.q?'Netto':'Brutto'})}
   ${P.T.length?`<div class="mmcard">${P.T.slice(0,6).map(x=>`<div class="srow"><div class="srow-h"><span>${salM(x.d)} · ${esc(x.t)}</span><span></span><b>${eur0(P.q?x.br*P.q:x.br)}</b></div></div>`).join('')}</div>`:''}
   ${P.q?`<div class="note">Netto = Brutto laut Tabelle × deine Nettoquote (${Math.round(P.q*100)} %, aus dem regelmäßigen Netto der letzten Monate). Dabei zählen Einmalzahlungen nicht mit.${s.jsz&&P.Y[1]&&P.Y[1].jsz?` Jahressonderzahlung im November: etwa ${eur0(P.Y[1].jsz*P.q)} netto (grob, sie wird höher besteuert).`:''}</div>`:`<div class="note">Für das Netto fehlen Gehaltsbuchungen (Kategorie „Gehalt“) der letzten Monate.${s.jsz&&P.Y[0].jsz?` Jahressonderzahlung im November: etwa ${eur0(P.Y[0].jsz)} brutto.`:''}</div>`}
   <div class="note">Tabelle TVöD-VKA ab 05/2026, ohne Gewähr. Tariferhöhung ab ${esc(s.tarAb)}: Annahme ${String(s.tar).replace('.',',')} % je Jahr, änderbar. Nur Anzeige, ändert keine Pläne.</div>
   ${detail?salBkHtml(ms):''}
   <div class="dgrp">Besonderheiten</div>${evs.length?`<div class="mmcard">${evs.map(e=>`<div class="srow" data-sal="edit:${e.id}" style="cursor:pointer"><div class="srow-h"><span>${esc(e.art)} <small style="color:var(--muted)">${esc(String(e.d).split('-').reverse().join('.'))}${e.auto?' · erkannt':''}</small>${SAL_ART.some(a=>a[0]==e.art&&a[1])&&!e.n?'<br><small style="color:var(--warn)">Begründung fehlt</small>':e.n?'<br><small style="color:var(--muted)">'+esc(e.n)+'</small>':''}</span><span></span><b>${e.net?eur0(e.net)+' netto':e.br?eur0(e.br)+' brutto':e.eg?'E '+esc(e.eg)+(e.st?' St. '+e.st:''):e.tz?e.tz+' %':''}</b><button class="link" data-sal="del:${e.id}" aria-label="Entfernen" style="margin-left:8px">✕</button></div></div>`).join('')}</div>`:''}
   <button class="btn soft" data-sal="add" style="margin-top:8px">+ Besonderheit erfassen</button></div>`}
/* v730: gezählte Gehaltsbuchungen der letzten 3 Monate (nur Kategorie „Gehalt“), antippbar */
function salBkHtml(ms){const L=ms.slice(-3).reverse().map(m=>{const w=salW(m),B=salIn(w.s,w.e).sort((a,b)=>a.t-b.t);return B.length?`<div class="dgrp">${esc(m.ll)}</div><div class="mmcard">${B.map(b=>`<div class="srow" data-sal="bk:${b.id}" style="cursor:pointer"><div class="srow-h"><span>${esc(b.n||b.c)} <small style="color:var(--muted)">${new Date(b.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})} · ${esc(b.b||'')}</small></span><span></span><b>${eur(b.a)}</b></div></div>`).join('')}</div>`:''}).join('');
  return L?`<div class="dgrp">Gezählte Buchungen</div><div class="note">Nur Einnahmen der Kategorie „Gehalt“ zählen, andere Einnahmen nicht. Tippen öffnet die Buchung.</div>${L}`:''}
function salView(){const n=new Date(),ms=[];for(let i=11;i>=0;i--){const d=new Date(n.getFullYear(),n.getMonth()-i,1);ms.push({s:d.getTime(),e:new Date(d.getFullYear(),d.getMonth()+1,1).getTime(),l:d.toLocaleDateString('de-DE',{month:'short'}),ll:d.toLocaleDateString('de-DE',{month:'long',year:'numeric'})})}
  while(ms.length>3){const w=salW(ms[0]);if(salIn(w.s,w.e).length)break;ms.shift()}
  const lab=ms.map((m,i)=>({i,t:m.l})).filter((x,i)=>i%2==0||i==ms.length-1);return `${appbar({title:'Gehalt',back:'setBack',noGear:true})}${salCardHtml(ms,lab,true)}`}
function salSheet(h,lab){$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="${lab}"><div class="sheet-h"><button id="slX">Abbrechen</button><b>${lab}</b><button id="slOk" style="font-weight:600">Fertig</button></div><div class="sheet-b">${h}</div></div>`;$('slX').onclick=$('scrim').onclick=()=>{$('sheetRoot').innerHTML=''}}
const salNum=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:0};
function salSetSheet(){const s=salGet(),Z=JSON.parse(JSON.stringify(s.zul)),rd=()=>{if(!$('slEg'))return;s.eg=$('slEg').value;s.st=+$('slSt').value;s.seit=$('slSeit').value;s.nxt=$('slNxt').value;s.tz=Math.min(100,Math.max(1,Math.round(salNum($('slTz').value))||100));s.tar=salNum($('slTar').value);s.tarAb=$('slTarAb').value||s.tarAb;s.jsz=$('slJsz').value=='1'?1:0;Z.forEach((z,i)=>{z.n=$('slZn'+i).value.trim()||'Zulage';z.a=salNum($('slZa'+i).value);z.von=$('slZv'+i).value;z.bis=$('slZb'+i).value})};
  const draw=()=>{salSheet(`<div class="group"><div class="cell plain"><label for="slEg">Entgeltgruppe (TVöD-VKA)</label><select id="slEg">${SAL_EG.map(g=>`<option ${g==s.eg?'selected':''}>${g}</option>`).join('')}</select></div>
   <div class="cell plain"><label for="slSt">Stufe</label><select id="slSt">${[1,2,3,4,5,6].map(i=>`<option ${i==s.st?'selected':''}>${i}</option>`).join('')}</select></div>
   <div class="cell plain"><label for="slSeit">In dieser Stufe seit</label><input id="slSeit" type="date" value="${esc(s.seit||'')}"></div>
   <div class="cell plain"><label for="slNxt">Nächster Stufensprung (Datum)</label><input id="slNxt" type="date" value="${esc(s.nxt||'')}"></div>
   <div class="cell plain"><label for="slTz">Umfang in %</label><input id="slTz" inputmode="numeric" value="${s.tz}" style="text-align:right"></div></div>
   <div class="sh" style="margin-top:12px">Persönliche Zulagen (fester Betrag, brutto)</div><div class="group">${Z.map((z,i)=>`<div class="cell plain" style="display:block"><div class="cell plain"><label for="slZn${i}">Name</label><input id="slZn${i}" value="${esc(z.n||'')}" style="text-align:right"></div><div class="cell plain"><label for="slZa${i}">Betrag im Monat (€)</label><input id="slZa${i}" inputmode="decimal" value="${z.a?String(z.a).replace('.',','):''}" style="text-align:right"></div><div class="cell plain"><label for="slZv${i}">Ab</label><input id="slZv${i}" type="date" value="${esc(z.von||'')}"></div><div class="cell plain"><label for="slZb${i}">Bis (leer = unbefristet)</label><input id="slZb${i}" type="date" value="${esc(z.bis||'')}"></div><button class="link" data-sldel="${i}" style="margin:4px 14px 8px">Zulage entfernen</button></div>`).join('')}</div>
   <button class="btn soft" id="slAddZ" style="margin:4px 0 10px">+ Zulage hinzufügen</button>
   <div class="sh">Prognose</div><div class="group"><div class="cell plain"><label for="slTar">Tariferhöhung je Jahr (%)</label><input id="slTar" inputmode="decimal" value="${String(s.tar).replace('.',',')}" style="text-align:right"></div><div class="cell plain"><label for="slTarAb">Erste Erhöhung ab</label><input id="slTarAb" type="month" value="${esc(s.tarAb)}"></div><div class="cell plain"><label for="slJsz">Jahressonderzahlung (November)</label><select id="slJsz"><option value="1" ${s.jsz?'selected':''}>Ja</option><option value="0" ${s.jsz?'':'selected'}>Nein</option></select></div></div>
   <div class="note">Gibst du den nächsten Stufensprung an, gilt er statt „in dieser Stufe seit“. Stufenaufstieg sonst zum Monatsersten nach 1, 2, 3, 4 und 4 bzw. 5 Jahren (§ 16 TVöD). Bis 04/2027 gilt die Tabelle (+2,8 % seit 05/2026), danach deine Annahme. Alle Werte bleiben auf diesem Gerät.</div>`,'Gehalt');
   $('slEg').onchange=$('slSt').onchange=$('slSeit').onchange=null;
   $('slAddZ').onclick=()=>{rd();Z.push({id:'z'+uid(),n:'Zulage',a:0,von:'',bis:''});draw()};
   document.querySelectorAll('[data-sldel]').forEach(b=>b.onclick=()=>{rd();Z.splice(+b.dataset.sldel,1);draw()});
   $('slOk').onclick=()=>{rd();s.zul=Z.filter(z=>z.a>0);s.on=true;save();$('sheetRoot').innerHTML='';render();toast('Gespeichert.')}};
  draw()}
function salAddSheet(ex){const s=salGet(),td=new Date().toISOString().slice(0,10);
  salSheet(`<div class="group"><div class="cell plain"><label for="saArt">Art</label><select id="saArt">${SAL_ART.map(a=>`<option ${ex&&ex.art==a[0]?'selected':''}>${a[0]}</option>`).join('')}</select></div>
   <div class="cell plain"><label for="saD">Datum</label><input id="saD" type="date" value="${esc(ex?ex.d:td)}"></div>
   <div id="saOne"><div class="cell plain"><label for="saBr">Brutto (€)</label><input id="saBr" inputmode="decimal" value="${ex&&ex.br?String(ex.br).replace('.',','):''}" style="text-align:right"></div><div class="cell plain"><label for="saNet">Netto (€)</label><input id="saNet" inputmode="decimal" value="${ex&&ex.net?String(ex.net).replace('.',','):''}" style="text-align:right"></div></div>
   <div id="saHg" hidden><div class="cell plain"><label for="saEg">Neue Entgeltgruppe</label><select id="saEg">${SAL_EG.map(g=>`<option ${g==s.eg?'selected':''}>${g}</option>`).join('')}</select></div><div class="cell plain"><label for="saSt">Neue Stufe</label><select id="saSt">${[1,2,3,4,5,6].map(i=>`<option>${i}</option>`).join('')}</select></div></div>
   <div id="saTz" hidden><div class="cell plain"><label for="saTzV">Neuer Umfang in %</label><input id="saTzV" inputmode="numeric" value="${s.tz}" style="text-align:right"></div></div>
   <div class="cell plain"><label for="saN">Begründung</label><input id="saN" value="${esc(ex?ex.n||'':'')}" style="text-align:right" placeholder="z. B. Jahressonderzahlung"></div></div>
   <div class="note">Prämien und andere Einmalzahlungen erscheinen im Verlauf, nie in der Prognose. Höhergruppierung und Stunden ändern die Basis ab dem Datum. Die Zahlung selbst bleibt eine normale Buchung (Kategorie „Gehalt“).</div>`,ex?'Besonderheit bearbeiten':'Besonderheit');
  const sw=()=>{const a=$('saArt').value,one=SAL_ART.find(x=>x[0]==a)[1];$('saOne').hidden=!one;$('saHg').hidden=a!='Höhergruppierung';$('saTz').hidden=a!='Stunden'};$('saArt').onchange=sw;sw();
  $('slOk').onclick=()=>{const a=$('saArt').value,e={id:ex?ex.id:'e'+uid(),d:$('saD').value||td,art:a,n:$('saN').value.trim()};if(ex&&ex.mk)e.mk=ex.mk;if(SAL_ART.find(x=>x[0]==a)[1]){e.br=salNum($('saBr').value);e.net=salNum($('saNet').value);if(!e.br&&!e.net){toast('Betrag fehlt.');return}}
    else if(a=='Höhergruppierung'){e.eg=$('saEg').value;e.st=+$('saSt').value}else{e.tz=Math.min(100,Math.max(1,Math.round(salNum($('saTzV').value))||100))}
    if(ex)s.ev=s.ev.filter(x=>x.id!=ex.id);s.ev.push(e);s.on=true;save();$('sheetRoot').innerHTML='';render();toast('Besonderheit gespeichert.')}}
document.addEventListener('click',ev=>{const a=ev.target.closest&&ev.target.closest('[data-act="salSet"]');if(a){salSetSheet();return}const b=ev.target.closest&&ev.target.closest('[data-sal]');if(!b)return;const k=b.dataset.sal;
  if(k=='set'){salSetSheet();return}if(k=='add'){salAddSheet();return}if(k.startsWith('bk:')){const x=S.exp.find(e=>e.id==k.slice(3));if(x)openSheet(x);return}if(k.startsWith('edit:')){if(ev.target.closest('[data-sal^="del:"]'))return;const x=salGet().ev.find(e=>e.id==k.slice(5));if(x)salAddSheet(x);return}
  if(k.startsWith('del:')){const s=salGet(),i=s.ev.findIndex(e=>e.id==k.slice(4));if(i<0)return;const old=s.ev.splice(i,1)[0];if(old.mk){s.evOff=s.evOff||[];s.evOff.push(old.mk)}save();render();tell('Besonderheit entfernt.',()=>{s.ev.push(old);if(old.mk)s.evOff=(s.evOff||[]).filter(k=>k!=old.mk);save();render()})}});
