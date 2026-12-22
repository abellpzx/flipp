// Una caché por variante. El service worker de Flipp no se modifica.
const base = self.registration.scope;
const cacheId = "flipp-diagnostico-v1-" + base;
const recursos = ["./","./index.html","./manifest.json","./icono.png","./icono-192.png",
  "../prueba.js","../estilo.css"].map(ruta=>new URL(ruta,base).href);

self.addEventListener("install",evento=>{
  evento.waitUntil(caches.open(cacheId).then(cache=>cache.addAll(recursos)));
});

self.addEventListener("fetch",evento=>{
  const peticion = evento.request;
  if (peticion.method !== "GET" || !recursos.includes(peticion.url)) return;
  evento.respondWith((async()=>{
    const cache = await caches.open(cacheId);
    try {
      const respuesta = await fetch(peticion);
      if (respuesta.ok) await cache.put(peticion,respuesta.clone());
      return respuesta;
    } catch {
      return (await cache.match(peticion)) || Response.error();
    }
  })());
});
