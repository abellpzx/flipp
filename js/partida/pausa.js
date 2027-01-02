import { msg } from "../../locales/index.js";
import { $, abrirDialogo, duracion } from "../comun/interfaz.js";
import { pintarJugadores } from "../menu/menu.js";
import { actualizarEntrada, maxJugadores } from "../comun/jugadores.js";

export function prepararPausa({jugadores,limpiar,existe},{alPausar,alContinuar,guardarGrupo,finalizarConResumen}) {
  const dialogo = $("dialogoPausa");
  let borrador;
  function seccion(id) {
    for (const k of ["pausa","gestion","confirmacion"]) $(k).hidden=k!==id;
    const titulo=$(id).querySelector("h2");
    dialogo.setAttribute("aria-labelledby",titulo.id);
    dialogo.scrollTop=0;
    if (dialogo.open) $(id).querySelector("button").focus({preventScroll:true});
  }

  function continuar() {
    dialogo.close();
    alContinuar();
  }

  function abrir(rondas,tiempo) {
    if (dialogo.open) return;
    seccion("pausa");
    $("datosPausa").textContent=msg.ronda+rondas+" · "+jugadores.length+msg.jugadores3+duracion(tiempo);
    abrirDialogo(dialogo);
    alPausar();
  }

  function pintarGestion() {
    actualizarEntrada($("nombrePausa"),borrador);
    pintarJugadores($("listaPausa"),borrador,i=>{
      borrador.splice(i,1);
      pintarGestion();
    });
    $("guardarGestion").disabled=borrador.length<2;
    $("errorPausa").textContent=borrador.length<2 ? msg.seNecesitanAlMenosDosJugadores : "";
  }

  function incluirJugador() {
    if (borrador.length >= maxJugadores) return false;
    const campo=$("nombrePausa"), nombre=limpiar(campo.value);
    if (!nombre || existe(nombre,borrador)) {
      $("errorPausa").textContent=nombre ? msg.eseNombreYaEstaEnLaLista : msg.escribeUnNombre2;
      campo.focus();
      return false;
    }
    borrador.push(nombre);
    campo.value="";
    pintarGestion();
    $("listaPausa").scrollTop=$("listaPausa").scrollHeight;
    return true;
  }

  $("continuar").onclick=continuar;
  $("gestionar").onclick=()=>{
    borrador=[...jugadores];
    $("nombrePausa").value="";
    pintarGestion();
    seccion("gestion");
  };
  $("formPausa").onsubmit=e=>{ e.preventDefault(); if (incluirJugador()) $("nombrePausa").focus(); };
  $("guardarGestion").onclick=()=>{
    if ($("nombrePausa").value.trim() && !incluirJugador()) return;
    if (borrador.length>=2) guardarGrupo(borrador);
  };
  $("cancelarGestion").onclick=()=>seccion("pausa");
  $("finalizarPartida").onclick=()=>seccion("confirmacion");
  $("cancelarFinalizacion").onclick=continuar;
  $("confirmarFinalizacion").onclick=finalizarConResumen;
  dialogo.oncancel=e=>{
    e.preventDefault();
    if ($("pausa").hidden) seccion("pausa");
    else continuar();
  };
  return {abrir,continuar,dialogo};
}
