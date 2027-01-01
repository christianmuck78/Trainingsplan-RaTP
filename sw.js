const C="rtp-v61";const SHELL=["./","index.html","refresh.js","ziele.js","wetter.js","strecke.js","warum.js","lib/leaflet.js","lib/leaflet.css","data/ziel-rtp2027.json","manifest.webmanifest","icons/haltija-pro-192.png","icons/haltija-pro-512.png","icons/haltija-pro-180.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 const key=u.origin+u.pathname;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(key,cp))}return r}).catch(()=>caches.match(key).then(r=>r||caches.match("index.html"))))});
