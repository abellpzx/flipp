import { crearPreajustes } from "./preajustes.js";
import { msg, unidades } from "../../locales/index.js";
import { nivelCastigo, castigoPersonalizado } from "../motor/castigos.js";
import { nivelHumor, normalizarPicante } from "../motor/humor.js";
import { modosDisponibles, modoGuardado } from "../menu/modos.js";
import { maxJugadores, limpiarNombre as limpiar } from "../comun/jugadores.js";

import { claveLocal } from "../entorno.js";
import { region } from "../region.js";
export const CLAVE_STORAGE = claveLocal("flipp_fase1_configuracion_v1");
export const CLAVE_AVISO_IOS = claveLocal("flipp_aviso_ios_v1");

// Preferencia reservada para la futura duración de partida. 0 significa sin límite.
export const opcionesRondas = Object.freeze([30,60,100,0]);
export const normalizarMaxRondas = valor => opcionesRondas.find(n=>n===valor || String(n)===valor) ?? 60;

export const tiposCastigo = [
  {id:"castigo", nombre:msg.castigos},
  {id:"personalizado", nombre:msg.personalizado}
];

// Antes de la separación, activar Caos incluía también los roasts.
export function separarRoast(config) {
  if (!config.roastSeparado && Array.isArray(config.categorias) &&
      config.categorias.includes("caos") && !config.categorias.includes("roast")) {
    config.categorias = [...config.categorias,"roast"];
  }
  config.roastSeparado = true;
}

export function migrarCategorias(config,sesion,datos) {
  if (!Array.isArray(config.categorias)) return;
  // Las cartas de Básica se archivaron. Solo se hereda la selección del mazo.
  if (config.categorias.includes("basica")) {
    config.categorias = [...new Set(config.categorias.map(id => id==="basica" ? "mas_probable" : id))];
  }
  if (!config.categorias.includes("especial")) return;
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
  const clave = s => s.normalize("NFC").toLocaleLowerCase(region);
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
  const preajustes=crearPreajustes(undefined,jugadores);
  jugadores.splice(0,jugadores.length,...preajustes.grupoActivo().jugadores);
  const jugables = new Set(DATA.cartas.map(c => c.categorias[0]));
  const disponibles = Object.keys(DATA.categorias).filter(id => jugables.has(id));
  if (Array.isArray(datos.categorias) && disponibles.includes("roast")) separarRoast(datos);
  migrarCategorias(datos);
  const previas = Array.isArray(datos.categorias) ? datos.categorias : null;
  const opciones = modosDisponibles(disponibles,DATA.categorias);
  const preajuste=(datos.region??"es-ES")!==region && opciones.find(m=>m.id===datos.modo);
  const categorias = preajuste ? [...preajuste.mazos] : previas ? disponibles.filter(id=>previas.includes(id)) : [...(opciones[0]?.mazos ?? disponibles)];
  // El preajuste Flipp anterior dejaba Hardcore fuera. Respetar las mezclas manuales.
  if (datos.modo==="flipp" && disponibles.includes("castigo_maximo") && !categorias.includes("castigo_maximo")) {
    categorias.push("castigo_maximo");
  }
  // Antes Hot era una categoría y podía ser la única seleccionada.
  if (!categorias.length) categorias.push("mas_probable");
  // Tragos deja de ser un preajuste, sin cambiar la elección guardada.
  const personalizado = castigoPersonalizado(datos.tipo_castigo==="trago"
    ? {plural:unidades.trago.other} : datos.personalizado);
  const intensidad = nivelCastigo(datos.cantidad_castigo).id;
  const hot = normalizarPicante(datos.hot ?? (previas?.includes("hot") ? 1 : 0));
  const ajustes = {
    roastSeparado:true,
    categorias,
    cantidad_castigo:intensidad,
    max_rondas:normalizarMaxRondas(datos.max_rondas),
    progresivo:intensidad !== "suave" && datos.progresivo === true,
    personalizado,
    tipo_castigo:["personalizado","trago"].includes(datos.tipo_castigo) && personalizado
      ? "personalizado" : "castigo",
    humor:nivelHumor(datos.humor).id,
    hot,
    modo:modoGuardado(datos.modo,hot,new Set(categorias),opciones)
  };

  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE,JSON.stringify({jugadores,...ajustes,region}));
    } catch {
      // La partida sigue funcionando aun sin almacenamiento local.
    }
  }
  return {jugadores,ajustes,disponibles,limpiar,existe,guardar,preajustes};
}
