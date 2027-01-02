import { msg } from "../../locales/index.js";
import { $, animar, abrirDialogo } from "../comun/interfaz.js";
import { preferenciasGenerales, guardarGenerales } from "../almacenamiento/generales.js";

import { prepararRegion } from "./region.js";

export function prepararGenerales(borrarHistorial) {
  const lobby=$("lobby"), panel=$("ajustesGenerales"), boton=$("btnAjustesGenerales");
  const estado=$("estadoHistorial"), compartir=$("estadoCompartirFlipp"), enlace=$("enlaceFlipp");
  for (const [id,clave] of [["preferenciaSonido","sonido"],["preferenciaVibracion","vibracion"],["preferenciaPantalla","pantalla"]]) {
    const control=$(id);
    control.checked=preferenciasGenerales[clave];
    control.onchange=()=>{
      preferenciasGenerales[clave]=control.checked;
      estado.textContent=guardarGenerales() ? "" : msg.elAjusteSeAplicaDuranteEstaSesion;
    };
  }
  $("versionGenerales").textContent=msg.version+globalThis.FLIPP_VERSION;
  $("novedades").onclick=()=>abrirDialogo($("dialogoNovedades"));
  prepararRegion();
  prepararSoporte();
  boton.onclick=()=>{
    $("nombreJugador").blur();
    lobby.hidden=true;
    panel.hidden=false;
    estado.textContent=compartir.textContent="";
    enlace.hidden=true;
    panel.querySelector(".scroll").scrollTop=0;
    animar(panel,[{opacity:0,translate:"22px 0"},{opacity:1,translate:"0 0"}]);
    $("volverGenerales").focus({preventScroll:true});
  };
  function volver() {
    panel.hidden=true;
    lobby.hidden=false;
    animar(lobby,[{opacity:0,translate:"-22px 0"},{opacity:1,translate:"0 0"}]);
    boton.focus({preventScroll:true});
  }
  $("volverGenerales").onclick=volver;
  document.addEventListener("keydown",e=>{
    if (e.key==="Escape" && !panel.hidden && !document.querySelector("dialog[open]")) volver();
  });
  const confirmar=$("confirmarHistorial");
  $("borrarHistorial").onclick=()=>abrirDialogo(confirmar);
  $("cancelarHistorial").onclick=()=>confirmar.close();
  $("aceptarHistorial").onclick=()=>{
    confirmar.close();
    estado.textContent=borrarHistorial?.()
      ? msg.historialBorradoSeConservanLosJugadoresY
      : msg.noSePudoBorrarElHistorial;
  };
  $("compartirFlipp").onclick=async()=>{
    const url=new URL("../../",import.meta.url).href;
    enlace.hidden=true;
    compartir.textContent="";
    if (navigator.share) {
      try { await navigator.share({title:"flipp",text:msg.flippJuegoDeFiesta,url}); return; }
      catch (e) { if (e.name==="AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); compartir.textContent=msg.enlaceCopiado; }
    catch {
      enlace.value=url;
      enlace.hidden=false;
      enlace.focus();
      enlace.select();
      compartir.textContent=msg.copiaElEnlaceParaCompartirlo;
    }
  };
}

function prepararSoporte() {
  const panel=$("dialogoSoporte"), mensaje=$("mensajeSoporte"), compartir=$("compartirSoporte");
  const datos=$("datosSoporte"), estado=$("estadoSoporte"), titulo=$("tituloSoporte");
  const borradores={};
  let tipo;
  for (const id of ["sugerencias","problema"]) {
    $(id).onclick=()=>{
      tipo=id;
      titulo.textContent=$(id).textContent.trim();
      mensaje.value=borradores[id] || "";
      mensaje.placeholder=id==="problema" ? msg.queEstabasHaciendoYQueOcurrio : msg.queMejorariasEnFlipp;
      const dispositivo=/iPad|Tablet/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1)
        ? msg.tableta : /Mobi/i.test(navigator.userAgent) ? msg.movil : /Android/i.test(navigator.userAgent) ? msg.tableta : msg.ordenador;
      datos.textContent=id==="problema" ? "flipp "+globalThis.FLIPP_VERSION+" · r"+globalThis.FLIPP_REVISION+" · "+dispositivo : "";
      estado.textContent="";
      compartir.textContent=navigator.share ? msg.compartir : msg.copiar;
      abrirDialogo(panel);
    };
  }
  mensaje.oninput=()=>{
    borradores[tipo]=mensaje.value;
    estado.textContent="";
  };
  $("cerrarSoporte").onclick=()=>panel.close();
  compartir.onclick=async()=>{
    if (!mensaje.value.trim()) {
      estado.textContent=msg.escribeUnMensajePrimero;
      mensaje.focus();
      return;
    }
    const text=[tipo==="problema" ? msg.problemaEnFlipp : msg.sugerenciaParaFlipp,mensaje.value.trim(),datos.textContent].filter(Boolean).join("\n");
    if (navigator.share) {
      try { await navigator.share({text}); return; }
      catch (e) { if (e.name==="AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(text);
      estado.textContent=msg.mensajeCopiado;
    } catch {
      mensaje.focus();
      mensaje.select();
      estado.textContent=msg.copiaElMensajeSeleccionadoParaCompartirlo;
    }
  };
}
