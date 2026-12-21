/* v759: Kategorien aufräumen als geführter Durchgang (ersetzt die lange Vorschlagsliste).
   Arbeitet auf Kategorienamen über alle Konten. Vorschläge nur im gleichen Bereich; Seltenes standardmäßig als Unterkategorie. 10 Karten je Durchgang, Rückgängig für den ganzen Durchgang. */
const CU_N=10,CU_SPEC=/^(sonstiges|sparziel|korrektur|ausgleichsbuchung)$/i;
let CU=null;
function cuSnap(){return JSON.stringify([S.exp,S.rec,S.cats,S.catHG,S.catRules,S.fixCat,S.subs,S.dnCat])}
function cuRestore(s){const o=JSON.parse(s);S.exp=o[0];S.rec=o[1];S.cats=o[2];S.catHG=o[3];S.catRules=o[4];S.fixCat=o[5];S.subs=o[6];S.dnCat=o[7];save()}
function cuStats(){const d90=Date.now()-90*864e5,M={};cfCats().forEach(c=>M[c]={c,n:0,n90:0,rec:0,acc:[],ico:'dot'});
  Object.entries(S.cats||{}).forEach(([b,L])=>(L||[]).forEach(c=>{const m=c&&M[c[0]];if(m){m.acc.push(b);if(m.ico=='dot'&&c[1])m.ico=c[1]}}));
  S.exp.forEach(e=>{const m=M[e.c];if(!m||isPlan(e)||isCorrE(e))return;m.n++;if(e.t>=d90)m.n90++});(S.rec||[]).forEach(r=>{const m=M[r.c];if(m)m.rec++});
  Object.values(M).forEach(m=>{m.g=catBer(m.c);m.dn=!!(S.dnCat||{})[m.c];m.expl=Object.keys(S.catHG||{}).some(q=>q.slice(q.indexOf('|')+1)==m.c)});return M}
const cuNorm=s=>String(s).toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
function cuSimilar(a,b){const x=cuNorm(a),y=cuNorm(b);if(x.length<4||y.length<4)return false;return x.includes(y)||y.includes(x)||(x.length>=6&&y.length>=6&&x.slice(0,6)==y.slice(0,6))}
function cuModel(){const M=cuStats(),sk=(CU&&CU.skip)||new Set(),L=Object.values(M).filter(m=>!CU_SPEC.test(m.c)),used=new Set(),merge=[],sub=[],ber=[];
  const del=L.filter(m=>!m.n&&!m.rec);
  const act=L.filter(m=>m.n>0&&!sk.has(m.c));
  act.forEach(a=>act.forEach(b=>{if(a===b||used.has(a.c)||used.has(b.c))return;if(a.g=='sonst'||a.g!=b.g||a.dn!=b.dn||!cuSimilar(a.c,b.c))return;const [f,t]=a.n<b.n||(a.n==b.n&&a.c.length>b.c.length)?[a,b]:[b,a];if(used.has(f.c)||used.has(t.c))return;used.add(f.c);merge.push({k:'merge',f:f.c,t:t.c})}));
  act.forEach(m=>{if(used.has(m.c)||m.g=='sonst'||m.n90>2||m.n>6||m.rec)return;const P=act.filter(p=>p!==m&&p.g==m.g&&p.dn==m.dn&&p.n>=5&&p.n>=3*m.n&&!used.has(p.c)&&p.n90>2).sort((a,b)=>b.n-a.n)[0];if(P){used.add(m.c);sub.push({k:'sub',f:m.c,t:P.c})}});
  act.forEach(m=>{if(!m.expl&&!used.has(m.c))ber.push({k:'ber',f:m.c,g:m.g})});
  const same=L.filter(m=>m.acc.length>1).length;return{M,del,merge,sub,ber,same,total:L.length}}
function cuMergeCore(from,to,asSub){let n=0;const fix=e=>{if(e.c==from){e.c=to;if(asSub&&!e.sc)e.sc=from;n++}};S.exp.forEach(fix);(S.rec||[]).forEach(fix);
  Object.keys(S.cats||{}).forEach(b=>{const L=S.cats[b]||[],hf=L.find(c=>c[0]==from);if(hf){if(L.some(c=>c[0]==to))S.cats[b]=L.filter(c=>c[0]!=from);else L[L.indexOf(hf)]=[to,hf[1]]}
    if(S.exp.some(e=>e.b==b&&e.c==to)&&!(S.cats[b]||[]).some(c=>c[0]==to))(S.cats[b]=S.cats[b]||[]).push([to,'dot'])});
  Object.keys(S.catHG||{}).forEach(q=>{if(q.slice(q.indexOf('|')+1)==from)delete S.catHG[q]});if(S.dnCat)delete S.dnCat[from];if(S.fixCat)delete S.fixCat[from];
  Object.values(S.catRules||{}).forEach(r=>{if(r&&r.c==from)r.c=to});const sb=subsAll();(sb[from]||[]).forEach(x=>subAdd(to,x));delete sb[from];if(asSub)subAdd(to,from);return n}
