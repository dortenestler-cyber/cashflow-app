/* v764: Sortier-Stapel – bestehende Buchungen nach Händler gebündelt nachbessern (Kategorie + Unterkategorie, ein Tipp für alle).
   Nur Ausgaben ohne Unterkategorie; Konto, Betrag, Datum bleiben. Ganzer Durchgang rückgängig über Snapshot. */
const SS_N=10;let SS=null;
const ssKey=n=>{const w=String(n||'').toLowerCase().replace(/[^a-zäöüß ]/g,' ').split(/\s+/).filter(x=>x.length>1);return w.slice(0,2).join(' ')};
function ssCand(e){return e&&e.type=='out'&&!isPlan(e)&&!isCorrE(e)&&!e.virt&&!isTabu(e.b)&&!e.sc&&e.n&&ssKey(e.n)}
function ssModel(){const skip=(SS&&SS.skip)||new Set(),G={};S.exp.forEach(e=>{if(!ssCand(e))return;const k=ssKey(e.n);if(skip.has(k))return;const g=G[k]=G[k]||{k,n:e.n.trim(),L:[],cs:{},sum:0};g.L.push(e);g.cs[e.c]=(g.cs[e.c]||0)+1;g.sum+=e.a});
  return Object.values(G).filter(g=>g.L.length>=1).sort((a,b)=>b.L.length*Math.sqrt(b.sum)-a.L.length*Math.sqrt(a.sum))}
function ssTop(g){return Object.entries(g.cs).sort((a,b)=>b[1]-a[1])[0][0]}
function ssStart(){const m=ssModel();if(!SS)SS={snap:cuSnap(),log:{g:0,n:0,skip:0},skip:new Set()};SS.q=m.slice(0,SS_N).map(g=>g.k);SS.i=0;SS.step=SS.q.length?'card':'done';ssSel()}
function ssGrp(){const k=SS&&SS.q&&SS.q[SS.i];return k?ssModel().find(g=>g.k==k)||null:null}
function ssSel(){const g=ssGrp();SS.c=g?ssTop(g):'';SS.s=''}
function ssNext(){SS.i++;if(SS.i>=SS.q.length)SS.step='done';else ssSel();render();scrollTo(0,0)}
function ssApply(g){let n=0;g.L.forEach(e=>{e.c=SS.c;if(SS.s)e.sc=SS.s;n++;if(!(cats(e.b)||[]).some(c=>c[0]==SS.c))cats(e.b).splice(Math.max(cats(e.b).length-1,0),0,[SS.c,'dot'])});if(SS.s&&SS.c)subAdd(SS.c,SS.s);SS.log.g++;SS.log.n+=n;save()}
function ssAct(a){if(!SS&&a!='start')return;
  if(a=='start'){ssStart()}else if(a=='home'){SS=null}else if(a=='more'){ssStart()}
  else if(a=='undo'){if(SS&&SS.snap){cuRestore(SS.snap);tell('Sortieren zurückgenommen.')}SS=null}
  else if(a=='skip'){const g=ssGrp();if(g){SS.skip.add(g.k);SS.log.skip++}return ssNext()}
  else if(a=='go'){const g=ssGrp();if(!g||!SS.c)return;ssApply(g);return ssNext()}
  render();scrollTo(0,0)}
