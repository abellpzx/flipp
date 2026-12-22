import { premios, mensajeFinal } from "./resumen.js";
import { prepararCompartir } from "./compartir.js";
import { crearEstadisticas, registrarCarta, registrarResultado, registrarEleccion, registrarSalto, crearBloqueo,
  leerSesion, guardarSesion, borrarSesion } from "./sesion.js";
import { crearPreferencias, tiposCastigo } from "./storage.js";
import { nivelesHumor, nivelesHot } from "./humor.js";
import { montarJuego, reglasTraidor } from "./juegos.js";
import { esperaPantalla } from "./equilibrado.js";
import { nivelesCastigo, turnosPorNivel, limitesCastigo, palabraCastigo, sugerirPlural, castigoPersonalizado } from "./castigos.js";
import { crearDestacador } from "./destacados.js";

const CLAVE_BIENVENIDA = "flipp_bienvenida_v1";
// Los botones de futuras categorías no forman parte del mazo jugable.
const proximamente = {
  cartas_personalizadas:{nombre:"Cartas personalizadas",color:"#BFA0FF"}
};
const subcategorias = {
  juicio:"El juicio", sincronizados:"Sincronizados", roast:"Roast", herencia:"La herencia",
  mision:"Misión secreta", traidor:"El traidor", sacrificio:"El sacrificio", bomba:"Bomba",
  casino:"Casino", policia:"El policía", mimica:"Mímica", tabu:"Tabú"
};

