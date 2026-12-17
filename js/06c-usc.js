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
function uscSaving3(){let s=0,n=0;for(let o=-1;o>=-3;o--){const c=uscCalc(o);if(c){s+=c.saving;n++}}return n?{s:uscR2(s),n}:null}
function uscDup(id,d,st){return uscGet().vis.some(v=>v.sp==id&&v.d==d&&String(v.st||'').toLowerCase()==String(st||'').toLowerCase())}
function uscAdd(spId,st,d,open){if(uscDup(spId,d,st))return false;uscGet().vis.push({id:uid(),d,sp:spId,st:String(st||'').trim(),...(open?{open:true}:{})});return true}
/* Sportart aus Text finden (Stichwörter je Sportart) */
function uscFind(txt){const l=String(txt).toLowerCase();return uscGet().sp.find(sp=>String(sp.kw||sp.n).split(',').some(k=>{k=k.trim().toLowerCase();return k&&l.includes(k)}))||null}
/* Kurzbefehl/Siri: „Training Bouldern Steinbock Nürnberg“ → offener Besuch zum Bestätigen */
function uscSiri(v){const U=uscGet(),sp=uscFind(v);if(!sp)return{ok:false,why:'Sportart nicht erkannt'};
  let st=String(v).replace(/^(training|besuch|check-?in)\s*/i,'');String(sp.kw||sp.n).split(',').map(x=>x.trim()).filter(Boolean).sort((a,b)=>b.length-a.length).forEach(k=>{if(st.toLowerCase().startsWith(k.toLowerCase()))st=st.slice(k.length)});
  st=st.replace(/^[\s·,:-]+/,'').trim();if(!U.on)U.on=true;
  return uscAdd(sp.id,st,today(),true)?{ok:true,lab:'Besuch '+sp.n+(st?' · '+st:'')+' (bitte bestätigen)'}:{ok:true,lab:'Besuch schon erfasst'}}
