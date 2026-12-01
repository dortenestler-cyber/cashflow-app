/* ---------- navigation ---------- */
/* v430: alle Hintergründe gedämpft (ruhiges Design) */
/* v299: Standard ist die dunkle Anker-Karte (Design 2.0); Lila bleibt als Farbe wählbar */const GR=[['Dunkel','linear-gradient(150deg,#26302B,#171C19)'],['Lila','linear-gradient(140deg,#3A3550,#4C4566)'],['Tiefviolett','linear-gradient(140deg,#2E2A44,#3F3A5C)'],['Indigo','linear-gradient(140deg,#2C3A52,#3C4D6A)'],['Koralle','linear-gradient(140deg,#5A3A3C,#7A5052)'],['Türkis','linear-gradient(140deg,#24423F,#335A55)'],['Smaragd','linear-gradient(140deg,#26402F,#355742)'],['Gold','linear-gradient(140deg,#4A4228,#635937)'],['Pflaume','linear-gradient(140deg,#45303F,#5E4256)'],['Magenta','linear-gradient(140deg,#4A3050,#62426A)'],['Lavendel','linear-gradient(140deg,#3E3A55,#544F72)'],['Schiefer','linear-gradient(140deg,#2E3540,#414A57)'],['Nacht','linear-gradient(140deg,#1B1D24,#2A2D38)'],['Beere','linear-gradient(140deg,#4A2C36,#64404C)'],['Pfirsich','linear-gradient(140deg,#5A4236,#77594A)'],['Ozean','linear-gradient(140deg,#243A4F,#33506A)'],['Graphit','linear-gradient(140deg,#232624,#363A37)'],['Rosé','linear-gradient(140deg,#4F3A45,#6A5060)'],['Mitternacht-Lila','linear-gradient(160deg,#151917,#2E2A44)']];

if(!S.bg){S.bg={"Gesamt":{g:0},"Flow":{g:1},"Gönn dir":{g:2},"Sinking Funds":{g:3}};S.gr2=true}
if(ALL.includes('Comdirect')&&!S.bg.Comdirect)S.bg.Comdirect={g:S.gr2?9:8};
/* v299: Farbe der Anker-Karten = Hintergrund „Alle Budgets“ (Standard Dunkel) */function heroVar(){const x=(S.bg||{}).Gesamt,r=document.documentElement;if(x&&x.g)r.style.setProperty('--hero',(GR[x.g]||GR[0])[1]);else r.style.removeProperty('--hero')}
const bgStyle=k=>{const x=S.bg[k]||{g:0};return false?`background:linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.5)),url(${x.img}) center/cover`:`background:${(GR[x.g||0]||GR[0])[1]}`};
let carIdx=0;
/* v363: „Heute noch frei“ = Tagesbudget (Rest zu Tagesbeginn / Resttage) minus heute Ausgegebenes, über alle Ausgabe-Budgets */
function todayFree(){const P=period(0),T=new Date().setHours(0,0,0,0);
  /* v525: steht die Zuweisung fürs neue Budget noch aus, endet der „Monat“ dort: Vormonatsrest bis zum Zuweisungstag, Geplantes ab dann gehört zum neuen Budget */const HZ=BUDG.filter(b=>!isK(b)&&!isTabu(b)&&!isStock(b)).map(b=>fundAt(P,b)).filter(Boolean).sort((x,y)=>x-y)[0]||0,left=HZ?Math.max(1,Math.round((HZ-T)/864e5)):Math.max(P.left||1,1),PE=HZ||P.e.getTime();
  /* v501: geplante Ausgaben bis Monatsende sind reserviert – sie senken das Tagesbudget gleichmäßig statt am Fälligkeitstag */const FUT=typeof expV=='function'?expV(Date.now(),PE).filter(e=>isPlan(e)&&inP(e,P)&&e.t<PE&&!e.corr):[];
  /* v535: Zahlungen, die über Rücklagen angespart sind, werden aus der Rücklage zurücküberwiesen – diese Rückbuchung senkt „verplant“ wieder (sonst 250 € Versicherung doppelt belastet) */
  /* v506: offene Rückzahlungen mit Erwartet-bis-Datum in diesem Finanzmonat zählen ins Budget */const RF=typeof refunds=='function'?refunds().filter(e=>{if(e.proj||!e.rf.due)return false;const t=new Date(e.rf.due+'T12:00').getTime();return t>=P.s.getTime()&&t<PE}):[];
  const B=BUDG.filter(b=>!isK(b)&&!isTabu(b)&&!isStock(b)).map(b=>{const c=calc(b),today=S.exp.reduce((s,e)=>s+(e.type=='out'&&e.b==b&&!isPlan(e)&&!e.corr&&e.t>=T&&inP(e,P)?e.a:0),0),plan=FUT.reduce((s,e)=>s+(e.b==b&&(e.type=='out'||(e.type=='tr'&&!e.alloc&&!BUDG.includes(e.to)))?(+e.a||0):0)-(e.type=='tr'&&e.to==b&&(e.rlc||e.rlp)&&e.b==rlAccN()?(+e.a||0):0),0),rf=RF.reduce((s,e)=>s+(e.b==b?(+(e.rf.a||e.a)||0):0),0),day=Math.max(0,c.rest-plan+rf+today)/left;return{b,c,day,today,plan,rf,free:Math.max(0,day-today)}});
  /* v425: Tagesrest darf negativ werden (rot), damit Überziehen sichtbar ist */
  /* v435: nach Überziehen statt Minus der neue Tagesschnitt inkl. heute */
  /* v509: geplante Umbuchungen auf Vermögen von Konten ohne Tagesbudget (z. B. Sparplan ab Girokonto) vorab reservieren; ab Budget-Quellen zählen sie schon oben */const svp=FUT.reduce((s,e)=>s+(isSpar(e)&&!B.some(x=>x.b==e.b)?(+e.a||0):0),0);
  const plan=B.reduce((s,x)=>s+x.plan,0)+svp,rf=B.reduce((s,x)=>s+x.rf,0),rest=B.reduce((s,x)=>s+x.c.rest,0)-plan+rf,next=Math.max(0,rest)/left;
  return{tot:B.reduce((s,x)=>s+x.day-x.today,0)-svp/left,B,left,hz:HZ,next,plan,rf,rest}}
function kontoSlide(b,c){return `<div class="slide" data-k="${b}" style="${bgStyle(b)}" role="button" tabindex="0" aria-label="${esc(b)} öffnen">
   <div class="lbl">${esc(b)} <span style="opacity:.7">›</span></div><div class="bal">${WH(b)?MASK:eur(c.rest)}</div><div style="font-size:13px;opacity:.9">Kontostand${acc(b).tot?'':' · nicht im Gesamtbudget'}</div>
   <div class="pills" style="margin-top:8px"><span class="pill" style="background:rgba(255,255,255,.22)">+${eur0(c.inc+c.trI)} rein</span><span class="pill" style="background:rgba(255,255,255,.22)">−${eur0(c.out+c.trO)} raus</span></div>
   <div style="font-size:12px;opacity:.85;margin-top:auto">Diesen Monat</div></div>`}
