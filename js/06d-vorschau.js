/* ---------- v702: Jahresvorschau größerer Ausgaben (Planen › Zukunft › Ausblick, darunter) ----------
   Konsum je Kategorie: Schnitt der Vorjahre (App + MoneyControl-Archiv), Verbrauch dieses Jahr, Saison je Monat und Topf-Vorschlag.
   Nur Auswertung und Vorschlag: bucht nichts, weist nichts zu, fließt nicht in Ausblick oder Budgets (Feste Entscheidungen 3, 4, 14). */
let vsY=0;/* 0 = dieses Jahr, 1 = nächstes Jahr */
const VS_MIN=50,VS_AVG=150,VS_NO=/fix|versicher|abo|miete|steuer|gehalt|spar|umbuch|darlehen|kredit|rate\b/i;
function vsRows(){const out=[],h=histT();
  (S.exp||[]).forEach(e=>{const c=cls(e);if(c.aus&&!c.plan&&!c.rid&&!c.rf&&e.t>=h)out.push(e)});
  if(typeof archIn=='function'&&ARCH)archIn(0,h).forEach(e=>{if(cls(e).aus&&!e.rid)out.push(e)});
  return out.filter(e=>e.a>=VS_MIN&&e.c&&!VS_NO.test(e.c))}
function vsModel(){const Y=new Date().getFullYear(),rows=vsRows();if(!rows.length)return null;
  const y0=Math.min(...rows.map(e=>new Date(e.t).getFullYear())),yB=vsY?Y:Y-1,from=Math.max(Y-3+vsY,y0),ys=[];for(let y=from;y<=yB;y++)ys.push(y);
  if(!ys.length)return null;
  const G={};rows.forEach(e=>{const y=new Date(e.t).getFullYear(),m=new Date(e.t).getMonth(),g=G[e.c]=G[e.c]||{c:e.c,y:{},m:Array(12).fill(0),ms:new Set(),now:0};
    if(ys.includes(y)){g.y[y]=(g.y[y]||0)+e.a;g.m[m]+=e.a;g.ms.add(m)}if(y==Y&&!vsY)g.now+=e.a});
  const goals=(S.goals||[]).filter(g=>!g.done&&!g.dropped),za=typeof zielAcc=='function'?zielAcc():null,sa=typeof sinkAcc=='function'?sinkAcc():null,gn=typeof GN=='function'?GN():null,n=ys.length;
  const L=Object.values(G).map(g=>{const sum=Object.values(g.y).reduce((s,v)=>s+v,0),avg=sum/n,
      gl=goals.find(x=>{const a=String(x.n||'').toLowerCase(),b=g.c.toLowerCase();return a&&(a.includes(b)||b.includes(a))}),
      pot=gl&&za?{p:za,why:'Sparziel „'+gl.n+'“'}:avg>=300&&g.ms.size<=4*n&&sa?{p:sa,why:'groß und unregelmäßig'}:{p:gn||sa||'',why:'klein genug für den Monat'};
    return{c:g.c,avg,now:g.now,y:g.y,m:g.m.map(v=>v/n),ms:[...g.ms].sort((a,b)=>a-b),pot,rate:avg/12}}).filter(g=>g.avg>=VS_AVG).sort((a,b)=>b.avg-a.avg);
  if(!L.length)return null;
  const mo=Array(12).fill(0);L.forEach(g=>g.m.forEach((v,i)=>mo[i]+=v));
  return{Y,ys,n,L,mo,tot:L.reduce((s,g)=>s+g.avg,0),now:L.reduce((s,g)=>s+g.now,0)}}
const VS_MN=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function vsHtml(){const M=vsModel(),Y=new Date().getFullYear(),
    sw=`<div class="seg" id="vsSeg" style="margin:0 0 8px"><button class="${vsY?'':'on'}" data-vsy="0">${Y}</button><button class="${vsY?'on':''}" data-vsy="1">${Y+1}</button></div>`;
  if(!M)return `<div class="sec"><div class="sh">Größere Ausgaben ${Y+vsY}</div>${sw}<div class="tip">Noch zu wenig Vorjahre für eine Vorschau. Ab einem vollen Vorjahr mit Käufen ab ${VS_MIN} € erscheint sie hier.</div></div>`;
  const mx=Math.max(...M.mo,1),top=M.mo.indexOf(Math.max(...M.mo)),cm=new Date().getMonth(),yr=M.ys.length>1?M.ys[0]+'–'+M.ys[M.ys.length-1]:String(M.ys[0]);
  return `<div class="sec"><div class="sh"><span>Größere Ausgaben ${Y+vsY}</span><span class="a-s">Ø ${yr}</span></div>${sw}
   <div class="mmcard" style="padding:12px 14px"><div class="a-s">Erwartbar</div><div class="a-big" style="font-size:28px">${eur0(M.tot)}</div>
    <div class="a-s">${vsY?'Ø '+eur0(M.tot/12)+' pro Monat · stärkster Monat '+VS_MN[top]:'Bisher '+eur0(M.now)+' ('+Math.round(M.now/M.tot*100)+' %) · Ø '+eur0(M.tot/12)+' pro Monat · stärkster Monat '+VS_MN[top]}</div></div>
   <div class="sh" style="margin-top:10px">Pro Kategorie</div><div class="mmcard">${M.L.map(g=>{const q=vsY?0:g.now/g.avg;return `<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>${esc(g.c)}</span><span class="a-s">${vsY?'':eur0(g.now)+' von '}Ø ${eur0(g.avg)}</span><b></b></div>
     ${vsY?'':`<div class="vsb ${q>1?'over':''}"><i style="width:${Math.min(100,Math.round(q*100))}%"></i></div>`}
     <div class="a-s">${g.ms.map(i=>VS_MN[i]).join(', ')}${vsY?'':' · '+Math.round(q*100)+' %'} · ${Object.keys(g.y).map(y=>y+': '+eur0(g.y[y])).join(' · ')}</div>
     <div class="vsp">→ ${esc(SHORT[g.pot.p]||g.pot.p)} <span class="a-s">${esc(g.pot.why)} · ${eur0(g.rate)}/Monat</span></div></div>`}).join('')}</div>
   <div class="note">Der Topf ist nur ein Vorschlag aus Höhe und Rhythmus (Sparziel vorhanden: Ziele, groß und unregelmäßig: ${esc(typeof sinkAcc=='function'&&sinkAcc()||'Sinking Funds')}, klein: ${esc(typeof GN=='function'?GN():'Gönn dir')}). Es wird nichts gebucht oder zugewiesen und nichts in den Ausblick eingerechnet.</div>
   <div class="sh" style="margin-top:10px">Wann es anfällt</div><div class="mmcard" style="padding:12px 14px"><div class="vsm">${M.mo.map((v,i)=>`<div class="${!vsY&&i==cm?'n':''}" title="${VS_MN[i]} ${eur0(v)}" style="height:${Math.max(3,Math.round(v/mx*100))}%"></div>`).join('')}</div><div class="vsl">${VS_MN.map(m=>`<span>${m[0]}</span>`).join('')}</div>
    <div class="a-s" style="margin-top:6px">Spitze: <b>${VS_MN[top]}</b> mit ca. ${eur0(M.mo[top])}. Käufe ab ${VS_MIN} €, ohne Fixkosten und Wiederkehrende.</div></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vsy]');if(!b)return;vsY=+b.dataset.vsy;render()});
