/* Hub service worker: only handles the main page. /filter/ and /furn/ have their own workers. */
const V='bh-hub-v1',FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./lib/cloud-config.js','./lib/cloud.js','./lib/fonts/tiro-devanagari-marathi-devanagari-400-normal.woff2','./lib/fonts/tiro-devanagari-marathi-latin-400-normal.woff2','./lib/fonts/hind-devanagari-400-normal.woff2','./lib/fonts/hind-devanagari-600-normal.woff2','./lib/fonts/hind-latin-400-normal.woff2','./lib/fonts/hind-latin-600-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bh-hub-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 const p=u.pathname;if(p.indexOf('/filter/')>=0||p.indexOf('/furn/')>=0)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
});
