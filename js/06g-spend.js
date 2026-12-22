/* v729: eine Quelle für Ausgaben nach Bereich › Kategorie (Etappe 1 der Vereinheitlichung).
   spendRows(s,e,o) liefert die echten Ausgaben eines Zeitraums, spendBy gruppiert sie.
   Optionen o: accs (Liste der Konten, sonst alle), kind ('Alle'|'Einmalig'|'Wiederkehrend'),
   dn ('Privat' Standard | 'Dienstlich' | 'Alle'), net (Rückzahlungen abziehen), arch (Archiv aus MoneyControl mitnehmen).
   Filter immer: nicht geplant, keine Korrektur/Kontoabgleich, nicht virtuell, Tabu- und Vermögenskonten raus. */
/* v754: dienstlich (Erstattung durch den Arbeitgeber, Durchlaufposten): je Kategorie (S.dnCat[Name]) oder je Buchung (e.dn 'd'/'p'); Standard in allen Auswertungen = nur Privat */
const isDN=e=>!!e&&(e.dn=='d'||(e.dn!='p'&&!!(S.dnCat||{})[e.c]));
function spendRows(s,e,o){o=o||{};const A=o.accs?new Set(o.accs):null,h=histT(),VA=new Set(vaultAccs());
  let L=RX().filter(x=>x.t>=s&&x.t<e&&x.t>=h);if(o.arch){try{L=L.concat(archIn(s,e))}catch(x){}}
  const out=[];L.forEach(x=>{if(x.type!='out'||isPlan(x)||isCorrE(x)||x.virt)return;{const dn=isDN(x),m=o.dn||'Privat';if(m=='Privat'&&dn||m=='Dienstlich'&&!dn)return}if(!x.arch){if(isTabu(x.b)||VA.has(x.b)||(A&&!A.has(x.b)))return;if(o.kind&&!kOk(x,o.kind))return}
    let a=x.a;if(o.net)a=Math.max(0,a-S.exp.reduce((t,y)=>t+(y.rfOf==x.id?y.a:0),0));
    out.push({e:x,a,b:x.b,c:x.c||(x.arch?'Ohne Kategorie':'Sonstiges'),g:catBer(x.c,x.arch?'':x.b),arch:!!x.arch})});return out}
/* v760: Summe der Ausgaben im Zeitraum, die spendRows ausläßt (dienstlich, Tabu, Vermögenskonten). Erklärt, warum Rückblick/Bericht weniger zeigen als die Buchungsliste. */
function spendExcl(s,e){const VA=new Set(vaultAccs());let v=0;RX().concat((()=>{try{return archIn(s,e)}catch(x){return[]}})()).forEach(x=>{if(x.type!='out'||x.t<s||x.t>=e||isPlan(x)||isCorrE(x)||x.virt)return;if(isDN(x)||isTabu(x.b)||VA.has(x.b))v+=x.a});return Math.round(v*100)/100}
function spendBy(s,e,o){const R=spendRows(s,e,o),G={},tot={v:0,n:0};
  R.forEach(r=>{const g=G[r.g]||(G[r.g]={v:0,n:0,c:{}}),c=g.c[r.c]||(g.c[r.c]={v:0,n:0,L:[]});g.v+=r.a;g.n++;c.v+=r.a;c.n++;c.L.push(r.e);tot.v+=r.a;tot.n++});return{tot:tot.v,n:tot.n,g:G,rows:R}}

/* v749 Etappe 2: ein Bereich je Kategoriename. Gleichnamige Kategorien aus verschiedenen Konten zählen zusammen.
   Vorrang: Zuordnung des angegebenen Kontos, sonst die erste ausdrückliche Zuordnung eines Kontos mit diesem Namen (alphabetisch), sonst Schätzung (hgOf). S.catHG bleibt unverändert. */
function catBer(c,b){const H=S.catHG||{};if(b){const k=H[b+'|'+c];if(k&&hgI(k))return k}
  const ks=Object.keys(H).filter(q=>q.slice(q.indexOf('|')+1)==c).sort();for(const q of ks)if(hgI(H[q]))return H[q];return hgOf(b||'',c)}