function carousel(tot,P){const TFc=todayFree(),days=TFc.left,tf=TFc.tot,fm=`${P.s.getDate()}.–${dayAt(P.e,-1).toLocaleDateString('de-DE',{day:'numeric',month:'short'})}`;
  /* v299: Anker-Karte = Monatsverlauf + Übrig (eine dunkle Karte statt zwei) */const sl=[`<div class="slide hero2" data-k="Gesamt" role="button" tabindex="0" aria-label="Übrig im Monat – Konten öffnen">
   <div class="lbl">Übrig im Monat <span class="lbl-m">noch ${days} ${days==1?'Tag':'Tage'}</span></div><div class="bal ${tot<0?'neg':''}">${eurD(tot)}</div><div class="mcw" style="color:#fff">${miniCum()}</div>
   <div class="h2-ft"><div><span>Heute noch frei</span><b class="${tf<0?'neg':''}">${eur(tf)}</b></div><div><span>Finanzmonat</span><b>${fm}</b></div></div></div>`,
];
  return `<div class="stickhead"><div class="carw"><div class="car" id="car">${sl.join('')}</div><button class="d2-mic d2-shop" id="d2Shop" aria-label="Einkaufszettel" title="Einkaufszettel">${I('cart',24)}${(S.shop&&S.shop.items.length)?`<span class="d2-cnt">${S.shop.items.length}</span>`:''}</button>${sl.length>1?`<button class="carbtn prev" id="carP" aria-label="Vorherige Karte">${I('back',20)}</button><button class="carbtn next" id="carN" aria-label="Nächste Karte">${I('fwd',20)}</button>`:''}</div>${sl.length>1?`<div class="cdots" id="cdots">${sl.map((_,i)=>`<i class="${i==carIdx?'on':''}" data-ci="${i}" title="Karte ${i+1}"></i>`).join('')}</div>`:''}</div>`}
