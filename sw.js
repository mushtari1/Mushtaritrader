// Mushtari Trader app: lets the site install as an app; live data always comes from the network.
const CACHE='mt-app-v2';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/icon-192.png'])).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mt-app')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  e.respondWith(fetch(r).then(res=>{ if(r.mode==='navigate'&&new URL(r.url).pathname==='/'){const cp=res.clone();caches.open(CACHE).then(c=>c.put('/',cp));} return res; })
    .catch(()=>caches.match(r).then(m=>m||caches.match('/'))));
});
