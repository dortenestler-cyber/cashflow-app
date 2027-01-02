const V='cashflow-v857';const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./fonts/nunito.woff2','./css/app.css?v=857','./js/01-core-icons.js?v=857','./js/02-core-state.js?v=857','./js/03-core-ui.js?v=857','./js/04-penny.js?v=857','./js/05-views.js?v=857','./js/06-tools.js?v=857','./js/06a-planen.js?v=857','./js/06b-analyse.js?v=857','./js/06c-sport.js?v=857','./js/06e-gehalt.js?v=857','./js/06f-anschaffungen.js?v=857','./js/06h-aufraeumen.js?v=857','./js/06i-stapel.js?v=857','./js/06j-avdepot.js?v=857','./js/06g-spend.js?v=857','./js/07-more.js?v=857','./js/08-render.js?v=857','./js/09-sync.js?v=857','./js/09a-dot-shop.js?v=857','./js/09b-bank-test.js?v=857','./js/09b-bestand.js?v=857','./js/10-vermoegen.js?v=857','./js/11-voice.js?v=857','./js/12-boot.js?v=857'];
const shell=new Set(FILES.map(path=>new URL(path,self.location.href).href))
async function staticResponse(url,cache){
  const response=await fetch(url,{cache:'no-store',redirect:'error',credentials:'omit'})
  if(!response.ok||response.redirected||response.url!==url||/no-store|private/i.test(response.headers.get('cache-control')||''))return response
  await cache.put(url,response.clone())
  return response
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(V)
  await Promise.all([...shell].map(async url=>{
    const response=await staticResponse(url,cache)
    if(!response.ok||!await cache.match(url))throw Error('Incomplete shell')
  }))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cashflow-v')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',e=>{
  const U=new URL(e.request.url);if(e.request.method==='GET'&&U.hostname==='www.google.com'&&U.pathname.startsWith('/s2/favicons')){e.respondWith(caches.open('cf-logos').then(c=>c.match(e.request).then(h=>h||fetch(e.request,{mode:'no-cors'}).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}))));return}
  const req=e.request,url=req.url
  if(req.method!=='GET'||!shell.has(url)||req.cache==='no-store'||req.headers.has('authorization'))return
  e.respondWith((async()=>{
    const cache=await caches.open(V),hit=await cache.match(url)
    if(hit&&new URL(url).search)return hit
    try{return await staticResponse(url,cache)}catch(err){if(hit)return hit;throw err}
  })())
})
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'CashFlow',body:e.data?e.data.text():''}}
  /* v485: jede Kartenzahlung eigene Mitteilung (gleiche Kennung ersetzte die vorige) und offene App sofort informieren */const tg=d.tag==='pay'?'pay-'+Date.now():d.tag;try{self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>L.forEach(c=>{try{c.postMessage({cfPush:d.tag||''})}catch(_){}}))}catch(_){}
  e.waitUntil(Promise.all([self.registration.showNotification(d.title||'CashFlow',{body:d.body||'',tag:tg||undefined,icon:'./icon-192.png',badge:'./icon-192.png',data:{url:d.url||'./'}}),badgeBump(d.tag)]))});
function badgeBump(tag){const N=self.navigator;if(!N||!('setAppBadge' in N))return Promise.resolve();const t=tag||'',k=t==='pay'||t==='siri'||/^siri-/.test(t)?'pay':t==='test'?'test':/^run-/.test(t)?'run':/^wish-/.test(t)?'wish':/^ctr-.*-3$/.test(t)?'ctr':'';if(!k)return Promise.resolve();
  return caches.open('cf-badge').then(c=>c.match('./__badge').then(r=>r?r.json():{}).catch(()=>({})).then(s=>{if(s.off||(s.c||{})[k]===false)return;s.n=(s.n||0)+1;return c.put('./__badge',new Response(JSON.stringify(s))).then(()=>N.setAppBadge(s.n))})).catch(()=>{})}
self.addEventListener('notificationclick',e=>{const N=e.notification;N.close();const msg={tag:N.tag||'',title:N.title||'',body:N.body||''};const u=((N.data&&N.data.url)||'./').split('?')[0]+'?n='+encodeURIComponent(JSON.stringify(msg));
  /* v505: dauerhaft ablegen, die App holt sie sicher ab */const keep=caches.open('cf-notif').then(c=>c.put('./__notif',new Response(JSON.stringify({msg,at:Date.now()})))).catch(()=>{});
  e.waitUntil(keep.then(()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{for(const c of L){if('focus' in c){try{c.postMessage({cfNotif:msg})}catch(_){}return c.focus()}}return self.clients.openWindow(u)})))});
