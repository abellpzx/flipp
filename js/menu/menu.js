import { prepararGrupos } from "./grupos.js";
import { msg } from "../../locales/index.js";
import { iconoUI, $, crear, notificar, animar, pulso, abrirDialogo } from "../comun/interfaz.js";
import { actualizarEntrada, maxJugadores, maxNombre } from "../comun/jugadores.js";
import { esIOS } from "../entorno.js";
import { CLAVE_AVISO_IOS } from "../almacenamiento/storage.js";

const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];

export { esIOS } from "../entorno.js";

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
    item.classList.toggle("largo",nombre.length===maxNombre);
    item.style.setProperty("--color",colores[i % colores.length]);
    const eliminar = crear("button");
    eliminar.append(iconoUI("cerrar"));
    eliminar.setAttribute("aria-label",msg.eliminarA + nombre);
    eliminar.type="button";
    eliminar.onclick = () => quitar(i);
    item.append(crear("span","",nombre),eliminar);
    lista.append(item);
  });
}

// Desplazar exclusivamente el lobby fuera de la edición: scrollIntoView también puede mover el
// documento y provocar un segundo desplazamiento del teclado en WebKit.
export function mostrarEnMenu(lobby,control,extra) {
  const zona=lobby.getBoundingClientRect();
  const superior=zona.top+12, inferior=zona.bottom-12;
  const rect=control.getBoundingClientRect();
  const fin=extra?.getBoundingClientRect().bottom ?? rect.bottom;
  const fondo=fin-rect.top<=inferior-superior ? Math.max(rect.bottom,fin) : rect.bottom;
  if (rect.top<superior) lobby.scrollTop+=rect.top-superior;
  else if (fondo>inferior) lobby.scrollTop+=fondo-inferior;
}

export function ajustarVentanaJugadores(lobby,ventana) {
  if (ventana && Math.abs(ventana.scale-1)<.01) {
    // iOS puede desplazar la ventana visual sin mover el viewport de layout.
    const inicio=Math.max(0,ventana.offsetTop-lobby.parentElement.getBoundingClientRect().top);
    lobby.style.setProperty("--alto-visible",ventana.height+"px");
    lobby.style.setProperty("--inicio-visible",inicio+"px");
  } else {
    lobby.style.removeProperty("--alto-visible");
    lobby.style.removeProperty("--inicio-visible");
  }
}

// Safari centra el campo al tocarlo y desplaza toda la página. Durante un
// fotograma se le hace creer que ya está arriba; después lo coloca el lobby.
export function evitarSaltoIOS(campo) {
  campo.style.transform="translateY(-2000px)";
  requestAnimationFrame(()=>{ campo.style.transform=""; });
}

// El documento no se desplaza nunca: si el teclado lo mueve, vuelve a su sitio.
function recolocarDocumento(ventana) {
  if (ventana && Math.abs(ventana.scale-1)>=.01) return;
  if (window.scrollX || window.scrollY) window.scrollTo(0,0);
}

