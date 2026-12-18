/* ---------- v702/v722: Rücklagenbedarf „Größere Ausgaben“ (Planen › Zukunft › Ausblick, darunter) ----------
   Nutzer wählt einmal, welche Kategorien „größere Ausgaben“ sind und aus welchem Topf sie kommen (S.vsCfg). Daraus: typisches Jahr je Kategorie
   (Median der Vorjahre inkl. MoneyControl-Archiv, Einzelposten ≥ 2.000 € getrennt), Soll je Monat, Zuführung (Ø der letzten 6 Monate) und Bestand-Verlauf
   des Sinking-Kontos. Nur Auswertung und Vorschlag: bucht nichts, weist nichts zu, fließt nicht in Ausblick oder Budgets (Feste Entscheidungen 3, 4, 14). */
let vsMore=0;
const VS_AVG=100,VS_ONE=2000,VS_NC=/^\s*(ohne kategorie|keine kategorie|unkategorisiert)\s*$/i,
  VS_NO=/barauslage|bargeld|ausgleich|korrektur|fix|versicher|abo|miete|steuer|gehalt|spar|umbuch|darlehen|kredit|rate\b/i,
  VS_KON=/auto|kfz|elektronik|technik|reise|urlaub|kleidung|schuhe|möbel|wohnen|geschenk|hobby|garten|fahrrad|computer/i,VS_ALLTAG=/lebensmittel|nebenkosten|restaurant|essen|caf[eé]|drogerie|tanken|kraftstoff|handy|internet|strom|gas|wasser|heizung|supermarkt|haushalt|sport/i,
  VS_GN=/kleid|schuh|hobby|sport|geschenk/i;
const VS_MN=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function vsRows(){const out=[],h=histT();
  (S.exp||[]).forEach(e=>{const c=cls(e);if(c.aus&&!c.plan&&!c.rid&&!c.rf&&e.t>=h)out.push(e)});
  if(typeof archIn=='function'&&ARCH)archIn(0,h).forEach(e=>{if(cls(e).aus&&!e.rid)out.push(e)});
  return out.filter(e=>!(e.c&&VS_NO.test(e.c)))}
const vsMed=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):0};
const vsPots=()=>{const sa=typeof sinkAcc=='function'?sinkAcc():null,gn=typeof GN=='function'?GN():null,za=typeof zielAcc=='function'?zielAcc():null;return[sa,gn,za].filter((x,i,a)=>x&&a.indexOf(x)==i)};
/* Vorbelegung nach Name (Alltag, Fixes und Laufendes aus; Konsum an). Das Konto taugt nicht: Vieles wird über Flow gebucht. Topf immer einer der vorhandenen. */
function vsDefault(c){const sa=typeof sinkAcc=='function'?sinkAcc():null,gn=typeof GN=='function'?GN():null,za=typeof zielAcc=='function'?zielAcc():null,on=VS_KON.test(c)&&!VS_ALLTAG.test(c);
  const pot=/reise|urlaub/i.test(c)?(za||sa):VS_GN.test(c)?(gn||sa):(sa||gn||za);return{on,pot:pot||''}}
