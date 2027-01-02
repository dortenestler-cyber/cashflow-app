/* ---------- Assistent: Höhe (⅓ · ½ · fast voll) und Eingabevorschläge ---------- */
let ASH='third';const ASHV={third:'36vh',half:'54vh',full:'94dvh'};
function chipUse(t){S.chipUse=S.chipUse||{};S.chipUse[t]=(S.chipUse[t]||0)+1;save()}
function asstChips(q){q=String(q||'').trim().toLowerCase();const out=[],add=(t,m,s)=>{if(!out.some(x=>x.t==t))out.push({t,m,s})};const hr=new Date().getHours(),P=period(0),dow=new Date().getDay();
  // häufigste Buchungen mit üblichem Betrag
  const fr={};S.exp.filter(e=>e.type=='out'&&!isPlan(e)&&!e.rid&&e.n&&e.t>Date.now()-120*864e5).forEach(e=>{const k=e.n.trim();if(k.length<2||k.length>24)return;(fr[k]=fr[k]||[]).push(e.a)});
  const top=Object.entries(fr).sort((a,b)=>b[1].length-a[1].length).slice(0,12).map(([n,L])=>{const s=L.slice().sort((a,b)=>a-b),med=s[Math.floor(s.length/2)];return{n,a:med,c:L.length}});
  if(q){const Q=[...ASKS.map(x=>({t:x,m:'ask'})),...top.map(x=>({t:x.n+' '+String(Math.round(x.a*100)/100).replace('.',','),m:'fill'})),...FILLS.map(x=>({t:x,m:'fill'}))];
    Q.filter(x=>x.t.toLowerCase().startsWith(q)||x.t.toLowerCase().split(/\s+/).some(w=>w.startsWith(q)&&q.length>=2)).slice(0,6).forEach(x=>add(x.t,x.m,0));return out}
  const B=BUDG.filter(b=>!isK(b)).map(b=>calc(b)),tight=B.some(c=>c.rest<0||c.rest/Math.max(P.left||1,1)<5);
  if(tight)add('Was darf ich heute noch ausgeben?','ask',90);
  if(S.urge&&Date.now()-(S.urge.t||0)<3600e3)add('Kaufimpuls','ask',95);
  if(hr>=18)add('Wie war mein Tag?','ask',70),add('Journal: ','fill',65);
  if(P.left<=3)add('Monatsbilanz','ask',75);if(aiOn()&&P.left<=5)add('Auswertung','ask',74);
  if((S.wish||[]).some(w=>w.s=='offen'&&w.t+wait(w.p)<Date.now()))add('Wunsch entscheiden','ask',72);
  if(dow==0)add('Wochen-Check-in','ask',68);
  const last=AQ.msgs.length?String(AQ.msgs[AQ.msgs.length-1].q||'').toLowerCase():'';
  if(/ausgegeben|wofür|kategorie|wie viel/.test(last))add('Vergleich zum Vormonat','ask',85);
  if(/depot|aktie|etf|krypto/.test(last))add('Krypto-News','ask',80);
  ['Was darf ich heute noch ausgeben?','Wie steht mein Puffer?','Wie steht mein Depot?','Was kommt diese Woche?','Wofür habe ich diesen Monat am meisten ausgegeben?','Welche Abos habe ich?'].forEach((t,i)=>add(t,'ask',40-i));
  top.slice(0,3).forEach((x,i)=>add(x.n+' ','fill',36-i));
  ['Journal: ','Wunsch  Euro','auf die Einkaufsliste'].forEach((t,i)=>add(t,'fill',30-i));
  const U=S.chipUse||{},H=S.chipHide||[];return out.filter(x=>!H.includes(x.t)).map(x=>Object.assign(x,{s:x.s+Math.min(25,(U[x.t]||0)*3)})).sort((a,b)=>b.s-a.s).slice(0,10)}
const ASKS=['Was darf ich heute noch ausgeben?','Wie steht mein Puffer?','Wie steht mein Depot?','Was kommt diese Woche?','Wofür habe ich diesen Monat am meisten ausgegeben?','Welche Abos habe ich?','Wie viel habe ich für Café ausgegeben?','Wie war mein Tag?','Monatsbilanz','Vergleich zum Vormonat','Krypto-News','Wochen-Check-in','Kaufimpuls'];
const FILLS=['Journal: ','Wunsch  Euro','auf die Einkaufsliste','Umbuchen 50 Euro von Flow nach Sinking Funds'];
const chipLab=x=>x.t.replace(/^Wunsch  Euro$/,'Wunsch … Euro').replace(/^auf die Einkaufsliste$/,'… auf die Einkaufsliste').replace(/ $/,' …');
function chipsHtml(q){const L=asstChips(q);return L.map((x,i)=>`<button type="button" class="achip ${x.m}" data-chip="${i}">${x.m=='fill'?I('pen',12):''}${esc(chipLab(x))}</button>`).join('')}
function bindChips(){const box=$('aChips');if(!box)return;const L=asstChips($('aqI')&&$('aqI').value);
  box.querySelectorAll('[data-chip]').forEach(b=>{const x=L[+b.dataset.chip];if(!x)return;let lp=null,long=false;
    b.addEventListener('touchstart',()=>{long=false;lp=setTimeout(()=>{long=true;S.chipHide=[...new Set([...(S.chipHide||[]),x.t])];save();box.innerHTML=chipsHtml();bindChips();tell('Vorschlag ausgeblendet.',()=>{S.chipHide=(S.chipHide||[]).filter(t=>t!=x.t);save();renderAsst()})},550)},{passive:true});
    b.addEventListener('touchend',()=>clearTimeout(lp));b.addEventListener('touchmove',()=>clearTimeout(lp),{passive:true});
    b.onclick=e=>{e.stopPropagation();if(long)return;chipUse(x.t);const I0=$('aqI');
      if(x.m=='ask'){const t=x.t=='Wochen-Check-in'?null:x.t;if(!t){asstOpen=false;renderAsst();openCheckin();return}if(t=='KI-Rückblick'){I0.value='';aiReview();return}if(t=='Notbremse'||t=='Kaufimpuls'){asstOpen=false;renderAsst();openUrge(S.urge&&S.urge.jid);return}if(t=='Wunsch entscheiden'){asstOpen=false;renderAsst();tab='wish';wishV='Wünsche';render();return}I0.value='';asstAsk(t);return}
      let v=x.t;if(v=='Wunsch  Euro'){I0.value='Wunsch  Euro';I0.focus();I0.setSelectionRange(7,7);return}if(v=='auf die Einkaufsliste'){I0.value=' auf die Einkaufsliste';I0.focus();I0.setSelectionRange(0,0);return}
      I0.value=v;I0.focus();try{I0.setSelectionRange(v.length,v.length)}catch(_){}box.innerHTML=chipsHtml(v);bindChips()}})}
function asstDrag(){const g=$('aGrab'),p=document.querySelector('#asstRoot .apop');if(!g||!p)return;let y0=null,h0=0;
  g.onclick=e=>{e.stopPropagation();ASH=ASH=='third'?'half':ASH=='half'?'full':'third';p.style.height=ASHV[ASH]};
  g.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;h0=p.getBoundingClientRect().height;p.style.transition='none'},{passive:true});
  g.addEventListener('touchmove',e=>{if(y0==null)return;const h=Math.max(80,Math.min(innerHeight*.92,h0+(y0-e.touches[0].clientY)));p.style.height=h+'px'},{passive:true});
  g.addEventListener('touchend',()=>{if(y0==null)return;y0=null;p.style.transition='';const r=p.getBoundingClientRect().height/innerHeight;if(r<.22){asstOpen=false;renderAsst();return}ASH=r<.45?'third':r<.72?'half':'full';p.style.height=ASHV[ASH]})}

/* Penny-Chatverlauf (nur lokal) */
/* Wiederaufbau von Knopf-Aktionen beim Öffnen aus dem Verlauf (Funktionen lassen sich nicht speichern) */const ACTREB={};
const chatsGet=()=>{try{return JSON.parse(localStorage.getItem('cfChats')||'[]')}catch(e){return[]}},chatsPut=l=>{try{localStorage.setItem('cfChats',JSON.stringify(l.slice(0,30)))}catch(e){}};
const chatTitle=ms=>{const m0=ms.find(m=>m.tt||m.q)||{},q=m0.tt||m0.q;return q?(q.length>28?q.slice(0,27)+'…':q):ms.length?'Tagesbrief':'Neuer Chat'};
function chatSync(){if(!AQ.msgs.length)return;AQ.msgs.forEach(m=>{if(!m.t)m.t=Date.now()});if(!AQ.id)AQ.id=Date.now();const l=chatsGet().filter(c=>c.id!=AQ.id);l.unshift({id:AQ.id,t:Date.now(),ti:chatTitle(AQ.msgs),msgs:AQ.msgs.map(m=>({q:m.q||'',h:m.h,t:m.t,ad:m.ad}))});chatsPut(l)}
let asstHist=false;
let PNN=0,PNTOP=null;let asstAll=false,asstTips=false,asstPlus=false,asstOpTip=0;let asstWas=false;function renderAsst(){if(window.SHOPM)asstOpen=false;if(asstOpen&&!renderAsst.wo)useHit('Penny geöffnet');renderAsst.wo=asstOpen;pnTick();pnPage();const r=$('asstRoot');if(!r)return;/* v: Penny öffnet immer groß */if(asstOpen&&!asstWas)ASH='half';asstWas=!!asstOpen;chatSync();const hl=asstOpen?chatsGet():[],hc=hl.length;if(!asstOpen)asstHist=false;document.body.classList.toggle('asst-open',!!asstOpen&&!$('sheetRoot').innerHTML);const clip=false,t0=tipsList(),hide=!!$('sheetRoot').innerHTML||setView=='import';
  if(hide){r.innerHTML='';return}
  const tkey0=0;const tkey=x=>x.sev+'|'+String(x.ttl).replace(/[\d.,]+\s*(€|×|Tage|Raten)?/g,'#');S.dismTips=(S.dismTips||[]).filter(k=>t0.some(x=>tkey(x)==k));const t=t0.filter(x=>!S.dismTips.includes(tkey(x)));S.seenTips=(S.seenTips||[]).filter(k=>t.some(x=>tkey(x)==k));const top=t.length?t[0].sev:'calm',hr=new Date().getHours(),loud=x=>x.ttl=='Von Siri übernehmen?'||x.sev=='bad'||(x.sev=='warn'&&hr>=7&&hr<22),n=t.filter(x=>!S.seenTips.includes(tkey(x))&&loud(x)).length+(clip?1:0);PNN=n;PNTOP=t.find(x=>x.sev=='bad')||t.find(x=>x.sev=='warn'&&!S.seenTips.includes(tkey(x)))||null;if(!asstOpen||!t.length)asstTips=false;if(!asstOpen)asstPlus=false;
  document.body.classList.toggle('shopv',setView=='shop');
  if(!document.querySelector('#app .hc-pn')){const h=document.querySelector('#app .hc-row .hc-r')||document.querySelector('#app .lthead')||document.querySelector('#app .kh');if(h)h.insertAdjacentHTML('beforeend',`<button class="hc-ic hc-pn${h.classList.contains('lthead')?' hc-pn-x':''}" data-popen="1" aria-label="Penny öffnen" title="Penny">${I('sparkle',19)}</button>`)}document.querySelectorAll('.hc-pn').forEach(b=>b.classList.toggle('pdot',n>0));r.innerHTML=`<div class="abar ${top}${t.length?'':' calm'}${asstOpen?' open':''}"><button class="abub" id="abub" aria-label="Penny öffnen${t.length?', '+t.length+' Hinweise':''}" aria-expanded="${asstOpen}"><span class="abar-r">${penny(pMood(),46)}</span>${n?`<span class="acnt">${n}</span>`:''}</button></div>
   ${asstOpen?`<div class="adim" id="aDim"></div><div class="apop" role="dialog" aria-label="Assistent" style="height:${ASHV[ASH]}"><button class="agrab" id="aGrab" aria-label="Höhe ändern"><i></i></button><div class="apop-h"><button id="aHist" class="ah-menu${t.length?' pdot':''}" aria-label="Menü: Verlauf, Hinweise, Einstellungen"><svg class="i" viewBox="0 0 24 24" style="width:22px;height:22px" aria-hidden="true"><path d="M4 8h16M4 15h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>${AQ.msgs.length?`<button class="ah-pill" id="aPill" aria-label="Verlauf öffnen">${penny(pMood(),30)}<span>${esc(chatTitle(AQ.msgs))}</span></button>`:'<span></span>'}<button id="aClose" aria-label="Schließen">${I('close',18)}</button></div>
    <div class="apop-b">${AQ.msgs.length?'':pennyWelcome(t)}${AQ.msgs.map((m,mi)=>`${m.q?`<div class="aq-q">${esc(m.q)}</div>`:''}<div class="aq-a${m.ai?' ai':''}">${m.t&&new Date(m.t).toDateString()!==new Date().toDateString()?`<p class="a-s aq-ts">Stand ${dmy(new Date(m.t))} · Zahlen können sich geändert haben</p>`:''}${m.h}${m.ai&&!PTHINK?`<p class="aq-src">✦ KI · Stand ${new Date(m.t||Date.now()).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}</p>`:''}${(m.a||[]).map((x,xi)=>`<button class="chip" data-aact="${mi}|${xi}">${x[0]}</button>`).join('')}${mi==AQ.msgs.length-1&&(m.f||[]).length?`<div class="aq-fu">${m.f.map((x,fi)=>`<button class="achip fu" data-afu="${fi}">${esc(x.replace(/ $/,' …'))}</button>`).join('')}</div>`:''}</div>`).join('')}</div>
    <div class="achips" id="aChips"${AQ.msgs.length?' hidden':''}>${chipsHtml()}</div>
    <form class="aq-in" id="aqForm"><div class="aq-pill"><input id="aqI" placeholder="Frag Penny oder sag eine Buchung …" autocomplete="off" enterkeyhint="send"><button type="button" class="aq-one" id="aqMic" aria-label="Sprechen">${I('mic',19)}</button></div></form>
    ${asstTips?`<div class="atsh-dim" id="atDim"></div><div class="atsh" role="dialog" aria-label="Hinweise"><div class="atsh-h"><b>Hinweise</b><button id="atX" aria-label="Hinweise schließen">${I('close',16)}</button></div><div class="atsh-b">`+(asstAll?t:t.slice(0,3)).map((x,i)=>`<div class="atip ${x.sev}${i==asstOpTip?' op':''}" data-tk="${esc(tkey(x))}" data-ti="${i}"><button class="atip-x0" data-adis="${i}" aria-label="Hinweis ausblenden" title="Ausblenden">${I('close',14)}</button><div class="atip-t" data-atog="${i}" role="button" tabindex="0" aria-expanded="${i==asstOpTip}">${asstNew.includes(tkey(x))?'<span class="newdot">Neu</span>':''}${I(x.sev=='bad'?'alert':x.sev=='warn'?'up':x.sev=='ok'?'check':'sparkle',15)}<b>${esc(x.ttl)}</b></div><div class="atip-x">${x.txt}</div>
     ${x.b||x.tab||x.sv||x.act||x.btns?`<div class="choices" style="margin-top:6px">${(x.btns||[]).map((bt,j)=>`<button data-afn="${i}|${j}">${esc(bt.l)}</button>`).join('')}${x.b?`<button data-ago="${i}">Ansehen</button>`:''}${x.act=='puf'?`<button data-apuf="${i}">Überschuss umbuchen</button>`:''}${x.act=='chk'?`<button data-achk="${i}">Check-in starten</button>`:''}${x.act=='shop'?`<button data-ashop="${i}">Zettel öffnen</button>`:''}${x.act=='shopP'?`<button data-ashopp="${i}">Preise nachtragen</button>`:''}${x.act=='rg'?`<button data-arg="${i}|0">Hat sich gelohnt</button><button data-arg="${i}|1">Bereue ich</button>`:''}${x.act=='urge'?`<button data-aurge="${i}">Antworten</button>`:''}${x.act=='rk'?`<button data-ark="${i}">Jetzt einrichten</button>`:''}${x.act=='pst'?`<button data-apst="${i}">Zustellung öffnen</button>`:''}${x.act=='abg'?`<button data-aabg="${i}">Jetzt abgleichen</button>`:''}${x.act=='sub'?`<button data-asub="${i}">In die Fixkosten</button><button data-asubn="${i}">Kein Abo</button>`:''}${x.act=='review'?`<button data-arev="${i}">Rückblick öffnen</button>`:''}${x.act=='bak'?`<button data-abak="${i}">Jetzt sichern</button>`:''}${x.act=='ctr'?`<button data-actr="${i}">Vertrag bearbeiten</button><button data-actv="${i}">Alle Verträge</button>`:''}${(x.tab||x.sv)&&!x.b?`<button data-ago="${i}">Öffnen</button>`:''}</div>`:''}</div>`).join('')+(!asstAll&&t.length>3?`<button class="link" id="aMore" style="font-size:13px;padding:2px 6px 8px">${t.length-3} weitere Hinweise</button>`:'')+((S.dismTips||[]).length?`<button class="link" id="aUndis" style="font-size:13px;padding:6px">${S.dismTips.length} ausgeblendete anzeigen</button>`:'')+`</div></div>`:''}${asstHist?`<div class="atsh-dim" id="ahDim"></div><div class="atsh" role="dialog" aria-label="Verlauf"><div class="atsh-h"><b>Penny</b><button id="ahX" aria-label="Verlauf schließen">${I('close',16)}</button></div><div class="atsh-b">${t.length?`<button class="ah-new" id="pwTips">${I('bell',18)}<span>${t.length==1?'1 Hinweis':t.length+' Hinweise'}</span><i class="pw-dot"></i></button>`:''}${clip?`<button class="ah-new" id="aClip">${I('copy',18)}<span>Von Siri übernehmen</span><i class="pw-dot"></i></button>`:''}<button class="ah-new" id="aSet">${I('gear',18)}<span>Einstellungen</span></button>${AQ.msgs.length?`<button class="ah-new" id="aClr">${I('trash',18)}<span>Chat löschen</span></button>`:''}<button class="ah-new" id="ahNew">${I('plus',18)}<span>Neuer Chat</span></button>${hl.length?hl.map(c=>`<div class="ah-it${c.id==AQ.id?' on':''}" data-hc="${c.id}" role="button" tabindex="0"><div class="ah-t"><b>${esc(c.ti)}</b><span>${new Date(c.t).toLocaleDateString('de-DE',{day:'numeric',month:'short'})} · ${new Date(c.t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} · ${c.msgs.length} ${c.msgs.length==1?'Nachricht':'Nachrichten'}</span></div><button data-hdel="${c.id}" aria-label="Chat löschen">${I('trash',16)}</button></div>`).join(''):'<p class="a-s" style="text-align:center;padding:16px">Noch keine Chats.</p>'}</div></div>`:''}
    </div>`:''}`;
  if($('aMore'))$('aMore').onclick=e=>{e.stopPropagation();asstAll=true;renderAsst()};
  {const ab=$('abub');ab.addEventListener('touchstart',()=>{clearTimeout(ab._lp);ab._lp=setTimeout(()=>{pnLP=true;pnReact('tickle')},550)},{passive:true});['touchend','touchmove','touchcancel'].forEach(v=>ab.addEventListener(v,()=>clearTimeout(ab._lp),{passive:true}))}
  $('abub').onclick=e=>{e.stopPropagation();if(pnLP){pnLP=false;return}{const t=Date.now();pnTaps=pnTaps.filter(x=>t-x<1500);pnTaps.push(t)}asstOpen=!asstOpen;if(asstOpen){ASH='half';asstNew=t.filter(x=>!(S.seenTips||[]).includes(tkey(x))).map(tkey);S.seenTips=[...new Set([...(S.seenTips||[]),...t.map(tkey)])];save()}renderAsst();if(pnTaps.length>=4){pnTaps=[];pnReact('dizzy')}else pnOpenFx(asstOpen)};
  if(asstOpen){r.querySelectorAll('.atip .choices button').forEach(b=>b.addEventListener('click',()=>{const k=b.closest('.atip').dataset.tk;S.dismTips=[...new Set([...(S.dismTips||[]),k])];save()},true));$('aClose').onclick=()=>{asstOpen=false;renderAsst();pnReact('bye')};{const pf=r.querySelector('.pw-face');if(pf)pf.onclick=pnPoke}r.querySelectorAll('[data-adis]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>pnReact('salute'),60),true));r.querySelectorAll('[data-adis]').forEach(b=>b.onclick=e=>{e.stopPropagation();const x=t[b.dataset.adis];S.dismTips=[...new Set([...(S.dismTips||[]),tkey(x)])];save();renderAsst()});if($('aUndis'))$('aUndis').onclick=e=>{e.stopPropagation();S.dismTips=[];save();renderAsst()};r.querySelector('.apop').onclick=e=>e.stopPropagation();
    if($('aClr'))$('aClr').onclick=e=>{e.stopPropagation();chatsPut(chatsGet().filter(c=>c.id!=AQ.id));AQ.msgs=[];AQ.id=0;renderAsst()};
    {const ho=()=>{asstHist=true;asstTips=false;asstPlus=false;renderAsst()},hx=()=>{asstHist=false;renderAsst()};$('aHist').onclick=ho;if($('aPill'))$('aPill').onclick=ho;if($('ahX'))$('ahX').onclick=hx;if($('ahDim'))$('ahDim').onclick=hx;
     if($('ahNew'))$('ahNew').onclick=()=>{AQ.msgs=[];AQ.id=0;AQ.ctx=null;asstHist=false;renderAsst()};
     r.querySelectorAll('[data-hdel]').forEach(b=>b.onclick=e=>{e.stopPropagation();const id=+b.dataset.hdel;chatsPut(chatsGet().filter(c=>c.id!=id));if(id==AQ.id){AQ.msgs=[];AQ.id=0}renderAsst()});
     r.querySelectorAll('[data-hc]').forEach(b=>{const f=()=>{const c=chatsGet().find(x=>x.id==+b.dataset.hc);if(!c)return;AQ.msgs=c.msgs.map(m=>{const x={...m};if(x.ad&&ACTREB[x.ad.k])x.a=ACTREB[x.ad.k](x.ad);return x});AQ.id=c.id;asstHist=false;renderAsst();aiScroll()};b.onclick=f;b.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();f()}}})}
    $('aqForm').onsubmit=e=>{e.preventDefault();const v=$('aqI').value;$('aqI').value='';document.body.classList.remove('pn-ty');pnReact('nod');asstAsk(v)};$('aqI').addEventListener('input',pnType);
    {const one=$('aqMic'),inp=$('aqI'),sync=()=>{const has=!!inp.value.trim();if(one.classList.contains('go')==has)return;one.classList.toggle('go',has);one.setAttribute('aria-label',has?'Senden':'Sprechen');one.innerHTML=has?'<svg class="i" viewBox="0 0 24 24" style="width:18px;height:18px" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>':I('mic',19)};inp.addEventListener('input',sync);
    one.onclick=()=>{if(inp.value.trim()){$('aqForm').requestSubmit();sync();return}pnReact('ear')||listen(v=>asstAsk(v),inp,'Ich höre zu …')}}
    bindChips();asstDrag();if($('aDim'))$('aDim').onclick=e=>{e.stopPropagation();asstOpen=false;renderAsst()};$('aqI').oninput=()=>{const b=$('aChips');if(b){b.innerHTML=chipsHtml($('aqI').value);bindChips()}};
    r.querySelectorAll('[data-aq]').forEach(b=>b.onclick=()=>asstAsk(b.dataset.aq));if($('pwTips'))$('pwTips').onclick=()=>{asstTips=true;asstHist=false;asstPlus=false;asstOpTip=0;renderAsst()};const tc=()=>{asstTips=false;renderAsst()};if($('atX'))$('atX').onclick=tc;if($('atDim'))$('atDim').onclick=tc;
    r.querySelectorAll('[data-atog]').forEach(b=>{const f=()=>{const i=+b.dataset.atog;asstOpTip=asstOpTip==i?-1:i;renderAsst()};b.onclick=f;b.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();f()}}});
    if($('aClip'))$('aClip').onclick=()=>{asstPlus=false;asstOpen=false;renderAsst();TIPFN.clipGo()};
    {const ap=r.querySelector('.apop'),qi=$('aqI');qi.onfocus=()=>ap.classList.add('typing');qi.onblur=()=>setTimeout(()=>{if(document.activeElement!==qi)ap.classList.remove('typing')},250)}
    r.querySelectorAll('[data-afu]').forEach(b=>b.onclick=e=>{e.stopPropagation();const m=AQ.msgs[AQ.msgs.length-1],t=m&&m.f&&m.f[+b.dataset.afu];if(t)fuGo(t)});document.querySelectorAll('[data-aact]').forEach(b=>b.onclick=()=>{const[mi,xi]=b.dataset.aact.split('|').map(Number);const m=AQ.msgs[mi],f=m&&m.a&&m.a[xi];if(f){if(f[2]){m.a=null;delete m.ad}asstOpen=false;renderAsst();f[1]()}});
    r.querySelectorAll('[data-jr]').forEach(b=>b.onclick=()=>openJournal(b.dataset.jr));
    r.querySelectorAll('[data-aex]').forEach(b=>b.onclick=()=>{const e=S.exp.find(x=>x.id==b.dataset.aex);if(e)openSheet(e)});
    r.querySelectorAll('.atip').forEach(el=>{let x0=null,y0=null,dx=0,drag=false;
      el.addEventListener('touchstart',e=>{if(e.target.closest('button'))return;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;drag=false;el.style.transition='none'},{passive:true});
      el.addEventListener('touchmove',e=>{if(x0==null)return;dx=e.touches[0].clientX-x0;const dy=e.touches[0].clientY-y0;if(!drag&&Math.abs(dy)>Math.abs(dx)){x0=null;return}if(Math.abs(dx)>8)drag=true;if(drag){el.style.transform=`translateX(${dx}px)`;el.style.opacity=String(Math.max(.2,1-Math.abs(dx)/220))}},{passive:true});
      el.addEventListener('touchend',()=>{if(x0==null)return;x0=null;el.style.transition='transform .2s ease,opacity .2s ease';if(Math.abs(dx)>90){el.style.transform=`translateX(${dx>0?400:-400}px)`;el.style.opacity='0';const x=t[+el.dataset.ti];setTimeout(()=>{S.dismTips=[...new Set([...(S.dismTips||[]),tkey(x)])];save();renderAsst();tell('Hinweis ausgeblendet.',()=>{S.dismTips=(S.dismTips||[]).filter(k=>k!==tkey(x));save();renderAsst()})},180)}else{el.style.transform='';el.style.opacity=''}},{passive:true})});
    r.querySelectorAll('[data-ago]').forEach(b=>b.onclick=()=>{const x=t[b.dataset.ago];asstOpen=false;if(x.b){tab='dash';setView=null;curB=x.b}else if(x.sv){curB=null;setView=x.sv}else{tab=x.tab;curB=null;setView=null}render();scrollTo(0,0)});
    r.querySelectorAll('[data-apuf]').forEach(b=>b.onclick=()=>{asstOpen=false;renderAsst();maybeAskPuf(true)});
    r.querySelectorAll('[data-actr]').forEach(b=>b.onclick=()=>{const x=t[b.dataset.actr];asstOpen=false;renderAsst();openContract((S.contracts||[]).findIndex(c=>c.id==x.cid))});
    r.querySelectorAll('[data-actv]').forEach(b=>b.onclick=()=>{asstOpen=false;tab='rep';repV='Verträge';drill=null;curB=null;setView=null;render();scrollTo(0,0)});
    r.querySelectorAll('[data-abak]').forEach(b=>b.onclick=()=>{asstOpen=false;prevTab=tab;tab='more';setView='export';render();scrollTo(0,0)});
    r.querySelectorAll('[data-afn]').forEach(b=>b.onclick=()=>{const[i,j]=b.dataset.afn.split('|').map(Number),bt=t[i]&&t[i].btns&&t[i].btns[j];if(!bt)return;if(!['pwIgn','unIgn','normCat','clipNo','pwTake','why','askQ','qkOk','holdBook','holdSkip','buyOk','buyRare','buyLater'].includes(bt.fn)){asstOpen=false;renderAsst()}TIPFN[bt.fn](bt.arg);if(asstOpen)renderAsst()});
    r.querySelectorAll('[data-arev]').forEach(b=>b.onclick=()=>{asstOpen=false;prevTab=tab;tab='more';setView='review';S.revOff=-1;render();scrollTo(0,0)});
    r.querySelectorAll('[data-arg]').forEach(b=>b.onclick=()=>{const[i,v]=b.dataset.arg.split('|');const x=t[+i];rgSet(x.eid,v=='1');renderAsst()});
    r.querySelectorAll('[data-aurge]').forEach(b=>b.onclick=()=>{asstOpen=false;renderAsst();openUrge(S.urge&&S.urge.jid)});
    r.querySelectorAll('[data-apst]').forEach(b=>b.onclick=()=>goPst());r.querySelectorAll('[data-ark]').forEach(b=>b.onclick=()=>{asstOpen=false;prevTab=tab;tab='more';setView='export';render();scrollTo(0,0);setTimeout(openRkSetup,100)});
    r.querySelectorAll('[data-aabg]').forEach(b=>b.onclick=()=>{asstOpen=false;renderAsst();openAbgleich()});
    r.querySelectorAll('[data-asub]').forEach(b=>b.onclick=()=>{const x=t[b.dataset.asub];asstOpen=false;renderAsst();subAdopt(x.sk)});
    r.querySelectorAll('[data-asubn]').forEach(b=>b.onclick=()=>{const x=t[b.dataset.asubn];S.subNo=[...new Set([...(S.subNo||[]),x.sk])];save();renderAsst();tell('Alles klar, wird nicht mehr vorgeschlagen.')});
    r.querySelectorAll('[data-ashopp]').forEach(b=>b.onclick=()=>{asstOpen=false;S.shop.unkTip=Date.now();save();prevTab=tab;setView='shop';render();scrollTo(0,0);setTimeout(openShopPrices,50)});
    r.querySelectorAll('[data-ashop]').forEach(b=>b.onclick=()=>{asstOpen=false;prevTab=tab;setView='shop';render();scrollTo(0,0)});
    r.querySelectorAll('[data-achk]').forEach(b=>b.onclick=()=>{asstOpen=false;renderAsst();openCheckin()})}}
document.addEventListener('click',()=>{if(asstOpen){asstOpen=false;renderAsst()}});

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-qfav],#d2Shop');if(!t)return;if(t.id=='d2Shop'){prevTab=tab;setView='shop';render();scrollTo(0,0);return}const k=t.dataset.qfav;if(k=='new')return openSheet();const f=(S.fav||[])[+k];if(f)openSheet(null,Object.assign({b:f.b,c:f.c,n:f.n||'',amt:f.a?String(f.a):'',accManual:true},f.rf&&f.rf.a>0?{rf:{who:f.rf.who||'',a:f.rf.a,due:'',got:''}}:{}))});
function viewDash(){const P=period(0),soll=(P.idx-.5)/P.len;



  const tot=TOTM.reduce((s,b)=>s+calc(b).rest,0),k=pkey(P);
  window._up=null;const rlA=rlAccN(),noRl=r=>!(rlA&&r.type=='tr'&&(r.to==rlA||r.b==rlA));const up=[...recOpen(P).filter(x=>noRl(x.r)&&x.d>now),...S.exp.filter(e=>isPlan(e)&&noRl(e)&&e.t-NOWT<30*864e5).map(e=>({r:Object.assign({},e,{n:e.n||e.c}),d:new Date(e.t),pl:true}))].sort((a,b)=>a.d-b.d).slice(0,3);window._up=up;
  const fw=fcWarn();
  const pt=fw?null:(()=>{try{const tkey=x=>x.sev+'|'+String(x.ttl).replace(/[\d.,]+\s*(€|×|Tage|Raten)?/g,'#');const t=tipsList().filter(x=>!(S.dismTips||[]).includes(tkey(x)));const r=t.find(x=>x.sev=='bad')||t.find(x=>x.sev=='warn'&&!(S.seenTips||[]).includes(tkey(x)));return r?Object.assign({},r,{_k:tkey(r)}):null}catch(e){return null}})();
  const TF=todayFree(),tf=TF.tot,ov=tf<0,days=TF.left,fav=(S.fav||[]).slice(0,4),pots=BUDG.filter(b=>b!=sinkAcc());
  return `<h1 class="sr">Budget ${P.label}</h1><header class="hb-head"><h1>Heute</h1><div class="hb-ic"><button class="hc-ic hc-pn" data-ptalk="mon" aria-label="Penny fragen" title="Penny fragen">${I('sparkle',19)}</button><button class="hc-ic" id="d2Shop" aria-label="Einkaufszettel" title="Einkaufszettel">${I('cart',21)}${(S.shop&&S.shop.items.length)?`<span class="d2-cnt">${S.shop.items.length}</span>`:''}</button><button class="hc-ic" data-tabgo="more" aria-label="Einstellungen" title="Einstellungen">${I('gear',21)}</button></div></header>
  <div class="hb-col1"><div class="hb-panel"><div class="hb-hero slide" data-k="Gesamt" role="button" tabindex="0" aria-label="Heute noch frei – Budgets öffnen"><div class="hb-l">${ov?'Pro Tag bis Monatsende':'Heute noch frei'}</div><div class="hb-big">${eurD(ov?TF.next:tf)}</div><div class="hb-kz"><div><b>${eur0(tot-TF.plan+TF.rf)}</b><span>${TF.hz?'bis Zuteilung':'bis Monatsende'}</span></div><div><b>${days}</b><span>${days==1?'Tag':'Tage'}</span></div>${TF.plan?`<div><b class="out">−${eur0(TF.plan)}</b><span>verplant</span></div>`:''}${TF.rf?`<div><b class="in">+${eur0(TF.rf)}</b><span>erwartet</span></div>`:''}</div></div>
  ${hbChart(pots)}</div><div class="hb-chips">${pots.map(b=>{const c=calc(b),s=stat(c);return `<button class="hb-pot hb-chip st-${s.k}" data-b="${b}" style="--c:${COL[b]}" aria-label="${esc(SHORT[b])}: ${eur(c.rest)} übrig von ${eur0(c.total)}"><i></i>${esc(SHORT[b])} <b class="${c.rest<0?'out':''}">${eur(c.rest)}</b></button>`}).join('')}</div>
  ${typeof cwDue=='function'&&cwDue()?`<button class="pnline" data-cwgo="1">${I('chart',14)}<span><b>Änderungsfenster</b> · Nutzung auswerten und Backlog sichten</span></button>`:''}${(()=>{const n=typeof payQOpen=='function'?payQOpen().length:0;return n?`<button class="pnline" data-payq="1">${I('wallet',14)}<span><b>${n} Kartenzahlung${n==1?'':'en'} offen</b> · Tippen zum Bestätigen</span></button>`:''})()}${pt&&!/Kartenzahlung/.test(pt.ttl||'')?`<button class="pnline" id="pnCard" data-act="${pt.act||''}" data-tk="${esc(pt._k)}">${I('sparkle',14)}<span><b>${esc(pt.ttl)}</b>${(s=>s?' · '+esc(s):'')((String(pt.txt||'').replace(/<[^>]*>/g,'').replace(/^„[^“]*“\s*/,'').match(/^[^.!?]*[.!?]?/)||[''])[0].slice(0,110))}</span></button>`:''}${fw?`<div class="fcwarn" id="fcWarnBtn" role="button" tabindex="0" data-fwk="${esc(fcWarnKey(fw))}"><span class="vault-ic">${I('alert',20)}</span><div class="t"><b>${esc(SHORT[fw.n]||fw.n)} reicht im ${period(fw.o).m.toLocaleDateString('de-DE',{month:'long'})} nicht</b><div class="s">Laut Prognose ${eur0(fw.v)}${fw.puf?' nach allen geplanten Abgängen':''}. Tippen für Details.</div></div><button class="fcx" id="fcWarnX" aria-label="Hinweis ausblenden">×</button></div>`:''}
  </div><div class="hb-col2">${up.length?`<div class="sec d-up"><div class="sh"><span>Demnächst geplant</span><button class="link" data-kommt="1">Alles, was kommt</button></div><div class="group">${up.map((x,ui)=>`<button class="cell" data-up="${ui}"><div class="ico" style="background:color-mix(in srgb,${COL[x.r.b]} 16%,transparent);color:${COL[x.r.b]}">${icoOf(x.r.b,x.r.c)}</div><div class="t"><div>${esc(x.r.n)}</div><div class="s">${x.d.toLocaleDateString('de-DE',{day:'numeric',month:'long'})} · ${SHORT[x.r.b]}${vmChip(x.r,x.pl,x.d.getTime())}</div>${x.pl?'':adjTag({adj:adjOf(x.r,P)})}</div><div class="v ${x.r.type=='in'?'in':''}">${x.r.type=='in'?'+':x.r.type=='tr'?'':'−'}${eur(x.pl?x.r.a:recA(x.r,P))}</div><span class="chev">›</span></button>`).join('')}</div></div>`:''}
  ${(()=>{const ra=rlAccN(),L=S.exp.filter(e=>!isPlan(e)&&!(ra&&e.type=='tr'&&(e.to==ra||e.b==ra))).sort((x,y)=>y.t-x.t),rows=[];for(const e of L){const h=rowOf(e,true);if(h)rows.push(h);if(rows.length>=3)break}
   return rows.length?`<div class="sec d-last"><div class="sh"><span>Letzte Buchungen</span><button class="link" data-tabgo="list">Alle</button></div><div class="group">${rows.join('')}</div></div>`:''})()}
  ${fav.length?`<div class="d2-fav" aria-label="Schnell buchen">${fav.map((f,i)=>`<button data-qfav="${i}" style="--c:${COL[f.b]||'var(--accent)'}"><span>${icoOf(f.b,f.c)}</span>${esc(f.n||f.c)}</button>`).join('')}</div>`:''}</div>`}
