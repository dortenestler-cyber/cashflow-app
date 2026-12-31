// Fully isolated browser test; fake shopping-list REST server and fake encrypted-sync success.
// Real RLS/transaction behavior is separately tested by dot-shop-db-test.mjs.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const br=await chromium.launch();let n=0;const ck=(ok,msg)=>{assert.ok(ok,msg);n++};try{const c=await br.newContext({timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();await p.route(/^https?:/,r=>r.abort());await p.clock.setFixedTime(new Date('2026-12-30T12:00:00+01:00'));await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await p.waitForFunction(()=>typeof dotShopToggle==='function');p.on('dialog',d=>d.accept());
 await p.evaluate(()=>{window.mockShop={share:null,commands:[],writes:0,grant:'grant-test'};SY={url:'https://test.invalid',key:'test',refresh:'test',uid:'synthetic',rev:1,at:0};syLoadKey=async()=>({});sync=async()=>{SY.rev++;SY.h=syHash();SY.at=S._m||Date.now();syErrAt=0};syFetch=async(path,opt={})=>{const m=window.mockShop;let data=null,st=200;if(path.includes('rpc/dot_shop_rotate_token')){const b=JSON.parse(opt.body);if(!/^[0-9a-f]{64}$/.test(b.p_token_hash)||b.p_grant!==m.grant)data=false;else{m.hash=b.p_token_hash;data=true}}else if(path.includes('rpc/dot_shop_enable')){const b=JSON.parse(opt.body);if(!/^[0-9a-f]{64}$/.test(b.p_token_hash))throw new Error('hash');m.hash=b.p_token_hash;m.share={grant_id:m.grant,items:b.p_items,source_rev:b.p_source_rev,updated_at:new Date().toISOString()};m.writes++;data=m.grant}else if(path.includes('rpc/dot_shop_publish')){const b=JSON.parse(opt.body);if(m.share?.grant_id!==b.p_grant)data=false;else{m.share.items=b.p_items;m.share.source_rev=b.p_source_rev;m.share.updated_at=new Date().toISOString();b.p_receipts.forEach(r=>{const x=m.commands.find(x=>x.id===r.id);if(x)x.status=r.status});m.writes++;data=true}}else if(path.includes('dot_shop_commands'))data=m.commands.filter(x=>x.status==='pending');else if(path.includes('dot_shop_share')&&opt.method==='DELETE'){m.share=null;m.commands=[];m.writes++;st=204}else if(path.includes('dot_shop_share'))data=m.share?[m.share]:[];else throw new Error('unexpected path');return {ok:true,status:st,json:async()=>structuredClone(data)}};
 S.onb=true;$('sheetRoot').innerHTML='';$('modalRoot').innerHTML='';S.shop={items:[{id:'a',n:'Hafermilch',q:1,p:4.99,done:false},{id:'b',n:'Duschgel',q:1,p:3.99,done:false}],acct:BUDG[0],prices:{},hist:{}};window.SHOPM=false;tab='more';setView=null;render()});
 const tap=s=>p.locator(s+':visible').first().tap({timeout:6000});
 await tap('[data-set="g:asst"]');
 await tap('[data-set="shopShare"]');
 await p.evaluate(()=>dotShopTick(true));ck(await p.evaluate(()=>mockShop.writes===0&&!DOTSHOP.grant),'no sharing by default');ck(await p.locator('#dotShopToggle').count()===1,'opt-in control visible');
 await p.evaluate(()=>dotShopToggle());ck(await p.evaluate(()=>mockShop.share.items.length===2),'consent uploads list');ck(await p.evaluate(async()=>{const t=document.getElementById('dtTok')?.textContent||'',h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return /^[0-9a-f]{64}$/.test(t)&&[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')===mockShop.hash}),'token shown once, only its hash sent');
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copyOk=value===$('dtTok').textContent}}}));
 await tap('#dtCopy');
 ck(await p.evaluate(()=>window.copyOk),'copy to simulated clipboard');
 await tap('#dtDone');
 await p.waitForFunction(()=>!DOTSHOP.busy);
 await p.evaluate(()=>dotShopTick(true));
 for(const width of [320,375,430,390]){
   await p.setViewportSize({width,height:844});
   const style=await p.addStyleTag({content:'.shopShare>*{font-size:26px!important}'});
   for(const large of [true,false]){
     if(!large)await style.evaluate(e=>e.remove());
     ck(await p.locator('.shopShare').evaluate(card=>{
       const status=document.getElementById('dotShopStatus');
       return status.clientWidth>=220&&card.getBoundingClientRect().right<=innerWidth&&
         [...card.children].every(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1);
     }), 'layout '+width+' large='+large);
   }
 }
 if(process.env.SHOP_SCREENSHOT)await p.screenshot({path:process.env.SHOP_SCREENSHOT});
 for(const status of [401,500]){
   await p.evaluate(async status=>{
     const fetcher=syFetch;
     try{syFetch=async()=>({ok:false,status});await dotShopTick(true)}finally{syFetch=fetcher}
   },status);
   ck(await p.locator('#dotShopToggle').isDisabled()&&await p.locator('#dotShopRotate').isDisabled()&&
     (await p.locator('#dotShopStatus').innerText()).includes(status===401?'Sitzung':'nicht erreichbar'),'error '+status);
 }
 await p.evaluate(()=>dotShopTick(true));
 ck(await p.locator('#dotShopRotate').isEnabled(),'recovered');
 await tap('#setBack');
 ck(await p.locator('[data-set="shopShare"]').isVisible(),'back to assistant settings');
