const admin = self.flippAdmin === true;
const raiz = new URL(admin ? "../" : "./",self.registration.scope);
const ruta = nombre => new URL(nombre,raiz).href;
importScripts(ruta("js/version.js"),ruta("js/mazo.js"));
// La versión y la revisión de caché se publican desde js/version.js.
// En local se recarga el código desde disco sin esperar al cierre de otras pestañas.
const local = ["localhost","127.0.0.1","[::1]"].includes(self.location.hostname);
const PREFIJO = admin ? "flipp-admin-estatico-" : "flipp-estatico-";
const CACHE = PREFIJO + "v" + globalThis.FLIPP_VERSION + "-r" + globalThis.FLIPP_REVISION;
const inicio = ruta(admin ? "admin/index.html" : "index.html");
const mazo = ruta("data/cartas.jsonc");
const archivos = [
  "personalizados/archivo.js","personalizados/index.js","personalizados/modelo.js","personalizados/editor.js","personalizados/estilos.css",
  ...(admin ? ["admin/index.html","admin/manifest.json","admin/inicio.js","admin/admin.js","admin/revisiones.js",
    "admin/admin.css","admin/icon-192.png","admin/icon-512.png","admin/apple-touch-icon.png"] : []),
  "js/entorno.js","js/reloj.js","js/modos.js","js/carrusel.js","css/modos.css","icons/modos.svg",
  "js/historias.js","js/imagen.js",
  "js/jugadores.js","js/baraja.js",
  "index.html","manifest.json","css/styles.css","js/app.js","js/version.js","js/sesion.js","js/resumen.js","js/compartir.js","js/partida.js","js/destacados.js",
  "js/interfaz.js","js/menu.js","js/ajustes.js","js/pausa.js","js/finPartida.js","js/bienvenida.js","js/actualizaciones.js",
  "js/mazo.js","js/storage.js","js/motor.js","js/memoria.js","js/selector.js","js/variables.js","js/equilibrado.js","js/juegos.js","js/castigos.js","js/humor.js","data/cartas.jsonc","icons/icon-192.png",
  "icons/icon-512.png","icons/apple-touch-icon.png","icons/fondos.svg"
].map(ruta);

self.addEventListener("install", evento => {
  evento.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(archivos.map(url => new Request(url,{cache:"reload"})))
      .then(async () => globalThis.leerCartas(await (await cache.match(mazo)).text()))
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

// Refrescar el mazo al abrir la app. Sin red, mantener la última copia válida.
async function leerMazo() {
  const cache = await caches.open(CACHE);
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 3500);
  try {
    const respuesta = await fetch(mazo,{cache:"no-cache",signal:controlador.signal});
    if (respuesta.ok) {
      globalThis.leerCartas(await respuesta.clone().text());
      await cache.put(mazo,respuesta.clone());
      return respuesta;
    }
  } catch { /* Se usa la copia local. */ }
  finally { clearTimeout(limite); }
  return (await cache.match(mazo)) || Response.error();
}

self.addEventListener("fetch", evento => {
  if (evento.request.method !== "GET") return;
  const url = new URL(evento.request.url);
  url.search = "";
  // Todas las referencias de símbolos (#rayo, #corona…) usan el mismo archivo.
  url.hash = "";
  const clave = url.href === self.registration.scope ? inicio : url.href;
  if (!archivos.includes(clave)) return;
  if (local && clave !== mazo) {
    evento.respondWith(fetch(evento.request,{cache:"no-store"}).catch(async error => {
      const copia = await (await caches.open(CACHE)).match(clave);
      if (!copia) throw error;
      return copia;
    }));
    return;
  }
  evento.respondWith(clave === mazo ? leerMazo() :
    caches.open(CACHE).then(cache => cache.match(clave)).then(r => r || fetch(evento.request)));
});