function vsCfg(c){const d=vsDefault(c),u=(S.vsCfg||{})[c]||{};return{on:u.on==null?d.on:!!u.on,pot:u.pot&&vsPots().includes(u.pot)?u.pot:d.pot}}
function vsModel(){const Y=new Date().getFullYear(),rows=vsRows();if(!rows.length)return null;
  const y0=Math.min(...rows.map(e=>new Date(e.t).getFullYear())),from=Math.max(Y-3,y0),ys=[];for(let y=from;y<=Y-1;y++)ys.push(y);
  if(!ys.length)return null;
  const G={},one=[],unc={n:0,sum:0},n=ys.length;
  rows.forEach(e=>{const d=new Date(e.t),y=d.getFullYear(),m=d.getMonth();if(!ys.includes(y))return;
    if(!e.c||VS_NC.test(e.c)){unc.n++;unc.sum+=e.a;return}
    if(e.a>=VS_ONE){one.push({c:e.c,y,a:e.a});return}
    const g=G[e.c]=G[e.c]||{c:e.c,y:{},m:Array(12).fill(0)};g.y[y]=(g.y[y]||0)+e.a;g.m[m]+=e.a});
  const C=Object.values(G).map(g=>{const typ=vsMed(ys.map(y=>g.y[y]||0)),cf=vsCfg(g.c);return{c:g.c,typ,m:g.m.map(v=>v/n),on:cf.on,pot:cf.pot}}).filter(g=>g.typ>=VS_AVG).sort((a,b)=>(b.on-a.on)||b.typ-a.typ);
  if(!C.length)return null;
  const sa=typeof sinkAcc=='function'?sinkAcc():null,sel=C.filter(g=>g.on),sk=sel.filter(g=>g.pot==sa);
  /* Zuführung: echte Umbuchungen auf das Sinking-Konto, Ø der letzten 6 Monate */
  let zuf=0,bal=0,proj=[],soon=[];
  if(sa){let s=0,k=0;for(let o=-6;o<=-1;o++){const p=period(o);if(p.e.getTime()<=dataStart())continue;k++;S.exp.forEach(e=>{if(e.type=='tr'&&e.to==sa&&e.b!=sa&&!cls(e).corr&&!cls(e).plan&&inP(e,p))s+=e.a})}
    zuf=k?s/k:0;bal=sinkPot().bal;let b=bal;
    for(let o=1;o<=6;o++){const P=period(o),mi=P.m.getMonth(),ex=sk.reduce((s2,g)=>s2+g.m[mi],0);b=b+zuf-ex;proj.push({lab:VS_MN[mi],bal:b,ex})}
    for(let o=1;o<=3;o++){const P=period(o),mi=P.m.getMonth(),L=sel.filter(g=>g.m[mi]>=30).sort((a,b2)=>b2.m[mi]-a.m[mi]);soon.push({mi,lab:P.m.toLocaleDateString('de-DE',{month:'long'}),L:L.slice(0,3),sum:sel.reduce((s2,g)=>s2+g.m[mi],0)})}}
  const soll=sk.reduce((s,g)=>s+g.typ,0)/12,low=proj.reduce((m,x)=>x.bal<m.bal?x:m,proj[0]||{bal:0}),gap=low&&low.bal<0?-low.bal:0;
  return{Y,ys,n,C,sa,sk,soll,zuf,bal,proj,soon,gap,low,one,unc,tot:sel.reduce((s,g)=>s+g.typ,0)}}
function vsHtml(){const M=vsModel(),Y=new Date().getFullYear();
  if(!M)return `<div class="sec"><div class="sh">Größere Ausgaben</div><div class="tip">Noch zu wenig Vorjahre für eine Vorschau. Ab einem vollen Vorjahr mit Käufen erscheint sie hier.</div></div>`;
  const yr=M.ys.length>1?M.ys[0]+'–'+M.ys[M.ys.length-1]:String(M.ys[0]),mx=Math.max(...M.proj.map(x=>x.bal),1),sn=esc(SHORT[M.sa]||M.sa||''),vis=vsMore?M.C:M.C.slice(0,8),
    opts=c=>vsPots().map(p=>`<option value="${esc(p)}" ${p==c.pot?'selected':''}>${esc(SHORT[p]||p)}</option>`).join('');
  return `<div class="sec" style="text-align:left"><div class="sh"><span>Reicht ${sn||'Sinking Funds'}?</span><span class="a-s">nächste 6 Monate</span></div>
   ${M.sa?`<div class="vst"><div class="kpi">Soll pro Monat<b>${eur0(M.soll)}</b><span>typische Ausgaben ÷ 12</span></div><div class="kpi">Fließt zu<b>${eur0(M.zuf)}</b><span>Ø letzte 6 Monate</span></div><div class="kpi">${M.soll-M.zuf>0.5?'Lücke':'Überschuss'}<b class="${M.soll-M.zuf>0.5?'out':''}">${eur0(Math.abs(M.soll-M.zuf))}</b><span>pro Monat</span></div></div>
   <div class="mmcard" style="margin-top:8px;padding:12px 14px 8px"><div class="vsc">${M.proj.map(x=>`<div class="${x.bal<0?'bad':''}" title="${x.lab}: ${eur0(x.bal)}" style="height:${x.bal<0?3:Math.max(3,Math.round(x.bal/mx*100))}%"><b>${eur0(x.bal)}</b></div>`).join('')}</div><div class="vsl6">${M.proj.map(x=>`<span>${x.lab}</span>`).join('')}</div>
    <div class="a-s" style="margin-top:6px">Bestand am Monatsende, mit Zuführung und typischen Ausgaben aus ${sn}. ${M.gap>0?`<b>Im ${M.low.lab} fehlen voraussichtlich ${eur0(Math.ceil(M.gap/50)*50)}.</b> Einmal zuführen, danach Regelrate ${eur0(M.soll)} (Regel 4).`:'Der Bestand reicht in den nächsten 6 Monaten.'}</div></div>`:`<div class="tip">Es gibt kein Sinking-Konto.</div>`}
   ${M.soon.some(s=>s.L.length)?`<div class="sh" style="margin-top:10px"><span>Demnächst erwartet</span><span class="a-s">aus ${yr}</span></div><div class="mmcard">${M.soon.filter(s=>s.L.length).map(s=>`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>${esc(s.lab)}</span><span></span><b>${eur0(s.sum)}</b></div><div class="a-s">${s.L.length?s.L.map(g=>esc(g.c)+' ca. '+eur0(g.m[s.mi])).join(' · '):'nichts Größeres'}</div></div>`).join('')}</div>`:''}
   <div class="note"><button class="link" data-set="vorschau">Auswahl der Kategorien ändern ›</button> Es wird nichts gebucht oder zugewiesen.</div></div>`}