function openBg(k){const draw=()=>{const x=S.bg[k]||{g:0};$('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="Hintergrund">
  <div class="sheet-h"><span style="width:70px"></span><b>Hintergrund</b><button id="bgDone" style="font-weight:600">Fertig</button></div>
  <div class="sheet-b"><div class="bgprev" style="${bgStyle(k)}">${k=='Gesamt'?'Alle Budgets':k}</div>
  <div class="sh" style="padding:0">Farben</div>
  <div class="swatches">${GR.map((g,i)=>`<button class="sw ${!x.img&&(x.g||0)==i?'on':''}" style="background:${g[1]}" data-g="${i}" aria-label="${g[0]}"></button>`).join('')}</div>
  <div class="sh" style="padding:0">Eigenes Bild</div>
  <label class="btn soft" for="bgimg" style="text-align:center;box-sizing:border-box">Foto aus Mediathek wählen</label><input id="bgimg" type="file" accept="image/*" hidden>
  ${x.img?'<button class="btn danger" id="bgDel">Foto entfernen</button>':''}<div class="note" id="bgMsg" style="padding:0"></div></div></div>`;
  $('scrim').onclick=$('bgDone').onclick=()=>{$('sheetRoot').innerHTML='';render()};
  document.querySelectorAll('.sw').forEach(b=>b.onclick=()=>{S.bg[k]={g:+b.dataset.g};save();draw()});
  if($('bgDel'))$('bgDel').onclick=()=>{S.bg[k]={g:0};save();draw()};
  $('bgimg').onchange=ev=>{const f=ev.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1000/Math.max(im.width,im.height)),cv=document.createElement('canvas');
    cv.width=im.width*s;cv.height=im.height*s;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);const prev=S.bg[k];S.bg[k]={img:cv.toDataURL('image/jpeg',.72)};
    try{localStorage.setItem('dodo4',JSON.stringify(S))}catch(e){S.bg[k]=prev;$('bgMsg').textContent='Das Foto ist zu groß für den Speicher. Bitte ein anderes wählen.';return}draw()};im.src=rd.result};rd.readAsDataURL(f)}};draw()}
let swipeDir='';
let tab='dash',curB=null,off=0,flt='Alle',q='',repB='Alle',repV='Analyse',setView=null;
const TABS=[["dash","Heute",'<path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/>'],["list","Buchungen",'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'],
 ["cal","Kalender",'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'],["wish","Planen",'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>'],["geld","Vermögen",'<path d="M5 11a6 5 0 0 1 11-3l3-1v4l1 1v3h-2l-2 3h-2v-2H9v2H7l-1-3a5 5 0 0 1-1-4z"/><circle cx="14" cy="10" r=".7"/>'],["rep","Rückblick",'<path d="M5 20V10M12 20V4M19 20v-7"/>'],["more","Einstellungen",IC.gear]];
let prevTab='dash',showF=false,showPuf=false;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tabgo]');if(!b)return;tab=b.dataset.tabgo;calDay=null;off=0;curB=null;setView=null;drill=null;render();scrollTo(0,0)});
document.addEventListener('input',e=>{if(e.target.id!='moreQ')return;const q=e.target.value.trim().toLowerCase(),H=document.querySelector('.morelist .mhome'),R=document.querySelector('.morelist .msearch');if(!H||!R)return;H.hidden=!!q;let any=false;R.querySelectorAll('.cell').forEach(c=>{const h=!c.textContent.toLowerCase().includes(q);c.hidden=h;if(!h)any=true});R.hidden=!q||!any});
/* v301: Füllstand statt Balken – Anteile füllen ihre Zeile von links, Fortschritt füllt die Karte von unten */
function fillify(root){(root||document).querySelectorAll('.bar:not([data-fx])').forEach(b=>{b.dataset.fx=1;const i=b.querySelector('i');if(!i)return;
  const cd=b.closest('.gcard2'),row=cd?null:b.closest('.srow,.cell,.wrow,.abo');const host=cd||row||b.parentElement;if(!host||host.closest('.sheet .pad'))return;
  host.classList.add(row?'fillrow':'fillcard');if(!row){const w=parseFloat(i.style.width)||0;host.style.setProperty('--fp',Math.max(0,Math.min(100,w))+'%')}
  const c=i.style.background;if(c)host.style.setProperty('--fc',c)})}
/* v300: Darstellung je Gerät – iPhone/iPad dunkel, Desktop hell. Die Wahl gilt nur für dieses Gerät (wird nicht synchronisiert). */
const THK='cf_theme',devDark=()=>/iPhone|iPad|iPod|Android/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1)||matchMedia('(pointer:coarse)').matches;
function themeRaw(){try{return localStorage.getItem(THK)||''}catch(e){return ''}}
function themeGet(){return themeRaw()||(devDark()?'dark':'light')}
function themeSet(v){try{localStorage.setItem(THK,v)}catch(e){}}
/* v257: Reiter Geld zeigt Vermögen, auch für Depot-Logik */
const isVermV=()=>tab=='geld';
function renderTabs(){$('tabbar').innerHTML=`<button class="tb-new" id="tbNew" aria-label="Neue Buchung" title="Neue Buchung (N)"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Neue Buchung</span></button>`+TABS.filter(t=>['dash','list','more'].includes(t[0])||featOn(t[0])).map(t=>`<button class="${tab==t[0]?'on':''} ${t[0]=='cal'?'tb-x':''} ${t[0]=='more'?'tb-more':''} ${t[0]=='list'&&tab=='cal'?'on2':''}" data-t="${t[0]}" title="${t[1]}" aria-label="${t[1]}"><svg viewBox="0 0 24 24">${t[2]}</svg><span>${t[1]}</span></button>`+(t[0]=='list'?`<button class="tb-plus" id="tbPlus" aria-label="Neue Buchung" title="Neue Buchung"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`:'')).join('');
  $('tabbar').querySelectorAll('button[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;calDay=null;if(off>0)off=0;curB=null;setView=null;drill=null;if(repV=='Jahr')repV='Monat';render();scrollTo(0,0)})}
/* v297: Einstellungen über das Zahnrad oben rechts (Design 2.0) */
const gearBtn=()=>`<button class="hc-ic hc-gear" data-tabgo="more" aria-label="Einstellungen" title="Einstellungen">${I('gear',20)}</button>`;
/* v491/v492: Hauptzahl mit Rein/Raus-Leiste (Konzept 25) – Buchungen, Kalender, Rückblick, Planen */
function heroH(i,o,lb,extra,cls,sv){sv=sv||0;const b=i-o-sv,[w,c]=eur(Math.abs(b)).split(',');return `<div class="lhero ${cls||''}"><div class="lh-big ${b<0?'out':''}">${b<0?'−':''}${w}<span>,${c}</span></div><div class="lh-lb">${lb||(b<0?'mehr ausgegeben als eingenommen':'übrig im Zeitraum')}</div>${i||o?`<div class="lh-bar"><i class="in" style="flex:${i}"></i><i class="out" style="flex:${o}"></i></div>`:''}<div class="lh-ro"><span>Rein <b>${eur0(i)}</b></span><span>Raus <b>${eur0(o)}</b></span>${sv?`<span>Gespart <b class="sv">${eur0(sv)}</b></span>`:''}</div>${extra||''}</div>`}
/* v492: eine Hauptzahl mit Zeile darunter statt Kennzahl-Kacheln */function statH(v,lb,sub,cls){return `<div class="lhero sm"><div class="lh-big ${cls||''}">${v}</div><div class="lh-lb">${lb}</div>${sub?`<div class="lh-ro" style="justify-content:flex-start;gap:16px">${sub}</div>`:''}</div>`}
function appbar(o){const items=o.tabs?o.tabs.items.map(([v,l,n])=>`<button class="${o.tabs.cur==v?'on':''}" data-f="${esc(v)}">${l}${n?` <span class="cnt">${n}</span>`:''}</button>`).join(''):'';
  /* v299: eine Designsprache – Titel groß links, runde Knöpfe rechts, Monat als Pille, keine farbigen Kopfkästen mehr */
  const lead=!o.month&&!o.stats&&!o.back&&!o.slim&&o.big&&o.big!=o.title?o.big:'';
  return `<div class="stickhead"><header class="hcard${o.month?' hcm':''}${o.back?' hcb':''}"><div class="hc-row">${o.back?`<button class="hc-ic" id="${o.back}" aria-label="Zurück">${I('back',20)}</button>`:''}<h1 class="hc-t">${o.title}</h1>
   <div class="hc-r">${o.left||''}${o.right||''}${(()=>{const k=!o.back&&typeof pnKind=='function'&&pnKind();return k?`<button class="hc-ic hc-pn" data-ptalk="${k}" aria-label="Penny fragen" title="Penny fragen">${I('sparkle',19)}</button>`:''})()}${/* v440: Zahnrad nur auf Heute und im Penny-Kopf */''}</div></div>
   ${o.sub?`<div class="hc-sub">${o.sub}</div>`:''}${lead?`<div class="hc-lead">${lead}</div>`:''}
   ${o.month?`<div class="hc-month"><button class="hc-ic" id="prevM" aria-label="Voriger Monat">${I('back',18)}</button><b>${(()=>{const L=period(off).label,m=/^(\S+) (\d{4})$/.exec(L);if(o.mlab){const P=period(off),f=d=>`${d.getDate()}.${d.getMonth()+1}.`,n=P.m.toLocaleDateString('de-DE',P.m.getFullYear()==now.getFullYear()?{month:'long'}:{month:'long',year:'numeric'});return `<span class="ml">${n}</span><span class="ms">${n.slice(0,3)}.</span>${m?'':`<small class="hc-msub">${f(P.s)} – ${f(dayAt(P.e,-1))}</small>`}`}return m?`<span class="ml">${L}</span><span class="ms">${m[1].length>4?m[1].slice(0,3)+".":m[1]} ${m[2].slice(2)}</span>`:L})()}</b><button class="hc-ic" id="nextM" aria-label="Nächster Monat" ${off>=((tab=='list'||tab=='cal')?12:0)?'disabled':''}>${I('fwd',18)}</button></div>${off?'<button class="hc-today" id="todayM">Zurück zu heute</button>':''}`:''}
   ${o.stats||''}</header>
   ${o.tabs?`<div class="seg" id="${o.tabs.id}">${items}</div>`:''}</div>`}
function stickCmp(){const sh=document.querySelector('#app .stickhead,#app .lthead');if(!sh)return;if(innerWidth>=1280&&document.body.dataset.tab=='dash'){sh.classList.remove('cmp');return}const de=document.scrollingElement||document.documentElement,bd=document.body,y=scrollY||de.scrollTop||bd.scrollTop||0,th=innerWidth>=1000?200:sh.querySelector('.carw')?120:56,on=sh.classList.contains('cmp'),room=Math.max(de.scrollHeight-de.clientHeight,bd.scrollHeight-bd.clientHeight);
  /* v350: ohne Scroll-Verankerung (Safari) sprang der Inhalt beim Ein-/Ausklappen – Höhenänderung per Abstand ausgleichen */const h0=sh.offsetHeight;let ch=0;if(!on&&y>th&&room>th+160){sh.classList.add('cmp');ch=1}else if(on&&y<16){sh.classList.remove('cmp');sh.style.removeProperty('margin-bottom');ch=1}
  if(ch&&!on&&!(window.CSS&&CSS.supports&&CSS.supports('overflow-anchor','auto'))){const t0=performance.now(),fix=()=>{if(!sh.isConnected||!sh.classList.contains('cmp'))return;const d=h0-sh.offsetHeight;if(d>0)sh.style.setProperty('margin-bottom',d+'px','important');if(performance.now()-t0<700)requestAnimationFrame(fix)};fix()}if(sh.classList.contains('stickhead'))requestAnimationFrame(()=>document.documentElement.style.setProperty('--shh',sh.getBoundingClientRect().bottom+'px'))}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.stickhead.cmp .hc-t,.stickhead.cmp .hc-big,.stickhead.cmp .hc-month b,.lthead.cmp .lt');if(t){scrollTo({top:0,behavior:'smooth'});document.body.scrollTo({top:0,behavior:'smooth'})}});
addEventListener('scroll',stickCmp,{passive:true,capture:true});
function stickSeg(){setTimeout(stickCmp,0);document.querySelectorAll('#app .stickhead').forEach(h=>{let n=h.nextElementSibling;while(n&&n.classList.contains('seg')){const m=n.nextElementSibling;h.appendChild(n);n=m}})}
const monthNav=()=>'';const monthNav0=()=>`<div class="monthnav"><button id="prevM" aria-label="Voriger Monat">‹</button><b>${period(off).label}</b><button id="nextM" aria-label="Nächster Monat" ${off>=(tab=='list'?12:0)?'disabled':''}>›</button></div>${off?'<button class="link" id="todayM" style="align-self:center;margin-top:-12px">Zurück zu heute</button>':''}`;

/* ---------- shared pieces ---------- */
function swWrap(id,inner){return `<div class="swr" data-sw="${id}"><div class="swa"><button class="sw-dup" data-dup="${id}">${I('repeat',18)}<span>Kopie</span></button><button class="sw-del" data-sdel="${id}">${I('close',18)}<span>Löschen</span></button></div>${inner}</div>`}
/* v230: Kontoabgleich-Paare (+x und −x am selben Konto) heben sich auf und werden nicht gelistet */
function corrPair(e){if(!e.corr)return false;return S.exp.some(o=>o!==e&&o.corr&&o.b==e.b&&o.type!=e.type&&Math.abs(o.a-e.a)<.01&&Math.abs(o.t-e.t)<3*864e5)}
/* v231: echte Topfnamen (Topf kann umbenannt sein, z. B. Gönnjamin) */
function uName(){return String(S.uname||"").trim()}function GN(){const a=S.accts.find(a=>a.konsum)||S.accts.find(a=>a.n=='Gönn dir')||S.accts.find(a=>/g[öo]nn/i.test(a.n));return a?a.n:'Gönn dir'}function SN(){const a=S.accts.find(a=>a.stufe=='sparen')||S.accts.find(a=>a.n=='Sinking Funds')||S.accts.find(a=>/sinking/i.test(a.n));return a?a.n:'Sinking Funds'}
/* v231: Filter trennt Töpfe und Bankkonten */
function fltSeg(){const P=BN.filter(b=>BUDG.includes(b)),K=BN.filter(b=>!BUDG.includes(b)),bt=b=>`<button class="${flt==b?'on':''}" data-f="${esc(b)}">${b=='Alle'?b:esc(SHORT[b]||b)}</button>`;
  return `<div id="flt" class="fltw"><div class="seg">${['Alle',...P].map(bt).join('')}</div>${K.length?`<div class="seg"><span class="seg-l">Konten</span>${K.map(bt).join('')}</div>`:''}</div>`}
let rowPj=false;function rowOf(e,showB){if(ruHide(e))return '';if(e.corr)return '';/* v453: Kontoabgleich-Buchungen nie in Listen */if(!rowPj&&e.sh&&e.sh.by!='me')return '';return swWrap(e.id,rowOf0(e,showB))}
function rowOf0(e,showB){const ic=e.type=='tr'?I('swap'):icoOf(e.b,e.c),col=COL[e.b];
  const sub=e.type=='tr'?`Umbuchung ${SHORT[e.b]} → ${SHORT[e.to]}`:[e.c,showB?SHORT[e.b]:null,e.p?'mit '+e.p:null,e.proj&&(S.projects||[]).find(x=>x.id==e.proj)?(()=>{const X=S.projects.find(x=>x.id==e.proj);return e.sh?`${X.n} · ${pjNm(X,e.sh.by)} · ${eur(e.sh.tot)}, dein Anteil ${eur(shOwn(e.sh.tot,e.sh))}${e.sh.by!='me'?' (kein Konto)':''}`:X.n})():null,e.rid?(S.exp.some(x=>x.rlp&&x.rlp==e.rid&&x.pk==e.pk)?'aus Rücklagen':'wiederkehrend')+(e.mv?' · verschoben vom '+e.mv+'.':''):null,e.kk&&typeof kkPv=='function'&&kkPv(e.kk)?kkPv(e.kk).n:null,ruA(e)?eur(e.a)+' + '+eur(ruA(e))+' Wechselgeld':null].filter(Boolean).join(' · ');
  const sign=e.type=='in'?'+':e.type=='tr'?'':'−';
  const pjx=e.proj&&(S.projects||[]).find(x=>x.id==e.proj);
  return `<button class="cell" data-id="${e.id}" ${pjx?`style="box-shadow:inset 3px 0 0 ${pjCol(pjx)}"`:''}>${bTile(e,'div',col,ic)||`<div class="ico" style="background:color-mix(in srgb,${col} 16%,transparent);color:${col}">${ic}</div>`}
   <div class="t"><div>${esc(e.n||e.c||'Umbuchung')}</div><div class="s">${esc(sub)}</div>${adjTag(e)}</div>
   ${docThumb(e)}<div class="v ${e.type=='in'?'in':''}">${sign}${eur(e.a+ruA(e))}</div></button>`}
const CATPAL=['#3b8fd9','#e5484d','#8B5CF6','#13a8a8','#f0a12d','#d946ef','#2fb36b','#e2725b','#4F6BED','#c99a2e'];const catCol=c=>{let x=0;for(const ch of String(c||''))x=(x*31+ch.charCodeAt(0))>>>0;return CATPAL[x%CATPAL.length]};
/* ---------- Marken-Logos ---------- */
const BRANDS=[[/\brewe\b/,'rewe.de'],[/\bedeka\b/,'edeka.de'],[/\baldi\b/,'aldi-sued.de'],[/\blidl\b/,'lidl.de'],[/\bpenny\b/,'penny.de'],[/\bnetto\b/,'netto-online.de'],[/\bkaufland\b/,'kaufland.de'],[/\bnorma\b/,'norma-online.de'],[/\b(dm|dm-drogerie)\b/,'dm.de'],[/\brossmann\b/,'rossmann.de'],[/\bmüller\b/,'mueller.de'],[/\bdouglas\b/,'douglas.de'],
 [/\bamazon|\bamzn/,'amazon.de'],[/\bpaypal\b/,'paypal.com'],[/\bebay\b/,'ebay.de'],[/\bzalando\b/,'zalando.de'],[/\botto\b/,'otto.de'],[/\bh ?& ?m\b|\bhm\.com/,'hm.com'],[/\bzara\b/,'zara.com'],[/\bprimark\b/,'primark.com'],[/\bdeichmann\b/,'deichmann.com'],[/\bshein\b/,'shein.com'],[/\btemu\b/,'temu.com'],[/\bikea\b/,'ikea.com'],[/\bmedia ?markt\b/,'mediamarkt.de'],[/\bsaturn\b/,'saturn.de'],[/\bdecathlon\b/,'decathlon.de'],[/\btchibo\b/,'tchibo.de'],[/\bthalia\b/,'thalia.de'],[/\bapple\b|\bitunes\b/,'apple.com'],[/\bgoogle\b/,'google.com'],
 [/\bnetflix\b/,'netflix.com'],[/\bspotify\b/,'spotify.com'],[/\bdisney\b/,'disneyplus.com'],[/\bdazn\b/,'dazn.com'],[/\baudible\b/,'audible.de'],[/\bprime video\b/,'primevideo.com'],[/\bwow\b|\bsky\b/,'sky.de'],[/\byoutube\b/,'youtube.com'],[/\bchatgpt|openai\b/,'openai.com'],[/\bclaude|anthropic\b/,'anthropic.com'],
 [/\btelekom\b/,'telekom.de'],[/\bvodafone\b/,'vodafone.de'],[/\bo2\b|\btelefonica\b/,'o2online.de'],[/\b1&1\b|\b1und1\b/,'1und1.de'],[/\bcongstar\b/,'congstar.de'],
 [/\bionity\b/,'ionity.eu'],[/\benbw\b/,'enbw.com'],[/\bn-?ergie\b/,'n-ergie.de'],[/\btesla\b/,'tesla.com'],[/\baral\b/,'aral.de'],[/\bshell\b/,'shell.de'],[/\besso\b/,'esso.de'],[/\bewe ?go\b/,'ewe-go.de'],[/\bmaingau\b/,'maingau-energie.de'],[/\bfinn\b/,'finn.com'],[/\bbyd\b/,'byd.com'],[/\badac\b/,'adac.de'],
 [/\bdeutsche bahn\b|\bdb\b|\bbahn\b/,'bahn.de'],[/\bvag\b/,'vag.de'],[/\bmvg\b/,'mvg.de'],[/\bbvg\b/,'bvg.de'],[/\bflixbus\b/,'flixbus.de'],[/\buber\b/,'uber.com'],[/\bbolt\b/,'bolt.eu'],[/\blufthansa\b/,'lufthansa.com'],[/\bryanair\b/,'ryanair.com'],[/\bbooking\b/,'booking.com'],[/\bairbnb\b/,'airbnb.de'],
 [/\blieferando\b/,'lieferando.de'],[/\bwolt\b/,'wolt.com'],[/\bstarbucks\b/,'starbucks.de'],[/\bmc ?donald|\bmcdonalds\b/,'mcdonalds.de'],[/\bburger king\b/,'burgerking.de'],[/\bsubway\b/,'subway.com'],[/\bvapiano\b/,'vapiano.com'],
 [/\bhuk\b/,'huk.de'],[/\ballianz\b/,'allianz.de'],[/\bvhv\b/,'vhv.de'],[/\bergo\b/,'ergo.de'],[/\baxa\b/,'axa.de'],[/\bdevk\b/,'devk.de'],[/\btk\b|\btechniker\b/,'tk.de'],[/\baok\b/,'aok.de'],[/\bbarmer\b/,'barmer.de'],
 [/\bgez\b|rundfunkbeitrag/,'rundfunkbeitrag.de'],[/\banyfin\b/,'anyfin.com'],[/\badvanzia\b/,'advanzia.com'],[/\bklarna\b/,'klarna.com'],[/\brevolut\b/,'revolut.com'],[/\btrade ?republic\b/,'traderepublic.com'],[/\bscalable\b/,'scalable.capital'],[/\bcomdirect\b/,'comdirect.de'],[/\bcoinbase\b/,'coinbase.com'],[/\bbitpanda\b/,'bitpanda.com'],
 [/\bgarmin\b/,'garmin.com'],[/\bfitx\b/,'fitx.de'],[/\bmcfit\b/,'mcfit.com'],[/\burban sports\b/,'urbansportsclub.com'],[/\bstyle collection\b/,'stylecollection.de']];
const bKey=n=>String(n||'').toLowerCase().replace(/\b(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/g,'').replace(/[0-9.,/€-]+/g,' ').replace(/\s+/g,' ').trim();
function brandOf(e){if(!e||e.type=='tr')return null;const k=bKey(e.n);if(!k)return null;const M=S.brandMap||{};for(const mk in M){if(k==mk||k.startsWith(mk+' ')||k.startsWith(mk))return M[mk]||null}const hit=BRANDS.find(([r])=>r.test(k));return hit?hit[1]:null}
const bLogo=d=>`https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=64`;
const BCOL={'rewe.de':'#cc071e','edeka.de':'#1d4e9e','aldi-sued.de':'#00205b','lidl.de':'#0050aa','kaufland.de':'#e10915','penny.de':'#cd1414','netto-online.de':'#d8001a','norma-online.de':'#e2001a','dm.de':'#2a4593','rossmann.de':'#c3002f','mueller.de':'#f39200','amazon.de':'#ff9900','netflix.com':'#e50914','spotify.com':'#1db954','paypal.com':'#003087','apple.com':'#6e6e73','google.com':'#4285f4','youtube.com':'#ff0000','bahn.de':'#ec0016','ikea.com':'#0058a3','mediamarkt.de':'#df0000','saturn.de':'#f39200','zalando.de':'#ff6900','shell.de':'#dd1d21','aral.de':'#0063af','esso.de':'#e10a0a','vodafone.de':'#e60000','telekom.de':'#e20074','o2online.de':'#0019a5','congstar.de':'#4d4d4d','adac.de':'#b38f00','mcdonalds.de':'#da291c','burgerking.de':'#d62300','starbucks.de':'#00704a','subway.com':'#008c15','lieferando.de':'#ff8000','wolt.com':'#009de0','uber.com':'#111111','bolt.eu':'#34d186','disneyplus.com':'#113ccf','primevideo.com':'#00a8e1','dazn.com':'#3a3a3a','sky.de':'#0072c9','audible.de':'#f8991c','ebay.de':'#e53238','otto.de':'#d4021d','hm.com':'#cc071e','zara.com':'#222222','primark.com':'#0b9ad8','douglas.de':'#2b2b2b','tchibo.de':'#0d5ba5','thalia.de':'#e2001a','decathlon.de':'#0082c3','deichmann.com':'#008b4b','tesla.com':'#cc0000','ionity.eu':'#3d2e75','enbw.com':'#000099','tk.de':'#009ee3','aok.de':'#005e3f','barmer.de':'#00a5a9','huk.de':'#00508c','allianz.de':'#003781','axa.de':'#00008f','ergo.de':'#bf1528','devk.de':'#003d7d','klarna.com':'#e5739b','revolut.com':'#191c1f','traderepublic.com':'#111111','scalable.capital':'#1c1c1c','comdirect.de':'#d6a400','coinbase.com':'#0052ff','bitpanda.com':'#1a7f4e','openai.com':'#10a37f','anthropic.com':'#c96442','airbnb.de':'#ff5a5f','booking.com':'#003580','lufthansa.com':'#05164d','ryanair.com':'#073590','flixbus.de':'#73d700','vag.de':'#e30613','mvg.de':'#0065ae','bvg.de':'#d9a400','garmin.com':'#007cc3','fitx.de':'#e5007d','mcfit.com':'#e2001a','temu.com':'#fb7701','shein.com':'#222222','1und1.de':'#003d8f'};
const PALB=['#0a7aff','#ff7a1a','#8a5cf6','#1aa36f','#e5484d','#d6409f','#0a84c6','#b8860b'];
const bColor=d=>(bIco(d)&&bIco(d).c)||BCOL[d]||PALB[parseInt(sh32(d),36)%PALB.length];
const bMono=d=>{const b=String(d).replace(/^(si|own):/,'').replace(/^www\./,'').split('.')[0].replace(/-/g,' ');const w=b.split(/\s+/).filter(Boolean);if(b.length<=3)return b.toLowerCase();if(w.length>1)return (w[0][0]+w[1][0]).toUpperCase();return b[0].toUpperCase()+(/\d/.test(b[1])?b[1]:'')};
const bFlat=(d,cls='blogo')=>{const c=bColor(d),bi=bIco(d);if(bi)return `<span class="${cls} bflat bm" style="--bc:${c}" aria-hidden="true"><i style="-webkit-mask-image:url('${bi.m}');mask-image:url('${bi.m}')"></i></span>`;return `<span class="${cls} bflat" style="--bc:${c}" aria-hidden="true">${esc(bMono(d))}</span>`};
const bIcon=(d,cls='blogo',lazy=true)=>false?`<img class="${cls}" src="${bLogo(d)}" alt="" ${lazy?'loading="lazy"':''} referrerpolicy="no-referrer" onerror="this.remove()">`:bFlat(d,cls);
const bTile=(e,tag,cc,ci)=>{if(S.brandLogos!==true||S.brandList===false||!e||e.type=='tr')return '';const d=brandOf(e);if(!d)return '';const badge=`<span class="cb" style="color:${cc}">${ci}</span>`;
  const bi=bIco(d);if(bi)return `<${tag} class="ico bt bflat bm" style="--bc:${bColor(d)}"><i style="-webkit-mask-image:url('${bi.m}');mask-image:url('${bi.m}')"></i>${badge}</${tag}>`;
  return false?`<${tag} class="ico bt blg"><img src="${bLogo(d)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('bflat');this.parentNode.style.setProperty('--bc','${bColor(d)}');this.outerHTML='${esc(bMono(d))}'">${badge}</${tag}>`:`<${tag} class="ico bt bflat" style="--bc:${bColor(d)}${bMono(d).length>2?';font-size:11px':''}">${esc(bMono(d))}${badge}</${tag}>`};
const blogoHtml=e=>{if(S.brandLogos!==true)return '';const d=brandOf(e);return d?bIcon(d):''};
/* ---------- Logo-Suche: Simple Icons, Webseiten-Icon, eigenes Bild → flaches Icon in Original-Umrissen ---------- */
const SI_CDN='https://cdn.jsdelivr.net/npm/simple-icons@16';let SIX=null,SIXP=null;
const siSlug=t=>(String(t).replace(/\+/g,'plus').replace(/^\./,'dot-').replace(/\./g,'dot').replace(/&/g,'and').replace(/đ/g,'d').replace(/ħ/g,'h').replace(/ı/g,'i').replace(/ĸ/g,'k').replace(/ŀ/g,'l').replace(/ł/g,'l').replace(/ß/g,'ss').replace(/ŧ/g,'t').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''));
async function siIndex(){if(SIX)return SIX;if(SIXP)return SIXP;SIXP=(async()=>{const u=SI_CDN+'/data/simple-icons.json';let r=null;try{const c=await caches.open('cf-logos');r=await c.match(u);if(!r){r=await fetch(u);if(r.ok)await c.put(u,r.clone())}}catch(e){r=await fetch(u)}
  const d=await r.json();SIX=(Array.isArray(d)?d:d.icons||[]).map(x=>({t:x.title,hex:'#'+x.hex,slug:x.slug||siSlug(x.title),aka:[...((x.aliases&&x.aliases.aka)||[]),...Object.values((x.aliases&&x.aliases.loc)||{})].join(' ')}));return SIX})();try{return await SIXP}catch(e){SIXP=null;throw e}}
const lnorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function siFind(q){const n=lnorm(q);if(!n||!SIX)return[];const w=n.split(' ').filter(x=>x.length>=2);const sc=x=>{const t=lnorm(x.t),a=lnorm(x.aka);if(t==n)return 100;if(t.startsWith(n))return 80;if(w.some(k=>t==k))return 70;if(w.some(k=>t.split(' ').includes(k)))return 55;if(a&&w.some(k=>a.split(' ').includes(k)))return 45;if(t.includes(n))return 35;if(w.some(k=>k.length>=4&&t.includes(k)))return 20;return 0};
  return SIX.map(x=>({x,s:sc(x)})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s||a.x.t.length-b.x.t.length).slice(0,18).map(o=>o.x)}
async function siMask(slug){const t=await (await fetch(SI_CDN+'/icons/'+slug+'.svg')).text();const ds=[...t.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m=>m[1]);if(!ds.length)throw new Error('Kein Pfad');
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${ds.map(d=>`<path d="${d}"/>`).join('')}</svg>`)}
const blobToURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function favLoad(dom){dom=String(dom||'').toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/.*$/,'');if(!/\./.test(dom))throw new Error('Bitte eine Webseite wie „marke.de“ eintragen.');
  for(const u of ['https://www.google.com/s2/favicons?domain='+dom+'&sz=128','https://icons.duckduckgo.com/ip3/'+dom+'.ico']){try{const r=await fetch(u,{mode:'cors'});if(r.ok){const b=await r.blob();if(b.size>100)return blobToURL(b)}}catch(e){}}
  if(syOn()){const r=await syFetch('/functions/v1/kurse',{method:'POST',body:JSON.stringify({img:dom})});const j=r.ok?await r.json().catch(()=>({})):{};if(j.img)return 'data:'+(j.type||'image/png')+';base64,'+j.img;if(!j.v||j.v<8)throw new Error('Für Webseiten-Icons die Funktion „kurse“ in der Supabase-Einrichtung aktualisieren.')}
  else throw new Error('Webseiten-Icons brauchen den Online-Sync (Funktion „kurse“).');throw new Error('Kein Icon für '+dom+' gefunden.')}
