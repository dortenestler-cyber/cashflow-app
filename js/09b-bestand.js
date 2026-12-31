/* v835 Bestandsschutz: Rohwert-Rettung bei nicht lesbarem Hauptwert, Sicherungs-Slots (IndexedDB), verschlüsselte Sicherung (Sync-Passwort),
   geprüfter Import mit Vorschau und automatischer Vorab-Sicherung. Siehe docs/BESTAND-RISIKO.md. */
const SLOT=(n,o)=>bakDB().then(db=>new Promise(res=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put(o,n);tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)})).catch(()=>false);
const SLOTG=n=>bakDB().then(db=>new Promise(res=>{const q=db.transaction('s').objectStore('s').get(n);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})).catch(()=>null);
const BM_BOX='background:var(--bg);color:var(--fg);border:1px solid var(--sep,rgba(128,128,128,.25));border-radius:14px;padding:18px;width:100%;max-width:360px;box-shadow:0 12px 40px rgba(0,0,0,.35)',BM_IN='width:100%;box-sizing:border-box;margin-top:10px;color:var(--fg);background:var(--card)';
function bestModal(inner){const el=document.createElement('div');el.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px';el.innerHTML='<div role="dialog" style="'+BM_BOX+'">'+inner+'</div>';document.body.appendChild(el);return el}
/* Themenkonforme Rückfrage mit Zeilen (ersetzt confirm) */
function bestAsk(title,rows,ok){return new Promise(res=>{const el=bestModal(`<b style="font-size:17px">${title}</b><div style="margin:10px 0;display:flex;flex-direction:column;gap:6px">${rows.map(r=>`<div style="display:flex;justify-content:space-between;gap:12px;font-size:15px"><span style="color:var(--muted)">${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div><div style="color:var(--muted);font-size:13px;margin-bottom:12px">Der aktuelle Stand wird vorher gesichert und lässt sich 7 Tage zurückholen.</div><div style="display:flex;gap:8px"><button class="btn soft" id="bqN" style="flex:1">Abbrechen</button><button class="btn" id="bqO" style="flex:1">${ok}</button></div>`);
  el.querySelector('#bqN').onclick=()=>{el.remove();res(false)};el.querySelector('#bqO').onclick=()=>{el.remove();res(true)}})}
const bakD=t=>new Date(t).toLocaleDateString('de-DE');
/* Schreiben auf den gesperrten Hauptwert erst nach ausdrücklicher Entscheidung freigeben */
function bestUnlock(){if(window.__lsRaw){Storage.prototype.setItem=window.__lsRaw[0];Storage.prototype.removeItem=window.__lsRaw[1];window.__lsRaw=null}RAWBAD=null}
const bestRaw=(k,v)=>window.__lsRaw?window.__lsRaw[0].call(localStorage,k,v):localStorage.setItem(k,v);
function bestSave(name,txt){const f=new File([txt],name,{type:'text/plain'});try{if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:name});const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();a.remove()}catch(e){}}
/* Prüfung einer Sicherung, bevor sie den Stand ersetzt */
function bakCheck(d){if(!d||typeof d!='object'||Array.isArray(d))return{err:'Das ist keine CashFlow-Sicherung.'};
  if(!Array.isArray(d.exp)||!d.budgets||typeof d.budgets!='object'||Array.isArray(d.budgets))return{err:'Das ist keine CashFlow-Sicherung.'};
  if((d.schema||0)>SCHEMA)return{err:'Die Sicherung stammt aus einer neueren App-Version. Bitte die App zuerst aktualisieren.'};
  if(d.exp.length>200000)return{err:'Die Sicherung ist unplausibel groß.'};
  let bad=0,dup=0,t0=Infinity,t1=-Infinity;const ids=new Set();
  for(const e of d.exp){if(!e||typeof e!='object'||e.a==null||!isFinite(+e.a)){bad++;continue}if(e.id!=null){if(ids.has(e.id))dup++;ids.add(e.id)}if(typeof e.t=='number'&&isFinite(e.t)){if(e.t<t0)t0=e.t;if(e.t>t1)t1=e.t}}
  if(bad)return{err:bad+' Buchungen haben einen ungültigen Betrag. Die Sicherung wurde nicht eingespielt.'};
  return{n:d.exp.length,dup,t0,t1}}
/* Einspielen: Vorschau, aktuellen Stand vorher sichern (7 Tage zurückholbar), dann Neustart, damit Migrationen sauber laufen */
async function bakApply(d){const c=bakCheck(d);if(c.err){toast(c.err);return false}
  const cur=!RAWBAD&&S&&S.exp?S.exp.length:0;
  const rows=[['Buchungen',c.n]];if(c.t0<Infinity)rows.push(['Zeitraum',bakD(c.t0)+' – '+bakD(c.t1)]);if(cur)rows.push(['Aktuell',cur+' Buchungen']);if(c.dup)rows.push(['Doppelte Kennungen',c.dup]);
  if(!(await bestAsk('Sicherung einspielen?',rows,'Einspielen')))return false;
  if(!RAWBAD){let raw=null;try{raw=localStorage.getItem('dodo4')}catch(e){}if(raw&&!(await SLOT('before-restore',{t:Date.now(),data:raw}))){toast('Der aktuelle Stand ließ sich nicht sichern. Nichts wurde geändert.');return false}}
  d.goals=d.goals||[];d.bg=d.bg||{};SVOFF=true;
  try{bestRaw('cf-gcpause',String(Date.now()+8*864e5))}catch(e){}
  try{bestRaw('cf_restore',String(Date.now()))}catch(e){}/* andere offene Tabs hören darauf und schreiben danach nichts mehr */
  try{bestRaw('dodo4',JSON.stringify(d))}catch(e){SVOFF=false;toast('Speicher voll: Sicherung nicht eingespielt. Der alte Stand ist unverändert.');return false}
  await new Promise(r=>setTimeout(r,300));/* Schreibvorgang des Browsers abschließen lassen, bevor neu geladen wird */
  location.reload();return true}
/* Mehrere Tabs: Wurde in einem Tab eingespielt, darf ein anderer Tab mit altem Stand das Ergebnis nicht überschreiben */
window.addEventListener('storage',e=>{if(e.key==='cf_restore'&&e.newValue){SVOFF=true;setTimeout(()=>location.reload(),600)}});
/* Verschlüsselte Sicherung: AES-GCM, Schlüssel aus Sync-Passwort (PBKDF2, 250.000 Runden), Kopfdaten als zusätzlich geprüfte Daten. Kein Sync-Zugang in der Datei. */
async function bakEnc(pw){const h={format:'cashflow-2',schema:SCHEMA,app:APP_VER,created:new Date().toISOString(),kdf:'PBKDF2-SHA256',iter:250000,salt:b64(crypto.getRandomValues(new Uint8Array(16)))},hdr=JSON.stringify(h),key=await syDerive(pw,h.salt),iv=crypto.getRandomValues(new Uint8Array(12)),
  ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(hdr)},key,new TextEncoder().encode(JSON.stringify(S)));return JSON.stringify({format:'cashflow-2',hdr,iv:b64(iv),ct:b64big(ct)})}
async function bakDec(o,pw){const h=JSON.parse(o.hdr);if(o.format!='cashflow-2'||h.format!='cashflow-2'||h.kdf!='PBKDF2-SHA256'||h.iter!==250000)throw new Error('Format');
  const key=await syDerive(pw,h.salt),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.iv),additionalData:new TextEncoder().encode(o.hdr)},key,ub64(o.ct));return JSON.parse(new TextDecoder().decode(pt))}
function pwAsk(title,twice){return new Promise(res=>{const el=bestModal(`<b style="font-size:17px">${title}</b><input class="box" id="pwA" type="password" autocomplete="off" placeholder="Sync-Passwort" style="${BM_IN}">${twice?`<input class="box" id="pwB" type="password" autocomplete="off" placeholder="Passwort wiederholen" style="${BM_IN};margin-top:8px">`:''}<div id="pwE" style="color:var(--bad,#b3261e);font-size:13px;min-height:18px;margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:6px"><button class="btn soft" id="pwN" style="flex:1">Abbrechen</button><button class="btn" id="pwO" style="flex:1">OK</button></div>`);
  const q=i=>el.querySelector('#'+i),done=v=>{el.remove();res(v)};q('pwN').onclick=()=>done(null);
  q('pwO').onclick=()=>{const a=q('pwA').value;if(!a){q('pwE').textContent='Bitte Passwort eingeben.';return}if(twice&&a!==q('pwB').value){q('pwE').textContent='Die Passwörter stimmen nicht überein.';return}done(a)};q('pwA').focus()})}
async function bakEncFile(){const pw=await pwAsk('Verschlüsselte Sicherung (Passwort wie beim Sync)',true);if(!pw)return;toast('Wird verschlüsselt …');
  try{const txt=await bakEnc(pw);await bestSave('CashFlow-Sicherung-verschluesselt-'+ymd(Date.now())+'.json',txt);S.lastBak=Date.now();save();render();toast('Verschlüsselte Sicherung erstellt. Ohne das Passwort ist sie nicht lesbar.')}catch(e){if(e&&e.name!='AbortError')toast('Sicherung ging nicht.')}}
async function bakFileIn(text){let d;try{d=JSON.parse(text)}catch(e){toast('Diese Datei ist keine CashFlow-Sicherung.');return false}
  if(d&&d.format=='dodo-mc-1'){tab='more';setView='import';impLoad(text);render();return true}
  if(d&&d.format=='cashflow-2'){const pw=await pwAsk('Passwort der Sicherung');if(!pw)return false;try{d=await bakDec(d,pw)}catch(e){toast('Passwort falsch oder Datei verändert.');return false}}
  return bakApply(d)}
function bestUi(){const b=$('bakEncBtn');if(b)b.onclick=bakEncFile;const el=$('rstBak');
  if(el)SLOTG('before-restore').then(r=>{if(!el.isConnected)return;if(!r||Date.now()-r.t>7*864e5){el.innerHTML='';return}
    el.innerHTML=`<button class="btn soft" id="rstBtn">Stand vor dem letzten Einspielen zurückholen (${bakD(r.t)})</button>`;
    $('rstBtn').onclick=()=>{try{const o=JSON.parse(r.data);bakApply(o)}catch(e){toast('Zurückholen ging nicht.')}}})}
/* Rettungsansicht bei nicht lesbarem Hauptwert */
function bestRescue(){if(!RAWBAD)return;const raw=RAWBAD;SLOT('raw-bad',{t:Date.now(),data:raw});
  const el=document.createElement('div');el.id='rescue';el.style.cssText='position:fixed;inset:0;z-index:100001;background:var(--bg);color:var(--fg);overflow:auto;padding:max(24px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) 32px max(20px,env(safe-area-inset-left));font-family:inherit';
  el.innerHTML=`<div style="max-width:420px;margin:0 auto"><h2 style="margin:8px 0">Deine Daten sind nicht lesbar</h2><p style="color:var(--muted)">Der gespeicherte Stand auf diesem Gerät ist beschädigt. Es wurde nichts überschrieben und nichts an den Sync gesendet. Bitte zuerst die Rohdaten sichern.</p>
  <button class="btn" id="rcRaw" style="width:100%;margin:6px 0">Rohdaten als Datei sichern</button>
  <button class="btn soft" id="rcLast" style="width:100%;margin:6px 0" hidden>Letzten guten Stand holen</button>
  <label class="btn soft" for="rcIn" style="display:block;text-align:center;box-sizing:border-box;margin:6px 0">Sicherung aus Datei einspielen</label><input id="rcIn" type="file" accept=".json,application/json" hidden>
  <button class="btn soft" id="rcNew" style="width:100%;margin:18px 0 6px">Neu beginnen (Rohdaten bleiben als Sicherung im Gerät)</button></div>`;
  document.body.appendChild(el);const q=i=>el.querySelector('#'+i);
  q('rcRaw').onclick=()=>bestSave('CashFlow-Rohdaten-'+ymd(Date.now())+'.txt',raw);
  SLOTG('last').then(l=>{if(!l||!l.data)return;try{const o=JSON.parse(l.data);if(!o||typeof o!='object'||Array.isArray(o))return}catch(e){return}q('rcLast').hidden=false;q('rcLast').textContent='Letzten guten Stand holen ('+bakD(l.t)+')';q('rcLast').onclick=()=>{try{bakApply(JSON.parse(l.data))}catch(e){}}});
  q('rcIn').onchange=ev=>{const f=ev.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>bakFileIn(rd.result);rd.readAsText(f)};
  q('rcNew').onclick=()=>{if(!confirm('Mit leerem Stand neu beginnen? Die Rohdaten bleiben als Sicherung im Gerät, aber die App zeigt sie nicht mehr an.'))return;bestUnlock();try{localStorage.setItem('cf-gcpause',String(Date.now()+8*864e5))}catch(e){}el.remove();save()}}
/* Start: Rettungsansicht oder „letzter guter Stand“ merken; dauerhaften Speicher anfragen */
if(RAWBAD)bestRescue();else if(RAW0)SLOT('last',{t:Date.now(),data:RAW0});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().then(ok=>{window.__persist=ok}).catch(()=>{})}catch(e){}
