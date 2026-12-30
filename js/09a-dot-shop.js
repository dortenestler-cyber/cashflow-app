/* Optional shopping-list sharing. Only id, name, quantity and checked state leave the encrypted store. */
const DOTSHOP={grant:null,uid:null,known:false,busy:false,last:0,next:0,status:'Freigabestatus wird geprüft …',redraw:false};
function dotShopSnapshot(items=shopS().items){
  if(!Array.isArray(items)||items.length>500)throw new Error('Einkaufsliste zu groß für die Freigabe.');
  const ids=new Set();return items.map(x=>{const id=String(x.id||''),name=String(x.n||'').trim(),quantity=Number(x.q||1);if(!id||id.length>100||ids.has(id)||!name||name.length>200||!Number.isInteger(quantity)||quantity<1||quantity>9999)throw new Error('Ein Artikel kann nicht freigegeben werden.');ids.add(id);return{id,name,quantity,done:!!x.done}});
}
function dotShopApply(items,commands,receipts,grant){
  const out=[];let changed=false;for(const c of commands){if(c.grant_id!==grant||typeof c.id!=='string'||typeof c.item_id!=='string')continue;
    if(receipts[c.id]){out.push({id:c.id,status:receipts[c.id]});continue}
    if(c.op==='set_done'?typeof c.done!=='boolean':c.op==='set_quantity'?!Number.isInteger(c.quantity)||c.quantity<1||c.quantity>9999:c.op!=='remove')continue;
    const i=items.findIndex(x=>String(x.id)===c.item_id);let status='missing';if(i>=0){status='applied';if(c.op==='set_done')items[i].done=c.done;else if(c.op==='set_quantity')items[i].q=c.quantity;else items.splice(i,1);changed=true}
    receipts[c.id]=status;out.push({id:c.id,status});
  }return{changed,receipts:out};
}
async function dotShopRequest(path,opt){const r=await syFetch('/rest/v1/'+path,opt);if(!r.ok)throw new Error('Listenfreigabe nicht erreichbar ('+r.status+').');if(r.status===204)return null;return r.json()}
const dotShopFilter=()=>'?user_id=eq.'+encodeURIComponent(SY.uid);
async function dotShopRead(){const rows=await dotShopRequest('dot_shop_share'+dotShopFilter()+'&select=grant_id,updated_at,source_rev,items');return Array.isArray(rows)?rows[0]||null:null}
function dotShopReset(){Object.assign(DOTSHOP,{grant:null,uid:SY.uid||null,known:false,last:0,next:0,status:'Freigabestatus wird geprüft …',redraw:false})}
function dotShopStatus(msg){DOTSHOP.status=msg;const e=$('dotShopStatus'),b=$('dotShopToggle');if(e)e.textContent=msg;if(b){b.disabled=DOTSHOP.busy||!DOTSHOP.known||!syOn();b.textContent=DOTSHOP.grant?'Freigabe beenden':'Für Sprachassistent freigeben'}}
function dotShopCard(){if(!syOn())return '';return `<div class="mmcard" style="margin-top:10px"><div class="cell plain"><div class="t"><div>Mit Sprachassistent einkaufen</div><div class="s" id="dotShopStatus">${esc(DOTSHOP.status)}</div></div><button class="btn soft" id="dotShopToggle" ${DOTSHOP.busy||!DOTSHOP.known?'disabled':''}>${DOTSHOP.grant?'Freigabe beenden':'Für Sprachassistent freigeben'}</button></div></div>`}
function dotShopEditBusy(){return !!$('sheetRoot')?.innerHTML||!!document.activeElement?.matches('input,textarea,select,[contenteditable=true]')}
function dotShopRender(){if(DOTSHOP.redraw&&setView==='shop'&&!dotShopEditBusy()){DOTSHOP.redraw=false;render()}}
async function dotShopSynced(){if(syBusy||!syOn()||!navigator.onLine||!await syLoadKey())return false;const t=Date.now();await sync();return syOn()&&!!SY.rev&&syErrAt<t&&SY.h===syHash()}
async function dotShopTick(force=false){
  if(DOTSHOP.uid!==SY.uid)dotShopReset();if(!syOn()){DOTSHOP.known=false;return}if(DOTSHOP.busy||!navigator.onLine||(!force&&Date.now()<DOTSHOP.next))return;
  DOTSHOP.busy=true;const owner=SY.uid;DOTSHOP.next=Date.now()+8000;
  try{const state=await dotShopRead();if(owner!==SY.uid)return;DOTSHOP.known=true;DOTSHOP.grant=state?.grant_id||null;DOTSHOP.last=state?Date.parse(state.updated_at)||0:0;
    if(!state){dotShopStatus('Aus · nur auf Wunsch lesbar');DOTSHOP.next=Date.now()+30000;return}
    if(dotShopEditBusy()){dotShopStatus('Freigegeben · Abgleich nach der Eingabe');return}
    if(await dotShopSynced()===false){dotShopStatus('Freigegeben · wartet auf verschlüsselten Sync');return}if(owner!==SY.uid)return;
    // Never apply instructions from a previous grant after revocation/re-enabling.
    const nowState=await dotShopRead();if(nowState?.grant_id!==state.grant_id){DOTSHOP.grant=nowState?.grant_id||null;dotShopStatus('Freigabe geändert · wird abgeglichen');return}
    const cmds=await dotShopRequest('dot_shop_commands'+dotShopFilter()+'&grant_id=eq.'+encodeURIComponent(state.grant_id)+'&status=eq.pending&select=id,grant_id,item_id,op,done,quantity&order=created_at.asc,id.asc&limit=100');
    if(dotShopEditBusy()){dotShopStatus('Freigegeben · Abgleich nach der Eingabe');return}
    const sh=shopS(),rs=sh.dotReceipts||{},a=dotShopApply(sh.items,cmds||[],rs,state.grant_id);if(a.receipts.length){sh.dotReceipts=rs;save();saveNow();DOTSHOP.redraw=DOTSHOP.redraw||a.changed;dotShopRender();if(!await dotShopSynced()){dotShopStatus('Änderungen gespeichert · Übertragung ausstehend');return}}
    if(owner!==SY.uid)return;const items=dotShopSnapshot();if(a.receipts.length||JSON.stringify(items)!==JSON.stringify(nowState.items)||Number(nowState.source_rev)!==Number(SY.rev)||Date.now()-DOTSHOP.last>60000){const ok=await dotShopRequest('rpc/dot_shop_publish',{method:'POST',body:JSON.stringify({p_grant:state.grant_id,p_items:items,p_source_rev:SY.rev,p_receipts:a.receipts})});if(!ok){dotShopStatus('Abgleich ausstehend · neuere Änderungen vorhanden');return}DOTSHOP.last=Date.now();}
    dotShopStatus('Freigegeben · Stand '+new Date(DOTSHOP.last).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}));dotShopRender();
  }catch(e){if(owner===SY.uid){DOTSHOP.known=false;DOTSHOP.next=Date.now()+30000;dotShopStatus('Freigabe nicht erreichbar · keine neue Liste übertragen')}}finally{DOTSHOP.busy=false;dotShopStatus(DOTSHOP.status)}
}
async function dotShopToggle(){
  if(window.SHOPM||!syOn()||DOTSHOP.busy||!DOTSHOP.known||!navigator.onLine)return;const owner=SY.uid;DOTSHOP.busy=true;dotShopStatus('Wird verarbeitet …');
  try{const state=await dotShopRead();if(owner!==SY.uid)return;
    if(state){if(!confirm('Freigabe beenden? Die getrennte Kopie und alle offenen Änderungen vom Sprachassistenten werden auf dem Server gelöscht. Deine Einkaufsliste bleibt erhalten.'))return;
      await dotShopRequest('dot_shop_share'+dotShopFilter()+'&grant_id=eq.'+encodeURIComponent(state.grant_id),{method:'DELETE'});if(await dotShopRead())throw new Error('Widerruf nicht bestätigt.');DOTSHOP.grant=null;DOTSHOP.known=true;dotShopStatus('Aus · Freigabe beendet');
    }else{if(!confirm('Einkaufsliste für den Sprachassistenten freigeben? Nur Artikelname, Menge und Abhakstatus werden als separate, für den Sprachassistenten lesbare Kopie bereitgestellt. Keine Preise, Konten, Buchungen oder Schlüssel. Die Kopie ist nicht Ende-zu-Ende-verschlüsselt; du kannst sie jederzeit löschen.'))return;
      if(!await dotShopSynced())throw new Error('Bitte zuerst die verschlüsselte Synchronisierung abschließen.');if(owner!==SY.uid)return;
      await dotShopRequest('rpc/dot_shop_enable',{method:'POST',body:JSON.stringify({p_items:dotShopSnapshot(),p_source_rev:SY.rev})});const enabled=await dotShopRead();if(!enabled)throw new Error('Freigabe nicht bestätigt.');DOTSHOP.grant=enabled.grant_id;DOTSHOP.known=true;DOTSHOP.last=Date.parse(enabled.updated_at)||Date.now();dotShopStatus('Freigegeben · Der Sprachassistent kann die Liste lesen');}
  }catch(e){DOTSHOP.known=false;dotShopStatus('Aktion nicht bestätigt · bitte erneut prüfen.')}finally{DOTSHOP.busy=false;dotShopStatus(DOTSHOP.status);DOTSHOP.next=0;setTimeout(()=>dotShopTick(true),0)}
}
function dotShopBind(){const b=$('dotShopToggle');if(b)b.onclick=dotShopToggle;if(syOn()&&!DOTSHOP.known)setTimeout(()=>dotShopTick(),0)}
function dotShopStart(){setTimeout(()=>dotShopTick(),5000);setInterval(()=>{if(document.visibilityState==='visible'){dotShopTick();dotShopRender()}},8000);onShow(()=>dotShopTick(true));window.addEventListener('online',()=>dotShopTick(true));}