/* v749 Etappe 3: eine Auswertungsseite. Zeitraum (Monat, 12 Monate, Jahr, Alles) × Ebene (Bereich, Kategorie, Konto, Händler). */
let ovZ='Monat',ovE='Bereich',ovX='',ovA='Privat';
function ovRange(){const P=period(off);if(ovZ=='Monat')return{s:P.s.getTime(),e:P.e.getTime(),mo:1,lab:P.label};
  if(ovZ=='12 Monate'){const a=period(off-11);return{s:a.s.getTime(),e:P.e.getTime(),mo:12,lab:a.label.split(' ')[0]+' '+a.m.getFullYear()+' – '+P.label}}
  if(ovZ=='Jahr'){const y=P.m.getFullYear();return{s:new Date(y,0,1).getTime(),e:new Date(y+1,0,1).getTime(),mo:12,lab:String(y)}}
  let s=0;try{if(ARCH&&ARCH.rows.length)s=Math.min(...ARCH.rows.map(r=>r.t))}catch(x){}if(!s)s=Math.max(histT(),dataStart());const mo=Math.max(1,Math.round((P.e.getTime()-s)/(30.44*864e5)));return{s,e:P.e.getTime(),mo,lab:new Date(s).getFullYear()+' – '+P.m.getFullYear()}}
function ovKeys(r,E){const sc=r.e.sc?' › '+r.e.sc:'';if(E=='Bereich')return[r.g,r.c+sc];if(E=='Kategorie')return[r.c,r.e.sc||(r.arch?'Archiv-Konto':r.b)];if(E=='Konto')return[r.arch?'Archiv-Konto':r.b,r.c+sc];const n=String(r.e.n||'').trim()||r.c;return[n,r.c]}
function ovHtml(){const R=ovRange(),Q=spendRows(R.s,R.e,{net:true,arch:true,dn:ovA}),M={};let tot=0;
  Q.forEach(r=>{const[k,sk]=ovKeys(r,ovE),m=M[k]||(M[k]={v:0,a:0,n:0,g:r.g,S:{}});m.v+=r.a;m.n++;if(r.arch)m.a+=r.a;m.S[sk]=(m.S[sk]||0)+r.a;tot+=r.a});
  const L=Object.entries(M).sort((a,b)=>b[1].v-a[1].v),mx=L.length?L[0][1].v:1,hg=g=>hgI(g)||['','','dot','#9CA3AF'],lab=k=>ovE=='Bereich'?hg(k)[1]||k:k,col=(k,m)=>ovE=='Bereich'?hg(k)[3]:ovE=='Konto'?(COL[k]||'var(--blue)'):ovE=='Kategorie'?hg(m.g)[3]:'var(--blue)';
  const prevR=(()=>{const d=R.e-R.s;return spendBy(R.s-d,R.s,{net:true,arch:true,dn:ovA}).tot})(),dl=ovZ=='Alles'||!prevR?'':(tot>=prevR?'+':'−')+Math.abs(Math.round((tot/prevR-1)*100))+' % zur Vorperiode';
  const seg=(id,arr,cur)=>`<div class="seg" id="${id}">${arr.map(v=>`<button class="${cur==v?'on':''}" data-v="${v}">${v}</button>`).join('')}</div>`,aT=Q.filter(r=>r.arch).reduce((s,r)=>s+r.a,0);
  return `${seg('ovZ',['Monat','12 Monate','Jahr','Alles'],ovZ)}${seg('ovE',['Bereich','Kategorie','Konto','Händler'],ovE)}${(S.dnCat&&Object.keys(S.dnCat).length)||S.exp.some(e=>e.dn)?seg('ovA',['Privat','Dienstlich','Alle'],ovA):''}
  <div class="sec"><div class="sh">Ausgaben ${esc(R.lab)}</div><div class="mmcard"><div class="big" style="font-size:28px;font-weight:700">${eur0(tot)}</div><div class="note" style="padding:2px 0 6px">Ø ${eur0(tot/R.mo)} pro Monat${dl?' · '+dl:''}${aT>0?` · davon Archiv ${eur0(aT)}`:''}</div></div></div>
  <div class="sec"><div class="group">${L.length?L.slice(0,ovE=='Händler'?30:99).map(([k,m])=>{const c=col(k,m),open=ovX==ovE+'|'+k,S=Object.entries(m.S).sort((a,b)=>b[1]-a[1]);
    return `<button class="cell" data-ovx="${esc(k)}"><div class="ico" style="background:color-mix(in srgb,${c} 18%,transparent);color:${c}">${I(ovE=='Bereich'?hg(k)[2]:'dot',16)}</div><div class="t"><div>${esc(lab(k))} <span class="hgn">${m.n}</span></div><div class="hgbar${m.a>0?' two':''}"><i style="width:${((m.v-m.a)/mx*100).toFixed(1)}%;background:${c}"></i>${m.a>0?`<i class="hat" style="width:${(m.a/mx*100).toFixed(1)}%;background-color:${c}"></i>`:''}</div></div><div class="v">${eur0(m.v)}<div class="s">${tot?Math.round(m.v/tot*100):0} %${m.a>0?' · Archiv '+eur0(m.a):''}</div></div></button>${open?`<div class="mmcard">${S.map(([s,v])=>`<div class="srow"><div class="srow-h"><span>${esc(s)}</span><span></span><b>${eur0(v)}</b></div></div>`).join('')}</div>`:''}`}).join(''):'<div class="empty">Keine Ausgaben in diesem Zeitraum.</div>'}</div>${(()=>{const A=Q.filter(r=>r.arch&&r.c=='Ohne Kategorie');if(!A.length)return '';const v=A.reduce((s,r)=>s+r.a,0);return `<button class="cell" id="ovArch" style="margin-top:8px"><div class="t"><div>Ohne Kategorie (Archiv)</div><div class="s">${A.length} alte Buchungen · ${eur0(v)} · schraffiert = Archiv</div></div><div class="v">zuordnen ›</div></button>`})()}${noteOnce('ovInfo','Eine Seite für alle Auswertungen: oben Zeitraum, darunter die Ebene. Rückzahlungen sind abgezogen, das Archiv ist enthalten, Kontoabgleich und Geplantes zählen nie. Dienstliches (Einstellungen › Kategorien › Dienstl.) steht nur unter „Dienstlich“ und „Alle“.')}</div>`}