function vsView(){const M=vsModel();
  const yr=M?(M.ys.length>1?M.ys[0]+'–'+M.ys[M.ys.length-1]:String(M.ys[0])):'';
  if(!M)return `${appbar({title:'Größere Ausgaben',back:'setBack',noGear:true,slim:true})}<div class="sec"><div class="tip">Noch zu wenig Vorjahre.</div></div>`;
  const vis=vsMore?M.C:M.C.slice(0,8),opts=c=>vsPots().map(p=>`<option value="${esc(p)}" ${p==c.pot?'selected':''}>${esc(SHORT[p]||p)}</option>`).join('');
  return `${appbar({title:'Größere Ausgaben',back:'setBack',noGear:true,slim:true})}<div class="sec" style="text-align:left">
   <div class="sh" style="margin-top:10px"><span>Meine größeren Ausgaben</span><span class="a-s">typisches Jahr nach ${yr}</span></div><div class="mmcard">${vis.map(g=>`<div class="vscr ${g.on?'':'o'}"><b>${esc(g.c)}</b><select data-vsp="${esc(g.c)}" aria-label="Topf für ${esc(g.c)}">${opts(g)}</select><span class="vsa">${eur0(g.typ)}</span><input type="checkbox" class="switch" data-vso="${esc(g.c)}" ${g.on?'checked':''} aria-label="${esc(g.c)} zählt"></div>`).join('')}
    ${M.C.length>8?`<div class="vsmore" data-vsmore="1">${vsMore?'Weniger anzeigen ▴':'Weitere '+(M.C.length-8)+' Kategorien anzeigen ▾'}</div>`:''}</div>
   <div class="note">Vorbelegt nach dem Namen (Lebensmittel, Nebenkosten, Sport und anderes Laufendes sind aus), du änderst es hier. Barauslage, Ausgleichsbuchungen, Versicherungen, Abos und Miete zählen nie. Betrag: Median der Jahressummen ${yr} aus allen Buchungen der Kategorie, Einzelposten ab ${eur0(VS_ONE)} getrennt. Es wird nichts gebucht oder zugewiesen.</div>
   ${M.one.length||M.unc.n?`<div class="mmcard" style="margin-top:8px">${M.one.length?`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>Einmalige Spitzen (nicht eingerechnet)</span><span></span><b>${M.one.length} Posten</b></div><div class="a-s">${M.one.sort((a,b)=>b.a-a.a).slice(0,4).map(o=>esc(o.c)+' '+o.y+': '+eur0(o.a)).join(' · ')}</div></div>`:''}${M.unc.n?`<div class="srow" style="display:block;padding:9px 14px"><div class="srow-h"><span>Ohne Kategorie (nicht eingerechnet)</span><span></span><b>${eur0(M.unc.sum)}</b></div><div class="a-s">${M.unc.n} Buchungen, in Buchungen zuordnen</div></div>`:''}</div>`:''}</div>`}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-vsmore]')){vsMore=vsMore?0:1;render()}});
document.addEventListener('change',e=>{const t=e.target,o=t.dataset&&t.dataset.vso,p=t.dataset&&t.dataset.vsp,c=o||p;if(!c)return;S.vsCfg=S.vsCfg||{};const u=S.vsCfg[c]=S.vsCfg[c]||{};if(o)u.on=t.checked;else u.pot=t.value;save();render()});