const loadImg=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('Bild konnte nicht gelesen werden.'));im.src=src});
const hex2=n=>n.toString(16).padStart(2,'0');
/* Raster → Silhouette: Hintergrundfarbe aus dem Rand schätzen, alles deutlich Abweichende wird Form; Farbe = gesättigtste häufige Vordergrundfarbe */
async function rasterMask(src,thr=.35,inv=false){const im=await loadImg(src),N=96,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d',{willReadFrequently:true});const s=Math.min(N/im.width,N/im.height);const w=im.width*s,h=im.height*s;x.drawImage(im,(N-w)/2,(N-h)/2,w,h);
  const D=x.getImageData(0,0,N,N),p=D.data;let br=0,bg=0,bb=0,ba=0,bn=0;for(let i=0;i<N;i++)for(const[a,b]of[[i,0],[i,N-1],[0,i],[N-1,i]]){const k=(b*N+a)*4;br+=p[k];bg+=p[k+1];bb+=p[k+2];ba+=p[k+3];bn++}br/=bn;bg/=bn;bb/=bn;ba/=bn;
  const transBg=ba<128,lim=thr*441,col={};let fg=0;
  for(let k=0;k<p.length;k+=4){let a=p[k+3]/255;let on;if(transBg)on=a;else{const d=Math.hypot(p[k]-br,p[k+1]-bg,p[k+2]-bb);on=a*Math.min(1,Math.max(0,(d-lim*.6)/(lim*.8+1)))}if(inv)on=(transBg?(a>.1?1:0):1)-on;on=Math.max(0,Math.min(1,on));
    if(on>.6){fg++;const mx=Math.max(p[k],p[k+1],p[k+2]),mn=Math.min(p[k],p[k+1],p[k+2]);const q=((p[k]>>4)<<8)|((p[k+1]>>4)<<4)|(p[k+2]>>4);col[q]=(col[q]||0)+1+(mx-mn)/40}
    p[k]=p[k+1]=p[k+2]=0;p[k+3]=Math.round(on*255)}
  x.putImageData(D,0,0);let best=null,bv=0;for(const q in col)if(col[q]>bv){bv=col[q];best=+q}
  let rgb=best==null?[85,85,85]:[(best>>8)&15,(best>>4)&15,best&15].map(v=>v*17);const sat=a=>Math.max(...a)-Math.min(...a),lum=a=>(.299*a[0]+.587*a[1]+.114*a[2])/255,bgc=[br,bg,bb].map(Math.round);
  if(sat(rgb)<40&&!transBg&&sat(bgc)>=60)rgb=bgc;if(lum(rgb)>.82)rgb=sat(rgb)>=60?rgb.map(v=>Math.round(v*.75)):[85,85,85];
  return{m:cv.toDataURL('image/png'),c:'#'+rgb.map(v=>hex2(Math.max(0,Math.min(255,v)))).join(''),fg:fg/(N*N)}}
