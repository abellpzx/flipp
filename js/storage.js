import { nivelCastigo } from "./castigos.js";

const CLAVE_STORAGE = "flipp_fase1_configuracion_v1";


export function crearPreferencias(DATA) {
  const jugadores = [];
  const categorias = new Set();
  let cantidad_castigo;
  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE,JSON.stringify({jugadores,categorias:[...categorias],cantidad_castigo}));
    } catch {
      // Algunos navegadores restringen el almacenamiento en archivos locales.
    }
  }

  const limpiar = s => s.trim().replace(/\s+/g," ").slice(0,24);
  const clave = s => s.normalize("NFC").toLocaleLowerCase("es");
  const existe = s => jugadores.some(n => clave(n) === clave(s));

  function cargar() {
    let datos = {};
    try { datos = JSON.parse(localStorage.getItem(CLAVE_STORAGE)) || {}; } catch {}
    cantidad_castigo = nivelCastigo(datos.cantidad_castigo).id;
    if (Array.isArray(datos.jugadores)) {
      for (const valor of datos.jugadores) {
        const nombre = typeof valor === "string" ? limpiar(valor) : "";
        if (nombre && !existe(nombre)) jugadores.push(nombre);
      }
    }
    const seleccion = Array.isArray(datos.categorias) ? datos.categorias : null;
    for (const [id,cat] of Object.entries(DATA.categorias)) {
      if (id === "castigo_maximo") continue;
      const elegida = seleccion ? seleccion.includes(id) : cat.porDefecto;
      if (!cat.multijugador && !cat.activarCon && (cat.siempreActiva || elegida)) categorias.add(id);
    }
    // Partidas antiguas que solo tenían seleccionada la categoría retirada.
    if (!categorias.size && seleccion?.includes("castigo_maximo")) categorias.add("basica");
  }

  cargar();
  return {
    jugadores,categorias,limpiar,existe,guardar,
    get cantidad_castigo() { return cantidad_castigo; },
    set cantidad_castigo(id) {
      cantidad_castigo = nivelCastigo(id).id;
      guardar();
    }
  };
}
