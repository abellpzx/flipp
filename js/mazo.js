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
  const nivelValido = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
  const perfilValido = perfil => perfil === undefined || ["acumulativo","bajo","normal","alto"].includes(perfil);
  for (const [id,categoria] of Object.entries(datos.categorias)) {
    if (!perfilValido(categoria.perfilCastigo)) throw new Error("Revisa el perfil de castigo de " + id);
    if (categoria.peso !== undefined && (!Number.isFinite(categoria.peso) || categoria.peso <= 0)) {
      throw new Error("Revisa el peso de " + id);
    }
  }
  for (const [id,grupos] of Object.entries(datos.variables || {})) {
    if (!/^[a-z][a-z_0-9]*$/.test(id) || !grupos || typeof grupos !== "object" || Array.isArray(grupos) ||
        !nivelValido(grupos.hot ?? 0,2)) {
      throw new Error("Revisa la lista " + id);
    }
    const vistos = new Set();
    for (const [nivel,valores] of Object.entries(grupos)) {
      if (nivel === "hot") continue;
      if (!/^[0-4]$/.test(nivel) || !Array.isArray(valores)) throw new Error("Revisa el nivel de " + id);
      for (const valor of valores) {
        if (typeof valor !== "string" || !valor.trim() || vistos.has(valor.trim())) {
          throw new Error("Valor vacío o repetido en " + id);
        }
        vistos.add(valor.trim());
      }
    }
  }
  const ids = new Set();
  for (const c of datos.cartas) {
    if (!c?.id || ids.has(c.id) || typeof c.texto !== "string" || !c.texto.trim() ||
        !Array.isArray(c.categorias) || !c.categorias.length ||
        c.categorias.some(k => !Object.prototype.hasOwnProperty.call(datos.categorias,k)) ||
        !nivelValido(c.humor,4) || !nivelValido(c.hot,2) || !perfilValido(c.perfilCastigo) ||
        (c.afectados !== undefined && (c.categorias[0] !== "virus" || c.juego === "mision" ||
          c.afectados !== 2 || !c.texto.includes("{J1}") || !c.texto.includes("{J2}"))) ||
        (c.textoSoloReglas !== undefined && (c.categorias[0] !== "regla_global" ||
          typeof c.textoSoloReglas !== "string" || !c.textoSoloReglas.trim())) ||
        (c.minJugadores !== undefined && (!Number.isInteger(c.minJugadores) || c.minJugadores < 2)) ||
        (c.pista !== undefined && (typeof c.pista !== "string" || !c.pista.trim())) ||
        (c.detalle !== undefined && (typeof c.detalle !== "string" || !c.detalle.trim())) ||
        (c.actuacion !== undefined && (!["individual","pareja"].includes(c.actuacion) || c.categorias[0] !== "mimica")) ||
        ((c.actuacion || c.categorias[0] === "tabu") && !c.pista) ||
        (c.textoFin !== undefined && typeof c.textoFin !== "string")) {
      throw new Error("Carta incorrecta o repetida: " + c?.id);
    }
    ids.add(c.id);
  }
  return datos;
};
