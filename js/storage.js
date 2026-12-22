import { nivelCastigo, castigoPersonalizado } from "./castigos.js";
import { nivelHumor, nivelesHot } from "./humor.js";

const CLAVE_STORAGE = "flipp_fase1_configuracion_v1";

export const tiposCastigo = [
  {id:"castigo", nombre:"Castigos"},
  {id:"trago", nombre:"Tragos"},
  {id:"personalizado", nombre:"Personalizado"}
];

export function crearPreferencias(DATA) {
  const jugadores = [];
  const limpiar = s => s.trim().replace(/\s+/g," ").slice(0,24);
  const clave = s => s.normalize("NFC").toLocaleLowerCase("es");
  const existe = s => jugadores.some(n => clave(n) === clave(s));

  let datos = {};
  try { datos = JSON.parse(localStorage.getItem(CLAVE_STORAGE)) || {}; } catch {}
  if (Array.isArray(datos.jugadores)) {
    for (const valor of datos.jugadores) {
      const nombre = typeof valor === "string" ? limpiar(valor) : "";
      if (nombre && !existe(nombre)) jugadores.push(nombre);
    }
  }
  const disponibles = Object.keys(DATA.categorias).filter(id => {
    const cat = DATA.categorias[id];
    return !cat.multijugador && !cat.activarCon && id !== "castigo_maximo";
  });
  const previas = Array.isArray(datos.categorias) ? datos.categorias : null;
  const categorias = disponibles.filter(id => !previas || previas.includes(id) || DATA.categorias[id].siempreActiva);
  // Antes Hot era una categoría y podía ser la única seleccionada.
  if (!categorias.length) categorias.push("basica");
  const personalizado = castigoPersonalizado(datos.personalizado);
  const intensidad = nivelCastigo(datos.cantidad_castigo).id;
  const ajustes = {
    categorias,
    cantidad_castigo:intensidad,
    progresivo:intensidad !== "suave" && datos.progresivo === true,
    personalizado,
    tipo_castigo:datos.tipo_castigo === "personalizado" && personalizado
      ? "personalizado" : datos.tipo_castigo === "trago" ? "trago" : "castigo",
    humor:nivelHumor(datos.humor).id,
    hot:nivelesHot.find(n => n.id === datos.hot)?.id ?? (previas?.includes("hot") ? "muy_hot" : "no")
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
