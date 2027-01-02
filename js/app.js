import { msg, localizarDocumento } from "../locales/index.js";
import { prepararOrientacion } from "./comun/orientacion.js";
import { historialLocal } from "./almacenamiento/memoria.js";
import "./motor/mazo.js";
import { crearMotor } from "./motor/motor.js";
import { iniciarInterfaz } from "./partida/partida.js";
import { prepararBienvenida } from "./menu/bienvenida.js";
import { vigilarActualizaciones } from "./almacenamiento/actualizaciones.js";
import { protegerBordes } from "./comun/navegacion.js";
import { esAdmin, instalada } from "./entorno.js";

import { region, leerDatos } from "./region.js";

function prepararVentana() {
  if (!instalada()) return;
  protegerBordes();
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
  localizarDocumento(document);
  const admin = esAdmin ? await import("../admin/admin.js") : null;
  if (admin) await admin.montarInterfaz();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(vigilarActualizaciones).catch(error =>
      console.warn(msg.noSePudoPrepararElModoSin, error)
    );
  }
  prepararOrientacion();
  const bienvenida = prepararBienvenida();
  const datos = await cargarRegion(leerDatos,region);
  // Desactivar el editor aquí recupera el catálogo y el menú originales.
  const mazosPersonalizados = true;
  if (mazosPersonalizados) {
    try {
      const { instalar } = await import("../personalizados/index.js");
      await instalar(datos);
    } catch (error) {
      console.warn(msg.noSePudieronCargarLosMazosPersonales,error);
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
    msg.noSePudoAbrirElMazoRevisa;
});