function histSecH(b){const hist=[];for(let o=-5;o<=0;o++)hist.push(calc(b,o).rest);
  return `<div class="sec"><div class="sh">Verlauf 6 Monate</div><div class="chartbox">${lineChart({n:6,w:Math.max(330,Math.min(innerWidth,1200)-(innerWidth>=1024?200:64)),series:[{pts:hist,col:COL[b],area:true,dot:true}],labels:hist.map((_,i)=>({i,t:period(i-5).m.toLocaleDateString('de-DE',{month:'short'}),on:i==5})),h:110,tipLab:i=>period(i-5).m.toLocaleDateString('de-DE',{month:'long',year:'numeric'})})}</div></div>`}
/* v792: Kopf der Konto-Seiten: Name, darunter eine Kachel wie auf Heute (Betrag, kleines Diagramm, Kennzahlen). Antippen des Diagramms zeigt die Werte. */
function ktSvg(ls,ex,W=300,H=100){return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${ls}</svg><i style="left:${(ex[0]/W*100).toFixed(1)}%;top:${(ex[1]/H*100).toFixed(1)}%"></i>`}
function histBg(b){const h=[];for(let o=-5;o<=0;o++)h.push(calc(b,o).rest);const mn=Math.min(0,...h),mx=Math.max(1,...h),W=300,H=100,X=i=>+(i*W/5).toFixed(1),Y=v=>+(8+(mx-v)/(mx-mn||1)*(H-16)).toFixed(1),ln='M'+h.map((v,i)=>X(i)+' '+Y(v)).join(' L'),zs=rateNow(b)?h.map((v,i)=>Math.min(Math.max(zinsAt(b,Math.min(period(i-5).e.getTime(),Date.now())),0),Math.max(v,0))):[],zb=zs.some(x=>x>0.004)?`<path class="z" d="${ln} L${h.map((v,i)=>X(i)+' '+Y(v-zs[i])).reverse().join(' L')}Z"/>`:'';
  return {svg:ktSvg(`<path class="a" d="${ln} V${H} H0Z"/>${zb}<path class="l" d="${ln}"/>`,[X(5),Y(h[5])]),lab:'Verlauf der letzten sechs Monate',
   info:`<div class="kx-m">${h.map((v,i)=>`<span>${period(i-5).m.toLocaleDateString('de-DE',{month:'short'})}<b>${eur0(v)}</b></span>`).join('')}</div>`}}
function histBgB(b){const{p,v}=dayVals([b],0),pr=dayVals([b],-1),n=p.len,lim=budNow([b],0)||0;let c=0,cum=v.map(x=>c+=x).slice(0,p.idx+1);let c2=0,cum2=pr.v.map(x=>c2+=x).slice(0,n);while(cum2.length<n)cum2.push(c2);
  const ideal=Array.from({length:n},(_,i)=>lim*(i+1)/n),W=300,H=100,mx=Math.max(1,lim,cum2[n-1],...cum),X=i=>+(i*W/Math.max(n-1,1)).toFixed(1),Y=x=>+(8+(mx-x)/mx*(H-16)).toFixed(1),L=a=>'M'+a.map((x,i)=>X(i)+' '+Y(x)).join(' L'),i0=cum.length-1,cur=cum[i0]||0,exp=cur/Math.max(p.idx,1)*n,k=Math.min(p.idx,n-1);
  return {svg:ktSvg(`<path class="a" d="${L(cum)} V${H} H0Z"/><path class="v" d="${L(cum2)}"/>${lim?`<path class="p" d="${L(ideal)}"/>`:''}<path class="l" d="${L(cum)}"/>`,[X(i0),Y(cur)]),lab:'Ausgaben in diesem Monat',
   info:`<b>Ausgegeben ${eur0(cur)}</b> · Vormonat bis hier ${eur0(cum2[k])}${lim?' · Plan '+eur0(ideal[k]):''}${lim&&p.idx>=7?'<br>Hochrechnung '+eur0(exp)+' von '+eur0(lim):''}`}}
function ktHead(b,rest,sub,note,ch,K){const on=window.HBON;
  return `<div class="kh"><button class="hback" id="back" aria-label="Zurück zur Übersicht">‹</button><h1>${esc(b)}</h1></div>
  <div class="ktile ${swipeDir}" style="--ac:${COL[b]||'var(--accent)'}"><div class="kx-l"><i></i><span>${sub}</span>${note}</div>
   <div class="kx-r"><div class="kx-n${rest<0?' neg':''}${eur(rest).length>10?' lg':''}">${eurD(rest)}</div><button class="kx-c" aria-label="${ch.lab}, Werte ein- oder ausblenden" aria-expanded="${!!on}">${ch.svg}</button></div>
   <div class="kx-i${on?' on':''}">${ch.info}</div>
   <div class="kx-k${K.length>4?' k5':''}">${K.map(([l,v,c])=>`<div><b class="${c||''}">${v}</b><span>${l}</span></div>`).join('')}</div></div>`}
function planSecH(b,c,lab){const p=period(0),nw=Date.now(),L=expV(nw,p.e.getTime()+1).filter(e=>e.t>nw&&inP(e,p)&&(e.b==b||e.to==b)).sort((x,y)=>x.t-y.t);
  const d=e=>e.type=='tr'?(e.to==b?e.a:0)-(e.b==b?e.a:0):e.b!=b?0:e.type=='in'?e.a:-(e.a+ruA(e)),RF=rfForAcc(b,p),ex=c.rest+L.reduce((s,e)=>s+d(e),0)+(M=>RF.reduce((s,e)=>s+(M[e.id]||0),0))(rfAmts(RF));
  const by={};L.forEach(e=>{const k=new Date(e.t).toDateString();(by[k]=by[k]||[]).push(e)});
  const rows=Object.entries(by).map(([k,es])=>`<div class="sec"><div class="sh"><span>${new Date(k).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</span><span></span></div><div class="group" style="border:1.5px dashed var(--sep)">${es.map(e=>rowOf0(e,false)).join('')}</div></div>`).join('');
  return `<div class="sec"><div class="sh"><span>Geplant bis Monatsende</span><span></span></div><div class="mmcard" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span>${lab}</span><b class="${ex<0?'out':''}">${eur(ex)}</b></div>${RF.length?`<div class="sec"><div class="sh"><span>Rückzahlungen erwartet</span><span></span></div>${RF.map(rfRowH).join('')}</div>`:''}${rows||RF.length?rows:'<div class="note">Keine geplanten Umsätze mehr in diesem Monat.</div>'}</div>`}
function zinsLine(b){const r=rateNow(b);if(!r)return'';const v=calc(b).rest;if(!(v>0))return'';const z=v*(Math.pow(1+r/36500,365)-1);return `<em>+${String(r).replace('.',',')} % · ca. ${eur0(z)} im Jahr</em>`}
function zinsKpi(b){const p=period(0),z=zinsAt(b,Math.min(Date.now(),p.e.getTime()))-zinsAt(b,p.s.getTime());return ['Zinsen',eur(Math.max(z,0)),'zk']}
const accSwH=b=>`<div class="seg" id="accSw">${swL().map(x=>`<button class="${x==b?'on':''}" style="--ac:${COL[x]||'var(--accent)'}" data-f="${x}">${esc(SHORT[x])}</button>`).join('')}</div>`;
function viewKonto(b){if(WH(b)&&!(isVerm(acc(b))&&depShow))return `${appbar({title:esc(b),back:'back',noGear:true})}<div class="mmcard"><div class="empty">${esc(b)} ist tabu und dein Vermögen ist ausgeblendet. Einblenden unter Vermögen › Sparkonten.</div></div>`;const c=calc(b),by={};c.list.filter(e=>e.type=='out'&&e.b==b).forEach(e=>by[e.c]=(by[e.c]||0)+e.a);const cs=Object.entries(by).sort((x,y)=>y[1]-x[1]);
  /* v610: leere Kennzahlen entfallen (Umbuchungen nur, wenn vorhanden) */
  const K=[['Rein',eur0(c.inc),'in'],['Raus',eur0(c.out)]];if(c.trI)K.push(['Umb. rein',eur0(c.trI)]);if(c.trO)K.push(['Umb. raus',eur0(c.trO)]);if(rateNow(b))K.push(zinsKpi(b));
  return `<div class="acc-panel">${ktHead(b,c.rest,'Kontostand heute',zinsLine(b),histBg(b),K)}
  ${accSwH(b)}</div>
  ${isVerm(acc(b))&&vaultCash().includes(b)&&isVermV()?vaultBlockHtml(depShow)+vaultHtml():''}
  <div class="kbtns"><button class="btn soft" id="kAbg" data-kb="${esc(b)}" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('check',18)}Abgleichen</button>
  <button class="btn soft" id="umBtn2" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('swap',18)}Umbuchen</button></div>
  ${cs.length?`<div class="sec"><div class="sh">Ausgaben nach Kategorie</div><div class="group">${cs.map(([k,v])=>`<button class="cell" data-cat="${esc(k)}"><div class="ico" style="background:color-mix(in srgb,${COL[b]} 16%,transparent);color:${COL[b]}">${icoOf(b,k)}</div><div class="t"><div>${esc(k)}</div><div class="bar"><i style="width:${(v/c.out*100).toFixed(0)}%;background:${COL[b]}"></i></div></div><div class="v">${eur(v)}</div></button>`).join('')}</div></div>`:''}
  ${planSecH(b,c,'Erwarteter Kontostand am Monatsende')}<div class="sec"><div class="sh">Buchungen diesen Monat</div></div>${txList(c.list,false)}`}
function viewDetail(b){if(isK(b))return viewKonto(b);const c=calc(b),byCat={};c.list.filter(e=>e.type=='out'&&e.b==b).forEach(e=>byCat[e.c]=(byCat[e.c]||0)+e.a);
  const cs=Object.entries(byCat).sort((x,y)=>y[1]-x[1]);
  const st=stat(c),hist=c.stock||/^cash$/i.test(b),SP=c.stock?stockPot(b):null,cy=isCarry(acc(b)),
   K=SP?[['Zufluss',eur0(c.total-c.carry-(c.st||0)),'in'],['Ausgegeben',eur0(c.used)],['Gebunden',eur0(SP.alloc)],[SP.free<0?'Fehlt':'Frei',eur0(Math.abs(SP.free)),SP.free<0?'out':'']]
    :[...(cy?[['Kontostand',eur0(c.rest),c.rest<0?'out':'']]:[]),['Budget',eur0(c.total)],['Ausgegeben',eur0(c.used)],['Pro Tag',eur(budgetDaily(b).day)],...(cy?[]:[['Pro Woche',eur0(Math.min(budgetDaily(b).day*7,Math.max(0,budgetDaily(b).rest)))]])];
  return `<div class="acc-panel">${ktHead(b,c.rest,c.stock?'Bestand heute':hist?'Übrig diesen Monat':'Übrig von '+eur0(c.total),c.stock||st.k=='ok'?'':`<em class="${st.k}">${st.txt}</em>`,hist?histBg(b):histBgB(b),K)}
  ${accSwH(b)}</div>
  ${cs.length?`<div class="sec"><div class="sh">Nach Kategorie</div><div class="group">${cs.map(([k,v])=>`
    <button class="cell" data-cat="${esc(k)}"><div class="ico" style="background:color-mix(in srgb,${COL[b]} 16%,transparent);color:${COL[b]}">${icoOf(b,k)}</div>
    <div class="t"><div>${esc(k)}</div><div class="bar"><i style="width:${(v/c.out*100).toFixed(0)}%;background:${COL[b]}"></i></div></div>
    <div class="v">${eur(v)}<div class="s">${Math.round(v/c.out*100)} %</div></div></button>`).join('')}</div></div>`:''}
  ${b=='Sinking Funds'?goalsHtml():''}
  ${planSecH(b,c,c.stock?'Erwarteter Bestand am Monatsende':'Erwartet übrig am Monatsende')}
  <div class="sec"><div class="sh">Buchungen</div></div>${txList(c.list,false)}`}

let listV='Täglich',calDay=null,wk=null,tflt='Alle';const LV=['Täglich','Summe'];let sumR='m';
const WDS=['So','Mo','Di','Mi','Do','Fr','Sa'];
function mmRow(e){if(ruHide(e))return '';return swWrap(e.id,mmRow0(e))}
function mmRow0(e){const col=COL[e.b],tr=e.type=='tr',cls=e.type=='in'?'in':tr?'trc':'out';
  return `<button class="mmrow" data-id="${e.id}"><span class="mmcat">${(!tr&&bTile(e,'span',catCol(e.c),icoOf(e.b,e.c)))||`<span class="ico" style="background:color-mix(in srgb,${tr?col:catCol(e.c)} 20%,transparent);color:${tr?col:catCol(e.c)}">${tr?I('swap'):icoOf(e.b,e.c)}</span>`}<span class="mmcl" style="--cc:${tr?col:catCol(e.c)}">${esc(tr?'Umbuchung':e.c)}${e.sc?'<br><small>'+esc(e.sc)+'</small>':''}</span></span>
   <span class="mmnote"><span>${isPlan(e)?`<span class="pl">${new Date(e.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span>`:''}${esc(e.corr?'Korrektur · '+(nShow(e)||'Kontoabgleich'):(nShow(e)||e.c||'Umbuchung'))}${e.img||e.doc?' '+I('export',12):''}${typeof ansTag=='function'?ansTag(e):''}</span><small>${(()=>{const ac=tr?esc(SHORT[e.b])+' → '+esc(SHORT[e.to]||e.to||'?'):esc(e.b),ex=[tr?'':e.p?'mit '+esc(e.p):'',tr?'':e.rid?'wiederkehrend'+(e.mv?' · verschoben vom '+e.mv+'.':''):'',e.kk&&kkPv(e.kk)?esc(kkPv(e.kk).n):'',e.sam?'Sammelabrechnung · '+(e.sam.it||[]).length+' Ladung'+((e.sam.it||[]).length==1?'':'en'):'',ruA(e)?`${eur(e.a)} + ${eur(ruA(e))} Wechselgeld → ${esc((t=>t?ruLab(t.to,t.dep):'')(S.exp.find(x=>x.id==e.ru)))}`:''].filter(Boolean);return `${tr?"":`<span class="mmcc">${esc(e.c)} · </span>`}<span class="mmb">${ac}${ex.length?' · ':''}</span>${ex.join(' · ')}`})()}</small>${adjTag(e)}${e.ovr?`<span class="ovrb">${I('lock',11)} Notfallbremse gelöst: „${esc(e.ovr.reason)}“</span>`:''}${srcOf(e).length||userTags(e).length?`<span class="tags">${srcOf(e).map(k=>`<span class="srcchip" data-src="${k}">#${esc(SRCL[k])}</span>`).join(' ')}${srcOf(e).length&&userTags(e).length?' ':''}${userTags(e).map(t=>'#'+esc(t)).join(' ')}</span>`:''}</span>
   <span class="mmacc">${tr?esc(SHORT[e.b])+' → '+esc(SHORT[e.to]||e.to||'?'):esc(e.b)}</span><span class="amt ${cls}">${e.type=='in'?'':tr?'':'−'}${eur(e.a+ruA(e))}</span></button>`}
function recVirt(fromT,toT,maxK=13){const out=[],nowT=Date.now();for(let k=-1;k<=maxK;k++){const p=period(k);if(p.e.getTime()<=fromT||p.s.getTime()>=toT)continue;const pk=pkey(p);
  recOpen(p).forEach(({r,d})=>{const t=d.getTime();if(t<=nowT||t<fromT||t>=toT)return;
   const v=recView(r,p);out.push({id:'v_'+r.id+'_'+pk,type:r.type,b:r.b,to:r.to,c:r.c||'',a:v.a,n:r.n,t,rid:r.id,pk,virt:true,alloc:r.alloc,adj:v.kind?v:null,mv:d.mv});
   if(typeof rlOn=='function'&&rlOn(r))out.push({id:'vr_'+r.id+'_'+pk,type:'tr',b:rlAccN(),to:r.b,c:'',a:rlOwn(r,v.a),n:'Rücklagen: '+(r.n||r.c||''),t:t+1,virt:true,rlc:true})});
  const t0=p.s.getTime()+12*36e5,pa=pufAcc(),m=k>0&&typeof rlMonthly=='function'&&rlAccN()&&rlRecs().length?rlRateAt(k):0;if(m>0&&pa&&t0>nowT&&t0>=fromT&&t0<toT)out.push({id:'vm_'+pk,type:'tr',b:pa.n,to:rlAccN(),c:'',a:m,n:'Rücklagen',t:t0,virt:true,rlc:true})}return out}
const expV=(fromT,toT)=>S.exp.concat(recVirt(fromT,toT));
function openVirt(id){const v=recVirt(0,9e15).find(x=>x.id==id);if(!v)return;openSheet(null,{type:v.type,b:v.b,to:v.to||ALL.find(a=>a!=v.b),c:v.c,amt:String(v.a),n:v.n,dt:ymd(v.t),rid:v.rid,pk:v.pk,alloc:v.alloc,adj:v.adj})}
let planOpen=false,corOpen=false;const trOpen={};/* v674: Umbuchungen je Tag gebündelt */
const trRow1=e=>{if(ruHide(e))return '';return swWrap(e.id,`<button class="mmrow trs" data-id="${e.id}"><span class="trs-t">${esc(SHORT[e.b]||e.b)} → ${esc(SHORT[e.to]||e.to||'?')}${e.n&&e.n!='Umbuchung'?' · '+esc(e.n):''}</span><span class="trs-a">${eur(e.a)}</span></button>`)};
function trBundle(es,k){const T=es.filter(e=>!ruHide(e));if(!T.length)return '';const sum=T.reduce((s,e)=>s+e.a,0),one=T.length==1;if(one)return trRow1(T[0]);const op=!!trOpen[k];return `<button class="trs-h" data-trk="${esc(k)}" aria-expanded="${op}">${I('swap',14)}<span>${T.length} Umbuchungen</span><b>${eur0(sum)}</b><span class="lp-ch${op?' on':''}">›</span></button>${op?`<div class="trs-l">${T.map(trRow1).join('')}</div>`:''}`}
const refundsP=()=>S.exp.filter(e=>e.rf&&!e.rf.got);
/* v621: eine Auswahl „offene, datierte Rückzahlungen mit Fälligkeit in [s,e)“ für Heute, Planen-Block, Konto-Detail */
const rfWin=(s,e)=>refundsP().filter(x=>{if(x.proj||!x.rf.due)return false;const t=new Date(x.rf.due+'T12:00').getTime();return t>=s&&t<e});
const rfForAcc=(b,p)=>rfWin(p.s.getTime(),p.e.getTime()).filter(e=>e.b==b);
const rfPlanSum=p=>{const L=rfWin(p.s.getTime(),p.e.getTime()),M=rfAmts(L);return L.reduce((s,e)=>s+(M[e.id]||0),0)};
let rfGx={};/* v807: Rückzahlungen einer Reise je Person zu einer Karte, Betrag = Abrechnung (Zahlungen der Person gegengerechnet), Erhalten = Erledigt */
function rfGroupH(g){const x=g.x,nm=pjNm(x,g.pid),Q=pjMoves(pjBal(x).B),M=Q.find(m=>m.from==g.pid&&m.to=='me'),Pm=Q.find(m=>m.from=='me'&&m.to==g.pid),mode=M?'in':Pm?'out':'zero',amt=M?M.a:Pm?Pm.a:0,D=bzDebt(x,g.pid);
  /* v809: Ist der verrechnete Saldo negativ (ich zahle unterm Strich) oder null, steht trotzdem genau eine Karte da: „Zahlung offen“ bzw. ausgeglichen, nie Einzelkarten mit Rückzahlungen */
  const od=g.L.some(r=>r.e.rf.due&&r.e.rf.due<today()),open=!!rfGx[g.k],n=esc(x.n),pid=esc(g.pid),ttl=mode=='out'?(od?'Zahlung überfällig':'Zahlung offen'):mode=='zero'?'Ausgeglichen':od?'Rückzahlung überfällig':'Rückzahlung offen',who=mode=='out'?'an '+esc(nm):esc(nm),
    a=mode=='out'?`<span class="lrf-a" style="color:var(--out)">−${eur(amt)}</span>`:mode=='zero'?'<span class="lrf-a">0,00\u00a0€</span>':`<span class="lrf-a">+${eur(amt)}</span>`,
    bt=mode=='out'?`<button class="chip lrf-b" data-bzst="${n}|me|${pid}|${amt}">Bezahlt</button>`:mode=='zero'?`<button class="chip lrf-b" data-bzst="${n}|${pid}|me|0">Abschließen</button>`:`<button class="chip lrf-b" data-bzst="${n}|${pid}|me|${amt}">Erhalten</button>`;
  return `<div class="lrf" data-rfgx="${esc(g.k)}" role="button" aria-expanded="${open}">${I('refund',20)}<span class="lrf-t">${ttl}<small>${who} · ${n} · ${g.L.length}× ${open?'▴':'▾'}</small></span>${a}${bt}</div>`
   +(open?g.L.map(r=>`<div class="lrf lrf-c" data-rfo="${esc(r.e.id)}"><span class="lrf-t"><small>${dShort(r.e.t)} · ${esc(r.e.n||r.e.c||'Ausgabe')}</small></span><span class="lrf-a">+${eur(r.q.a)}</span></div>`).join('')+(D>.004?`<div class="lrf lrf-c"><span class="lrf-t"><small>abzüglich: ${esc(nm)} hat bezahlt (dein Anteil)</small></span><span class="lrf-a">−${eur(D)}</span></div>`:''):'')}
function rfGrp(R){const G={},out=[];R.forEach(e=>{const X=e.bz&&!e.sh?bzXp(e.bz):null,P=X?(e.rf.parts&&e.rf.parts.length?e.rf.parts:[{who:e.rf.who,a:e.rf.a||e.a}]):[],ids=P.map(q=>bzWho(X,q.who));if(!X||!P.length||ids.some(i=>!i)){out.push({e});return}
    P.forEach((q,i)=>{const k=e.bz+'|'+ids[i];let g=G[k];if(!g){g=G[k]={x:X,pid:ids[i],k,L:[]};out.push({g})}g.L.push({e,q})})});
  return{n:out.length,h:out.map(o=>o.g?rfGroupH(o.g):rfRowH(o.e)).join('')}}
function rfRowH(e){if(e.rf.parts&&e.rf.parts.length>1)return e.rf.parts.map((q,i)=>rfRow1(e,q.who,q.a,i)).join('');return rfRow1(e,e.rf.who,e.rf.a||e.a)}
function rfRow1(e,who,a0,pi){const a=a0,od=e.rf.due&&e.rf.due<today();return `<div class="lrf" data-rfo="${esc(e.id)}">${I('refund',20)}<span class="lrf-t">${od?'Rückzahlung überfällig':'Rückzahlung offen'}<small>${esc(who||'Offen')}${e.n||e.c?' · '+esc(e.n||e.c):''} · ${dShort(e.t)}</small></span><span class="lrf-a">+${eur(a)}</span><button class="chip lrf-b" data-rfg="${esc(e.id)}"${pi!=null?` data-rfi="${pi}"`:''}>Erhalten</button></div>`}
function rfRowP(e){const o=e.type=='out';return `<div class="lrf" data-rfo="${esc(e.id)}">${I(o?'calendar':'refund',20)}<span class="lrf-t">${o?'Ausgabe erwartet':'Rückzahlung offen'}<small>${esc(e.b)}${e.n||(o&&e.c)?' · '+esc(e.n||e.c):''} · ${dShort(e.t)}</small></span><span class="lrf-a"${o?' style="color:var(--out)"':''}>${e.est?'ca. ':''}${o?'−':'+'}${eur(e.a)}</span><button class="chip lrf-b" data-rfp="${esc(e.id)}">${o?'Bezahlt':'Erhalten'}</button></div>`}
/* v732: 14-Tage-Regel nur im laufenden Monat, auch für geplante Rückzahlungs-Buchungen. v731: Rückzahlung erscheint im Monat ihres Termins (Zukunftsmonate: nach Datum zwischen den geplanten Zeilen, laufender Monat: ab 14 Tage vorher, überfällige/ohne Termin immer). v729: fällige Rückzahlungen stehen immer offen als Karte in der Liste (nicht im zugeklappten Geplant-Block). v728: Rückzahlungen erscheinen in der Buchungsliste erst 14 Tage vor dem Zieltermin (überfällige und ohne Termin bleiben sichtbar) */
const RF_LEAD=14,rfSoon=t=>t<=Date.now()+RF_LEAD*864e5,rfShow=e=>!(e.rf&&e.rf.due)||rfSoon(new Date(e.rf.due+'T12:00').getTime());
/* v814: Zahlungen von Mitreisenden (a=0, kein Konto) stehen nur in der Reise (Nach Bezug), nicht in Buchungsliste und Suche */
const shOth=e=>!!(e.sh&&e.sh.by!='me'&&e.bz&&bzXp(e.bz));
function dayBlocks(L,parts){L=L.filter(e=>!shOth(e));const CR=L.filter(e=>isCorrE(e)&&!isPlan(e));L=L.filter(e=>!isCorrE(e));const fut=L.filter(isPlan).filter(e=>(off>0&&!curB)||!(e.type=='in'&&e.c=='Rückzahlung')||rfSoon(e.t));L=L.filter(e=>!isPlan(e));const P0=period(off),rfT=e=>e.rf.due?new Date(e.rf.due+'T12:00').getTime():0,R=tab=='list'&&off>=0&&!curB?(off==0?refundsP().filter(e=>rfShow(e)&&rfT(e)<P0.e.getTime()):rfWin(P0.s.getTime(),P0.e.getTime())).sort((a,b)=>(a.rf.due||'9')<(b.rf.due||'9')?-1:1):[],rs=R.length?rfPlanSum(P0):0;const fi=fut.filter(e=>e.type=='in').reduce((s,e)=>s+e.a,0),fo=fut.filter(e=>e.type=='out').reduce((s,e)=>s+e.a,0),fs=fut.filter(isSpar).reduce((s,e)=>s+e.a,0);const RG=rfGrp(R),nPl=fut.length+RG.n;const planH=fut.length||R.length?`<div class="lplan">${nPl?`<button class="lp-row" id="planTg" aria-expanded="${planOpen}"><b>Geplant</b><span class="lp-n" aria-label="${nPl} Buchung${nPl==1?'':'en'}">${nPl}</span>${(fi+rs)?`<span class="in">+${eur0(fi+rs)}</span>`:''}${fo?`<span class="lp-o">−${eur0(fo)}</span>`:''}${fs?`<span class="sv">−${eur0(fs)}</span>`:''}<span class="lp-ch${planOpen?' on':''}">›</span></button>`:''}${planOpen&&fut.length?`<div class="mmcard plan">${fut.map(e=>({t:e.t,h:e.virt?mmRow0(e):(e.type=='in'&&e.c=='Rückzahlung'||e.type=='out'&&e.est)?rfRowP(e):mmRow(e)})).concat(off>0&&!curB&&R.length?[{t:Math.max(...R.map(rfT)),h:RG.h}]:[]).sort((a,b)=>b.t-a.t).map(x=>x.h).join('')}</div>`:''}${planOpen&&fut.length&&off>0&&!curB?'':RG.h}</div>`:'';
  const td=new Date(),noToday=tab=='list'&&off==0&&!L.some(e=>new Date(e.t).toDateString()==td.toDateString()),todayH=noToday?`<div class="mmcard"><div class="dayh dayh2"><span class="dlab">${dLab(td)}</span><span></span><span></span></div><div class="empty dempty">Noch nichts gebucht.</div></div>`:'';
  const crSum=Math.round(CR.reduce((s,e)=>s+(e.type=='in'?e.a:-e.a),0)*100)/100,corH=CR.length?`<div class="lplan"><button class="lp-row" id="corTg" aria-expanded="${corOpen}"><b>Korrekturen</b><span class="lp-n" aria-label="${CR.length} Korrektur${CR.length==1?'':'en'}">${CR.length}</span><span class="${crSum>=0?'in':'lp-o'}">${crSum>=0?'+':'−'}${eur(Math.abs(crSum))}</span><span class="lp-ch${corOpen?' on':''}">›</span></button>${corOpen?`<div class="mmcard">${CR.slice().sort((a,b)=>b.t-a.t).map(mmRow).join('')}</div>`:''}</div>`:'';
  const rest=todayH+(L.length||!fut.length?dayBlocks0(L):'');/* v794: Korrekturen stehen unter den Buchungen, nicht im Kopf */return parts?[planH,rest+corH]:planH+rest+corH}
/* v735: Suche in den Buchungen über alle Zeiträume (inkl. Archiv), nach Monaten gruppiert; „Nur dieser Monat“ schaltet auf die alte Suche zurück */
const qMatch=(e,s)=>[e.n,e.c,e.p,e.bz,e.b,e.sc,(e.tg||[]).join(' '),srcOf(e).map(k=>k+' '+SRCL[k]).join(' '),e.hg].join(' ').toLowerCase().includes(s)||String(e.a).includes(s.replace(',','.'));
function qAllRows(){const s=String(q).toLowerCase().replace(/^#/,'');let L=(S.exp||[]).filter(e=>!isPlan(e)&&!isCorrE(e)&&!ruHide(e)&&!shOth(e));if(typeof archIn=='function'&&ARCH)L=L.concat(archIn(0,histT()));
  L=L.filter(e=>qMatch(e,s));if(flt!='Alle')L=L.filter(e=>e.b==flt||e.to==flt);if(tflt!='Alle')L=L.filter(e=>e.type==tflt);return L}
function bkSearchAll(){const L=qAllRows().sort((a,b)=>b.t-a.t),by={};L.slice(0,400).forEach(e=>{const d=new Date(e.t),k=d.getFullYear()*100+d.getMonth();(by[k]=by[k]||[]).push(e)});
  const out=L.filter(e=>e.type=='out'),inn=L.filter(e=>e.type=='in'),sum=a=>a.reduce((s,e)=>s+e.a,0);
  const row=e=>e.arch?mmRow0(e).replace('<button class="mmrow" data-id="'+e.id+'"','<button class="mmrow" data-archx="'+e.id+'"'):mmRow(e);
  const head=`<div class="mmcard anac"><div class="anah"><div><b>${L.length} Treffer in allen Zeiträumen</b><span>${out.length?'Ausgaben '+eur0(sum(out)):''}${out.length&&inn.length?' · ':''}${inn.length?'Einnahmen '+eur0(sum(inn)):''}${!L.length?'Nichts gefunden.':''}</span></div></div>
   <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="chip" data-qmon="1">Nur dieser Monat</button>${out.length?`<button class="chip" data-ansb="grp:">Als Anschaffung eintragen</button><button class="chip" data-ansb="grpall:">Als Gruppe eintragen</button>`:''}</div></div>`;
  return head+Object.keys(by).sort((a,b)=>b-a).map(k=>{const es=by[k],d=new Date(es[0].t),o=es.filter(e=>e.type=='out');
    return `<div class="sh" style="margin-top:10px"><span>${d.toLocaleDateString('de-DE',{month:'long',year:'numeric'})}</span><span class="a-s">${es.length}${o.length?' · −'+eur0(sum(o)):''}</span></div><div class="mmcard">${es.map(row).join('')}</div>`}).join('')+(L.length>400?`<div class="note">Die neuesten 400 von ${L.length} Treffern. Suche eingrenzen, um mehr zu sehen.</div>`:'')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qmon]');if(b){qMon=b.dataset.qmon=='1';render()}});
function dLab(d){const t=new Date(),y=new Date(t.getFullYear(),t.getMonth(),t.getDate()-1),w=WDS[d.getDay()]+' '+d.getDate()+'.'+(d.getMonth()+1)+'.'+(d.getFullYear()!=t.getFullYear()?d.getFullYear():'');return d.toDateString()==t.toDateString()?'Heute · '+w:d.toDateString()==y.toDateString()?'Gestern · '+w:w}
function dayBlocks0(L){if(!L.length)return '<div class="mmcard"><div class="empty">Keine Buchungen.</div></div>';
  const by={};L.slice().sort((a,b)=>b.t-a.t).forEach(e=>{const k=new Date(e.t).toDateString();(by[k]=by[k]||[]).push(e)});const RK={in:0,tr:1,out:2};Object.values(by).forEach(es=>es.sort((a,b)=>((RK[a.type]??1)-(RK[b.type]??1))||((+b.a||0)-(+a.a||0))||(b.t-a.t)));
  let hs=false;const ht=histT();const fl=flt!='Alle'||tflt!='Alle'||!!q;return Object.entries(by).map(([k,es0])=>{const es=fl?es0:es0.filter(e=>e.type!='tr'),trH=fl?'':trBundle(es0.filter(e=>e.type=='tr'),k),d=new Date(k),inc=es.filter(e=>e.type=='in'&&!isCorrE(e)).reduce((s,e)=>s+e.a,0),out=es.filter(e=>e.type=='out'&&!isCorrE(e)).reduce((s,e)=>s+e.a+ruA(e),0),we=d.getDay();
    const hh=d.getTime()<ht,sep=hh&&!hs?(hs=true,`<div class="histsep">Vor dem ${new Date(ht).toLocaleDateString('de-DE')} · historisch, zählt nicht in Auswertungen</div>`):'';
    return sep+`<div class="mmcard${hh?' hist':''}"><div class="dayh dayh2"><span class="dlab">${dLab(d)}</span>
     <span class="in">${inc?eur(inc):''}</span><span class="out">${out?eur(out):''}</span></div>${es.map(mmRow).join('')}${trH}</div>`}).join('')}
const kw=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/864e5+1)/7)};
function sumWeeks(p){const ws=[];let s=new Date(p.s);s=new Date(s.getFullYear(),s.getMonth(),s.getDate()-((s.getDay()+6)%7));while(s<p.e){const e=new Date(s.getFullYear(),s.getMonth(),s.getDate()+7);ws.push([Math.max(s,p.s),Math.min(e,p.e),+s]);s=e}return ws}
function viewSumme(p){const WS=sumWeeks(p);let R=sumR!='m'?WS.find(w=>w[0]+','+w[1]==sumR):null;if(!R)sumR='m';
  const inR=(e,r)=>e.t>=r[0]&&e.t<r[1],fd2=t=>new Date(t).getDate()+'.',wl=w=>`KW ${kw(new Date(w[2]))} · ${fd2(w[0])}–${dayAt(w[1],-1).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}`;
  const sel=`<label class="ssel"><span>Zeitraum</span><select id="sumR" aria-label="Zeitraum"><option value="m" ${R?'':'selected'}>Ganzer Monat</option>${WS.map(w=>`<option value="${w[0]},${w[1]}" ${R&&w[0]==R[0]?'selected':''}>${wl(w)}${now>=w[0]&&now<w[1]?' (diese Woche)':''}</option>`).join('')}</select></label>`;
  if(R)return sel+viewSummeW(p,R);
  return sel+viewSummeM(p)}
function viewSummeW(p,R){const RP=[new Date(new Date(R[0]).setDate(new Date(R[0]).getDate()-7)).getTime(),R[0]],days=Math.round((R[1]-R[0])/864e5),L=S.exp.filter(e=>e.t>=R[0]&&e.t<R[1]&&!isPlan(e)&&!isCorrE(e)),LP=S.exp.filter(e=>e.t>=RP[0]&&e.t<RP[1]&&!isPlan(e)&&!isCorrE(e));
  const ci=flowSum(L).inc,co=flowSum(L).out,pi=flowSum(LP).inc,po=flowSum(LP).out;
  const ch=(a,b)=>b?Math.round((a-b)/b*100):0,byA={},trs={};L.filter(e=>e.type=='out').forEach(e=>byA[e.b]=(byA[e.b]||0)+e.a);
  L.filter(e=>e.type=='tr').forEach(e=>{const k=e.b+' → '+e.to;trs[k]=(trs[k]||0)+e.a});const mxA=Math.max(...Object.values(byA),1);
  return `<div class="sec"><div class="sh">Budgetstatus dieser Woche</div><div class="mmcard">${BUDG.filter(b=>!isStock(b)).map(b=>{const c=calc(b,off),t=c.total*days/p.len,u=L.filter(e=>e.type=='out'&&e.b==b).reduce((q,e)=>q+e.a,0),r=t-u;return `<div class="srow"><div class="srow-h"><span>${esc(b)}</span>${r<0?`<span class="badge" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:color-mix(in srgb,var(--warn) 70%,var(--fg))">${eur0(-r)} über Wochenplan</span>`:''}<span class="${r<0?'out':''}">${eur(u)} / ${eur0(t)}</span></div>
    <div class="bar" style="height:8px"><i style="width:${Math.max(0,Math.min(r/(t||1)*100,100)).toFixed(0)}%;background:${COL[b]}"></i></div></div>`}).join('')}</div></div>
  <div class="sec"><div class="sh">Vergleich zur Vorwoche</div><div class="mmcard"><div class="cmp"><span></span><b>KW ${kw(new Date(R[2]))}</b><b>Vorwoche</b><b>Änderung</b>
    <span>Einnahmen</span><span class="in">${eur0(ci)}</span><span>${eur0(pi)}</span><span>${pi?(ch(ci,pi)>0?'+':'')+ch(ci,pi)+' %':'–'}</span>
    <span>Ausgaben</span><span class="out">${eur0(co)}</span><span>${eur0(po)}</span><span class="${ch(co,po)>0?'out':'in'}">${po?(ch(co,po)>0?'+':'')+ch(co,po)+' %':'–'}</span></div></div>
    ${now>=R[0]&&now<R[1]?'<div class="note">Die laufende Woche ist noch nicht vorbei.</div>':''}</div>
  <div class="sec"><div class="sh">Ausgaben nach Konto</div><div class="mmcard">${Object.entries(byA).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)}</span><span></span><span class="out">${eur(v)}</span></div><div class="bar" style="height:6px"><i style="width:${(v/mxA*100).toFixed(0)}%;background:${COL[k]||'var(--muted)'}"></i></div></div>`).join('')||'<div class="empty">Keine Ausgaben.</div>'}</div></div>
  ${Object.keys(trs).length?`<div class="sec"><div class="sh">Umbuchungen</div><div class="mmcard">${Object.entries(trs).map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)}</span><span></span><span>${eur(v)}</span></div></div>`).join('')}</div></div>`:''}
  <button class="btn soft" data-wk="${R[0]},${R[1]}">Buchungen dieser Woche anzeigen</button>`}