/* v752: Kurven aus den bisherigen Reitern „Monat“ und „12 Monate“ leben jetzt in der Übersicht (Abschnitte werden aus deren Ansicht übernommen, Reiter entfallen) */
let ovInnerF=false;
function ovInner(m,keep){const sv=repV;ovInnerF=true;repV=m;let h='';try{h=viewRep()}finally{repV=sv;ovInnerF=false}
  return h.split('<div class="sec"').slice(1).map(x=>'<div class="sec"'+x).filter(x=>{const m2=/<div class="sh">(?:<span>)?([^<]*)/.exec(x);return m2&&keep.test(m2[1].trim())}).join('')}
function ovBars(R){const ms=[];if(ovZ=='Jahr'){for(let m=0;m<12;m++)ms.push([new Date(R.s).getFullYear(),m])}else{let d=new Date(R.s);d=new Date(d.getFullYear(),d.getMonth(),1);while(d.getTime()<R.e){ms.push([d.getFullYear(),d.getMonth()]);d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
  const yr=ms.length>24,B=[];if(yr){[...new Set(ms.map(x=>x[0]))].forEach(y=>B.push({l:String(y),a:new Date(y,0,1).getTime(),b:new Date(y+1,0,1).getTime()}))}else ms.forEach(([y,m])=>B.push({l:new Date(y,m,1).toLocaleDateString('de-DE',{month:'narrow'}),ll:new Date(y,m,1).toLocaleDateString('de-DE',{month:'long',year:'numeric'}),a:new Date(y,m,1).getTime(),b:new Date(y,m+1,1).getTime()}));
  const v=B.map(x=>x.a>Date.now()?0:spendBy(Math.max(x.a,R.s),Math.min(x.b,R.e),{net:true,arch:true}).tot);if(!v.some(x=>x>0))return '';
  return `<div class="sec"><div class="sh">Ausgaben ${yr?'je Jahr':'je Monat'}</div><div class="chartbox">${barChart({vals:v,col:'var(--blue)',flat:true,h:150,tipLab:i=>B[i].ll||B[i].l,tipName:'Ausgaben',labels:B.map((x,i)=>({i,t:x.l}))})}</div></div>`}
/* v775: Bezug (Urlaub, Event …): Gesamtsumme je Bezug über alle Monate, netto (Rückzahlungen abgezogen), Antippen zeigt die Buchungen */
let ovBz='';
function bzList(){const M={};spendRows(0,8.64e15,{net:true,dn:ovA}).forEach(r=>{const k=(r.e.bz||'').trim();if(!k)return;const m=M[k]||(M[k]={n:k,v:0,L:[]});m.v+=r.a;m.L.push(r)});return Object.values(M).sort((a,b)=>b.v-a.v)}
/* v776: Bezug als Karten (Kopf mit Motiv, Summe, Balken nach Bereich); Antippen klappt Buchungen auf */
const BZSVG={reise:'<path d="M250 84c4-26 2-44-6-58M244 28c-16-14-30-14-42-8M244 28c12-14 28-16 40-8M244 30c-14 2-24 12-26 22M244 30c14 2 24 12 28 24" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M300 34l40-14-6 12 14 4-48 6z" fill="currentColor"/>',feier:'<g transform="translate(-70 0)"><rect x="270" y="42" width="44" height="40" rx="6" fill="currentColor"/><path d="M270 50h44M292 42v40" stroke="var(--card)" stroke-width="4"/><path d="M292 42c-12-18-26-2-8 0M292 42c12-18 26-2 8 0" stroke="currentColor" stroke-width="4" fill="none"/></g>'};
function bzHtml(){try{const L=bzList();if(!L.length)return '';const d=t=>new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'});
  return `<div class="sec"><div class="sh">Nach Bezug</div>${L.map(m=>{const open=ovBz==m.n,ts=m.L.map(r=>r.e.t),G={};m.L.forEach(r=>G[r.g]=(G[r.g]||0)+r.a);const gs=Object.entries(G).sort((a,b)=>b[1]-a[1]),gc=g=>(hgI(g)||['','','','#9CA3AF'])[3],gl=g=>(hgI(g)||['',g])[1]||g;
    const mo=m.L.some(r=>r.c=='Reisen'||r.g=='reisen')?'reise':/geburtstag|geschenk|feier|hochzeit|weihnacht/i.test(m.n)?'feier':'',col=mo=='reise'?'#0e8fd6':mo=='feier'?'#db2777':'#7c3aed',range=Math.max(...ts)-Math.min(...ts)>864e5?' – '+d(Math.max(...ts)):'';
    return `<div class="bzc"><button class="bzh" data-ovbz="${esc(m.n)}" style="color:${col};background:linear-gradient(135deg,color-mix(in srgb,currentColor 22%,var(--card)),color-mix(in srgb,currentColor 6%,var(--card)))">${mo?`<svg viewBox="0 0 360 96" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${BZSVG[mo]}</svg>`:''}<span class="bzt"><b>${esc(m.n)}</b><small>${d(Math.min(...ts))}${range} · ${m.L.length} Buchung${m.L.length>1?'en':''}</small></span><span class="bzs">${eur0(m.v)}</span></button>
    <div class="bzb"><div class="bzbar">${gs.map(([g,v])=>`<i style="width:${(v/m.v*100).toFixed(1)}%;background:${gc(g)}"></i>`).join('')}</div><div class="bzlg">${gs.map(([g,v])=>`<span><s style="background:${gc(g)}"></s>${esc(gl(g))} <b>${eur0(v)}</b></span>`).join('')}</div></div>
    ${open?`<div class="bzl">${m.L.slice().sort((x,y)=>y.e.t-x.e.t).map(r=>`<div class="srow"><div class="srow-h"><span>${d(r.e.t)} · ${esc(r.e.n||r.c)}</span><span></span><b>${eur(r.a)}</b></div></div>`).join('')}</div>`:''}</div>`}).join('')}</div>`}catch(e){cfWarn('Bezug',e);return ''}}
function ovMore(){try{if(ovZ=='Monat')return ovInner('Monat',/^(Ausgabenkurve|Pro Tag|Größte Ausgaben)/);if(ovZ=='12 Monate'){const h=ovInner('Verlauf',/^(Ausgaben, 12 Monate|Übrig am Monatsende|Sparquote|Kategorien im Trend)/);return h+VCARDS}return ovBars(ovRange())}catch(e){cfWarn('Übersicht',e);return ''}}
function viewOv(){return appbar({title:'Rückblick',big:'Bericht',month:ovZ=='Monat'||ovZ=='12 Monate',tabs:{id:'repG',cur:repGrp(repV),items:REPG.map(g=>[g[0],g[1]])}})+repSub()+ovHtml()+bzHtml()+ovMore()}

/* v755: feste Auswahl für Unterkategorien. S.subs[Kategoriename] = [Namen]; beim ersten Zugriff aus vorhandenen Buchungen gefüllt (nichts geht verloren). */
function subsAll(){if(!S.subs){const m={};(S.exp||[]).concat(S.rec||[]).forEach(e=>{if(e&&e.sc&&e.c){(m[e.c]=m[e.c]||[]);if(!m[e.c].includes(e.sc))m[e.c].push(e.sc)}});Object.values(m).forEach(L=>L.sort((a,b)=>a.localeCompare(b,'de')));S.subs=m}return S.subs}
function subList(c,extra){const L=(subsAll()[c]||[]).slice();if(extra&&!L.includes(extra))L.push(extra);return L}
function subAdd(c,n){n=String(n||'').trim();if(!c||!n)return false;const m=subsAll();m[c]=m[c]||[];if(!m[c].some(x=>x.toLowerCase()==n.toLowerCase())){m[c].push(n);m[c].sort((a,b)=>a.localeCompare(b,'de'));save()}return true}
function subDel(c,n){const m=subsAll();if(m[c]){m[c]=m[c].filter(x=>x!=n);if(!m[c].length)delete m[c];save()}}