function ssHtml(){const m=ssModel(),nG=m.length,nB=m.reduce((t,g)=>t+g.L.length,0),st=SS&&SS.step||'home';
  if(st=='card'&&ssGrp()){const g=ssGrp(),prog=`${SS.i+1} von ${SS.q.length}`,used=Object.entries(g.cs).sort((a,b)=>b[1]-a[1]),all=[...new Set(catList().map(x=>x.c))].sort((a,b)=>a.localeCompare(b,'de')),subs=subList(SS.c,SS.s),chip=(a,v,t,on)=>`<button class="ssc ${on?'on':''}" ${a}="${esc(v)}">${esc(t)}</button>`;
    const ex=g.L.slice(0,3).map(e=>`${esc(e.n)} · ${eur(e.a)}`).join('<br>');
    return `<div class="sec"><div class="sh"><span>Buchungen sortieren</span><span style="text-transform:none">Karte ${prog}</span></div><div class="hgbar" style="margin:4px 0 10px"><i style="width:${Math.round((SS.i+1)/SS.q.length*100)}%;background:var(--accent,#3d7c5f)"></i></div>
    <div class="mmcard"><div style="font-size:20px;font-weight:700">${esc(g.n)}</div><div class="s">${g.L.length} Buchung${g.L.length==1?'':'en'} · zusammen ${eur(g.sum)}</div><div class="note" style="margin-top:6px">${ex}${g.L.length>3?'<br>…':''}</div></div>
    <div class="note" style="padding:8px 4px">Kategorie</div><div class="sscs">${used.map(([c,n])=>chip('data-ssc',c,c+(used.length>1?' ('+n+')':''),SS.c==c)).join('')}</div>
    <div class="cell plain"><label for="ssAll">Andere</label><select id="ssAll" style="margin-left:auto"><option value="">wählen …</option>${all.filter(c=>!g.cs[c]).map(c=>`<option ${SS.c==c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
    <div class="note" style="padding:8px 4px">Unterkategorie</div><div class="sscs">${chip('data-sss','','keine',!SS.s)}${subs.map(s=>chip('data-sss',s,s,SS.s==s)).join('')}<button class="ssc" id="ssNew">＋ neu</button></div>
    <div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:12px 0"><button class="btn" data-ss="go">Alle ${g.L.length} zuordnen: ${esc(SS.c)}${SS.s?' › '+esc(SS.s):''}</button><button class="btn soft" data-ss="skip" style="background:none;color:var(--muted)">Überspringen</button></div><div class="note">Konto, Betrag und Datum bleiben. Am Ende kannst du den ganzen Durchgang rückgängig machen.</div></div>`}
  if(st=='done'){const g=SS.log;return `<div class="sec"><div class="sh">Fertig</div><div class="mmcard"><div style="font-size:22px;font-weight:700">${g.n} Buchungen sortiert</div><div class="note">${g.g} Händler · ${g.skip} übersprungen</div></div><div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${nG?`<button class="btn" data-ss="more">Nächste ${Math.min(SS_N,nG)} Händler</button>`:''}<button class="btn soft" data-ss="undo">Alles rückgängig</button><button class="btn soft" data-ss="home" style="background:none;color:var(--muted)">Fertig</button></div></div>`}
  return `<div class="sec"><div class="sh"><span>Buchungen sortieren</span><span style="text-transform:none">${nB} ohne Unterkategorie</span></div><div class="group"><div class="cell plain"><div class="t"><div>${nG} Händler</div><div class="s">gebündelt, größte zuerst · ein Tipp ordnet alle Buchungen eines Händlers zu</div></div></div></div><div class="ccact" style="margin:10px 0"><button class="btn" data-ss="start" ${nG?'':'disabled'}>Los geht’s · ${SS_N} Händler pro Durchgang</button></div></div>`}
function ssBind(all){all('[data-ss]',b=>{if(!b.disabled)ssAct(b.dataset.ss)});
  document.querySelectorAll('[data-ssc]').forEach(b=>b.onclick=()=>{SS.c=b.dataset.ssc;SS.s='';render()});
  document.querySelectorAll('[data-sss]').forEach(b=>b.onclick=()=>{SS.s=b.dataset.sss;render()});
  const a=$('ssAll');if(a)a.onchange=()=>{if(a.value){SS.c=a.value;SS.s='';render()}};
  const nw=$('ssNew');if(nw)nw.onclick=()=>{const n=(prompt('Name der Unterkategorie (z. B. Städtetrip):')||'').trim();if(n&&SS.c){subAdd(SS.c,n);SS.s=n;render()}}}
