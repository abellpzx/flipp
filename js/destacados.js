// El mazo usa «15 s» para los plazos de juego y escribe las duraciones narrativas con palabras.
const patron = /\b(?:(\d+ +s)|\d+ +(\p{L}+)|castigo máximo)(?![\p{L}\d_])/giu;
const svg = "http://www.w3.org/2000/svg";

function destacarTexto(destino,texto,unidades) {
  let inicio = 0;
  for (const match of texto.matchAll(patron)) {
    if (match[2] && !unidades.has(match[2].toLowerCase())) continue;
    const tiempo = Boolean(match[1]);
    const marca = document.createElement("span");
    marca.className = tiempo ? "tiempo-destacado" : "castigo-destacado";
    const icono = document.createElementNS(svg,"svg");
    const uso = document.createElementNS(svg,"use");
    uso.setAttribute("href",tiempo ? "#cronometro" : "#llama");
    icono.setAttribute("aria-hidden","true");
    icono.append(uso);
    marca.append(icono,match[0]);
    destino.append(texto.slice(inicio,match.index),marca);
    inicio = match.index + match[0].length;
  }
  destino.append(texto.slice(inicio));
}

export function crearDestacador(personalizado) {
  const unidades = new Set(["castigo","castigos","trago","tragos"]);
  if (personalizado) {
    unidades.add(personalizado.singular);
    unidades.add(personalizado.plural);
  }
  return (nodo,texto,fragmentos) => escribirDestacados(nodo,texto,fragmentos,unidades);
}

function escribirDestacados(nodo,texto,fragmentos,unidades) {
  const salida = document.createDocumentFragment();
  // Cantidad y unidad llegan por separado. Unirlas sin interpretar los nombres como reglas.
  let pendiente = fragmentos?.length ? "" : texto;
  for (const parte of fragmentos || []) {
    if (parte.tipo !== "jugador") {
      pendiente += parte.valor;
      continue;
    }
    destacarTexto(salida,pendiente,unidades);
    pendiente = "";
    const jugador = document.createElement("span");
    jugador.className = "nombre-destacado";
    jugador.textContent = parte.valor;
    salida.append(jugador);
  }
  destacarTexto(salida,pendiente,unidades);
  nodo.replaceChildren(salida);
}