const bIco=d=>(S.brandIcons||{})[d]||null;
let LS=null;
function openLogoSearch(o={}){if(!o.key&&o.name)o.key=brandOf({n:o.name,type:'out'})||'';LS={q:o.name||(o.key?String(o.key).replace(/^(si|own):/,'').split('.')[0]:''),key:o.key||'',name:o.name||'',dom:o.key&&!/^si:/.test(o.key)?o.key:'',res:[],sel:null,thr:.35,inv:false,busy:'',err:''};lsDraw();lsSearch()}
async function lsSearch(){if(!LS)return;LS.busy='si';LS.err='';lsDraw();try{await siIndex();LS.res=siFind(LS.q)}catch(e){LS.err='Logo-Sammlung nicht erreichbar. Bitte Internetverbindung prüfen.'}LS.busy='';lsDraw()}
async function lsPickSI(i){const x=LS.res[i];LS.busy='pick';lsDraw();try{LS.sel={m:await siMask(x.slug),c:x.hex,src:'si',t:x.t,slug:x.slug}}catch(e){LS.err='Logo konnte nicht geladen werden.'}LS.busy='';lsDraw()}
async function lsRaster(src,kind){LS.busy='pick';LS.err='';lsDraw();try{LS.raw=src;const r=await rasterMask(src,LS.thr,LS.inv);LS.sel={m:r.m,c:r.c,src:kind,t:kind=='fav'?LS.dom:'Eigenes Bild',raster:true};if(r.fg<.02)LS.err='Kaum Form erkannt. Regler „Detail“ verschieben oder „Umkehren“ probieren.'}catch(e){LS.err=e.message||String(e)}LS.busy='';lsDraw()}
function lsDraw(){if(!LS)return;const L=LS,sel=L.sel,prevB=document.querySelector('#sheetRoot .sheet[aria-label="Logo suchen"] .sheet-b'),sTop=prevB?prevB.scrollTop:0;
  const tile=(m,c,dark)=>`<span class="ico bt bflat bm ${dark?'bm-dk':''}" style="--bc:${c}"><i style="-webkit-mask-image:url('${m}');mask-image:url('${m}')"></i></span>`;
  $('sheetRoot').innerHTML=`<div class="scrim" ${prevB?'style="animation:none"':''} id="scrim"></div><div class="sheet ${prevB?'noanim':''}" role="dialog" aria-label="Logo suchen"><div class="sheet-h"><button id="lsX">Abbrechen</button><b>Logo suchen</b><span style="min-width:70px"></span></div><div class="sheet-b">
   <div class="search"><span style="color:var(--muted)">${I('search',16)}</span><input id="lsQ" value="${esc(L.q)}" placeholder="Marke, z. B. Rewe" autocomplete="off" enterkeyhint="search"></div>
   ${sel?`<div class="sec"><div class="sh">Vorschau · ${esc(sel.t||'')}</div><div class="group"><div class="cell plain" style="gap:14px;justify-content:center;padding:16px">${tile(sel.m,sel.c,false)}<span class="ls-dk">${tile(sel.m,sel.c,true)}</span><span class="ls-big">${tile(sel.m,sel.c,false)}</span></div>
     <div class="cell plain"><label for="lsC">Farbe</label><span style="flex:1"></span><span class="s" style="color:var(--muted);font-size:12px">automatisch aus dem Logo</span><input id="lsC" type="color" value="${esc(sel.c)}" style="width:44px;height:30px;border:0;background:none;padding:0"></div>
     ${sel.raster?`<div class="cell plain"><label for="lsT">Detail</label><input id="lsT" type="range" min="5" max="80" value="${Math.round(L.thr*100)}" style="flex:1"></div><div class="cell plain"><span>Umkehren</span><span style="flex:1"></span><input id="lsI" type="checkbox" class="switch" ${L.inv?'checked':''}></div>`:''}
     </div><button class="btn" id="lsOk">Übernehmen${L.name?' für „'+esc(L.name)+'“':''}</button></div>`:''}
   ${L.err?`<div class="note" style="color:var(--bad)">${esc(L.err)}</div>`:''}
   <div class="sec"><div class="sh">Logos ${L.busy=='si'?'· lädt …':L.res.length?'· '+L.res.length+' Treffer':''}</div>${L.res.length?`<div class="bl-grid">${L.res.map((x,i)=>`<button class="bl-i ls-r ${sel&&sel.slug==x.slug?'on':''}" data-lsi="${i}"><span class="bl-ic ico bt bflat bm" style="--bc:${x.hex}"><i style="-webkit-mask-image:url('${SI_CDN}/icons/${x.slug}.svg');mask-image:url('${SI_CDN}/icons/${x.slug}.svg')"></i></span><span>${esc(x.t)}</span></button>`).join('')}</div>`:L.busy?'':`<div class="note">${L.q?'Keine Treffer in der Logo-Sammlung. Probier die Webseite oder ein eigenes Bild.':'Gib einen Markennamen ein.'}</div>`}</div>
   <div class="sec"><div class="sh">Von der Webseite</div><div class="group"><div class="cell plain"><input id="lsD" value="${esc(L.dom)}" placeholder="marke.de" autocapitalize="off" style="flex:1;text-align:left"><button class="ed-link" id="lsDGo" style="color:var(--blue)">Icon laden</button></div></div></div>
   <div class="sec"><div class="sh">Eigenes Bild</div><div class="group"><label class="cell plain" for="lsF" style="color:var(--blue);cursor:pointer">${I('export',16)} Foto oder Screenshot wählen</label><input id="lsF" type="file" accept="image/*" hidden></div></div>
   <div class="note">Logos aus der freien Sammlung Simple Icons. An die Suche gehen nur Markenname bzw. Webseite, keine Buchungsdaten. Nach dem Übernehmen liegt das Icon auf deinem Gerät und wird mit synchronisiert.</div>
   ${bIco(L.key)?`<button class="btn soft" id="lsDel" style="color:var(--bad)">Eigenes Logo entfernen</button>`:''}
  </div></div>`;
  if(sTop)document.querySelector('#sheetRoot .sheet-b').scrollTop=sTop;
  const close=()=>{$('sheetRoot').innerHTML='';LS=null;renderAsst()};$('scrim').onclick=$('lsX').onclick=close;
  let tq=null;$('lsQ').oninput=()=>{L.q=$('lsQ').value;clearTimeout(tq);tq=setTimeout(()=>{L.res=SIX?siFind(L.q):[];const f=document.activeElement&&document.activeElement.id=='lsQ',pos=$('lsQ').selectionStart;lsDraw();if(f){$('lsQ').focus();try{$('lsQ').setSelectionRange(pos,pos)}catch(e){}}},250)};
  $('lsQ').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();lsSearch()}};
  document.querySelectorAll('[data-lsi]').forEach(b=>b.onclick=()=>lsPickSI(+b.dataset.lsi));
  $('lsD').oninput=()=>{L.dom=$('lsD').value};$('lsDGo').onclick=async()=>{L.dom=$('lsD').value.trim();L.busy='pick';lsDraw();try{const src=await favLoad(L.dom);await lsRaster(src,'fav')}catch(e){L.busy='';L.err=e.message||String(e);lsDraw()}};
  $('lsF').onchange=ev=>{const f=ev.target.files[0];if(!f)return;blobToURL(f).then(src=>lsRaster(src,'own'))};
  if($('lsC'))$('lsC').oninput=()=>{L.sel.c=$('lsC').value;document.querySelectorAll('#sheetRoot .cell .bm').forEach(t=>t.style.setProperty('--bc',L.sel.c))};
  if($('lsT'))$('lsT').onchange=()=>{L.thr=+$('lsT').value/100;const c=L.sel.c;rasterMask(L.raw,L.thr,L.inv).then(r=>{L.sel.m=r.m;L.sel.c=c;lsDraw()})};
  if($('lsI'))$('lsI').onchange=()=>{L.inv=$('lsI').checked;const c=L.sel.c;rasterMask(L.raw,L.thr,L.inv).then(r=>{L.sel.m=r.m;L.sel.c=c;lsDraw()})};
  if($('lsDel'))$('lsDel').onclick=()=>{delete S.brandIcons[L.key];save();close();render();tell('Eigenes Logo entfernt, das Kürzel-Icon ist zurück.')};
  if($('lsOk'))$('lsOk').onclick=()=>{let key=L.key;if(!key)key=L.dom&&/\./.test(L.dom)?L.dom.toLowerCase().replace(/^www\./,''):sel.slug?'si:'+sel.slug:'own:'+sh32(L.name||String(Date.now()));
    S.brandIcons=S.brandIcons||{};S.brandIcons[key]={m:sel.m,c:sel.c,src:sel.src,t:sel.t||''};if(L.name){const bk=bKey(L.name);if(bk&&brandOf({n:L.name,type:'out'})!==key){S.brandMap=S.brandMap||{};S.brandMap[bk]=key}}
    save();close();render();tell('Logo übernommen.'+(L.name?' Gilt für alle Buchungen mit „'+L.name+'“.':''))}}

