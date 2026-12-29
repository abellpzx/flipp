import { historialLocal } from "./memoria.js";
import "./mazo.js";
import { crearMotor } from "./motor.js";
import { iniciarInterfaz } from "./partida.js";
import { prepararBienvenida } from "./bienvenida.js";
import { vigilarActualizaciones } from "./actualizaciones.js";
import { esAdmin } from "./entorno.js";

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
  const admin = esAdmin ? await import("../admin/admin.js") : null;
  if (admin) await admin.montarInterfaz();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(vigilarActualizaciones).catch(error =>
      console.warn("No se pudo preparar el modo sin conexión.", error)
    );
  }
  const bienvenida = prepararBienvenida();
  const respuesta = await fetch(new URL("../data/cartas.jsonc",import.meta.url));
  if (!respuesta.ok) throw new Error("No se pudo leer el mazo.");
  const datos = globalThis.leerCartas(await respuesta.text());
  // Desactivar el editor aquí recupera el catálogo y el menú originales.
  const mazosPersonalizados = true;
  if (mazosPersonalizados) {
    try {
      const { instalar } = await import("../personalizados/index.js");
      await instalar(datos);
    } catch (error) {
      console.warn("No se pudieron cargar los mazos personales.",error);
    }
  }
  await bienvenida;
  const revision = admin?.prepararRevision(datos);
  iniciarInterfaz(datos, crearMotor(datos,undefined,historialLocal,revision?.capturar),revision);
  document.getElementById("app").removeAttribute("inert");
}

iniciar().catch(error => {
  console.error(error);
  (document.getElementById("mensajeJugadores") ?? document.querySelector("body > [role=status]")).textContent =
    "No se pudo abrir el mazo. Revisa data/cartas.jsonc y la conexión.";
});
