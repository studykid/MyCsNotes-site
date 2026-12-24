const prefix='mycsnotes-site-',version=prefix+'v2.1',base=self.registration.scope
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(['index.html','assets/theme.css','assets/app.js','assets/icon.svg','assets/books.svg','assets/catalog.js','assets/progress.js','assets/search.js'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||!u.href.startsWith(base))return
 const path=u.pathname.slice(new URL(base).pathname.length)||'index.html'
 if(!/^(index\.html|n-[a-f0-9]{14}\.html|assets\/[\w./-]+\.(css|js|svg|png|woff2?)|manifest\.webmanifest)$/.test(path))return
 e.respondWith((async()=>{
 const c=await caches.open(version),key=base+path
 try{
 const res=await fetch(r)
 if(res.ok&&!res.redirected&&res.type==='basic'&&res.status===200&&!/private|no-store/i.test(res.headers.get('Cache-Control')||''))await c.put(key,res.clone()).catch(()=>{})
 return res
 }catch{return await c.match(key)||new Response('离线时只能阅读已缓存的文章。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})}
 })())
})
