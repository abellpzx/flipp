// El orden de esta lista es también el del carrusel. Solo entran mazos jugables.
export const modos = [
  {
    id:"flipp", nombre:"Flipp", texto:"Un poco de todo para toda la mesa.",
    color:"#D0FA54"
  },
  {
    id:"rompehielos", nombre:"Rompehielos", texto:"Descubre con quién estás jugando.",
    color:"#76E4FF",
    mazos:["mas_probable","yo_nunca","dilema","redes","quien_soy"]
  },
  {
    id:"fiesta", nombre:"Fiesta", texto:"Retos, piques y mucho descontrol.",
    color:"#FF91C8",
    mazos:["mas_probable","yo_nunca","accion","mimica","duelo","virus","regla_global",
      "caos","roast","bomba","casino","fiestas_pueblo","arcade","traicion"]
  },
  {
    id:"trivial", nombre:"Trivial", texto:"¿Quién sabe más de todo el grupo?",
    color:"#FFCD61",
    mazos:["cultura_general","cultura_musica","cultura_cine","cultura_deportes"]
  },
  {
    id:"show", nombre:"Show", texto:"Mímica, voces y cero vergüenza.",
    color:"#C1A1FF",
    mazos:["accion","mimica","tabu","lectura_labios","quien_soy","duelo","caos","arcade"]
  },
  {
    id:"picante", nombre:"Picante", texto:"Confesiones y retos que suben el tono.",
    color:"#FF826F",
    mazos:["mas_probable","yo_nunca","redes","accion","tabu","duelo","bomba","tentacion"]
  }
];

export const personalizado = {
  id:"personalizado", nombre:"Personalizado", texto:"Tu propia mezcla de mazos.",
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
