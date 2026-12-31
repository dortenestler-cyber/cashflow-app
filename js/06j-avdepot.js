/* ---------- Altersvorsorge-Depot (Entwurf): eigener Bereich unter Altersvorsorge, getrennt vom Depot ----------
   Nur Planung und Erfassung. Keine Kontoeröffnung, keine Buchung in S.exp: Einzahlungen sind hier ein Plan (Soll) und
   eine eigene Ist-Liste. Der Marktwert (avd.val) zählt genau einmal im Gesamtvermögen (wParts, k:'avd'), nie über S.depot. */
const AVD_R={min:120,t1:360,r1:.5,t2:1800,r2:.25,max:540,kid:300,src:'BGBl. 2026 I Nr. 156 (Altersvorsorgereformgesetz)',chk:false,note:'Sätze nach Bundesrats-Drucksache 206/26 (§§ 84–86 EStG), nicht gegen die verkündete Fassung abgeglichen'};
const AVD=()=>S.avd||(S.avd={rate:100,start:'2027-01',chg:[],pause:[],extra:[],paid:[],zul:[],kids:0,val:null});
const avdR2=x=>Math.round(x*100)/100;
/* Förderung für einen Jahres-Eigenbeitrag E (unmittelbar Berechtigte). kids = tatsächlich berechtigte Kinder, 0 = keine Annahme. */
function avdFoerd(E,kids){E=Math.max(0,+E||0);const R=AVD_R;if(E<R.min)return{grund:0,kind:0,sum:0,ok:false};
  const g=Math.min(R.max,avdR2(R.r1*Math.min(E,R.t1)+R.r2*Math.max(0,Math.min(E,R.t2)-R.t1))),k=Math.max(0,Math.floor(+kids||0))*Math.min(R.kid,avdR2(Math.min(E,R.t2)));/* Kinderzulage: 100 % der Beiträge bis 1.800 €, höchstens 300 € je Kind */return{grund:g,kind:k,sum:avdR2(g+k),ok:true}}
const avdMk=(y,m)=>y+'-'+String(m).padStart(2,'0');
/* Monatsrate im Monat 'JJJJ-MM': letzte Änderung mit from<=Monat, vor Start 0, in Pause 0 */
function avdRateAt(ym){const A=AVD();if(!A.start||ym<A.start)return 0;if((A.pause||[]).some(p=>p.from&&ym>=p.from&&(!p.to||ym<=p.to)))return 0;
  let r=+A.rate||0;(A.chg||[]).filter(c=>c.from&&c.from<=ym).sort((a,b)=>a.from<b.from?-1:1).forEach(c=>r=+c.rate||0);return r}
/* Jahressumme Soll (Kalenderjahr = Beitragsjahr): Monatsraten + Sonderzahlungen */
function avdPlanYear(y){const A=AVD();let s=0,mo=0;for(let m=1;m<=12;m++){const r=avdRateAt(avdMk(y,m));s+=r;if(r>0)mo++}
  const ex=(A.extra||[]).filter(x=>String(x.d||'').slice(0,4)==String(y)).reduce((a,x)=>a+(+x.a||0),0);return{rate:avdR2(s),extra:avdR2(ex),sum:avdR2(s+ex),months:mo}}
function avdIstYear(y){return avdR2((AVD().paid||[]).filter(x=>String(x.d||'').slice(0,4)==String(y)).reduce((a,x)=>a+(+x.a||0),0))}
function avdZulYear(y){return avdR2((AVD().zul||[]).filter(x=>+x.y==+y).reduce((a,x)=>a+(+x.a||0),0))}
/* Zeile je Jahr: erwartet (aus Soll) · erwartet aus Ist · tatsächlich gutgeschrieben – getrennt */
function avdRow(y){const A=AVD(),p=avdPlanYear(y),i=avdIstYear(y),fp=avdFoerd(p.sum,A.kids),fi=avdFoerd(i,A.kids);return{y,plan:p,ist:i,fPlan:fp,fIst:fi,zul:avdZulYear(y)}}
function avdYears(){const A=AVD(),y0=A.start?+A.start.slice(0,4):new Date().getFullYear(),ys=new Set();for(let y=y0;y<=y0+Math.max(2,new Date().getFullYear()-y0);y++)ys.add(y);
  (A.paid||[]).forEach(x=>x.d&&ys.add(+String(x.d).slice(0,4)));(A.zul||[]).forEach(x=>x.y&&ys.add(+x.y));return[...ys].sort()}
