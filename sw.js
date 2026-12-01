'use strict';
const CACHE='amd-ps4-shell-v15';
const ASSETS=[
 './','./index.html','./style.css','./app.js','./sw.js',
 './manifest.webmanifest','./guide-11.00.html','./404.html','./data/firmware.json','./data/tools.json'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(key=>key.startsWith('amd-ps4-shell-')&&key!==CACHE).map(key=>caches.delete(key))
 )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const requestUrl=new URL(event.request.url);
 if(requestUrl.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(event.request);
  if(cached)return cached;
  try{
   const response=await fetch(event.request);
   if(response.ok)cache.put(event.request,response.clone()).catch(()=>{});
   return response;
  }catch(error){
   if(event.request.mode==='navigate'){
    const fallback=await cache.match('./index.html');
    if(fallback)return fallback;
   }
   return new Response('غير متصل بالإنترنت والملف المطلوب غير مخزن محلياً.',{
    status:503,
    headers:{'Content-Type':'text/plain; charset=utf-8'}
   });
  }
 })());
});