function cuDelete(names){names.forEach(c=>{Object.keys(S.cats||{}).forEach(b=>{S.cats[b]=(S.cats[b]||[]).filter(x=>x[0]!=c)});Object.keys(S.catHG||{}).forEach(q=>{if(q.slice(q.indexOf('|')+1)==c)delete S.catHG[q]});if(S.dnCat)delete S.dnCat[c];const sb=subsAll();delete sb[c]})}
function cuStart(){const m=cuModel(),q=[].concat(m.merge,m.sub,m.ber).slice(0,CU_N);if(!CU)CU={snap:cuSnap(),log:{merge:0,sub:0,ber:0,del:0,skip:0},skip:new Set()};if(!CU.snap)CU.snap=cuSnap();CU.q=q;CU.i=0;CU.step=q.length?'card':'done'}
function cuCur(){return CU&&CU.q&&CU.q[CU.i]}
function cuNext(){CU.i++;if(CU.i>=CU.q.length)CU.step='done';render();scrollTo(0,0)}
function cuAct(a,v){if(!CU&&a!='start'&&a!='delview')return;
  if(a=='start'){cuStart()}else if(a=='home'){CU=null}else if(a=='delview'){if(!CU)CU={snap:cuSnap(),log:{merge:0,sub:0,ber:0,del:0,skip:0},skip:new Set()};CU.step='del';CU.keep=CU.keep||new Set()}
  else if(a=='more'){cuStart();CU.snap=CU.snap}else if(a=='undo'){if(CU&&CU.snap){cuRestore(CU.snap);tell('Aufräumen zurückgenommen.')}CU=null}
  else if(a=='skip'){const c=cuCur();if(c){CU.skip.add(c.f);CU.log.skip++}return cuNext()}
  else if(a=='merge'||a=='sub'){const c=cuCur();if(!c)return;cuMergeCore(c.f,c.t,a=='sub');CU.log[a]++;save();return cuNext()}
  else if(a=='ber'){const c=cuCur();if(!c)return;const g=v||c.g,M=cuStats()[c.f];(M?M.acc:[]).forEach(b=>{S.catHG=S.catHG||{};S.catHG[b+'|'+c.f]=g});CU.log.ber++;save();return cuNext()}
  else if(a=='delgo'){const m=cuModel(),names=m.del.map(x=>x.c).filter(c=>!CU.keep.has(c)),sn=cuSnap();cuDelete(names);CU.log.del+=names.length;save();CU.step='home';render();scrollTo(0,0);return tell(`${names.length} Kategorien gelöscht.`,()=>{cuRestore(sn);if(CU)CU.log.del-=names.length;render()})}
  render();scrollTo(0,0)}