function brandsHtml(){const M=S.brandMap||{},cnt={},none={};S.exp.forEach(e=>{if(e.type=='tr'||!e.n)return;const d=brandOf(e);if(d){cnt[d]=(cnt[d]||0)+1}else{const k=bKey(e.n);if(k.length>=3&&!/^(einkauf|sonstiges|bargeld|kontoabgleich|monatsabschluss|sparplan)/.test(k))none[k]=(none[k]||0)+1}});
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]),miss=Object.entries(none).sort((a,b)=>b[1]-a[1]).slice(0,20);
  return `<div class="group"><div class="cell plain"><div class="t"><div>Marken-Logos anzeigen</div><div class="s">In Buchungslisten, in der Buchung unter Details und hier</div></div><input type="checkbox" class="switch" id="blOn" ${S.brandLogos===true?'checked':''}></div>${S.brandLogos===true?`<div class="cell plain"><div class="t"><div>In Listen statt Kategorie-Icon</div><div class="s">Marke links, die Kategorie als kleines Abzeichen</div></div><input type="checkbox" class="switch" id="blList" ${S.brandList!==false?'checked':''}></div>`:''}</div>
   <button class="btn soft" id="lsOpen" style="display:flex;justify-content:center;gap:6px;align-items:center">${I('search',16)} Logo suchen und importieren</button>
   <div class="sec"><div class="sh">Erkannt in deinen Buchungen · ${top.length}</div><div class="bl-grid">${top.map(([d,n])=>`<button class="bl-i ls-r" data-lsk="${esc(d)}">${bIcon(d,'bl-ic',false)}<span>${esc(d.replace(/\.(de|com|eu|capital)$/,''))}</span><small>${n}×${bIco(d)?' · eigenes':''}</small></button>`).join('')||'<div class="note">Noch keine Marken erkannt.</div>'}</div></div>
   ${miss.length?`<div class="sec"><div class="sh">Ohne Logo · häufig</div><div class="group">${miss.map(([k,n],i)=>`<div class="cell plain"><div class="t" style="flex:1;min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(k)}</div><div class="s">${n} Buchung${n>1?'en':''}</div></div><input data-bmk="${esc(k)}" placeholder="webseite.de" autocapitalize="off" style="max-width:110px;text-align:right"><button class="ed-ic" data-lsn="${esc(k)}" aria-label="Logo suchen" style="color:var(--blue)">${I('search',18)}</button></div>`).join('')}</div>
    </div>`:''}
   ${Object.keys(M).length?`<div class="sec"><div class="sh">Deine Zuordnungen</div><div class="group">${Object.entries(M).map(([k,d])=>`<div class="cell plain">${d?bIcon(d):''}<div class="t" style="flex:1"><div>${esc(k)}</div><div class="s">${esc(d)}</div></div><button class="del" data-bmx="${esc(k)}" aria-label="Entfernen">${I('minus',20)}</button></div>`).join('')}</div></div>`:''}
   `}