function viewSummeM(p){const L=S.exp.filter(e=>inP(e,p)&&!isCorrE(e)&&(off>0||!isPlan(e))),pp=period(off-1),LP=S.exp.filter(e=>inP(e,pp)&&!isCorrE(e)&&!isPlan(e));
  const ci=flowSum(L).inc,co=flowSum(L).out,pi=flowSum(LP).inc,po=flowSum(LP).out;
  const ch=(a,b)=>b?Math.round((a-b)/b*100):0,byA={},trs={};L.filter(e=>e.type=='out').forEach(e=>byA[e.b]=(byA[e.b]||0)+e.a);
  L.filter(e=>e.type=='tr').forEach(e=>{const k=e.b+' → '+e.to;trs[k]=(trs[k]||0)+e.a});const mxA=Math.max(...Object.values(byA),1);
  return `<div class="sec"><div class="sh">Budgetstatus</div><div class="mmcard">${BUDG.map(b=>{const c=calc(b,off),st=stat(c);return `<div class="srow"><div class="srow-h"><span>${esc(b)}</span>${badge(st)}<span class="${st.k=='bad'?'out':''}">${eur(c.used)} / ${eur0(c.total)}</span></div>
    <div class="bar" style="height:8px"><i style="width:${Math.max(0,Math.min((1-c.pct)*100,100)).toFixed(0)}%;background:${COL[b]}"></i></div></div>`}).join('')}</div></div>
  <div class="sec"><div class="sh">Vergleich zum Vormonat</div><div class="mmcard"><div class="cmp"><span></span><b>${p.m.toLocaleDateString('de-DE',{month:'short'})}</b><b>${pp.m.toLocaleDateString('de-DE',{month:'short'})}</b><b>Änderung</b>
    <span>Einnahmen</span><span class="in">${eur0(ci)}</span><span>${eur0(pi)}</span><span>${pi?(ch(ci,pi)>0?'+':'')+ch(ci,pi)+' %':'–'}</span>
    <span>Ausgaben</span><span class="out">${eur0(co)}</span><span>${eur0(po)}</span><span class="${ch(co,po)>0?'out':'in'}">${po?(ch(co,po)>0?'+':'')+ch(co,po)+' %':'–'}</span></div></div>
    ${off==0?'<div class="note">Der laufende Monat ist noch nicht vorbei.</div>':''}</div>
  <div class="sec"><div class="sh">Ausgaben nach Konto</div><div class="mmcard">${Object.entries(byA).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)}</span><span></span><span class="out">${eur(v)}</span></div><div class="bar" style="height:6px"><i style="width:${(v/mxA*100).toFixed(0)}%;background:${COL[k]||'var(--muted)'}"></i></div></div>`).join('')||'<div class="empty">Keine Ausgaben.</div>'}</div></div>
  ${Object.keys(trs).length?`<div class="sec"><div class="sh">Umbuchungen</div><div class="mmcard">${Object.entries(trs).map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)}</span><span></span><span>${eur(v)}</span></div></div>`).join('')}</div></div>`:''}`}
document.addEventListener('click',e=>{if(!e.target.closest)return;if(e.target.closest('[data-qclr]')){q='';render();return}const c=e.target.closest('[data-qcat]');if(c){q=q==c.dataset.qcat?'':c.dataset.qcat;qMon=!!q;render()}});
/* v627: Buchungskopf rechnet wie Heute: Budgets übrig − Geplantes + offene Rückzahlungen (todayFree/calc), Geldfluss nur als Info */
// Abschlussbuchungen verändern die echten Salden. Nur für den Rückblick
// beide Seiten zurückrechnen. Überträge im Folgemonat bleiben unverändert.
const isClosingTransfer=e=>e.type==='tr'&&!e.alloc&&!!(e.closeOf||e.roll);
// Eine gebuchte Zuteilung ersetzt den Planbetrag, sie ist kein zusätzlicher Zugang.
// Korrektur nur für den Bericht, auch für mitgenommene Salden aus früheren Monaten.
function reportBudgetDelta(b,o,memo){
  const p=period(o),key=b+'|'+o;
  if(memo.has(key))return memo.get(key);
  const assigned=S.exp.filter(e=>e.type==='tr'&&e.alloc&&e.to===b&&inP(e,p)&&!isPlan(e)&&!isCorrE(e));
  const base=budFor(b,p);
  let actual=base,estimated=false;
  if(assigned.length)actual=assigned.reduce((s,e)=>s+e.a,0);
  else if(!chgGet('b',b,p)){
    estimated=true;
    const rates=(S.rec||[]).filter(r=>r.type==='tr'&&r.alloc&&r.to===b&&(r.every||1)===1&&
      (!r.start||r.start<ymd(+p.e))&&(!r.end||r.end>=ymd(+p.s)));
    if(rates.length===1&&rates[0].hist?.length){
      const until=ymd(+p.e);
      const entry=rates[0].hist.filter(h=>!h.ab||h.ab<until).sort((x,y)=>(x.ab||'').localeCompare(y.ab||'')).pop();
      if(entry&&Number.isFinite(entry.a)){actual=entry.a;estimated=false}
    }
  }
  const prior=isCarry(acc(b))&&+p.s>S.since?reportBudgetDelta(b,o-1,memo):null;
  const result={delta:actual-base+(prior?.delta||0),estimated:estimated||!!prior?.estimated};
  memo.set(key,result);
  return result;
}
function monthEndBalance(bs,o,memo=new Map()){
  const p=period(o),budgets=bs.filter(b=>!isK(b)&&!isStock(b));
  let balance=0,moved=0,received=0,estimated=false;
  for(const b of budgets){
    const c=calc(b,o);
    balance+=c.rest;
    if(+p.e<=Date.now()){
      const history=reportBudgetDelta(b,o,memo);
      balance+=history.delta;
      estimated=estimated||history.estimated;
    }
    for(const e of c.list){
      if(!isClosingTransfer(e))continue;
      if(e.b===b)moved+=e.a;
      if(e.to===b)received+=e.a;
    }
  }
  const cents=v=>Math.round(v*100)/100;
  return {p,estimated,ended:+p.e<=Date.now(),rest:cents(balance+moved-received),
    moved:cents(moved),received:cents(received),balance:cents(balance)};
}
function bkFree(LA,off){const r2=v=>Math.round(v*100)/100,end=off<0?monthEndBalance(TOTM,off):null,
  tot=end?end.rest:r2(TOTM.reduce((s,b)=>s+calc(b,off).rest,0));let plan=0,rf=0,hz=0;if(off==0){const T=todayFree();plan=r2(T.plan);rf=r2(T.rf);hz=T.hz}
  const FS=flowSum(LA),sale=r2(LA.filter(e=>isSparIn(e)).reduce((s,e)=>s+e.a,0));
  return{off,tot,plan,rf,hz,end,free:r2(tot-plan+rf),inc:r2(FS.inc-sale),out:FS.out,sv:r2(FS.sv-sale),sale}}
/* v795: Kopf der Buchungen als kompakte Kachel wie auf Heute und den Konto-Seiten */
function lkTile(v,lab,lk,eq,K){return `<div class="ktile klk"><div class="kx-l"><span>${lab}</span>${lk?`<button class="kx-go" data-lvgo="Prognose" aria-label="Monatsprognose öffnen">Prognose ›</button>`:''}</div><div class="kx-n${v<0?' neg':''}">${eurD(v)}</div>${eq?`<div class="kx-e">${eq}</div>`:''}<div class="kx-k${K.length>4?' k5':''}">${K.map(([l,b,c,t])=>`<div${t?` title="${t}"`:''}><b class="${c||''}">${b}</b><span>${l}</span></div>`).join('')}</div></div>`}
function heroFree(N){const pt=[[N.tot,'Budgets'],[-N.plan,'geplant'],[N.rf,'Rückzahlungen']].filter((x,i)=>!i||x[0]);
  return lkTile(N.free,N.off<0?(N.end?.estimated?'Übrig am Monatsende (geschätzt)':'Übrig am Monatsende'):N.hz?'Frei bis Zuteilung':'Frei bis Monatsende',N.off==0,N.end&&(N.end.moved||N.end.received)?[N.end.moved?'Umgebucht '+eur(N.end.moved):'',N.end.received?'Erhalten '+eur(N.end.received):'','Danach '+eur(N.end.balance)].filter(Boolean).join(' · '):pt.length>1?pt.map(([v,l],i)=>`<span>${i?(v<0?'− ':'+ '):v<0?'−':''}<b>${eur(Math.abs(v))}</b> ${l}</span>`).join(' '):'',
    [['Einnahmen',eur0(N.inc)],['Ausgaben',eur0(N.out)],...(N.sv?[['Gespart',eur0(N.sv)]]:[]),...(N.sale?[['Verkäufe',eur0(N.sale),'','Verkäufe aus Vermögen, nicht in Einnahmen']]:[])])}
function heroSum(i,o,sv,pl,fut,lk){const b=Math.round((i-o-(sv||0)+(pl||0))*100)/100;
  return lkTile(b,fut?'Geplant im Zeitraum':b<0?'Mehr ausgegeben als eingenommen':pl?'Übrig nach Geplantem':'Übrig im Zeitraum',lk,'',[['Einnahmen',eur0(i)],['Ausgaben',eur0(o)],...(sv?[['Gespart',eur0(sv)]]:[]),...(pl?[['Geplant',(pl<0?'−':'+')+eur0(Math.abs(pl))]]:[])])}
function viewList(){const p=period(off);let L=expV(p.s.getTime(),p.e.getTime()).filter(e=>inP(e,p));
  const skE=e=>((e.type=='in'||e.type=='out')&&isSinkN(e.b))||(e.type=='tr'&&(isSinkN(e.to)||isSinkN(e.b)))/* v626: Sinking Funds (Bestand) steht nicht in der Buchungsliste und nicht im Kopf */;
  if(flt!='Alle')L=L.filter(e=>e.b==flt||e.to==flt);/* v647: Sinking-Buchungen stehen wieder in der Liste (Bestandsbuchung), nur die Kopfrechnung lässt sie weg */
  if(q=='#lade')L=L.filter(e=>e.kwh>0||isCharge(e));else if(q){const s=q.toLowerCase().replace(/^#/,'');L=L.filter(e=>[e.n,e.c,e.p,e.bz,e.b,e.sc,(e.tg||[]).join(' ')].join(' ').toLowerCase().includes(s)||String(e.a).includes(s.replace(',','.')))}
  if(tflt!='Alle')L=L.filter(e=>e.type==tflt);
  const nH=L.filter(isHistE).length;if(!S.histShow)L=L.filter(e=>!isHistE(e));const hbar=nH?`<button class="chip histtg" id="histTg">${I('calendar',13)} ${S.histShow?'Historie ausblenden':'Historie zeigen ('+nH+')'}</button>`:'';
  const LW=wk?L.filter(e=>e.t>=wk[0]&&e.t<wk[1]):L;
  const LA=(off>0?LW:LW.filter(e=>!isPlan(e))).filter(e=>!skE(e)),FS=flowSum(LA),out=FS.out,inc=FS.inc,sv=FS.sv,pl=off>0?0:Math.round((flowSum(LW.filter(e=>isPlan(e)&&!isCorrE(e)&&!skE(e))).rest+(tab=='list'&&!curB?rfPlanSum(period(0)):0))*100)/100;
  const fAct=flt!='Alle'||tflt!='Alle'||!!q||!!wk;
  const NF=!fAct&&off<=0&&flt=='Alle'?bkFree(LA,off):null;const bal=NF?NF.free:inc-out-sv+pl;const head0=appbar({title:'Buchungen',month:true,mlab:true,right:`<span class="hc-cx ${bal<0?'out':'in'}" title="Einnahmen − Ausgaben − Gespart">${eur(bal)}</span>`,left:`<button class="ab-ic ${showF||fAct?'act':''}" id="fBtn" aria-label="Suchen und filtern">${I('search',21)}</button>`});
  const qc=q?(Object.values(S.cats||{}).flat().map(x=>x&&x[0]).find(c=>c&&c.toLowerCase()==q.toLowerCase())||null):null;
  const tc=(()=>{const by={};LA.filter(e=>e.type=='out'&&e.c&&!isCorrE(e)).forEach(e=>by[e.c]=(by[e.c]||0)+e.a);return Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0])})();if(qc&&!tc.includes(qc))tc.unshift(qc);
  const scn=S.scnOff||!qc?'':`<div class="lscene" style="--sky:${scnSky(qc?scnPick(qc,flt!='Alle'?flt:null,tflt):'all',qc?catCol(qc):null)}">${scene(qc?scnPick(qc,flt!='Alle'?flt:null,tflt):'all',qc?catCol(qc):null)}<span class="lscene-l">${qc?I(scnIco(qc)||'dot',14)+esc(qc):'Alle Kategorien'}</span></div>`;
  const qch=tc.length?`<div class="qcats"><button class="chip ${qc?'':'on'}" data-qclr="1">Alle</button>${tc.map(c=>`<button class="chip ${qc==c?'on':''}" data-qcat="${esc(c)}" style="--cc:${catCol(c)}">${I(scnIco(c)||'dot',15)}${esc(c)}</button>`).join('')}</div>`:'';
  const head=scn+head0;
  const hero=(i,o)=>NF?heroFree(NF):heroSum(i,o,sv,pl,off>0,off>0&&!fAct);
  const sum=(i,o)=>`<div class="mmsum1" aria-label="Einnahmen, Ausgaben, Saldo">${off>0?'<span class="pl1">geplant</span>':''}<span class="in">+${eur(i)}</span><span class="out">−${eur(o)}</span><b class="${i-o<0?'out':''}">= ${eur(i-o)}</b></div>`;
  const filt=!(showF||fAct)?'':`<div class="fpanel"><label class="search" for="q">${I('search',17)}<input id="q" type="search" placeholder="Suchen: Notiz, Kategorie, Person, Betrag" value="${esc(q)}"></label>
  ${fltSeg()}
  <div class="seg" id="tflt">${[['Alle','Alle Arten'],['out','Ausgaben'],['in','Einnahmen'],['tr','Umbuchungen']].map(x=>`<button class="${tflt==x[0]?'on':''}" data-f="${x[0]}">${x[1]}</button>`).join('')}</div>
  ${wk?`<button class="chip" id="wkClr" style="align-self:flex-start">Woche ${new Date(wk[0]).toLocaleDateString('de-DE',{day:'numeric',month:'short'})} – ${dayAt(wk[1],-1).toLocaleDateString('de-DE',{day:'numeric',month:'short'})} ✕</button>`:''}${q&&qMon?'<button class="chip" data-qmon="0" style="align-self:flex-start">In allen Zeiträumen suchen</button>':''}${fAct?'<button class="link" id="fClr" style="align-self:flex-start">Filter zurücksetzen</button>':''}</div>`;
  if(!q)qMon=false;
  if(q&&q!='#lade'&&!qMon)return head+`<div class="lsplit"><aside class="lside">${filt}</aside><div class="days">${bkSearchAll()}</div></div>`;
  if(listV=='Woche'){const ws=[];let s=new Date(p.s);s=new Date(s.getFullYear(),s.getMonth(),s.getDate()-((s.getDay()+6)%7));
    while(s<p.e){const e=new Date(s.getFullYear(),s.getMonth(),s.getDate()+7),a0=Math.max(s,p.s),a1=Math.min(e,p.e),LL=L.filter(x=>x.t>=a0&&x.t<a1);
      ws.push({a0,a1,i:LL.filter(x=>x.type=='in').reduce((q,x)=>q+x.a,0),x:LL.filter(x=>x.type=='out').reduce((q,x)=>q+x.a,0),cur:now>=s&&now<e});s=e}
    const mx=Math.max(...ws.map(w=>Math.max(w.i,w.x)),1),wb=budOf(TOTM)*7/p.len;
    return head+sum(inc,out)+`<div class="mmcard">${ws.map(w=>`<button class="mrow ${w.cur?'curw':''}" data-wk="${w.a0},${w.a1}"><span class="mlab"><b>${new Date(w.a0).getDate()}.–${dayAt(w.a1,-1).getDate()}.</b><small>${w.cur?'diese Woche':'KW '+kw(new Date(w.a0))}</small></span>
     <span class="mbars"><i class="in" style="width:${(w.i/mx*100).toFixed(1)}%"></i><i class="out" style="width:${(w.x/mx*100).toFixed(1)}%"></i></span>
     <span class="mval"><span class="in">${eur0(w.i)}</span><span class="out">${eur0(w.x)}</span></span></button>`).join('')}</div>
    `}
  if(listV=='Summe')return head+viewSumme(p);
  if(listV=='Prognose')return head+`<button class="chip pm-back" data-lvgo="Täglich">‹ Buchungen</button>`+pmChartH(off)+wasKommtH(off);
  if(listV=='Monat'){const rows=[];for(let i=0;i<12;i++){const o=off-i,pp=period(o),LL=S.exp.filter(e=>inP(e,pp)&&(flt=='Alle'||e.b==flt));
      rows.push({o,pp,i:LL.filter(e=>e.type=='in').reduce((s,e)=>s+e.a,0),x:LL.filter(e=>e.type=='out').reduce((s,e)=>s+e.a,0)})}
    const mx=Math.max(...rows.map(r=>Math.max(r.i,r.x)),1);
    return head+`${fltSeg()}
    <div class="mmcard">${rows.map(r=>`<button class="mrow" data-mo="${r.o}"><span class="mlab"><b>${r.pp.m.toLocaleDateString('de-DE',{month:'short'})}</b><small>${r.pp.m.getFullYear()}</small></span>
     <span class="mbars"><i class="in" style="width:${(r.i/mx*100).toFixed(1)}%"></i><i class="out" style="width:${(r.x/mx*100).toFixed(1)}%"></i></span>
     <span class="mval"><span class="in">${eur0(r.i)}</span><span class="out">${eur0(r.x)}</span><span class="${r.i-r.x<0?'out':''}" style="font-weight:600">${eur0(r.i-r.x)}</span></span></button>`).join('')}</div>`}
  const lcats=(()=>{const by={},rf={};S.exp.forEach(y=>{if(y.rfOf)rf[y.rfOf]=(rf[y.rfOf]||0)+y.a});/* v762: Rückzahlungen netto, wie in den Auswertungen */LA.filter(e=>e.type=='out'&&!isCorrE(e)).forEach(e=>by[e.c]=(by[e.c]||0)+Math.max(0,e.a-(rf[e.id]||0)));const cs=Object.entries(by).filter(x=>x[1]>0.004).sort((a,b)=>b[1]-a[1]).slice(0,6);if(!cs.length)return '';const mx=cs[0][1];
    return `<div class="lcats"><div class="sh">Ausgaben nach Kategorie</div>${cs.map(([c,a])=>`<button class="lcat" data-lcat="${esc(c)}" style="--cc:${catCol(c)}"><span class="lcat-n">${esc(c)}</span><b>${eur0(a)}</b><i><em style="width:${(a/mx*100).toFixed(1)}%"></em></i></button>`).join('')}</div>`})();
  const [ph,rest]=dayBlocks(LW,1);return head+`<div class="lsplit"><aside class="lside">${hero(inc,out)+filt+hbar+ph+lcats}</aside><div class="days">${rest}</div></div>${toolBar(['docs'])}`}
function donut(parts){const tot=parts.reduce((s,x)=>s+x.v,0);if(!tot)return '<div class="empty">Keine Ausgaben in diesem Zeitraum.</div>';
  let a=-Math.PI/2,paths='';const R=70,r=44,c=90;
  parts.forEach(x=>{const f=x.v/tot,a2=a+f*Math.PI*2-.0001,lg=f>.5?1:0;
    const p=(ang,rr)=>`${(c+rr*Math.cos(ang)).toFixed(2)} ${(c+rr*Math.sin(ang)).toFixed(2)}`;
    paths+=`<path d="M${p(a,R)} A${R} ${R} 0 ${lg} 1 ${p(a2,R)} L${p(a2,r)} A${r} ${r} 0 ${lg} 0 ${p(a,r)}Z" fill="${x.col}" stroke="var(--card)" stroke-width="1.5" style="cursor:pointer" data-tip="${esc(tcHead(esc(x.k||''))+tcRow('',x.v,'')+`<span class="tr">${Math.round(f*100)} %</span>`)}"/>`;a=a2});
  return `<svg viewBox="0 0 180 180" style="max-width:220px;display:block;margin:0 auto" role="img" aria-label="Ausgaben nach Kategorie">${paths}
   <text x="90" y="86" text-anchor="middle" font-size="11" style="fill:var(--muted)">Ausgaben</text><text x="90" y="104" text-anchor="middle" font-size="16" font-weight="700">${eur0(tot)}</text></svg>`}
const nice=v=>{v=Math.max(v,1);const m=Math.pow(10,Math.floor(Math.log10(v)));const f=v/m;return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:f<=6?6:f<=8?8:10)*m};
/* v607: Diagrammbreite – auf breiten Bildschirmen in echter Breite zeichnen, damit Schrift nicht mitwächst */
const chW=()=>innerWidth>=1000?760:innerWidth>=700?600:340;
const chWb=()=>innerWidth>=1000?520:innerWidth>=700?460:340;/* Spalten-Diagramme (Balken/Linien): Breite ≈ Spaltenbreite, Schrift bleibt 10–11 px */
const eyeBtn=()=>`<button class="eyeb" data-eye aria-label="${depShow?'Werte verbergen':'Werte anzeigen'}" title="${depShow?'Werte verbergen':'Werte für diesen Besuch anzeigen'}">${I(depShow?'eyeoff':'eye',18)}</button>`;
const axf=v=>(Math.abs(v)>=1e6?(v/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' Mio':Math.abs(v)>=1000?(v/1000).toLocaleString('de-DE',{maximumFractionDigits:1})+'k':Math.round(v).toLocaleString('de-DE'))+' €';
/* Doppeltipp an den oberen Bildschirmrand → nach oben scrollen (Seite bzw. offenes Fenster) */
(()=>{let lastT=0,lastY=0;const sa=()=>{const v=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0;return Math.max(v,0)},zone=()=>Math.max(sa(),20)+16;
  const toTop=()=>{const top=[...document.querySelectorAll('#sheetRoot .sheet-b,#asstRoot .ash-b,.asst-b')].filter(el=>el.scrollTop>0),main=[...document.querySelectorAll('.mm,#app,main')].filter(el=>el.scrollTop>0);(top.length?top:main).forEach(el=>el.scrollTo({top:0,behavior:'smooth'}));if(!top.length)window.scrollTo({top:0,behavior:'smooth'});try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
  document.addEventListener('touchend',e=>{const t=e.changedTouches&&e.changedTouches[0];if(!t||t.clientY>zone()){lastT=0;return}const now0=Date.now();if(now0-lastT<380&&Math.abs(t.clientY-lastY)<30){lastT=0;toTop()}else{lastT=now0;lastY=t.clientY}},{passive:true});
  document.addEventListener('dblclick',e=>{if(e.clientY<=zone())toTop()})})();
/* Zwei-Finger-Zoom sperren (iOS) */
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});
const kfmt=v=>Math.abs(v)>=1e6?(v/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' Mio':Math.abs(v)>=1000?(v/1000).toLocaleString('de-DE',{maximumFractionDigits:1})+'k':Math.round(v);
const TCR={};let tcN=0,tcCur=null,tcDrag=false;
const tcHead=t=>t?`<span class="th">${t}</span>`:'',tcRow=(n,v,c,mask)=>`<span class="tr">${c?`<i style="background:${c}"></i>`:''}${n?esc(n)+' ':''}<b>${mask?'•••':(typeof v=='number'?eur(v):v)}</b></span>`;
function tcWrap(svg,o){const id='tc'+(++tcN);TCR[id]=o;const k=Object.keys(TCR);if(k.length>400)delete TCR[k[0]];return `<div class="tc" data-tc="${id}">${svg}<div class="tc-g"></div></div>`}
const tcX=h=>` data-tip="${esc(h)}" data-tipx="1" style="cursor:pointer"`;
function tcPill(){let p=document.getElementById('tcPill');if(!p){p=document.createElement('div');p.id='tcPill';p.setAttribute('role','status');document.body.appendChild(p)}return p}
function tcPlace(html,x,y,yb){const p=tcPill();p.innerHTML=html;p.style.display='flex';const w=p.offsetWidth,h=p.offsetHeight;let l=Math.max(8,Math.min(innerWidth-w-8,x-w/2)),t=y-h-10;if(t<8)t=(yb||y)+(yb?8:18);p.style.left=l+'px';p.style.top=t+'px'}
function tcHide(){const p=document.getElementById('tcPill');if(p)p.style.display='none';document.querySelectorAll('.gmk').forEach(k=>k.style.display='none');document.querySelectorAll('.tc-g').forEach(g=>g.style.display='none');tcCur=null}
function tcShow(el,cx,cy){const o=TCR[el.dataset.tc];if(!o)return;const svg=el.querySelector('svg');if(!svg)return;const r=svg.getBoundingClientRect(),sc=Math.min(r.width/o.W,r.height/o.H),sx=o.ns?r.width/o.W:sc,sy=o.ns?r.height/o.H:sc,ox=r.left+(r.width-o.W*sx)/2,oy=r.top+(r.height-o.H*sy)/2,vx=(cx-ox)/sx,vy=(cy-oy)/sy,P=o.ys||o.xs,vv=o.ys?vy:vx;
  let bi=-1,bd=1e9;P.forEach((x,i)=>{if(typeof o.tips!='function'&&o.tips[i]==null)return;const d=Math.abs(x-vv);if(d<bd){bd=d;bi=i}});if(bi<0){tcHide();return}
  document.querySelectorAll('.tc-g').forEach(g=>{if(!el.contains(g))g.style.display='none'});
  const g=el.querySelector('.tc-g'),er=el.getBoundingClientRect(),bw=(o.bw||0)*sc;let px,py;
  if(o.ys){const gy=oy+o.ys[bi]*sc;g.style.cssText=`display:block;left:${ox-er.left}px;width:${o.W*sc}px;top:${gy-er.top-bw/2-3}px;height:${bw+6}px`;g.className='tc-g band';px=cx;py=gy-bw/2}
  else{const gx=ox+o.xs[bi]*sx;g.style.cssText=`display:block;left:${gx-er.left-(bw?bw/2+2:1)}px;width:${bw?bw+4:2}px;top:${oy+o.y1*sy-er.top}px;height:${(o.y0-o.y1)*sy}px`;g.className='tc-g'+(bw?' band':'');px=gx;py=oy+o.y1*sy}
  o.last=bi;tcPlace(typeof o.tips=='function'?o.tips(bi):o.tips[bi],px,py);tcCur=el;if(o.pick)try{o.pick(bi)}catch(e){}}
function barTip(bar){if(bar.dataset.tip)return bar.dataset.tip;const row=bar.closest('.cell,.srow,.dep,.slide,.card,button,li')||bar.parentElement;
  const lab=row.querySelector('.t>div:first-child,.srow-h>span:first-child,.lbl,.t b,b,strong');const lt=lab?lab.textContent.trim().slice(0,40):'';
  let am='';const walk=n=>{if(am||n===bar||bar.contains(n))return;if(n.nodeType==3){const m=n.textContent.match(/[−+-]?\s?\d[\d.]*(,\d+)?\s?€/);if(m&&!(lab&&lab.contains(n)))am=m[0]}else n.childNodes.forEach(walk)};walk(row);
  const i=bar.querySelector('i');const pc=i?parseFloat(i.style.width||i.dataset.to||'0'):0;
  return tcHead(esc(lt))+(am?`<span class="tr"><b>${esc(am)}</b></span>`:'')+`<span class="tr">${Math.round(pc)} %</span>`}
function tcInit(){if(window.__tc)return;window.__tc=1;
  const act=h=>{for(let n=h;n&&n!==document.body;n=n.parentElement){if(n.matches('button,a,input,select,textarea,label,[role=button],[onclick]')||n.onclick)return true;if([...n.attributes].some(x=>x.name.startsWith('data-')&&!['data-fx','data-tip'].includes(x.name)))return true;if(n.matches('.mmcard,.group,.sec'))break}return false};
  const hit=(x,y)=>{for(const dy of [0,-7,7,-13,13]){const e=document.elementFromPoint(x,y+dy);const b=e&&e.closest&&e.closest('.bar,.sbar');if(b)return b}const e=document.elementFromPoint(x,y),h=e&&e.closest&&e.closest('.fillrow,.fillcard');if(h&&!act(e)){const b=h.querySelector(':scope>.bar,:scope .bar');if(b)return b}return null};
  document.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('.tc');if(t){tcDrag=true;tcShow(t,e.clientX,e.clientY);return}
    const gg=e.target.closest&&e.target.closest('svg.gg');if(gg){const g=JSON.parse(gg.dataset.g),m=gg.getScreenCTM().inverse(),pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m),dx=pt.x-100,dy=92-pt.y,rr=Math.hypot(dx,dy);
      const again=window.__gOpen===gg&&document.getElementById('tcPill')&&document.getElementById('tcPill').style.display!='none';
      let f=rr<38?null:Math.max(0,Math.min(1,1-Math.atan2(Math.max(dy,0),dx)/Math.PI));const today=g.idx>0&&g.idx<=g.len?g.idx:g.len,d=f==null?today:Math.max(1,Math.min(g.len,Math.ceil((1-f)*g.len)));
      if(again&&f==null){window.__gOpen=null;window.__tcBar=null;tcHide();return}
      tcHide();const k=gg.querySelector('.gmk');if(k){const a=Math.PI*(d-.5)/g.len,r1=60,r2=96;k.setAttribute('x1',(100+r1*Math.cos(a)).toFixed(1));k.setAttribute('y1',(92-r1*Math.sin(a)).toFixed(1));k.setAttribute('x2',(100+r2*Math.cos(a)).toFixed(1));k.setAttribute('y2',(92-r2*Math.sin(a)).toFixed(1));k.style.display=''}
      const br=gg.getBoundingClientRect();tcPlace(gTip(g,d),br.left+br.width/2,br.top+4,br.bottom);tcCur=gg;window.__gOpen=gg;window.__tcBar=gg;return}
    const d=e.target.closest&&e.target.closest('[data-tip]:not(.bar)');if(d&&(d.dataset.tipx||d.closest('svg,.ana-wd,.anach,.sf-dots'))){tcHide();tcPlace(d.dataset.tip,e.clientX,e.clientY);tcCur=d;if(d.dataset.tipx)window.__tcBar=d;return}
    const b=hit(e.clientX,e.clientY);if(b){const r=b.getBoundingClientRect();tcHide();tcPlace(barTip(b),Math.max(r.left,Math.min(r.right,e.clientX)),r.top);tcCur=b;window.__tcBar=b;return}tcHide()},true);
  document.addEventListener('click',e=>{if(window.__tcBar&&(window.__tcBar.dataset&&window.__tcBar.dataset.tipx?e.target.closest&&e.target.closest('[data-tipx]')==window.__tcBar:window.__tcBar.classList.contains('gg')?e.target.closest&&e.target.closest('svg.gg'):hit(e.clientX,e.clientY))){e.stopPropagation();e.preventDefault()}window.__tcBar=null},true);
  document.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('.tc');if(t&&(tcDrag||e.pointerType=='mouse'))tcShow(t,e.clientX,e.clientY);else if(e.pointerType=='mouse'&&tcCur&&tcCur.classList&&tcCur.classList.contains('tc')&&!tcDrag)tcHide()},{passive:true});
  /* v716: Doppelklick auf Monatsbalken öffnet die Buchungen des Monats */
  document.addEventListener('dblclick',e=>{const t=e.target.closest&&e.target.closest('.tc'),o=t&&TCR[t.dataset.tc];if(o&&o.go&&o.last!=null){tcHide();o.go(o.last)}});
  document.addEventListener('pointerup',()=>tcDrag=false);document.addEventListener('pointercancel',()=>tcDrag=false);
  addEventListener('scroll',()=>{if(tcCur)tcHide()},{passive:true,capture:true});addEventListener('resize',tcHide)}
function axLabels(L,y,lo,hi){const w=l=>String(l.t).length*6.4+4,box=l=>{const x=l.a=='start'?l.x:l.a=='end'?l.x-w(l):l.x-w(l)/2;return[x,x+w(l)]};
  const out=[];[...L].sort((a,b)=>(b.on?1:0)-(a.on?1:0)).forEach(l=>{let[a,b]=box(l);if(a<lo){l.x+=lo-a;l.a=l.a=='end'?'start':l.a=='middle'?'start':l.a;[a,b]=box(l)}if(b>hi){l.x-=b-hi;[a,b]=box(l)}
    if(!out.some(o=>{const[c,d]=box(o);return a<d+4&&b>c-4}))out.push(l)});return out}
