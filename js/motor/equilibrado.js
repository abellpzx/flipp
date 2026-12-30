// Parámetros de la partida local. El peso de cada categoría se define en el mazo.
export const equilibrio = {
  candidatos:2,
  maxVirus:n => Math.floor(n / 2) + 1,
  maxMisiones:n => Math.ceil(n / 2),
  maxReglas:3,
  cargaMaxima:6,
  variantes:{normal:80, mision:20},
  dilema:{prefieres:35, conoces:30, precio:20, mente_colectiva:15},
  redes:{notas:25, mensajes:25, audios:20, inspeccion:20, control_remoto:10}
};

export const esMinijuego = id => ["casino","traicion","arcade","bomba"].includes(id);
const esperas = {normal:650, especial:900, hardcore:1200, fin:350, resultado:500};

export function esperaPantalla(pantalla, juegoTerminado = false) {
  if (juegoTerminado) return esperas.resultado;
  const {tipo,categoriaPrincipal} = pantalla;
  if (tipo === "limite") return esperas.fin;
  if (tipo === "cierre") {
    return categoriaPrincipal === "virus" || categoriaPrincipal === "regla_global"
      ? esperas.fin : esperas.resultado;
  }
  if (categoriaPrincipal === "castigo_maximo") return esperas.hardcore;
  return esMinijuego(categoriaPrincipal) ? esperas.especial : esperas.normal;
}

// Tres importes distintos incluso en Suave. El máximo de la intensidad sigue vigente.
export function importesTraidor(cantidad) {
  const completo = Math.max(3,cantidad);
  return {pacto:Math.round(completo / 4), doble:Math.round(2 * completo / 3), completo};
}

// Muestreo sin reemplazo. El primer candidato gana los empates al azar.
export function elegirJugador(candidatos, ultima, totalJugadores) {
  const n = Math.min(totalJugadores === 2 ? 1 : equilibrio.candidatos,candidatos.length);
  let elegido;
  for (let i=0; i<n; i++) {
    const j = i + Math.floor(Math.random() * (candidatos.length - i));
    [candidatos[i],candidatos[j]] = [candidatos[j],candidatos[i]];
    const nombre = candidatos[i];
    if (i === 0 || (ultima.get(nombre) ?? 0) < (ultima.get(elegido) ?? 0)) elegido = nombre;
  }
  return elegido;
}
