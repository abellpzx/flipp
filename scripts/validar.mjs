import {fuenteRegional,leer} from "./datos.mjs";
// node scripts/validar.mjs [ruta al mazo]
import {readFileSync} from "node:fs";
import "../js/motor/mazo.js";
import {nivelesHumor, nivelesHot, prepararListas, opcionesHumor} from "../js/motor/humor.js";

function distribucion(cartas,valor) {
  const totales = new Map();
  for (const carta of cartas) {
    const clave = valor(carta);
    totales.set(clave,(totales.get(clave) ?? 0)+1);
  }
  return [...totales].map(([clave,total])=>clave+" ("+total+")").join(", ");
}

function informar(fuente) {
  const variantes = [];
  const datos = leerCartas(fuente,(carta,cantidades)=>variantes.push({carta,cantidades}));
  const {cartas,categorias,variables={}} = datos;
  const limite = nivelesHumor.length;
  const listas = prepararListas(variables,limite);
  const sinUso = new Set(Object.keys(variables));
  const inaccesibles = new Set();
  for (const {carta,cantidades} of variantes) {
    for (const clave of cantidades.keys()) sinUso.delete(clave.slice(1,-1));
    // Probar el nivel máximo con las mismas reglas de humor y Modo Picante del reparto.
    if (!opcionesHumor(carta,cantidades,listas,limite).length) inaccesibles.add(carta.id);
  }

  console.log("Flipp · "+cartas.length+" cartas · "+Object.keys(categorias).length+" categorías");
  console.log("Por categoría principal — "+distribucion(cartas,c=>categorias[c.categorias[0]].nombre));
  console.log("Humor de la plantilla — "+distribucion(cartas,c=>nivelesHumor[c.humor-1]?.nombre ?? "Neutro"));
  console.log("Modo Picante — "+distribucion(cartas,c=>nivelesHot[c.hot].nombre));
  console.log("Mínimo de jugadores — "+distribucion(cartas,c=>c.minJugadores ?? 2));
  console.log("Listas sin usar ("+sinUso.size+" de "+listas.size+") — "+([...sinUso].join(", ") || "ninguna"));
  if (inaccesibles.size) throw new Error("Sin combinación viable de variables, humor y Modo Picante: "+[...inaccesibles].join(", "));
  console.log("Mazo válido. Todas las cartas tienen combinaciones viables.");
}

try {
  if (process.argv[2]) informar(readFileSync(process.argv[2],"utf8"));
  else for (const region of Object.keys(leer("regiones.json").regiones)) {
    console.log(region);
    informar(await fuenteRegional(region));
  }
} catch (error) {
  console.error("Error en el mazo — "+error.message);
  process.exitCode = 1;
}
