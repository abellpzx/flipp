import { msg } from "../../locales/index.js";
import { $, abrirDialogo, notificar } from "../comun/interfaz.js";

export function menuLibre() {
  return !document.hidden && !$("app").inert && !$("lobby").hidden &&
    !document.querySelector("dialog[open]") && !$("nombreJugador").value &&
    document.activeElement !== $("nombreJugador") && $("lobby").getClientRects().length > 0;
}

export function vigilarActualizaciones(registro) {
  const aviso = $("actualizacion");
  const estado = $("estadoActualizacion");
  const mensaje = estado.textContent;
  let aplazada, instalando, limite;
  let ultimaRevision = Date.now();

  function mostrar() {
    const pendiente = registro.waiting;
    if (instalando) return;
    if (!pendiente && aviso.open) aviso.close();
    if (!registro.active || !pendiente || pendiente === aplazada || !menuLibre()) return;
    notificar(estado,mensaje);
    abrirDialogo(aviso);
  }

  function observarInstalacion() {
    const nueva = registro.installing;
    nueva?.addEventListener("statechange",mostrar);
    mostrar();
  }

  function revisar() {
    if (document.hidden) return;
    mostrar();
    if (Date.now() - ultimaRevision < 60000) return;
    ultimaRevision = Date.now();
    registro.update().catch(()=>{}); // Sin red se sigue jugando con la copia instalada.
  }

  function bloquear(valor) {
    $("actualizar").disabled = $("masTarde").disabled = valor;
  }
  function fallo() {
    clearTimeout(limite);
    instalando = null;
    bloquear(false);
    notificar(estado,msg.noSePudoActualizarFlippPuedesVolver,true);
  }
  function activar() {
    if (!instalando) return mostrar();
    if (navigator.serviceWorker.controller !== instalando) return;
    clearTimeout(limite);
    location.reload();
  }
  aviso.oncancel = evento => {
    if (instalando) evento.preventDefault();
    else aplazada = registro.waiting;
  };
  $("masTarde").onclick = () => {
    aplazada = registro.waiting;
    aviso.close();
  };
  $("actualizar").onclick = () => {
    instalando = registro.waiting;
    if (!instalando) return aviso.close();
    bloquear(true);
    notificar(estado,msg.actualizandoFlipp);
    limite = setTimeout(fallo,15000);
    try { instalando.postMessage({tipo:"ACTUALIZAR"}); }
    catch { fallo(); }
  };

  // Solo recargar la pestaña que ha confirmado la actualización.
  navigator.serviceWorker.addEventListener("controllerchange",activar);
  registro.addEventListener("updatefound",observarInstalacion);
  document.addEventListener("visibilitychange",revisar);
  window.addEventListener("pageshow",revisar);
  window.addEventListener("online",revisar);
  $("nombreJugador").addEventListener("blur",()=>setTimeout(mostrar,0));
  const cambios = new MutationObserver(mostrar);
  cambios.observe($("app"),{attributeFilter:["inert"]});
  cambios.observe($("lobby"),{attributeFilter:["hidden"]});
  for (const dialogo of document.querySelectorAll("dialog")) {
    if (dialogo !== aviso) dialogo.addEventListener("close",mostrar);
  }
  new ResizeObserver(mostrar).observe($("lobby"));
  observarInstalacion();
}
