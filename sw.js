'use strict';
const prefix='policia-tf-'+new URL(self.registration.scope).pathname+'@';
const cacheName=prefix+'80647ee1bfd3';
const assets=['index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
const urlFor=path=>new URL(path,self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(assets.map(path=>new Request(urlFor(path),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);url.search='';url.hash='';
 const home=urlFor('index.html');
 if(req.mode==='navigate'&&(url.href===self.registration.scope||url.href===home)){
   event.respondWith(caches.open(cacheName).then(async c=>(await c.match(home))||fetch(req)));
 }else if(assets.some(path=>url.href===urlFor(path))){
   event.respondWith(caches.open(cacheName).then(async c=>(await c.match(url.href))||fetch(req)));
 }
});
