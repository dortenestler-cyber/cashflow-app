/* ---------- v702: Jahresvorschau größerer Ausgaben (Planen › Zukunft › Ausblick, darunter) ----------
   Konsum je Kategorie: typisches Jahr (Median der Vorjahre, ohne Einzelposten ≥ 2.000 € und ohne „Ohne Kategorie“) (App + MoneyControl-Archiv), Verbrauch dieses Jahr, Saison je Monat und Topf-Vorschlag.
   Nur Auswertung und Vorschlag: bucht nichts, weist nichts zu, fließt nicht in Ausblick oder Budgets (Feste Entscheidungen 3, 4, 14). */
let vsY=0,vsMore=0;/* 0 = dieses Jahr, 1 = nächstes Jahr */
const VS_MIN=50,VS_AVG=150,VS_ONE=2000,VS_NC=/^\s*(ohne kategorie|keine kategorie|unkategorisiert)\s*$/i,VS_NO=/fix|versicher|abo|miete|steuer|gehalt|spar|umbuch|darlehen|kredit|rate\b/i;
function vsRows(){const out=[],h=histT();
  (S.exp||[]).forEach(e=>{const c=cls(e);if(c.aus&&!c.plan&&!c.rid&&!c.rf&&e.t>=h)out.push(e)});
  if(typeof archIn=='function'&&ARCH)archIn(0,h).forEach(e=>{if(cls(e).aus&&!e.rid)out.push(e)});
  return out.filter(e=>e.a>=VS_MIN&&!(e.c&&VS_NO.test(e.c)))}
const vsMed=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):0};
function vsModel(){const Y=new Date().getFullYear(),rows=vsRows();if(!rows.length)return null;
  const y0=Math.min(...rows.map(e=>new Date(e.t).getFullYear())),yB=vsY?Y:Y-1,from=Math.max(Y-3+vsY,y0),ys=[];for(let y=from;y<=yB;y++)ys.push(y);
  if(!ys.length)return null;
  const G={},one=[],unc={n:0,sum:0};
  rows.forEach(e=>{const d=new Date(e.t),y=d.getFullYear(),m=d.getMonth(),inY=ys.includes(y)||(y==Y&&!vsY);if(!inY)return;
    if(!e.c||VS_NC.test(e.c)){unc.n++;unc.sum+=e.a;return}
    if(e.a>=VS_ONE){one.push({c:e.c,y,a:e.a});return}
    const g=G[e.c]=G[e.c]||{c:e.c,y:{},m:Array(12).fill(0),now:0};
    if(ys.includes(y)){g.y[y]=(g.y[y]||0)+e.a;g.m[m]+=e.a}if(y==Y&&!vsY)g.now+=e.a});
  const goals=(S.goals||[]).filter(g=>!g.done&&!g.dropped),za=typeof zielAcc=='function'?zielAcc():null,sa=typeof sinkAcc=='function'?sinkAcc():null,gn=typeof GN=='function'?GN():null,n=ys.length;
  const L=Object.values(G).map(g=>{const typ=vsMed(ys.map(y=>g.y[y]||0)),m=g.m.map(v=>v/n),tot=m.reduce((s,v)=>s+v,0),
      ix=m.map((v,i)=>i).sort((a,b)=>m[b]-m[a]).slice(0,3),conc=tot>0&&ix.reduce((s,i)=>s+m[i],0)/tot>=.5,ms=conc?ix.filter(i=>m[i]>0).sort((a,b)=>a-b):[],
      gl=goals.find(x=>{const a=String(x.n||'').toLowerCase(),b=g.c.toLowerCase();return a&&(a.includes(b)||b.includes(a))}),
      pot=gl&&za?{p:za,why:gl.n}:typ>=300&&conc&&sa?{p:sa,why:''}:{p:gn||sa||'',why:''};
    return{c:g.c,typ,now:g.now,y:g.y,m,ms,conc,pot,rate:typ/12}}).filter(g=>g.typ>=VS_AVG).sort((a,b)=>b.typ-a.typ);
  if(!L.length)return null;
  const mo=Array(12).fill(0);L.forEach(g=>g.m.forEach((v,i)=>mo[i]+=v));
  const P={};L.forEach(g=>{const k=g.pot.p,p=P[k]=P[k]||{p:k,rate:0,c:[]};p.rate+=g.rate;p.c.push(g.c+(g.pot.why?' („'+g.pot.why+'“)':''))});
  return{Y,ys,n,L,mo,unc,one,pots:Object.values(P),tot:L.reduce((s,g)=>s+g.typ,0),now:L.reduce((s,g)=>s+g.now,0),open:L.reduce((s,g)=>s+Math.max(g.typ-g.now,0),0)}}
