import { $, crear, notificar, animar, pulso, abrirDialogo } from "./interfaz.js";
import { actualizarEntrada, maxJugadores } from "./jugadores.js";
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
  const lista=$("listaJugadores"), formulario=$("formJugador"), abrir=$("abrirJugador");
  const boton=$("btnAnadir"), empezarPartida=$("btnEmpezar");
  const lobby=$("lobby");
  let editando=false;
  const panel=$("opciones");
  const actualizar = ()=>panel.classList.toggle("pendiente",panel.scrollHeight-panel.clientHeight-panel.scrollTop>1);
  panel.addEventListener("scroll",actualizar,{passive:true});
  const observador = new ResizeObserver(actualizar);
  observador.observe(panel);
  for (const hijo of panel.children) observador.observe(hijo);

  // El teclado puede reducir solo la ventana visual, especialmente en la PWA de iOS.
  function ajustarTeclado() {
    const v=window.visualViewport;
    if (document.activeElement===campo && v && Math.abs(v.scale-1)<.01) {
      lobby.style.setProperty("--alto-visible",v.height+"px");
      formulario.scrollIntoView({block:"nearest",behavior:"instant"});
    } else lobby.style.removeProperty("--alto-visible");
  }
  window.visualViewport?.addEventListener("resize",ajustarTeclado);
  campo.onfocus=ajustarTeclado;
  formulario.onfocusout=()=> {
    lobby.style.removeProperty("--alto-visible");
    // Dejar que termine el clic en los controles contiguos antes de plegar.
    setTimeout(()=>{
      if (!campo.value && !formulario.contains(document.activeElement)) entrada(false);
    },0);
  };
  function entrada(abierta) {
    editando=abierta && jugadores.length<maxJugadores;
    formulario.hidden=jugadores.length>=2 && !editando;
    abrir.hidden=!formulario.hidden || jugadores.length>=maxJugadores;
    const listo=jugadores.length>=2 && !campo.value.trim();
    boton.setAttribute("aria-label",listo?"Terminar de añadir":"Añadir jugador");
    boton.querySelector("path").setAttribute("d",listo?"M4 12l5 5L20 6":"M12 4v16M4 12h16");
  }
  abrir.onclick=()=>{
    entrada(true);
    campo.focus({preventScroll:true});
  };
  // Mantener el teclado abierto al añadir con el botón.
  boton.onpointerdown=e=>{ if (e.button===0) e.preventDefault(); };
  function mensaje(error="") {
    notificar($("mensajeJugadores"),error,Boolean(error));
    if (error) $("mensajeJugadores").scrollIntoView({block:"nearest"});
  }

  function mostrarJugadores(cambio) {
    const n=jugadores.length;
    actualizarEntrada(campo,jugadores);
    campo.placeholder="Escribe un nombre";
    pintarJugadores(lista,jugadores,i=>{
      jugadores.splice(i,1);
      mostrarJugadores("quitar");
      guardar();
    });
    entrada(cambio==="añadir" || (cambio==="quitar" && editando));
    const contador=$("contadorJugadores");
    contador.hidden=!n;
    contador.textContent=n;
    contador.classList.toggle("valido",n>=2);
    empezarPartida.disabled=n<2;
    empezarPartida.querySelector("span").textContent=n>=2?"Empezar partida":n?"Añade 1 jugador":"Añade 2 jugadores";
    if (botonOrden) botonOrden.disabled=n<2;
    mensaje();
    if (cambio==="añadir") animar(lista.lastElementChild,[{opacity:0,scale:.94},{opacity:1,scale:1}],160);
  }

  function anadir(evento) {
    evento.preventDefault();
    if (jugadores.length >= maxJugadores) return;
    const nombre = limpiar(campo.value);
    if (!nombre && jugadores.length>=2) {
      campo.value="";
      entrada(false);
      mensaje();
      abrir.focus({preventScroll:true});
      return;
    }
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
    if (!campo.disabled) {
      campo.focus({preventScroll:true});
      formulario.scrollIntoView({block:"nearest"});
    }
  }

  campo.oninput = () => {entrada(true);mensaje();};
  $("formJugador").onsubmit = anadir;
  $("btnEmpezar").onclick = prepararAvisoIOS(empezar);
  if (botonOrden) botonOrden.onclick = $("btnEmpezar").onclick;
  mostrarJugadores();
  return {mostrarJugadores,mensaje};
}
