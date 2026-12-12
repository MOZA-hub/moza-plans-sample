const VERSION='sample-v1';
const SHELL=['./','./index.html','./app.js','./data.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(VERSION);await Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));await self.skipWaiting();})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.indexOf('sample-')===0&&k!==VERSION).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 const p=new URL(r.url).pathname;
 if(/\/(data\.js|app\.js|index\.html|plan\.html)$/.test(p)){e.respondWith((async()=>{try{const f=await fetch(r,{cache:'no-store'});if(f&&f.ok){const c=await caches.open(VERSION);await c.put(r,f.clone());}return f;}catch(err){const c=await caches.open(VERSION);return (await c.match(r))||Response.error();}})());return;}
 if(r.mode==='navigate'){e.respondWith((async()=>{try{const f=await fetch(r,{cache:'no-store'});if(f&&f.ok){const c=await caches.open(VERSION);await c.put('./index.html',f.clone());}return f;}catch(err){const c=await caches.open(VERSION);return (await c.match('./index.html'))||(await c.match('./'))||Response.error();}})());return;}
 e.respondWith((async()=>{const c=await caches.open(VERSION);const hit=await c.match(r);const net=fetch(r).then(async x=>{if(x&&x.ok){const cc=await caches.open(VERSION);await cc.put(r,x.clone());}return x;}).catch(()=>null);return hit||(await net)||Response.error();})());});