const instrucciones = {
  mimica:[
    "Solo quienes actúan pueden ver la pista. Al abrirla empieza el tiempo.",
    "En «Solo gestos» no vale hablar. Si se permite hablar, no digáis la respuesta.",
    "Quien acierte reparte. Si nadie acierta, paga cada intérprete."
  ],
  tabu:[
    "Mira la palabra en privado. El reloj empieza al abrirla.",
    "Da pistas sin decir la solución ni las cinco palabras prohibidas. Vale una respuesta equivalente.",
    "Quien acierte reparte. Si dices una prohibida, revelas la solución o se acaba el tiempo, te toca a ti."
  ],
  bomba:[
    "Pulsad «Iniciar bomba». Empieza la persona de la carta.",
    "Dad una respuesta nueva y pasad el móvil en círculo.",
    "El tiempo es secreto. Pierde quien tenga el móvil cuando explote."
  ],
  mision:[
    "Solo la persona elegida debe leer la misión.",
    "Consigue tu objetivo dentro del plazo sin pedirlo directamente. Si te descubren, pierdes.",
    "Al final el grupo decide si lo lograste. Si ganas, repartes. Si pierdes, te toca a ti."
  ],
  sincronizados:[
    "Contad hasta tres y responded a la vez sin daros pistas.",
    "Si coincidís, repartís la cantidad indicada entre los dos. Si no, cada uno la recibe entera."
  ],
  juicio:[
    "La defensa tiene 15 segundos para inventar una excusa.",
    "El juez decide si absuelve o condena. Solo paga la persona acusada si hay condena."
  ],
  roast:[
    "Improvisa una pulla sobre la persona de la carta siguiendo el tema.",
    "El público decide si ha tenido gracia. Si no le convences, te toca a ti."
  ],
  ruleta:["Cada persona anuncia rojo, negro o verde antes de girar.","Solo quienes fallen el color reciben la penalización."],
  moneda:["Elige cara o cruz. Si aciertas, eliges quién recibe la penalización. Si fallas, la recibes tú."],
  dados:["Lanzad un dado por persona en el orden indicado.","Pierde el número más bajo. Si empatáis, repetid la tirada."],
  dadoSolo:["Elige un número del 1 al 6. Al tocarlo se lanza el dado. Solo pierdes si sale tu número."],
  dadoGrupo:["Mostrad a la vez del 1 al 6 con los dedos. No cambiéis de número.","Lanzad el dado. Pierden quienes coincidan con el resultado."],
  naipes:["Adivina si la próxima carta es mayor o menor. El as vale 1 y el rey 13.",
    "Si empatas, repites. Si aciertas, el bote sube uno y sigue la persona de al lado.",
    "Quien falle recibe todo el bote. El bote se detiene en el máximo de la intensidad actual."]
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

// La carga del mazo puede continuar mientras el menú permanece inactivo.
export function prepararBienvenida() {
  const dialogo = document.getElementById("dialogoBienvenida");
  const accion = document.getElementById("btnBienvenida");
  const contenido = document.getElementById("contenidoBienvenida");
  const autor = document.getElementById("btnAutor");
  let aceptado = false;
  try { aceptado = localStorage.getItem(CLAVE_BIENVENIDA) === "1"; } catch {}
  if (!aceptado) {
    try { aceptado = sessionStorage.getItem(CLAVE_BIENVENIDA) === "1"; } catch {}
  }

  function abrir() {
    dialogo.setAttribute("closedby",aceptado ? "closerequest" : "none");
    if (aceptado) accion.textContent = "Cerrar";
    dialogo.showModal();
    contenido.scrollTop = 0;
  }

  function esperarLectura() {
    accion.disabled = true;
    accion.textContent = "Baja hasta el final";
    function comprobarFinal() {
      // Admite el redondeo de scrollTop y el caso en que todo el aviso cabe en pantalla.
      if (!dialogo.open || contenido.scrollHeight - contenido.clientHeight - contenido.scrollTop > 1) return;
      contenido.removeEventListener("scroll",comprobarFinal);
      window.removeEventListener("resize",comprobarFinal);
      function contar(segundos) {
        if (segundos > 0) {
          accion.textContent = "Aceptar en " + segundos + " s";
          setTimeout(() => contar(segundos - 1),1000);
        } else {
          accion.textContent = "Aceptar y continuar";
          accion.disabled = false;
        }
      }
      contar(3);
    }
    contenido.addEventListener("scroll",comprobarFinal);
    window.addEventListener("resize",comprobarFinal);
    comprobarFinal();
  }
  autor.onclick = abrir;
  dialogo.oncancel = evento => {
    if (!aceptado) evento.preventDefault();
  };
  dialogo.onclose = () => {
    // Algunos navegadores pueden cerrar el diálogo con el gesto de retroceso.
    if (!aceptado && !dialogo.open) abrir();
  };
  return new Promise(continuar => {
    accion.onclick = () => {
      if (accion.disabled) return;
      if (!aceptado) {
        aceptado = true;
        try { localStorage.setItem(CLAVE_BIENVENIDA,"1"); }
        catch {
          try { sessionStorage.setItem(CLAVE_BIENVENIDA,"1"); }
          catch { /* La aceptación se conserva en memoria mientras dure esta página. */ }
        }
        continuar();
      }
      dialogo.close();
    };
    if (aceptado) continuar();
    else {
      abrir();
      esperarLectura();
    }
  });
}

export function iniciarInterfaz(DATA, motor) {
  const preferencias = crearPreferencias(DATA);
  const {jugadores,ajustes,disponibles,limpiar,existe,guardar} = preferencias;
  let escribirDestacados = crearDestacador();
  const $ = id => document.getElementById(id);
  const simbolos = document.querySelectorAll("#partida .simbolo-fondo use");
  const colores = ["#D0FA54","#FF94CA","#74D6FF","#FFCB69","#BEA4FF","#85F0D3","#FF817B","#F9A9F0"];
  const campo = $("nombreJugador");
  const dialogo = $("dialogoSalir");
  const efectos = $("dialogoEfectos");
  const info = $("dialogoInfo");
  const btnEfectos = $("btnEfectos");
  const siguiente = $("btnSiguiente");
  let resultados = [];
  const btnPista = $("btnPista");
  const decision = $("decision");
  const dialogoDecision = $("dialogoDecision");
  let eleccion = 0;
  const dialogoPista = $("dialogoPista");
  let pista = "";
  const reloj = $("reloj");
  let temporizador = null;
  let segundosPista = 0, relojIniciado = false, esTabu = false;
  let juego = null, misionPendiente = false;
  const pantallaEncendida = crearBloqueo();
  let stats, estadoJuego, finPista, acumulado=0, inicio=null, borrador, pausadas=[];
  const ahora = () => acumulado + (inicio===null ? 0 : performance.now()-inicio);
  function actualizarTiempo() {
    const pausa = document.hidden || dialogo.open || !enPartida;
    if (pausa && inicio!==null) {
      acumulado=ahora();
      inicio=null;
      pausadas=$("partida").getAnimations({subtree:true}).filter(a=>a.playState==="running");
      pausadas.forEach(a=>a.pause());
      juego?.pausar(true);
    } else if (!pausa && inicio===null) {
      inicio=performance.now();
      pausadas.forEach(a=>{ if (a.playState!=="idle") a.play(); });
      pausadas=[];
      juego?.pausar(false);
    }
  }

  function guardarPartida() {
    if (!enPartida || !pantallaActual) return;
    const ok=guardarSesion({config:{jugadores,...ajustes},motor:motor.exportar(),stats,
      pantalla:pantallaActual,resultados,eleccion,estadoJuego,misionPendiente,finPista,tiempo:ahora()});
    if (!ok) borrarSesion();
  }

  function limpiarReloj() {
    clearInterval(temporizador);
    temporizador = null;
    relojIniciado = false;
    finPista=null;
    reloj.hidden = true;
    reloj.textContent = "";
    reloj.classList.remove("urgente");
  }

  function iniciarReloj(finGuardado) {
    relojIniciado = true;
    finPista = finGuardado ?? ahora() + segundosPista * 1000;
    btnPista.textContent = esTabu ? "Ver palabras" : "Ver pista";
    let anterior;
    function contar() {
      const segundos = Math.max(0,Math.ceil((finPista - ahora()) / 1000));
      if (segundos === anterior) return;
      anterior = segundos;
      escribirDestacados($("tituloPista"),(esTabu ? "Tabú" : "Mímica") + " · " + (segundos ? segundos + " s" : "¡Tiempo!"));
      if (segundos) escribirDestacados(reloj,segundos + " s");
      else reloj.textContent = "¡Tiempo!" + (esTabu ? " · " + pista.split("\n")[0] : "");
      reloj.classList.toggle("urgente",segundos <= 5);
      if (!segundos) {
        btnPista.textContent = esTabu ? "Revisar palabras" : "Revisar pista";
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
  let enPartida = false, pantallaActual = null;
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

  function pintarJugadores(lista,grupo,quitar) {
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

  function mostrarJugadores() {
    pintarJugadores($("listaJugadores"),jugadores,i=>{
      jugadores.splice(i,1);
      mostrarJugadores();
      guardar();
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

  const personalizado = $("personalizado");
  const progresivo = $("progresivo");
  const nivelActual = $("nivelActual");
  const singular = $("singular"), plural = $("plural");
  function validarAjustes() {
    const activo = formulario.elements.tipo_castigo.value === "personalizado";
    personalizado.hidden = !activo;
    const valor = castigoPersonalizado({singular:singular.value,plural:plural.value});
    const ayuda = $("ayudaCastigo");
    const error = activo && !valor && (singular.value || plural.value);
    for (const campo of [singular,plural]) {
      campo.disabled = !activo;
      campo.setAttribute("aria-invalid",String(!!error && !palabraCastigo(campo.value,campo.id)));
    }
    ayuda.classList.toggle("error",!!error);
    ayuda.textContent = valor ? "1 " + valor.singular + " · 3 " + valor.plural + " · Puedes editar el plural."
      : "Solo letras. De 2 a " + limitesCastigo.singular + " en singular y hasta " + limitesCastigo.plural + " en plural.";
    $("btnGuardar").disabled = !seleccion.size || (activo && !valor);
    return activo ? valor : ajustes.personalizado;
  }

  function selectorTipo() {
    const contenedor = $("tipoCastigo");
    for (const {nombre,id} of tiposCastigo) {
      const etiqueta = crear("label");
      const opcion = crear("input");
      opcion.type = "radio";
      opcion.name = "tipo_castigo";
      opcion.value = id;
      etiqueta.append(opcion,crear("span","",nombre));
      contenedor.append(etiqueta);
    }
    contenedor.onchange = validarAjustes;
    singular.maxLength = limitesCastigo.singular;
    plural.maxLength = limitesCastigo.plural;
    singular.oninput = () => {
      plural.value = sugerirPlural(singular.value);
      validarAjustes();
    };
    plural.oninput = validarAjustes;
  }

  // El rango utiliza índices, pero las preferencias conservan sus identificadores.
  const escalas = [];
  function escala(id,campo,opciones,alElegir) {
    const contenedor = $(id);
    const rango = crear("input");
    rango.type = "range";
    rango.min = 0;
    rango.max = opciones.length - 1;
    rango.step = 1;
    rango.setAttribute("aria-label",contenedor.closest("fieldset").querySelector("legend").textContent);
    contenedor.style.setProperty("--niveles",opciones.length);
    const botones = opciones.map(({nombre,icono},i) => {
      const boton = crear("button");
      boton.type = "button";
      boton.tabIndex = -1;
      const simbolo = crear("small","",icono);
      simbolo.setAttribute("aria-hidden","true");
      boton.append(simbolo,crear("span","",nombre));
      boton.onclick = () => elegir(i);
      return boton;
    });
    function elegir(indice) {
      rango.value = indice;
      rango.setAttribute("aria-valuetext",opciones[indice].nombre);
      contenedor.style.setProperty("--posicion",100 * indice / (opciones.length - 1) + "%");
      botones.forEach((b,i) => b.setAttribute("aria-pressed",String(i === indice)));
      alElegir?.(opciones[indice]);
    }
    rango.oninput = () => elegir(rango.valueAsNumber);
    const via = crear("div","via");
    via.append(crear("div","linea"),rango);
    contenedor.append(...botones,via);
    escalas.push({
      cargar:() => elegir(opciones.findIndex(o => o.id === ajustes[campo])),
      guardar:() => { ajustes[campo] = opciones[rango.valueAsNumber].id; }
    });
  }

  const intensidades = nivelesCastigo.map((n,i) => ({
    ...n, icono:n.id === "hardcore" ? "💀" : "🔥".repeat(i + 1)
  }));
  function actualizarProgresivo(nivel) {
    progresivo.disabled = nivel.id === "suave";
    if (progresivo.disabled) progresivo.checked = false;
    $("ayudaProgresivo").textContent = progresivo.disabled
      ? "Elige Normal, Fuerte o Hardcore para activarlo."
      : "Empieza en Suave y sube cada " + turnosPorNivel + " rondas hasta " + nivel.nombre + ".";
    progresivo.closest("label").title = $("ayudaProgresivo").textContent;
  }
  function resumen() {
    const buscar = (lista,valor) => lista.find(o => o.id === valor);
    const intensidad = buscar(intensidades,ajustes.cantidad_castigo);
    const humor = buscar(nivelesHumor,ajustes.humor);
    const hot = buscar(nivelesHot,ajustes.hot);
    const linea = $("resumen");
    linea.replaceChildren(...[intensidad,humor,hot].map(o => crear("span","",o.icono)));
    if (ajustes.progresivo) linea.firstChild.prepend("↗ ");
    const nombre = ajustes.progresivo ? "Progresivo hasta " + intensidad.nombre : intensidad.nombre;
    linea.setAttribute("aria-label",[nombre,humor.nombre,hot.id === "no" ? "Sin Hot" : hot.nombre].join(", "));
  }

  const formulario = $("personalizar");
  const seleccion = new Set();
  function actualizarCategorias() {
    for (const boton of $("listaCategorias").querySelectorAll(".categoria:enabled")) {
      boton.setAttribute("aria-pressed",String(seleccion.has(boton.dataset.categoria)));
    }
    $("contadorCategorias").textContent = seleccion.size;
    $("btnTodas").textContent = seleccion.size === disponibles.length ? "Quitar todas" : "Marcar todas";
    validarAjustes();
    $("avisoCategorias").hidden = !!seleccion.size;
  }

  function mostrarCategorias() {
    const grupos = [
      ["Clásicas","basica","yo_nunca","dilema","redes"],
      ["Retos y juegos","accion","mimica","tabu","duelo"],
      ["Efectos","virus","regla_global"],
      ["Cultura y trivial","cultura_general","cultura_musica","cultura_cine","cultura_deportes"],
      ["Descontrol","caos","especial"],
      ["Personalizadas","cartas_personalizadas"]
    ];
    for (const [titulo,...ids] of grupos) {
      const grupo = crear("section","grupo");
      const lista = crear("div","categorias-grupo");
      grupo.append(crear("h4","",titulo),lista);
      for (const id of ids) {
        if (disponibles.includes(id) || proximamente[id]) lista.append(botonCategoria(id));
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
    const cat = proximamente[id] ?? DATA.categorias[id];
    const boton = crear("button","categoria");
    boton.type = "button";
    boton.dataset.categoria = id;
    boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const dibujo = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const uso = document.createElementNS(dibujo.namespaceURI,"use");
    const signo = fondos[id]?.[0];
    uso.setAttribute("href",proximamente[id] ? "#lock" : rutaSimbolo(signo));
    dibujo.setAttribute("aria-hidden","true");
    dibujo.append(uso);
    boton.append(dibujo,crear("span","",cat.nombre));
    if (proximamente[id]) {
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
    progresivo.checked = ajustes.progresivo;
    escalas.forEach(e => e.cargar());
    for (const opcion of formulario.querySelectorAll("input[type=radio]")) {
      opcion.checked = ajustes[opcion.name] === opcion.value;
    }
    singular.value = ajustes.personalizado?.singular ?? "";
    plural.value = ajustes.personalizado?.plural ?? "";
    actualizarCategorias();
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
    const personalizado = validarAjustes();
    if ($("btnGuardar").disabled) return;
    escalas.forEach(e => e.guardar());
    ajustes.progresivo = progresivo.checked && !progresivo.disabled;
    Object.assign(ajustes,Object.fromEntries(new FormData(formulario)),{personalizado,categorias:[...seleccion]});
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
    const cabe = () => carta.offsetHeight <= zona.clientHeight - 4 && texto.scrollWidth <= zona.clientWidth;
    if (cabe()) return;
    let min = 16, max = Math.floor(parseFloat(getComputedStyle(texto).fontSize));
    while (min < max) {
      const medio = Math.ceil((min + max) / 2);
      texto.style.fontSize = medio + "px";
      if (cabe()) min = medio;
      else max = medio - 1;
    }
    texto.style.fontSize = min + "px";
  }

  // El selector nativo se abriría en la orientación del móvil, incluso con la carta girada.
  function seleccionar(indice) {
    eleccion=indice;
    decision.textContent=pantallaActual.opciones[indice]+" ▾";
    ajustarTexto();
  }

  function prepararDecision(opciones,finEfecto) {
    eleccion = 0;
    decision.hidden = !opciones;
    if (!opciones) return;
    $("tituloDecision").textContent = opciones[0];
    decision.textContent = opciones[0] + " ▾";
    $("candidatos").classList.toggle("fin-efecto",finEfecto);
    $("candidatos").replaceChildren(...opciones.slice(1).map((nombre,i) => {
      const boton = crear("button","",nombre);
      boton.onclick = () => {
        seleccionar(i+1);
        dialogoDecision.close();
        guardarPartida();
        actualizarControles();
      };
      return boton;
    }));
  }

  function actualizarEfectos(visibles = []) {
    const total = visibles.length;
    btnEfectos.hidden = !total;
    $("cuentaEfectos").textContent = total;
    btnEfectos.setAttribute("aria-label",total === 1 ? "Ver 1 efecto activo" : "Ver " + total + " efectos activos");
    if (!total) $("listaEfectos").replaceChildren();
  }

  // Solo crear los textos y sus destacados cuando se consulte el diálogo.
  function mostrarEfectos(visibles) {
    const lista = $("listaEfectos");
    lista.replaceChildren();
    for (const [id,titulo] of [["virus","Virus"],["regla_global","Reglas globales"]]) {
      const activos = visibles.filter(e => e.categoria === id);
      if (!activos.length) continue;
      const grupo = crear("section");
      grupo.style.setProperty("--tema",DATA.categorias[id].color);
      const items = crear("ul");
      for (const {texto,fragmentos,rondas} of activos) {
        const item = crear("li");
        const regla = crear("div");
        escribirDestacados(regla,texto,fragmentos);
        item.append(regla,crear("small","",rondas === 1 ? "Última ronda" : "Quedan " + rondas + " rondas"));
        items.append(item);
      }
      grupo.append(crear("h3","",titulo),items);
      lista.append(grupo);
    }
    efectos.showModal();
    lista.scrollTop = 0;
  }

  function prepararAyuda(datos) {
    const clave = datos.subcategoria;
    let pasos = instrucciones[clave === "casino" ? datos.juego : clave];
    if (clave === "traidor") {
      pasos = ["Decidid por separado y en privado. Revelad ambas decisiones al grupo al final.",...reglasTraidor(datos)];
    }
    if (clave === "mimica" && !datos.pista) {
      pasos = ["Interpretad la escena de la carta. En este reto no hay pista secreta.",
        "Seguid la condición indicada para decidir quién recibe la penalización."];
    }
    $("btnInfo").hidden = !pasos;
    if (!pasos) return;
    const titulo = subcategorias[clave];
    $("btnInfo").setAttribute("aria-label","Cómo se juega a " + titulo);
    $("tituloInfo").textContent = titulo;
    $("reglasInfo").replaceChildren(...pasos.map(p => crear("li","",p)));
  }

  function mostrarCarta(datos,sesion) {
    estadoJuego=sesion?.estadoJuego ?? {pasos:[],azar:[]};
    if (datos.categoriaPrincipal==="virus") estadoJuego.grupo ??= [...jugadores];
    registrarCarta(stats,datos,jugadores);
    pantallaActual = datos;
    juego?.cerrar();
    juego = null;
    actualizarEfectos(datos.efectosVisibles);
    misionPendiente = datos.juego === "mision" && datos.tipo === "normal";
    prepararDecision(datos.opciones,datos.tipo === "limite");
    limpiarReloj();
    esTabu = datos.categoriaPrincipal === "tabu";
    segundosPista = datos.segundos || 0;
    if (segundosPista) {
      reloj.hidden = false;
      escribirDestacados(reloj,segundosPista + " s");
    }
    $("modoPista").hidden = !datos.modo;
    $("modoPista").textContent = datos.modo || "";
    btnPista.textContent = esTabu ? "Ver palabra e iniciar" : segundosPista ? "Ver pista e iniciar" : "Ver pista en privado";
    dialogoPista.classList.toggle("tabu",esTabu);
    $("tituloPista").textContent = esTabu ? "Tabú · Palabra secreta y cinco prohibidas" : "Solo para quien actúa";
    $("ocultarPista").textContent = esTabu ? "Ocultar palabras" : "Ocultar y jugar";
    pista = datos.pista || "";
    $("controlesPista").hidden = !pista;
    if (misionPendiente) {
      btnPista.textContent = "Ver misión en privado";
      $("tituloPista").textContent = "Misión secreta · Solo para ti";
      $("ocultarPista").textContent = "Ocultar misión";
    }
    const cierre = datos.tipo === "cierre";
    const maximo = datos.categoriaPrincipal === "castigo_maximo";
    const especial = datos.categoriaPrincipal === "especial";
    const fondo = datos.color;
    const cierreNormal = cierre && !maximo && !especial;
    $("partida").classList.toggle("especial",especial);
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
    $("cabeceraCarta").hidden = !etiqueta;
    rotulo.textContent = etiqueta;
    escribirDestacados($("textoCarta"),datos.texto,datos.fragmentos);
    $("detalleCarta").hidden = !datos.detalle;
    if (datos.detalle) escribirDestacados($("detalleCarta"),datos.detalle.texto,datos.detalle.fragmentos);
    $("numeroTurno").textContent = datos.tipo==="normal" ? "Ronda " + String(datos.turno).padStart(2,"0") : "";
    if (ajustes.progresivo && nivelActual.dataset.nivel !== datos.intensidad) {
      const nivel = intensidades.find(n => n.id === datos.intensidad);
      nivelActual.textContent = " · " + nivel.nombre;
      nivelActual.dataset.nivel = nivel.id;
      nivelActual.classList.toggle("subida",nivel.id !== "suave");
      if (nivel.id !== "suave") {
        setTimeout(() => nivelActual.classList.remove("subida"),2200);
      }
    }
    $("carta").classList.remove("entrando");
    prepararAyuda(datos);
    if (datos.juego && !misionPendiente) {
      // Los mandos del minijuego ya ajustan el texto y el desplazamiento.
      juego = montarJuego(datos,estadoJuego,ajustarTexto,actualizarControles,escribirDestacados,
        ahora,guardarPartida,evento=>registrarResultado(stats,datos,evento));
    } else {
      ajustarTexto();
      $("zonaCarta").scrollTop = 0;
    }
    if (sesion) {
      if (sesion.eleccion) seleccionar(sesion.eleccion);
      if (sesion.finPista!=null) iniciarReloj(sesion.finPista);
      if (misionPendiente && !sesion.misionPendiente) misionPendiente=false;
    }
    void $("carta").offsetWidth;
    $("carta").classList.add("entrando");
  }

  function requiereAccion() {
    return juego?.activo || misionPendiente || (!decision.hidden && !eleccion && pantallaActual?.tipo==="normal");
  }

  function actualizarControles() {
    const bloqueado = !enPartida || !!espera || dialogo.open;
    $("piePartida").hidden = pantallaActual?.tipo !== "normal" || !!(juego && !juego.activo);
    $("btnInfo").disabled = bloqueado;
    btnEfectos.disabled = bloqueado;
    btnPista.disabled = bloqueado;
    siguiente.hidden = !enPartida;
    $("textoSiguiente").textContent = requiereAccion() ? "Saltar" :
      pantallaActual?.soloReglas ? "Siguiente regla" : "Siguiente";
    decision.disabled = bloqueado;
    siguiente.disabled = bloqueado || (pantallaActual?.tipo==="limite" && !eleccion);
    siguiente.setAttribute("aria-busy",String(!!espera));
  }

  function avanzar(descartar=false) {
    if (!enPartida) return;
    try {
      if (resultados.length) {
        mostrarCarta(resultados.shift());
      } else {
        const datos = descartar ? motor.saltarCarta(pantallaActual) : motor.siguienteCarta(eleccion);
        if (descartar) registrarSalto(stats,pantallaActual,estadoJuego.grupo ?? jugadores);
        else registrarEleccion(stats,pantallaActual,eleccion);
        resultados = datos.resultados;
        delete datos.resultados;
        mostrarCarta(datos);
      }
      actualizarControles();
      guardarPartida();
    } catch (error) {
      volverAlLobby();
      mensaje(error.message || "No se pudo cargar la carta.");
    }
  }

  // La animación y el cambio de turno comparten un único reloj.
  function iniciarEspera() {
    if (siguiente.disabled) return;
    if (!enPartida || espera || document.querySelector("dialog[open]")) return;
    const descartar=requiereAccion();
    // Detener el juego al pulsar para que no se resuelva durante la transición.
    if (descartar) juego?.detener();
    $("progreso").hidden = false;
    const animacion = $("barraProgreso").animate(
      [{transform:"scaleX(0)"},{transform:"scaleX(1)"}],
      {duration:esperaPantalla(pantallaActual,juego && !juego.activo),easing:"linear",fill:"forwards"}
    );
    espera = animacion;
    actualizarControles();
    animacion.onfinish = () => {
      if (espera !== animacion || !enPartida) return;
      cancelarEspera();
      avanzar(descartar);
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

  function empezar(sesion) {
    if (enPartida || jugadores.length < 2) return;
    campo.blur();
    guardar();
    try {
      if (sesion) motor.restaurar(sesion.config,sesion.motor);
      else motor.iniciar({jugadores,...ajustes});
    }
    catch (error) {
      if (sesion) throw error;
      mensaje(error.message);
      return;
    }
    escribirDestacados = crearDestacador(ajustes.tipo_castigo === "personalizado" ? ajustes.personalizado : null);
    stats=sesion?.stats ?? crearEstadisticas();
    acumulado=sesion?.tiempo ?? 0;
    enPartida = true;
    actualizarTiempo();
    pantallaEncendida(true);
    nivelActual.textContent = "";
    delete nivelActual.dataset.nivel;
    nivelActual.classList.remove("subida");
    $("lobby").hidden = true;
    $("partida").hidden = false;
    if (!sesion) return avanzar();
    resultados=sesion.resultados;
    mostrarCarta(sesion.pantalla,sesion);
    actualizarControles();
    guardarPartida();
  }

  function volverAlLobby() {
    pantallaEncendida(false);
    inicio=null;
    pausadas=[];
    borrarSesion();
    juego?.cerrar();
    juego = null;
    misionPendiente = false;
    resultados = [];
    limpiarReloj();
    esTabu = false;
    pista = "";
    if (dialogoPista.open) dialogoPista.close();
    if (efectos.open) efectos.close();
    if (info.open) info.close();
    actualizarEfectos();
    pantallaActual = null;
    enPartida = false;
    cancelarEspera();
    if (dialogo.open) dialogo.close();
    motor.finalizar();
    $("partida").hidden = true;
    $("lobby").hidden = false;
    actualizarFondo();
    actualizarControles();
    mensaje();
    guardar();
  }

  function seccion(id) {
    for (const k of ["pausa","gestion","confirmacion"]) $(k).hidden=k!==id;
    const titulo=$(id).querySelector("h2");
    dialogo.setAttribute("aria-labelledby",titulo.id);
    dialogo.scrollTop=0;
    if (dialogo.open) $(id).querySelector("button").focus({preventScroll:true});
  }

  function continuar() {
    dialogo.close();
    actualizarTiempo();
    actualizarControles();
  }

  function duracion(ms) {
    const s=Math.floor(ms/1000);
    return Math.floor(s/60)+" min "+String(s%60).padStart(2,"0")+" s";
  }

  function solicitarSalida() {
    if (!enPartida || dialogo.open) return;
    seccion("pausa");
    $("datosPausa").textContent="Ronda "+stats.rondas+" · "+jugadores.length+" jugadores · "+duracion(ahora());
    dialogo.showModal();
    actualizarTiempo();
    actualizarControles();
    guardarPartida();
  }

  function pintarGestion() {
    pintarJugadores($("listaPausa"),borrador,i=>{
      borrador.splice(i,1);
      pintarGestion();
    });
    $("guardarGestion").disabled=borrador.length<2;
    $("errorPausa").textContent=borrador.length<2 ? "Se necesitan al menos dos jugadores." : "";
  }

  function incluirJugador() {
    const campo=$("nombrePausa"), nombre=limpiar(campo.value);
    if (!nombre || existe(nombre,borrador)) {
      $("errorPausa").textContent=nombre ? "Ese nombre ya está en la lista." : "Escribe un nombre.";
      campo.focus();
      return false;
    }
    borrador.push(nombre);
    campo.value="";
    pintarGestion();
    $("listaPausa").scrollTop=$("listaPausa").scrollHeight;
    return true;
  }

  function guardarGrupo() {
    if ($("nombrePausa").value.trim() && !incluirJugador()) return;
    if (borrador.length<2) return;
    const actual=pantallaActual;
    const elegido=actual.opciones?.[eleccion];
    const vigente=p=>!p.fragmentos?.some(f=>f.tipo==="jugador" && !borrador.includes(f.valor));
    resultados=resultados.filter(vigente);
    const conservar=motor.cambiarJugadores({jugadores:borrador,...ajustes},actual,resultados);
    jugadores.splice(0,jugadores.length,...borrador);
    mostrarJugadores();
    guardar();
    if (!conservar) {
      cancelarEspera();
      continuar();
      avanzar();
      return;
    }
    actualizarEfectos(actual.efectosVisibles);
    prepararDecision(actual.opciones,false);
    const indice=actual.opciones?.indexOf(elegido);
    if (indice>0) seleccionar(indice);
    else if (actual.opciones) cancelarEspera();
    // Conservar la carta hasta pulsar Siguiente, sin exigir el voto ni la
    // penalización de alguien que ya no está. Desechar también los votos privados.
    const minimo=DATA.cartas.find(c=>c.id===actual.id)?.minJugadores ?? 2;
    if (actual.juego && !estadoJuego.resuelto && (!vigente(actual) || jugadores.length<minimo)) {
      delete actual.juego;
      delete actual.subcategoria;
      delete actual.pista;
      actual.detalle={texto:"El grupo ha cambiado. Podéis pasar sin penalización."};
      mostrarCarta(actual);
    }
    continuar();
    ajustarTexto();
    guardarPartida();
  }

  function finalizarConResumen() {
    const ms=ahora();
    volverAlLobby();
    if (stats.rondas<5) return;
    const detalle=$("detalleFin");
    $("mensajeFin").textContent=mensajeFinal(stats.rondas);
    $("tiempoFin").textContent=ms<60000 ? Math.floor(ms/1000)+" s" : Math.floor(ms/60000)+" min";
    $("rondasFin").textContent=stats.rondas;
    $("personasFin").textContent=stats.personas.length;
    const lista=premios(stats,ajustes.humor);
    $("premiosFin").hidden=!lista.length;
    $("ganadoresFin").replaceChildren(...lista.map(({titulo,nombres,detalle,frase})=>{
      const tarjeta=crear("article","premio");
      tarjeta.append(crear("h4","",titulo),crear("strong","",nombres.join(", ")),
        crear("small","",detalle),crear("p","",frase));
      return tarjeta;
    }));
    $("estadisticasFin").open=!lista.length;
    const filas=$("filasFin");
    filas.replaceChildren();
    function fila(nombre,valor) {
      const item=crear("div","fila");
      item.append(crear("span","",nombre),crear("strong","",String(valor)));
      filas.append(item);
    }
    fila("Tiempo de juego",duracion(ms));
    fila("Intensidad alcanzada",nivelNombre(stats.intensidad));
    for (const [titulo,valor] of [["Virus activados",stats.virus],
      ["Misiones completadas",stats.misiones && stats.logros+" de "+stats.misiones],
      ["Bombas explotadas",stats.bombas],["Traiciones",stats.traiciones]]) {
      if (valor) fila(titulo,valor);
    }
    filas.append(crear("h4","","Cartas por categoría"));
    let pendientes=stats.rondas;
    const categorias=Object.entries(stats.porCategoria ?? {}).sort((a,b)=>b[1]-a[1]);
    const reparto=[];
    for (const [id,total] of categorias) {
      const categoria=DATA.categorias[id];
      if (!categoria) continue;
      reparto.push({nombre:categoria.nombre,color:categoria.colorMenu ?? categoria.color,total});
      const item=crear("div","fila repartoCategoria");
      item.style.setProperty("--color",categoria.colorMenu ?? categoria.color);
      item.append(crear("span","",categoria.nombre),crear("strong","",String(total)));
      filas.append(item);
      pendientes-=total;
    }
    // Las partidas guardadas antes de incluir el desglose no conservan el historial.
    if (pendientes>0) {
      fila("Rondas anteriores sin desglose",pendientes);
      reparto.push({nombre:"Sin desglose",color:"#aaa5bf",total:pendientes});
    }
    $("finPartida").showModal();
    detalle.scrollTop=0;
    prepararCompartir({
      mensaje:$("mensajeFin").textContent, duracion:$("tiempoFin").textContent,
      rondas:stats.rondas, jugadores:stats.personas.length, intensidad:nivelNombre(stats.intensidad),
      premios:lista, categorias:reparto
    });
  }

  const nivelNombre=id=>nivelesCastigo.find(n=>n.id===id)?.nombre ?? "";
  function recuperar() {
    const sesion=leerSesion();
    if (!sesion) return;
    const aviso=$("recuperacion");
    $("datosRecuperar").textContent=sesion.config.jugadores.length+" jugadores · Ronda "+
      sesion.motor.turno+" · "+nivelNombre(sesion.stats.intensidad);
    aviso.oncancel=e=>e.preventDefault();
    $("descartar").onclick=()=>{ borrarSesion(); aviso.close(); };
    $("recuperar").onclick=()=>{
      aviso.close();
      try {
        const {jugadores:grupo,...opciones}=sesion.config;
        jugadores.splice(0,jugadores.length,...grupo);
        Object.assign(ajustes,opciones);
        mostrarJugadores();
        resumen();
        empezar(sesion);
      } catch {
        volverAlLobby();
        mensaje("No se pudo recuperar esta partida.");
      }
    };
    aviso.showModal();
  }

  function iniciar() {

    mostrarJugadores();
    escala("cantidadCastigo","cantidad_castigo",intensidades,actualizarProgresivo);
    selectorTipo();
    escala("humor","humor",nivelesHumor);
    escala("hot","hot",nivelesHot);
    mostrarCategorias();
    resumen();
    $("btnPersonalizar").onclick = abrirAjustes;
    $("btnAtras").onclick = cerrarAjustes;
    formulario.onsubmit = guardarAjustes;
    actualizarControles();
    campo.oninput = () => mensaje();
    $("formJugador").onsubmit = anadir;
    $("btnEmpezar").onclick = () => empezar();
    siguiente.onclick = iniciarEspera;
    $("btnInfo").onclick = () => info.showModal();
    btnEfectos.onclick = () => mostrarEfectos(pantallaActual.efectosVisibles);
    decision.onclick = () => dialogoDecision.showModal();
    $("cancelarDecision").onclick = () => dialogoDecision.close();
    btnPista.onclick = () => {
      if (!pista || btnPista.disabled) return;
      escribirDestacados($("textoPista"),pista);
      dialogoPista.showModal();
      if (misionPendiente) {
        misionPendiente = false;
        actualizarControles();
      }
      // El reloj sigue visible al agotarse hasta que cambiamos de carta.
      if (segundosPista && !relojIniciado) iniciarReloj();
      guardarPartida();
    };
    dialogoPista.onclose = () => { if (!dialogoPista.open) $("textoPista").textContent = ""; };
    $("ocultarPista").onclick = evento => {
      evento.preventDefault();
      dialogoPista.close();
      $("textoPista").textContent = "";
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && dialogoPista.open) dialogoPista.close();
      actualizarTiempo();
      pantallaEncendida(enPartida);
      if (document.hidden) guardarPartida();
    });
    $("btnVolver").onclick = solicitarSalida;
    $("continuar").onclick=continuar;
    $("gestionar").onclick=()=>{
      borrador=[...jugadores];
      $("nombrePausa").value="";
      pintarGestion();
      seccion("gestion");
    };
    $("formPausa").onsubmit=e=>{ e.preventDefault(); if (incluirJugador()) $("nombrePausa").focus(); };
    $("guardarGestion").onclick=guardarGrupo;
    $("cancelarGestion").onclick=()=>seccion("pausa");
    $("salirMenu").onclick=()=>seccion("confirmacion");
    $("btnCancelarSalir").onclick=continuar;
    $("btnConfirmarSalir").onclick=finalizarConResumen;
    dialogo.oncancel=e=>{
      e.preventDefault();
      if ($("pausa").hidden) seccion("pausa");
      else continuar();
    };
    $("version").textContent="v"+globalThis.FLIPP_VERSION;
    recuperar();
    window.addEventListener("pagehide",()=>{ guardarPartida(); pantallaEncendida(false); });
    window.addEventListener("pageshow",()=>pantallaEncendida(enPartida));
    document.addEventListener("keydown",evento => {
      if (!formulario.hidden && evento.key === "Escape") cerrarAjustes();
      if (!enPartida || document.querySelector("dialog[open]") || evento.repeat) return;
      if (evento.key === "Escape") { evento.preventDefault(); solicitarSalida(); }
      if (evento.key === "ArrowRight" && evento.target !== decision) iniciarEspera();
    });
    if ("ResizeObserver" in window) new ResizeObserver(ajustarTexto).observe($("zonaCarta"),{box:"border-box"});
    else window.addEventListener("resize",ajustarTexto);
  }
  iniciar();
}
