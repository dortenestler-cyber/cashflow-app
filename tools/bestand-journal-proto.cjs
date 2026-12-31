#!/usr/bin/env node
/* ENTWURF Stufe 2 (docs/BESTAND-STUFE2-ENTWURF.md): atomares Schreiben mit zwei Slots und Zeiger, rückrollbare Migration, Sicherungsring.
   Reiner Prototyp: wird von der App NICHT geladen und berührt keine echten Daten. Speicher ist eine Attrappe mit Fehlerinjektion.
   Der echte Entwurf nutzt SHA-256 (hier FNV-1a, damit der Test synchron bleibt). */
const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16)};
const SLOTS=['cf_a','cf_b'],PTR='cf_ptr',RING='cf_ring',RING_N=3;
const rd=(st,k)=>{try{const v=st.get(k);return v==null?null:JSON.parse(v)}catch(e){return null}};
const valid=r=>r&&typeof r.data=='string'&&r.sum===hash(r.data)&&Number.isInteger(r.gen);
/* Lesen beim Start: Zeiger-Slot, sonst der gültige Slot mit höchster Generation, sonst null (dann Rettungsansicht, nie Beispieldaten) */
function recover(st){const p=rd(st,PTR),a=SLOTS.map(k=>rd(st,k)),ok=a.filter(valid);
  if(p&&Number.isInteger(p.slot)&&valid(a[p.slot])&&a[p.slot].gen===p.gen)return{data:a[p.slot].data,gen:p.gen};
  if(!ok.length)return null;const b=ok.sort((x,y)=>y.gen-x.gen)[0];return{data:b.data,gen:b.gen}}
/* Schreiben: Kandidat in den inaktiven Slot, zurücklesen und prüfen, dann erst den Zeiger umlegen */
function commit(st,data){const cur=recover(st),gen=(cur?cur.gen:0)+1,p=rd(st,PTR),slot=p&&Number.isInteger(p.slot)&&cur&&valid(rd(st,SLOTS[p.slot]))?1-p.slot:0;
  st.set(SLOTS[slot],JSON.stringify({gen,sum:hash(data),data}));
  const back=rd(st,SLOTS[slot]);if(!valid(back)||back.data!==data)throw new Error('Kandidat nicht lesbar');
  st.set(PTR,JSON.stringify({gen,slot}));return gen}
/* Migration: auf Kopie rechnen, Invarianten prüfen, Altstand im Ring sichern (vor dem Commit), erst dann umschalten. Bei Fehler bleibt der Altstand aktiv. */
function migrate(st,fn,check){const cur=recover(st);if(!cur)throw new Error('kein Stand');const before=JSON.parse(cur.data);let next;
  try{next=fn(structuredClone(before));if(!next||typeof next!='object')throw new Error('leeres Ergebnis');if(check&&check(before,next)!==true)throw new Error('Invariante verletzt')}catch(e){return{ok:false,err:e.message}}
  const ring=rd(st,RING)||[];ring.push({t:ring.length,schema:before.schema||0,data:cur.data});while(ring.length>RING_N)ring.shift();try{st.set(RING,JSON.stringify(ring))}catch(e){return{ok:false,err:'Ring: '+e.message}}
  try{commit(st,JSON.stringify(next))}catch(e){return{ok:false,err:e.message}}return{ok:true}}
module.exports={recover,commit,migrate,hash,SLOTS,PTR,RING,RING_N};

