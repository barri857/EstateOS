const CACHE='estateos-v2-shell-v5';
const shell=['/','/app.js','/fees.js','/quick-call.js','/complexes.js','/style.css','/manifest.webmanifest','/icon.svg','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('estateos-v2-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.location.origin+'/')&&shell.includes(new URL(e.request.url).pathname))e.respondWith(fetch(e.request).then(async r=>{if(r.ok)await (await caches.open(CACHE)).put(e.request,r.clone());return r}).catch(()=>caches.match(e.request)))});
