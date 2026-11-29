'use strict';
const scope=self.registration.scope;
const prefix='policia-tf-'+new URL(scope).pathname+'@';
const cacheName=prefix+'v4.3-update';
const home=new URL('index.html',scope).href;
const optional=['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].map(p=>new URL(p,scope).href);
const freshURL=path=>{const u=new URL(path);u.searchParams.set('_sw',Date.now());return u.href;};
async function fetchFresh(url,html=false){
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),18000);
 try{const r=await fetch(freshURL(url),{cache:'no-store',signal:ctl.signal});if(!r.ok||(html&&!/text\/html/i.test(r.headers.get('content-type')||'')))throw Error('HTTP '+r.status);return r;}
 finally{clearTimeout(timer);}
}
async function htmlVersion(r){const t=await r.clone().text();return /<meta\s+name="app-version"\s+content="([\d.]+)"/i.exec(t.slice(0,2000))?.[1]||'';}
function cmp(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d);}return 0;}
async function savedHome(){const keys=[cacheName,...(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName)];let best=null,v='';for(const k of keys){const r=await (await caches.open(k)).match(home);if(r){const rv=await htmlVersion(r);if(!best||cmp(rv||'0',v||'0')>0){best=r;v=rv;}}}return best;}
async function loadHome(){const cache=await caches.open(cacheName);try{const r=await fetchFresh(home,true);const old=await savedHome();const version=await htmlVersion(r);if(!version)throw Error('HTML sin versión');if(old&&cmp(version,(await htmlVersion(old))||'0')<0)return old;await cache.put(home,r.clone());return r;}catch(e){return (await savedHome())||new Response('No hay copia disponible. Abre la aplicación con conexión.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}}
self.addEventListener('install',event=>event.waitUntil((async()=>{const r=await fetchFresh(home,true);const v=await htmlVersion(r);if(!v||cmp(v,'4.3')<0)throw Error('Publicación todavía incompleta');const cache=await caches.open(cacheName);await cache.put(home,r);await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();if(await (await caches.open(cacheName)).match(home)){for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);}})()));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const u=new URL(req.url);u.search='';u.hash='';if(req.mode==='navigate'&&(u.href===scope||u.href===home)){event.respondWith(loadHome());return;}if(optional.includes(u.href)){event.respondWith((async()=>{const c=await caches.open(cacheName);try{const r=await fetchFresh(u.href);await c.put(u.href,r.clone());return r;}catch{return (await c.match(u.href))||new Response('',{status:503});}})());}});