function uscCardHtml(off){const U=uscGet();
  if(!U.on)return `<div class="sec"><div class="sh">Urban Sports Club</div><div class="mmcard"><div class="s" style="font-size:13px;line-height:1.4">Prüft, ob sich die Mitgliedschaft lohnt: Kosten je Besuch und je Sportart gegen Einzelkarte oder Monatskarte.</div><button class="btn soft" data-usc="set" style="margin-top:10px">Einrichten</button></div></div>`;
  const C=uscCalc(off),op=off==0?(U.vis||[]).filter(v=>v.open):[],m=uscMonth(off),S3=uscSaving3();
  const opH=op.length?`<div class="anas">Offene Besuche</div>${op.map(v=>{const sp=U.sp.find(s=>s.id==v.sp);return `<div class="anaf" style="align-items:center"><div style="flex:1"><b>${esc(sp?sp.n:'?')}</b><span>${esc(v.st||'')} · ${new Date(v.d+'T12:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span></div><button class="chip on" data-usc="ok:${v.id}">Passt</button><button class="chip" data-usc="no:${v.id}" aria-label="Verwerfen">✕</button></div>`}).join('')}`:'';
  const head=`<div class="sh"><span>Urban Sports Club · ${eur0(U.fee)}</span></div>`;
  if(!C)return `<div class="sec">${head}<div class="mmcard"><div class="s" style="font-size:13px">${esc(m.label)}: noch keine Besuche erfasst.</div>${opH}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn soft" data-usc="add">+ Besuch</button>${aiOn()?`<label class="btn soft" for="uscShotIn" style="margin:0;text-align:center;box-sizing:border-box">Screenshots</label>`:''}<button class="btn soft" data-usc="set">Einstellungen</button></div><input id="uscShotIn" type="file" accept="image/*" multiple hidden></div></div>`;
  const byV=USC_VIEW=='B',ok=C.saving>=0,cur=off==0,amp=ok?'g':cur?'y':'r';
  const rows=C.rows.filter(r=>r.c>0).map(r=>{const lim=r.sp.lim>0?r.sp.lim:0,pc=lim?Math.min(100,Math.round(r.c/lim*100)):0;
    return `<div class="anaf" style="display:block"><div style="display:flex;justify-content:space-between"><b>${esc(r.sp.n)}</b><span>${r.c}${lim?' von '+lim:''}</span></div>${lim?`<div style="height:6px;border-radius:3px;background:var(--fill);margin:5px 0"><i style="display:block;height:100%;width:${pc}%;border-radius:3px;background:${r.extra>0?'var(--warn)':'var(--accent)'}"></i></div>`:''}
    <span>${byV?'Anteil '+eur(C.fee*r.n/(C.N||1)):'Anteil '+eur(r.share)} · <strong style="color:var(--fg)">${eur(byV?r.pvB:r.pvW)} je Besuch</strong><br>Alternative: ${uscAltTxt(r)}${r.extra>0?`<br>${r.extra} Zusatzbesuch(e) über dem Limit`:''}</span></div>`}).join('');
  const list=uscVisits(off,false).sort((a,b)=>a.d<b.d?1:-1).map(v=>{const sp=U.sp.find(s=>s.id==v.sp);return `<div class="anaf" style="align-items:center"><div style="flex:1"><b>${esc(sp?sp.n:'?')}</b><span>${esc(v.st||'')}</span></div><span>${new Date(v.d+'T12:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span><button class="chip" data-usc="del:${v.id}" aria-label="Besuch löschen">✕</button></div>`}).join('');
  return `<div class="sec">${head}<div class="mmcard anac"><div class="anah"><i class="ana-dot ana-${amp}"></i><div><b>${ok?(cur?'Club lohnt sich schon':'Club lohnt sich'):(cur?'Club lohnt sich bisher noch nicht':'Club lohnt sich in diesem Monat nicht')}</b><span>${esc(m.label)}${cur?' bis heute':''}: ${ok?'Du sparst '+eur(C.saving)+' gegenüber den Einzelangeboten ('+eur(C.fee)+' statt '+eur(C.V)+').':'Die Einzelangebote kosten '+eur(C.V)+', der Club '+eur(C.fee)+' ('+eur(-C.saving)+' mehr).'}</span></div></div>
   <div class="seg" style="margin:10px 0 4px"><button class="${byV?'':'on'}" data-usc="v:W">Nach Wert</button><button class="${byV?'on':''}" data-usc="v:B">Nach Besuchen</button></div>${rows}
   <div class="anas">Wert der Besuche ${eur(C.V)} · Ersparnis <strong>${C.saving>=0?'+':''}${eur(C.saving)}</strong></div>
   ${C.tips.length?`<div class="anas">Penny</div>${C.tips.map(t=>`<div class="anaf"><i class="ana-y"></i><div><span>${esc(t)}</span></div></div>`).join('')}`:''}
   ${S3?`<div class="anas">Letzte ${S3.n} Monate: Ersparnis ${S3.s>=0?'+':''}${eur(S3.s)}</div>`:''}${opH}${list?`<details style="margin-top:8px"><summary class="anas" style="cursor:pointer">Besuche im Monat (${uscVisits(off,false).length})</summary>${list}</details>`:''}
   <div style="display:flex;gap:8px;margin-top:10px"><button class="btn soft" data-usc="add">+ Besuch</button>${aiOn()?`<label class="btn soft" for="uscShotIn" style="margin:0;text-align:center;box-sizing:border-box">Screenshots</label>`:''}<button class="btn soft" data-usc="set">Einstellungen</button></div>
   <input id="uscShotIn" type="file" accept="image/*" multiple hidden><div class="anap">Besuchslimit und Preise stehen unter Einstellungen. Alle Daten bleiben auf dem Gerät.</div></div></div>`}
let USC_VIEW='W';
/* v693: Nacherfassen per Screenshot (Check-in-Verlauf). Ausnahme zu fester Entscheidung 16 (Dodo 17.12.2026): Bilder gehen wie beim Kassenbon an die KI. */
function uscImgBlocks(src){return new Promise(res=>{const im=new Image();im.onload=()=>{const W=im.width,H=im.height,r=H/W,n=r>2.4?Math.min(4,Math.ceil(r/2)):1,ov=n>1?Math.round(H*.04):0,ph=Math.ceil((H+ov*(n-1))/n),B=[];
  for(let i=0;i<n;i++){const y0=Math.max(0,Math.min(H-ph,i*(ph-ov))),k=Math.min(1,1568/Math.max(W,ph)),cv=document.createElement('canvas');cv.width=Math.round(W*k);cv.height=Math.round(ph*k);cv.getContext('2d').drawImage(im,0,y0,W,ph,0,0,cv.width,cv.height);B.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:cv.toDataURL('image/jpeg',.85).split(',')[1]}})}res(B)};im.onerror=()=>res([]);im.src=src})}
