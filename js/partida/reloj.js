import { msg } from "../../locales/index.js";
import { crear, pulso, animar } from "../comun/interfaz.js";

// El plazo usa el tiempo de partida, que se detiene al pausar u ocultar la app.
// Al pausar solo el reloj guardamos los milisegundos que quedan.
export function crearReloj(segundos,{ahora,guardado,abrirPista,barra,alMostrar,alCambiar}) {
  const total = segundos*1000;
  let fin = guardado?.fin ?? null, restante = guardado?.restante ?? null;
  let intervalo, larga, consumida = false;
  const boton = crear("button","tiempo-destacado temporizador");
  boton.type = "button";
  boton.setAttribute("aria-live","off");
  boton.title = msg.mantenPulsadoParaVolverA+segundos+" s";
  boton.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="14" opacity=".22"/>
    <circle cx="16" cy="16" r="14" pathLength="1" stroke-dasharray="1" transform="rotate(-90 16 16)"/>
    <path class="iniciar" d="M12 8.5v15L24 16Z"/>
    <path class="ver" fill-rule="evenodd" d="M5 16Q16 2 27 16Q16 30 5 16M12 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0"/>
    <path class="pausar" d="M10 9h4v14h-4zm8 0h4v14h-4z"/>
    <path class="repetir" d="M9 10v6h6M9 16a7.5 7.5 0 1 1 2 5"/>
  </svg>`.replace(/>\s+</g,"><");
  const arco = boton.querySelector("circle:last-of-type");
  const cifra = crear("span");
  // Reservar el ancho de la duración completa aunque quede un solo dígito.
  cifra.dataset.duracion = segundos+" s";
  const valor = crear("span");
  cifra.append(valor);
  boton.append(cifra);

  function pintar() {
    const ms = fin===null ? restante ?? total : Math.max(0,fin-ahora());
    const queda = Math.ceil(ms/1000);
    const inicial = fin===null && restante===null;
    const urgente = !inicial && queda<=5;
    const proporcion = ms/total;
    arco.style.strokeDashoffset = queda ? 1-proporcion : 0;
    barra.hidden = inicial || !queda;
    barra.style.transform = "scaleX("+proporcion+")";
    barra.classList.toggle("urgente",urgente);
    if (fin!==null && !queda) {
      clearInterval(intervalo);
      fin = null;
      restante = 0;
    }
    const accion = !queda ? msg.repetir : fin!==null ? msg.pausar :
      !inicial ? msg.reanudar : abrirPista ? msg.verPistaEnPrivado : msg.iniciar;
    const etiqueta = accion+" · "+(queda || segundos)+" s";
    if (boton.getAttribute("aria-label")===etiqueta) return;
    boton.setAttribute("aria-label",etiqueta);
    boton.classList.toggle("urgente",urgente);
    boton.classList.toggle("activo",fin!==null);
    boton.classList.toggle("agotado",!queda);
    boton.classList.toggle("privado",inicial && !!abrirPista);
    valor.textContent = queda+" s";
    alMostrar?.(queda,inicial);
  }

  function avanzar() {
    pintar();
    if (fin===null) {
      pulso();
      animar(boton,[{transform:"scale(1.09)"},{transform:"scale(1)"}],240);
      alCambiar();
    }
  }

  function alternar() {
    if (fin!==null) {
      restante = Math.max(0,fin-ahora());
      fin = null;
      clearInterval(intervalo);
    } else {
      fin = ahora()+(restante || total);
      restante = null;
      intervalo = setInterval(avanzar,100);
    }
    pintar();
    alCambiar();
  }

  function cancelarPulsacion() { clearTimeout(larga); }
  boton.onpointerdown = evento => {
    if (!evento.isPrimary || evento.button!==0) return;
    consumida = false;
    larga = setTimeout(()=>{
      consumida = true;
      clearInterval(intervalo);
      fin = restante = null;
      pintar();
      pulso();
      alCambiar();
    },600);
  };
  boton.onpointerup = boton.onpointercancel = boton.onpointerleave = cancelarPulsacion;
  boton.oncontextmenu = evento => evento.preventDefault();
  boton.onclick = evento => {
    if (consumida && evento.detail) return;
    if (abrirPista && fin===null && restante===null) abrirPista();
    else alternar();
  };
  pintar();
  if (fin!==null) intervalo = setInterval(avanzar,100);
  return {
    boton, alternar,
    get activo(){ return fin!==null; },
    get inicial(){ return fin===null && restante===null; },
    get estado(){ return {fin,restante}; },
    cerrar(){
      clearInterval(intervalo);
      cancelarPulsacion();
      barra.hidden = true;
    }
  };
}