function lineChart({series,n,labels,refs=[],h=170,w=chWb(),top,tipLab,tips,marks,pick,tipAdd,fit}){const W=w,H=h,x0=34,x1=W-10,y0=H-22,yt=14;
  const allv=series.flatMap(s=>s.pts.filter(v=>v!=null)),mn0=Math.min(0,...allv);let mn=mn0<0?-nice(-mn0*1.05):0,mx=top||nice(Math.max(1,...allv,...refs.map(r=>r.v))*1.05),fst=0;
  if(fit&&allv.length){const lo=Math.min(...allv),hi=Math.max(...allv),sp=(hi-lo)||Math.abs(hi)*.1||1;fst=nice(sp/2)||1;mn=Math.floor((lo-sp*.08)/fst)*fst;mx=Math.ceil((hi+sp*.08)/fst)*fst;if(lo>=0&&mn<0)mn=0;if(mx<=mn)mx=mn+fst}
  const yl=v=>fit?(fst<1?v.toLocaleString('de-DE',{maximumFractionDigits:2})+' €':axf(v)):kfmt(v);
  const sx=i=>x0+(n<=1?0:i/(n-1)*(x1-x0)),sy=v=>y0-(v-mn)/(mx-mn)*(y0-yt);let g='';
  (fit?Array.from({length:Math.round((mx-mn)/fst)+1},(_,j)=>mn+j*fst):mn<0?[mn,0,mx]:[0,.5*mx,mx]).forEach(v=>{g+=`<line x1="${x0}" x2="${x1}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="var(--sep)" stroke-width=".7"/><text x="${x0-5}" y="${(sy(v)+3).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--muted)">${yl(v)}</text>`});
  refs.forEach(r=>g+=`<line x1="${x0}" x2="${x1}" y1="${sy(r.v).toFixed(1)}" y2="${sy(r.v).toFixed(1)}" stroke="${r.col}" stroke-dasharray="4 3" stroke-width="1.2"/><text x="${x1}" y="${(sy(r.v)-4).toFixed(1)}" text-anchor="end" font-size="10" style="fill:${r.col}">${r.label}</text>`);
  series.forEach(s=>{const P=s.pts.map((v,i)=>v==null?null:[sx(i),sy(v)]).filter(Boolean);if(!P.length)return;
    const d='M'+P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    if(s.area)g+=`<path d="${d} L${P[P.length-1][0].toFixed(1)} ${sy(Math.max(0,mn)).toFixed(1)} L${P[0][0].toFixed(1)} ${sy(Math.max(0,mn)).toFixed(1)}Z" fill="${s.col}" opacity=".16"/>`;
    g+=`<path d="${d}" fill="none" stroke="${s.col}" stroke-width="${s.w||2.2}" stroke-linejoin="round" stroke-linecap="round" ${s.dash?`stroke-dasharray="${s.dash}"`:''} opacity="${s.op||1}"/>`;
    if(s.dot){const L=P[P.length-1];g+=`<circle cx="${L[0].toFixed(1)}" cy="${L[1].toFixed(1)}" r="4" fill="${s.col}" stroke="var(--card)" stroke-width="2"/>`}});
  (marks||[]).forEach(m=>{const cx=sx(m.i),cy=sy(m.v);g+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${m.r||5}" fill="${m.col}" stroke="var(--card)" stroke-width="2"/>`;if(m.lab){const tw=m.lab.length*5.3+10,left=cx+tw>W-4,bx=left?cx-tw-4:cx+5,by=cy+(m.dy||-20);g+=`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${tw.toFixed(1)}" height="15" rx="7.5" fill="${m.col}"/><text x="${(bx+5).toFixed(1)}" y="${(by+10.5).toFixed(1)}" font-size="9.5" font-weight="600" style="fill:var(--onpl,#fff)">${esc(m.lab)}</text>`}else if(m.n>1)g+=`<text x="${cx.toFixed(1)}" y="${(cy-9).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" style="fill:${m.col}">${m.n}</text>`});
  axLabels(labels.map(l=>({...l,x:sx(l.i),a:n>1&&l.i==0?'start':n>1&&l.i==n-1?'end':'middle'})),H-6,0,W).forEach(l=>g+=`<text x="${l.x.toFixed(1)}" y="${H-6}" text-anchor="${l.a}" font-size="11" style="fill:${l.on?'var(--fg)':'var(--muted)'}" font-weight="${l.on?700:400}">${l.t}</text>`);
  const TL=i=>tipLab?tipLab(i):((labels.find(l=>l.i==i)||{}).t||''),named=series.filter(s=>s.name),main=series.find(s=>s.dot||s.area)||series[series.length-1];
  const tp=tips||Array.from({length:n},(_,i)=>{const rows=(named.length?named:[main]).filter(s=>s.pts[i]!=null).map(s=>tcRow(s.name||'',s.pts[i],named.length>1?s.col:''));return rows.length?tcHead(TL(i))+rows.join('')+(tipAdd?tipAdd(i)||'':''):null});
  return tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${g}</svg>`,{W,H,xs:Array.from({length:n},(_,i)=>sx(i)),tips:tp,y0,y1:yt,pick})}
function barChart({vals,labels,ref,col,hi,h=150,top,flat,tipLab,tipName,go,ext,plan,tips}){const W=chWb(),H=h,x0=34,x1=W-6,y0=H-20,yt=12,n=vals.length;
  const mx=top||nice(Math.max(1,...vals.map((v,i)=>v+((ext&&ext[i])||0)),...(plan||[]),ref?ref.v:0)*1.08),sy=v=>y0-v/mx*(y0-yt),gw=(x1-x0)/n,bw=Math.max(2,gw*.62);let g='';
  [0,.5,1].forEach(f=>{const v=mx*f;g+=`<line x1="${x0}" x2="${x1}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="var(--sep)" stroke-width=".7"/><text x="${x0-5}" y="${(sy(v)+3).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--muted)">${kfmt(v)}</text>`});
  vals.forEach((v,i)=>{if(v<=0)return;const x=x0+i*gw+(gw-bw)/2,over=ref&&!flat&&v>ref.v;g+=`<rect x="${x.toFixed(1)}" y="${sy(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y0-sy(v)).toFixed(1)}" rx="${Math.min(3,bw/2)}" fill="${over?'var(--bad)':col}" opacity="${hi==null||hi==i?1:.6}"/>`});
  if(ext)ext.forEach((e,i)=>{if(!(e>0))return;const x=x0+i*gw+(gw-bw)/2,t0=sy((vals[i]||0)+e),t1=sy(vals[i]||0);g+=`<rect x="${x.toFixed(1)}" y="${t0.toFixed(1)}" width="${bw.toFixed(1)}" height="${(t1-t0).toFixed(1)}" rx="${Math.min(3,bw/2)}" fill="${col}" opacity=".35" stroke="${col}" stroke-dasharray="3 2"/>`});
  if(plan)plan.forEach((e,i)=>{if(!(e>0)||vals[i]>0)return;const x=x0+i*gw+(gw-bw)/2;g+=`<rect x="${x.toFixed(1)}" y="${sy(e).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y0-sy(e)).toFixed(1)}" rx="${Math.min(3,bw/2)}" fill="${col}" opacity=".18" stroke="${col}" stroke-dasharray="3 2"/>`});
  let lx=x1,la='end';if(ref){const k=Math.ceil((String(ref.label).length*6+8)/gw),hit=(a,b)=>vals.slice(a,b).some(v=>v>=ref.v*.9);if(!hit(0,k)){lx=x0+4;la='start'}else if(!hit(n-k,n)){lx=x1-4;la='end'}}
  if(ref)g+=`<line x1="${x0}" x2="${x1}" y1="${sy(ref.v).toFixed(1)}" y2="${sy(ref.v).toFixed(1)}" stroke="var(--fg)" stroke-dasharray="4 3" stroke-width="1"/><text x="${lx.toFixed(1)}" y="${(sy(ref.v)-4).toFixed(1)}" text-anchor="${la}" font-size="10" style="fill:var(--fg);paint-order:stroke;stroke:var(--bg,#fff);stroke-width:3px">${ref.label}</text>`;
  labels.forEach(l=>g+=`<text x="${(x0+l.i*gw+gw/2).toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="11" style="fill:var(--muted)">${l.t}</text>`);
  const TL=i=>tipLab?tipLab(i):((labels.find(l=>l.i==i)||{}).t||'');
  return tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${g}</svg>`,{go,W,H,xs:vals.map((_,i)=>x0+i*gw+gw/2),bw:gw*.9,y0,y1:yt,tips:tips||vals.map((v,i)=>tcHead(TL(i))+tcRow(tipName||'',v||(plan&&plan[i])||0,'')+(ref&&!flat&&v>ref.v?`<span class="tr" style="color:var(--bad)">über ${esc(ref.label)}</span>`:''))})}
const isRecE=e=>!!(e.rid||e.tpl);
let repK='Alle';const kOk=(e,kf)=>!kf||kf=='Alle'||(kf=='Wiederkehrend')==isRecE(e);
const used=(e,bs,kf)=>!isClosingTransfer(e)&&!isCorrE(e)&&kOk(e,kf)&&((e.type=='out'&&bs.includes(e.b))||(e.type=='tr'&&!e.alloc&&bs.includes(e.b)&&!bs.includes(e.to)))?e.a:0;
function recPlan(bs,o){const p=period(o),k=pkey(p),ok=r=>bs.includes(r.b)&&(r.type=='out'||(r.type=='tr'&&!r.alloc&&!bs.includes(r.to))),G=S.exp.filter(e=>e.rid&&isPlan(e)&&(S.rec||[]).some(r=>r.id==e.rid));/* v846: gesicherte künftige Buchung statt Regelbetrag */
  return (S.rec||[]).filter(r=>!r.paused&&ok(r)&&recDue(r,p)&&!G.some(e=>e.rid==r.id&&e.pk==k)).reduce((s,r)=>s+recA(r,p),0)+G.filter(e=>inP(e,p)&&ok(e)).reduce((s,e)=>s+e.a,0)}
function kindLim(bs,o,kf,real){const b=real?budReal(bs,o):budOf(bs),rp=recPlan(bs,o),hasB=bs.some(x=>!isK(x));
  if(kf=='Wiederkehrend'){if(bs===ALL||bs.length==ALL.length){const F=fixInfo(o),lv=F.rw+F.perSum;return{v:lv,label:'Richtwert '+eur0(lv)}}return{v:rp,label:'Geplant '+eur0(rp)}}
  if(!hasB)return kf=='Einmalig'?null:{v:rp,label:'Fixkosten geplant '+eur0(rp)};
  if(kf=='Einmalig')return{v:Math.max(b-rp,0),label:'Frei für Einmaliges '+eur0(Math.max(b-rp,0))};return{v:b,label:'Budget '+eur0(b)}}
const usedSum=(bs,o,kf)=>{const p=period(o);return RX().reduce((s,e)=>s+(inP(e,p)&&!isPlan(e)?used(e,bs,kf):0),0)};
const budReal=(bs,o)=>Math.max(bs.reduce((s,b)=>s+(isK(b)||isStock(b)?0:calc(b,o).total),0),0)/* v746: echtes Budget inkl. Übertrag/Zugängen (wie hbChart) */;
const budOf=bs=>bs.reduce((s,b)=>s+(S.budgets[b]||0),0);
const budNow=(bs,o=0)=>o==0?bs.reduce((s,b)=>s+(typeof fundWait=='function'&&fundWait(period(0),b)?Math.max(calc(b).total,0):(S.budgets[b]||0)),0):budOf(bs);
function hbChart(bs){const{p,v}=dayVals(bs,0),lim=Math.max(bs.reduce((q,b)=>q+calc(b).total,0),0),/* v687: echtes Monatsbudget inkl. Übertrag, Zugängen */ n=p.len,W=330,H=130,pt=16,pb=20,k=Math.min(p.idx,n);let c=0;const cum=v.map(x=>c+=x).slice(0,k),sp=cum.length?cum[cum.length-1]:0,mx=Math.max(lim,...cum,1),X=i=>i/(n-1)*W,Y=x=>H-pb-x/mx*(H-pb-pt);
  const d=cum.length?'M0 '+Y(0)+' L'+cum.map((x,i)=>X(i).toFixed(1)+' '+Y(x).toFixed(1)).join(' L'):'',lx=X(Math.max(k-1,0)),ly=Y(sp),pl=lim*k/n,df=Math.round(sp-pl),f=x=>`${x.getDate()}.${x.getMonth()+1}.`;
  hbChart.d={cum,n,W,s:p.s,Y,H,pt,pb};
  return `<div class="hb-ch" id="hbCh"><svg viewBox="-4 0 ${W+8} ${H}" width="100%" role="img" aria-label="Ausgaben im Monatsverlauf: ${eur0(sp)} ausgegeben, Plan bis heute ${eur0(pl)}">
  ${[0,.5,1].map(t=>`<line x1="0" x2="${W}" y1="${Y(lim*t)}" y2="${Y(lim*t)}" stroke="currentColor" stroke-opacity="${t?.08:.16}"/>`).join('')}<line x1="${lx}" x2="${lx}" y1="${pt}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".15" stroke-dasharray="2 3"/>
  <path d="M0 ${Y(0)} L${W} ${Y(lim)}" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/>
  ${d?`<path d="${d} L${lx} ${Y(0)}Z" fill="var(--accent,var(--ok))" fill-opacity=".16"/><path d="${d}" stroke="var(--accent,var(--ok))" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`:''}<circle cx="${lx}" cy="${ly}" r="4" fill="var(--accent,var(--ok))"/>
  <text x="${W}" y="${Math.max(Y(lim)-4,11)}" font-size="11" fill="var(--muted)" text-anchor="end">Plan ${eur0(lim)}</text>
  ${axLabels([{t:f(p.s),x:0,a:'start'},{t:'heute',x:Math.min(Math.max(lx,24),W-60),a:'middle',on:1},{t:f(dayAt(p.e,-1)),x:W,a:'end'}],H-4,0,W).map(l=>`<text x="${l.x}" y="${H-4}" font-size="11" fill="${l.on?'var(--fg)':'var(--muted)'}" text-anchor="${l.a}">${l.t}</text>`).join('')}<g id="hbCur" style="display:none"><line y1="${pt}" y2="${Y(0)}" stroke="var(--fg)" stroke-opacity=".5"/><circle r="5" fill="var(--accent,var(--ok))" stroke="var(--bg)" stroke-width="2"/><rect y="0" height="18" rx="9" fill="var(--fill,#2a2f2c)"/><text y="13" font-size="12" font-weight="600" fill="var(--fg)" text-anchor="middle"></text></g></svg>
  <div class="hb-leg"><span><i class="l"></i>ausgegeben</span><span><i class="g"></i>geplant</span><span id="hbTip" class="r">${Math.abs(df)<1?'genau im Plan':eur0(Math.abs(df))+(df>0?' über':' unter')+' Plan'}</span></div></div>`}
function dayVals(bs,o,kf){const p=period(o),v=Array(p.len).fill(0);RX().forEach(e=>{if(inP(e,p)&&!isPlan(e)){const i=Math.round((new Date(e.t).setHours(0,0,0,0)-p.s)/864e5);if(i>=0&&i<p.len)v[i]+=used(e,bs,kf)}});return{p,v}}
let pmAcc=(()=>{try{return localStorage.getItem('cf_pmAcc')=='1'}catch(e){return false}})();
const pmF=(e,n)=>(e.type=='in'&&e.b==n)||(e.type=='tr'&&e.to==n)?e.a:(e.type=='out'||e.type=='tr')&&e.b==n?-e.a:0;
const pmU=(e,n)=>(e.type=='out'&&e.b==n)||(e.type=='tr'&&e.b==n&&!e.alloc)?e.a:(e.type=='in'&&e.b==n)||(e.type=='tr'&&e.to==n&&!e.alloc)?-e.a:0;
function pmRows(){const VA=vaultAccs().concat(depAccs()),sk=sinkAcc();return S.accts.filter(a=>!VA.includes(a.n)&&a.rolle!='ruecklage'&&!isStock(a.n)&&a.n!=sk&&!isTabu(a.n)&&(isK(a.n)||BUDG.includes(a.n)))}
function pmBal(n,T){const a=acc(n),an=ancD(a)&&T>a.baseD;let v=(typeof zinsAt=='function'?zinsAt(n,T):0)+(an?+a.baseVal:(a.start||0));S.exp.forEach(e=>{if(e.t<T&&!isPlan(e)&&(!an||e.t>=a.baseD))v+=pmF(e,n)});return v}
function pmModel(o){const P=period(o),n=P.len,D=864e5,now=Date.now(),s=P.s.getTime(),de=i=>s+(i+1)*D,ti=o==0?P.idx-1:-1;
  const fut=S.exp.filter(e=>isPlan(e)&&!e.tpl&&e.t<P.e.getTime()).concat(recVirt(now,P.e.getTime())),rows=[];
  /* v629: offene Rückzahlungen (wie planned()) als Zugänge, sonst fehlen sie im Chart */
  pmRows().filter(a=>isK(a.n)).forEach(a=>{const RL=refundList(a.n,P,o),RM=rfAmts(RL);RL.forEach(e=>{const du=e.rf.due?new Date(e.rf.due+'T12:00').getTime():0;fut.push({id:'rf_'+e.id,type:'in',b:a.n,c:'',a:RM[e.id]||0,n:'Rückzahlung '+(e.n||e.c||''),t:o==0?Math.max(du,now+1):Math.max(du,P.s.getTime()),rfv:true})})});
  pmRows().forEach((a,k)=>{const nm=a.n,vals=Array(n).fill(0),col=a.col||COL[nm]||PCOL[k%PCOL.length];
    if(isK(nm)){const B=calc(nm).rest,F=fut.filter(e=>pmF(e,nm));for(let i=0;i<n;i++){if(i<ti)vals[i]=pmBal(nm,de(i));else if(i==ti)vals[i]=B;else{const T=de(i);vals[i]=B+F.reduce((x,e)=>x+(e.t<T?pmF(e,nm):0),0)}}}
    else{const c=calc(nm),R=c.rest;if(o==0){const L=S.exp.filter(e=>inP(e,P)&&!isPlan(e)&&pmU(e,nm));for(let i=0;i<n;i++)vals[i]=i<ti?R+L.reduce((x,e)=>x+(e.t>=de(i)?pmU(e,nm):0),0):R>0&&n-1>ti?R*(n-1-i)/(n-1-ti):R}
      else{let v=R>0?0:R,st=0,ex=0;for(let q=1;q<=o;q++){const Q=period(q),b=budFor(nm,Q);st=(isCarry(a)?Math.max(v,0):0)+b;ex=Math.max(b,recPlan([nm],q));v=st-ex}for(let i=0;i<n;i++)vals[i]=st-ex*(i+1)/n}}
    rows.push({n:nm,col,vals,k:isK(nm)})});
  const sum=Array.from({length:n},(_,i)=>rows.reduce((x,r)=>x+r.vals[i],0)),bk=Array.from({length:n},()=>[]);
  fut.forEach(e=>{if(e.t<s||!rows.some(r=>r.k&&pmF(e,r.n)))return;const i=Math.floor((e.t-s)/D);if(i>=0&&i<n&&i>ti)bk[i].push(e)});
  return{P,n,ti,rows,sum,bk,s}}
function pmEvents(M){const{n,ti,rows,sum,bk,s}=M,out=[];
  bk.forEach((L,i)=>L.forEach(e=>{const x=rows.filter(r=>r.k).reduce((z,r)=>z+pmF(e,r.n),0);if(Math.abs(x)>=100)out.push({i,x,e})}));
  const top=out.sort((a,b)=>Math.abs(b.x)-Math.abs(a.x)).slice(0,3).sort((a,b)=>a.i-b.i),short=(t,m)=>t.length>m?t.slice(0,m-1)+'…':t;
  return top.map((o,j)=>{const d=new Date(s+o.i*864e5),nm=short(o.e.n||o.e.c||'Umbuchung',12),a=Math.round(Math.abs(o.x)).toLocaleString('de-DE');
    return{i:o.i,v:sum[o.i],col:o.x>=0?'var(--ok)':'var(--bad)',r:4,lab:`${d.getDate()}.${d.getMonth()+1}. ${nm} ${o.x>=0?'+':'−'}${a}`,dy:j%2?12:-20}})}
function pmBud(r,M){const{n,ti}=M,v=r.vals;if(ti>=0&&ti<n-1)return v[ti]>=1?{b:v[ti],d:v[ti]/(n-1-ti),now:1}:null;const d=(v[0]-v[n-1])/Math.max(n-1,1);return d>0?{b:v[0]+d,d,now:0}:null}
function monthEndLeft(){const P=period(0),R=pmRows(),fut=S.exp.filter(e=>isPlan(e)&&!e.tpl&&!isCorrE(e)&&e.t<P.e.getTime()).concat(recVirt(Date.now(),P.e.getTime()).filter(e=>!isCorrE(e))),r2=v=>Math.round(v*100)/100;
  let kon=0,bud=0,D=0,pin=0,psp=0;
  R.forEach(a=>{const n=a.n,k=isK(n);(k?kon+=calc(n).rest:bud+=calc(n).rest);fut.forEach(e=>{const d=k?pmF(e,n):-pmU(e,n);if(!d)return;D+=d;if(e.type=='in'&&d>0)pin+=d;else if(isSpar(e)&&d<0)psp-=d})});
  const now=kon+bud;return{kon:r2(kon),bud:r2(bud),now:r2(now),in:r2(pin),sp:r2(psp),out:r2(pin-psp-D),end:r2(now+D)}}
function meHtml(){try{const M=monthEndLeft();return `<div class="lh-sub" style="cursor:default"><span style="flex:none">Am Monatsende noch da</span><b class="${M.end<0?'out':''}" style="margin-left:auto">${eur0(M.end)}</b></div><div class="note" style="padding:0 4px 8px">Heute ${eur0(M.now)} (Konten ${eur0(M.kon)} + Budgets ${eur0(M.bud)})${M.in?` + ${eur0(M.in)} geplant rein`:''}${M.out?` − ${eur0(M.out)} geplant raus`:''}${M.sp?` − ${eur0(M.sp)} ins Vermögen`:''}. Ohne Vermögen, Depot, Rücklagen und Sinking Funds.</div>`}catch(e){return ''}}
/* v800: kein eigener Monat mehr, zeigt den Monat aus dem Kopf */
function pmChartH(o){let bd;const M=pmModel(o),{P,n,ti,rows,sum,bk,s}=M,D=864e5;if(!rows.length)return '';
  const dl=i=>new Date(s+i*D),f=i=>dl(i).getDate()+'.'+(dl(i).getMonth()+1)+'.';
  let mi=0;sum.forEach((v,i)=>{if(v<sum[mi])mi=i});
  const ser=[];if(pmAcc){rows.filter(r=>r.k).forEach(r=>ser.push({pts:r.vals,col:r.col,w:1.6,op:.8}));const bs=rows.filter(r=>!r.k);if(bs.length)ser.push({pts:sum.map((_,i)=>bs.reduce((z,r)=>z+r.vals[i],0)),col:'var(--accent,var(--ok))',w:1,dash:'2 3',area:true,op:.7})}
  if(ti>=0)ser.push({pts:sum.map((v,i)=>i<=ti?v:null),col:'var(--accent,var(--ok))',w:2.4});
  ser.push({pts:sum.map((v,i)=>i>=Math.max(ti,0)?v:null),col:'var(--accent,var(--ok))',w:2.2,dash:'5 4',op:ti>=0?.8:1});
  const sg=e=>{const x=rows.filter(r=>r.k).reduce((z,r)=>z+pmF(e,r.n),0);return (x>=0?'+':'−')+eur(Math.abs(x))};
  const tips=sum.map((v,i)=>tcHead(dl(i).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'}))+tcRow(i<=ti?'Stand':'Prognose',v)+(pmAcc?rows.map(r=>tcRow(SHORT[r.n]||r.n,r.vals[i],r.col,WH(r.n))).join(''):'')+bk[i].map(e=>tcRow(e.n||e.c||'Umbuchung',sg(e))).join(''));
  const marks=bk.map((L,i)=>L.length?{i,v:sum[i],col:'var(--accent,var(--ok))',r:3}:null).filter(Boolean).concat(pmEvents(M));
  const labels=[{i:0,t:f(0)},...(ti>0&&ti<n-1?[{i:ti,t:'heute',on:true}]:[]),{i:n-1,t:f(n-1)}];
  const ch=lineChart({series:ser,n,labels,h:170,fit:true,tips,marks});
  return `<div class="sec pm-ch"><div class="pm-k"><span>Start<b>${eur0(sum[0])}</b></span><span>Tiefster Stand<b class="${sum[mi]<0?'out':''}">${eur0(sum[mi])}</b><small>${f(mi)}</small></span><span>Monatsende<b class="${sum[n-1]<0?'out':''}">${eur0(sum[n-1])}</b></span></div>
   <div class="chartbox">${ch}<div class="hb-leg">${ti>=0?'<span><i class="l"></i>Stand</span>':''}<span><i class="g"></i>Prognose</span>${pmAcc&&rows.some(r=>!r.k)?'<span>Band: Budgets frei</span>':''}<label class="pm-sw" for="pmAcc">Je Konto <input id="pmAcc" type="checkbox" class="switch" ${pmAcc?'checked':''}></label></div>
   ${pmAcc?`<div class="dlg">${rows.map(r=>`<span class="dlg-i"><i style="background:${r.col}"></i><span>${esc(SHORT[r.n]||r.n)}</span>${(bd=r.k?null:pmBud(r,M))?`<b>${WH(r.n)?MASK:eur0(bd.b)}</b><small>${bd.now?'noch frei':'Budget'} · ${WH(r.n)?MASK:eur0(bd.d)}/Tag</small>`:`<b>${WH(r.n)?MASK:eur0(r.vals[n-1])}</b><small>Monatsende</small>`}</span>`).join('')}</div>`:''}</div>
   </div>`}
document.addEventListener('change',e=>{if(!e.target||e.target.id!='pmAcc')return;pmAcc=e.target.checked;try{localStorage.setItem('cf_pmAcc',pmAcc?'1':'0')}catch(x){}render()});
function cumChart(bs,o,col,kf){const{p,v}=dayVals(bs,o,kf),pr=dayVals(bs,o-1,kf),L0=kf===undefined?{v:budReal(bs,o),label:'Budget '+eur0(budReal(bs,o))}:kindLim(bs,o,kf,1),lim=L0?L0.v:0,n=p.len;
  let c=0,cum=v.map((x,i)=>(c+=x,o==0&&i>=p.idx?null:c));let c2=0,cum2=pr.v.map(x=>c2+=x).slice(0,n);while(cum2.length<n)cum2.push(c2);
  const ideal=Array.from({length:n},(_,i)=>lim*(i+1)/n);
  const lab=[0,Math.floor(n/2),n-1].map(i=>({i,t:dayAt(p.s.getTime(),i).getDate()+'.'}));
  const last=cum.filter(x=>x!=null).pop()||0,exp=o==0?last/Math.max(p.idx,1)*n:last;
  return `<div class="chartbox">${lineChart({n,labels:lab,refs:L0&&lim?[{v:lim,col:kf=='Wiederkehrend'||!bs.some(x=>!isK(x))?'var(--muted)':'var(--bad)',label:L0.label}]:[],series:[
    ...(lim?[{pts:ideal,col:'var(--muted)',dash:'3 4',w:1.4,name:'Plan'}]:[]),{pts:cum2,col:col,w:1.6,op:.35,name:'Vormonat'},{pts:cum,col:col,area:true,dot:true,name:'Dieser Monat'}],tipLab:i=>dayAt(p.s.getTime(),i).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'})})}
    <div class="legend"><span><i style="background:${col}"></i>Dieser Monat</span><span><i style="background:${col};opacity:.35"></i>Vormonat</span><span><i style="background:var(--muted)"></i>Plan</span></div>
    ${o==0&&p.idx>=7&&lim?`<div class="note" style="padding:6px 4px 0">Hochrechnung bis Monatsende: <b style="color:${exp>lim?'var(--bad)':'var(--ok)'}">${eur0(exp)}</b> von ${eur0(lim)}</div>`:''}</div>`}
let rpM='Bericht',rpP='Monat',rpFrom='',rpTo='',rpList=true,rpOpen=null;
function rpDet(R,c){if(rpOpen!=c.type+'|'+c.c)return'';const L=R.L.filter(x=>x.type==c.type&&x.c==c.c).reverse();return L.map(x=>`<tr class="sub"><td>${new Date(x.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})} · ${esc(x.n||x.sc||x.c)}</td><td></td><td class="${c.type=='in'?'in':''}">${eur(x.a)}</td><td></td></tr>`).join('')}
function rpRange(){const p=period(off);if(rpP=='Monat')return[p.s.getTime(),p.e.getTime(),p.label];
  if(rpP=='Quartal'){const y=p.m.getFullYear(),q=Math.floor(p.m.getMonth()/3),s=period(monthOff(y,q*3)).s,e=period(monthOff(y,q*3+3)).s;return[s.getTime(),e.getTime(),`${q+1}. Quartal ${y}`]}
  if(rpP=='Jahr'){const y=p.m.getFullYear(),s=period(monthOff(y,0)).s,e=period(monthOff(y+1,0)).s;return[s.getTime(),e.getTime(),'Jahr '+y]}
  const s=rpFrom?new Date(rpFrom+'T00:00').getTime():p.s.getTime(),e=rpTo?new Date(rpTo+'T00:00').getTime()+864e5:p.e.getTime();return[s,e,new Date(s).toLocaleDateString('de-DE')+' – '+dayAt(e,-1).toLocaleDateString('de-DE')]}
function reportData(bs){const[s,e,label]=rpRange(),all=bs===TOT,inB=n=>all||bs.includes(n),AR=all&&typeof archIn=='function'?archIn(s,e):[]/* v689: Archiv (MoneyControl) nur bei „alle Budgets“, nur lesend */,L0=expV(s,e).filter(x=>x.t>=s&&x.t<e&&!isCorrE(x)&&!isPlan(x)&&!(x.t<histT())&&(inB(x.b)||inB(x.to))).concat(AR).sort((a,b)=>a.t-b.t);
  /* v748: Ausgaben nur, was die gemeinsame Quelle als Ausgabe zählt (ohne Tabu-/Vermögenskonten, Korrektur, Virtuelles); Anzeige bleibt brutto + Erstattung */const OK=new Set(spendRows(s,e,{accs:all?null:bs,arch:all}).map(r=>r.e)),L=L0.filter(x=>x.type!='out'||OK.has(x));
  const FS=flowSum(L),inc=FS.inc,out=FS.out,sv=FS.sv,cat={};
  L.filter(x=>x.type!='tr').forEach(x=>{const k=x.type+'|'+x.c;cat[k]=cat[k]||{type:x.type,c:x.c,b:x.b,v:0,n:0,rf:0,sub:{}};cat[k].v+=x.a;if(x.type=='out'&&x.rf)cat[k].rf+=S.exp.filter(y=>y.rfOf==x.id).reduce((q,y)=>q+y.a,0);cat[k].n++;if(x.sc){cat[k].sub[x.sc]=(cat[k].sub[x.sc]||0)+x.a}});
  const months={};L.forEach(x=>{const d=new Date(x.t),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');months[k]=months[k]||{i:0,o:0,s:0};if(x.type=='in')months[k].i+=x.a;if(x.type=='out')months[k].o+=x.a;if(isSpar(x)||isSparIn(x))months[k].s+=x.a});
  const days=Math.max(1,Math.round((Math.min(e,Date.now())-s)/864e5));const trOut=L.filter(x=>x.type=='tr'&&inB(x.b)&&!inB(x.to)).reduce((q,x)=>q+x.a,0),trIn=L.filter(x=>x.type=='tr'&&inB(x.to)&&!inB(x.b)).reduce((q,x)=>q+x.a,0),trInt=L.filter(x=>x.type=='tr'&&inB(x.b)&&inB(x.to)).reduce((q,x)=>q+x.a,0);
  return{trOut,trIn,trInt,s,e,label,arN:AR.length,L,inc,out,sv,cat:Object.values(cat).sort((a,b)=>b.v-a.v),months,days}}
function reportText(R){let t=`Finanzbericht ${R.label}\nKonten: ${repB=='Alle'?'alle':repB}\n\nEinnahmen: ${eur(R.inc)}\nAusgaben: ${eur(R.out)}\nGespart (Vermögen): ${eur(R.sv)}\nÜbrig: ${eur(R.inc-R.out-R.sv)}\nØ Ausgaben pro Tag: ${eur(R.out/R.days)}\n${R.trOut||R.trIn||R.trInt?`Umbuchungen (keine Ausgaben): ${R.trOut?'raus '+eur(R.trOut)+' ':''}${R.trIn?'rein '+eur(R.trIn)+' ':''}${R.trInt?'zwischen den Konten '+eur(R.trInt):''}\n`:''}\nAusgaben nach Kategorie\n`;
  R.cat.filter(c=>c.type=='out').forEach(c=>{t+=`- ${c.c}: ${eur(c.v)} (${Math.round(c.v/R.out*100)} %, ${c.n}×)\n`;Object.entries(c.sub).forEach(([k,v])=>t+=`    ${k}: ${eur(v)}\n`)});
  t+=`\nEinnahmen nach Kategorie\n`;R.cat.filter(c=>c.type=='in').forEach(c=>t+=`- ${c.c}: ${eur(c.v)}\n`);
  if(rpList){t+=`\nBuchungen\n`;R.L.forEach(x=>t+=`${new Date(x.t).toLocaleDateString('de-DE')}\t${x.type=='in'?'+':x.type=='out'?'−':'⇄'}${eur(x.a)}\t${x.type=='tr'?x.b+' → '+x.to:x.c+(x.sc?' / '+x.sc:'')}\t${x.n||''}\n`)}return t}
function viewReport(bs,head){/* v799: Bericht/Auszug und Zeitraum als Auswahlmenüs in einer Zeile */const MS=`<div class="msel">${selMenu('rpM','Ansicht',['Bericht','Auszug'],rpM)}${selMenu('rpP','Zeitraum',['Monat','Quartal','Jahr','Frei'],rpP)}</div>`;
  if(rpM=='Auszug'){const[s0,e0]=rpRange();return head+MS+`${rpP=='Frei'?`<div class="group"><div class="cell plain"><label for="rpFrom">Von</label><input id="rpFrom" type="date" value="${rpFrom||ymd(s0)}"></div><div class="cell plain"><label for="rpTo">Bis</label><input id="rpTo" type="date" value="${rpTo||ymd(e0-864e5)}"></div></div>`:''}`+stmtBody()}
  const R=reportData(bs),outs=R.cat.filter(c=>c.type=='out'),ins=R.cat.filter(c=>c.type=='in');
  const parts=outs.map((c,i)=>({k:c.c,v:Math.max(0,c.v-(c.rf||0)),ico:icoOf(c.b,c.c),col:`color-mix(in srgb,${HEX[c.b]||'#888'} ${100-Math.min(i,6)*12}%,var(--card))`}));
  return head+MS+`
  ${rpP=='Frei'?`<div class="group"><div class="cell plain"><label for="rpFrom">Von</label><input id="rpFrom" type="date" value="${rpFrom||ymd(R.s)}"></div><div class="cell plain"><label for="rpTo">Bis</label><input id="rpTo" type="date" value="${rpTo||ymd(R.e-864e5)}"></div></div>`:''}
  <button class="btn soft" id="toYear" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('gauge',18)}Jahresübersicht ${period(off).m.getFullYear()}</button>
  <button class="btn soft" data-ana="go" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('taxdoc',18)}Penny-Bericht als PDF (Einstellungen › Berichte)</button>
  <div class="report"><div class="rp-h"><div><div class="rp-k">Finanzbericht</div><div class="rp-t">${R.label}${R.arN?' <small style="font-weight:400;color:var(--muted)">inkl. Archiv</small>':''}</div></div><div class="rp-k" style="text-align:right">Konten<br><b>${repB=='Alle'?'Alle Budgets':esc(repB)}</b></div></div>
   <div class="mmsum" style="box-shadow:none;background:var(--fill)"><div>Einnahmen<b class="in">${eur(R.inc)}</b></div><div>Ausgaben<b class="out">${eur(R.out)}</b></div><div>Übrig<b class="${R.inc-R.out-R.sv<0?'out':''}">${eur(R.inc-R.out-R.sv)}</b></div></div>
   <div class="rp-kv"><span>Buchungen</span><b>${R.L.length}</b>${R.sv?`<span>Gespart (Vermögen)</span><b>${eur(R.sv)}</b>`:''}<span>Ø Ausgaben pro Tag</span><b>${eur(R.out/R.days)}</b>${R.trOut||R.trIn||R.trInt?`<span>Umgebucht, keine Ausgabe</span><b class="trc">${[R.trOut&&'raus '+eur(R.trOut),R.trIn&&'rein '+eur(R.trIn),R.trInt&&'intern '+eur(R.trInt)].filter(Boolean).join(' · ')}</b>`:''}<span>Größte Ausgabe</span><b>${(()=>{const m=R.L.filter(x=>x.type=='out').sort((a,b)=>b.a-a.a)[0];return m?esc(m.n||m.c)+' · '+eur(m.a):'–'})()}</b></div>
   <div class="rp-s">Ausgaben nach Kategorie</div>${donut(parts)}
   <table class="rp-tab"><thead><tr><th>Kategorie</th><th>Anz.</th><th>Betrag</th><th>%</th></tr></thead><tbody>${outs.map(c=>`<tr class="rp-dc" data-rpc="out|${esc(c.c)}"><td>${esc(c.c)} ${rpOpen=='out|'+c.c?'⌄':'›'}</td><td>${c.n}</td><td>${c.rf>0?`${eur(Math.max(0,c.v-c.rf))}<br><small>netto, brutto ${eur(c.v)}</small>`:eur(c.v)}</td><td>${Math.round(c.v/R.out*100)}</td></tr>${rpDet(R,c)}${rpOpen=='out|'+c.c?'':Object.entries(c.sub).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr class="sub"><td>${esc(k)}</td><td></td><td>${eur(v)}</td><td>${Math.round(v/R.out*100)}</td></tr>`).join('')}`).join('')||'<tr><td colspan="4">Keine Ausgaben</td></tr>'}</tbody></table>
   ${ins.length?`<div class="rp-s">Einnahmen nach Kategorie</div><table class="rp-tab"><tbody>${ins.map(c=>`<tr class="rp-dc" data-rpc="in|${esc(c.c)}"><td>${esc(c.c)} ${rpOpen=='in|'+c.c?'⌄':'›'}</td><td>${c.n}</td><td class="in">${eur(c.v)}</td><td>${Math.round(c.v/R.inc*100)}</td></tr>${rpDet(R,c)}`).join('')}</tbody></table>`:''}
   ${Object.keys(R.months).length>1?`<div class="rp-s">Nach Monat</div><table class="rp-tab"><thead><tr><th>Monat</th><th>Ein</th><th>Aus</th><th>Übrig</th></tr></thead><tbody>${Object.entries(R.months).map(([k,m])=>`<tr><td>${new Date(k+'-01T12:00').toLocaleDateString('de-DE',{month:'short',year:'numeric'})}</td><td class="in">${eur0(m.i)}</td><td class="out">${eur0(m.o)}</td><td>${eur0(m.i-m.o-m.s)}</td></tr>`).join('')}</tbody></table>`:''}
   ${rpList?`<div class="rp-s">Buchungen</div><table class="rp-tab rp-list"><tbody>${R.L.slice().reverse().map(x=>`<tr><td>${new Date(x.t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</td><td>${esc(x.n||x.c||'Umbuchung')}<br><small>${x.type=='tr'?esc(x.b)+' → '+esc(x.to):esc(x.c)+(x.sc?' / '+esc(x.sc):'')}</small></td><td class="${x.type=='in'?'in':x.type=='out'?'out':''}">${x.type=='out'?'−':''}${eur(x.a)}</td></tr>`).join('')}</tbody></table>`:''}
   <div class="rp-f">Erstellt am ${new Date().toLocaleDateString('de-DE')}</div></div>
  <div class="group"><div class="cell plain"><label for="rpList">Einzelbuchungen anhängen</label><span style="flex:1"></span><input id="rpList" type="checkbox" class="switch" ${rpList?'checked':''}></div></div>
  <button class="btn soft" id="rpCopy">Bericht kopieren</button>
  <div class="note" id="rpMsg"></div><textarea class="box" id="rpOut" hidden readonly></textarea>`}
let drill=null,yOff=0;
const MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function monthOff(Y,m){const c=period(0).m;return (Y*12+m)-(c.getFullYear()*12+c.getMonth())}
function yearHead(Y,title,sub){return `<div><button class="back" id="drBack">‹ Auswertung</button><h1 class="lt" style="font-size:28px">${title}</h1>${sub?`<div class="date">${sub}</div>`:''}</div>
  <div class="ynav"><button id="yPrev" aria-label="Voriges Jahr">‹</button><span><b>${Y}</b> <small>${mStart(Y,0).toLocaleDateString('de-DE',{day:'2-digit',month:'short'})} – ${dayAt(mStart(Y+1,0),-1).toLocaleDateString('de-DE',{day:'2-digit',month:'short'})}</small></span><button id="yNext" aria-label="Nächstes Jahr" ${yOff>=0?'disabled':''}>›</button></div>`}
/* v690: Jahresreihe einer Kategorie (App + Archiv), Tippen wechselt das Jahr */
function yrSeries(d,Y){if(typeof ARCH=='undefined'||!ARCH||!ARCH.rows.length||d.sc)return '';const h=histT(),y0=new Date(ARCH.rows[0].t).getFullYear(),y1=period(0).m.getFullYear(),R=[];
  for(let y=y0;y<=y1;y++){const s0=new Date(y,0,1).getTime(),e0=new Date(y+1,0,1).getTime(),v=archIn(s0,e0).filter(e=>e.type==d.type&&e.c==d.c).reduce((q,e)=>q+e.a,0)+RX().filter(e=>e.t>=s0&&e.t<e0&&!isPlan(e)&&!isCorrE(e)&&e.b==d.b&&e.c==d.c&&e.type==d.type).reduce((q,e)=>q+e.a,0);R.push({y,v})}
  const mx=Math.max(...R.map(r=>r.v),1);if(R.length<2)return '';
  return `<div class="sec"><div class="sh">Alle Jahre<span>mit Archiv</span></div><div class="mmcard">${R.slice().reverse().map(r=>`<button class="yrow" data-yy="${r.y}"><span>${r.y==Y?'<b>'+r.y+'</b>':r.y}${r.y<new Date(h).getFullYear()?' <small style="color:var(--muted)">Archiv</small>':''}</span><span class="ym" style="width:90px"${tcX(tcHead(r.y)+tcRow('',r.v,'var(--blue)'))}><i style="display:block;height:6px;border-radius:3px;background:var(--blue);opacity:.55;width:${(r.v/mx*100).toFixed(1)}%"></i></span><b>${eur0(r.v)}</b><span class="chev">›</span></button>`).join('')}</div></div>`}
function viewCatYear(d){const Y=period(0).m.getFullYear()+yOff,ms=[];
  for(let m=0;m<12;m++){const o=monthOff(Y,m),pp=period(o),L=o>0?[]:RX().filter(e=>inP(e,pp)&&e.b==d.b&&e.c==d.c&&e.type==d.type&&(!d.sc||e.sc==d.sc));const AL=o>0||d.sc||typeof archIn!='function'?[]:archIn(pp.s.getTime(),pp.e.getTime()).filter(e=>e.type==d.type&&e.c==d.c);/* v689: Archiv-Buchungen vor Datenbeginn, nur lesend */ms.push({m,o,fut:o>0,v:L.reduce((s,e)=>s+e.a,0)+AL.reduce((s,e)=>s+e.a,0),n:L.length+AL.length,an:AL.length,L:L.concat(AL)})}
  const ds0=dataStart(),vis=ms.filter(r=>!r.fut&&(period(r.o).e.getTime()>ds0||r.o==0||(typeof ARCH!='undefined'&&ARCH&&ARCH.rows.length&&period(r.o).e.getTime()>ARCH.rows[0].t))),/* v609: nur Monate ab Datenbeginn bis heute, keine leeren Zukunftsmonate */tot=ms.reduce((s,r)=>s+r.v,0),el=vis.length||1,avg=tot/el,col=COL[d.b]||'var(--blue)',subs={};
  ms.forEach(r=>r.L.forEach(e=>{if(e.sc)subs[e.sc]=(subs[e.sc]||0)+e.a}));const cur=ms.find(r=>r.o==0);
  return yearHead(Y,esc(d.c)+(d.sc?' › '+esc(d.sc):'')+` (${Y})`,esc(d.b)+(d.type=='in'?' · Einnahmen':' · Ausgaben'))+`<div class="chartbox cb-scn">${S.scnOff?'':`<div class="cbg-scn">${scene(scnPick(d.c,d.b,d.type))}</div>`}${barChart({go:i=>{off=vis[i].o;tab='list';listV='Täglich';flt=d.b;qMon=true;q=d.sc||d.c;tflt=d.type;wk=null;drill=null;render();scrollTo(0,0)},vals:vis.map(r=>r.v),col:'var(--blue)',flat:true,hi:cur?vis.indexOf(cur):null,tipLab:i=>MN[vis[i].m]+' '+Y,ref:avg?{v:avg,label:'Ø '+eur0(avg)}:null,labels:vis.map((r,i)=>({i,t:MN[r.m].slice(0,3)})),h:190})}</div>
  <div class="mmcard"><div class="srow"><div class="srow-h"><span>Gesamt</span><span></span><b style="color:var(--in)">${eur(tot)}</b></div></div><div class="srow"><div class="srow-h"><span>Durchschnitt pro Monat</span><span></span><b style="color:var(--in)">${eur(avg)}</b></div></div>
   <div class="srow"><div class="srow-h"><span>Buchungen</span><span></span><span>${ms.reduce((s,r)=>s+r.n,0)}</span></div></div>${ms.some(r=>r.an)?'<div class="note">Enthält Buchungen aus dem MoneyControl-Archiv (nur Ansicht, ohne Einfluss auf Salden).</div>':''}</div>
  ${Object.keys(subs).length&&!d.sc?`<div class="sec"><div class="sh">Unterkategorien</div><div class="mmcard">${Object.entries(subs).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<button class="yrow" data-dsub="${esc(k)}"><span>${esc(k)}</span><span class="ym"></span><b>${eur(v)}</b><span class="chev">›</span></button>`).join('')}</div></div>`:''}
  ${yrSeries(d,Y)}
  <div class="mmcard">${vis.map(r=>`<button class="yrow" ${r.fut||(r.an&&r.an==r.n)?'disabled':''} data-cm="${r.o}"><span>${MN[r.m]}${r.an?' <small style="color:var(--muted)">Archiv</small>':''}</span><span class="ym"><small style="color:var(--muted)">${r.n?r.n+'×':''}</small></span><b>${r.fut?'':eur(r.v)}</b><span class="chev">›</span></button>`).join('')}</div>`}
let ctMore=false;
function catTrend(bs){
  const ds0=dataStart(),ms=[];for(let i=5;i>=0;i--){const o=off-i;if(period(o).e.getTime()>ds0||i<2)ms.push(o)}const M=ms.length,rows=[],PC=period(off),run=off==0&&PC.idx<PC.len,fr=run?Math.max(PC.idx,1)/PC.len:1;
  bs.forEach(b=>cats(b).forEach(c=>{const vals=ms.map(o=>{const pp=period(o);return spendRows(pp.s.getTime(),pp.e.getTime(),{accs:[b],net:true}).filter(r=>r.c==c[0]).reduce((s,r)=>s+r.a,0)});/* v730: Quelle */
    if(vals.some(x=>x>0)){const prev=vals.slice(0,-1),avg=prev.reduce((a,x)=>a+x,0)/prev.length,cur=vals[M-1];rows.push({b,c,vals,avg,cur,ch:avg?(cur-avg*fr)/(avg*fr):0,wait:run&&!cur})}}));
  /* v608: eine Zeile je Kategorie (Budgets als Chips), nach Ø sortiert; ohne Ausgaben im Zeitraum eingeklappt */
  const G={};rows.forEach(r=>{const k=r.c[0],g=G[k]=G[k]||{c:r.c,bs:[],vals:ms.map(()=>0)};g.bs.push(r.b);r.vals.forEach((v,i)=>g.vals[i]+=v)});
  const grows=Object.values(G).map(g=>{const prev=g.vals.slice(0,-1),avg=prev.reduce((a,x)=>a+x,0)/Math.max(prev.length,1),cur=g.vals[M-1];return{...g,b:g.bs[0],avg,cur,ch:avg?(cur-avg*fr)/(avg*fr):0}});
  grows.sort((a,b)=>b.avg-a.avg||b.cur-a.cur);const act=grows.filter(r=>r.cur>0),idle=grows.filter(r=>!(r.cur>0)),selC=(S.devSel||{}).c;
  const spark=(vals,col)=>{const mx=Math.max(...vals,1),pts=vals.map((v,i)=>`${(i/(vals.length-1)*76+2).toFixed(1)},${(26-v/mx*22).toFixed(1)}`);
    return `<svg viewBox="0 0 80 30" width="80" height="30" role="img" aria-label="Verlauf der letzten ${vals.length} Monate"${tcX(tcHead('Letzte '+vals.length+' Monate')+vals.map((v,i)=>tcRow(period(ms[i]).label,v,'')).join(''))}><polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pts[pts.length-1].split(',')[0]}" cy="${pts[pts.length-1].split(',')[1]}" r="2.8" fill="${col}"/></svg>`};
  const row=r=>{const col=r.bs.length==1?COL[r.b]:'var(--blue)',chips=r.bs.length>1?`<div class="s">${r.bs.map(x=>`<span class="bchip" style="background:${COL[x]}">${SHORT[x]}</span>`).join('')}</div>`:`<div class="s">${SHORT[r.b]}</div>`;
   return `<button class="cell ${selC==r.c[0]?'sel':''}" data-cf="${esc(r.c[0])}"><div class="ico" style="background:color-mix(in srgb,${col} 16%,transparent);color:${col}">${I(r.c[1])}</div>
   <div class="t"><div>${esc(r.c[0])}</div>${chips}<div class="s">${r.avg?'Ø '+eur0(r.avg)+' / Monat':'neu'}</div></div>${spark(r.vals,col)}
   <div class="v" style="min-width:64px">${eur0(r.cur)}${!r.avg?'<div class="s">neu</div>':`<div class="s" style="color:${r.ch>.15?'var(--bad)':r.ch<-.15?'var(--ok)':'var(--muted)'}">${I(r.ch>0?'up':r.ch<0?'down':'flat',12)} ${Math.abs(Math.round(r.ch*100))} %</div>`}</div></button>`};
  return `
   <div class="group">${act.map(row).join('')||'<div class="empty">Noch keine Ausgaben in diesem Zeitraum.</div>'}${idle.length?`<button class="cell plain more" data-ctmore><div class="t" style="color:var(--accent)">${ctMore?'Weniger anzeigen':'+ '+idle.length+' weitere ohne Ausgaben im Zeitraum'}</div></button>${ctMore?idle.map(row).join(''):''}`:''}</div>`}