function cuIcon(c){return `<div class="ico" style="background:color-mix(in srgb,var(--blue) 14%,transparent);color:var(--blue)">${I((cuStats()[c]||{}).ico||'dot',16)}</div>`}
function cuHtml(){const m=cuModel(),st=CU&&CU.step||'home',nM=m.merge.length,nS=m.sub.length,nB=m.ber.length,nD=m.del.length,after=m.total-nD-nM-nS;
  if(st=='card'&&cuCur()){const c=cuCur(),M=m.M,f=M[c.f]||{n:0,acc:[]},prog=`${CU.i+1} von ${CU.q.length}`,pb=`<div class="hgbar" style="margin:4px 0 10px"><i style="width:${Math.round((CU.i+1)/CU.q.length*100)}%;background:var(--accent,#3d7c5f)"></i></div>`;
    const head=`<div class="sec"><div class="sh"><span>Aufräumen</span><span style="text-transform:none">Karte ${prog}</span></div>${pb}<div class="mmcard"><div class="row" style="display:flex;gap:10px;align-items:center">${cuIcon(c.f)}<div class="t"><div style="font-size:20px;font-weight:700">${esc(c.f)}</div><div class="s">${f.n} Buchung${f.n==1?'':'en'} · ${(f.acc||[]).map(b=>esc(SHORT[b]||b)).join(', ')||'–'} · ${esc((hgI(f.g)||[])[1]||'')}</div></div></div></div>`;
    if(c.k=='ber'){const hg=hgAll();return head+`<div class="mmcard"><div class="note">Zu welchem Bereich gehört „${esc(c.f)}“?</div><div class="cell plain"><select id="cuBg" style="width:100%">${hg.map(h=>`<option value="${h[0]}" ${h[0]==c.g?'selected':''}>${esc(h[1])}</option>`).join('')}</select></div></div><div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:10px 0"><button class="btn" data-cu="ber">Bereich übernehmen</button><button class="btn soft" data-cu="skip">Lassen</button></div></div>`}
    const T=M[c.t]||{n:0},names=Object.values(M).filter(x=>x.c!=c.f&&!CU_SPEC.test(x.c)).map(x=>x.c);
    return head+`<div class="note" style="padding:8px 4px">Vorschlag: gehört zu <b>${esc(c.t)}</b> (${T.n} Buchungen, gleicher Bereich)</div><div class="cell plain"><label for="cuTo">Ziel</label><select id="cuTo" style="margin-left:auto">${names.map(n=>`<option ${n==c.t?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
    <div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:10px 0"><button class="btn${c.k=='sub'?'':' soft'}" data-cu="sub">Als Unterkategorie: ${esc(c.t)} › ${esc(c.f)}</button><button class="btn${c.k=='merge'?'':' soft'}" data-cu="merge">Mit „${esc(c.t)}“ zusammenführen</button><button class="btn soft" data-cu="skip" style="background:none;color:var(--muted)">Lassen</button></div><div class="note">Buchungen wechseln die Kategorie, Konto, Betrag und Datum bleiben. Am Ende kannst du alles rückgängig machen.</div></div>`}
  if(st=='del'){const keep=CU.keep||new Set(),n=m.del.filter(x=>!keep.has(x.c)).length;return `<div class="sec"><div class="sh"><span>Ungenutzt</span><span style="text-transform:none">${nD} Kategorien ohne Buchungen</span></div><div class="group">${m.del.map(x=>`<label class="cell plain"><input type="checkbox" data-cudel="${esc(x.c)}" ${keep.has(x.c)?'':'checked'}><div class="t"><div>${esc(x.c)}</div><div class="s">${x.acc.map(b=>esc(SHORT[b]||b)).join(', ')} · nie benutzt</div></div></label>`).join('')||'<div class="empty">Nichts Ungenutztes.</div>'}</div><div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:10px 0"><button class="btn" data-cu="delgo" ${n?'':'disabled'}>${n} löschen</button><button class="btn soft" data-cu="home">Zurück</button></div></div>`}
  if(st=='done'){const g=CU.log;return `<div class="sec"><div class="sh">Fertig</div><div class="mmcard"><div class="big" style="font-size:22px;font-weight:700">${g.merge} zusammengeführt · ${g.sub} als Unterkategorie</div><div class="note">${g.ber} Bereiche zugeordnet · ${g.del} gelöscht · ${g.skip} gelassen<br>Kategorien jetzt: ${m.total}</div></div><div class="ccact" style="display:flex;flex-direction:column;gap:8px;margin:10px 0">${nM+nS+nB>0?`<button class="btn" data-cu="more">Nächste ${Math.min(CU_N,nM+nS+nB)} Karten</button>`:''}<button class="btn soft" data-cu="undo">Alles rückgängig</button><button class="btn soft" data-cu="home" style="background:none;color:var(--muted)">Fertig</button></div></div>`}
  return `<div class="sec"><div class="sh"><span>Übersicht</span><span style="text-transform:none">${m.total} Kategorien${after<m.total?' · nach dem Aufräumen '+after:''}</span></div><div class="group">
   <button class="cell" data-cu="delview" ${nD?'':'disabled'}><div class="t"><div>Ungenutzt löschen</div><div class="s">0 Buchungen, nie benutzt · sicher</div></div><div class="v">${nD}</div></button>
   <div class="cell plain"><div class="t"><div>Zusammenführen</div><div class="s">klar ähnlich, gleicher Bereich</div></div><div class="v">${nM}</div></div>
   <div class="cell plain"><div class="t"><div>Als Unterkategorie</div><div class="s">selten genutzt, passende Kategorie gefunden</div></div><div class="v">${nS}</div></div>
   <div class="cell plain"><div class="t"><div>Bereich fehlt</div><div class="s">ohne feste Zuordnung</div></div><div class="v">${nB}</div></div>
   <div class="cell plain"><div class="t"><div>Gleiche Namen in mehreren Konten</div><div class="s">zählen schon zusammen, nichts zu tun</div></div><div class="v">${m.same}</div></div></div>
   <div class="ccact" style="margin:10px 0"><button class="btn" data-cu="start" ${nM+nS+nB?'':'disabled'}>Los geht’s · ${CU_N} pro Durchgang</button></div><div class="note">Es passiert nichts ohne dein Tippen. Danach kannst du den ganzen Durchgang rückgängig machen.</div></div>`}
function cuBind(all){all('[data-cu]',b=>{if(!b.disabled)cuAct(b.dataset.cu,b.dataset.cu=='ber'&&$('cuBg')?$('cuBg').value:undefined)});
  const to=$('cuTo');if(to)to.onchange=()=>{const c=cuCur();if(c){c.t=to.value;render()}};
  document.querySelectorAll('[data-cudel]').forEach(i=>i.onchange=()=>{CU.keep=CU.keep||new Set();if(i.checked)CU.keep.delete(i.dataset.cudel);else CU.keep.add(i.dataset.cudel);render()})}
