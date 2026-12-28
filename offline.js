const prefix='mycsnotes-site-',version=prefix+'v2.15',base=self.registration.scope
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(['index.html','assets/theme.css','assets/app.js','assets/icon.svg','assets/books.svg','assets/catalog.js','assets/progress.js','assets/search.js'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
var PRIVATE_QUERY = /(?:^|[?&])(?:token|access_token|password|passwd|secret|auth|session|key)=/i;

function headerValue(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') return headers.get(name) || '';
  var lower = name.toLowerCase();
  if (headers[name]) return String(headers[name]);
  if (headers[lower]) return String(headers[lower]);
  return '';
}

function isPrivateResponse(response) {
  if (!response) return true;
  var cacheControl = headerValue(response.headers, 'cache-control').toLowerCase();
  if (cacheControl.indexOf('no-store') !== -1) return true;
  if (cacheControl.indexOf('private') !== -1) return true;
  if (headerValue(response.headers, 'set-cookie')) return true;
  if (headerValue(response.headers, 'www-authenticate')) return true;
  return false;
}

self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||!u.href.startsWith(base))return
 if(PRIVATE_QUERY.test(u.search)||headerValue(r.headers,'authorization')||/no-store/i.test(headerValue(r.headers,'cache-control')))return
 const path=u.pathname.slice(new URL(base).pathname.length)||'index.html'
 if(!/^(index\.html|n-[a-f0-9]{14}\.html|assets\/[\w./-]+\.(css|js|svg|png|woff2?)|manifest\.webmanifest|robots\.txt|sitemap\.xml)$/.test(path))return
 e.respondWith((async()=>{
 const c=await caches.open(version),key=base+path
 try{
 const res=await fetch(r)
 if(res.ok&&!res.redirected&&res.type==='basic'&&res.status===200&&!isPrivateResponse(res))await c.put(key,res.clone()).catch(()=>{})
 return res
 }catch{return await c.match(key)||new Response('离线时只能阅读已缓存的文章。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})}
 })())
})
