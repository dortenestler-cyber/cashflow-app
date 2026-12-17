/* ---------- Urban Sports Club: lohnt sich die Mitgliedschaft? (v692) ----------
   S.usc = {on,fee,sp:[{id,n,kw,lim,single,month}],vis:[{id,d,sp,st,open?}]}.
   Besuche sind keine Buchungen (nicht in cls()/planned()), liegen nur lokal. Nutzer pflegt Beitrag, Limits, Einzel-/Monatspreis selbst. */
const USC_DEF=()=>({on:false,fee:59,sp:[{id:'s1',n:'Bouldern',kw:'bouldern, boulder, steinbock',lim:8,single:14.9,month:75},{id:'s2',n:'Fitness',kw:'fitness, fair fitness',lim:31,single:0,month:12.99}],vis:[]});
function uscGet(){if(!S.usc||!S.usc.sp)S.usc=USC_DEF();S.usc.vis=S.usc.vis||[];return S.usc}
const uscR2=v=>Math.round(v*100)/100;
/* Kosten der Alternative bei n Besuchen: Einzelpreis × n, gedeckelt durch Monatskarte (je was es gibt) */
function uscAlt(sp,n){if(n<=0)return 0;const a=[];if(sp.single>0)a.push(sp.single*n);if(sp.month>0)a.push(sp.month);return a.length?Math.min(...a):0}
function uscMonth(off){const d=new Date(now.getFullYear(),now.getMonth()+(off||0),1);return{k:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),label:d.toLocaleDateString('de-DE',{month:'long',year:'numeric'})}}
function uscVisits(off,open){const k=uscMonth(off).k;return uscGet().vis.filter(v=>!!v.open==!!open&&String(v.d).startsWith(k))}
/* Rechnung für einen Monat (off 0 = aktuell, -1 = Vormonat …). Besuche über dem Limit zählen nicht in den Wert (Zusatz). */
function uscCalc(off){const U=uscGet(),vs=uscVisits(off,false);if(!vs.length)return null;
  const rows=U.sp.map(sp=>{const c=vs.filter(v=>v.sp==sp.id).length,lim=sp.lim>0?sp.lim:999,n=Math.min(c,lim);return{sp,c,n,extra:Math.max(0,c-lim),alt:uscR2(uscAlt(sp,n))}});
  const V=uscR2(rows.reduce((a,r)=>a+r.alt,0)),N=rows.reduce((a,r)=>a+r.n,0),fee=+U.fee||0;
  rows.forEach(r=>{r.share=V>0?uscR2(fee*r.alt/V):0;r.pvW=r.n?uscR2(r.share/r.n):0;r.pvB=N?uscR2(fee/N):0});
  const saving=uscR2(V-fee),tips=[];
  rows.forEach(r=>{const sp=r.sp;if(!(sp.single>0))return;
    const others=rows.filter(x=>x!==r).reduce((a,x)=>a+x.alt,0),lim=sp.lim>0?sp.lim:999;let be=0;for(let n=1;n<=lim;n++)if(uscAlt(sp,n)+others>=fee){be=n;break}
    if(be)tips.push(`Der Club lohnt sich ab ${be} Besuchen ${sp.n}, du bist bei ${r.c}.`);
    if(sp.month>0){const k=Math.ceil(sp.month/sp.single);if(k<lim&&r.c>k)tips.push(`Ab Besuch ${k} ${sp.n} deckelt die Monatskarte: Besuche darüber bringen keinen weiteren Wert.`)}
    if(r.extra>0){const club=fee+rows.reduce((a,x)=>a+x.extra*(x.sp.single||0),0),direct=rows.reduce((a,x)=>a+uscAlt(x.sp,x.c),0);if(club>direct)tips.push(`Über dem Limit von ${lim}: Club plus Zusatzbesuche (${eur(club)}) ist teurer als direkt (${eur(direct)}).`)}});
  rows.forEach(r=>{if(r.c>0&&r.sp.lim>0&&r.c<r.sp.lim&&!r.sp.single&&r.sp.month>0&&rows.every(x=>x===r||!x.c))tips.push(`Nur ${r.sp.n}: direkt kostet es ${eur(r.sp.month)}, im Club ${eur(fee)}.`)});
  return{rows,V,N,fee,saving,tips,label:uscMonth(off).label}}
