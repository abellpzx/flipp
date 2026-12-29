import { nivelesCastigo } from "./castigos.js";

export const $ = id => document.getElementById(id);

export function animar(nodo,fotogramas,duracion=200) {
  if (!nodo.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  return nodo.animate(fotogramas,{duration:duracion,easing:"cubic-bezier(.22,.7,.32,1)"});
}

export function pulso() {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(10);
}
export const nivelNombre = id => nivelesCastigo.find(n=>n.id===id)?.nombre ?? "";

export function crear(tipo,clase="",texto="") {
  const nodo = document.createElement(tipo);
  nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}

export function abrirDialogo(dialogo) {
  if (!dialogo.open) dialogo.showModal();
  dialogo.scrollTop = 0;
}

export function notificar(nodo,texto,error=false) {
  nodo.classList.toggle("error",error);
  nodo.textContent = texto;
}

export function duracion(ms) {
  const s=Math.floor(ms/1000);
  return Math.floor(s/60)+" min "+String(s%60).padStart(2,"0")+" s";
}

// Los juegos y las variantes heredan el par de su categoría principal.
export const fondos = {
  mas_probable:["senalar","diana"],
  accion:["rayo","explosion"],
  mimica:["mascara","mano"],
  tabu:["cremallera","prohibido"],
  lectura_labios:["labios","sinSonido"],
  quien_soy:["incognita","identidad"],
  redes:["corazon","mensaje"],
  dilema:["favor","contra"],
  yo_nunca:["silencio","ojos"],
  duelo:["espadas","guante"],
  virus:["virus","biologico"],
  regla_global:["balanza","mazo"],
  cultura_general:["cerebro","pregunta"],
  cultura_musica:["notas","auriculares"],
  cultura_cine:["claqueta","palomitas"],
  cultura_deportes:["balon","trofeo"],
  roast:["diablo","microfono"],
  caos:["espiral","bomba"],
  bomba:["bomba","explosion"],
  casino:["dados","ases"],
  traicion:["daga","serpiente"],
  arcade:["joystick","recreativa"],
  castigo_maximo:["calavera","alerta"]
};

export function rutaSimbolo(id) {
  return id.startsWith("#") ? id : new URL("../icons/fondos.svg#" + id,import.meta.url).href;
}