function txList(list,showB){list=list.filter(e=>!e.corr);if(!list.length)return '<div class="group"><div class="empty">Keine Buchungen gefunden.</div></div>';
  const by={};list.slice().sort((a,b)=>b.t-a.t).forEach(e=>{const k=new Date(e.t).toDateString();(by[k]=by[k]||[]).push(e)});
  return Object.entries(by).map(([k,es])=>{const dt=new Date(k),lab=dt.toDateString()==now.toDateString()?'Heute':dt.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
    const sum=es.reduce((s,e)=>s+(e.type=='out'?e.a+ruA(e):e.type=='in'?-e.a:0),0);
    return `<div class="sec"><div class="sh"><span>${lab}</span><span>${sum>0?'−'+eur(sum):sum<0?'+'+eur(-sum):''}</span></div><div class="group">${es.map(e=>rowOf(e,showB)).join('')}</div></div>`}).join('')}


/* v335: Nutzungszähler, je Gerät gezählt. v481: zum Start von v1.0 einmal auf null gesetzt; Tagesstand jedes Geräts liegt synchronisiert in S.useSnap */
const USEK='cf_use';
const useGet=()=>{let o=null;try{o=JSON.parse(localStorage.getItem(USEK)||'null')}catch(e){}if(!o||!o.v||!o.r1){o={since:Date.now(),v:{},r1:1};try{localStorage.setItem(USEK,JSON.stringify(o))}catch(e){}}/* v454: Reiter heißt Vermögen */[['Geld','Vermögen'],['Geld › Depot-Position','Vermögen › Depot-Position']].forEach(([a,b])=>{if(o.v[a]&&!o.v[b]){o.v[b]=o.v[a];delete o.v[a]}});return o};
/* v481: Änderungsfenster alle 14 Tage ab 04.12.2026 – dann Nutzung aller Geräte auswerten */
const cwAt=n=>new Date(2026,11,4+14*n),cwK=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function cwLast(){const t=new Date();t.setHours(0,0,0,0);let n=-1;while(cwAt(n+1)<=t)n++;return n<0?null:cwAt(n)}
function cwNext(){const t=new Date();t.setHours(0,0,0,0);let n=0;while(cwAt(n)<t)n++;return cwAt(n)}
function cwDue(){const l=cwLast();return !!l&&(S.cwDone||'')<cwK(l)}
function useDev(){let id='';try{id=localStorage.getItem('cf_dev')||'';if(!id){id=Math.random().toString(36).slice(2,8);localStorage.setItem('cf_dev',id)}}catch(e){}const U=navigator.userAgent,k=/iPad/.test(U)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1)?'iPad':/iPhone|iPod/.test(U)?'iPhone':'Rechner';return{id,k}}
function useSnap(force){try{const o=useGet(),D=useDev(),td=cwK(new Date());S.useSnap=S.useSnap||{};const c=S.useSnap[D.id];if(!force&&c&&c.day==td)return;S.useSnap[D.id]={k:D.k,day:td,at:Date.now(),since:o.since,v:o.v};save()}catch(e){}}
/* Alle Geräte zusammen: eigenes Gerät live, andere aus ihrem letzten Tagesstand */
function useAllDev(){const D=useDev(),o=useGet(),L=[{id:D.id,k:D.k,since:o.since,v:o.v,live:1}];Object.entries(S.useSnap||{}).forEach(([id,x])=>{if(id!=D.id&&x&&x.v)L.push({id,k:x.k,since:x.since,v:x.v,day:x.day})});
  const sum={};L.forEach(d=>Object.entries(d.v).forEach(([k,x])=>{const s=sum[k]||(sum[k]={n:0,last:0});s.n+=x.n;s.last=Math.max(s.last,x.last||0)}));return{devs:L,sum,since:Math.max(new Date(2026,10,20).getTime(),Math.min(...L.map(d=>d.since||Date.now())))}}
