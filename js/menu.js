import { $, crear, notificar, animar, pulso, abrirDialogo } from "./interfaz.js";
import { actualizarEntrada, maxJugadores } from "./jugadores.js";
import { prepararBaraja } from "./baraja.js";
import { CLAVE_AVISO_IOS } from "./storage.js";

const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];

export function esIOS(nav) {
  return /iPhone|iPad|iPod/i.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
}

export function prepararAvisoIOS(empezar) {
  const aviso = $("avisoIOS");
  let enOrden = false;
  let oculto = false;
  try { oculto = localStorage.getItem(CLAVE_AVISO_IOS) === "1"; } catch {}
  function continuar(guardar) {
    if (!aviso.open) return;
    if (guardar) {
      oculto = true;
      try { localStorage.setItem(CLAVE_AVISO_IOS,"1"); } catch {}
    }
    aviso.close();
    empezar(undefined,enOrden);
  }
  $("entendidoIOS").onclick = () => continuar(false);
  $("ocultarIOS").onclick = () => continuar(true);
  return evento => {
    enOrden = evento?.currentTarget?.id === "btnOrden";
    if (!esIOS(navigator) || oculto) return empezar(undefined,enOrden);
    $("nombreJugador").blur();
    abrirDialogo(aviso);
  };
}

export function pintarJugadores(lista,grupo,quitar) {
  lista.replaceChildren();
  grupo.forEach((nombre,i) => {
    const item = crear("li","jugador");
    item.style.setProperty("--color",colores[i % colores.length]);
    const eliminar = crear("button","","×");
    eliminar.setAttribute("aria-label","Eliminar a " + nombre);
    eliminar.type="button";
    eliminar.onclick = () => quitar(i);
    item.append(crear("span","",nombre),eliminar);
    lista.append(item);
  });
}

export function prepararMenu({jugadores,limpiar,existe,guardar},empezar,botonOrden) {
  const campo = $("nombreJugador");
  const reiniciarBaraja = prepararBaraja();
  const baraja = document.querySelector(".baraja");
  baraja.addEventListener("transitionend",evento=>{
    if (evento.target===baraja && evento.propertyName==="opacity" && baraja.inert) reiniciarBaraja();
  });
  for (const panel of [$("opciones"),$("listaJugadores")]) {
    const actualizar = ()=>panel.classList.toggle("pendiente",panel.scrollHeight-panel.clientHeight-panel.scrollTop>1);
    panel.addEventListener("scroll",actualizar,{passive:true});
    const observador = new ResizeObserver(actualizar);
    observador.observe(panel);
    for (const hijo of panel.children) observador.observe(hijo);
    new MutationObserver(actualizar).observe(panel,{childList:true});
  }
  function mensaje(error="") {
    const ayuda = jugadores.length === 0 ? "Añade al menos 2 jugadores." :
      jugadores.length === 1 ? "Falta 1 jugador para empezar." : "";
    notificar($("mensajeJugadores"),error || ayuda,Boolean(error));
  }

  function mostrarJugadores(cambio) {
    baraja.inert = jugadores.length>0;
    if (baraja.inert && (!cambio || matchMedia("(prefers-reduced-motion: reduce)").matches)) reiniciarBaraja();
    actualizarEntrada(campo,jugadores);
    const lista = $("listaJugadores");
    // Guardar las posiciones antes de que los nombres cambien de fila.
    const anteriores = new Map();
    if (cambio === "quitar") {
      for (const item of lista.children) {
        anteriores.set(item.firstChild.textContent,item.getBoundingClientRect());
      }
    }
    pintarJugadores(lista,jugadores,i=>{
      const item = lista.children[i];
      const rect = item.getBoundingClientRect();
      const padre = lista.parentElement;
      const caja = padre.getBoundingClientRect();
      // La copia solo es visual. El jugador sale del grupo inmediatamente.
      item.inert = true;
      Object.assign(item.style,{position:"absolute",left:rect.left-caja.left+"px",top:rect.top-caja.top+"px",
        width:rect.width+"px",pointerEvents:"none"});
      padre.append(item);
      const salida = animar(item,[{opacity:1,scale:1},{opacity:0,scale:.75}],140);
      if (salida) salida.onfinish = salida.oncancel = () => item.remove();
      else item.remove();
      jugadores.splice(i,1);
      mostrarJugadores("quitar");
      guardar();
    });
    const contador = $("contadorJugadores");
    contador.textContent = jugadores.length;
    contador.classList.toggle("valido",jugadores.length >= 2);
    $("btnEmpezar").disabled = jugadores.length < 2;
    if (botonOrden) botonOrden.disabled = jugadores.length < 2;
    mensaje();
    if (!cambio) return;
    animar(contador,[{scale:1},{scale:1.16},{scale:1}]);
    if (cambio === "añadir") {
      lista.scrollTop = lista.scrollHeight;
      animar(lista.lastElementChild,[{opacity:0,scale:.8},{opacity:1,scale:1.04},{scale:1}],250);
      if (jugadores.length === 2) animar($("btnEmpezar"),[{scale:.97},{scale:1.02},{scale:1}],310);
      return;
    }
    for (const item of lista.children) {
      const antes = anteriores.get(item.firstChild.textContent);
      const ahora = item.getBoundingClientRect();
      if (!antes || (antes.left === ahora.left && antes.top === ahora.top)) continue;
      animar(item,[{translate:(antes.left-ahora.left)+"px "+(antes.top-ahora.top)+"px"},{translate:"0 0"}],220);
    }
  }

  function anadir(evento) {
    evento.preventDefault();
    if (jugadores.length >= maxJugadores) return;
    const nombre = limpiar(campo.value);
    if (!nombre || existe(nombre)) {
      mensaje(nombre ? "Ese nombre ya está en la lista." : "Escribe un nombre antes de añadirlo.");
      campo.focus();
      campo.select();
      return;
    }
    jugadores.push(nombre);
    campo.value = "";
    mostrarJugadores("añadir");
    pulso();
    guardar();
    campo.focus({preventScroll:true});
  }

  campo.oninput = () => mensaje();
  $("formJugador").onsubmit = anadir;
  $("btnEmpezar").onclick = prepararAvisoIOS(empezar);
  if (botonOrden) botonOrden.onclick = $("btnEmpezar").onclick;
  mostrarJugadores();
  return {mostrarJugadores,mensaje};
}