const VS_MN=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function vsHtml(){const M=vsModel(),Y=new Date().getFullYear(),
    sw=`<div class="seg" id="vsSeg" style="margin:0 0 8px"><button class="${vsY?'':'on'}" data-vsy="0">${Y}</button><button class="${vsY?'on':''}" data-vsy="1">${Y+1}</button></div>`;
  if(!M)return `<div class="sec"><div class="sh">Größere Ausgaben ${Y+vsY}</div>${sw}<div class="tip">Noch zu wenig Vorjahre für eine Vorschau. Ab einem vollen Vorjahr mit Käufen ab ${VS_MIN} € erscheint sie hier.</div></div>`;
  const mx=Math.max(...M.mo,1),srt=M.mo.map((v,i)=>i).sort((a,b)=>M.mo[b]-M.mo[a]),top=srt[0],cm=new Date().getMonth(),yr=M.ys.length>1?M.ys[0]+'–'+M.ys[M.ys.length-1]:String(M.ys[0]),
    sch=srt.slice(0,2).sort((a,b)=>a-b),schP=Math.round(sch.reduce((s,i)=>s+M.mo[i],0)/Math.max(1,M.mo.reduce((s,v)=>s+v,0))*100),
    ys2=g=>{const Ys=M.ys.concat(vsY?[]:[M.Y]),v=Ys.map(y=>y==M.Y&&!vsY?g.now:g.y[y]||0),m=Math.max(...v,1);return `<div class="vsy">${Ys.map((y,i)=>`<div title="${y}: ${eur0(v[i])}"><i class="${y==M.Y&&!vsY?'n':''}" style="height:${Math.max(2,Math.round(v[i]/m*34))}px"></i>${String(y).slice(2)}</div>`).join('')}</div>`},
    vis=vsMore?M.L:M.L.slice(0,3);
  return `<div class="sec"><div class="sh"><span>Größere Ausgaben ${Y+vsY}</span><span class="a-s">typisch nach ${yr}</span></div>${sw}
   <div class="vst"><div class="kpi">Erwartet ${Y+vsY}<b>${eur0(M.tot)}</b><span>typisch, ohne Einmaliges</span></div>${vsY?`<div class="kpi">Pro Monat<b>${eur0(M.tot/12)}</b><span>im Schnitt</span></div>`:`<div class="kpi">Schon verbraucht<b>${eur0(M.now)}</b><span>${Math.round(M.now/Math.max(M.tot,1)*100)} % · noch ${eur0(M.open)} offen</span></div>`}<div class="kpi">Schwerpunkt<b>${sch.map(i=>VS_MN[i]).join(', ')}</b><span>${schP} % des Jahres</span></div></div>
   <div class="sh" style="margin-top:10px"><span>Pro Kategorie</span><span class="a-s">Säulen: ${M.ys.map(y=>String(y).slice(2)).join(' · ')}${vsY?'':' · '+String(M.Y).slice(2)}</span></div><div class="mmcard">${vis.map(g=>{const q=g.now/g.typ;return `<div class="vsr"><div class="vsl1"><div class="vsn">${esc(g.c)}<span class="a-s"> typisch ${eur0(g.typ)}</span></div>
     ${vsY?'':`<div class="vsb ${q>1?'over':''}"><i style="width:${Math.min(100,Math.round(q*100))}%"></i></div>`}
     <div class="a-s">${vsY?'':eur0(g.now)+' verbraucht'+(q>1?' ('+Math.round(q*100)+' %)':'')+' · '}${g.conc&&g.ms.length?'Schwerpunkt '+g.ms.map(i=>VS_MN[i]).join(', '):'verteilt übers Jahr'}</div>
     <span class="vsp">${esc(SHORT[g.pot.p]||g.pot.p)} · ${eur0(g.rate)}/Monat</span></div>${ys2(g)}</div>`}).join('')}
    ${M.L.length>3?`<div class="vsmore" data-vsmore="1">${vsMore?'Weniger anzeigen ▴':'Weitere '+(M.L.length-3)+' Kategorien anzeigen ▾'}</div>`:''}</div>
   <div class="note">Balken: Verbrauch dieses Jahr. Typisch ist der mittlere Jahreswert der Vorjahre ohne Einzelposten ab ${eur0(VS_ONE)}. Monate nennt die Vorschau nur, wenn mindestens die Hälfte in höchstens drei Monaten anfällt.</div>
   ${M.one.length||M.unc.n?`<div class="sh" style="margin-top:10px">Nicht eingerechnet</div><div class="mmcard">${M.one.length?`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>Einmalige Spitzen</span><span></span><b>${M.one.length} Posten</b></div><div class="a-s">${M.one.sort((a,b)=>b.a-a.a).slice(0,4).map(o=>esc(o.c)+' '+o.y+': '+eur0(o.a)).join(' · ')}</div></div>`:''}${M.unc.n?`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>Ohne Kategorie</span><span></span><b>${eur0(M.unc.sum)}</b></div><div class="a-s">${M.unc.n} Buchungen ohne Kategorie, in Buchungen zuordnen</div></div>`:''}</div>`:''}
   <div class="sh" style="margin-top:10px"><span>Wohin zurücklegen</span><span class="a-s">Vorschlag, nichts wird gebucht</span></div><div class="mmcard">${M.pots.map(p=>`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>${esc(SHORT[p.p]||p.p)}</span><span></span><b>${eur0(p.rate)}/Monat</b></div><div class="a-s">${p.c.map(esc).join(', ')}</div></div>`).join('')}</div>
   <div class="sh" style="margin-top:10px"><span>Wann es anfällt</span><span class="a-s">typisches Jahr</span></div><div class="mmcard" style="padding:12px 14px 8px"><div class="vsm">${M.mo.map((v,i)=>`<div class="${i==top?'n':''}" title="${VS_MN[i]} ${eur0(v)}" style="height:${Math.max(3,Math.round(v/mx*100))}%"></div>`).join('')}</div><div class="vsl">${VS_MN.map(m=>`<span>${m}</span>`).join('')}</div></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vsy]');if(b){vsY=+b.dataset.vsy;render();return}if(e.target.closest&&e.target.closest('[data-vsmore]')){vsMore=vsMore?0:1;render()}});