export function prepararMenu({jugadores,limpiar,existe,guardar,preajustes},empezar,botonOrden) {
  const campo = $("nombreJugador");
  const lista=$("listaJugadores"), formulario=$("formJugador");
  const boton=$("btnAnadir"), empezarPartida=$("btnEmpezar");
  const lobby=$("lobby");
  const avisoJugadores=$("mensajeJugadores");
  const entrada=crear("li"), abrir=crear("button");
  abrir.id="abrirJugador";
  abrir.type="button";
  abrir.setAttribute("aria-controls","formJugador");
  entrada.append(abrir);
  let scrollAnterior=null;
  let altoInicial=0, altoAnterior=0, tecladoVisible=false;
  abrir.onclick=()=>{
    scrollAnterior=lobby.scrollTop;
    altoInicial=window.visualViewport?.height || 0;
    entrada.hidden=true;
    formulario.hidden=false;
    campo.focus({preventScroll:true});
    animar(lista.closest(".participantes"),[{opacity:.4},{opacity:1}],180);
    encajarLista();
    lista.scrollTop=lista.scrollHeight;
  };
  campo.onkeydown=e=>{
    if (e.key==="Escape") campo.blur();
  };
  // Evitar que Safari arrastre la ventana visual al tocar fuera de una lista desplazable.
  lobby.addEventListener("touchmove",evento=>{
    if (formulario.hidden || evento.touches.length!==1 || evento.target===campo) return;
    if (evento.cancelable && (!lista.contains(evento.target) || lista.scrollHeight<=lista.clientHeight+1)) {
      evento.preventDefault();
    }
  },{passive:false});
  for (const panel of [$("opciones"),document.querySelector(".ajustesGeneralesContenido")]) {
    const actualizar=()=>{
      panel.classList.toggle("desplazado",panel.scrollTop>1);
      panel.classList.toggle("pendiente",panel.scrollHeight-panel.clientHeight-panel.scrollTop>1);
    };
    panel.addEventListener("scroll",actualizar,{passive:true});
    const observador=new ResizeObserver(actualizar);
    observador.observe(panel);
    for (const hijo of panel.children) observador.observe(hijo);
  }

  // La caja de nombres avisa de que hay más debajo.
  const revisarLista=()=>lista.classList.toggle("pendiente",lista.scrollHeight-lista.clientHeight-lista.scrollTop>2);
  lista.addEventListener("scroll",revisarLista,{passive:true});
  // Encoge la letra de los nombres que van justos y ajusta la caja a filas enteras.
  function encajarLista() {
    if (!lista.clientHeight) return;
    const altura=lista.scrollTop;
    const alFinal=lista.scrollHeight-lista.clientHeight-altura<=2;
    for (const nombre of lista.querySelectorAll("span")) {
      nombre.style.fontSize="";
      for (const letra of [13,12]) if (nombre.scrollWidth>nombre.clientWidth) nombre.style.fontSize=letra+"px";
    }
    lista.style.maxHeight="";
    if (lista.scrollHeight>lista.clientHeight+1) {
      const {rowGap}=getComputedStyle(lista);
      const hueco=parseFloat(rowGap), fila=lista.firstElementChild.offsetHeight+hueco;
      const filas=Math.max(1,Math.floor((lista.clientHeight+hueco+1)/fila));
      lista.style.maxHeight=filas*fila-hueco+"px";
    }
    lista.scrollTop=alFinal ? lista.scrollHeight : altura;
    revisarLista();
  }
  const medidas=new ResizeObserver(encajarLista);
  medidas.observe(lista);
  medidas.observe(lobby);

  // Ajustar tanto el tamaño como el origen de la zona visible del teclado.
  function ajustarTeclado() {
    if (document.activeElement!==campo || lobby.hidden) return;
    const ventana=window.visualViewport;
    // Android puede ocultar el teclado con Atrás sin retirar el foco.
    if (ventana && Math.abs(ventana.scale-1)<.01) {
      if (altoInicial-ventana.height>120) tecladoVisible=true;
      else if (tecladoVisible && ventana.height>=altoInicial-40) {
        campo.blur();
        return;
      }
    }
    recolocarDocumento(ventana);
    ajustarVentanaJugadores(lobby,ventana);
    if (lobby.clientHeight!==altoAnterior) {
      altoAnterior=lobby.clientHeight;
      encajarLista();
      lista.scrollTop=lista.scrollHeight;
    }
  }
  function cerrarTeclado() {
    if (formulario.hidden) return;
    tecladoVisible=false;
    formulario.hidden=true;
    for (const bloque of lobby.querySelectorAll("#modos,footer")) {
      animar(bloque,[{opacity:0},{opacity:1}],180);
    }
    entrada.hidden=campo.disabled;
    if (avisoJugadores.classList.contains("error")) mensaje();
    recolocarDocumento(window.visualViewport);
    ajustarVentanaJugadores(lobby);
    encajarLista();
    lista.scrollTop=lista.scrollHeight;
    if (scrollAnterior!==null) lobby.scrollTop=scrollAnterior;
    scrollAnterior=null;
  }
  for (const tipo of ["resize","scroll"]) {
    window.visualViewport?.addEventListener(tipo,ajustarTeclado,{passive:true});
    window.addEventListener(tipo,ajustarTeclado,{passive:true});
  }
  campo.onfocus=()=>{
    scrollAnterior ??= lobby.scrollTop;
    if (esIOS(navigator)) evitarSaltoIOS(campo);
    ajustarTeclado();
  };
  formulario.addEventListener("focusout",()=> {
    // Dejar que termine el clic en los controles contiguos antes de recolocar.
    setTimeout(()=>{ if (!formulario.contains(document.activeElement)) cerrarTeclado(); },0);
  });
  // Mantener el teclado abierto al añadir con el botón.
  boton.onpointerdown=e=>{ if (e.button===0) e.preventDefault(); };
  function mensaje(error="") {
    notificar(avisoJugadores,error,Boolean(error));
    encajarLista();
    if (error && !lobby.hidden) {
      if (document.activeElement===campo) ajustarTeclado();
      else if (formulario.hidden) mostrarEnMenu(lobby,avisoJugadores);
    }
  }

  function mostrarJugadores(cambio) {
    const n=jugadores.length;
    actualizarEntrada(campo,jugadores);
    if (!campo.disabled) campo.placeholder=msg.escribeUnNombre;
    const altura=lista.scrollTop;
    pintarJugadores(lista,jugadores,i=>{
      jugadores.splice(i,1);
      mostrarJugadores("quitar");
      guardarGrupoMenu();
    });
    const ultimo=lista.lastElementChild;
    abrir.replaceChildren(boton.querySelector("svg").cloneNode(true),n?msg.anadir:msg.anadirJugadores);
    entrada.hidden=campo.disabled || !formulario.hidden;
    lista.append(entrada);
    encajarLista();
    lista.scrollTop=cambio==="añadir" ? lista.scrollHeight : altura;
    revisarLista();
    const contador=$("contadorJugadores");
    contador.hidden=!n;
    contador.textContent=n;
    contador.classList.toggle("valido",n>=2);
    empezarPartida.disabled=n<2;
    empezarPartida.querySelector("span").textContent=n>=2?msg.empezarPartida:n?msg.anade1Jugador:msg.anade2Jugadores;
    if (botonOrden) botonOrden.disabled=n<2;
    mensaje();
    if (cambio==="añadir") animar(ultimo,[{opacity:0,scale:.94},{opacity:1,scale:1}],160);
  }

  function anadir(evento) {
    evento.preventDefault();
    if (jugadores.length >= maxJugadores) return;
    const nombre = limpiar(campo.value);
    if (!nombre && jugadores.length>=2) {
      // Con el grupo listo, enviar vacío solo abre o cierra el teclado.
      const escribiendo=document.activeElement===campo;
      campo.value="";
      mensaje();
      if (escribiendo) campo.blur();
      else campo.focus({preventScroll:true});
      return;
    }
    if (!nombre || existe(nombre)) {
      mensaje(nombre ? msg.eseNombreYaEstaEnLaLista : msg.escribeUnNombreAntesDeAnadirlo);
      campo.focus({preventScroll:true});
      campo.select();
      return;
    }
    jugadores.push(nombre);
    campo.value = "";
    mostrarJugadores("añadir");
    pulso();
    guardarGrupoMenu();
    if (!campo.disabled) {
      campo.focus({preventScroll:true});
      ajustarTeclado();
    } else {
      campo.blur();
      cerrarTeclado();
    }
  }

  campo.oninput = () => mensaje();
  $("formJugador").onsubmit = anadir;
  $("btnEmpezar").onclick = prepararAvisoIOS(empezar);
  if (botonOrden) botonOrden.onclick = $("btnEmpezar").onclick;
  mostrarJugadores();
  function restaurarGrupo() {
    jugadores.splice(0,jugadores.length,...preajustes.grupoActivo().jugadores);
    campo.value="";
    mostrarJugadores();
    guardar();
  }
  function guardarGrupoMenu() {
    const ok=preajustes.guardarJugadores(jugadores);
    guardar();
    if (!ok) mensaje(msg.errorGuardarPreajuste);
  }
  prepararGrupos({almacen:preajustes,jugadores,aplicar:restaurarGrupo});
  return {mostrarJugadores,mensaje,restaurarGrupo};
}
