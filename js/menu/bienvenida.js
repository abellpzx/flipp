import { msg } from "../../locales/index.js";
import { $, abrirDialogo, notificar } from "../comun/interfaz.js";
import { CLAVE_STORAGE, CLAVE_AVISO_IOS } from "../almacenamiento/storage.js";

import { CLAVE_PREAJUSTES } from "../almacenamiento/preajustes.js";
import { CLAVE_GENERALES } from "../almacenamiento/generales.js";
import { claveLocal } from "../entorno.js";
import { claveRegion, claveRegional } from "../region.js";
import { mercados } from "../../locales/registro.js";
const CLAVE_BIENVENIDA = claveLocal("flipp_bienvenida_v1");

function prepararAcerca() {
  const version = "v"+globalThis.FLIPP_VERSION;
  $("versionAcerca").textContent = version + " · r" + globalThis.FLIPP_REVISION;
  if (document.documentElement.classList.contains("instalada")) {
    $("instalacion").textContent = msg.estasUsandoFlippDesdeLaPantallaDe;
  }
  const borrar = $("confirmarBorrado");
  $("btnBorrarDatosGeneral").onclick = () => abrirDialogo(borrar);
  $("cancelarBorrado").onclick = () => borrar.close();
  $("confirmarDatos").onclick = () => {
    try {
      for (const codigo of Object.keys(mercados.regiones)) {
        for (const clave of ["flipp_historial_v1","flipp_partida_v1"]) localStorage.removeItem(claveRegional(claveLocal(clave),codigo));
      }
      for (const clave of [claveRegion,CLAVE_STORAGE,CLAVE_BIENVENIDA,CLAVE_AVISO_IOS,CLAVE_GENERALES,CLAVE_PREAJUSTES]) localStorage.removeItem(clave);
      sessionStorage.removeItem(CLAVE_BIENVENIDA);
      location.reload();
    } catch {
      $("errorBorrado").hidden = false;
      notificar($("errorBorrado"),msg.noSeHanPodidoBorrarTodosLos,true);
    }
  };
}

// La carga del mazo puede continuar mientras el menú permanece inactivo.
export function prepararBienvenida() {
  const dialogo = $("dialogoBienvenida");
  const accion = $("btnBienvenida");
  const contenido = $("contenidoBienvenida");
  prepararAcerca();
  let aceptado = false;
  try { aceptado = localStorage.getItem(CLAVE_BIENVENIDA) === "1"; } catch {}
  if (!aceptado) {
    try { aceptado = sessionStorage.getItem(CLAVE_BIENVENIDA) === "1"; } catch {}
  }

  function abrir(evento) {
    dialogo.setAttribute("closedby",aceptado ? "closerequest" : "none");
    if (aceptado) accion.textContent = msg.cerrar;
    $("acerca").hidden = !aceptado;
    $("acerca").open = evento?.currentTarget === $("btnAcerca");
    abrirDialogo(dialogo);
    contenido.scrollTop = 0;
  }

  function esperarLectura() {
    accion.disabled = true;
    accion.textContent = msg.bajaHastaElFinal;
    function comprobarFinal() {
      // Admite el redondeo de scrollTop y el caso en que todo el aviso cabe en pantalla.
      if (!dialogo.open || !contenido.getClientRects().length || contenido.scrollHeight - contenido.clientHeight - contenido.scrollTop > 1) return;
      contenido.removeEventListener("scroll",comprobarFinal);
      window.removeEventListener("resize",comprobarFinal);
      function contar(segundos) {
        if (segundos > 0) {
          accion.textContent = msg.aceptarEn + segundos + " s";
          setTimeout(() => contar(segundos - 1),1000);
        } else {
          accion.textContent = msg.aceptarYContinuar;
          accion.disabled = false;
        }
      }
      contar(3);
    }
    contenido.addEventListener("scroll",comprobarFinal);
    window.addEventListener("resize",comprobarFinal);
    comprobarFinal();
  }
  $("btnFlipp").onclick = abrir;
  $("btnAcerca").onclick = abrir;
  dialogo.oncancel = evento => {
    if (!aceptado) evento.preventDefault();
  };
  dialogo.onclose = () => {
    // Algunos navegadores pueden cerrar el diálogo con el gesto de retroceso.
    if (!aceptado && !dialogo.open) abrir();
  };
  return new Promise(continuar => {
    accion.onclick = () => {
      if (accion.disabled) return;
      if (!aceptado) {
        aceptado = true;
        try { localStorage.setItem(CLAVE_BIENVENIDA,"1"); }
        catch {
          try { sessionStorage.setItem(CLAVE_BIENVENIDA,"1"); }
          catch { /* La aceptación se conserva en memoria mientras dure esta página. */ }
        }
        continuar();
      }
      dialogo.close();
    };
    if (aceptado) continuar();
    else {
      abrir();
      esperarLectura();
    }
  });
}