/* KI-Antwort → Vorschläge: Sportart über Stichwörter, Datum nicht in der Zukunft, Doppelte markiert */
function uscShotRows(j){const t=today();return((j&&j.besuche)||[]).map(b=>{const d=String(b.datum||'').slice(0,10),sp=uscFind((b.sportart||'')+' '+(b.studio||''));return{d,st:String(b.studio||'').trim().slice(0,60),sp:sp&&sp.id,spN:sp?sp.n:(b.sportart||'?'),ok:!!sp&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=t,dup:!!sp&&uscDup(sp.id,d,String(b.studio||'').trim())}}).filter(r=>r.d)}
async function uscShot(files){const U=uscGet();if(!files||!files.length)return;if(!aiOn()){toast('Dafür muss Penny (KI) an sein.');return}
  tell('Penny liest die Screenshots …');let B=[];for(const f of [...files].slice(0,6)){const src=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=()=>r('');fr.readAsDataURL(f)});if(src)B=B.concat(await uscImgBlocks(src))}
  if(!B.length){toast('Bild konnte nicht gelesen werden.');return}
  const sch={type:'object',properties:{besuche:{type:'array',items:{type:'object',properties:{datum:{type:'string',description:'YYYY-MM-DD'},studio:{type:'string'},sportart:{type:'string'}},required:['datum','studio','sportart'],additionalProperties:false}}},required:['besuche'],additionalProperties:false};
  const txt='Das sind Screenshots vom Check-in-Verlauf der Urban-Sports-Club-App. Lies jeden Check-in als Eintrag: Datum (YYYY-MM-DD), Studio mit Filiale, Sportart. Heute ist '+today()+'; fehlt das Jahr, nimm das jüngste Datum, das nicht in der Zukunft liegt. Sportarten der Nutzerin mit Stichwörtern: '+U.sp.map(x=>x.n+' ('+(x.kw||x.n)+')').join('; ')+'. Nimm als sportart möglichst einen dieser Namen. Keine Einträge erfinden; stornierte oder nur gebuchte, nicht besuchte Kurse weglassen.';
  let j;try{j=await aiOnce(aiCfg().chat,[...B,{type:'text',text:txt}],sch,3000)}catch(e){toast('Penny konnte die Screenshots nicht lesen: '+(e.message||e));return}
  uscShotSheet(uscShotRows(j))}
function uscShotSheet(R){const nOk=R.filter(r=>r.ok&&!r.dup).length;
  uscSheet(R.length?`<div class="note" style="margin-top:0">Gefunden: ${R.length} Besuche${R.filter(r=>r.dup).length?' · '+R.filter(r=>r.dup).length+' schon vorhanden':''}. Abwählen, was nicht stimmt.</div><div class="group">${R.map((r,i)=>`<label class="cell plain" style="gap:10px"><input type="checkbox" style="width:22px;height:22px;flex:none;margin:0" data-ucs="${i}" ${r.ok&&!r.dup?'checked':''} ${r.ok?'':'disabled'}><div class="t" style="flex:1"><div>${esc(r.spN)}</div><div class="s">${esc(r.st)} · ${new Date(r.d+'T12:00').toLocaleDateString('de-DE')}${r.dup?' · schon erfasst':!r.ok?' · Sportart oder Datum unklar':''}</div></div></label>`).join('')}</div>`:'<div class="note">Penny hat auf den Screenshots keine Besuche gefunden.</div>','Besuche');
  $('ucOk').textContent='Übernehmen';$('ucOk').onclick=()=>{let n=0;document.querySelectorAll('[data-ucs]').forEach(c=>{const r=R[+c.dataset.ucs];if(c.checked&&r.ok&&uscAdd(r.sp,r.st,r.d,false))n++});if(n){uscGet().on=true;save()}$('sheetRoot').innerHTML='';render();toast(n?n+' Besuche übernommen.':'Nichts übernommen.')}}
