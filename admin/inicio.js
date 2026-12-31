// Al abrir Admin por primera vez, el worker de una versión anterior de Flipp
// podría devolver su propio app.js. Esperar al worker de esta ruta en ese caso.
async function iniciar() {
  const sw=navigator.serviceWorker;
  const url=new URL("./sw.js",import.meta.url);
  if (sw?.controller && sw.controller.scriptURL!==url.href) {
    const registro=await sw.register(url,{updateViaCache:"none"});
    const nuevo=registro.active ?? registro.installing ?? registro.waiting;
    if (!nuevo) throw Error("No se pudo instalar flipp Admin.");
    if (nuevo.state!=="activated") await new Promise((resolve,reject)=>{
      function comprobar() {
        if (nuevo.state==="activated") resolve();
        if (nuevo.state==="redundant") reject(Error("Instalación interrumpida."));
      }
      nuevo.addEventListener("statechange",comprobar);
      comprobar();
    });
    if (sw.controller?.scriptURL!==url.href) return location.reload();
  }
  await import("../js/version.js");
  await import("../js/app.js");
}

iniciar().catch(error=>{
  console.error(error);
  document.getElementById("cargaAdmin").textContent="No se pudo iniciar flipp Admin. Comprueba la conexión y vuelve a abrir la app.";
});