function uscAltTxt(r){const sp=r.sp;if(sp.single>0&&(!(sp.month>0)||sp.single*r.n<=sp.month))return r.n+' × '+eur(sp.single);return (sp.single>0?'Monatskarte ':'Direktvertrag ')+eur(sp.month)+(sp.single>0?' ('+r.n+' × '+eur(sp.single)+' = '+eur(sp.single*r.n)+')':'')}
/* v698: Fazit über den Verlauf (6 Monate bis off, laufender Monat zählt nicht mit) – reine Rechnung, kein KI-Aufruf */
function uscFazit(off,len){const U=uscGet(),M=[];for(let o=off-(len||6)+1;o<=off;o++){if(o==0)continue;const C=uscCalc(o);if(C)M.push({o,C,lab:new Date(now.getFullYear(),now.getMonth()+o,1).toLocaleDateString('de-DE',{month:'long'})})}
  if(!M.length)return null;const n=M.length,sum=uscR2(M.reduce((a,m)=>a+m.C.saving,0)),win=M.filter(m=>m.C.saving>=0).length,avg=uscR2(sum/n),L=[];
  L.push(`Über ${n} ${n==1?'Monat':'Monate'}: Ersparnis ${sum>=0?'+':'−'}${eur(Math.abs(sum))} (Ø ${avg>=0?'+':'−'}${eur(Math.abs(avg))} im Monat). In ${win} von ${n} Monaten hat sich der Club gelohnt.`);
  const per=U.sp.map((sp,j)=>({sp,a:Math.round(M.reduce((a,m)=>a+((m.C.rows[j]||{}).c||0),0)/n*10)/10})).filter(x=>x.a>0);
  if(per.length)L.push('Im Schnitt '+per.map(x=>`${x.sp.n} ${String(x.a).replace('.',',')}${x.sp.lim>0?' von '+x.sp.lim:''}`).join(', ')+' Besuche im Monat.');
  const worst=M.reduce((a,m)=>m.C.saving<a.C.saving?m:a,M[0]),best=M.reduce((a,m)=>m.C.saving>a.C.saving?m:a,M[0]);
  if(n>1&&worst.C.saving<0){const r=worst.C.rows.filter(x=>x.c).map(x=>x.sp.n+' '+x.c).join(', ');L.push(`Schwächster Monat: ${worst.lab} (${eur(worst.C.saving)}, ${r||'kaum Besuche'}).`)}
  if(n>=4){const h=Math.floor(n/2),t=a=>a.reduce((x,m)=>x+m.C.N,0)/a.length,a1=t(M.slice(0,h)),a2=t(M.slice(-h));if(Math.abs(a2-a1)>=1)L.push(`Tendenz: ${a2>a1?'mehr':'weniger'} Besuche als in den Monaten davor (Ø ${String(Math.round(a1*10)/10).replace('.',',')} → ${String(Math.round(a2*10)/10).replace('.',',')}).`)}
  const amp=sum>=0&&win>=n/2?'g':sum>=0?'y':'r',verd=amp=='g'?'Behalten: Der Club rechnet sich.':amp=='y'?'Knapp: Insgesamt im Plus, aber in mehreren Monaten nicht. Regelmäßiger hingehen oder Stufe prüfen.':'Lohnt sich derzeit nicht. Kündigung oder eine kleinere Stufe prüfen.';
  if(off==0)L.push('Der laufende Monat zählt erst am Monatsende mit.');
  return{amp,verd,L,sum,win,n}}
function uscDup(id,d,st){return uscGet().vis.some(v=>v.sp==id&&v.d==d&&String(v.st||'').toLowerCase()==String(st||'').toLowerCase())}
function uscAdd(spId,st,d,open){if(uscDup(spId,d,st))return false;uscGet().vis.push({id:uid(),d,sp:spId,st:String(st||'').trim(),...(open?{open:true}:{})});return true}
/* Sportart aus Text finden (Stichwörter je Sportart) */
function uscFind(txt){const l=String(txt).toLowerCase();return uscGet().sp.find(sp=>String(sp.kw||sp.n).split(',').some(k=>{k=k.trim().toLowerCase();return k&&l.includes(k)}))||null}
/* Kurzbefehl/Siri: „Training Bouldern Steinbock Nürnberg“ → offener Besuch zum Bestätigen */
function uscSiri(v){const U=uscGet(),sp=uscFind(v);if(!sp)return{ok:false,why:'Sportart nicht erkannt'};
  let st=String(v).replace(/^(training|besuch|check-?in)\s*/i,'');String(sp.kw||sp.n).split(',').map(x=>x.trim()).filter(Boolean).sort((a,b)=>b.length-a.length).forEach(k=>{if(st.toLowerCase().startsWith(k.toLowerCase()))st=st.slice(k.length)});
  st=st.replace(/^[\s·,:-]+/,'').trim();if(!U.on)U.on=true;
  return uscAdd(sp.id,st,today(),true)?{ok:true,lab:'Besuch '+sp.n+(st?' · '+st:'')+' (bitte bestätigen)'}:{ok:true,lab:'Besuch schon erfasst'}}
