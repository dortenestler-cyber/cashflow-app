/* v729: eine Quelle für Ausgaben nach Bereich › Kategorie (Etappe 1 der Vereinheitlichung).
   spendRows(s,e,o) liefert die echten Ausgaben eines Zeitraums, spendBy gruppiert sie.
   Optionen o: accs (Liste der Konten, sonst alle), kind ('Alle'|'Einmalig'|'Wiederkehrend'),
   net (Rückzahlungen abziehen), arch (Archiv aus MoneyControl mitnehmen), noVerm (Vermögen/Depot auslassen).
   Filter immer: nicht geplant, keine Korrektur/Kontoabgleich, nicht virtuell, Tabu-Konten raus. */
function spendRows(s,e,o){o=o||{};const A=o.accs?new Set(o.accs):null,h=histT();
  let L=RX().filter(x=>x.t>=s&&x.t<e&&x.t>=h);if(o.arch){try{L=L.concat(archIn(s,e))}catch(x){}}
  const out=[];L.forEach(x=>{if(x.type!='out'||isPlan(x)||isCorrE(x)||x.virt)return;if(!x.arch){if(isTabu(x.b)||(A&&!A.has(x.b)))return;if(o.noVerm&&x.b&&WH(x.b))return;if(o.kind&&!kOk(x,o.kind))return}
    let a=x.a;if(o.net)a=Math.max(0,a-S.exp.reduce((t,y)=>t+(y.rfOf==x.id?y.a:0),0));
    out.push({e:x,a,b:x.b,c:x.c||(x.arch?'Ohne Kategorie':'Sonstiges'),g:hgOf(x.arch?'':x.b,x.c),arch:!!x.arch})});return out}
function spendBy(s,e,o){const R=spendRows(s,e,o),G={},tot={v:0,n:0};
  R.forEach(r=>{const g=G[r.g]||(G[r.g]={v:0,n:0,c:{}}),c=g.c[r.c]||(g.c[r.c]={v:0,n:0,L:[]});g.v+=r.a;g.n++;c.v+=r.a;c.n++;c.L.push(r.e);tot.v+=r.a;tot.n++});return{tot:tot.v,n:tot.n,g:G,rows:R}}
