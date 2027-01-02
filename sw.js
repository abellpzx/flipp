const admin = self.flippAdmin === true;
const raiz = new URL(admin ? "../" : "./",self.registration.scope);
const ruta = nombre => new URL(nombre,raiz).href;
importScripts(ruta("data/revision.js"),ruta("js/version.js"),ruta("js/motor/mazo.js"),ruta("recursos.js"));
// La versión y la revisión de caché se publican desde js/version.js.
// En local se recarga el código desde disco sin esperar al cierre de otras pestañas.
const local = ["localhost","127.0.0.1","[::1]"].includes(self.location.hostname);
const PREFIJO = admin ? "flipp-admin-estatico-" : "flipp-estatico-";
const CACHE = PREFIJO + "v" + globalThis.FLIPP_VERSION + "-r" + globalThis.FLIPP_REVISION + "-" + self.revisionDatos + "-" + self.recursos.firma;
const inicio = ruta(admin ? "admin/index.html" : "index.html");
const contenido = ruta("data/");
const archivos = [...self.recursos.publicos,...(admin ? self.recursos.admin : [])].map(ruta);

// Reutiliza únicamente archivos idénticos de la instalación anterior de esta app.
async function instalarDatos(cache) {
  const claves=await caches.keys();
  const anterior=claves.find(k=>k.startsWith(PREFIJO) && k!==CACHE);
  const previa=anterior && await caches.open(anterior);
  async function coincide(respuesta,hash) {
    if (!respuesta || !hash) return false;
    const texto=(await respuesta.clone().text()).replaceAll("\r\n","\n");
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("")===hash;
  }
  const leer=async (archivo,hash)=>{
    const url=contenido+archivo;
    let respuesta=hash && previa && await previa.match(url);
    if (!await coincide(respuesta,hash)) {
      respuesta=await fetch(url,{cache:"reload"});
      if (!respuesta.ok || (hash && !await coincide(respuesta,hash)))
        throw new Error("No se pudo instalar "+archivo);
    }
    await cache.put(url,respuesta.clone());
    return leerJSONC(await respuesta.text());
  };
  const registro=await leer("regiones.json");
  const datos=(archivo,hash)=>archivo==="regiones.json"?registro:leer(archivo,hash);
  for (const [codigo,ficha] of Object.entries(registro.regiones)) {
    if (admin || ficha.publicada) await cargarRegion(datos,codigo);
  }
}

self.addEventListener("install", evento => {
  evento.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(archivos.map(url => new Request(url,{cache:"reload"})))
      .then(()=>instalarDatos(cache))
  ));
});

self.addEventListener("message", evento => {
  if (evento.data?.tipo === "ACTUALIZAR") evento.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", evento => {
  evento.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", evento => {
  if (evento.request.method !== "GET") return;
  const url = new URL(evento.request.url);
  url.search = "";
  // Todas las referencias de símbolos (#rayo, #corona…) usan el mismo archivo.
  url.hash = "";
  const clave = url.href === self.registration.scope ? inicio : url.href;
  if (!archivos.includes(clave) && !clave.startsWith(contenido)) return;
  if (local) {
    evento.respondWith(fetch(evento.request,{cache:"no-store"}).catch(async error => {
      const copia = await (await caches.open(CACHE)).match(clave);
      if (!copia) throw error;
      return copia;
    }));
    return;
  }
  evento.respondWith(
    caches.open(CACHE).then(cache => cache.match(clave)).then(r => r || fetch(evento.request)));
});