document.addEventListener('change',ev=>{const t=ev.target;if(t&&t.id=='uscShotIn'){const f=t.files;uscShot(f).finally(()=>{t.value=''})}});
function uscSheet(h,lab){$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="${lab}"><div class="sheet-h"><button id="ucX">Abbrechen</button><b>${lab}</b><button id="ucOk" style="font-weight:600">Fertig</button></div><div class="sheet-b">${h}</div></div>`;$('scrim').onclick=$('ucX').onclick=()=>{$('sheetRoot').innerHTML=''}}
function uscAddSheet(){const U=uscGet();uscSheet(`<div class="group"><div class="cell plain"><label for="ucSp">Sportart</label><select id="ucSp">${U.sp.map(s=>`<option value="${s.id}">${esc(s.n)}</option>`).join('')}</select></div><div class="cell plain"><label for="ucSt">Studio / Filiale</label><input id="ucSt" placeholder="z. B. Steinbock Nürnberg" style="text-align:right"></div><div class="cell plain"><label for="ucD">Datum</label><input id="ucD" type="date" value="${today()}" max="${today()}"></div></div>`,'Besuch erfassen');
  $('ucOk').onclick=()=>{const sp=$('ucSp').value,d=$('ucD').value||today();if(!uscAdd(sp,$('ucSt').value,d,false))toast('Besuch war schon erfasst.');else{U.on=true;save();toast('Besuch gespeichert.')}$('sheetRoot').innerHTML='';render()}}
function uscSetSheet(){const U=uscGet(),num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:0};
  uscSheet(`<div class="group"><div class="cell plain"><label for="ucFee">Beitrag im Monat (€)</label><input id="ucFee" inputmode="decimal" value="${String(U.fee).replace('.',',')}" style="text-align:right"></div></div>${U.sp.map((s,i)=>`<div class="sec"><div class="sh">${esc(s.n)}</div><div class="group">
   <div class="cell plain"><label for="ucK${i}">Stichwörter (Komma)</label><input id="ucK${i}" value="${esc(s.kw||'')}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucL${i}">Limit im Monat</label><input id="ucL${i}" inputmode="numeric" value="${s.lim||''}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucE${i}">Einzelpreis (€)</label><input id="ucE${i}" inputmode="decimal" value="${s.single?String(s.single).replace('.',','):''}" style="text-align:right"></div>
   <div class="cell plain"><label for="ucM${i}">Monatskarte (€)</label><input id="ucM${i}" inputmode="decimal" value="${s.month?String(s.month).replace('.',','):''}" style="text-align:right"></div></div></div>`).join('')}
   <div class="note">Alternative je Sportart = günstiger aus Einzelpreis × Besuche und Monatskarte. Die Stichwörter ordnen Kurzbefehl-Besuche (z. B. „Training Bouldern Steinbock“) der Sportart zu.</div>`,'Urban Sports Club');
  $('ucOk').onclick=()=>{U.fee=num($('ucFee').value);U.sp.forEach((s,i)=>{s.kw=$('ucK'+i).value.trim()||s.n;s.lim=Math.round(num($('ucL'+i).value));s.single=num($('ucE'+i).value);s.month=num($('ucM'+i).value)});U.on=true;save();$('sheetRoot').innerHTML='';render();toast('Gespeichert.')}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-usc]');if(!b)return;const k=b.dataset.usc,U=uscGet(),[a,id]=k.split(':');
  if(a=='v'){USC_VIEW=id;render();return}if(a=='add'){uscAddSheet();return}if(a=='set'){uscSetSheet();return}
  const ix=U.vis.findIndex(v=>v.id==id);if(ix<0)return;
  if(a=='ok'){delete U.vis[ix].open;save();render();toast('Besuch bestätigt.')}
  else{const old=U.vis[ix];U.vis.splice(ix,1);save();render();tell('Besuch entfernt.',()=>{U.vis.push(old);save();render()})}});
