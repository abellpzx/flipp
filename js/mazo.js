// Funciona tanto en la página como en el service worker.
// Respeta textos entre comillas, incluidos enlaces, barras y comillas escapadas.
globalThis.leerCartas = function leerCartas(fuente) {
  const json = fuente.replace(/^\uFEFF/,"")
    .replace(/"(?:\\.|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
      parte => parte.startsWith('"') ? parte : parte.replace(/[^\r\n]/g," "))
    .replace(/"(?:\\.|[^"\\])*"|,(?=\s*[\]}])/g, parte => parte === "," ? "" : parte);
  const datos = JSON.parse(json);
  if (!datos?.categorias?.basica || !Array.isArray(datos.cartas) || !datos.cartas.length) {
    throw new Error("Faltan cartas o categorías.");
  }
  for (const [id,lista] of Object.entries(datos.variables || {})) {
    if (!/^[a-z][a-z_0-9]*$/.test(id) || !Array.isArray(lista) || lista.some(v => typeof v !== "string")) {
      throw new Error("Revisa la lista " + id);
    }
  }
  const ids = new Set();
  for (const c of datos.cartas) {
    if (!c?.id || ids.has(c.id) || typeof c.texto !== "string" || !c.texto.trim() ||
        !Array.isArray(c.categorias) || !c.categorias.length ||
        c.categorias.some(k => !Object.prototype.hasOwnProperty.call(datos.categorias,k)) ||
        (c.minJugadores !== undefined && (!Number.isInteger(c.minJugadores) || c.minJugadores < 2)) ||
        (c.pista !== undefined && (typeof c.pista !== "string" || !c.pista.trim())) ||
        (c.textoFin !== undefined && typeof c.textoFin !== "string")) {
      throw new Error("Carta incorrecta o repetida: " + c?.id);
    }
    ids.add(c.id);
  }
  return datos;
};