if(require.main===module){let fail=0,runs=0;const bad=(n,m)=>{fail++;console.log('FEHLER  [Journal: '+n+'] '+m)};
 /* Attrappe mit Fehlerinjektion: der n-te Schreibzugriff wirft; torn=true schreibt vorher einen abgeschnittenen Wert (halb geschriebene Daten) */
 const mem=()=>{const m=new Map();let n=0,at=-1,torn=false,writes=0;return{get:k=>m.has(k)?m.get(k):null,set(k,v){writes++;if(++n===at){if(torn)m.set(k,String(v).slice(0,Math.floor(String(v).length/2)));throw new DOMException('voll','QuotaExceededError')}m.set(k,v)},remove:k=>m.delete(k),arm(i,t){at=i;n=0;torn=!!t},disarm(){at=-1},writes:()=>writes,raw:m}};
 const A=JSON.stringify({schema:1,exp:[1,2,3],sum:6}),B=JSON.stringify({schema:2,exp:[1,2,3],sum:6});
 const same=(x,y)=>JSON.stringify(JSON.parse(x).exp)===JSON.stringify(JSON.parse(y).exp);
 /* 1 Abbruch an jeder Stelle eines Commits, mit und ohne halb geschriebenen Wert: danach alter oder neuer Stand, nie null */
 for(const torn of [false,true])for(let k=1;k<=2;k++){runs++;const st=mem();commit(st,A);st.arm(k,torn);let thrown=false;try{commit(st,B)}catch(e){thrown=true}st.disarm();const r=recover(st);
  if(!thrown)bad('Abbruch '+k,'kein Fehler ausgelöst');else if(!r)bad('Abbruch '+k+(torn?' halb':''),'kein lesbarer Stand');else if(r.data!==A&&r.data!==B)bad('Abbruch '+k,'weder alter noch neuer Stand');
  if(k===1&&r&&r.data!==A)bad('Abbruch vor Zeiger','Neuer Stand trotz fehlendem Zeiger-Wechsel')}
 /* 2 Zeiger zerstört oder fehlt: gültiger Slot mit höchster Generation gewinnt */
 {runs++;const st=mem();commit(st,A);commit(st,B);st.raw.set(PTR,'{kaputt');const r=recover(st);if(!r||r.data!==B)bad('Zeiger kaputt','falscher Stand');st.raw.delete(PTR);const r2=recover(st);if(!r2||r2.data!==B)bad('Zeiger fehlt','falscher Stand')}
 /* 3 aktiver Slot beschädigt: Rückfall auf den anderen */
 {runs++;const st=mem();commit(st,A);commit(st,B);const p=rd(st,PTR);st.raw.set(SLOTS[p.slot],st.raw.get(SLOTS[p.slot]).slice(0,30));const r=recover(st);if(!r||r.data!==A)bad('Slot beschädigt','kein Rückfall auf vorigen Stand')}
 /* 4 beide Slots beschädigt: null (App zeigt Rettungsansicht), nie leere Daten */
 {runs++;const st=mem();commit(st,A);commit(st,B);SLOTS.forEach(k=>st.raw.set(k,'{"x'));if(recover(st)!==null)bad('beide kaputt','Stand trotz Totalschaden')}
 /* 5 Migration wirft in der Mitte / verletzt Invariante / liefert nichts: Altstand aktiv, Ring unverändert */
 for(const [n,fn] of [['Ausnahme',o=>{o.exp.push(9);throw new Error('mitten drin')}],['Invariante',o=>{o.exp=[];o.schema=2;return o}],['leer',()=>null]]){runs++;const st=mem();commit(st,A);const r=migrate(st,fn,(b,x)=>b.exp.length===x.exp.length);
  if(r.ok)bad('Migration '+n,'als Erfolg gemeldet');const c=recover(st);if(!c||c.data!==A)bad('Migration '+n,'Altstand nicht aktiv');if(rd(st,RING))bad('Migration '+n,'Ring trotz Fehlschlag verändert')}
 /* 6 Migration mit Quota beim Commit: Altstand aktiv, Sicherung im Ring vorhanden */
 for(let k=1;k<=4;k++){runs++;const st=mem();commit(st,A);st.arm(k,k%2==0);const r=migrate(st,o=>{o.schema=2;return o},(b,x)=>b.exp.length===x.exp.length);st.disarm();const c=recover(st);
  if(!c)bad('Quota '+k,'kein Stand');else if(c.data!==A&&!c.data.includes('"schema":2'))bad('Quota '+k,'unerwarteter Stand');if(r.ok&&!c.data.includes('"schema":2'))bad('Quota '+k,'Erfolg gemeldet, Stand alt')}
 /* 7 Ring: fünf Migrationen, höchstens 3 Einträge, jeweils der Stand davor, ältester fällt weg */
 {runs++;const st=mem();commit(st,JSON.stringify({schema:0,exp:[1],v:0}));for(let i=1;i<=5;i++){const r=migrate(st,o=>{o.schema=i;o.v=i;return o},(b,x)=>b.exp.length===x.exp.length);if(!r.ok)bad('Ring',r.err)}
  const ring=rd(st,RING);if(!ring||ring.length!==RING_N)bad('Ring','Länge '+(ring&&ring.length));else{const vs=ring.map(e=>JSON.parse(e.data).v);if(vs.join()!=='2,3,4')bad('Ring','Inhalt '+vs.join())}
  if(JSON.parse(recover(st).data).v!==5)bad('Ring','aktiver Stand falsch')}
 /* 8 Rückgängig: Ring-Eintrag wieder einspielen ist ein normaler Commit */
 {runs++;const st=mem();commit(st,A);migrate(st,o=>{o.schema=2;return o},(b,x)=>b.exp.length===x.exp.length);const ring=rd(st,RING);commit(st,ring[ring.length-1].data);if(recover(st).data!==A)bad('Rückgängig','alter Stand nicht zurück')}
 console.log('Journal-Entwurf: '+runs+' Fälle · '+(fail?fail+' Fehler':'keine Fehler'));process.exit(fail?1:0)}
