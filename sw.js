'use strict';
const VERSION='1.3', scope=self.registration.scope, PREFIX='tandborstningshjalten-pages:'+scope+':', CACHE=PREFIX+VERSION;
const paths=['index.html','timer.js','private.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const urls=paths.map(x=>new URL(x,scope).href), home=urls[0];
function keyFor(request){
 const u=new URL(request.url);
 if(u.origin!==self.location.origin)return null;
 if(u.href===scope||u.href===home)return home;
 if(request.mode==='navigate'&&(u.pathname===new URL(scope).pathname||u.pathname===new URL(home).pathname))return home;
 if(urls.includes(u.href))return u.href;
 if(u.search==='?v='+VERSION){u.search='';if(urls.includes(u.href))return u.href;}
 return null;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 try{
  const c=await caches.open(CACHE);
  for(const path of paths){
   const canonical=new URL(path,scope).href, fetchUrl=new URL(canonical);
   fetchUrl.searchParams.set('v',VERSION);
   const response=await fetch(new Request(fetchUrl.href,{cache:'reload',credentials:'same-origin'}));
   if(!response.ok||response.redirected)throw new Error('Missing '+path);
   if(path==='index.html'||path.endsWith('.js')){
    const body=await response.clone().text();
    const marker=path==='index.html'?'name="app-version" content="'+VERSION+'"':'/* app-release: '+VERSION+' */';
    if(!body.includes(marker))throw new Error('Mixed release: '+path);
   }
   await c.put(canonical,response);
  }
  await self.skipWaiting();
 }catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='VERSION')e.source?.postMessage({type:'VERSION',version:VERSION});});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const key=keyFor(e.request);if(!key)return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(key)||fetch(e.request);})());
});
