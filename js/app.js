import "./mazo.js";
import { crearMotor } from "./motor.js";
import { iniciarInterfaz, prepararBienvenida } from "./ui.js";

// Configurar la ventana antes de esperar al mazo, también sin conexión.
async function prepararVentana() {
  const app = document.getElementById("app");
  function orientarMenu() {
    // Durante el giro iOS puede actualizar el ángulo y la ventana en distinto orden.
    const angulo = window.orientation || screen.orientation?.angle || 0;
    const deLado = Math.abs(angulo) === 90 || angulo === 270;
    app.classList.toggle("giro-inverso",angulo === -90 || angulo === 270);

    // El teclado acorta la ventana sin ensancharla. Conservar esa excepción
    // hasta que se cierre, incluso si el campo ya ha perdido el foco.
    const escribiendo = document.activeElement?.type === "text" || app.classList.contains("teclado-vertical");
    const teclado = escribiendo && !deLado && innerWidth > innerHeight &&
      innerWidth <= Math.min(screen.width,screen.height) + 1;
    app.classList.toggle("teclado-vertical",teclado);
  }
  orientarMenu();
  app.addEventListener("focusin",orientarMenu);
  app.addEventListener("focusout",orientarMenu);
  window.addEventListener("resize",orientarMenu);
  screen.orientation?.addEventListener?.("change",orientarMenu);
  window.addEventListener("orientationchange",orientarMenu);
  window.addEventListener("pageshow",orientarMenu);

  const instalada = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  if (!instalada) return;
  document.documentElement.classList.add("instalada");
  document.querySelector('meta[name="viewport"]').content += ", maximum-scale=1, user-scalable=no";

  // WebKit puede reconocer el pellizco aunque se haya limitado la escala.
  const impedirZoom = evento => evento.preventDefault();
  for (const tipo of ["gesturestart","gesturechange"]) {
    document.addEventListener(tipo,impedirZoom,{passive:false});
  }

  // Pedir un solo bloqueo para toda la sesión. Las cartas giran dentro de la ventana.
  if (navigator.maxTouchPoints && screen.orientation?.lock) {
    try { await screen.orientation.lock("portrait-primary"); }
    catch { /* Sin permiso para bloquear, el giro lo resuelve CSS. */ }
  }
}

prepararVentana();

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
  const bienvenida = prepararBienvenida();
  const respuesta = await fetch("./data/cartas.jsonc");
  if (!respuesta.ok) throw new Error("No se pudo leer el mazo.");
  const datos = globalThis.leerCartas(await respuesta.text());
  if (!datos.categorias?.basica || !datos.cartas?.length) throw new Error("Mazo incompleto.");
  iniciarInterfaz(datos, sesionLocal(datos));
  await bienvenida;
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