const avdVal=()=>{const v=AVD().val;return v&&+v.a>0?+v.a:0};
function viewAvd(){const A=AVD(),V=x=>depShow?x:'•••',ys=avdYears(),rows=ys.map(avdRow),cy=new Date().getFullYear(),cur=rows.find(r=>r.y==cy)||rows[0],tot=rows.reduce((s,r)=>({p:s.p+r.plan.sum,i:s.i+r.ist,fp:s.fp+r.fPlan.sum,z:s.z+r.zul}),{p:0,i:0,fp:0,z:0});
  const inp=(id,l,v,ph,suf,type)=>`<div class="cell plain"><label for="${id}" style="flex:1;min-width:0;white-space:normal;overflow:visible">${l}</label><input id="${id}" ${type?`type="${type}"`:'inputmode="decimal"'} value="${esc(v==null?'':String(v).replace('.',','))}" placeholder="${ph||''}" style="text-align:right">${suf?`<span>${suf}</span>`:''}</div>`;
  const list=(k,arr,fmt)=>arr.length?`<div class="group">${arr.map((x,i)=>`<div class="cell plain"><div class="t"><div>${fmt(x)}</div></div><button class="link" data-avdx="${k}|${i}">Entfernen</button></div>`).join('')}</div>`:'';
  return `${appbar({title:'Altersvorsorge-Depot',back:'setBack',noGear:true,stats:`<div class="hc-big"><span>Erwartete Förderung ${cur.y}</span><div class="eyerow"><b>${V(eur0(cur.fPlan.sum))}</b>${eyeBtn()}</div></div><div class="hc-line">Plan ${V(eur0(cur.plan.sum))} Eigenbeitrag · Ist ${V(eur0(cur.ist))} · gutgeschrieben ${V(eur0(cur.zul))}</div>`})}
  <div class="sec"><div class="sh">Sparplan (Plan)</div><div class="group">${inp('avdRate','Sparrate pro Monat',A.rate,'100','€')}${inp('avdStart','Start',A.start,'','','month')}${inp('avdKids','Tatsächlich zulageberechtigte Kinder',A.kids||'','0','')}</div>
   <div class="note">Beispiel: ab Jan 2027 100 €/Monat = 1.200 €/Jahr → ${eur0(avdFoerd(1200,0).sum)} Grundzulage. Die Kinderzulage (${eur0(AVD_R.kid)} je Kind) zählt nur für die Kinder, die du hier einträgst – ob du selbst berechtigt bist, nimmt die App nicht an.</div></div>
  <div class="sec"><div class="sh"><span>Änderungen der Rate</span><button class="link" id="avdAddChg">+ hinzufügen</button></div>${list('chg',A.chg||[],c=>`ab ${esc(c.from)}: ${eur(+c.rate||0)}/Monat`)}</div>
  <div class="sec"><div class="sh"><span>Pausen</span><button class="link" id="avdAddPause">+ hinzufügen</button></div>${list('pause',A.pause||[],p=>`${esc(p.from)} bis ${p.to?esc(p.to):'offen'}`)}</div>
  <div class="sec"><div class="sh"><span>Sonderzahlungen (Plan)</span><button class="link" id="avdAddExtra">+ hinzufügen</button></div>${list('extra',A.extra||[],x=>`${esc(x.d)}: ${eur(+x.a||0)}`)}</div>
  <div class="sec"><div class="sh">Plan, Ist und Zulage je Jahr</div><div class="group">${rows.map(r=>`<div class="cell plain"><div class="t"><div><b>${r.y}</b> · Plan ${V(eur0(r.plan.sum))} · Ist ${V(eur0(r.ist))}</div><div class="s">erwartet aus Plan ${V(eur0(r.fPlan.sum))} · aus Ist ${V(eur0(r.fIst.sum))} · gutgeschrieben ${V(eur0(r.zul))}${r.plan.sum>0&&!r.fPlan.ok?' · unter Mindestbeitrag '+eur0(AVD_R.min):''}</div></div></div>`).join('')}</div>
   <div class="note">Summe: Plan ${V(eur0(tot.p))} · Ist ${V(eur0(tot.i))} · erwartete Förderung ${V(eur0(tot.fp))} · tatsächlich gutgeschrieben ${V(eur0(tot.z))}. Beitragsjahr = Kalenderjahr; Teiljahre zählen nur die Monate ab Start.</div></div>
  <div class="sec"><div class="sh"><span>Ist: tatsächliche Einzahlungen</span><button class="link" id="avdAddPaid">+ erfassen</button></div>${list('paid',A.paid||[],x=>`${esc(x.d)}: ${eur(+x.a||0)}`)}<div class="note">Reine Erfassung. Es wird nichts gebucht und kein Konto verändert; eine Einzahlung zählt nicht als Ausgabe.</div></div>
  <div class="sec"><div class="sh"><span>Gutgeschriebene Zulagen</span><button class="link" id="avdAddZul">+ erfassen</button></div>${list('zul',A.zul||[],x=>`Beitragsjahr ${esc(x.y)}: ${eur(+x.a||0)}`)}</div>
  <div class="sec"><div class="sh">Depotwert</div><div class="group">${inp('avdVal','Aktueller Marktwert',A.val&&A.val.a,'0','€')}</div><div class="note">Zählt genau einmal im Gesamtvermögen (Vermögen › Depot bleibt davon getrennt). Leer lassen = nicht einbezogen.${A.val&&A.val.d?' Stand: '+esc(A.val.d):''}</div></div>
  <div class="note">Fördersätze: ${esc(AVD_R.src)}${AVD_R.chk?'':' – '+AVD_R.note}. Grobe Planung, keine Beratung und keine Kontoeröffnung.</div>`}
