import { nivelCastigo, castigoPersonalizado } from "./castigos.js";
import { nivelHumor, nivelesHot, hotDisponible } from "./humor.js";
import { maxJugadores, limpiarNombre as limpiar } from "./jugadores.js";

import { claveLocal } from "./entorno.js";
export const CLAVE_STORAGE = claveLocal("flipp_fase1_configuracion_v1");
export const CLAVE_AVISO_IOS = claveLocal("flipp_aviso_ios_v1");

export const tiposCastigo = [
  {id:"castigo", nombre:"Castigos"},
  {id:"trago", nombre:"Tragos"},
  {id:"personalizado", nombre:"Personalizado"}
];

// Antes de la separación, activar Caos incluía también los roasts.
export function separarRoast(config) {
  if (!config.roastSeparado && Array.isArray(config.categorias) &&
      config.categorias.includes("caos") && !config.categorias.includes("roast")) {
    config.categorias = [...config.categorias,"roast"];
  }
  config.roastSeparado = true;
}

export function migrarEspecial(config,sesion,datos) {
  if (!Array.isArray(config.categorias) || !config.categorias.includes("especial")) return;
  config.categorias = [...new Set(config.categorias.flatMap(k =>
    k==="especial" ? ["traicion","casino","bomba"] : [k]))];
  if (!sesion) return;
  const variantes = {normal:"traicion",casino:"casino",bomba:"bomba"};
  for (const fila of sesion.motor.colas) {
    const [grupo,tipo] = fila[0].split("/");
    if (grupo==="especial" && variantes[tipo]) fila[0]=variantes[tipo]+"/normal";
  }
  for (const [,efecto] of sesion.motor.activos) {
    if (efecto.categorias[0]==="especial") efecto.categorias=["traicion"];
  }
  for (const pantalla of [sesion.pantalla,...sesion.resultados]) {
    if (pantalla.categoriaPrincipal!=="especial") continue;
    const id = variantes[pantalla.subcategoria] ?? "traicion";
    pantalla.categoriaPrincipal=id;
    pantalla.categorias=[id];
    pantalla.color=datos.categorias[id].color;
    if (pantalla.tipo==="normal") pantalla.etiqueta=datos.categorias[id].nombre;
  }
}

export function crearPreferencias(DATA) {
  const jugadores = [];
  const clave = s => s.normalize("NFC").toLocaleLowerCase("es");
  const existe = (s,grupo=jugadores) => grupo.some(n => clave(n) === clave(s));

  let datos = {};
  try { datos = JSON.parse(localStorage.getItem(CLAVE_STORAGE)) || {}; } catch {}
  if (Array.isArray(datos.jugadores)) {
    for (const valor of datos.jugadores) {
      const nombre = typeof valor === "string" ? limpiar(valor) : "";
      if (nombre && !existe(nombre)) jugadores.push(nombre);
      if (jugadores.length === maxJugadores) break;
    }
  }
  const jugables = new Set(DATA.cartas.map(c => c.categorias[0]));
  const disponibles = Object.keys(DATA.categorias).filter(id => jugables.has(id) && id !== "castigo_maximo");
  if (Array.isArray(datos.categorias) && disponibles.includes("roast")) separarRoast(datos);
  migrarEspecial(datos);
  const previas = Array.isArray(datos.categorias) ? datos.categorias : null;
  const categorias = disponibles.filter(id => !previas || previas.includes(id));
  // Antes Hot era una categoría y podía ser la única seleccionada.
  if (!categorias.length) categorias.push("basica");
  const personalizado = castigoPersonalizado(datos.personalizado);
  const intensidad = nivelCastigo(datos.cantidad_castigo).id;
  const ajustes = {
    roastSeparado:true,
    categorias,
    cantidad_castigo:intensidad,
    progresivo:intensidad !== "suave" && datos.progresivo === true,
    personalizado,
    tipo_castigo:datos.tipo_castigo === "personalizado" && personalizado
      ? "personalizado" : datos.tipo_castigo === "trago" ? "trago" : "castigo",
    humor:nivelHumor(datos.humor).id,
    hot:hotDisponible ? nivelesHot.find(n => n.id === datos.hot)?.id ?? (previas?.includes("hot") ? "muy_hot" : "no") : "no"
  };

  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE,JSON.stringify({jugadores,...ajustes}));
    } catch {
      // La partida sigue funcionando aun sin almacenamiento local.
    }
  }
  return {jugadores,ajustes,disponibles,limpiar,existe,guardar};
}
