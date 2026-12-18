const C='simpanin-v19',I='simpanin-img',F=['./','sync.js','reels.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==I).map(k=>caches.delete(k)))).then(()=>clients.claim())));
// Gambar Supabase: cache-first, kuncinya path file (tanpa token), jadi tetap cocok walau URL bertanda tangan berganti/kedaluwarsa
async function img(req,u){const c=await caches.open(I),k=u.origin+u.pathname,hit=await c.match(k);if(hit)return hit;
  try{const r=await fetch(u.href,{mode:'cors'});if(r.ok)c.put(k,r.clone());return r}catch{try{return await fetch(req)}catch{return Response.error()}}}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET")return;
  if(u.pathname.includes('/storage/v1/')){e.respondWith(img(r,u));return}
  if(u.pathname.includes('/api/'))return;
  e.respondWith(fetch(r).then(x=>{if(x.ok){const k=x.clone();caches.open(C).then(c=>c.put(r,k))}return x}).catch(()=>caches.match(r,{ignoreSearch:true})))});