let DSC={k:-1,v:0};function dataStart(){if(DSC.k===DV)return DSC.v;const t=(S.exp||[]).filter(e=>!isPlan(e)&&!isCorrE(e)).reduce((m,e)=>Math.min(m,e.t),Infinity);const d=new Date(isFinite(t)?t:Date.now());d.setHours(0,0,0,0);DSC={k:DV,v:Math.max(d.getTime(),histT())};return DSC.v}
const recKind=r=>r.type=='out'?'fix':r.type=='tr'?(acc(r.to).kind=='budget'&&!isTabu(r.to)?'bud':'spar'):'fix';
/* v621 (Etappe 3): EINE Quelle für alles Geplante eines Kontos in einem Monat. Verbraucher (Prognose, Puffer, Simulator …) filtern/summieren nur noch hier.
   Eintrag: {dir:'in'|'out', src:'rec'|'rl'|'plan'|'rf'|'proj', n, a, d, b, to, k, every, rid, id}. open=true: nur noch nicht Gebuchtes, ohne Projekte. */
function planned(an,o,open){const p=period(o),k=pkey(p),L=[],RO=recOpen(p,!open&&o<=0);/* v846: künftige Monate – eine gesicherte Buchung hat Vorrang vor ihrer Regel (Betrag, Datum, Konto) */
  RO.forEach(({r,d})=>{
    const ra=recA(r,p);if((r.type=='in'&&r.b==an)||(r.type=='tr'&&r.to==an)){L.push({dir:'in',src:'rec',n:r.n||r.c,a:ra,d,b:r.type=='tr'?r.b:null,rid:r.id})}else if((r.type=='out'||r.type=='tr')&&r.b==an){L.push({dir:'out',src:'rec',n:r.n||r.c,a:ra,d,b:an,to:r.type=='tr'?r.to:null,every:r.every||1,k:recKind(r),rid:r.id});if(typeof rlOn=='function'&&rlOn(r))L.push({dir:'in',src:'rl',n:'Rücklagen: '+(r.n||r.c||''),a:rlOwn(r,ra),d,b:rlAccN(),rid:r.id})}});
  {const pa=pufAcc();if(o>0&&pa&&pa.n==an&&typeof rlRateAt=='function'&&rlAccN()&&rlRecs().length){const m=rlRateAt(o);if(m>0)L.push({dir:'out',src:'rl',n:'Rücklagen',a:m,d:p.s,b:an,to:rlAccN(),k:'spar'})}}
  S.exp.forEach(e=>{if(!isPlan(e)||!inP(e,p)||(e.rid&&e.pk==k&&RO.some(x=>x.r.id==e.rid)))return;/* v844: als Buchung gesicherte, noch kommende Wiederkehrende zählen, sobald ihre Regel sie nicht schon liefert (sonst fehlte sie im Puffer) */if((e.type=='in'&&e.b==an)||(e.type=='tr'&&e.to==an)){L.push({dir:'in',src:'plan',n:e.n||e.c,a:e.a,d:new Date(e.t),b:e.type=='tr'?e.b:null,id:e.id})}else if(e.b==an&&(e.type=='out'||e.type=='tr')){const r=e.rid&&(S.rec||[]).find(x=>x.id==e.rid);L.push({dir:'out',src:'plan',n:e.n||e.c,a:e.a,d:new Date(e.t),b:an,to:e.rid&&e.type=='tr'?e.to:undefined,plan:1,k:r&&(e.type=='out'||acc(e.to))?recKind(e):'plan',id:e.id});if(o>0&&r&&typeof rlOn=='function'&&rlOn(r)&&!S.exp.some(x=>x.rlp==r.id&&x.pk==e.pk))L.push({dir:'in',src:'rl',n:'Rücklagen: '+(r.n||r.c||''),a:rlOwn(r,e.a),d:new Date(e.t),b:rlAccN(),rid:r.id})}});
  {const RL=refundList(an,p,o),RM=rfAmts(RL);RL.forEach(e=>L.push({dir:'in',src:'rf',n:'Rückzahlung '+(e.n||e.c||''),a:RM[e.id]||0,d:e.rf.due?new Date(e.rf.due+'T12:00'):p.s,id:e.id}))}
  if(!open){const pj=projIn(an,p,o);if(pj>0)L.push({dir:'in',src:'proj',n:'Projekte',a:pj,d:p.s});else if(pj<0)L.push({dir:'out',src:'proj',n:'Projekte ausgleichen',a:-pj,d:p.s,b:an,k:'plan'})}
  return L}
/* Prognose-Sicht auf planned(): Summen und Zeilen (Rückzahlungen als eine Zeile) */
function fcRec(an,o,open){const L=planned(an,o,open),p=period(o);let inn=0,out=0;const items=[],ins=[];let rf=0;
  L.forEach(x=>{if(x.dir=='in'){inn+=x.a;if(x.src=='rf')rf+=x.a;else ins.push(x)}else{out+=x.a;items.push(x)}});
  if(rf)ins.push({dir:'in',src:'rf',n:'Erwartete Rückzahlungen',a:rf,d:p.s});
  return{inn,out,items,ins}}
/* ---------- Planänderungen: Hilfen (Simulator entfernt in v666, ersetzt durch Planen › Zukunft › Ausblick/Änderungen) ---------- */

function fcOne(pa){return{one:0,info:'',from:0}}
const simBud=()=>BUDG.filter(b=>!isK(b)&&!isTabu(b));
const simSav=pa=>(S.rec||[]).filter(r=>r.type=='tr'&&pa&&r.b==pa.n&&!r.paused&&recKind(r)=='spar'&&(r.every||1)==1&&!(r.end&&r.end<today()));
const simAlloc=(pa,b)=>(S.rec||[]).filter(r=>r.type=='tr'&&pa&&r.b==pa.n&&r.to==b&&!r.paused&&(r.every||1)==1);
function simApplyNow(b,r,from){Object.entries(b).forEach(([k,v])=>{S.budgets[k]=v;simAlloc(pufAcc(),k).forEach(x=>{if(x.a!==v){recSetA(x,v);if(from)x.hist[x.hist.length-1].ab=from}})});
  Object.entries(r).forEach(([id,v])=>{const x=(S.rec||[]).find(q=>q.id==id);if(x&&x.a!==v){recSetA(x,v);if(from)x.hist[x.hist.length-1].ab=from}})}
/* v662: Zeilen der Änderungsliste (Budget-Änderung und ihre Sparraten-Zeilen zusammengefasst) */
function chgRows(){const L=S.planChg||[],pa=pufAcc(),out=[],used=new Set();
  const w=c=>c.end?'endet nach '+(c.endLab||''):chgOnce(c)?'nur '+c.lab:(c.to?'von '+c.lab+' bis '+(c.lab2||''):'ab '+c.lab)+'';
  L.filter(c=>c.k=='b').forEach(c=>{const ids=[c.id];simAlloc(pa,c.t).forEach(x=>L.filter(d=>d.k=='r'&&d.t==x.id&&d.from==c.from&&(d.to||null)==(c.to||null)).forEach(d=>{ids.push(d.id);used.add(d.id)}));out.push({ids,n:'Budget '+(SHORT[c.t]||c.t),a:c.a,w:w(c),from:c.from,on:c.on!==false,k:'b',t:c.t})});
  L.filter(c=>c.k=='r'&&!used.has(c.id)).forEach(c=>{const x=(S.rec||[]).find(q=>q.id==c.t);out.push({ids:[c.id],n:x?(x.n||x.c||'Sparrate'):'Sparrate',a:c.a,w:w(c),from:c.from,on:c.on!==false,k:'r',t:c.t})});
  return out.sort((x,y)=>x.from<y.from?-1:x.from>y.from?1:0)}
function simPending(){if(!S.planChg||!S.planChg.length)return;const cur=pkey(period(0));const n0=S.planChg.length;S.planChg=S.planChg.filter(c=>!(c.to&&c.to<cur));
  const due=S.planChg.filter(c=>c.on!==false&&!c.to&&c.from<=cur);if(!due.length){if(S.planChg.length!=n0)save();return}
  const b={},r={};due.sort((x,y)=>x.from<y.from?-1:1).forEach(c=>{(c.k=='b'?b:r)[c.t]=c.a});simApplyNow(b,r,ymd(period(0).s.getTime()));S.planChg=S.planChg.filter(c=>!due.includes(c));save();try{tell('Geplante Änderungen an Budgets und Sparraten gelten ab jetzt.')}catch(e){}}

/* ---------- Prognose: alle Konten, Budgets und Vermögen im Verlauf (eine Quelle: fcRec/recA, budFor, fcOne, posVal) ---------- */
let fcOff={},fcVault=false,fcMo=6;
function fcAccModel({N,M,E0,x0,avg3,pa}){const lab=['jetzt',...Array.from({length:N},(_,k)=>period(k+1).m.toLocaleDateString('de-DE',{month:'short'}).replace('.',''))];
  const VA=[...new Set(vaultAccs().concat(depAccs()))],rows=[],col=(n,k)=>(acc(n).col||COL[n]||PCOL[k%PCOL.length]),rate=S.fcRate==null?7:S.fcRate,g=r=>Math.pow(1+r/100,1/12);
  // Konten (ohne Vermögen)
  S.accts.filter(a=>!VA.includes(a.n)&&a.rolle!='ruecklage').forEach((a,k)=>{const n=a.n;
    if(pa&&n==pa.n){rows.push({n,kind:'puf',col:col(n,k),vals:[E0,...M.map(m=>m.end)],sub:'Puffer, Überschuss über 1.000 € → Vermögensaufbau'});return}
    if(isK(n)){const o0=fcRec(n,0,true),one=fcOne(a).one||0;let v=calc(n).rest+o0.inn-o0.out;const vals=[v];for(let o=1;o<=N;o++){const r=fcRec(n,o);v+=r.inn-r.out-one;vals.push(v)}
      if(vals.some(x=>Math.abs(x)>0.5)||fcRec(n,1).inn)rows.push({n,kind:'konto',col:col(n,k),vals,sub:one?'inkl. Ø '+eur0(one)+' einmalig/Monat':'geplante Ein- und Ausgänge'});return}
    const exp=Math.max(budFor(n,period(1)),recPlan([n],1)),carry=isCarry(a);let v=calc(n).rest;const vals=[v];
    for(let o=1;o<=N;o++){const P=period(o),bud=budFor(n,P);v=(carry?Math.max(v,0):0)+bud-exp;vals.push(v)}
    rows.push({n,kind:'bud',col:col(n,k),vals,sub:`Budget ${eur0(budFor(n,period(1)))} · wird voll eingeplant${carry?' · Rest wird übertragen':''}`,exp})});
  // Vermögen
  const vr=[],depA=Array(N+1).fill(0),grA=Array(N+1).fill(0);
  const vaN=(S.accts.find(x=>x.n==S.vermZiel)||S.accts.find(x=>x.n=='Vermögensaufbau')||{}).n,ovIn=o=>M[o-1]?M[o-1].x||0:0;
  VA.forEach((n,k)=>{const D=depot().filter(x=>posAcc(x)==n),av=!D.length&&n==avdAccN(),isDep=D.length>0||av,r=isDep?rate:(rateNow(n)||0);let v=av?avdVal():isDep?D.reduce((s,x)=>s+posVal(x),0):calc(n).rest;const vals=[v];
    for(let o=1;o<=N;o++){const inn=fcRec(n,o).inn+(n==vaN?ovIn(o):0),gr=v*(g(r)-1);v+=gr+inn;grA[o]+=gr;depA[o]+=inn;vals.push(v)}
    if(vals.some(x=>Math.abs(x)>0.5))vr.push({n,kind:'vault',col:col(n,k+3),vals,sub:isDep?`Depot · Annahme ${String(r).replace('.',',')} % p. a.`:r?`Zinsen ${String(r).replace('.',',')} % p. a.`:'ohne Zinsen',r,mon:fcRec(n,1).inn})});
  const loose=depot().filter(x=>!VA.includes(posAcc(x)));if(loose.length){let v=loose.reduce((s,x)=>s+posVal(x),0);const vals=[v],mon=loose.reduce((s,x)=>s+(x.plan&&!x.paused&&!x.rid?(x.rate||0):0),0);for(let o=1;o<=N;o++){const gr=v*(g(rate)-1);v+=gr+mon;grA[o]+=gr;depA[o]+=mon;vals.push(v)}vr.push({n:'Depot',kind:'vault',col:PCOL[6],vals,sub:`ohne Sparkonto · Annahme ${rate} % p. a.`,r:rate,mon})}
  if(!(vaN&&VA.includes(vaN))&&M.some(m=>m.x)){let v=0;const vals=[0];for(let o=1;o<=N;o++){const inn=ovIn(o);v+=inn;depA[o]+=inn;vals.push(v)}vr.push({n:'Puffer-Überschuss',kind:'vault',col:PCOL[2],vals,sub:'noch ohne Zielkonto · über 1.000 € Puffer',r:0,mon:0})}
  return{lab,rows,vr,depA,grA,rate}}
function fcCore(N){N=N||6;const pa=pufAcc(),mn=o=>period(o).m.toLocaleDateString('de-DE',{month:'short'}).replace('.','');
  const ds=dataStart(),outSum=(bs,o,kf)=>{const p=period(o);return S.exp.reduce((s,e)=>s+(inP(e,p)&&!isPlan(e)&&!isCorrE(e)&&e.type=='out'&&bs.includes(e.b)&&kOk(e,kf)?e.a:0),0)};
  const avg3=(bs,kf)=>{let s=0,n=0;for(let o=-1;o>=-3;o--){if(period(o).s.getTime()<ds)continue;s+=outSum(bs,o,kf);n++}if(n)return s/n;const P0=period(0),f=Math.max(P0.idx,1)/P0.len;return f>=.25?outSum(bs,0,kf)/f:outSum(bs,0,kf)};
  const M=[];let E=null,over=0;
  let x0=0;if(pa){const o0=fcRec(pa.n,0,true);E=pufBal()+o0.inn-o0.out;x0=Math.max(0,E-1000);over+=x0;E-=x0}const E0=E;
  const FO=fcOne(pa),oneFrom=FO.from,oneInfo=FO.info,one=pa?FO.one:0;
  for(let o=1;o<=N;o++){const r=pa?fcRec(pa.n,o):{inn:0,out:0,items:[]};let x=0;if(pa){E+=r.inn-r.out-one;x=Math.max(0,E-1000);E-=x;over+=x}const kk=k=>r.items.filter(it=>it.k==k).reduce((s,it)=>s+it.a,0);M.push({o,l:mn(o),inn:r.inn,fix:r.out,fx:kk('fix'),bud:kk('bud'),spar:kk('spar'),plan:kk('plan'),items:r.items,ins:r.ins||[],one,end:E,x})}
  return{N,pa,mn,ds,avg3,M,E0,x0,over,oneFrom,oneInfo,one}}
function fcWarn(){try{const C=fcCore(12),out=[];if(C.pa){const m=C.M.find(m=>m.end<0);if(m)out.push({n:C.pa.n,o:m.o,v:m.end,puf:true})}
  const F=fcAccModel(C);F.rows.filter(r=>r.kind=='konto'&&(!C.pa||r.n!=C.pa.n)).forEach(r=>{const i=r.vals.findIndex((x,i)=>i>0&&x<-0.5);if(i>0)out.push({n:r.n,o:i,v:r.vals[i]})});
  out.sort((x,y)=>x.o-y.o);const w=out.find(x=>!(S.fcWarnOff||[]).includes(fcWarnKey(x)));return w||null}catch(e){return null}}
const fcWarnKey=w=>w.n+'|'+pkey(period(w.o))+'|'+Math.round(w.v/50);
let fcOpen=null;
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-fco]');if(!t)return;const o=+t.dataset.fco;fcOpen=fcOpen===o?null:o;render()});
/* ---------- Entwicklung: Kategorien/Begriffe über Zeit, Ladepreis, Einkaufszettel ---------- */
const DEVR={'3m':['3M',3],'6m':['6M',6],'1y':['1J',12],'2y':['2J',24],'all':['Alles',0]};
function devRange(r){const n=new Date();if(r=='all'){const t0=Math.min(...S.exp.map(e=>e.t),...samHistTs(),...(typeof ARCH!='undefined'&&ARCH&&ARCH.rows.length?[ARCH.rows.reduce((m,x)=>Math.min(m,x.t),Date.now())]:[]),Date.now());const d=new Date(t0);return{s:new Date(d.getFullYear(),d.getMonth(),1).getTime(),e:Date.now()+1,m:(n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth()+1}}const m=DEVR[r][1];return{s:new Date(n.getFullYear(),n.getMonth()-m+1,1).getTime(),e:Date.now()+1,m}}
function devHtml(){const D=S.devSel=S.devSel||{r:'1y',c:'',q:''},R=devRange(D.r),q=(D.q||'').toLowerCase().trim();
  const inR=e=>e.t>=R.s&&e.t<R.e&&!isPlan(e)&&!isCorrE(e)&&e.type=='out'&&!WH(e.b)&&(!arcUsed||e.t>=histT()),match=e=>(!D.c||e.c==D.c)&&(!q||[e.n,e.c,e.sc,e.p].join(' ').toLowerCase().includes(q));
  /* v712: MoneyControl-Archiv (nur lesend, vor dem Stichtag) zählt in Summe, Monaten, Vorperiode und Kategorien mit */
  const AX=(s,e)=>{try{return archIn(s,e).filter(x=>x.type=='out'&&!WH(x.b))}catch(_){return[]}},arcUsed=typeof ARCH!='undefined'&&!!ARCH;
  const L=RX().filter(e=>inR(e)&&match(e)).concat(AX(R.s,R.e).filter(match)),sum=L.reduce((s,e)=>s+e.a,0),len=R.e-R.s,prevL=RX().filter(e=>(!arcUsed||e.t>=histT())&&e.t>=R.s-len&&e.t<R.s&&!isPlan(e)&&!isCorrE(e)&&e.type=='out'&&!WH(e.b)&&match(e)).concat(AX(R.s-len,R.s).filter(match)),prev=prevL.reduce((s,e)=>s+e.a,0);
  const catSums={};RX().filter(inR).concat(AX(R.s,R.e)).forEach(e=>{if(e.c)catSums[e.c]=(catSums[e.c]||0)+e.a});const cats=Object.entries(catSums).sort((a,b)=>b[1]-a[1]);
  const mbS={};L.filter(e=>!e.arch).forEach(e=>mbS[e.b]=(mbS[e.b]||0)+e.a);const mainB=D.c?Object.entries(mbS).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]:'';
  const ms=[];const n=new Date();for(let i=R.m-1;i>=0;i--){const d=new Date(n.getFullYear(),n.getMonth()-i,1);ms.push({s:d.getTime(),e:new Date(d.getFullYear(),d.getMonth()+1,1).getTime(),l:d.toLocaleDateString('de-DE',{month:R.m>12?'narrow':'short'}),ll:d.toLocaleDateString('de-DE',{month:'long',year:'numeric'})})}
  {let ds=dataStart();if(arcUsed&&ARCH.rows.length)ds=Math.min(ds,ARCH.rows.reduce((m,x)=>Math.min(m,x.t),ds));while(ms.length>2&&ms[0].e<=ds)ms.shift()}/* v607: keine leeren Monate vor Datenbeginn */
  const vals=ms.map(m=>L.filter(e=>e.t>=m.s&&e.t<m.e).reduce((s,e)=>s+e.a,0)),avg=vals.length?sum/vals.length:0;
  const byN={};L.forEach(e=>{const k=(e.n||e.c||'–').trim();byN[k]=byN[k]||{v:0,n:0};byN[k].v+=e.a;byN[k].n++});const top=Object.entries(byN).sort((a,b)=>b[1].v-a[1].v).slice(0,6);
  const step=Math.max(1,Math.ceil(ms.length/6)),lab=ms.map((m,i)=>({i,t:m.l})).filter((x,i)=>i%step==0||i==ms.length-1);
  // charging (v327: inkl. Sammelabrechnungen und alter Rechnungen)
  const chHtml=ladeHtml(ms,lab);
  return VCARDS=`<div class="dcard"><div class="dch"><i class="c1"></i><b>Entwicklung</b>${arcUsed&&L.some(e=>e.arch)?'<span>inkl. Archiv</span>':''}</div><div class="seg" id="devR">${Object.entries(DEVR).map(([k,v])=>`<button class="${D.r==k?'on':''}" data-v="${k}">${v[0]}</button>`).join('')}</div>
   ${D.c?`<div class="devf"><button class="chip on" id="devX" aria-label="Filter entfernen">${esc(D.c)} ✕</button>${mainB?`<button class="chip" data-dc="${esc(mainB)}|${esc(D.c)}">Jahresverlauf ›</button>`:''}</div>`:''}
   <div class="group"><div class="cell plain"><label for="devQ">Suchbegriff</label><input id="devQ" value="${esc(D.q||'')}" placeholder="z. B. Laden, Amazon, Rewe" style="margin-left:auto;max-width:60%;text-align:right" enterkeyhint="search"></div></div>
   <div class="kpis"><div class="kpi">Summe<b>${eur0(sum)}</b></div><div class="kpi">Ø / Monat<b>${eur0(avg)}</b></div><div class="kpi">Buchungen<b>${L.length}</b></div><div class="kpi">Vorperiode<b class="${prev&&sum>prev?'out':prev?'in':''}"${prev?'':' style="font-size:13px;color:var(--muted)"'}>${prev?(sum>=prev?'+':'−')+Math.abs(Math.round((sum/prev-1)*100))+' %':'zu wenig Daten'}</b></div></div>
   <div class="sec"><div class="sh">${esc(D.c||(q?'„'+D.q+'“':'Alle Ausgaben'))} pro Monat</div><div class="chartbox">${barChart({vals,col:'var(--accent)',labels:lab,ref:avg?{v:avg,label:'Ø '+eur0(avg)}:null,flat:true,h:170,tipLab:i=>ms[i].ll,tipName:''})}</div></div></div>
   ${top.length?`<div class="dcard"><div class="dch"><i class="c2"></i><b>Wofür genau</b><span>${L.length} Buchungen</span></div><div class="mmcard">${top.map(([k,v])=>`<div class="srow"><div class="srow-h"><span>${esc(k)} <small style="color:var(--muted)">${v.n}×</small></span><span></span><b>${eur(v.v)} <small style="color:var(--muted);font-weight:400;font-size:12px">· ${sum?Math.round(v.v/sum*100):0} %</small></b></div><div class="bar" style="height:6px"><i style="width:${(v.v/top[0][1].v*100).toFixed(0)}%;background:var(--accent)"></i></div></div>`).join('')}</div></div>`:''}
   ${chHtml}${uscVerlaufHtml(ms,lab)}${salCardHtml(ms.map(m=>({s:m.s,e:m.e,l:m.l,ll:m.ll})),lab)}`}
/* v709: Reiter Ausgaben und Verlauf zu „Auswertung“ gebündelt (Unterreiter 12 Monate / Monat) */
let VCARDS='';/* v765: Karten Laden, Sport-Abo, Gehalt aus dem Verlauf, die die Übersicht (12 Monate) mit anzeigt */
const REPG=[['Monat','Monat',[['Analyse','Monat']]],['Trends','Auswertung',[['Ueb','Übersicht']]]];
const repGrp=v=>(REPG.find(g=>g[2].some(x=>x[0]==v))||REPG[0])[0];
function repSub(){const g=REPG.find(x=>x[0]==repGrp(repV));return g&&g[2].length>1?`<div class="seg subseg" id="repV">${g[2].map(([v,l])=>`<button class="${repV==v?'on':''}" data-f="${v}">${l}</button>`).join('')}</div>`:''}
/* ---------- Wiederkehrende Ausgaben aller Konten: bereinigter 12-Monats-Richtwert ---------- */
const recOut=()=>(S.rec||[]).filter(r=>r.type=='out');
function recSetA(r,a){if(r.a===a)return;r.hist=r.hist&&r.hist.length?r.hist:[{ab:r.start||'',a:r.a}];r.hist.push({ab:today(),a});r.a=a}
const near=(x,y)=>Math.abs(x-y)<=Math.max(.5,Math.abs(y)*.02);
function fixInfo(o=0){const P=period(o),act=r=>!r.paused&&!(r.end&&r.end<ymd(P.s.getTime())),M=[];for(let k=1;k<=12;k++)M.push(period(o-k));
  const pos=recOut().map(r=>{const ev=r.every||1,L=S.exp.filter(e=>e.rid==r.id&&e.type=='out'&&!isCorrE(e)&&!isPlan(e)&&e.t>=M[11].s.getTime()&&e.t<P.s.getTime()).sort((a,b)=>a.t-b.t),am=L.map(e=>e.a);
    const avg12=am.length?am.reduce((s,x)=>s+x,0)/(ev>1?am.length:Math.max(am.length,1)):r.a;let kind='stable',val=r.a,chg=null;
    const H=(r.hist||[]).filter(x=>x.ab&&x.ab>=ymd(M[11].s.getTime()));if(H.length){const h=H[H.length-1],prev=(r.hist||[])[r.hist.indexOf(h)-1];if(prev&&!near(prev.a,h.a))chg={from:prev.a,to:h.a,at:h.ab}}
    if(ev>1)kind='periodic';else if(!am.length)kind='new';else if(!chg){const last=am[am.length-1];let i=am.length-1;while(i>0&&near(am[i-1],last))i--;const before=am.slice(0,i);
      if(i>0){const stableBefore=before.every(x=>near(x,before[before.length-1]));if(stableBefore&&before.length>=1){chg={from:before[before.length-1],to:last,at:ymd(L[i].t)}}else kind='var'}}
    if(kind=='var')val=avg12;return{r,ev,L,avg12:am.length&&ev==1?am.reduce((s,x)=>s+x,0)/am.length:avg12,val,kind,chg,on:act(r)}}).filter(x=>x.on||x.L.length);
  const rw=pos.filter(x=>x.on&&x.kind!='periodic').reduce((s,x)=>s+x.val,0),perDue=pos.filter(x=>x.on&&x.kind=='periodic').map(x=>({x,d:recDue(x.r,P)})).filter(y=>y.d);
  const sumM=q=>RX().filter(e=>inP(e,q)&&!isPlan(e)&&e.type=='out'&&!isCorrE(e)&&isRecE(e)).reduce((s,e)=>s+e.a,0);
  const ist=sumM(P),hist12=M.slice().reverse().map(q=>({q,v:sumM(q)})),openPlan=pos.filter(x=>x.on).map(x=>({x,d:recDue(x.r,P)})).filter(y=>y.d&&!S.exp.some(e=>e.rid==y.x.r.id&&inP(e,P)&&!isPlan(e))).reduce((s,y)=>s+y.x.r.a,0);
  return{P,pos,rw,perDue,perSum:perDue.reduce((s,y)=>s+y.x.r.a,0),ist,hist12,openPlan}}

