import { crearPreferencias, tiposCastigo } from "./storage.js";
import { nivelesHumor, nivelesHot } from "./humor.js";
import { montarJuego } from "./juegos.js";
import { nivelesCastigo } from "./castigos.js";
import { escribirDestacados } from "./destacados.js";

const DURACION_ESPERA_MS = 1500;
const subcategorias = {
  juicio:"El juicio", sincronizados:"Sincronizados", roast:"Roast", herencia:"La herencia",
  mision:"Misión secreta", traidor:"El traidor", sacrificio:"El sacrificio", bomba:"Bomba",
  casino:"Casino", policia:"El policía"
};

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

function rutaSimbolo(id) {
  return id.startsWith("#") ? id : "./icons/fondos.svg#" + id;
}

// La interfaz recibe la sesión y nunca accede directamente al motor.
export function iniciarInterfaz(DATA, {esHost, iniciarPartida, finalizarPartida, pedirSiguienteCarta}) {
  const preferencias = crearPreferencias(DATA);
  const {jugadores,ajustes,disponibles,limpiar,existe,guardar} = preferencias;
  const $ = id => document.getElementById(id);
  const simbolos = document.querySelectorAll("#partida .simbolo-fondo use");
  const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];
  const campo = $("nombreJugador");
  const dialogo = $("dialogoSalir");
  const efectos = $("dialogoEfectos");
  const btnEfectos = $("btnEfectos");
  const siguiente = $("btnSiguiente");
  let resultados = [];
  const btnPista = $("btnPista");
  const decision = $("decision");
  const dialogoDecision = $("dialogoDecision");
  let eleccion = 0;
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
  const temaMenu = tema.content;
  function actualizarFondo(color) {
    tema.content = color ?? temaMenu;
    document.documentElement.style.setProperty("--fondo-partida",color ?? "");
  }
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
      "");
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

  function selector(id,campo,opciones) {
    const contenedor = $(id);
    for (const {nombre,id:valor,icono} of opciones) {
      const etiqueta = crear("label");
      const opcion = crear("input");
      opcion.type = "radio";
      opcion.name = campo;
      opcion.value = valor;
      const texto = crear("span","",nombre);
      if (icono) {
        const simbolo = crear("small","",icono);
        simbolo.setAttribute("aria-hidden","true");
        texto.append(simbolo);
      }
      etiqueta.append(opcion,texto);
      contenedor.append(etiqueta);
    }
  }

  const intensidades = nivelesCastigo.map((n,i) => ({
    ...n, icono:n.id === "hardcore" ? "💀" : "🔥".repeat(i + 1)
  }));
  function resumen() {
    const buscar = (lista,valor) => lista.find(o => o.id === valor);
    const intensidad = buscar(intensidades,ajustes.cantidad_castigo);
    const humor = buscar(nivelesHumor,ajustes.humor);
    const hot = buscar(nivelesHot,ajustes.hot);
    const linea = $("resumen");
    linea.replaceChildren(...[intensidad,humor,hot].map(o => crear("span","",o.icono)));
    linea.setAttribute("aria-label",[intensidad.nombre,humor.nombre,hot.id === "no" ? "Sin Hot" : hot.nombre].join(", "));
  }

  const formulario = $("personalizar");
  const seleccion = new Set();
  function actualizarCategorias() {
    for (const boton of $("listaCategorias").querySelectorAll(".categoria:enabled")) {
      boton.setAttribute("aria-pressed",String(seleccion.has(boton.dataset.categoria)));
    }
    $("contadorCategorias").textContent = seleccion.size;
    $("btnTodas").textContent = seleccion.size === disponibles.length ? "Quitar todas" : "Marcar todas";
    $("btnGuardar").disabled = !seleccion.size;
    $("avisoCategorias").hidden = !!seleccion.size;
  }

  function mostrarCategorias() {
    const grupos = [
      ["Clásicas","basica","yo_nunca","dilema","redes"],
      ["Retos y juegos","accion","mimica","tabu","duelo"],
      ["Maldiciones","virus","regla_global"],
      ["Cultura y trivial","cultura_general","cultura_musica","cultura_cine","cultura_deportes"],
      ["Especiales","caos","especial"],
      ["Personalizadas","cartas_personalizadas"]
    ];
    for (const [titulo,...ids] of grupos) {
      const grupo = crear("section","grupo");
      const lista = crear("div","categorias-grupo");
      grupo.append(crear("h4","",titulo),lista);
      for (const id of ids) {
        if (disponibles.includes(id) || DATA.categorias[id]?.multijugador) lista.append(botonCategoria(id));
      }
      if (lista.childElementCount) $("listaCategorias").append(grupo);
    }
    $("btnTodas").onclick = () => {
      if (seleccion.size === disponibles.length) seleccion.clear();
      else disponibles.forEach(id => seleccion.add(id));
      actualizarCategorias();
    };
  }

  function botonCategoria(id) {
    const cat = DATA.categorias[id];
    const boton = crear("button","categoria");
    boton.type = "button";
    boton.dataset.categoria = id;
    boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const dibujo = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const uso = document.createElementNS(dibujo.namespaceURI,"use");
    const signo = fondos[id]?.[0];
    uso.setAttribute("href",cat.multijugador ? "#lock" : rutaSimbolo(signo));
    dibujo.setAttribute("aria-hidden","true");
    dibujo.append(uso);
    boton.append(dibujo,crear("span","",cat.nombre));
    if (cat.multijugador) {
      boton.disabled = true;
      dibujo.classList.add("icono");
      boton.append(crear("small","","Próximamente"));
    } else {
      const marca = document.createElementNS(dibujo.namespaceURI,"svg");
      marca.classList.add("seleccion");
      marca.setAttribute("aria-hidden","true");
      marca.setAttribute("viewBox","0 0 20 20");
      const trazo = document.createElementNS(dibujo.namespaceURI,"path");
      trazo.setAttribute("d","M4 10l4 4 8-8");
      marca.append(trazo);
      boton.append(marca);
      boton.onclick = () => {
        if (seleccion.has(id)) seleccion.delete(id);
        else seleccion.add(id);
        actualizarCategorias();
      };
    }
    return boton;
  }

  function abrirAjustes() {
    campo.blur();
    seleccion.clear();
    ajustes.categorias.forEach(id => seleccion.add(id));
    actualizarCategorias();
    for (const opcion of formulario.querySelectorAll("input")) {
      opcion.checked = ajustes[opcion.name] === opcion.value;
    }
    $("lobby").hidden = true;
    formulario.hidden = false;
    $("opciones").scrollTop = 0;
    $("btnAtras").focus({preventScroll:true});
  }

  function cerrarAjustes() {
    formulario.hidden = true;
    $("lobby").hidden = false;
    $("btnPersonalizar").focus({preventScroll:true});
  }

  function guardarAjustes(evento) {
    evento.preventDefault();
    if (!seleccion.size) return;
    Object.assign(ajustes,Object.fromEntries(new FormData(formulario)),{categorias:[...seleccion]});
    guardar();
    resumen();
    mensaje();
    cerrarAjustes();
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

  // El selector nativo se abriría en la orientación del móvil, incluso con la carta girada.
  function prepararDecision(opciones) {
    eleccion = 0;
    decision.hidden = !opciones;
    if (!opciones) return;
    $("tituloDecision").textContent = opciones[0];
    decision.textContent = opciones[0] + " ▾";
    $("candidatos").replaceChildren(...opciones.slice(1).map((nombre,i) => {
      const boton = crear("button","",nombre);
      boton.onclick = () => {
        eleccion = i + 1;
        decision.textContent = nombre + " ▾";
        dialogoDecision.close();
        ajustarTexto();
        actualizarHost();
      };
      return boton;
    }));
  }

  function actualizarVirus(virus = []) {
    btnEfectos.hidden = !virus.length;
    $("cuentaVirus").textContent = virus.length;
    btnEfectos.setAttribute("aria-label",virus.length === 1 ? "Ver 1 virus activo" : "Ver " + virus.length + " virus activos");
    $("listaVirus").replaceChildren(...virus.map(({texto,fragmentos,rondas}) => {
      const item = crear("li");
      const regla = crear("div");
      escribirDestacados(regla,texto,fragmentos);
      item.append(regla,crear("small","",rondas === 1 ? "Última ronda" : "Quedan " + rondas + " rondas"));
      return item;
    }));
  }

  function mostrarCarta(datos, esResultado = false) {
    juego?.cerrar();
    juego = null;
    actualizarVirus(datos.virusActivos);
    misionPendiente = datos.juego === "mision" && datos.tipo === "normal";
    prepararDecision(datos.opciones);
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
      uso.setAttribute("href",rutaSimbolo(id));
    });
    actualizarFondo(cierreNormal ? "#171525" : fondo);
    const nombre = subcategorias[datos.subcategoria ?? datos.juego];
    const rotulo = $("etiquetaCarta");
    rotulo.classList.toggle("subcategoria",especial || !!nombre);
    let etiqueta = cierre ? datos.etiqueta : nombre || "";
    if (cierre && !especial && !nombre) etiqueta = "ϟ " + etiqueta;
    rotulo.hidden = !etiqueta;
    rotulo.textContent = etiqueta;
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
    btnEfectos.disabled = !enPartida || cargando || !!espera;
    btnPista.disabled = !enPartida || cargando || !!espera;
    siguiente.hidden = esHost !== true || !!juego?.activo;
    decision.disabled = !esHost || !enPartida || cargando || !!espera || dialogo.open;
    siguiente.disabled = siguiente.hidden || misionPendiente || decision.disabled || (!decision.hidden && !eleccion);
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
        const datos = await pedirSiguienteCarta(eleccion);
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
    if (!esHost || !enPartida || cargando || espera || dialogo.open || dialogoPista.open || efectos.open) return;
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
    try { iniciarPartida({jugadores,...ajustes}); }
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
    if (efectos.open) efectos.close();
    actualizarVirus();
    sesion++;
    enPartida = false;
    cargando = false;
    cancelarEspera();
    if (dialogo.open) dialogo.close();
    finalizarPartida();
    $("partida").hidden = true;
    $("lobby").hidden = false;
    actualizarFondo();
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
    selector("cantidadCastigo","cantidad_castigo",intensidades);
    selector("tipoCastigo","tipo_castigo",tiposCastigo);
    selector("humor","humor",nivelesHumor);
    selector("hot","hot",nivelesHot);
    mostrarCategorias();
    resumen();
    $("btnPersonalizar").onclick = abrirAjustes;
    $("btnAtras").onclick = cerrarAjustes;
    formulario.onsubmit = guardarAjustes;
    actualizarHost();
    campo.oninput = () => mensaje();
    $("formJugador").onsubmit = anadir;
    $("btnEmpezar").onclick = empezar;
    siguiente.onclick = iniciarEspera;
    btnEfectos.onclick = () => {
      efectos.showModal();
      $("listaVirus").scrollTop = 0;
    };
    decision.onclick = () => dialogoDecision.showModal();
    $("cancelarDecision").onclick = () => dialogoDecision.close();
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
      if (!formulario.hidden && evento.key === "Escape") cerrarAjustes();
      if (!enPartida || dialogo.open || dialogoPista.open || dialogoDecision.open || efectos.open || evento.repeat) return;
      if (evento.key === "Escape") { evento.preventDefault(); solicitarSalida(); }
      if (evento.key === "ArrowRight" && evento.target !== decision) iniciarEspera();
    });
    // CSS reacciona al cambio de tamaño aunque el ángulo llegue más tarde.
    // Al escribir en vertical, el teclado puede dejar la ventana más ancha que alta.
    function orientarMenu() {
      const angulo = screen.orientation?.angle ?? window.orientation ?? 0;
      const tumbado = Math.abs(angulo) % 180 === 90 || screen.width > screen.height;
      $("app").classList.toggle("teclado-vertical",document.activeElement === campo && !tumbado);
      if (tumbado) $("app").classList.toggle("giro-inverso",angulo === 270 || angulo === -90);
    }
    orientarMenu();
    campo.addEventListener("focus",orientarMenu);
    campo.addEventListener("blur",orientarMenu);
    screen.orientation?.addEventListener?.("change",orientarMenu);
    window.addEventListener("orientationchange",orientarMenu);
    window.addEventListener("resize",ajustarTexto);
    if ("ResizeObserver" in window) new ResizeObserver(ajustarTexto).observe($("zonaCarta"));
  }
  iniciar();
}