ck(await p.evaluate(()=>Object.keys(mockShop.share.items[0]).sort().join(',')==='done,id,name,quantity'),'no price or finance data');
 await p.waitForFunction(()=>!DOTSHOP.busy);await p.evaluate(()=>{setView='shop';render();mockShop.commands.push({id:'c1',grant_id:mockShop.grant,item_id:'a',op:'set_done',done:true,status:'pending'});return dotShopTick(true)});ck(await p.evaluate(()=>shopS().items[0].done===true),'remote tick applied: '+JSON.stringify(await p.evaluate(()=>({status:DOTSHOP.status,busy:DOTSHOP.busy,commands:mockShop.commands,active:document.activeElement?.outerHTML.slice(0,100),list:shopS().items.map(x=>({id:x.id,done:x.done}))}))));ck(await p.evaluate(()=>mockShop.commands[0].status==='applied'&&mockShop.share.items[0].done),'receipt and snapshot synced');ck(await p.locator('#dotShopToggle').count()===0,'no settings on list');ck(await p.locator('[data-sw="a"] .shrow.done').count()===1,'actual UI checked');
 await p.locator('[data-shd="a"]').click();await p.evaluate(()=>dotShopTick(true));ck(await p.evaluate(()=>mockShop.share.items[0].done===false),'local checkbox reflected');
 await p.evaluate(()=>{setView='shopShare';render()});
 const oldH=await p.evaluate(()=>mockShop.hash);await p.evaluate(()=>dotShopRotate());ck(await p.evaluate(h=>mockShop.hash!==h&&!!document.getElementById('dtTok'),oldH),'rotate gives new token');await p.evaluate(()=>{document.getElementById('sheetRoot').innerHTML='';render()});
 await p.evaluate(()=>dotShopToggle());ck(await p.evaluate(()=>!mockShop.share&&!mockShop.commands.length&&shopS().items.length===2),'revoke deletes mirror and queue, not actual list');
 let count=await p.evaluate(()=>mockShop.writes);await p.evaluate(()=>dotShopTick(true));ck(await p.evaluate(n=>mockShop.writes===n,count),'no republish after revoke');await c.close();console.log(`dot-shop browser: ${n} checks passed`)}finally{await br.close()}})().catch(e=>{console.error(e);process.exitCode=1});