/* v699: Auswertung im Rückblick › Verlauf (analog Laden): Karte uscVerlaufHtml, Seite „Monate“ (setView 'usc') mit Monatsdetail uscMonthHtml */
function uscOpenHtml(){const U=uscGet(),op=U.vis.filter(v=>v.open);if(!op.length)return'';return `<div class="dgrp">Offen</div><div class="mmcard">${op.map(v=>{const sp=U.sp.find(s=>s.id==v.sp);return `<div class="srow"><div class="srow-h"><span>${esc(sp?sp.n:'?')} <small style="color:var(--muted)">${esc(v.st||'')} · ${v.d==today()?'heute':new Date(v.d+'T12:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</small></span><span></span><span style="display:flex;gap:6px"><button class="chip on" data-usc="ok:${v.id}">Passt</button><button class="chip" data-usc="no:${v.id}" aria-label="Verwerfen">✕</button></span></div></div>`}).join('')}</div>`}
function uscMonthHtml(off){const U=uscGet(),C=uscCalc(off),m=uscMonth(off);if(!C)return `<div class="note">${esc(m.label)}: keine Besuche erfasst.</div>`;
  const byV=USC_VIEW=='B',ok=C.saving>=0,cur=off==0,amp=ok?'g':cur?'y':'r';
  const rows=C.rows.filter(r=>r.c>0).map(r=>{const lim=r.sp.lim>0?r.sp.lim:0,pc=lim?Math.min(100,Math.round(r.c/lim*100)):0;
    return `<div class="anaf" style="display:block"><div style="display:flex;justify-content:space-between"><b>${esc(r.sp.n)}</b><span>${r.c}${lim?' von '+lim:''}</span></div>${lim?`<div style="height:6px;border-radius:3px;background:var(--fill);margin:5px 0"><i style="display:block;height:100%;width:${pc}%;border-radius:3px;background:${r.extra>0?'var(--warn)':'var(--accent)'}"></i></div>`:''}
    <span>${byV?'Anteil '+eur(C.fee*r.n/(C.N||1)):'Anteil '+eur(r.share)} · <strong style="color:var(--fg)">${eur(byV?r.pvB:r.pvW)} je Besuch</strong><br>Alternative: ${uscAltTxt(r)}${r.extra>0?`<br>${r.extra} Zusatzbesuch(e) über dem Limit`:''}</span></div>`}).join('');
  const list=uscVisits(off,false).sort((a,b)=>a.d<b.d?1:-1).map(v=>{const sp=U.sp.find(s=>s.id==v.sp);return `<div class="anaf" style="align-items:center"><div style="flex:1"><b>${esc(sp?sp.n:'?')}</b><span>${esc(v.st||'')}</span></div><span>${new Date(v.d+'T12:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span><button class="chip" data-usc="del:${v.id}" aria-label="Besuch löschen">✕</button></div>`}).join('');
  return `<div class="anac"><div class="anah"><i class="ana-dot ana-${amp}"></i><div><b>${ok?(cur?'Club lohnt sich schon':'Club lohnt sich'):(cur?'Club lohnt sich bisher noch nicht':'Club lohnt sich in diesem Monat nicht')}</b><span>${esc(m.label)}${cur?' bis heute':''}: ${ok?'Du sparst '+eur(C.saving)+' gegenüber den Einzelangeboten ('+eur(C.fee)+' statt '+eur(C.V)+').':'Die Einzelangebote kosten '+eur(C.V)+', der Club '+eur(C.fee)+' ('+eur(-C.saving)+' mehr).'}</span></div></div>
   <div class="seg" style="margin:10px 0 4px"><button class="${byV?'':'on'}" data-usc="v:W">Nach Wert</button><button class="${byV?'on':''}" data-usc="v:B">Nach Besuchen</button></div>${rows}
   <div class="anas">Wert der Besuche ${eur(C.V)} · Ersparnis <strong>${C.saving>=0?'+':''}${eur(C.saving)}</strong></div>
   ${C.tips.length?`<div class="anas">Penny</div>${C.tips.map(t=>`<div class="anaf"><i class="ana-y"></i><div><span>${esc(t)}</span></div></div>`).join('')}`:''}
   ${list?`<div class="anas">Besuche (${uscVisits(off,false).length})</div>${list}`:''}</div>`}
const uscOff=t=>{const d=new Date(t);return (d.getFullYear()-now.getFullYear())*12+d.getMonth()-now.getMonth()};
let USC_M='bes';
function uscVerlaufHtml(ms,lab){const U=uscGet(),hd=`<div class="dch"><i class="c2"></i><b>Urban Sports Club</b><span style="display:flex;gap:14px">${U.on&&setView!='usc'?`<button class="link" data-set="usc">Monate</button>`:''}<button class="link" data-usc="set">Einstellungen</button></span></div>`;
  if(!U.on)return `<div class="dcard">${hd}<div class="mmcard"><div class="srow" style="color:var(--muted);font-size:13px">Prüft, ob sich die Mitgliedschaft lohnt: Kosten je Besuch und je Sportart gegen Einzelkarte oder Monatskarte. Unter „Einstellungen“ einrichten.</div></div></div>`;
  const M=ms.map(m=>({o:uscOff(m.s),l:m.l,ll:m.ll})),C=M.map(m=>uscCalc(m.o)),full=C.filter((c,i)=>c&&M[i].o<0),T=(l,v)=>`<div class="dt">${l}<b>${v}</b></div>`;
  const sum=uscR2(full.reduce((a,c)=>a+c.saving,0)),vis=full.reduce((a,c)=>a+c.N,0),fee=full.reduce((a,c)=>a+c.fee,0),nF=full.length;
  const kost=[T('Beitrag',eur0(U.fee)+'/Mon.'),T('Ø je Besuch',vis?eur(fee/vis):'–'),T('Ersparnis',nF?(sum>=0?'+':'−')+eur0(Math.abs(sum)):'–')];
  const nutz=[...U.sp.map((sp,j)=>{const a=nF?Math.round(full.reduce((x,c)=>x+(c.rows[j]?c.rows[j].c:0),0)/nF*10)/10:0;return a?T(esc(sp.n),'Ø '+String(a).replace('.',',')+(sp.lim?`<small style="font-size:11px;color:var(--muted);font-weight:400"> / ${sp.lim}</small>`:'')):''}).filter(Boolean),nF?T('Monate im Plus',full.filter(c=>c.saving>=0).length+' von '+nF):''].filter(Boolean);
  const spR=U.sp.map((sp,j)=>{const c=full.reduce((a,x)=>a+(x.rows[j]?x.rows[j].c:0),0),sh=full.reduce((a,x)=>a+(x.rows[j]?x.rows[j].share:0),0);return{sp,c,pv:c?sh/c:0}}).filter(x=>x.c).sort((a,b)=>a.pv-b.pv);
  const k0=uscMonth(M[0].o).k,st={};U.vis.filter(v=>!v.open&&String(v.d)>=k0).forEach(v=>{const k=v.st||'–';st[k]=st[k]||{n:0,sp:v.sp};st[k].n++});const SR=Object.entries(st).sort((a,b)=>b[1].n-a[1].n);
  const F=uscFazit(0,M.length),MODES=[['bes','Besuche'],['spar','Ersparnis'],['pv','€ je Besuch']];
  return `<div class="dcard">${hd}${uscOpenHtml()}
   ${nF?`<div class="dgrp">Kosten</div><div class="dgrid">${kost.join('')}</div>${nutz.length?`<div class="dgrp">Nutzung</div><div class="dgrid">${nutz.join('')}</div>`:''}`:`<div class="note">Noch kein voller Monat mit Besuchen im Zeitraum.</div>`}
   <div class="dgrp">Verlauf</div><div class="seg" style="margin:0 0 6px">${MODES.map(x=>`<button class="${USC_M==x[0]?'on':''}" data-usc="m:${x[0]}">${x[1]}</button>`).join('')}</div>${uscChart(M,USC_M,lab)}
   ${spR.length?`<div class="dgrp">Sportarten</div><div class="mmcard">${spR.map((x,i)=>`<div class="srow"><div class="srow-h"><span>${i==0&&spR.length>1?'🏆 ':''}${esc(x.sp.n)} <small style="color:var(--muted)">${x.c} Besuche</small></span><span></span><b>${eur(x.pv)} je Besuch</b></div></div>`).join('')}</div>`:''}
   ${SR.length?`<div class="dgrp">Filialen</div><div class="mmcard">${SR.map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)} <small style="color:var(--muted)">${esc((U.sp.find(s=>s.id==v.sp)||{}).n||'')}</small></span><span></span><b>${v.n}×</b></div></div>`).join('')}</div>`:''}
   ${F?`<div class="dgrp">Fazit</div><div class="anaf"><i class="ana-${F.amp}"></i><div><b>${esc(F.verd)}</b><span>${F.L.map(esc).join('<br>')}</span></div></div>`:''}
   <button class="btn soft" data-usc="add" style="margin-top:12px">+ Besuch erfassen</button></div>`}
let USC_MO=null;
/* v700: Detailseite wie Ladeübersicht – Karte über 12 Monate (Jahresverlauf), Jahre im Vergleich, Monat für Monat mit aufklappbarem Detail */
function uscView(){const n=new Date(),ms=[];for(let i=11;i>=0;i--){const d=new Date(n.getFullYear(),n.getMonth()-i,1);ms.push({o:-i,s:d.getTime(),l:d.toLocaleDateString('de-DE',{month:'short'}),ll:d.toLocaleDateString('de-DE',{month:'long',year:'numeric'})})}
  while(ms.length>2&&!uscCalc(ms[0].o))ms.shift();
  const lab=ms.map((m,i)=>({i,t:m.l})).filter((x,i)=>ms.length<=7||i%2==0||i==ms.length-1),U=uscGet();
  const ys={};U.vis.filter(v=>!v.open).forEach(v=>{ys[String(v.d).slice(0,4)]=1});const YR=Object.keys(ys).sort().reverse().map(y=>{let sav=0,N=0,fee=0,k=0;for(let mo=0;mo<12;mo++){const o=(+y-n.getFullYear())*12+mo-n.getMonth();if(o>0)break;const c=uscCalc(o);if(c){N+=c.N;fee+=c.fee;k++;if(o<0)sav+=c.saving}}return{y,N,fee,k,sav:uscR2(sav)}}).filter(x=>x.N);
  const yH=YR.length?`<div class="sec"><div class="sh">Jahre</div><div class="group">${YR.map(x=>`<div class="cell plain"><div class="t"><div>${x.y}</div><div class="s">${x.N} Besuche in ${x.k} ${x.k==1?'Monat':'Monaten'} · ${eur(x.fee/x.N)} je Besuch</div></div><b style="color:${x.sav>=0?'var(--accent)':'var(--bad)'}">${x.sav>=0?'+':''}${eur(x.sav)}</b></div>`).join('')}</div></div>`:'';
  const rows=ms.slice().reverse().map(m=>{const c=uscCalc(m.o);if(!c)return '';const op=USC_MO===m.o;
    return `<button class="cell" data-usc="mo:${m.o}" style="width:100%;text-align:left"><div class="t"><div>${m.ll}</div><div class="s">${c.rows.filter(r=>r.c).map(r=>esc(r.sp.n)+' '+r.c+(r.sp.lim?'/'+r.sp.lim:'')).join(' · ')} · ${eur(c.fee/c.N)} je Besuch</div></div><b style="color:${c.saving>=0?'var(--accent)':'var(--bad)'}">${c.saving>=0?'+':''}${eur(c.saving)}</b></button>${op?`<div class="cell plain" style="display:block">${uscMonthHtml(m.o)}</div>`:''}`}).join('');
  return `${appbar({title:'Urban Sports Club',back:'setBack',noGear:true})}${uscVerlaufHtml(ms,lab)}${yH}${rows?`<div class="sec"><div class="sh">Monat für Monat</div><div class="group">${rows}</div></div><div class="note">Tippen auf einen Monat zeigt die Aufteilung des Beitrags je Sportart und die Besuche.</div>`:''}`}
let USC_VIEW='W';
/* v695: Verlauf 6 Monate – Besuche je Sportart (gestapelt) und Ersparnis je Monat (Wunsch Dodo 17.12.2026) */
const USC_COL=['var(--accent)','var(--warn)','var(--blue)','var(--bad)'];
function uscChart(M0,mode,lab){const U=uscGet(),M=M0.map(m=>{const k=uscMonth(m.o).k,vs=U.vis.filter(v=>!v.open&&String(v.d).startsWith(k)),C=uscCalc(m.o);return{o:m.o,lab:m.l||'',n:U.sp.map(sp=>vs.filter(v=>v.sp==sp.id).length),sav:C?C.saving:null,pv:C&&C.N?C.fee/C.N:null}});
  if(!M.some(m=>m.n.some(x=>x)))return `<div class="note">Noch keine Besuche im Zeitraum.</div>`;
  const W=chWb(),H=140,x0=34,x1=W-6,y0=H-20,yt=10,gw=(x1-x0)/M.length,bw=Math.max(4,gw*.55),step=Math.max(1,Math.ceil(M.length/6)),labT=(m,i)=>i%step==0||i==M.length-1?`<text x="${(x0+i*gw+gw/2).toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="11" style="fill:var(--muted)">${esc(m.lab)}</text>`:'',cur=M[M.length-1].o;
  if(mode=='pv'){const pts=M.map(m=>m.pv),L=(lab||[]);return `<div class="chartbox">${lineChart({n:M.length,series:[{pts,col:'var(--accent)',dot:true,name:'€ je Besuch'}],labels:L,h:130,tips:pts.map((v,i)=>v==null?null:tcHead(M0[i].ll||M[i].lab)+`<span class="tr"><b>${eur(v)}</b> je Besuch</span>`)})}</div>`}
  if(mode=='spar'){const sv=M.map(m=>m.sav),am=Math.max(10,...sv.map(v=>Math.abs(v||0))),top=nice(am*1.1),mid=(y0+yt)/2,sy2=v=>mid-v/top*(mid-yt);let g2=`<line x1="${x0}" x2="${x1}" y1="${mid}" y2="${mid}" stroke="var(--muted)" stroke-width=".8"/>`;
    [top,-top].forEach(v=>{g2+=`<line x1="${x0}" x2="${x1}" y1="${sy2(v).toFixed(1)}" y2="${sy2(v).toFixed(1)}" stroke="var(--sep)" stroke-width=".7"/><text x="${x0-5}" y="${(sy2(v)+3).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--muted)">${v>0?'+':'−'}${kfmt(Math.abs(v))}</text>`});
    M.forEach((m,i)=>{const v=m.sav,x=x0+i*gw+(gw-bw)/2;if(v){const y=Math.min(sy2(v),mid),h=Math.abs(sy2(v)-mid);g2+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="2" fill="${v>=0?'var(--good,var(--accent))':'var(--bad)'}" opacity="${m.o==cur?1:.75}"><title>${esc(m.lab)}: ${v>=0?'+':''}${eur(v)}</title></rect>`;if(M.length<=8)g2+=`<text x="${(x+bw/2).toFixed(1)}" y="${(v>=0?y-3:y+h+10).toFixed(1)}" text-anchor="middle" font-size="10" style="fill:var(--fg)">${v>=0?'+':'−'}${Math.round(Math.abs(v))}</text>`}g2+=labT(m,i)});
    return `<div class="chartbox">${tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Ersparnis gegenüber Einzelangeboten je Monat">${g2}</svg>`,{W,H,xs:M.map((_,i)=>x0+i*gw+gw/2),bw:bw+2,y0,y1:yt,tips:M.map((m,i)=>tcHead(esc(M0[i].ll||m.lab))+(m.sav==null?'<span class="tr">keine Auswertung</span>':tcRow('Ersparnis',(m.sav>=0?'+':'−')+eur(Math.abs(m.sav)),m.sav>=0?'var(--good,var(--accent))':'var(--bad)')))})}</div>`}
  const mx=nice(Math.max(4,...M.map(m=>m.n.reduce((a,b)=>a+b,0)))*1.08),sy=v=>y0-v/mx*(y0-yt);let g='';
  [0,.5,1].forEach(f=>{const v=mx*f;g+=`<line x1="${x0}" x2="${x1}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="var(--sep)" stroke-width=".7"/><text x="${x0-5}" y="${(sy(v)+3).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--muted)">${Math.round(v)}</text>`});
  M.forEach((m,i)=>{let acc=0;const x=x0+i*gw+(gw-bw)/2;m.n.forEach((c,j)=>{if(!c)return;g+=`<rect x="${x.toFixed(1)}" y="${sy(acc+c).toFixed(1)}" width="${bw.toFixed(1)}" height="${(sy(acc)-sy(acc+c)).toFixed(1)}" fill="${USC_COL[j%4]}" opacity="${m.o==cur?1:.75}"><title>${esc(m.lab)} · ${esc(U.sp[j].n)}: ${c}</title></rect>`;acc+=c});if(acc&&M.length<=8)g+=`<text x="${(x+bw/2).toFixed(1)}" y="${(sy(acc)-3).toFixed(1)}" text-anchor="middle" font-size="10" style="fill:var(--fg)">${acc}</text>`;g+=labT(m,i)});
  const leg=U.sp.map((sp,j)=>`<span style="display:inline-flex;align-items:center;gap:4px;margin-right:12px"><i style="width:9px;height:9px;border-radius:2px;background:${USC_COL[j%4]};display:inline-block"></i>${esc(sp.n)}</span>`).join('');
  return `<div class="chartbox">${tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Besuche je Monat nach Sportart">${g}</svg>`,{W,H,xs:M.map((_,i)=>x0+i*gw+gw/2),bw:bw+2,y0,y1:yt,tips:M.map((m,i)=>tcHead(esc(M0[i].ll||m.lab))+(m.n.some(x=>x)?U.sp.map((sp,j)=>m.n[j]?tcRow(sp.n,m.n[j]+'×',USC_COL[j%4]):'').join('')+(m.n.filter(x=>x).length>1?tcRow('Gesamt',m.n.reduce((a,b)=>a+b,0)+'×',''):''):'<span class="tr">keine Besuche</span>'))})}</div><div class="s" style="font-size:11.5px;color:var(--muted);margin:2px 0 6px">${leg}</div>`}
function uscSheet(h,lab){$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="${lab}"><div class="sheet-h"><button id="ucX">Abbrechen</button><b>${lab}</b><button id="ucOk" style="font-weight:600">Fertig</button></div><div class="sheet-b">${h}</div></div>`;$('scrim').onclick=$('ucX').onclick=()=>{$('sheetRoot').innerHTML=''}}
/* v696: Filialen je Sportart = in Einstellungen angelegte (sp.st) + bisher besuchte, für das Dropdown */
function uscStudios(spId){const U=uscGet(),sp=U.sp.find(x=>x.id==spId),L=[...((sp&&sp.st)||[]),...U.vis.filter(v=>v.sp==spId&&v.st).sort((a,b)=>a.d<b.d?1:-1).map(v=>v.st)],seen=new Set();return L.map(x=>String(x).trim()).filter(x=>x&&!seen.has(x.toLowerCase())&&seen.add(x.toLowerCase()))}
function uscStOpts(spId){const L=uscStudios(spId);return L.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')+`<option value="__neu">${L.length?'Neue Filiale …':'Filiale eingeben …'}</option>`}
function uscAddSheet(){const U=uscGet();uscSheet(`<div class="group"><div class="cell plain"><label for="ucSp">Sportart</label><select id="ucSp">${U.sp.map(s=>`<option value="${s.id}">${esc(s.n)}</option>`).join('')}</select></div><div class="cell plain"><label for="ucSel">Studio / Filiale</label><select id="ucSel">${uscStOpts(U.sp[0].id)}</select></div><div class="cell plain" id="ucNewC" style="display:none"><label for="ucSt">Neue Filiale</label><input id="ucSt" placeholder="z. B. Steinbock Fürth" style="text-align:right"></div><div class="cell plain"><label for="ucD">Datum</label><input id="ucD" type="date" value="${today()}" max="${today()}"></div></div>`,'Besuch erfassen');
  const syncSel=()=>{const nw=$('ucSel').value=='__neu';$('ucNewC').style.display=nw?'':'none';if(nw)$('ucSt').focus()};$('ucSp').onchange=()=>{$('ucSel').innerHTML=uscStOpts($('ucSp').value);syncSel()};$('ucSel').onchange=syncSel;syncSel();
  $('ucOk').onclick=()=>{const sp=$('ucSp').value,d=$('ucD').value||today(),st=$('ucSel').value=='__neu'?$('ucSt').value.trim():$('ucSel').value;if($('ucSel').value=='__neu'&&st){const o=U.sp.find(x=>x.id==sp);if(o){o.st=o.st||[];if(!o.st.some(x=>x.toLowerCase()==st.toLowerCase()))o.st.push(st)}}if(!uscAdd(sp,st,d,false))toast('Besuch war schon erfasst.');else{U.on=true;save();toast('Besuch gespeichert.')}$('sheetRoot').innerHTML='';render()}}
/* v697: Einstellungen mit Entwurf – Sportarten anlegen, umbenennen, entfernen (nur ohne Besuche); Filialen je Sportart */
function uscSetSheet(){const U=uscGet(),num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:0},cnt=id=>U.vis.filter(v=>v.sp==id).length;
  let fee=U.fee;const D=JSON.parse(JSON.stringify(U.sp));
  const read=()=>{if(!$('ucFee'))return;fee=num($('ucFee').value);D.forEach((s,i)=>{s.n=$('ucN'+i).value.trim()||s.n;s.kw=$('ucK'+i).value.trim()||s.n;s.st=$('ucF'+i).value.split(',').map(x=>x.trim()).filter(Boolean);s.lim=Math.round(num($('ucL'+i).value));s.single=num($('ucE'+i).value);s.month=num($('ucM'+i).value)})};
  const draw=()=>{uscSheet(`<div class="group"><div class="cell plain"><label for="ucFee">Beitrag im Monat (€)</label><input id="ucFee" inputmode="decimal" value="${String(fee).replace('.',',')}" style="text-align:right"></div></div>${D.map((s,i)=>`<div class="sec"><div class="sh"><span>${esc(s.n)}</span>${D.length>1?`<button class="link" data-ucdel="${i}" style="color:var(--bad);font-size:13px">Entfernen</button>`:''}</div><div class="group">
   <div class="cell plain"><label for="ucN${i}">Sportart</label><input id="ucN${i}" value="${esc(s.n)}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucF${i}">Filialen (Komma)</label><input id="ucF${i}" value="${esc((s.st||[]).join(', '))}" placeholder="z. B. Nord, Süd" style="text-align:right"></div>
   <div class="cell plain"><label for="ucK${i}">Stichwörter (Komma)</label><input id="ucK${i}" value="${esc(s.kw||'')}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucL${i}">Limit im Monat</label><input id="ucL${i}" inputmode="numeric" value="${s.lim||''}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucE${i}">Einzelpreis (€)</label><input id="ucE${i}" inputmode="decimal" value="${s.single?String(s.single).replace('.',','):''}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucM${i}">Monatskarte (€)</label><input id="ucM${i}" inputmode="decimal" value="${s.month?String(s.month).replace('.',','):''}" style="text-align:right"></div></div></div>`).join('')}
   <button class="btn soft" id="ucAddSp" style="margin:4px 0 10px">+ Sportart hinzufügen</button>
   <div class="note">Alternative je Sportart = günstiger aus Einzelpreis × Besuche und Monatskarte (oder Direktvertrag: nur Monatskarte eintragen). Die Stichwörter ordnen Kurzbefehl-Besuche (z. B. „Training Bouldern Steinbock“) der Sportart zu. Entfernen geht nur bei Sportarten ohne Besuche.</div>`,'Urban Sports Club');
   $('ucAddSp').onclick=()=>{read();D.push({id:'s'+uid(),n:'Neue Sportart',kw:'',st:[],lim:0,single:0,month:0});draw();const i=D.length-1;setTimeout(()=>{const el=$('ucN'+i);if(el){el.scrollIntoView({block:'center'});el.select()}},50)};
   document.querySelectorAll('[data-ucdel]').forEach(b=>b.onclick=()=>{read();const i=+b.dataset.ucdel,n=cnt(D[i].id);if(n){toast(D[i].n+' hat '+n+' Besuche und bleibt. Besuche zuerst löschen.');return}D.splice(i,1);draw()});
   $('ucOk').onclick=()=>{read();U.fee=fee;D.forEach(s=>{if(!s.kw)s.kw=s.n});U.sp=D;U.on=true;save();$('sheetRoot').innerHTML='';render();toast('Gespeichert.')}};
  draw()}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-usc]');if(!b)return;const k=b.dataset.usc,U=uscGet(),[a,id]=k.split(':');
  if(a=='v'){USC_VIEW=id;render();return}if(a=='m'){USC_M=id;render();return}if(a=='mo'){USC_MO=USC_MO===+id?null:+id;render();return}if(a=='add'){uscAddSheet();return}if(a=='set'){uscSetSheet();return}
  const ix=U.vis.findIndex(v=>v.id==id);if(ix<0)return;
  if(a=='ok'){delete U.vis[ix].open;save();render();toast('Besuch bestätigt.')}
  else{const old=U.vis[ix];U.vis.splice(ix,1);save();render();tell('Besuch entfernt.',()=>{U.vis.push(old);save();render()})}});