function quoteSec(ms,lab,mlab,insl){const A=ms.map(o=>{try{return anaData(o)}catch(e){return null}}),q=A.map(a=>a&&a.I1>0?Math.round(a.saved/a.I1*100):null),f=A.map(a=>a&&a.I1>0?Math.round(a.recOut/a.I1*100):null);
  if(q.filter(x=>x!=null).length<2)return '';const n=ms.length,li=(L=>{for(let i=L.length-2;i>=0;i--)if(L[i]!=null)return i;return -1})(q),qs=q.filter((x,i)=>x!=null&&i<n-1),avq=qs.length?Math.round(qs.reduce((a,b)=>a+b,0)/qs.length):0;
  const ins=li>=0?'Letzter Monat: '+q[li]+' % gespart, '+f[li]+' % für Fixkosten'+(avq?' · Ø Sparquote '+avq+' %':''):'';
  const tips=Array.from({length:n},(_,i)=>q[i]==null?null:tcHead(mlab(i))+`<span class="tr">Sparquote <b>${q[i]} %</b></span><span class="tr">Fixkosten <b>${f[i]} %</b></span>`);
  return `<div class="sec"><div class="sh">Sparquote und Fixkosten</div>${insl(ins)}<div class="chartbox">${lineChart({n,labels:lab,series:[{pts:q,col:'var(--ok)',dot:true,name:'Sparquote'},{pts:f,col:'var(--warn)',w:1.8,name:'Fixkosten'}],tips})}<div class="legend"><span><i style="background:var(--ok)"></i>Sparquote</span><span><i style="background:var(--warn)"></i>Fixkosten</span><span>in % vom Einkommen</span></div></div></div>`}
