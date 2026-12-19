import "./mazo.js";
import { crearMotor } from "./motor.js";
import { iniciarInterfaz } from "./ui.js";

function sesionLocal(datos) {
  const motor = crearMotor(datos);
  const esHost = true;

  // Fase 2. Sustituir este adaptador por el cliente WebSocket.
  async function pedirSiguienteCarta(indice) {
    return motor.siguienteCarta(indice);
  }

  return {esHost, iniciarPartida:motor.iniciar, finalizarPartida:motor.finalizar, pedirSiguienteCarta};
}

async function iniciar() {
  const respuesta = await fetch("./data/cartas.jsonc");
  if (!respuesta.ok) throw new Error("No se pudo leer el mazo.");
  const datos = globalThis.leerCartas(await respuesta.text());
  if (!datos.categorias?.basica || !datos.cartas?.length) throw new Error("Mazo incompleto.");
  iniciarInterfaz(datos, sesionLocal(datos));
  document.getElementById("app").removeAttribute("inert");
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(error =>
    console.warn("No se pudo preparar el modo sin conexión.", error)
  );
}

iniciar().catch(error => {
  console.error(error);
  document.getElementById("mensajeJugadores").textContent =
    "No se pudo abrir el mazo. Revisa data/cartas.jsonc y la conexión.";
});
