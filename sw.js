const C="cortar-4",F=["./","index.html","app.js","nube.js","manifest.json","icono-192.png","icono-512.png","https://cdn.jsdelivr.net/npm/mp4box@0.5.2/dist/mp4box.all.min.js"];
self.oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))));
// Abre al instante desde la caché y descarga la versión nueva para la próxima vez
self.onfetch=e=>{const u=e.request.url;if(e.request.method!="GET"||u.includes("code=")||!(u.startsWith(registration.scope)||F.includes(u)))return;const red=fetch(e.request,{cache:"no-cache"}).then(async r=>{if(r.ok)await(await caches.open(C)).put(e.request,r.clone());return r});
e.waitUntil(red.catch(()=>{}));e.respondWith(caches.match(e.request).then(r=>r||red))};