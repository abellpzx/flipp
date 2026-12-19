const CLAVE_STORAGE = "flipp_fase1_configuracion_v1";


export function crearPreferencias(DATA) {
  const jugadores = [];
  const categorias = new Set();
  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE,JSON.stringify({jugadores,categorias:[...categorias]}));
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
    if (Array.isArray(datos.jugadores)) {
      for (const valor of datos.jugadores) {
        const nombre = typeof valor === "string" ? limpiar(valor) : "";
        if (nombre && !existe(nombre)) jugadores.push(nombre);
      }
    }
    const seleccion = Array.isArray(datos.categorias) ? datos.categorias : null;
    for (const [id,cat] of Object.entries(DATA.categorias)) {
      const elegida = seleccion ? seleccion.includes(id) : cat.porDefecto;
      if (!cat.multijugador && !cat.activarCon && (cat.siempreActiva || elegida)) categorias.add(id);
    }
  }

  cargar();
  return {jugadores,categorias,limpiar,existe,guardar};
}
