// Mushtari Accounts: works offline after the first visit. All entries stay in the phone's own storage.
const CACHE='mushtari-accounts-v10';
const FILES=['./','./index.html','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mushtari-accounts')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin||/\.(apk|mp4)$/i.test(u.pathname)) return;
  e.respondWith(fetch(r).then(res=>{ if(res.ok&&(r.mode!=='navigate'||(res.headers.get('content-type')||'').includes('text/html'))){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r.mode==='navigate'?'./':r,cp));} return res; })
    .catch(()=>caches.match(r.mode==='navigate'?'./':r).then(m=>m||caches.match('./'))));
});
