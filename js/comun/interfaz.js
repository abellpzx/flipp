import { preferenciasGenerales } from "../almacenamiento/generales.js";
import { nivelesCastigo } from "../motor/castigos.js";

export const $ = id => document.getElementById(id);

export function animar(nodo,fotogramas,duracion=200) {
  if (!nodo.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  return nodo.animate(fotogramas,{duration:duracion,easing:"cubic-bezier(.22,.7,.32,1)"});
}

export function pulso() {
  if (preferenciasGenerales.vibracion && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(10);
}
export const nivelNombre = id => nivelesCastigo.find(n=>n.id===id)?.nombre ?? "";

export function iconoUI(id) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const uso=document.createElementNS(svg.namespaceURI,"use");
  uso.setAttribute("href","#ui-"+id);
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("icono");
  svg.append(uso);
  return svg;
}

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

export { fondos } from "./catalogo.js";

export function rutaSimbolo(id) {
  return id.startsWith("#") ? id : new URL("../../icons/fondos.svg#" + id,import.meta.url).href;
}
