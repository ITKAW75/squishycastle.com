'use strict'
// Only this edition's fixed list is available offline. No account or shop responses are read.
const PREFIX='sc-play-only-', CACHE=PREFIX+'669e9d24fc228b79'
const root=new URL(self.registration.scope)
const bundle=["toys.webp","friends.webp","foes.webp","critters.webp","garden.webp","glade.webp","meadow.webp","portrait.webp","logo.webp","favicon.webp","play/garden-wide.webp","play/glade-wide.webp","play/land-wide.webp","play/tall-wide.webp","play/glove-point.png","play/glove-open.png","play/glove-grip.png","fredoka.woff2","lilita.woff2","audio.js","icon-192.png","icon-512.png","icon-safe.png","apple-touch-icon.png","castle-lullaby.mp3","playroom/room.js","playroom/soft.js","playroom/room.css","playroom/toys.js","playroom/magic.js","playroom/stamps.js","playroom/garden.js","playroom/garden.css","playroom/royal-garden.webp","playroom/royal-garden-tall.webp","playroom/pearls.webp","app.webmanifest","playroom/index.html","play/index.html","game.js","poster.webp","intro.webm","index.html","menu.css","menu.js"]
const urls=bundle.map(f=>new URL(f,root).href)
const known=new Set(urls)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 for(let i=0;i<urls.length;i+=5){
  await c.addAll(urls.slice(i,i+5).map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})))
 }
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
async function local(req,url){
 const c=await caches.open(CACHE)
 const item=await c.match(url)
 if(!item)return fetch(req)
 const range=req.headers.get('range')
 if(!range)return item
 const b=await item.arrayBuffer(), size=b.byteLength,match=/^bytes=(\d*)-(\d*)$/.exec(range)
 const start=match?(match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))):size
 const end=match?.[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
 if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(b.slice(start,end+1),{status:206,headers:{'Content-Type':item.headers.get('content-type'),'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1)}})
}
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 if(url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return
 if(url.pathname.endsWith('/'))url.pathname+='index.html'
 url.hash='';url.search=''
 if(known.has(url.href))event.respondWith(local(event.request,url.href))
})

