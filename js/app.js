import { historialLocal } from "./memoria.js";
import "./mazo.js";
import { crearMotor } from "./motor.js";
import { iniciarInterfaz } from "./partida.js";
import { prepararBienvenida } from "./bienvenida.js";
import { vigilarActualizaciones } from "./actualizaciones.js";

function prepararVentana() {
  const instalada = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  if (!instalada) return;
  document.documentElement.classList.add("instalada");
  document.querySelector('meta[name="viewport"]').content += ", maximum-scale=1, user-scalable=no";

  // WebKit puede reconocer el pellizco aunque se haya limitado la escala.
  const impedirZoom = evento => evento.preventDefault();
  for (const tipo of ["gesturestart","gesturechange"]) {
    document.addEventListener(tipo,impedirZoom,{passive:false});
  }
}

prepararVentana();

async function iniciar() {
  const bienvenida = prepararBienvenida();
  const respuesta = await fetch("./data/cartas.jsonc");
  if (!respuesta.ok) throw new Error("No se pudo leer el mazo.");
  const datos = globalThis.leerCartas(await respuesta.text());
  await bienvenida;
  iniciarInterfaz(datos, crearMotor(datos,undefined,historialLocal));
  document.getElementById("app").removeAttribute("inert");
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(vigilarActualizaciones).catch(error =>
    console.warn("No se pudo preparar el modo sin conexión.", error)
  );
}

iniciar().catch(error => {
  console.error(error);
  document.getElementById("mensajeJugadores").textContent =
    "No se pudo abrir el mazo. Revisa data/cartas.jsonc y la conexión.";
});
