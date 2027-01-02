import { unidades as etiquetas } from "../../locales/index.js";
// El mazo usa «15 s» para los plazos de juego y escribe las duraciones narrativas con palabras.
const cifra = String.raw`[+-]?\d+(?:[.,]\d+)*`;
const unidad = /(?:\p{Sc}|[%‰]|°[CF]?|(?:euros?|dólares?|céntimos?|segundos?|minutos?|horas?|días?|semanas?|mes(?:es)?|años?|metros?|centímetros?|kilómetros?|kilos?|litros?|km\/h|m\/s|[kcm]?m[²³]?|kg|mg|g|ml|cl|l|ms|s|min|h|kcal|MB|GB)(?![\p{L}\d_]))/iu;
const medida = String.raw`(?:\p{Sc}[ \t]*${cifra}|${cifra}[ \t]*${unidad.source})`;
const antesDeCierre = /[\p{L}\p{M}\d]+(?=[ \t]*[.,;:!?…»”’)\]}]+(?:\s|$))/u;
const grupos = new RegExp(`${medida}|${antesDeCierre.source}`,"giu");
const svg = "http://www.w3.org/2000/svg";

// Reutilizar la agrupación de signos sin añadir color ni iconos al texto normal.
function agregarTexto(destino,texto) {
  let inicio = 0;
  for (const match of texto.matchAll(grupos)) {
    const tramo = document.createElement("span");
    tramo.textContent = match[0];
    destino.append(texto.slice(inicio,match.index),tramo);
    inicio = match.index + match[0].length;
  }
  destino.append(texto.slice(inicio));
}

function destacarTexto(destino,texto,unidades) {
  let inicio = 0;
  for (const match of texto.matchAll(unidades.patron)) {
    const tiempo = Boolean(match[1]);
    const marca = document.createElement("span");
    marca.className = tiempo ? "tiempo-destacado" : "castigo-destacado";
    const icono = document.createElementNS(svg,"svg");
    const uso = document.createElementNS(svg,"use");
    uso.setAttribute("href",tiempo ? "#cronometro" : "#llama");
    icono.setAttribute("aria-hidden","true");
    icono.append(uso);
    const etiqueta = document.createElement("span");
    etiqueta.textContent = match[0];
    marca.append(icono,etiqueta);
    agregarTexto(destino,texto.slice(inicio,match.index));
    destino.append(marca);
    inicio = match.index + match[0].length;
  }
  agregarTexto(destino,texto.slice(inicio));
}

export function crearDestacador(personalizado) {
  const nombres=[...Object.values(etiquetas.castigo),...Object.values(etiquetas.trago),personalizado?.plural,personalizado?.singular]
    .filter(Boolean).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).sort((a,b)=>b.length-a.length);
  const unidades={patron:new RegExp("\\b(?:(\\d+ +s)|\\d+ +(?:× +)?(?:"+nombres.join("|")+")|castigo máximo)(?![\\p{L}\\p{M}\\d_])","giu")};
  return (nodo,texto,fragmentos,crearTimer) => escribirDestacados(nodo,texto,fragmentos,unidades,crearTimer);
}

// Agrupar en el DOM conserva la puntuación fuera del color del destacado.
// No insertar caracteres invisibles ni atravesar saltos de línea del mazo.
function agruparSignos(salida) {
  salida.normalize();
  for (const marca of Array.from(salida.children)) {
    const antes = marca.previousSibling, despues = marca.nextSibling;
    const apertura = antes?.data?.match(/[¿¡«“‘"'([{]+$/u)?.[0];
    const cierre = despues?.data?.match(/^[ \t]*[.,;:!?…»”’"')\]}]+/u)?.[0];
    const grupo = document.createElement("span");
    grupo.className = "grupo-destacado";
    marca.replaceWith(grupo);
    if (apertura) {
      antes.data = antes.data.slice(0,-apertura.length);
      grupo.append(apertura);
    }
    grupo.append(marca);
    if (cierre) {
      despues.data = despues.data.slice(cierre.length);
      const signos = document.createElement("span");
      signos.className = "cierre-destacado";
      signos.textContent = cierre;
      grupo.append(signos);
    }
  }
}

function escribirDestacados(nodo,texto,fragmentos,unidades,crearTimer) {
  const salida = document.createDocumentFragment();
  // Cantidad y unidad llegan por separado. Unirlas sin interpretar los nombres como reglas.
  let pendiente = fragmentos?.length ? "" : texto;
  for (const parte of fragmentos || []) {
    if (parte.tipo !== "jugador" && !(parte.tipo==="timer" && crearTimer)) {
      pendiente += parte.valor;
      continue;
    }
    destacarTexto(salida,pendiente,unidades);
    pendiente = "";
    if (parte.tipo==="timer") {
      salida.append(crearTimer(parte.segundos));
      continue;
    }
    const jugador = document.createElement("span");
    jugador.className = "nombre-destacado";
    jugador.textContent = parte.valor;
    salida.append(jugador);
  }
  destacarTexto(salida,pendiente,unidades);
  agruparSignos(salida);
  nodo.replaceChildren(salida);
}