function avdAsk(title,fields,ok){const f=fields.map(x=>`<div class="cell plain"><label for="av-${x.k}">${x.l}</label><input id="av-${x.k}" ${x.t?`type="${x.t}"`:'inputmode="decimal"'} placeholder="${x.ph||''}" value="${x.v||''}" style="text-align:right"></div>`).join('');
  $('sheetRoot').innerHTML=`<div class="scrim" id="scrim"></div><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-h"><button id="avX">Abbrechen</button><b>${esc(title)}</b><button id="avS" style="font-weight:600">Sichern</button></div><div class="sheet-b"><div class="group">${f}</div></div></div>`;
  $('scrim').onclick=$('avX').onclick=()=>{$('sheetRoot').innerHTML=''};
  $('avS').onclick=()=>{const o={};fields.forEach(x=>{const v=$('av-'+x.k).value.trim();o[x.k]=x.t?v:qNum(v)});if(ok(o)===false)return;save();$('sheetRoot').innerHTML='';render()}}
function bindAvd(){if(setView!='avd')return;const A=AVD(),num=v=>{const n=qNum(v);return isFinite(n)&&n>=0?n:0},upd=()=>{save();render()};
  const map={avdRate:v=>A.rate=num(v),avdStart:v=>A.start=v,avdKids:v=>A.kids=Math.round(num(v)),avdVal:v=>{const n=num(v);A.val=n>0?{a:n,d:today()}:null}};
  Object.entries(map).forEach(([id,f])=>{const el=$(id);if(el)el.onchange=()=>{f(el.value);upd()}});
  const add=(id,t,fs,fn)=>{const b=$(id);if(b)b.onclick=()=>avdAsk(t,fs,fn)};
  add('avdAddChg','Änderung der Rate',[{k:'from',l:'Ab Monat',t:'month'},{k:'rate',l:'Neue Rate pro Monat (€)'}],o=>{if(!o.from||!isFinite(o.rate)||o.rate<0)return false;A.chg.push({from:o.from,rate:o.rate})});
  add('avdAddPause','Pause',[{k:'from',l:'Von Monat',t:'month'},{k:'to',l:'Bis Monat (leer = offen)',t:'month'}],o=>{if(!o.from||(o.to&&o.to<o.from))return false;A.pause.push({from:o.from,to:o.to||''})});
  add('avdAddExtra','Sonderzahlung (Plan)',[{k:'d',l:'Datum',t:'date',v:today()},{k:'a',l:'Betrag (€)'}],o=>{if(!o.d||!(o.a>0))return false;A.extra.push({d:o.d,a:o.a})});
  add('avdAddPaid','Einzahlung (Ist)',[{k:'d',l:'Datum',t:'date',v:today()},{k:'a',l:'Betrag (€)'}],o=>{if(!o.d||!(o.a>0))return false;A.paid.push({d:o.d,a:o.a})});
  add('avdAddZul','Gutgeschriebene Zulage',[{k:'y',l:'Beitragsjahr'},{k:'a',l:'Betrag (€)'}],o=>{if(!(o.y>=2000)||!(o.a>0))return false;A.zul.push({y:Math.round(o.y),a:o.a})});
  document.querySelectorAll('[data-avdx]').forEach(el=>el.onclick=()=>{const[k,i]=el.dataset.avdx.split('|'),sn=JSON.stringify(A[k]);A[k].splice(+i,1);upd();tell('Eintrag entfernt.',()=>{A[k]=JSON.parse(sn);upd()})})}
