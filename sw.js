// Keeps the app working without a connection. Raise the number with every release.
const V='ninety-4',CORE=['./','index.html','style.css','moves.js','plan.js','engine.js','app.js','body.json','voice.json','manifest.webmanifest','icon.svg','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ninety-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin&&!/cdnjs|fonts\.g/.test(u.host))return;
  e.respondWith(caches.match(e.request,{ignoreSearch:u.origin===location.origin}).then(h=>h||fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})))});
