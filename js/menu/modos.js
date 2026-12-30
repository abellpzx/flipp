import { textosModo } from "../../locales/index.js";

// El orden de esta lista es también el del carrusel. Solo entran mazos jugables.
export const modos = [
  {
    id:"flipp", ...textosModo.flipp,
    color:"#D0FA54"
  },
  {
    id:"rompehielos", ...textosModo.rompehielos,
    color:"#76E4FF",
    mazos:["mas_probable","yo_nunca","dilema","redes","quien_soy"]
  },
  {
    id:"fiesta", ...textosModo.fiesta,
    color:"#FF91C8",
    mazos:["mas_probable","yo_nunca","accion","mimica","duelo","virus","regla_global",
      "caos","roast","bomba","casino","fiestas_pueblo","arcade","traicion"]
  },
  {
    id:"trivial", ...textosModo.trivial,
    color:"#FFCD61",
    mazos:["cultura_general","cultura_musica","cultura_cine","cultura_deportes"]
  },
  {
    id:"show", ...textosModo.show,
    color:"#C1A1FF",
    mazos:["accion","mimica","tabu","lectura_labios","quien_soy","duelo","caos","arcade"]
  },
  {
    id:"picante", ...textosModo.picante,
    color:"#FF826F",
    mazos:["mas_probable","yo_nunca","redes","accion","tabu","duelo","bomba","tentacion"]
  }
];

export const personalizado = {
  id:"personalizado", ...textosModo.personalizado,
  color:"#9EBBFF"
};

export function modosDisponibles(disponibles,categorias) {
  const oficiales = disponibles.filter(id=>!categorias[id]?.personalizada);
  return modos.map(m=>({...m,mazos:m.mazos ? m.mazos.filter(id=>oficiales.includes(id)) : oficiales}))
    .filter(m=>m.mazos.length);
}

export function coincide(modo,seleccion) {
  return modo.mazos.length===seleccion.size && modo.mazos.every(id=>seleccion.has(id));
}

// Un ajuste antiguo nunca activa por sí solo el reparto especial de Picante.
export function modoGuardado(id,hot,seleccion,opciones) {
  const modo=opciones.find(m=>m.id===(id ?? "flipp"));
  return modo && coincide(modo,seleccion) && (modo.id!=="picante" || hot) ? modo.id : personalizado.id;
}
