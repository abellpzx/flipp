import { crearPreferencias } from "./storage.js";
import { montarJuego } from "./juegos.js";
import { nivelesCastigo } from "./castigos.js";
import { escribirDestacados } from "./destacados.js";

const DURACION_ESPERA_MS = 1500;

// Los juegos y las variantes heredan el par de su categoría principal.
const fondos = {
  basica:["#spark","#spark"],
  accion:["rayo","explosion"],
  mimica:["mascara","mano"],
  tabu:["cremallera","prohibido"],
  redes:["corazon","mensaje"],
  dilema:["favor","contra"],
  yo_nunca:["silencio","ojos"],
  duelo:["espadas","guante"],
  hot:["#llama","labios"],
  virus:["virus","biologico"],
  regla_global:["balanza","mazo"],
  cultura_general:["cerebro","pregunta"],
  cultura_musica:["notas","auriculares"],
  cultura_cine:["claqueta","palomitas"],
  cultura_deportes:["balon","trofeo"],
  caos:["espiral","bomba"],
  especial:["diamante","corona"],
  castigo_maximo:["calavera","alerta"]
};

// La interfaz recibe la sesión y nunca accede directamente al motor.
export function iniciarInterfaz(DATA, {esHost, iniciarPartida, finalizarPartida, pedirSiguienteCarta}) {
  const preferencias = crearPreferencias(DATA);
  const {jugadores,categorias,limpiar,existe,guardar} = preferencias;
  const $ = id => document.getElementById(id);
  const simbolos = document.querySelectorAll("#partida .simbolo-fondo use");
  const grupos = [
    ["Base","basica"],
    ["Retos y acción","accion","mimica","tabu","redes","dilema"],
    ["Grupo y social","yo_nunca","duelo","hot"],
    ["Maldiciones","virus","regla_global"],
    ["Cultura y trivial","cultura_general","cultura_musica","cultura_cine","cultura_deportes"],
    ["Especiales","caos","especial","cartas_personalizadas"]
  ];
  const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];
  const campo = $("nombreJugador");
  const dialogo = $("dialogoSalir");
  const siguiente = $("btnSiguiente");
  let resultados = [];
  const btnPista = $("btnPista");
  const decision = $("decision");
  decision.onchange = actualizarHost;
  const dialogoPista = $("dialogoPista");
  let pista = "";
  const reloj = $("relojTabu");
  let temporizador = null;
  let esTabu = false;
  let juego = null, misionPendiente = false;

  function limpiarReloj() {
    clearInterval(temporizador);
    temporizador = null;
    reloj.hidden = true;
    reloj.textContent = "";
    reloj.classList.remove("urgente");
  }

  function iniciarTabu() {
    const fin = Date.now() + 30000;
    btnPista.textContent = "Volver a ver en privado";
    reloj.hidden = false;
    let anterior;
    function contar() {
      const segundos = Math.max(0,Math.ceil((fin - Date.now()) / 1000));
      if (segundos === anterior) return;
      anterior = segundos;
      escribirDestacados($("tituloPista"),"Tabú · " + (segundos ? segundos + " s" : "¡Tiempo!") + " · Palabra y cinco prohibidas");
      if (segundos) escribirDestacados(reloj,segundos + " s");
      else reloj.textContent = "¡Tiempo! · " + pista.split("\n")[0];
      reloj.classList.toggle("urgente",segundos <= 5);
      if (!segundos) {
        btnPista.textContent = "Revisar palabras";
        clearInterval(temporizador);
        temporizador = null;
        ajustarTexto();
      }
    }
    temporizador = setInterval(contar,200);
    contar();
    ajustarTexto();
  }
  const tema = document.querySelector('meta[name="theme-color"]');
  let enPartida = false, cargando = false, sesion = 0;
  let espera = null;

  function crear(tipo,clase="",texto="") {
    const nodo = document.createElement(tipo);
    nodo.className = clase;
    nodo.textContent = texto;
    return nodo;
  }

  function mensaje(error="") {
    const nodo = $("mensajeJugadores");
    nodo.classList.toggle("error",Boolean(error));
    nodo.textContent = error || (jugadores.length === 0 ? "Añade al menos 2 jugadores." :
      jugadores.length === 1 ? "Falta 1 jugador para empezar." :
      "Todo listo. Puedes seguir añadiendo jugadores.");
  }

  function mostrarJugadores() {
    const lista = $("listaJugadores");
    lista.replaceChildren();
    jugadores.forEach((nombre,i) => {
      const item = crear("li","jugador");
      item.style.setProperty("--color",colores[i % colores.length]);
      const eliminar = crear("button","","×");
      eliminar.setAttribute("aria-label","Eliminar a " + nombre);
      eliminar.onclick = () => {
        jugadores.splice(i,1);
        mostrarJugadores();
        guardar();
      };
      item.append(crear("span","",nombre),eliminar);
      lista.append(item);
    });
    $("contadorJugadores").textContent = jugadores.length;
    $("contadorJugadores").classList.toggle("valido",jugadores.length >= 2);
    $("btnEmpezar").disabled = jugadores.length < 2;
    mensaje();
  }

  function anadir(evento) {
    evento.preventDefault();
    const nombre = limpiar(campo.value);
    if (!nombre || existe(nombre)) {
      mensaje(nombre ? "Ese nombre ya está en la lista." : "Escribe un nombre antes de añadirlo.");
      campo.focus();
      campo.select();
      return;
    }
    jugadores.push(nombre);
    campo.value = "";
    mostrarJugadores();
    guardar();
    $("listaJugadores").scrollTop = $("listaJugadores").scrollHeight;
    campo.focus({preventScroll:true});
  }

  function mostrarIntensidad() {
    for (const [indice,{id,nombre}] of nivelesCastigo.entries()) {
      const etiqueta = crear("label");
      const opcion = crear("input");
      opcion.type = "radio";
      opcion.name = "cantidad_castigo";
      opcion.value = id;
      opcion.checked = preferencias.cantidad_castigo === id;
      opcion.onchange = () => { preferencias.cantidad_castigo = id; };
      const texto = crear("span","",nombre);
      const simbolo = crear("small","",id === "hardcore" ? "💀" : "🔥".repeat(indice + 1));
      simbolo.setAttribute("aria-hidden","true");
      texto.append(simbolo);
      etiqueta.append(opcion,texto);
      $("cantidadCastigo").append(etiqueta);
    }
  }

  function contarCategorias() {
    $("contadorCategorias").textContent = categorias.size + (categorias.size === 1 ? " activa" : " activas");
  }

  function mostrarCategorias() {
    for (const [titulo,...ids] of grupos) {
      const grupo = crear("section","grupo");
      const grid = crear("div","grid");
      grupo.append(crear("h3","",titulo),grid);
      for (const id of ids) {
        const cat = DATA.categorias[id];
        const boton = crear("button","categoria");
        boton.dataset.categoria = id;
        boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
        boton.setAttribute("aria-pressed",String(categorias.has(id)));
        boton.append(crear("span","",cat.nombre));
        if (cat.siempreActiva || cat.multijugador) {
          boton.disabled = true;
          boton.classList.toggle("bloqueada",cat.multijugador);
          const aviso = crear("small","aviso");
          const icono = document.querySelector(".modo svg").cloneNode(true);
          icono.querySelector("use").setAttribute("href","#lock");
          aviso.append(icono,cat.multijugador ? "Próximamente…" : "Siempre activa");
          boton.append(aviso);
        } else {
          boton.append(crear("i"));
          boton.onclick = () => {
            if (categorias.has(id)) categorias.delete(id);
            else categorias.add(id);
            boton.setAttribute("aria-pressed",String(categorias.has(id)));
            contarCategorias();
            guardar();
          };
        }
        grid.append(boton);
      }
      $("listaCategorias").append(grupo);
    }
    contarCategorias();
  }

  // Ajustar el texto al espacio visible al cambiar la orientación.
  function ajustarTexto() {
    const zona = $("zonaCarta"), carta = $("carta"), texto = $("textoCarta");
    if (!enPartida || !zona.clientHeight) return;
    texto.style.fontSize = "";
    let tam = parseFloat(getComputedStyle(texto).fontSize);
    while (tam > 16 && (carta.offsetHeight > zona.clientHeight - 4 || texto.scrollWidth > zona.clientWidth)) {
      tam = Math.max(16,tam - 1);
      texto.style.fontSize = tam + "px";
    }
  }

  function mostrarCarta(datos, esResultado = false) {
    juego?.cerrar();
    juego = null;
    misionPendiente = datos.juego === "mision" && datos.tipo === "normal";
    decision.hidden = !datos.opciones;
    decision.replaceChildren(...(datos.opciones || []).map(t => new Option(t)));
    if (datos.opciones && datos.tipo === "normal") decision.options[0].disabled = true;
    $("policia").textContent = datos.policia ? "Policía · " + datos.policia : "";
    $("policia").hidden = !datos.policia;
    limpiarReloj();
    esTabu = datos.categoriaPrincipal === "tabu";
    btnPista.textContent = esTabu ? "Ver en privado e iniciar 30 s" : "Ver pista en privado";
    dialogoPista.classList.toggle("tabu",esTabu);
    $("tituloPista").textContent = esTabu ? "Tabú · Palabra secreta y cinco prohibidas" : "Solo para quien actúa";
    $("ocultarPista").textContent = esTabu ? "Ocultar palabras" : "Ocultar y jugar";
    pista = datos.pista || "";
    btnPista.hidden = !pista;
    if (misionPendiente) {
      btnPista.textContent = "Ver misión en privado";
      $("tituloPista").textContent = "Misión secreta · Solo para ti";
      $("ocultarPista").textContent = "Ocultar misión";
    }
    const cierre = datos.tipo === "cierre";
    const maximo = datos.categoriaPrincipal === "castigo_maximo";
    const especial = datos.categoriaPrincipal === "especial";
    const fondo = {VERDE:"#00643f",ROJO:"#ac1026",NEGRO:"#090812"}[datos.colorRuleta] || datos.color;
    const cierreNormal = cierre && !maximo && !especial;
    $("partida").classList.toggle("especial",especial);
    $("partida").classList.toggle("ruleta",!!datos.colorRuleta);
    $("partida").classList.toggle("maximo",maximo);
    $("partida").classList.toggle("cierre",cierreNormal);
    $("partida").style.setProperty("--tema",fondo);
    const par = fondos[datos.categoriaPrincipal] ?? fondos.basica;
    simbolos.forEach((uso,i) => {
      const id = par[i];
      uso.setAttribute("href",id.startsWith("#") ? id : "./icons/fondos.svg#" + id);
    });
    tema.content = cierreNormal ? "#171525" : fondo;
    $("etiquetaCarta").hidden = !cierre && !maximo && !especial;
    let etiqueta = cierre ? "ϟ " + datos.etiqueta : "";
    if (maximo) etiqueta = "⚠ " + DATA.categorias.castigo_maximo.nombre + (cierre ? " · " + datos.etiqueta : "");
    if (especial) etiqueta = datos.etiqueta;
    if (misionPendiente) {
      $("etiquetaCarta").hidden = false;
      etiqueta = "Misión secreta";
    }
    $("etiquetaCarta").textContent = etiqueta;
    escribirDestacados($("textoCarta"),datos.texto,datos.fragmentos);
    $("numeroTurno").textContent = esResultado && cierre ? "Resultado" : "Ronda " + String(datos.turno).padStart(2,"0");
    $("carta").classList.remove("entrando");
    if (datos.juego && !misionPendiente) juego = montarJuego(datos,jugadores,ajustarTexto,actualizarHost);
    ajustarTexto();
    $("zonaCarta").scrollTop = 0;
    void $("carta").offsetWidth;
    $("carta").classList.add("entrando");
  }

  function actualizarHost() {
    btnPista.disabled = !enPartida || cargando || !!espera;
    siguiente.hidden = esHost !== true || !!juego?.activo;
    decision.disabled = !esHost || !enPartida || cargando || !!espera || dialogo.open;
    siguiente.disabled = siguiente.hidden || misionPendiente || decision.disabled || !!decision.selectedOptions[0]?.disabled;
    siguiente.setAttribute("aria-busy",String(cargando || !!espera));
  }

  async function solicitarYMostrarCarta() {
    if (!enPartida || cargando) return;
    const actual = sesion;
    cargando = true;
    actualizarHost();
    try {
      if (resultados.length) {
        mostrarCarta(resultados.shift(),true);
      } else {
        const datos = await pedirSiguienteCarta(decision.selectedIndex);
        if (enPartida && sesion === actual) {
          resultados = datos.resultados || [];
          mostrarCarta(datos);
        }
      }
    } catch (error) {
      if (sesion === actual) {
        volverAlLobby();
        mensaje(error.message || "No se pudo cargar la carta.");
      }
    } finally {
      if (sesion === actual) {
        cargando = false;
        actualizarHost();
      }
    }
  }

  // La animación y el cambio de turno comparten un único reloj.
  function iniciarEspera() {
    if (siguiente.disabled) return;
    if (!esHost || !enPartida || cargando || espera || dialogo.open || dialogoPista.open) return;
    $("progreso").hidden = false;
    const animacion = $("barraProgreso").animate(
      [{transform:"scaleX(0)"},{transform:"scaleX(1)"}],
      {duration:DURACION_ESPERA_MS,easing:"linear",fill:"forwards"}
    );
    espera = animacion;
    actualizarHost();
    animacion.onfinish = () => {
      if (espera !== animacion || !enPartida) return;
      cancelarEspera();
      solicitarYMostrarCarta();
    };
  }

  function cancelarEspera() {
    if (espera) {
      espera.onfinish = null;
      espera.cancel();
      espera = null;
    }
    $("progreso").hidden = true;
  }

  function empezar() {
    if (enPartida || jugadores.length < 2) return;
    campo.blur();
    guardar();
    try { iniciarPartida({jugadores,categorias:[...categorias],cantidad_castigo:preferencias.cantidad_castigo}); }
    catch (error) { mensaje(error.message); return; }
    sesion++;
    enPartida = true;
    $("lobby").hidden = true;
    $("partida").hidden = false;
    solicitarYMostrarCarta();
  }

  function volverAlLobby() {
    juego?.cerrar();
    juego = null;
    misionPendiente = false;
    resultados = [];
    limpiarReloj();
    esTabu = false;
    pista = "";
    if (dialogoPista.open) dialogoPista.close();
    sesion++;
    enPartida = false;
    cargando = false;
    cancelarEspera();
    if (dialogo.open) dialogo.close();
    finalizarPartida();
    $("partida").hidden = true;
    $("lobby").hidden = false;
    tema.content = "#14121F";
    actualizarHost();
    mensaje();
    guardar();
  }

  function cancelarSalida() {
    if (dialogo.open) dialogo.close();
    espera?.play();
    actualizarHost();
  }

  function solicitarSalida() {
    if (!enPartida || dialogo.open) return;
    espera?.pause();
    if (typeof dialogo.showModal === "function") dialogo.showModal();
    else if (confirm("¿Volver al lobby? La partida actual terminará.")) volverAlLobby();
    else cancelarSalida();
    actualizarHost();
  }

  function iniciar() {

    mostrarJugadores();
    mostrarIntensidad();
    mostrarCategorias();
    actualizarHost();
    campo.oninput = () => mensaje();
    $("formJugador").onsubmit = anadir;
    $("btnEmpezar").onclick = empezar;
    siguiente.onclick = iniciarEspera;
    btnPista.onclick = () => {
      if (!pista || btnPista.disabled) return;
      escribirDestacados($("textoPista"),pista);
      dialogoPista.showModal();
      if (misionPendiente) {
        misionPendiente = false;
        actualizarHost();
      }
      // El reloj sigue visible al agotarse hasta que cambiamos de carta.
      if (esTabu && reloj.hidden) iniciarTabu();
    };
    dialogoPista.onclose = () => { if (!dialogoPista.open) $("textoPista").textContent = ""; };
    $("ocultarPista").onclick = evento => {
      evento.preventDefault();
      dialogoPista.close();
      $("textoPista").textContent = "";
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && dialogoPista.open) dialogoPista.close();
    });
    $("btnVolver").onclick = solicitarSalida;
    $("btnCancelarSalir").onclick = cancelarSalida;
    $("btnConfirmarSalir").onclick = volverAlLobby;
    dialogo.oncancel = evento => { evento.preventDefault(); cancelarSalida(); };
    document.addEventListener("keydown",evento => {
      if (!enPartida || dialogo.open || dialogoPista.open || evento.repeat) return;
      if (evento.key === "Escape") { evento.preventDefault(); solicitarSalida(); }
      if (evento.key === "ArrowRight" && evento.target !== decision) iniciarEspera();
    });
    window.addEventListener("resize",ajustarTexto);
    if ("ResizeObserver" in window) new ResizeObserver(ajustarTexto).observe($("zonaCarta"));
  }
  iniciar();
}