function monthEndCard(rows,scope='Alle Budgets'){
  const uncertain=rows.some(r=>r.estimated);
  const closed=rows.filter(r=>r.ended),live=rows.find(r=>!r.ended&&+r.p.s<=Date.now());
  const n=closed.length,good=closed.filter(r=>r.rest>=0).length;
  const sum=closed.reduce((v,r)=>v+Math.max(0,r.rest),0),moved=closed.reduce((v,r)=>v+r.moved,0);
  const label=r=>r.p.m.toLocaleDateString('de-DE',{month:'long',year:'numeric'});
  const tips=closed.map(r=>tcHead(label(r)+(r.estimated?' · geschätzt':''))+tcRow(r.rest<0?'Fehlbetrag':'Übrig',Math.abs(r.rest))+
    (r.moved?tcRow('Umgebucht',r.moved):'')+(r.received?tcRow('Erhalten',r.received):'')+
    (r.moved||r.received?tcRow('Danach',r.balance):''));
  const chart=n?barChart({vals:closed.map(r=>Math.max(0,r.rest)),col:'var(--ok)',tips,
    labels:closed.map((r,i)=>({i,t:r.p.m.toLocaleDateString('de-DE',{month:'narrow'})}))}):'';
  return `<div class="sec"><div class="sh">Übrig am Monatsende</div>
    <div class="note">${esc(scope)} · Alle Buchungsarten unabhängig vom Ausgabenfilter</div>
    ${uncertain?'<div class="note">Schätzung: Bei fehlender Historie gilt der Basisbetrag. Auch Überträge und die Zusammenfassung können dadurch geschätzt sein.</div>':''}
    <div class="insl">${n?'Im Budget geblieben: '+good+' von '+n+(n===1?' Monat':' Monaten'):'Noch kein abgeschlossener Finanzmonat'}</div>
    <div class="chartbox">${chart}
    ${n?`<div class="note">Positive Monatsreste vor Abschluss${uncertain?' (geschätzt)':''}: ${eur(sum)} · Zum Abschluss umgebucht: ${eur(moved)}. Überträge können in mehreren Monaten enthalten sein.</div>`:''}
    ${live?`<div class="note">Laufender Monat · ${label(live)} wird noch nicht mitgezählt.</div>`:''}</div></div>`;
}
function viewRep(){if(drill)return drill.k=='year'?viewYear(repB=='Alle'?BN:[repB]):viewCatYear(drill);if(!ovInnerF&&(repV=='Monat'||repV=='Verlauf')){ovZ=repV=='Verlauf'?'12 Monate':'Monat';repV='Ueb'}if(repV=='Ueb')return viewOv();const p=period(off),bs0=repB=='Alle'?TOT.filter(b=>!isStock(b)):[repB],bs=repB=='Alle'&&repK=='Wiederkehrend'?ALL:bs0,col=repB=='Alle'?'var(--blue)':COL[repB],kf=repK,kseg=`<div class="seg kseg" id="repK">${[['Alle','Alle'],['Einmalig','Einmalig'],['Wiederkehrend','Wiederkehrend']].map(([v,l])=>`<button class="${repK==v?'on':''}" data-f="${v}">${l}</button>`).join('')}</div>`;
  const head=appbar({title:'Rückblick',big:'Bericht',month:true,right:repV=='Analyse'?'':`<label class="ab-sel">${I('wallet',15)}<select id="repBsel" aria-label="Konto"><optgroup label="Budgets">${['Alle',...BUDG,...(sinkAcc()&&BN.includes(sinkAcc())?[sinkAcc()]:[])].map(b=>`<option value="${esc(b)}" ${repB==b?'selected':''}>${b=='Alle'?'Alle':esc(SHORT[b])}</option>`).join('')}</optgroup><optgroup label="Konten">${BN.filter(b=>isK(b)&&!WH(b)&&b!=rlAccN()).map(b=>`<option value="${esc(b)}" ${repB==b?'selected':''}>${esc(SHORT[b])}</option>`).join('')}</optgroup></select></label>`,tabs:{id:'repG',cur:repGrp(repV),items:REPG.map(g=>[g[0],g[1]])}})+repSub();
  if(['Analyse','Monat','Budget'].includes(repV)&&period(off).e.getTime()<=histT())return head+`<div class="mmcard"><div class="empty">Dieser Monat liegt vor dem ${new Date(histT()).toLocaleDateString('de-DE')} und ist historisch. Er zählt nicht in Auswertungen. Den Stichtag änderst du unter Einstellungen › Finanzmonat.</div></div>`;
  if(repV=='Monat'){const{v}=dayVals(bs,off,kf),KL=kindLim(bs,off,kf,1),lim=KL?KL.v:0;
    const parts=[];bs.forEach(b=>{const by={};spendRows(p.s.getTime(),p.e.getTime(),{accs:[b],kind:kf}).forEach(r=>by[r.c]=(by[r.c]||0)+r.a);/* v729 */
      Object.entries(by).sort((x,y)=>y[1]-x[1]).forEach(([k,val],i)=>parts.push({b,c:k,k:repB=='Alle'?k+' · '+SHORT[b]:k,v:val,ico:icoOf(b,k),col:`color-mix(in srgb,${HEX[b]} ${100-i*14}%,var(--card))`}))});
    parts.sort((a,b)=>b.v-a.v);const tot=parts.reduce((s,x)=>s+x.v,0);
    const byN={};RX().filter(e=>inP(e,p)&&!isPlan(e)&&kOk(e,kf)&&e.type=='out'&&bs.includes(e.b)&&e.n).forEach(e=>{const k=e.n.trim();byN[k]=(byN[k]||{v:0,n:0});byN[k].v+=e.a;byN[k].n++});
    const topN=Object.entries(byN).sort((a,b)=>b[1].v-a[1].v).slice(0,6);
    const tU=usedSum(bs,off,'Alle'),tR=usedSum(bs,off,'Wiederkehrend');
    const vS=v.reduce((a,b)=>a+b,0),pc=x=>Math.round(x*100)+' %',dLab=i=>dayAt(p.s.getTime(),i).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'}),vMx=v.length?v.indexOf(Math.max(...v)):-1,tb=lim?lim/p.len:0,nOv=tb&&kf!='Wiederkehrend'?v.filter(x=>x>tb).length:0;
    const insCurve=lim?(off==0?pc(vS/lim)+' des Budgets verbraucht, '+pc(p.idx/p.len)+' des Monats vorbei'+(vS/lim>p.idx/p.len+.05?' – schneller als geplant':vS/lim<p.idx/p.len-.05?' – im Plan':''):vS<=lim?eur0(lim-vS)+' unter dem Budget geblieben':eur0(vS-lim)+' über dem Budget'):(vS?eur0(vS)+' ausgegeben':'');
    const insDay=vMx>=0&&v[vMx]>0?'Teuerster Tag: '+dLab(vMx)+' mit '+eur0(v[vMx])+(nOv?' · an '+nOv+' '+(nOv==1?'Tag':'Tagen')+' über dem Tagesbudget':''):'';
    const insCat=(()=>{const t=parts[0];if(!t||!tot)return '';const pp=period(off-1),pv=RX().filter(e=>inP(e,pp)&&!isPlan(e)&&e.type=='out'&&e.b==t.b&&e.c==t.c&&kOk(e,kf)).reduce((a,e)=>a+e.a,0),d=pv>0?Math.round((t.v/pv-1)*100):null;return esc(t.c)+' ist der größte Posten: '+pc(t.v/tot)+' der Ausgaben'+(d==null||off==0?'':' · '+(d>0?'+':'')+d+' % zum Vormonat')})();
    const insl=t=>t?`<div class="insl">${t}</div>`:'';
    return head+kseg+`
    <div class="sec"><div class="sh">Ausgabenkurve${kf!='Alle'?' · '+kf:''}</div>${insl(insCurve)}${cumChart(bs,off,col,kf)}</div>
    <div class="mmsum1"><span>Einmalig <b>${eur0(bs===bs0?tU-tR:usedSum(bs0,off,'Einmalig'))}</b></span><span>Wiederkehrend <b>${eur0(tR)}</b></span><span>${repB=='Alle'||!isK(repB)?'Budget':'Fix geplant'} <b>${eur0(repB=='Alle'||!isK(repB)?budOf(bs0):recPlan(bs,off))}</b></span></div>
    ${repB=='Alle'?noteOnce('repAlle','Nur deine Monatsbudgets. Fixkosten vom Eingangskonto und Sinking Funds (Bestand) zählen hier nicht mit. Wähle oben ein Konto, um sie zu sehen.'):''}
    <div class="sec"><div class="sh">Pro Tag</div>${insl(insDay)}<div class="chartbox">${barChart({vals:v,col,hi:off==0?p.idx-1:null,tipLab:i=>dayAt(p.s.getTime(),i).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'}),tipName:'Ausgaben',ref:lim&&kf!='Wiederkehrend'&&(repB=='Alle'||!isK(repB))?{v:lim/p.len,label:'Tagesbudget '+eur0(lim/p.len)}:null,labels:[0,9,19,p.len-1].filter(i=>i<p.len).map(i=>({i,t:dayAt(p.s.getTime(),i).getDate()+'.'}))})}</div></div>
    ${repB=='Alle'?hgSection(p,kf):''}
    <div class="sec"><div class="sh">Kategorien im Monat</div>${insl(insCat)}${parts.length?'':'<div class="chartbox"><div class="empty">Keine Ausgaben in diesem Zeitraum.</div></div>'}<!-- v394: sortierte Balken statt Donut -->
     ${parts.length?`<div class="group">${parts.map(x=>`<button class="cell" data-dc="${esc(x.b)}|${esc(x.c)}"><div class="ico" style="background:${x.col};color:#fff">${x.ico}</div><div class="t"><div>${esc(x.k)}</div><div class="bar"><i style="width:${(x.v/tot*100).toFixed(0)}%;background:${x.col}"></i></div></div><div class="v">${eur(x.v)}<div class="s">${Math.round(x.v/tot*100)} %</div></div><span class="chev">›</span></button>`).join('')}</div>`:''}</div>
    ${topN.length?`<div class="sec"><div class="sh">Größte Ausgaben</div><div class="mmcard">${topN.map(([k,x],i)=>`<div class="srow"><div class="srow-h"><span>${i+1}. ${esc(k)}</span><span class="s" style="color:var(--muted);font-size:12px">${x.n}×</span><span class="out">${eur(x.v)}</span></div></div>`).join('')}</div></div>`:''}
    `}
  if(repV=='Analyse'){S.revOff=off;let bud='';{const sv=repV;repV='Budget';const s=viewRep();repV=sv;const i=s.indexOf('<div class="sec"><div class="sh">Budget gegen Ist');if(i>=0)bud=s.slice(i)}
    return head+(repB=='Alle'&&off<=0?anaCardHtml(off):'')+reviewBody(off).replace('<div class="sec"><div class="sh">Was gut lief</div>',bud+'<div class="sec"><div class="sh">Was gut lief</div>')+toolBar(['report','yearrev','tax','archiv','ans'])}
  if(repV=='Jahr'){drill={k:'year'};return viewYear(bs)}
  if(repV=='Budget'){const B=bs.filter(b=>!isK(b));const rows=B.map(b=>{const c=calc(b,off);let y=0,yb=0;for(let o=off-11;o<=off;o++){const cc=calc(b,o);y+=cc.used;yb+=cc.total}return{b,c,y,yb}});
    const mx=Math.max(...rows.map(r=>Math.max(r.c.used,r.c.total)),1),W=330,bh=14,gap=34,H=rows.length*gap+16;
    let g='';rows.forEach((r,i)=>{const y0=i*gap+8,wB=r.c.total/mx*(W-110),wA=r.c.used/mx*(W-110),st=stat(r.c);
      g+=`<text x="0" y="${y0+11}" font-size="11">${esc(SHORT[r.b])}</text><rect x="70" y="${y0}" width="${wB.toFixed(1)}" height="${bh}" rx="3" fill="var(--fill)"/>
      <rect x="70" y="${y0+3}" width="${wA.toFixed(1)}" height="${bh-6}" rx="2" fill="${st.k=='bad'?'var(--bad)':st.k=='warn'?'var(--warn)':COL[r.b]}"/><text x="${W}" y="${y0+11}" font-size="11" text-anchor="end">${Math.round(r.c.pct*100)} %</text>`});
    return head+`<div class="sec"><div class="sh">Budget gegen Ist, ${period(off).label}</div><div class="chartbox">${tcWrap(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Budget gegen Ausgaben">${g}</svg>`,{W,H,ys:rows.map((r,i)=>i*gap+8+bh/2),bw:bh,tips:rows.map(r=>tcHead(esc(r.b))+tcRow('Ausgegeben',r.c.used,stat(r.c).k=='bad'?'var(--bad)':COL[r.b])+tcRow('Budget',r.c.total,'var(--fill)')+`<span class="tr">${Math.round(r.c.pct*100)} %</span>`)})}
      <div class="legend"><span><i style="background:var(--fill)"></i>Budget</span><span><i style="background:var(--blue)"></i>Ausgegeben</span></div></div></div>
     <div class="sec"><div class="sh">Woche · Monat · Jahr</div><div class="mmcard"><div class="cmp" style="grid-template-columns:1.2fr repeat(3,1fr)"><span></span><b>Woche</b><b>Monat</b><b>12 Monate</b>
     ${rows.map(r=>`<span>${esc(r.b)}</span><span>${eur0(r.c.total*7/r.c.p.len)}</span><span class="${stat(r.c).k=='bad'?'out':''}">${eur0(r.c.used)} / ${eur0(r.c.total)}</span><span class="${r.y>r.yb?'out':''}">${eur0(r.y)} / ${eur0(r.yb)}</span>`).join('')}</div></div>
     </div>`}
  if(repV=='Verlauf'){const ds0=Math.max(histT(),Math.min(S.since||Infinity,dataStart())),ms=[];for(let i=11;i>=0;i--){const o=off-i;if(period(o).e.getTime()>ds0||i<2)ms.push(o)}const N=ms.length;
    const lab=ms.map((o,i)=>({i,t:period(o).m.toLocaleDateString('de-DE',{month:'narrow'}),on:o==off}));
    const ser=bs.map(b=>({pts:ms.map(o=>usedSum([b],o,kf)),col:COL[b],dot:true,area:bs.length==1,name:bs.length>1?SHORT[b]||b:''}));const mlab=i=>period(ms[i]).m.toLocaleDateString('de-DE',{month:'long',year:'numeric'});
    const KL=kindLim(bs,off,kf,1),tots=ms.map(o=>usedSum(bs,o,kf)),lim=KL?KL.v:0;
    const available=o=>+period(o).e>ds0&&+period(o).s<=Date.now();
    const ended=(_,i)=>available(ms[i])&&+period(ms[i]).e<=Date.now();
    const memo=new Map(),rows=bs.some(b=>!isK(b)&&!isStock(b))&&kf!='Wiederkehrend'?ms.filter(available).map(o=>monthEndBalance(bs,o,memo)):[];
    const closed=rows.filter(r=>r.ended),good=closed.filter(r=>r.rest>=0).length;
    const past=tots.filter(ended),avg=past.length?past.reduce((a,b)=>a+b,0)/past.length:0;
    const limits=ms.map(o=>kindLim(bs,o,kf,1)?.v||0);
    const stableLimit=limits.every(v=>v===lim)&&!Array.from(memo.values()).some(v=>v.estimated||Math.abs(v.delta)>=.005);
    /* v667: Kategorie getippt -> Chart zeigt nur deren Monatsverlauf (Liste = Filter) */
    const vlCat=(()=>{const c=(S.devSel||{}).c;if(!c)return null;const pts=ms.map(o=>{const pp=period(o);return RX().filter(e=>inP(e,pp)&&!isPlan(e)&&!isCorrE(e)&&e.type=='out'&&e.c==c&&bs.includes(e.b)&&kOk(e,kf)).reduce((a,e)=>a+e.a,0)});
      if(!pts.some(x=>x>0))return null;const pr=pts.filter(ended),avg=pr.length?pr.reduce((a,x)=>a+x,0)/pr.length:0,cur=pr[pr.length-1]||0,d=avg>0?Math.round((cur/avg-1)*100):null,bb=[...new Set(bs.filter(b=>RX().some(e=>e.c==c&&e.b==b&&e.type=='out')))];
      return{c,pts,avg,col:bb.length==1?COL[bb[0]]:'var(--blue)',ins:esc(c)+': Ø '+eur0(avg)+', letzter Monat '+eur0(cur)+(d==null||Math.abs(d)<3?'':' ('+(d>0?'+':'−')+Math.abs(d)+' % zum Schnitt)')}})();
    const insl=t=>t?`<div class="insl">${t}</div>`:'',lastM=past[past.length-1]||0,dA=avg>0&&lastM>0?Math.round((lastM/avg-1)*100):null,ins12=dA==null?'':'Letzter Monat '+eur0(lastM)+(Math.abs(dA)<3?', genau im Schnitt':', '+Math.abs(dA)+' % '+(dA<0?'unter':'über')+' deinem Schnitt')+' von '+eur0(avg);
    return head+kseg+statH(eur0(avg),'im Schnitt pro Monat',!closed.length?`<span>Geplant <b>${eur0(lim)}</b></span><span>Letzter Monat <b>${eur0(lastM)}</b></span>`:`<span>Im Budget${closed.some(r=>r.estimated)?' (geschätzt)':''} <b>${good} von ${closed.length}</b></span><span>Ø übrig${closed.some(r=>r.estimated)?' (geschätzt)':''} <b>${eur0(closed.reduce((a,r)=>a+Math.max(0,r.rest),0)/closed.length)}</b></span>`)+`<button class="lh-sub" id="toYear2">${I('gauge',16)} Jahressaldo ${period(off).m.getFullYear()}<span aria-hidden="true">›</span></button>
    <div class="sec" id="vlChart"><div class="sh">Ausgaben, 12 Monate</div>${vlCat?vlCat.ins?insl(vlCat.ins):'':insl(ins12)}${vlCat?`<div class="devf"><button class="chip on" data-cfx aria-label="Filter entfernen">${esc(vlCat.c)} ✕</button><button class="chip" data-cfl>Buchungen ansehen ›</button></div>`:''}<div class="chartbox">${vlCat?lineChart({n:N,labels:lab,tipLab:mlab,series:[{pts:vlCat.pts,col:vlCat.col,dot:true,area:true,name:vlCat.c}],refs:vlCat.avg?[{v:vlCat.avg,col:'var(--muted)',label:'Ø '+eur0(vlCat.avg)}]:[]}):lineChart({n:N,labels:lab,tipLab:mlab,series:bs.length>1?[...ser,{pts:tots,col:'var(--fg)',w:1.6,dash:'2 3',name:'Zusammen'}]:ser,refs:lim&&stableLimit?[{v:lim,col:'var(--bad)',label:KL.label}]:[]})}
     ${vlCat?`<div class="legend"><span><i style="background:${vlCat.col}"></i>${esc(vlCat.c)}</span><span><i style="background:var(--muted)"></i>Ø ohne laufenden Monat</span></div>`:bs.length>1?`<div class="legend">${bs.map(b=>`<span><i style="background:${HEX[b]}"></i>${esc(b)}</span>`).join('')}<span><i style="background:var(--fg)"></i>Zusammen</span></div>`:''}</div></div>
    ${rows.length?monthEndCard(rows,repB==='Alle'?'Alle Budgets':repB):''}
    ${repB=='Alle'?quoteSec(ms,lab,mlab,insl):''}<div class="sec"><div class="sh">Kategorien im Trend</div>${catTrend(bs)}</div><div class="sec"><div class="sh">Entwicklung</div>${(()=>{try{return devHtml()}catch(e){return ''}})()}</div>`}
  return head+catTrend(bs)}
const fd=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:new Date(t).getFullYear()!=now.getFullYear()?'numeric':undefined});
function goalPlan(g){const sv=(g.dep||[]).reduce((a,d)=>a+d.a,0),rest=Math.max((g.ziel||0)-sv,0);const gdt=g.m?yplanNext(g).getTime():g.d;if(!gdt||rest<=0)return null;const mo=Math.max(1,Math.round((gdt-Date.now())/864e5/30.44)),need=Math.ceil(rest/mo),rate=+g.rate||0;return{mo,need,rate,ok:rate>=need,late:gdt<Date.now()}}
const goalDt=g=>g.m?yplanNext(g).getTime():g.d||9e15;
function goalsHtml(){const act=S.goals.filter(g=>!g.done&&!g.dropped).sort((a,b)=>goalDt(a)-goalDt(b)),fin=S.goals.filter(g=>g.done);
  const tot=act.reduce((s,g)=>s+g.dep.reduce((a,d)=>a+d.a,0),0),YS={};yplanStatus().forEach(x=>{if(x.g)YS[x.g.id]=x});
  return `${zielHtml()}${potHtml(sinkPot(),false)}<div class="sec"><div class="sh"><span>Sparziele</span><span>${eur0(tot)} zurückgelegt${S.sink3?' · '+eur0(sinkSum())+'/Monat':''}</span></div><div class="group">${act.map(g=>{const sv=g.dep.reduce((a,d)=>a+d.a,0),pc=Math.min(sv/g.ziel,1),rest=Math.max(g.ziel-sv,0),gr=S.sink3?Math.min(+g.rate||0,rest):Math.max(S.budgets['Sinking Funds']||100,1),mon=gr>0?Math.ceil(rest/gr):0,ys=YS[g.id],pj=g.proj&&projs().find(x=>x.id==g.proj);
   return `<div class="debt gcard3" style="box-sizing:border-box;min-width:0;border-left-color:#A8637F;cursor:default;margin:0 0 10px"><div class="debt-h"><span class="dico" style="background:color-mix(in srgb,#A8637F 18%,transparent);color:#A8637F">${I('target',18)}</span><div class="t"><button class="ed-ic ed-t" data-ged="${g.id}" aria-label="Sparziel bearbeiten" style="font-weight:700">${esc(g.n)}</button><div class="s">Seit ${fd(g.t)} · ${g.from=='Wunsch'?'aus der Wunschliste':g.from=='Jahresplaner'?'aus dem Jahresplaner':g.from=='Projekt'?'für ein Projekt':'selbst angelegt'}${g.g?' · Gefühl damals: '+esc(g.g):''}</div></div></div>${g.m||pj||g.d?`<div class="gbad">${g.d&&!g.m?`<span>${I('calendar',11)} bis ${fd(g.d)}</span>`:''}${g.m?`<span>${I('calendar',11)} fällig ${MN[g.m-1]}${g.yearly?' · jährlich':''}</span>`:''}${pj?`<button data-pjgo="${esc(pj.id)}">${I('target',11)} Projekt ${esc(pj.n)} ›</button>`:''}</div>`:''}
    ${g.w?`<div class="s">„${esc(g.w)}“</div>`:''}
    <div class="debt-big">${rest?`noch <b>${eur0(rest)}</b>`:'<b>Erreicht!</b>'}</div><div class="bar" style="height:10px"><i class="grow" data-to="${(pc*100).toFixed(1)}" ${growFrom[g.id]!=null?`data-from="${(growFrom[g.id]*100).toFixed(1)}"`:''} style="width:${(pc*100).toFixed(0)}%;background:${pc>=1?'var(--ok)':'#A8637F'}"></i></div>
    <div class="s">${eur(sv)} von ${eur(g.ziel)}${rest?(ys?` · noch ${eur(rest)} · ${eur(ys.need)} pro Monat bis ${MN[g.m-1]} · <b class="${ys.ok?'in':'out'}">${ys.ok?'auf Kurs':eur0(ys.behind)+' hinterher'}</b>`:(g.d&&goalPlan(g)?(gp=>` · noch ${eur(rest)} · nötig ${eur0(gp.need)} pro Monat · <b class="${gp.ok?'in':'out'}">${gp.ok?'reicht bis dahin':gp.rate>0?'Rate zu knapp':'Rate fehlt'}</b>`)(goalPlan(g)):mon?` · noch ${eur(rest)}, bei ${eur0(gr)} im Monat ca. ${mon} Monat${mon>1?'e':''}`:` · noch ${eur(rest)} · <button class="ed-link" data-ged="${g.id}" style="color:var(--blue)">Monatsrate festlegen</button>`)):' · Ziel erreicht'}</div>
    ${g.dep.length?`<button class="s ed-link" style="color:var(--blue)" data-ged="${g.id}">${g.dep.length} Einzahlung${g.dep.length>1?'en':''} ansehen und bearbeiten ›</button>`:''}
    ${g.dep.length?`<div class="s">Zuletzt ${eur(g.dep[g.dep.length-1].a)} am ${fd(g.dep[g.dep.length-1].t)}${g.dep[g.dep.length-1].src?' aus '+esc(g.dep[g.dep.length-1].src):''}</div>`:''}
    <div class="choices" style="align-items:center">${rest?`<button data-gdep="${g.id}">${I('piggy',15)} Zurücklegen</button>`:`<button data-gbuy="${g.id}">Jetzt bewusst kaufen</button>`}${g.m&&rest?`<button data-ysk="${g.id}" style="color:var(--muted)">${(g.skip||[]).includes(pkey(period(1)))?MN[period(1).m.getMonth()]+' wieder einplanen':MN[period(1).m.getMonth()]+' aussetzen'}</button>`:''}<button data-gdrop="${g.id}" style="color:var(--muted)">Aufgeben</button><button data-gdel="${g.id}" style="color:var(--bad)">Löschen</button></div>
   </div>`}).join('')||'<div class="empty">Noch keine Ziele. Ein Ziel entsteht aus einem Wunsch, im Jahresplan oder für ein Projekt.</div>'}</div>
   </div>
  <div class="sec"><div class="sh"><span>Neues Sparziel</span></div><div class="mmcard"><div class="shadd"><input id="ypN" placeholder="z. B. Geburtstag Mama"><input id="ypA" inputmode="decimal" placeholder="€" style="flex:0 0 70px;text-align:right"><input id="ypD" type="date" style="flex:0 0 128px;background:var(--fill);border-radius:10px;padding:9px 6px"><button class="btn" id="ypAdd" style="width:auto;padding:9px 12px">${I('plus',18)}</button></div><label class="s" style="display:flex;gap:6px;align-items:center;padding:0 12px 6px"><input id="ypJ" type="checkbox" style="width:auto;flex:none"> jährlich wiederholen</label>
   <div class="chips" style="padding:0 12px 10px">${[['Weihnachten',250,12],['Urlaub',800,7],['Geburtstage',150,5],['Kfz/Steuer',120,3],['Kletterausrüstung',200,4]].map(([n,a,m])=>`<button class="chip" data-ysug="${n}|${a}|${m}">${n}</button>`).join('')}</div></div></div>
  ${fin.length?`<div class="sec"><div class="sh">Erreichte Sparziele</div><div class="group">${fin.map(g=>`<div class="cell plain"><div class="t"><div>${esc(g.n)}</div><div class="s">Angelegt ${fd(g.t)} · gekauft ${fd(g.done)}</div></div><div class="v in" style="display:flex;align-items:center;gap:4px">${I('check',16)}${eur(g.ziel)}</div></div>`).join('')}</div></div>`:''}`}
/* ---------- Wirkung der Impulsbremsen ---------- */
/* ---------- Konsum-Journal ---------- */
const JOUT={resist:['Widerstanden','check','var(--ok)'],wish:['Auf Wunschliste','heart','var(--accent)'],bought:['Gekauft','cart','var(--warn)'],note:['Nur Notiz','pen','var(--muted)']};
function jParse(v){const l=spoken(v).toLowerCase();let txt=String(v).replace(/^\s*(journal|tagebuch|konsum-?journal|notiz|eintrag)\s*[:,-]?\s*/i,'').replace(/,?\s*(\d+(?:[.,]\d{1,2})?)\s*(€|euro)\s*$/i,'').trim();txt=txt.charAt(0).toUpperCase()+txt.slice(1);
  const g=EMOALL.find(x=>l.includes(x.toLowerCase()))||(/stress/.test(l)?'gestresst':/langw?e?weil|langeweile|langweil/.test(l)?'gelangweilt':/belohn|verdient/.test(l)?'Belohnung':/traurig|frust|down/.test(l)?'traurig':/euphor|gute laune|happy/.test(l)?'euphorisch':'');
  const tr=TRIG.find(x=>l.includes(x.toLowerCase()))||(/insta/.test(l)?'Instagram':/tiktok/.test(l)?'TikTok':/werbung|anzeige/.test(l)?'Werbung':/laden|geschäft|schaufenster/.test(l)?'Im Laden':/scroll|online|handy/.test(l)?'Scrollen':/freund|kolleg/.test(l)?'Freunde':'');
  const out=/nicht gekauft|widerstanden|verzichtet|nicht nachgegeben|liegen ?gelassen|nein gesagt/.test(l)?'resist':/wunschliste|warte|merke/.test(l)?'wish':/gekauft|bestellt|nachgegeben|zugeschlagen|geholt/.test(l)?'bought':'note';
  const am=amtIn(l);const um=l.match(/(?:drang|lust|impuls)\D{0,12}(\d)\s*(?:\/|von)\s*5/);return{id:uid(),t:Date.now(),txt,g,tr,out,a:am||null,u:um?+um[1]:null}}
function jIcon(o){const x=JOUT[o]||JOUT.note;return `<span class="ico" style="background:color-mix(in srgb,${x[2]} 16%,transparent);color:${x[2]}">${I(x[1],16)}</span>`}
function jRow(j){return `<button class="jrow" data-jr="${j.id}">${jIcon(j.out)}<span class="jrow-t"><b>${esc(j.txt||JOUT[j.out][0])}</b><small>${new Date(j.t).toLocaleString('de-DE',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${j.g&&j.g!='neutral'?' · '+esc(j.g):''}${j.tr?' · '+esc(j.tr):''}${j.u?' · Drang '+j.u+'/5':''}</small></span>${j.a?`<span class="jrow-v ${j.out=='resist'?'in':''}">${eur(j.a)}</span>`:''}</button>`}
function openJournal(id,pre){S.journal=S.journal||[];const ex=S.journal.find(x=>x.id==id),j=Object.assign({id:uid(),t:Date.now(),txt:'',g:'',tr:'',out:'resist',a:null,u:3},ex||{},pre||{});
  const draw=()=>{$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Journal"><div class="sheet-h"><button id="jX">Abbrechen</button><b>${ex?'Eintrag':'Neuer Eintrag'}</b><button id="jS" style="font-weight:600">Sichern</button></div>
   <div class="sheet-b"><textarea class="box" id="jT" placeholder="Was war los? Z. B. „Wollte nach dem Meeting Sneaker bestellen“" style="min-height:76px">${esc(j.txt)}</textarea>
   <div class="sh" style="padding:0">Wie ging es aus?</div><div class="seg" id="jO">${Object.entries(JOUT).map(([k,v])=>`<button class="${j.out==k?'on':''}" data-v="${k}">${v[0].replace('Auf ','')}</button>`).join('')}</div>
   <div class="group"><div class="cell plain"><label for="jA">Betrag (optional)</label><input id="jA" inputmode="decimal" value="${j.a?String(j.a).replace('.',','):''}" placeholder="0,00" style="max-width:110px;text-align:right;margin-left:auto"><span>€</span></div>
    <div class="cell plain"><span>Drang</span><span style="flex:1"></span><div class="seg" id="jU" style="width:200px">${[1,2,3,4,5].map(n=>`<button class="${j.u==n?'on':''}" data-v="${n}">${n}</button>`).join('')}</div></div>
    <div class="cell plain"><label for="jD">Wann</label><input id="jD" type="datetime-local" value="${new Date(j.t-new Date(j.t).getTimezoneOffset()*6e4).toISOString().slice(0,16)}" style="margin-left:auto"></div></div>
   <div class="sh" style="padding:0;display:flex;justify-content:space-between"><span>Wie hast du dich gefühlt?</span><span id="jVl" style="color:${vCol(jVal(j))};text-transform:none">${jVal(j)==null?'noch offen':VLAB[jVal(j)]}</span></div>
   <div class="group"><div class="cell plain" style="gap:10px"><span aria-hidden="true">☹︎</span><input id="jV" type="range" min="-3" max="3" step="1" value="${jVal(j)==null?0:jVal(j)}" aria-label="Stimmung von negativ bis positiv" style="flex:1;accent-color:${vCol(jVal(j)==null?0:jVal(j))}"><span aria-hidden="true">☺︎</span></div></div>
   <div class="chips wrap" id="jG">${[...new Set([...(EMOV[String(jVal(j)==null?0:jVal(j))]||[]),...jGs(j)])].map(x=>`<button class="chip ${jGs(j).includes(x)?'on':''}" data-v="${esc(x)}" ${jGs(j).includes(x)?`style="border-color:${vCol(jVal(j))}"`:''}>${esc(x)}</button>`).join('')}</div>
   <div class="sh" style="padding:0">Auslöser</div><div class="chips wrap" id="jTr">${TRIG.map(x=>`<button class="chip ${j.tr==x?'on':''}" data-v="${x}">${x}</button>`).join('')}</div>
   ${ex?'<button class="btn soft" id="jDel" style="color:var(--bad)">Eintrag löschen</button>':''}</div></div>`;
   const keep=()=>{j.txt=$('jT').value.trim();j.a=pNum($('jA').value)||null;const d=new Date($('jD').value);if(!isNaN(d))j.t=d.getTime()};
   $('scrim').onclick=$('jX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
   document.querySelectorAll('#jO button').forEach(b=>b.onclick=()=>{keep();j.out=b.dataset.v;draw()});document.querySelectorAll('#jU button').forEach(b=>b.onclick=()=>{keep();j.u=+b.dataset.v;draw()});
   $('jV').oninput=()=>{const v=+$('jV').value;$('jVl').textContent=VLAB[v];$('jVl').style.color=vCol(v);$('jV').style.accentColor=vCol(v)};$('jV').onchange=()=>{keep();j.v=+$('jV').value;draw()};
   document.querySelectorAll('#jG .chip').forEach(b=>b.onclick=()=>{keep();const g=b.dataset.v,L=jGs(j).slice(),i=L.indexOf(g);if(i>=0)L.splice(i,1);else L.push(g);j.gs=L;j.g=L[0]||'';if(j.v==null)j.v=jVal({g:j.g});draw()});document.querySelectorAll('#jTr .chip').forEach(b=>b.onclick=()=>{keep();j.tr=j.tr==b.dataset.v?'':b.dataset.v;draw()});
   if($('jDel'))$('jDel').onclick=()=>{const ss=JSON.stringify(S.journal);S.journal=S.journal.filter(x=>x.id!=j.id);save();$('sheetRoot').innerHTML='';render();tell('Eintrag gelöscht.',()=>{S.journal=JSON.parse(ss);save();render()})};
   $('jS').onclick=()=>{keep();if(!j.txt&&!j.a){$('jT').focus();return}const i=S.journal.findIndex(x=>x.id==j.id);if(i>=0)S.journal[i]=j;else S.journal.push(j);save();$('sheetRoot').innerHTML='';render();if(!ex&&j.out=='note'&&(j.u||0)>=4){setTimeout(()=>openUrge(j.id),250);return}tell(j.out=='resist'?'Stark! Im Journal gespeichert.':'Im Journal gespeichert.');if(j.out=='wish'&&!ex&&j.a)setTimeout(()=>{openWish();setTimeout(()=>{if($('wname'))$('wname').value=j.txt.slice(0,40);if($('wpreis'))$('wpreis').value=String(j.a).replace('.',',')},60)},400)}};draw()}
function jStats(from){const J=(S.journal||[]).filter(j=>j.t>=from),cnt=(k)=>{const m={};J.forEach(j=>{if(j[k])m[j[k]]=(m[j[k]]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const res=J.filter(j=>j.out=='resist'),bou=J.filter(j=>j.out=='bought'),hrs=Array(4).fill(0);J.forEach(j=>{const h=new Date(j.t).getHours();hrs[h<12?0:h<17?1:h<21?2:3]++});
  return{J,res:res.length,resV:res.reduce((s,j)=>s+(j.a||0),0),bou:bou.length,bouV:bou.reduce((s,j)=>s+(j.a||0),0),g:(()=>{const m={};J.forEach(j=>jGs(j).forEach(x=>m[x]=(m[x]||0)+1));return Object.entries(m).sort((a,b)=>b[1]-a[1])})().filter(x=>x[0]!='neutral'),vRes:(()=>{const v=res.map(jVal).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null})(),vBou:(()=>{const v=bou.map(jVal).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null})(),gBou:(()=>{const m={};bou.forEach(j=>jGs(j).forEach(x=>m[x]=(m[x]||0)+1));return Object.entries(m).sort((a,b)=>b[1]-a[1])})(),tr:cnt('tr'),hrs,uAvg:J.filter(j=>j.u).length?J.filter(j=>j.u).reduce((s,j)=>s+j.u,0)/J.filter(j=>j.u).length:null}}
/* ---------- Gefühls-Kalender, Reue-Check, Kurz warten ---------- */
const EMOV={'-3':['wütend','verzweifelt','überfordert','einsam','beschämt'],'-2':['gestresst','traurig','ängstlich','frustriert','erschöpft','neidisch'],'-1':['gelangweilt','unruhig','leer','müde','genervt'],'0':['neutral','gelangweilt','müde','abgelenkt'],'1':['zufrieden','entspannt','Belohnung','dankbar'],'2':['glücklich','verbunden','stolz','Belohnung','motiviert'],'3':['euphorisch','aufgeregt','stolz','verliebt','in Feierlaune']};
const EMOALL=[...new Set(Object.values(EMOV).flat())],EMOOF=g=>{for(const k of ['-3','-2','-1','0','1','2','3'])if(EMOV[k].includes(g))return +k;return null};
const GEFV={neutral:0,gestresst:-2,gelangweilt:-1,Belohnung:1,traurig:-2,euphorisch:3};
const jVal=j=>j.v!=null?j.v:j.g?(GEFV[j.g]!=null?GEFV[j.g]:EMOOF(j.g)):null,jGs=j=>j.gs&&j.gs.length?j.gs:j.g?[j.g]:[];
const vCol=v=>v==null?'#9A93AD':v<0?`color-mix(in srgb,#E5484D ${Math.round(-v/3*100)}%,#9A93AD)`:v>0?`color-mix(in srgb,#2FB36B ${Math.round(v/3*100)}%,#9A93AD)`:'#9A93AD';
const VLAB={'-3':'sehr schlecht','-2':'schlecht','-1':'eher schlecht','0':'neutral','1':'eher gut','2':'gut','3':'sehr gut'};
const MOODC={gestresst:'#E5484D',gelangweilt:'#F0A12D',Belohnung:'#2FB36B',traurig:'#3B82C4',euphorisch:'#D946EF',neutral:'#9A93AD'};
let moodOff=0;
function moodCal(){const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+moodOff);const y=base.getFullYear(),m=base.getMonth(),dim=new Date(y,m+1,0).getDate(),lead=(new Date(y,m,1).getDay()+6)%7;
  const J=S.journal||[],day=d=>new Date(y,m,d).toDateString(),spend=ds=>S.exp.filter(e=>e.type=='out'&&!isPlan(e)&&!isRecE(e)&&new Date(e.t).toDateString()==ds&&TOT.includes(e.b)).reduce((s,e)=>s+e.a,0);
  const cells=[],byMood={};let mx=1;const D=[];for(let d=1;d<=dim;d++){const ds=day(d),js=J.filter(j=>new Date(j.t).toDateString()==ds&&(j.g||j.v!=null||(j.gs&&j.gs.length))),cnt={};js.forEach(j=>jGs(j).forEach(x=>cnt[x]=(cnt[x]||0)+1));const g=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];const vs=js.map(jVal).filter(v=>v!=null),vv=vs.length?Math.round(vs.reduce((a,b)=>a+b,0)/vs.length):null;const sp=spend(ds);mx=Math.max(mx,sp);D.push({d,ds,g:g&&g[0],v:vv,sp,n:js.length});if(g&&new Date(y,m,d)<=new Date()){(byMood[g[0]]=byMood[g[0]]||[]).push(sp)}}
  for(let i=0;i<lead;i++)cells.push('<span></span>');D.forEach(x=>cells.push(`<button class="mcell ${x.ds==new Date().toDateString()?'today':''}" data-mday="${x.ds}" style="${x.g||x.v!=null?`background:color-mix(in srgb,${vCol(x.v)} 30%,var(--card));border-color:${vCol(x.v)}`:''}" title="${x.g||''}${x.v!=null?' · '+VLAB[x.v]:''}"><b>${x.d}</b>${x.sp?`<i style="height:${Math.max(8,x.sp/mx*100).toFixed(0)}%"></i>`:''}</button>`));
  const noMood=D.filter(x=>!x.g&&new Date(x.ds)<=new Date()).map(x=>x.sp),avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,base0=avg(noMood);
  const ins=Object.entries(byMood).map(([g,a])=>({g,v:avg(a),n:a.length})).filter(x=>x.n>=1).sort((a,b)=>b.v-a.v);
  return `<div class="sec"><div class="sh"><span>Gefühls-Kalender</span><span class="mnav"><button class="link" id="moodP">‹</button> ${base.toLocaleDateString('de-DE',{month:'long',year:'numeric'})} <button class="link" id="moodN" ${moodOff>=0?'disabled':''}>›</button></span></div>
   <div class="mcal">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(w=>`<span class="mh">${w}</span>`).join('')}${cells.join('')}</div>
   <div class="legend"><span><i style="background:${vCol(-3)}"></i>sehr schlecht</span><span><i style="background:${vCol(-1)}"></i>eher schlecht</span><span><i style="background:${vCol(0)}"></i>neutral</span><span><i style="background:${vCol(1)}"></i>eher gut</span><span><i style="background:${vCol(3)}"></i>sehr gut</span><span>Balken = Ausgaben aus Budgets</span></div>
   ${ins.length?`<div class="mmcard">${ins.map(x=>`<div class="srow"><div class="srow-h"><span><i class="mdot" style="background:${vCol(GEFV[x.g]!=null?GEFV[x.g]:EMOOF(x.g))}"></i>${esc(x.g)} <small style="color:var(--muted)">${x.n} Tag${x.n>1?'e':''}</small></span><span></span><b>Ø ${eur0(x.v)}</b></div></div>`).join('')}<div class="srow"><div class="srow-h"><span style="color:var(--muted)">Tage ohne Eintrag</span><span></span><b>Ø ${eur0(base0)}</b></div></div></div>
   ${(()=>{const t=ins[0];return t&&noMood.length>=3&&t.n>=2&&t.v>base0*1.3&&t.v-base0>10?`<div class="note">An Tagen mit „${esc(t.g)}“ gibst du im Schnitt ${eur0(t.v-base0)} mehr aus als sonst.</div>`:''})()}`:''}</div>`}
/* Reue-Check */
const isKonsum=e=>e.type=='out'&&!isRecE(e)&&!isCorrE(e)&&e.a>=10&&(/gönn/i.test(e.b)||KONSUM.some(k=>(e.c||'').includes(k)));
function rgDue(){if(!S.rgSince){S.rgSince=Date.now();save()}const n=Date.now();return S.exp.filter(e=>isKonsum(e)&&e.rg==null&&!isPlan(e)&&e.t>=S.rgSince-864e5&&n-e.t>=20*36e5&&n-e.t<7*864e5).sort((a,b)=>b.t-a.t).slice(0,2)}
function rgSet(id,v){const e=S.exp.find(x=>x.id==id);if(!e)return;e.rg=v;save();tell(v?'Notiert. Das nächste Mal hilft dir das beim Entscheiden.':'Schön, dass es sich gelohnt hat!');if(v)setTimeout(()=>openJournal(null,{txt:'Bereue Kauf: '+(e.n||e.c),out:'bought',a:e.a,t:e.t,g:''}),300)}
/* Kurz warten */
let urgeT=null;
function openUrge(jid){S.journal=S.journal||[];if(!jid){const r=S.journal.slice().reverse().find(x=>x.txt=='Kaufimpuls'&&!x.g&&!x.tr&&x.a==null&&Date.now()-x.t<30*6e4);if(r)jid=r.id}let j=S.journal.find(x=>x.id==jid);if(!j){j={id:uid(),t:Date.now(),txt:'Kaufimpuls',g:'',tr:'',out:'note',a:null,u:4};S.journal.push(j);save()}
  const g=(S.goals||[]).filter(x=>!x.done&&!x.dropped).map(x=>({x,ist:(x.dep||[]).reduce((s,d)=>s+d.a,0)})).sort((a,b)=>(b.ist/b.x.ziel)-(a.ist/a.x.ziel))[0];
  const draw=()=>{const left=S.urge&&S.urge.jid==j.id?Math.max(0,S.urge.until-Date.now()):null,mm=left!=null?Math.floor(left/6e4)+':'+String(Math.floor(left%6e4/1e3)).padStart(2,'0'):'10:00';
   $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Kurz warten"><div class="sheet-h"><button id="ugX">Schließen</button><b>Kurz warten</b><span style="width:60px"></span></div>
   <div class="sheet-b"><div class="urge-t">${left==null?'Kurz innehalten.':left>0?'Atmen. Warten. Weitergehen.':'Die 10 Minuten sind um.'}</div>
   <div class="urge-c ${left===0?'done':''}">${left===0?I('check',40):mm}</div>
   ${left==null?`<button class="btn" id="ugGo">10 Minuten warten</button>`:left>0?``:''}
   <div class="mmcard">${j.a?`<div class="srow"><div class="srow-h"><span>${I('briefcase',15)} Das sind</span><span></span><b>${std(j.a)}</b></div></div>`:''}
    ${g?`<div class="srow"><div class="srow-h"><span>${I('target',15)} ${esc(g.x.n)}</span><span></span><b>noch ${eur0(Math.max(g.x.ziel-g.ist,0))}</b></div></div>`:''}
    <div class="srow"><div class="srow-h"><span>${I('heart',15)} Auf die Wunschliste setzen</span><span></span><b>${j.a?Math.round(wait(j.a)/864e5)+' Tage':'Wartezeit'}</b></div></div>
    <div class="srow" style="color:var(--muted);font-size:13px">Was brauchst du gerade wirklich? Pause, Bewegung, jemanden anrufen, ein Glas Wasser?</div></div>
   <div class="sh" style="padding:0">Wie ist es ausgegangen?</div><div class="choices"><button data-ugo="resist">Widerstanden</button><button data-ugo="wish">Wunschliste</button><button data-ugo="bought">Doch gekauft</button></div></div></div>`;
   $('scrim').onclick=$('ugX').onclick=()=>{clearInterval(urgeT);$('sheetRoot').innerHTML='';render()};
   if($('ugGo'))$('ugGo').onclick=()=>{S.urge={jid:j.id,until:Date.now()+10*6e4};save();try{pushPlan(true)}catch(e){}draw()};
   document.querySelectorAll('[data-ugo]').forEach(b=>b.onclick=()=>{j.out=b.dataset.ugo;if(S.urge&&S.urge.jid==j.id)S.urge=null;save();clearInterval(urgeT);$('sheetRoot').innerHTML='';render();tell(j.out=='resist'?'Stark! Das zählt in deiner Verzicht-Bilanz.':j.out=='wish'?'Ab auf die Wunschliste.':'Okay. Ehrlich notiert ist auch ein Schritt.');
     if(j.out=='wish')setTimeout(()=>{openWish();setTimeout(()=>{if($('wname'))$('wname').value=(j.txt||'').slice(0,40);if(j.a&&$('wpreis'))$('wpreis').value=String(j.a).replace('.',',')},60)},350)})};
  clearInterval(urgeT);urgeT=setInterval(()=>{if(!document.querySelector('[aria-label="Kurz warten"]')){clearInterval(urgeT);return}if(S.urge&&S.urge.jid==j.id){const l=S.urge.until-Date.now();if(l<=0){clearInterval(urgeT);if(navigator.vibrate)navigator.vibrate([80,60,80])}draw()}},1000);draw()}
function journalHtml(){const J=(S.journal||[]).slice().sort((a,b)=>b.t-a.t),st=jStats(Date.now()-30*864e5),HL=['morgens','mittags','abends','nachts'],hm=st.hrs.indexOf(Math.max(...st.hrs));
  const RG=S.exp.filter(e=>e.rg!=null&&e.t>Date.now()-90*864e5),rgN=RG.filter(e=>e.rg).length;
  return `<div class="jbtns"><button class="btn" id="jUrge" style="display:flex;justify-content:center;gap:6px;align-items:center;background:var(--bad)">${I('alert',18)}Ich habe gerade einen Kaufimpuls</button><button class="btn soft" id="jNew" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('plus',18)}Eintrag schreiben</button></div>
   
   ${st.J.length>=3?`<div class="sec"><div class="sh">Deine Muster · 30 Tage</div><div class="jins">
    <div><b>${st.res}</b><span>widerstanden${st.resV?' · '+eur0(st.resV):''}</span></div><div><b>${st.bou}</b><span>nachgegeben${st.bouV?' · '+eur0(st.bouV):''}</span></div>
    ${st.g[0]?`<div><b>${esc(st.g[0][0])}</b><span>häufigstes Gefühl (${st.g[0][1]}×)</span></div>`:''}${st.tr[0]?`<div><b>${esc(st.tr[0][0])}</b><span>häufigster Auslöser (${st.tr[0][1]}×)</span></div>`:''}
    <div><b>${HL[hm]}</b><span>die meisten Impulse</span></div>${st.vBou!=null||st.vRes!=null?`<div><b style="color:${vCol(st.vBou!=null?Math.round(st.vBou):null)}">${st.vBou!=null?(st.vBou>0?'+':'')+st.vBou.toFixed(1).replace('.',','):'–'}</b><span>Ø Stimmung beim Nachgeben</span></div><div><b style="color:${vCol(st.vRes!=null?Math.round(st.vRes):null)}">${st.vRes!=null?(st.vRes>0?'+':'')+st.vRes.toFixed(1).replace('.',','):'–'}</b><span>Ø Stimmung beim Widerstehen</span></div>`:''}${st.uAvg?`<div><b>${st.uAvg.toFixed(1).replace('.',',')}/5</b><span>Ø Drang</span></div>`:''}</div>
    ${st.tr[0]&&st.bou?`<div class="note">${(()=>{const t=st.tr[0][0],b=st.J.filter(j=>j.tr==t&&j.out=='bought').length;return b?`Bei „${esc(t)}“ gibst du ${b} von ${st.tr[0][1]} Malen nach. Vielleicht hilft es, diesen Auslöser gezielt zu meiden.`:`Bei „${esc(t)}“ bleibst du bisher standhaft. Weiter so!`})()}</div>`:''}</div>`:''}
   ${RG.length?`<div class="sec"><div class="sh">Reue-Check · 90 Tage</div><div class="jins"><div><b>${RG.length-rgN}</b><span>Käufe haben sich gelohnt</span></div><div><b>${rgN}</b><span>bereut · ${eur0(RG.filter(e=>e.rg).reduce((s,e)=>s+e.a,0))}</span></div></div>${rgN?`<div class="note">Bereut: ${RG.filter(e=>e.rg).slice(0,4).map(e=>esc(e.n||e.c)).join(', ')}${(()=>{const c={};RG.filter(e=>e.rg).forEach(e=>c[e.c]=(c[e.c]||0)+1);const t=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return t&&t[1]>1?`. Am häufigsten in „${esc(t[0])}“.`:''})()}</div>`:''}</div>`:''}
   ${moodCal()}
   <div class="sec"><div class="sh">Einträge</div><div class="mmcard">${J.map(jRow).join('')||'<div class="empty">Noch keine Einträge. Schreib auf, wenn dich ein Kaufimpuls packt, egal ob du nachgibst oder nicht.</div>'}</div></div>`}
function wirkung(from){const W=S.wish||[],f=x=>(x||0)>=from;
  const dropped=W.filter(w=>w.s=='verworfen'&&f(w.dt||w.t)),saved=W.filter(w=>w.s=='Sparziel'&&f(w.dt||w.t)),bought=W.filter(w=>w.s=='gekauft'&&f(w.dt||w.t)),open=W.filter(w=>w.s=='offen');
  const goalsDone=(S.goals||[]).filter(g=>g.done&&f(g.done)),ovr=(S.ovrLog||[]).filter(x=>f(x.t)),blocked={length:Math.max(0,(S.brakeAtt||[]).filter(t=>f(t)).length-ovr.length)};
  const jr=(S.journal||[]).filter(j=>j.out=='resist'&&f(j.t));const decided=dropped.length+saved.length+bought.length;
  return{jr:jr.length,jrV:jr.reduce((s,j)=>s+(j.a||0),0),dropV:dropped.reduce((s,w)=>s+(w.p||0),0)+jr.reduce((s,j)=>s+(j.a||0),0),drop:dropped.length,saveV:saved.reduce((s,w)=>s+(w.p||0),0),save:saved.length,buy:bought.length,buyV:bought.reduce((s,w)=>s+(w.p||0),0),open:open.length,goals:goalsDone.length,ovr:ovr.length,blocked:blocked.length,rate:decided?Math.round((dropped.length+saved.length)/decided*100):null}}
function wirkungHtml(){const y=new Date(new Date().getFullYear(),0,1).getTime(),m=period(0).s.getTime(),Y=wirkung(y),M=wirkung(m);if(!Y.drop&&!Y.save&&!Y.buy&&!Y.ovr&&!Y.blocked&&!Y.jr)return '';
  return `<div class="wk"><div class="wk-h">${I('sparkle',16)}<b>Dein Verzicht wirkt</b></div>
   <div class="wk-big">${eur0(Y.dropV+Y.saveV)}<small>${new Date().getFullYear()} nicht spontan ausgegeben</small></div>
   <div class="lh-ro" style="justify-content:flex-start;gap:6px 16px;flex-wrap:wrap;margin:8px 0 4px"><span>Losgelassen <b>${Y.drop}</b></span><span>Zu Sparzielen <b>${Y.save}</b></span><span>Verzicht <b>${Y.rate==null?'–':Y.rate+' %'}</b></span>${Y.blocked?`<span>Bremse <b>${Y.blocked}</b></span>`:''}${Y.jr?`<span>Widerstanden <b>${Y.jr}</b></span>`:''}</div>
   <div class="wk-f">Diesen Monat: ${eur0(M.dropV+M.saveV)} gespart durch Warten${M.ovr?` · Bremse ${M.ovr}× gelöst`:''}${Y.buy?` · gekauft nach Wartezeit: ${Y.buy} (${eur0(Y.buyV)})`:''}</div></div>`}
function goalDelete(g){const sn=JSON.stringify({g:S.goals,w:S.wish});S.goals=S.goals.filter(x=>x!==g);S.wish=S.wish.filter(w=>!(w.s=='Sparziel'&&(g.wid?w.id==g.wid:w.n==g.n)));save();render();tell(g.n+' gelöscht.',()=>{const o=JSON.parse(sn);S.goals=o.g;S.wish=o.w;save();render()})}
function nbDelete(k){const t=k[0],v=k.slice(2);if(t=='g'){const g=S.goals.find(x=>x.id==v);if(g)goalDelete(g);return}const w=S.wish[+v];if(!w)return;const sn=JSON.stringify(S.wish);S.wish.splice(+v,1);save();render();tell(w.n+' gelöscht.',()=>{S.wish=JSON.parse(sn);save();render()})}
function notBoughtHtml(){const nb=[...S.wish.map((w,i)=>[w,i]).filter(([w])=>w.s=='verworfen').map(([w,i])=>({n:w.n,p:w.p,t:w.dt||w.t,g:w.g,w:w.w,k:'Wunsch verworfen',key:'w:'+i})),
   ...S.goals.filter(g=>g.dropped).map(g=>({n:g.n,p:g.ziel,t:g.dropped,g:g.g,w:g.w,k:'Sparziel aufgegeben',key:'g:'+g.id}))].sort((a,b)=>b.t-a.t);
  const bought=S.wish.filter(w=>w.s=='gekauft'),bySt={};nb.forEach(x=>bySt[x.g||'–']=(bySt[x.g||'–']||0)+x.p);
  return `<div class="sec"><div class="sh"><span>Nicht gekauft</span><span>${nb.length} Wünsche</span></div>
  <div class="balance" style="background:linear-gradient(150deg,var(--ok),color-mix(in srgb,var(--ok) 60%,var(--blue)))"><div class="gsub" style="color:inherit;opacity:.85">Gespart durch Verzicht</div><div class="bal">${eur(gespartV())}</div>
   <div class="gsub" style="color:inherit;opacity:.85">Das sind ${std(gespartV())}${bought.length?` · ${bought.length} bewusst gekauft`:''}</div></div>
  <div class="group">${nb.map(x=>`<div class="cell plain"><div class="t"><div>${esc(x.n)}</div><div class="s">${fd(x.t)} · ${x.k}${x.g?' · '+esc(x.g):''}</div>${x.w?`<div class="s">„${esc(x.w)}“</div>`:''}</div><div class="v" style="color:var(--ok)">${eur(x.p)}</div><button class="ed-ic" data-nbx="${x.key}" aria-label="Eintrag löschen" style="color:var(--bad)">${I('trash',16)}</button></div>`).join('')||'<div class="empty">Noch nichts verworfen.</div>'}</div>
  ${Object.keys(bySt).length?`<div class="note">Verzichtet nach Gefühl: ${Object.entries(bySt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>esc(k)+' '+eur0(v)).join(' · ')}</div>`:''}</div>`}
/* v714: Jahreswechsel nur, wenn er wirklich ansteht (Monatsabschluss entfällt) */function yeDue(){try{const o=yeTarget();return o!=null&&!(S.closeDone||{})[pkey(period(o))]}catch(e){return false}}
let wishV='Zukunft',wishS='Offen',zukV='Aus',zielV='Liste';
const GEF=['neutral','gestresst','gelangweilt','Belohnung','traurig','euphorisch'],TRIG=['Instagram','TikTok','Newsletter','Werbung','Freunde','Im Laden','Scrollen','Bedarf','Sonstiges'];
const tod=t=>{const h=new Date(t).getHours();return h<11?'Morgens':h<15?'Mittags':h<19?'Nachmittags':h<23?'Abends':'Nachts'};
function wishRow(w,i){const left=w.t+wait(w.p)-Date.now(),d=Math.ceil(left/864e5),pc=Math.min(1,1-left/wait(w.p));
  return `<div class="wrow"><div class="wrow-h"><div class="t"><div style="display:flex;align-items:center;gap:6px"><button class="ed-ic ed-t" data-wed="${i}" aria-label="Wunsch bearbeiten"><b>${esc(w.n)}</b></button></div><button class="hours ed-link" data-setgo="lohn" title="Stundenlohn ändern">${std(w.p)}</button>
   <div class="s">${esc(w.g)}${w.tr?' · '+esc(w.tr):''}${w.w?' · „'+esc(w.w)+'“':''}${w.l?` · <a href="${esc(w.l)}" target="_blank" rel="noopener" style="color:var(--blue)">Link</a>`:''}</div></div><div class="v"><b>${eur(w.p)}</b></div></div>
   <div class="bar" style="height:6px"><i style="width:${(pc*100).toFixed(0)}%;background:${left>0?'var(--muted)':'var(--ok)'}"></i></div>
   ${left>0?`<div class="s" style="display:flex;gap:4px;align-items:center">${I('hourglass',13)} Noch ${d} Tag${d>1?'e':''} Sperre · frei ab ${new Date(w.t+wait(w.p)).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}</div>
     <div class="choices"><button data-i="${i}" data-s="Sparziel">Schon jetzt als Sparziel</button><button data-i="${i}" data-s="verworfen" style="color:var(--muted)">Verwerfen</button></div>`
    :`<div class="s">14 Tage vorbei. Willst du das immer noch?</div><div class="choices"><button data-kc="${i}">Aus ${esc(SHORT[GN()]||GN())} kaufen</button><button data-i="${i}" data-s="Sparziel">Als Ziel ansparen</button><button data-i="${i}" data-s="verworfen" style="color:var(--muted)">Verwerfen</button></div>`}</div>`}
function musterHtml(){const W=S.wish;if(!W.length)return '';const grp=f=>{const g={};W.forEach(w=>{const k=f(w)||'ohne Angabe';g[k]=g[k]||{n:0,v:0,no:0};g[k].n++;g[k].v+=w.p;if(w.s=='verworfen')g[k].no++});return Object.entries(g).sort((a,b)=>b[1].n-a[1].n)};
  const tbl=(t,rows)=>`<div class="sec"><div class="sh">${t}</div><div class="mmcard">${rows.map(([k,x])=>`<div class="srow"><div class="srow-h"><span>${esc(k)}</span><span class="s" style="font-size:12px;color:var(--muted)">${x.n} ${x.n==1?'Wunsch':'Wünsche'} · ${Math.round(x.no/x.n*100)} % verworfen</span><span>${eur0(x.v)}</span></div><div class="bar" style="height:5px"><i style="width:${(x.n/W.length*100).toFixed(0)}%;background:var(--blue)"></i></div></div>`).join('')}</div></div>`;
  const tr=grp(w=>w.tr),top=tr[0],hints=[];if(top&&['Instagram','TikTok','Scrollen'].includes(top[0]))hints.push('Die meisten Wünsche kommen beim Scrollen. Shopping-Accounts entfolgen oder Bildschirmzeit für die App begrenzen.');
  if(top&&top[0]=='Newsletter')hints.push('Newsletter sind dein häufigster Auslöser. Heute zwei davon abbestellen.');const g=grp(w=>w.g)[0];if(g&&g[0]!='neutral')hints.push(`Bei „${g[0]}“ entstehen die meisten Wünsche. Plane für solche Momente eine Alternative, zum Beispiel eine Runde Klettern oder ein Anruf.`);
  return `<div class="sec"><div class="sh">Deine Muster</div>${hints.map(x=>`<div class="tip">${x}</div>`).join('')}</div>${tbl('Nach Gefühl',grp(w=>w.g))}${tbl('Nach Auslöser',tr)}${tbl('Nach Tageszeit',grp(w=>tod(w.t)))}`}
function viewGeld(){if(posView)return posHtml();
  const dots=`<button class="ab-ic" id="vmMenuB" aria-label="Mehr" aria-expanded="false"><svg class="i" viewBox="0 0 24 24" style="width:21px;height:21px" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg></button>`;
  return appbar({title:'Vermögen',left:dots})+`<div class="vmmenu" id="vmMenu" style="display:none"><button class="chip" id="umBtn">${I('swap',14)} Umbuchen</button><button class="chip" id="accBtn">${I('wallet',14)} Konten verwalten</button><button class="chip" id="vbBtn">${I('wallet',14)} Bestand &amp; Zinsen</button>${toolBar(['ru','pension'],true)}</div>`+pnHintH('verm')+wealthCard()+depotHtml()+(avdRowOn()?'':avdEntryHtml())}
function viewWish(){if(wishV=='Kommt')wishV='Zukunft';const open=S.wish.map((w,i)=>[w,i]).filter(([w])=>w.s=='offen'),act=S.goals.filter(g=>!g.done&&!g.dropped).length;
  const ZS=zwStat();
  const head=appbar({title:'Planen',left:wishV=='Ziele'?`${selMenu('zielV','Ziele oder Impulse',[['Liste','Ziele'],['Impulse','Impulse']],zielV=='Impulse'?'Impulse':'Liste')}<button class="ab-ic" id="wishNew" aria-label="Neuer Wunsch">${I('plus',22)}</button>`:`<button class="ab-pl" id="pcOpen" aria-label="Änderung planen">${I('plus',15)}Änderung</button>`,/* v795: eine Leiste statt zwei */tabs:{id:'wishV',cur:wishV=='Ziele'?'Ziele':zukWide()&&zukV=='Chg'?'Aus':zukV,items:[...(zukWide()?[['Aus','Planung',yeDue()?'!':''],['Rl','Rücklagen']]:[['Aus','Ausblick',yeDue()?'!':''],['Chg','Änderungen'],['Rl','Rücklagen']]),['Ziele','Ziele',act+open.length]]}});
  /* v547: Jahresplaner liegt unter Ziele (vorher Planen › Zukunft) */
  if(wishV=='Ziele'&&zielV=='Impulse')return head+wirkungHtml()+notBoughtHtml()+musterHtml()+journalHtml().replace(/<button class="btn" id="jUrge"[\s\S]*?<\/button>/,'');
  if(wishV=='Ziele'){const D=(S.debts||[]).filter(d=>!d.done);
   const flow=`<div class="zwflow"><span><b>${ZS.wartet}</b>wartet</span><i>›</i><span><b>${ZS.spart}</b>spart</span><i>›</i><span><b>${ZS.gekauft}</b>gekauft</span><span><b>${ZS.verworfen}</b>verworfen</span></div>`;
   const wait0=`<div class="jbtns"><button class="btn" id="jUrge" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('hourglass',18)}Kaufcheck: Ich habe gerade einen Kaufimpuls</button></div><div class="sec"><div class="sh"><span>Wartet</span></div><div class="mmcard">${open.map(([w,i])=>wishRow(w,i)).join('')||'<div class="empty">Keine Wünsche in der Wartezeit. Neue Wünsche warten zuerst, bevor sie ein Sparziel werden.</div>'}</div></div>`;
   return head+flow+wait0+goalsHtml()+(D.length?`<div class="sec"><div class="sh"><span>Schuldenfrei</span><button class="link" data-set="debts">Alle</button></div>${D.map(debtCard).join('')}</div>`:'')+toolBar(D.length?['proj']:['proj','debts'])}
  if(wishV=='Zukunft')return head+(yeDue()?viewYearEnd(true):'')+`${zukV=='Rl'?(rlAccN()&&rlRecs().length?rlCardH():'<div class="tip">Noch keine Rücklagen. Eine wiederkehrende Ausgabe, die seltener als monatlich anfällt, kann Rücklagen ansparen.</div>'):zukWide()?planWideHtml():zukV=='Chg'?chgPageHtml():ausHtml()}
`;
  wishV='Zukunft';return viewWish()}
function openDebt(i){const d=i>=0?Object.assign({},S.debts[i]):{n:'',total:'',interest:'',rate:'',start:ymd(Date.now()),match:'',note:''};
  $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Kredit"><div class="sheet-h"><button id="dX">Abbrechen</button><b>${i>=0?'Kredit bearbeiten':'Neuer Kredit'}</b><button id="dS" style="font-weight:600">Sichern</button></div>
  <div class="sheet-b"><div class="group">
   <div class="cell plain"><label for="dn">Name</label><input id="dn" value="${esc(d.n)}" placeholder="z. B. Anyfin Kredit"></div>
   <div class="cell plain"><label for="dt">Gesamtbetrag</label><input id="dt" inputmode="decimal" value="${d.total??''}"></div>
   <div class="cell plain" style="padding-top:0"><div class="s" style="font-size:12px;color:var(--muted)">Ohne Zinssatz: Summe aller Raten inkl. Zinsen. Mit Zinssatz und Stand (unten): die ursprüngliche Kreditsumme.</div></div>
   <div class="cell plain"><label for="dz">davon Zinsen</label><input id="dz" inputmode="decimal" value="${d.interest??''}"></div>
   <div class="cell plain"><label for="dr">Monatsrate</label><input id="dr" inputmode="decimal" value="${(debtRec(d)?debtRec(d).a:d.rate)??''}"></div>${debtRec(d)?`<div class="cell plain" style="padding-top:0"><div class="s" style="font-size:12px;color:var(--muted)">${I('repeat',11)} Verknüpft mit der wiederkehrenden Buchung „${esc(debtRec(d).n||'')}“. Eine Änderung der Rate gilt dort mit.</div></div>`:''}
   <div class="cell plain"><label for="dap">Zinssatz % p. a. (optional)</label><input id="dap" inputmode="decimal" value="${d.apr??''}" placeholder="z. B. 11,6"></div>
   <div class="cell plain"><label for="dan">Stand laut Kreditgeber (optional)</label><input id="dan" inputmode="decimal" value="${d.anchor?d.anchor.rest:''}" placeholder="aktueller Restbetrag"></div><div class="cell plain" style="padding-top:0"><div class="s" style="font-size:12px;color:var(--muted)">Mit Zinssatz und Stand rechnet die App die echte Restschuld: Gesamtbetrag = ursprüngliche Kreditsumme, jede Rate nach dem Stand-Tag wird in Zins und Tilgung geteilt.${d.anchor?` Stand vom ${new Date(d.anchor.d+'T12:00').toLocaleDateString('de-DE')}.`:''}</div></div>
   <div class="cell plain"><label for="dd">Erste Rate</label><input id="dd" type="date" value="${d.start}"></div>
   <div class="cell plain"><label for="dm">Erkennen an Notiz</label><input id="dm" value="${esc(d.match||'')}" placeholder="z. B. Anyfin"></div>
   <div class="cell plain"><label for="dno">Wofür</label><input id="dno" value="${esc(d.note||'')}" placeholder="optional"></div></div><div class="note" id="dErr" style="padding:0;color:var(--bad)"></div></div></div>`;
  $('scrim').onclick=$('dX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
  $('dS').onclick=()=>{const err=m=>{$('dErr').textContent=m};const o={id:d.id||uid(),n:$('dn').value.trim(),total:pNum($('dt').value),interest:$('dz').value.trim()?pNum($('dz').value):0,rate:pNum($('dr').value),start:$('dd').value,match:$('dm').value.trim()||$('dn').value.trim().split(' ')[0],note:$('dno').value.trim()};if(d.paidBefore)o.paidBefore=d.paidBefore;
    const cents=v=>Number.isFinite(v)&&Math.abs(v*100-Math.round(v*100))<1e-6;
    if(!o.n||!cents(o.total)||o.total<=0||!cents(o.rate)||o.rate<=0){err('Bitte Name, positiven Gesamtbetrag und positive Rate auf Cent genau eintragen.');return}
    if(!cents(o.interest)||o.interest<0||!o.start||!Number.isFinite(new Date(o.start+'T12:00').getTime())){err('Zinsen dürfen nicht negativ sein. Bitte ein gültiges Datum eintragen.');return}
    {const apText=$('dap').value.trim(),anText=$('dan').value.trim(),ap=pNum(apText),an=pNum(anText);if(apText||anText){if(!apText||!anText||!Number.isFinite(ap)||ap<0||!cents(an)||an<0){err('Für die echte Restschuld bitte Zinssatz (auch 0 %) und nichtnegativen Stand gemeinsam angeben.');return}o.apr=ap;o.anchor=d.anchor&&Math.abs(d.anchor.rest-an)<0.005?Object.assign({},d.anchor):{rest:an,d:ymd(Date.now())};if(ap===0)o.anchor.zeroApr=true;else delete o.anchor.zeroApr}}
    S.debts=S.debts||[];const lr=debtRec(o);if(lr){o.rid=lr.id;if(lr.a!==o.rate)recSetA(lr,o.rate)}if(i>=0)S.debts[i]=o;else S.debts.push(o);save();$('sheetRoot').innerHTML='';render();tell('Gesichert.',0,'nod',1)};renderAsst()}
/* neu = {n,make,undo}: Zielkonto, das es noch nicht gibt; angelegt wird es erst beim Sichern, nie beim Öffnen */
function openRec(i,pre,neu){const r=i>=0?Object.assign({},S.rec[i]):Object.assign({id:uid(),type:'out',b:ALL.includes('Comdirect')?'Comdirect':ALL[0],c:'',a:0,n:'',day:new Date().getDate(),every:1,start:ymd(Date.now())},pre||{});
  r.skip=(r.skip||[]).slice();const OV={},KO={};
  const draw=()=>{const cs=cats(r.b)||[['Sonstiges','dot']];if(r.type!='tr'&&!cs.some(c=>c[0]==r.c))r.c=cs[0][0];
   const NX=[];if(!r.paused)for(let o=0;o<=24&&NX.length<3;o++){const p=period(o),d=recDue(r,p);if(!d)continue;const k=pkey(p);if(S.exp.some(e=>e.rid==r.id&&e.pk==k))continue;const v=recView(r,p);KO[k]=o;NX.push({d,k,o,a:OV[k]!=null?OV[k]:v.a,v:OV[k]!=null?null:v})}
   const nx0=NX.find(x=>!r.skip.includes(x.k)),aft=nx0&&r.type!='in'&&ALL.includes(r.b)?calc(r.b,nx0.o).rest-nx0.a+(rlOn(r)?Math.min(nx0.a,(r.fund&&r.fund.got)||0):0):null;
   const nxH=NX.length?`<div class="lbl">Nächste Termine</div><div class="group">${NX.map(x=>{const sk=r.skip.includes(x.k);return `<div class="cell plain"><div class="t"><div style="${sk?'text-decoration:line-through;opacity:.55':''}">${x.d.toLocaleDateString('de-DE',Object.assign({weekday:'short',day:'numeric',month:'short'},x.d.getFullYear()!=new Date().getFullYear()?{year:'numeric'}:{}))}</div>${x.v&&x.v.kind&&x.v.kind!='new'?`<div class="s">angepasst · ${esc(x.v.lab)} (sonst ${eur(x.v.base)}) <button class="link" data-rrs="${x.k}" style="padding:0">zurücksetzen</button></div>`:''}${x===nx0&&aft!=null?`<div class="s" style="${aft<0?'color:var(--bad)':''}">danach auf ${esc(SHORT[r.b]||r.b)}: ${eur(aft)}${aft<0?' · nicht gedeckt, wird zurückgehalten':''}</div>`:''}</div><input data-rov="${x.k}" data-d="${String(x.a).replace('.',',')}" inputmode="decimal" aria-label="Betrag nur für diesen Termin" value="${String(x.a).replace('.',',')}" class="${r.type=='in'?'in':r.type=='tr'?'trc':''}" style="width:92px;text-align:right;margin-right:8px;font-weight:700;font-variant-numeric:tabular-nums;background:var(--fill);border-radius:8px;padding:6px 8px"><button class="chip" data-rsk="${x.k}">${sk?'Doch buchen':'Aussetzen'}</button></div>`}).join('')}</div>`:'';
   $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Wiederkehrende Buchung"><div class="sheet-h"><button id="rX">Abbrechen</button><b>${i>=0?'Bearbeiten':'Neu'}</b><button id="rS" style="font-weight:600">Sichern</button></div>
   <div class="sheet-b"><div class="seg" id="rTyp">${[['out','Ausgabe'],['in','Einnahme'],['tr','Umbuchung']].map(t=>`<button class="${r.type==t[0]?'on':''}" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
   <div class="group"><div class="cell plain"><label for="rN">Name</label><input id="rN" value="${esc(r.n)}" placeholder="z. B. Miete"></div>
    <div class="cell plain"><label for="rA">Betrag</label><input id="rA" inputmode="decimal" value="${r.a?String(r.a).replace('.',','):''}"></div>
    <div class="cell plain"><label for="rB">${r.type=='tr'?'Von':'Konto'}</label><select id="rB">${ALL.map(a=>`<option ${r.b==a?'selected':''}>${esc(a)}</option>`).join('')}</select></div>
    ${r.type=='tr'?`<div class="cell plain"><label for="rT">Nach</label><select id="rT">${(neu&&!ALL.includes(neu.n)?[...ALL,neu.n]:ALL).filter(a=>a!=r.b).map(a=>`<option ${r.to==a?'selected':''}>${esc(a)}</option>`).join('')}</select></div>`:
     `<div class="cell plain"><label for="rC">Kategorie</label><select id="rC">${cs.map(c=>`<option ${r.c==c[0]?'selected':''}>${esc(c[0])}</option>`).join('')}</select></div>`}
    <div class="cell plain"><label for="rD">Am Tag</label><select id="rD">${Array.from({length:31},(_,k)=>`<option value="${k+1}" ${r.day==k+1?'selected':''}>${k+1}.</option>`).join('')}</select></div>
    <div class="cell plain"><label for="rE">Rhythmus</label><select id="rE">${[[1,'monatlich'],[2,'alle 2 Monate'],[3,'vierteljährlich'],[6,'halbjährlich'],[12,'jährlich']].map(([v,l])=>`<option value="${v}" ${(r.every||1)==v?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="cell plain"><label for="rSt">Ab</label><input id="rSt" type="date" value="${r.start||''}"></div>${(t=>t?`<div class="cell plain" id="rLate" role="status" style="background:color-mix(in srgb,var(--warn) 14%,var(--card))!important;box-shadow:inset 4px 0 0 var(--warn)"><div class="t"><div style="white-space:normal">${t}</div><div class="s" style="white-space:normal">Der Beginn liegt nach dem ${r.day}. des Monats.</div></div></div>`:'')(recLate(r))}
    <div class="cell plain"><label for="rEn">Bis (optional)</label><input id="rEn" type="date" value="${r.end||''}"></div>
    ${r.type=='out'&&!isK(r.b)?`<div class="cell plain" style="background:color-mix(in srgb,var(--warn) 12%,var(--card))"><div class="t"><div>${esc(r.b)} ist ein Budget</div><div class="s">Diese Ausgabe geht dann jeden Monat von deinem ${esc(r.b)}-Budget ab. Fixkosten gehören aufs Eingangskonto.</div></div>${pufAcc()?`<button class="chip" id="rToK">Nach ${esc(pufAcc().n)}</button>`:''}</div>`:''}
    ${r.type=='out'?[0,1,2].map(i=>{const q=rfParts(r)[i]||{};return `<div class="cell plain"><label for="rRw${i}">${i?'Und':'Mitbezahlt von'}</label><input id="rRw${i}" placeholder="${['z. B. Carina','z. B. Tina','weitere Person'][i]}" value="${esc(q.who||'')}"><input id="rRa${i}" inputmode="decimal" placeholder="0" value="${q.a?String(q.a).replace('.',','):''}" style="width:70px;text-align:right"><span>€</span></div>`}).join('')+(r.rf&&r.rf.a>0?`<div class="cell plain" style="padding-top:0"><span class="s" style="font-size:12px;color:var(--muted)">Dein Anteil ${eur(Math.max(0,(r.a||0)-r.rf.a))}. Die Rücklagen sparen nur diesen Teil, jede Person kommt einzeln als „Rückzahlung offen“ zurück.</span></div>`:''):''}
    ${r.type=='out'&&(r.every||1)>=3&&r.b!=rlAccN()?`<div class="cell plain"><label for="rSp">Über Rücklagen ansparen</label><span style="flex:1"></span><input id="rSp" type="checkbox" class="switch" ${r.spread!==false?'checked':''}></div><div class="cell plain" style="padding-top:0"><span class="s" style="font-size:12px;color:var(--muted)">${r.spread!==false?`Rund ${eur0(Math.ceil((r.a||0)/(r.every||1)-0.001))} im Monat zurücklegen. Die Zahlung kommt dann aus den Rücklagen und belastet den Fälligkeitsmonat nicht.`:'Die Zahlung belastet den Fälligkeitsmonat voll.'}</span></div>`:''}
    <div class="cell plain"><label for="rWd">Nur Werktage</label><span style="flex:1"></span><input id="rWd" type="checkbox" class="switch" ${recWdOn(r)?'checked':''}></div><div class="cell plain" style="padding-top:0"><span class="s" style="font-size:12px;color:var(--muted)">Wochenende und Feiertage (Bayern): ${r.type=='in'?'auf den Werktag davor':'auf den nächsten Werktag'}</span></div><div class="cell plain"><label for="rP">Pausieren</label><span style="flex:1"></span><input id="rP" type="checkbox" class="switch" ${r.paused?'checked':''}></div>${r.type!='in'?`<div class="cell plain"><label for="rNeg">Auch ohne Deckung buchen</label><span style="flex:1"></span><input id="rNeg" type="checkbox" class="switch" ${r.neg?'checked':''}></div>`:''}</div>${nxH}
   ${NX.length?'':''}<div class="note" id="rErr" style="padding:0;color:var(--bad)"></div>
   ${i>=0?'<button class="btn danger" id="rDel">Wiederkehrende Buchung löschen</button>':''}</div></div>`;
   const keep=()=>{r.n=$('rN').value;r.a=pNum($('rA').value)||0;r.b=$('rB').value;if($('rT'))r.to=$('rT').value;if($('rC'))r.c=$('rC').value;r.day=+$('rD').value;r.every=+$('rE').value;r.start=$('rSt').value;r.end=$('rEn').value||undefined;r.paused=$('rP').checked;if($('rWd'))r.wd=$('rWd').checked;r.neg=!!($('rNeg')&&$('rNeg').checked);if($('rSp'))r.spread=$('rSp').checked;if($('rRa0')){const P=[0,1,2].map(i=>({who:$('rRw'+i).value.trim().slice(0,40),a:Math.round((pNum($('rRa'+i).value)||0)*100)/100})).filter(q=>q.who||q.a>0);if(P.length)r.rf={who:P.map(q=>q.who||'Offen').join(' und '),a:Math.round(P.reduce((t,q)=>t+q.a,0)*100)/100,parts:P};else delete r.rf}document.querySelectorAll('[data-rov]').forEach(el=>{if(el.value!==el.dataset.d)OV[el.dataset.rov]=pNum(el.value)||0})};
   document.querySelectorAll('[data-rrs]').forEach(b=>b.onclick=()=>{keep();OV[b.dataset.rrs]=r.a;draw()});
   document.querySelectorAll('[data-rov]').forEach(el=>el.onchange=()=>{keep();draw()});
   document.querySelectorAll('[data-rsk]').forEach(b=>b.onclick=()=>{keep();const k=b.dataset.rsk,j=r.skip.indexOf(k);j<0?r.skip.push(k):r.skip.splice(j,1);draw()});
   ['rP','rWd','rNeg','rD','rE','rSt','rEn','rSp','rRa0','rRa1','rRa2'].forEach(id=>{const el=$(id);if(el&&!el.onchange)el.onchange=()=>{keep();draw()}});
   $('scrim').onclick=$('rX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
   document.querySelectorAll('#rTyp button').forEach(b=>b.onclick=()=>{keep();r.type=b.dataset.v;if(r.type=='tr'&&(!r.to||r.to==r.b))r.to=ALL.find(a=>a!=r.b);draw()});
   $('rB').onchange=()=>{keep();if(r.to==r.b)r.to=ALL.find(a=>a!=r.b);draw()};
   if($('rToK'))$('rToK').onclick=()=>{keep();r.b=pufAcc().n;draw()};
   $('rS').onclick=()=>{keep();if(!r.n.trim()||!r.a){$('rErr').textContent='Bitte Name und Betrag eintragen.';return}if(r.type=='tr'&&isTabu(r.b)){$('rErr').textContent=r.b+' ist tabu.';return}
     if(r.type!='tr'){delete r.to;delete r.alloc}else r.c='';if(r.type!='out'||!(r.rf&&(r.rf.who||r.rf.a>0)&&!(r.rf.a>=r.a)))delete r.rf;if(!r.end)delete r.end;if(!r.paused)delete r.paused;if(!r.neg)delete r.neg;if(!r.skip.length)delete r.skip;if(r.type=='out'&&(r.every||1)>=3&&r.spread==null)r.spread=true;if(r.spread&&!(r.type=='out'&&(r.every||1)>=3)){delete r.spread;delete r.fund}if(r.spread===false)delete r.fund;if(r.type=='tr'&&r.to==r.b){$('rErr').textContent='Von und Nach sind dasselbe Konto.';return}
     const mk=neu&&r.type=='tr'&&r.to==neu.n&&!ALL.includes(neu.n);if(mk)r.to=neu.make();const s=JSON.stringify(S.rec);if(i>=0){const old=S.rec[i];if(old.a!==r.a&&r.type=='out'){r.hist=old.hist&&old.hist.length?old.hist.slice():[{ab:old.start||'',a:old.a}];r.hist.push({ab:today(),a:r.a})}S.rec[i]=r}else S.rec.push(r);
     Object.keys(OV).forEach(k=>{const P=period(KO[k]||0);S.planChg=(S.planChg||[]).filter(c=>!(c.k=='r'&&c.t==r.id&&c.from==k&&c.to==k));if(Math.abs(recView(r,P).a-OV[k])<.005)return;chgSet('r',r.id,OV[k],k,k,P.label)});save();applyRec();$('sheetRoot').innerHTML='';render();const hd=recHeld(r),nx=!r.paused&&recNext(r);tell((i>=0?'Wiederkehrende Buchung geändert.':'Wiederkehrende Buchung angelegt.')+(hd?' Am '+hd:'')+(nx?' Nächste Buchung: '+nx.txt+'.':''),()=>{S.rec=JSON.parse(s);if(mk)neu.undo();save();render()})};
   if($('rDel'))$('rDel').onclick=()=>{const b=$('rDel');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Wirklich löschen?';return}const s=JSON.stringify(S.rec);S.rec.splice(i,1);save();$('sheetRoot').innerHTML='';render();tell('Gelöscht. Bereits gebuchte Einträge bleiben.',()=>{S.rec=JSON.parse(s);save();render()})}};draw();renderAsst()}
function openGoalEdit(gid){const g=S.goals.find(x=>x.id==gid);if(!g)return;const D=g.dep.map(d=>({...d,v:String(d.a).replace('.',','),del:false}));let n=g.n,z=String(g.ziel).replace('.',','),w=g.w||'',rt=g.rate||'',gd=g.m?ymd(yplanNext(g)):g.d?ymd(g.d):'',jh=!!g.yearly;
  const draw=()=>{$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Sparziel bearbeiten"><div class="sheet-h"><button id="geX">Abbrechen</button><b>Sparziel bearbeiten</b><button id="geS" style="font-weight:600">Sichern</button></div>
   <div class="sheet-b"><div class="group"><div class="cell plain"><label for="geN">Name</label><input id="geN" value="${esc(n)}"></div>
    <div class="cell plain"><label for="geZ">Ziel</label><input id="geZ" inputmode="decimal" value="${esc(z)}"></div>
    <div class="cell plain"><label for="geD">Zieldatum</label><input id="geD" type="date" value="${gd}"></div><div class="cell plain"><label for="geJ">Jährlich wiederholen</label><input id="geJ" type="checkbox" ${jh?'checked':''}></div>${jh?'':`${(()=>{const gp=gd&&goalPlan({...g,d:ymdD(gd).getTime()});return gp?`<div class="note" style="padding:4px 16px 8px">Bis dahin nötig: <b>${eur0(gp.need)} pro Monat</b> · <button class="ed-link" id="geRD" style="color:var(--blue)">Rate übernehmen</button></div>`:''})()}`}<div class="cell plain"><label for="geW">Warum?</label><input id="geW" value="${esc(w)}" placeholder="optional"></div>${jh?'':`<div class="cell plain"><label for="geR">Pro Monat</label><input id="geR" inputmode="decimal" value="${esc(String(rt).replace('.',','))}" placeholder="0"></div>`}</div>
   <div class="sh" style="padding:0">Einzahlungen</div>
   <div class="group">${D.map((d,k)=>`<div class="cell plain" style="${d.del?'opacity:.45':''}"><div class="t"><div>${fd(d.t)}</div><div class="s">${d.src?'aus '+esc(d.src):''}${d.eid?' · als Umbuchung gebucht':''}</div></div>
     <input data-gev="${k}" inputmode="decimal" value="${esc(d.v)}" ${d.del?'disabled':''} style="width:84px;text-align:right;background:var(--fill);border-radius:8px;padding:6px 8px"><span>€</span>
     <button class="ed-ic" data-gex="${k}" aria-label="${d.del?'Wiederherstellen':'Einzahlung löschen'}" style="color:${d.del?'var(--blue)':'var(--bad)'}">${I(d.del?'undo':'trash',16)}</button></div>`).join('')||'<div class="empty">Noch keine Einzahlungen.</div>'}</div>
   <div class="note" id="geE" style="padding:0;color:var(--bad)"></div></div></div>`;
   const keep=()=>{n=$('geN').value;z=$('geZ').value;w=$('geW').value;if($('geR'))rt=$('geR').value;if($('geD'))gd=$('geD').value;if($('geJ'))jh=$('geJ').checked&&!!gd;document.querySelectorAll('[data-gev]').forEach(i=>D[+i.dataset.gev].v=i.value)};
   $('scrim').onclick=$('geX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
   if($('geD'))$('geD').onchange=()=>{keep();draw()};if($('geJ'))$('geJ').onchange=()=>{keep();draw()};if($('geRD'))$('geRD').onclick=()=>{keep();const gp=goalPlan({...g,d:ymdD(gd).getTime()});if(gp)rt=String(gp.need);draw()};
   document.querySelectorAll('[data-gex]').forEach(b=>b.onclick=()=>{keep();const d=D[+b.dataset.gex];d.del=!d.del;draw()});
   $('geS').onclick=()=>{keep();const zz=pNum(z);if(!n.trim()||!zz){$('geE').textContent='Bitte Name und Zielbetrag eintragen.';return}
     for(const d of D)if(!d.del&&!(pNum(d.v)>0)){$('geE').textContent='Jede Einzahlung braucht einen Betrag. Zum Entfernen den Papierkorb nutzen.';return}
     const sn=snap(),gs=JSON.stringify(S.goals);g.n=n.trim();g.ziel=zz;g.w=w.trim()||undefined;{const dt=gd?ymdD(gd):null;if(dt)g.d=dt.getTime();else delete g.d;if(jh&&dt){g.m=dt.getMonth()+1;g.yearly=true}else{delete g.m;delete g.yearly}}if(!g.m)g.rate=pNum(String(rt))||0;{const ws=g.wid&&(S.wish||[]).find(x=>x.id==g.wid);if(ws){ws.n=g.n;ws.p=zz;ws.w=g.w||''}}
     const keepD=[];D.forEach(d=>{const e=d.eid&&S.exp.find(x=>x.id==d.eid);if(d.del){if(e)S.exp.splice(S.exp.indexOf(e),1);return}const a=Math.round(pNum(d.v)*100)/100;if(e){e.a=a;e.n='Sparziel: '+g.n}keepD.push({a,t:d.t,src:d.src,eid:d.eid,acct:d.acct})});
     g.dep=keepD;save();$('sheetRoot').innerHTML='';render();tell('Sparziel geändert.',()=>{restore(sn);S.goals=JSON.parse(gs);save();render()})}};draw();renderAsst()}
function openDeposit(gid,amt0){const g=S.goals.find(x=>x.id==gid);if(!g)return;const tgt=g.acct&&ALL.includes(g.acct)?g.acct:(zielAcc()||(ALL.includes('Sinking Funds')?'Sinking Funds':ALL[0]));
  const srcs=ALL.filter(a=>!isTabu(a));let src=S.lastDepSrc&&srcs.includes(S.lastDepSrc)?S.lastDepSrc:(srcs.find(a=>a==GN())||srcs[0]),amt=amt0?String(amt0).replace('.',','):'';
  const saved=g.dep.reduce((s,d)=>s+d.a,0),rest=Math.max(g.ziel-saved,0);
  const draw=()=>{const c=calc(src),free=Math.max(c.rest,0),v=pNum(amt)||0,same=src==tgt;
   $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Zurücklegen"><div class="sheet-h"><button id="dpX">Abbrechen</button><b>Zurücklegen</b><button id="dpS" style="font-weight:600">Sichern</button></div>
   <div class="sheet-b"><div class="mmsum"><div>Sparziel<b style="font-size:13px">${esc(g.n)}</b></div><div>Gespart<b>${eur0(saved)}</b></div><div>Fehlt noch<b class="out">${eur0(rest)}</b></div></div>
   <div class="amount">${amt?amt.replace('.',','):'0'}<small> €</small></div>
   <div class="chips wrap" style="justify-content:center">${[10,20,50].filter(x=>x<rest).map(x=>`<button class="chip" data-dpq="${x}">${x} €</button>`).join('')}${rest?`<button class="chip" data-dpq="${rest}">Rest ${eur0(rest)}</button>`:''}</div>
   <div class="group"><div class="cell plain"><label for="dpA">Betrag</label><input id="dpA" inputmode="decimal" value="${esc(amt)}" placeholder="0,00"></div>
    <div class="cell plain"><label for="dpSrc">Von Konto</label><select id="dpSrc">${srcs.map(a=>`<option ${src==a?'selected':''}>${esc(a)}</option>`).join('')}</select></div>
    <div class="cell plain"><div class="t">Nach</div><b>${esc(tgt)}</b></div></div>
   <div class="note" style="padding:0">${same?`Das Geld liegt schon in ${esc(tgt)}. Es wird nur für „${esc(g.n)}“ reserviert, ohne Umbuchung.`:`Es wird eine Umbuchung von ${esc(src)} nach ${esc(tgt)} gebucht. ${esc(src)} hat gerade noch ${eur(free)} frei.`}</div>
   ${!same&&v>free?`<div class="tip bad">${esc(src)} hat nur ${eur(free)} frei. Ist es leer, ist es leer.</div>`:''}<div class="note" id="dpE" style="padding:0;color:var(--bad)"></div></div></div>`;
   $('scrim').onclick=$('dpX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
   $('dpA').oninput=()=>{amt=$('dpA').value;const pos=$('dpA').selectionStart;draw();$('dpA').focus();$('dpA').setSelectionRange(pos,pos)};
   $('dpSrc').onchange=()=>{src=$('dpSrc').value;draw()};
   document.querySelectorAll('[data-dpq]').forEach(b=>b.onclick=()=>{amt=String(Math.round(+b.dataset.dpq*100)/100).replace('.',',');draw()});
   $('dpS').onclick=()=>{const a=Math.round((pNum(amt)||0)*100)/100;if(!a){$('dpE').textContent='Bitte einen Betrag eingeben.';return}
     if(!same&&a>free+0.004){$('dpE').textContent=`${src} hat nur ${eur(free)} frei. Wähle ein anderes Konto oder einen kleineren Betrag.`;return}
     const sn=snap(),gs=JSON.stringify(S.goals),before=saved;let eid=null;
     if(!same){eid=uid();S.exp.push({id:eid,type:'tr',b:src,to:tgt,c:'',a,n:'Sparziel: '+g.n,t:Date.now(),tg:['sparziel'],goal:g.id})}
     g.dep.push({a,t:Date.now(),src,eid,acct:tgt});S.lastDepSrc=src;save();$('sheetRoot').innerHTML='';growFrom[g.id]=Math.min(before/g.ziel,1);render();
     tell(same?`${eur(a)} für ${g.n} reserviert.`:`${eur(a)} von ${src} nach ${tgt} gebucht.`,()=>{restore(sn);S.goals=JSON.parse(gs);save();render()});
     const after=before+a;if(S.cele!==false){if(before<g.ziel&&after>=g.ziel)celebrate('Sparziel erreicht: '+g.n,true);else celebrate(eur(a)+' zurückgelegt · noch '+eur(Math.max(g.ziel-after,0)))}}};draw();renderAsst()}
const PU={d:'Tage',w:'Wochen',m:'Monate',y:'Jahre'};
function openContract(i){const c=i>=0?JSON.parse(JSON.stringify(S.contracts[i])):{id:uid(),n:'',prov:'',start:ymd(Date.now()),term:{u:'y',n:1},auto:true,renew:{u:'y',n:1},notice:{u:'m',n:1},next:'',state:'active'};
  const per=(id,pp)=>`<span style="display:flex;gap:6px;align-items:center"><input id="${id}N" inputmode="numeric" value="${pp?pp.n:''}" placeholder="–" style="width:44px;background:var(--fill);border-radius:8px;padding:6px;text-align:center"><select id="${id}U" style="width:auto">${Object.entries(PU).map(([u,l])=>`<option value="${u}" ${pp&&pp.u==u?'selected':''}>${l}</option>`).join('')}</select></span>`;
  $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Vertrag"><div class="sheet-h"><button id="cX">Abbrechen</button><b>${i>=0?'Vertrag bearbeiten':'Neuer Vertrag'}</b><button id="cS" style="font-weight:600">Sichern</button></div>
  <div class="sheet-b"><div class="group">
   <div class="cell plain"><label for="cN">Name</label><input id="cN" value="${esc(c.n)}" placeholder="z. B. Handyvertrag"></div>
   <div class="cell plain"><label for="cP">Anbieter</label><input id="cP" value="${esc(c.prov||'')}" placeholder="z. B. Telekom"></div>
   <div class="cell plain"><label for="cK">Kosten</label><input id="cK" inputmode="decimal" value="${c.cost?String(c.cost).replace('.',','):''}" placeholder="aus Dauerauftrag"><select id="cKE" style="width:auto">${[[1,'/Monat'],[3,'/Quartal'],[12,'/Jahr']].map(([v,l])=>`<option value="${v}" ${(c.every||1)==v?'selected':''}>${l}</option>`).join('')}</select></div>
   <div class="cell plain"><label for="cSt">Beginn</label><input id="cSt" type="date" value="${c.start||''}"></div>
   <div class="cell plain"><label for="cNx">Nächstes Ende</label><input id="cNx" type="date" value="${c.next||''}"></div>
   <div class="cell plain"><label>Mindestlaufzeit</label>${per('cT',c.term)}</div>
   <div class="cell plain"><label for="cA">Verlängert sich automatisch</label><span style="flex:1"></span><input id="cA" type="checkbox" class="switch" ${c.auto?'checked':''}></div>
   <div class="cell plain"><label>Verlängerung um</label>${per('cR',c.renew)}</div>
   <div class="cell plain"><label>Kündigungsfrist</label>${per('cF',c.notice)}</div>
   <div class="cell plain"><label for="cC">Gekündigt</label><span style="flex:1"></span><input id="cC" type="checkbox" class="switch" ${c.state=='cancelled'?'checked':''}></div>
   <div class="cell plain"><label for="cNo">Notiz</label><input id="cNo" value="${esc(c.note||'')}" placeholder="z. B. Vertragsnummer"></div></div>
  <div class="note" id="cE" style="padding:0;color:var(--bad)"></div>${i>=0?'<button class="btn danger" id="cDel">Vertrag löschen</button>':''}</div></div>`;
  const rp=id=>{const n=parseInt($(id+'N').value);return n>0?{u:$(id+'U').value,n}:null};
  $('scrim').onclick=$('cX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
  $('cS').onclick=()=>{c.n=$('cN').value.trim();if(!c.n){$('cE').textContent='Bitte einen Namen eintragen.';return}c.prov=$('cP').value.trim();c.cost=pNum($('cK').value)||undefined;c.every=+$('cKE').value;c.start=$('cSt').value;c.next=$('cNx').value||c.start;
    c.term=rp('cT');c.renew=rp('cR');c.notice=rp('cF');c.auto=$('cA').checked;c.state=$('cC').checked?'cancelled':'active';c.note=$('cNo').value.trim();
    S.contracts=S.contracts||[];const s=JSON.stringify(S.contracts);if(i>=0)S.contracts[i]=c;else S.contracts.push(c);S.dismTips=(S.dismTips||[]).filter(k=>!k.includes(c.n));save();$('sheetRoot').innerHTML='';render();tell('Vertrag gesichert.',()=>{S.contracts=JSON.parse(s);save();render()})};
  if($('cDel'))$('cDel').onclick=()=>{const b=$('cDel');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Wirklich löschen?';return}const s=JSON.stringify(S.contracts);S.contracts.splice(i,1);save();$('sheetRoot').innerHTML='';render();tell('Vertrag gelöscht.',()=>{S.contracts=JSON.parse(s);save();render()})};renderAsst()}
function openWish(ei){const E=ei!=null?S.wish[ei]:null;const W=E?{n:E.n,p:String(E.p).replace('.',','),l:E.l||'',w:E.w||'',g:E.g||'neutral',tr:E.tr||''}:{n:'',p:'',l:'',w:'',g:'neutral',tr:''};const draw=()=>{$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Neuer Wunsch">
  <div class="sheet-h"><button id="wCancel">Abbrechen</button><b>${E?'Wunsch bearbeiten':'Neuer Wunsch'}</b><button id="wSave" style="font-weight:600">${E?'Sichern':'Merken'}</button></div>
  <div class="sheet-b"><div class="group">
   <div class="cell plain"><label for="wname">Was?</label><input id="wname" placeholder="z. B. Kletterschuhe" value="${esc(W.n)}"></div>
   <div class="cell plain"><label for="wpreis">Preis</label><input id="wpreis" inputmode="decimal" placeholder="0,00 €" value="${esc(W.p)}"></div>
   <div class="cell plain"><label for="wlink">Link</label><input id="wlink" placeholder="aus dem Shop einfügen" value="${esc(W.l)}"></div>
   <div class="cell plain"><label for="wwarum">Warum?</label><input id="wwarum" placeholder="Was erhoffe ich mir?" value="${esc(W.w)}"></div></div>
   <div class="hours" id="wstd" style="padding-inline:4px"></div>
   <div class="sh" style="padding:0">Wie fühle ich mich gerade?</div><div class="chips wrap">${GEF.map(x=>`<button class="chip ${W.g==x?'on':''}" data-wg="${x}">${x}</button>`).join('')}</div>
   <div class="sh" style="padding:0">Wo kam der Wunsch her?</div><div class="chips wrap">${TRIG.map(x=>`<button class="chip ${W.tr==x?'on':''}" data-wt="${x}">${x}</button>`).join('')}</div>
   ${E?'<button class="btn danger" id="wDel">Wunsch löschen</button>':''}<div class="note" id="wErr" style="padding:0;color:var(--bad)"></div></div></div>`;
  const keep=()=>{if($('eMore'))0;W.n=$('wname').value;W.p=$('wpreis').value;W.l=$('wlink').value;W.w=$('wwarum').value};
  const hrs=()=>{const v=pNum($('wpreis').value);$('wstd').textContent=v?'Das sind '+std(v)+'.':''};hrs();$('wpreis').oninput=hrs;
  $('scrim').onclick=$('wCancel').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
  if($('wDel'))$('wDel').onclick=()=>{const b=$('wDel');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Wirklich löschen?';return}const s=JSON.stringify(S.wish);S.wish.splice(ei,1);save();$('sheetRoot').innerHTML='';render();tell('Wunsch gelöscht.',()=>{S.wish=JSON.parse(s);save();render()})};
  document.querySelectorAll('[data-wg]').forEach(b=>b.onclick=()=>{keep();W.g=b.dataset.wg;draw()});document.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>{keep();W.tr=W.tr==b.dataset.wt?'':b.dataset.wt;draw()});
  $('wSave').onclick=()=>{keep();const v=pNum(W.p);if(!W.n.trim()||!v){$('wErr').textContent='Bitte Name und Preis eintragen.';return}
    if(E){const un=E.t+wait(E.p),old=JSON.stringify(E);Object.assign(E,{n:W.n.trim(),p:v,l:W.l.trim(),w:W.w.trim(),g:W.g,tr:W.tr});if(E.t+wait(v)<un)E.t=un-wait(v);save();$('sheetRoot').innerHTML='';render();tell('Wunsch geändert.',()=>{Object.assign(E,JSON.parse(old));save();render()});return}
    S.wish.unshift({id:uid(),n:W.n.trim(),p:v,l:W.l.trim(),w:W.w.trim(),g:W.g,tr:W.tr,t:Date.now(),s:'offen'});save();$('sheetRoot').innerHTML='';wishV='Wünsche';render();tell('Auf der Wunschliste. Frei ab '+new Date(Date.now()+wait(v)).toLocaleDateString('de-DE',{day:'numeric',month:'long'})+'.')}};draw()}
function openKaufCheck(i){const w=S.wish[i],g=calc('Gönn dir'),goal=goalOfWish(w),gs=goal?goal.dep.reduce((a,d)=>a+d.a,0):0,A=[null,null,null];
  const draw=()=>{const fromG=g.rest>=w.p,fromS=gs>=w.p,ok=A.every(x=>x===true)&&(fromG||fromS);
   $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Kauf-Check"><div class="sheet-h"><button id="kcX">Abbrechen</button><b>Kauf-Check</b><span style="width:70px"></span></div>
   <div class="sheet-b"><div class="mmcard"><div class="srow"><div class="srow-h"><span><b>${esc(w.n)}</b></span><span class="hours">${std(w.p)}</span><b>${eur(w.p)}</b></div></div></div>
   <div class="anchor">${I('lock',16)}<span>${ANCHOR}</span></div>
   <div class="sh" style="padding:0">1 · Anker-Check: Wer bezahlt?</div>
   <div class="mmcard"><div class="srow"><div class="srow-h"><span>Gönn dir, noch frei</span>${fromG?badge({k:'ok',txt:''}):'<span class="badge bad">reicht nicht</span>'}<b class="${fromG?'in':'out'}">${eur(Math.max(g.rest,0))}</b></div></div>
    <div class="srow"><div class="srow-h"><span>Sparziel „${esc(w.n)}“</span>${goal?(fromS?'':'<span class="badge warn">noch nicht voll</span>'):'<span class="s" style="font-size:12px;color:var(--muted)">keins angelegt</span>'}<b>${goal?eur(gs):'–'}</b></div></div>
    <div class="srow"><div class="srow-h"><span>Vermögensaufbau</span><span class="badge bad">${I('lock',11)} tabu</span><span></span></div></div></div>
   <div class="sh" style="padding:0">2 · Ehrlich beantworten</div>
   ${['Brauche ich das wirklich, oder will ich nur das Gefühl?','Will ich es auch nach den 14 Tagen noch genauso?','Würde ich es auch nächsten Monat noch kaufen?'].map((q,j)=>`<div class="kq"><span>${q}</span><div class="seg" style="width:120px"><button class="${A[j]===true?'on':''}" data-kq="${j}|1">Ja</button><button class="${A[j]===false?'on':''}" data-kq="${j}|0">Nein</button></div></div>`).join('')}
   ${(S.debts||[]).some(d=>debtInfo(d).rest)?`<div class="tip">${I('target',14)} Du zahlst noch einen Kredit ab. Ratenzahlung oder „später bezahlen“ ist keine Option.</div>`:''}
   ${!fromG&&!fromS?`<div class="tip bad"><b>Ist es leer, ist es leer.</b> Weder ${esc(GN())} noch ein Sparziel decken den Kauf. Mach daraus ein Sparziel oder lass ihn los.</div>`:''}
   ${A.some(x=>x===false)?`<div class="tip">Mindestens ein Nein. Das ist ein gutes Zeichen, dass du ihn loslassen kannst.</div>`:''}
   <button class="btn" id="kcBuy" ${ok?'':'disabled style="opacity:.45"'}>Kauf aus ${fromS?'Sparziel':'Gönn dir'} buchen</button>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn soft" id="kcSave">Lieber sparen</button><button class="btn soft" id="kcDrop" style="color:var(--ok)">Loslassen</button></div></div></div>`;
   $('scrim').onclick=$('kcX').onclick=()=>{$('sheetRoot').innerHTML='';renderAsst()};
   document.querySelectorAll('[data-kq]').forEach(b=>b.onclick=()=>{const[j,v]=b.dataset.kq.split('|');A[j]=v=='1';draw()});
   $('kcBuy').onclick=()=>{if(!ok)return;w.s='gekauft';w.dt=Date.now();if(fromS){goal.done=Date.now();S.exp.push({id:uid(),type:'out',b:'Sinking Funds',c:'Sparziel',a:w.p,n:w.n,t:Date.now()})}
     else S.exp.push({id:uid(),type:'out',b:'Gönn dir',c:'Shopping',a:w.p,n:w.n,t:Date.now(),tg:['wunschliste']});save();$('sheetRoot').innerHTML='';render();tell('Bewusst gekauft und gebucht.')};
   $('kcSave').onclick=()=>{decideWish(i,'Sparziel');$('sheetRoot').innerHTML=''};$('kcDrop').onclick=()=>{decideWish(i,'verworfen');$('sheetRoot').innerHTML=''}};draw();renderAsst()}
function decideWish(i,s){const w=S.wish[i],prev=JSON.stringify({w,g:S.goals,gs:S.gespart});w.s=s;w.dt=Date.now();if(s=='verworfen')
  if(!w.id)w.id=uid();if(s=='Sparziel'&&!goalOfWish(w))S.goals.unshift({id:uid(),wid:w.id,n:w.n,ziel:w.p,t:Date.now(),from:"Wunsch",g:w.g,w:w.w,l:w.l,dep:[]});save();render();
  if(s=='verworfen'&&S.cele!==false)celebrate(eur(w.p)+' gespart');
  tell(s=='verworfen'?`Losgelassen: ${eur(w.p)} gespart.`:'Als Sparziel angelegt.',()=>{const o=JSON.parse(prev);Object.assign(S.wish[i],o.w);S.goals=o.g;S.gespart=o.gs;save();render()})}
document.addEventListener('focusin',e=>{if(e.target&&e.target.id=='aqI'&&ASH!='full'){ASH='full';const p=document.querySelector('#asstRoot .apop');if(p)p.style.height=ASHV.full}});
document.addEventListener('focusin',e=>{if(e.target&&e.target.id=='aqI'&&ASH!='full'){ASH='full';const p=document.querySelector('#asstRoot .apop');if(p)p.style.height=ASHV.full}});
document.addEventListener('click',e=>{if(!(e.target.closest&&e.target.closest('#aSet')))return;e.stopPropagation();asstOpen=false;curB=null;setView=null;tab='more';renderAsst();render();scrollTo(0,0)},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#vmMenuB');if(!b)return;const m=$('vmMenu');if(!m)return;const on=m.style.display=='none';m.style.display=on?'flex':'none';b.setAttribute('aria-expanded',on)});
document.addEventListener('click',e=>{if(!(e.target.closest&&e.target.closest('[data-popen]')))return;e.stopPropagation();asstOpen=true;renderAsst()});