function useHit(k,n){if(!k)return;try{const o=useGet(),x=o.v[k]||(o.v[k]={n:0,last:0});x.n+=n||1;x.last=Date.now();localStorage.setItem(USEK,JSON.stringify(o))}catch(e){}}
const useLab=k=>{try{const L={};Object.values(moreItems()).forEach(g=>g[3].forEach(t=>{L[t[0]]=t[2]}));Object.values(TOOLX).forEach(t=>{L[t[0]]=t[2]});moreTools().forEach(t=>{L[t[0]]=t[2]});return String(L[k]||k).replace(/­/g,'')}catch(e){return k}};
const useTool=k=>{try{return ['yplan','close','shop'].includes(k)||moreTools().some(t=>t[0]==k)}catch(e){return false}};
function useKey(){const T={dash:'Heute',list:'Buchungen',cal:'Kalender',wish:'Planen',geld:'Vermögen',rep:'Rückblick',more:'Einstellungen'};
  if(setView=='usage')return null;
  if(setView)return (useTool(setView)?'Werkzeug › ':'Einstellungen › ')+useLab(setView);
  if(curB)return 'Konto-Detail';
  if(tab=='wish'){let s=wishV;if(wishV=='Wünsche')s+=' › '+wishS;else if(wishV=='Zukunft')s+=' › '+(zukV=='Sim'?'Was wäre, wenn':zukV=='Jahr'?'Jahresplaner':'Prognose');return 'Planen › '+s}
  if(tab=='rep')return 'Rückblick › '+(drill?(drill.k=='year'?'Jahr':'Kategorie im Jahr'):repV);
  if(tab=='geld'&&posView)return 'Vermögen › Depot-Position';
  return T[tab]||tab}
function useView(){const k=useKey();if(k&&k!=useView.last){useView.last=k;useHit(k)}}
/* v439: Erklärtexte nur beim ersten Mal (je Gerät) offen zeigen, danach hinter ⓘ */
const NOTE_NOW=new Set();
function noteOnce(k,h){let s={};try{s=JSON.parse(localStorage.getItem('cf-seenN')||'{}')}catch(e){}
  if(!s[k]||NOTE_NOW.has(k)){if(!s[k]){s[k]=1;NOTE_NOW.add(k);try{localStorage.setItem('cf-seenN',JSON.stringify(s))}catch(e){}}return `<div class="note">${h}</div>`}
  return `<details class="note-i"><summary>ⓘ Erklärung</summary><div class="note">${h}</div></details>`}
