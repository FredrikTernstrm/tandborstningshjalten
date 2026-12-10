'use strict';
const scope=self.registration.scope, PREFIX='tandborstningshjalten-pages:'+scope+':', CACHE=PREFIX+'2';
const urls=['index.html','timer.js','private.js','manifest.webmanifest','icon-192.png','icon-512.png'].map(x=>new URL(x,scope).href);const home=urls[0];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin)return;const exact=u.href===scope||u.href===home?home:urls.includes(u.href)?u.href:null;if(!exact)return;e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(exact);return hit||fetch(e.request);}));});
