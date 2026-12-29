import { $, crear, fondos, rutaSimbolo, abrirDialogo, animar, pulso } from "./interfaz.js";
import { tiposCastigo } from "./storage.js";
import { nivelesHumor, nivelesHot, hotDisponible } from "./humor.js";
import { nivelesCastigo, turnosPorNivel, limitesCastigo, palabraCastigo, sugerirPlural, castigoPersonalizado } from "./castigos.js";

const descripcion = {
  basica:"Preguntas y situaciones para conocer mejor al grupo.",
  yo_nunca:"Descubrid quién ha vivido cada experiencia.",
  dilema:"Votad con el pulgar arriba o abajo y adivinad qué elegirían los demás.",
  redes:"Retos sobre mensajes, perfiles y redes sociales.",
  accion:"Cumple el reto que propone la carta.",
  mimica:"Imita a alguien o representa una escena.",
  tabu:"Da pistas sin usar las palabras prohibidas.",
  lectura_labios:"Vocaliza una frase sin emitir sonido ni hacer gestos. El resto lee tus labios.",
  quien_soy:"Descubre tu identidad haciendo preguntas que se respondan con sí o no.",
  duelo:"Enfréntate a otro jugador en una prueba.",
  virus:"Efectos y misiones secretas que afectan a uno o varios jugadores durante varias rondas.",
  regla_global:"Hasta tres reglas compatibles durante 4 a 10 rondas. Si solo jugáis con reglas, cada una sustituye a la anterior.",
  cultura_general:"Pon a prueba tus conocimientos sobre temas variados.",
  cultura_musica:"Preguntas sobre artistas, canciones y grupos.",
  cultura_cine:"Adivina títulos y recuerda personajes de películas y series.",
  cultura_deportes:"Preguntas sobre deportes, competiciones y deportistas.",
  caos:"Juegos colectivos de reflejos, coordinación y confusión.",
  roast:"Pullas y verdades que nadie te ha pedido. Aquí pilláis todos.",
  bomba:"Pasad el móvil y responded por turnos antes de que explote. Mínimo 3 jugadores.",
  casino:"Ruleta, dados, monedas y naipes. La suerte decide.",
  traicion:"Decisiones secretas, pactos y giros inesperados.",
  arcade:"Pon a prueba tus reflejos, puntería y sentido del tiempo.",
  castigo_maximo:"El grupo decide qué es el castigo máximo. Se aplica en todas las cartas de este mazo, con cualquier intensidad."
};

const ejemplos = {
  basica:"Anuncia tu vida con voz de tráiler y ponle título.",
  yo_nunca:"Yo nunca he fingido estar dormido para evitar una conversación.",
  dilema:"¿Aceptarías no volver a viajar a cambio de una casa?",
  redes:"Recrea tu última foto de perfil.",
  accion:"Pon nombre a tu partido y haz una promesa electoral.",
  mimica:"Imita a un pingüino intentando ligar.",
  tabu:"Haz que adivinen «resaca moral» sin decir «ayer» ni «fiesta».",
  lectura_labios:"Vocaliza «Me voy a Madrid».",
  quien_soy:"Eres Cleopatra. ¿Eres una persona real? ¿Sigues con vida?",
  duelo:"Alternad nombres de cantantes sin repetir.",
  virus:"Consigue que alguien te preste algo sin pedírselo directamente.",
  regla_global:"Antes de hablar, hay que levantar la mano.",
  cultura_general:"¿Cuál es el océano más grande?",
  cultura_musica:"¿Qué grupo cantaba Bohemian Rhapsody?",
  cultura_cine:"¿Cómo se llama el colegio de Harry Potter?",
  cultura_deportes:"¿Cuántos jugadores tiene un equipo de baloncesto en pista?",
  caos:"¡Manos arriba! Pierde la última persona en levantarlas.",
  roast:"Improvisa una pulla sobre la persona de tu derecha.",
  bomba:"Decid por turnos excusas para llegar tarde.",
  casino:"Elige un color y gira la ruleta.",
  arcade:"Intenta parar el cronómetro a los 10 segundos sin mirarlo.",
  traicion:"Elegid en secreto si cooperáis o traicionáis al otro.",
  castigo_maximo:"Quien haya llegado más tarde a la quedada recibe el castigo máximo."
};

const humor = {
  basica:"Bromas ligeras para romper el hielo.",
  gamberra:"Bromas más atrevidas y alguna que otra polémica.",
  sin_filtro:"Humor negro y bromas sobre temas sensibles.",
  cancelable:"El límite está en el Código Penal."
};
const hot = {
  no:"Se excluyen las cartas y variantes Hot.",
  hot:"Preguntas íntimas y situaciones sugerentes.",
  muy_hot:"El preservativo se vende por separado."
};

export function prepararAjustes(DATA,{ajustes,disponibles,guardar,jugadores},mensaje,borrarHistorial) {
  const confirmar = $("confirmarHistorial");
  $("borrarHistorial").onclick = () => abrirDialogo(confirmar);
  $("cancelarHistorial").onclick = () => confirmar.close();
  $("aceptarHistorial").onclick = () => {
    confirmar.close();
    $("estadoHistorial").textContent = borrarHistorial()
      ? "Historial borrado. Se conservan los jugadores y los ajustes."
      : "No se pudo borrar el historial. Revisa los permisos del navegador.";
  };
  const personalizado = $("personalizado");
  const progresivo = $("progresivo");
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
    ayuda.textContent = valor ? (jugadores[0] || "Abel") + " recibe 3 " + valor.plural + ". Puedes editar el plural."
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
    contenedor.onchange = () => { validarAjustes(); pulso(); };
    progresivo.onchange = pulso;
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
  function escala(id,campo,opciones,ayuda,describir) {
    const contenedor = $(id);
    const rango = crear("input");
    rango.type = "range";
    rango.min = 0;
    rango.max = opciones.length - 1;
    rango.step = 1;
    rango.setAttribute("aria-describedby",ayuda.id);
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
    let anterior;
    function elegir(indice,cargando=false) {
      if (!cargando && anterior !== indice) pulso();
      anterior = indice;
      rango.value = indice;
      rango.setAttribute("aria-valuetext",opciones[indice].nombre);
      contenedor.style.setProperty("--posicion",100 * indice / (opciones.length - 1) + "%");
      botones.forEach((b,i) => b.setAttribute("aria-pressed",String(i === indice)));
      ayuda.textContent = describir(opciones[indice]);
    }
    rango.oninput = () => elegir(rango.valueAsNumber);
    const via = crear("div","via");
    via.append(crear("div","linea"),rango);
    contenedor.append(...botones,via);
    escalas.push({
      cargar:() => elegir(opciones.findIndex(o => o.id === ajustes[campo]),true),
      guardar:() => { ajustes[campo] = opciones[rango.valueAsNumber].id; }
    });
  }

  const intensidades = nivelesCastigo.map((n,i) => ({
    ...n, icono:"🔥".repeat(i + 1)
  }));
  function actualizarProgresivo(nivel) {
    progresivo.disabled = nivel.id === "suave";
    if (progresivo.disabled) progresivo.checked = false;
    return progresivo.disabled ? "Disponible desde Normal." :
      "Sube un nivel cada " + turnosPorNivel + " rondas hasta " + nivel.nombre + ".";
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
    linea.setAttribute("aria-label",["Personalizar partida",nombre,humor.nombre,hot.id === "no" ? "Sin Hot" : hot.nombre].join(", "));
  }

  const formulario = $("personalizar");
  const seleccion = new Set();
  const pestanas = [$("tabFlipp"),$("tabPropios")];
  const gruposVisibles = [];
  const esPropio = id => !!DATA.categorias[id]?.personalizada;
  function visibles() {
    return disponibles.filter(id => esPropio(id) === $("mazosFlipp").hidden);
  }
  function alternar(ids) {
    pulso();
    const quitar = ids.every(id=>seleccion.has(id));
    for (const id of ids) quitar ? seleccion.delete(id) : seleccion.add(id);
    actualizarCategorias();
  }
  function actualizarCategorias() {
    for (const boton of $("listaCategorias").querySelectorAll(".categoria[data-categoria]")) {
      boton.setAttribute("aria-pressed",String(seleccion.has(boton.dataset.categoria)));
    }
    for (const {boton,ids} of gruposVisibles) {
      const n = ids.filter(id=>seleccion.has(id)).length;
      boton.setAttribute("aria-pressed",n===ids.length ? "true" : n ? "mixed" : "false");
    }
    const propios = [...seleccion].filter(esPropio).length;
    $("contadorCategorias").textContent = seleccion.size;
    pestanas[0].querySelector("span").textContent = seleccion.size-propios;
    pestanas[1].querySelector("span").textContent = propios;
    const ids = visibles();
    $("btnTodas").hidden = !ids.length;
    $("btnTodas").textContent = ids.every(id=>seleccion.has(id)) ? "Quitar todos" : "Marcar todos";
    validarAjustes();
    $("avisoCategorias").hidden = !!seleccion.size;
  }
  function cambiarPestana(activa) {
    for (const tab of pestanas) {
      const actual = tab===activa;
      tab.setAttribute("aria-selected",String(actual));
      tab.tabIndex = actual ? 0 : -1;
      $(tab.getAttribute("aria-controls")).hidden = !actual;
    }
    actualizarCategorias();
  }
  function mostrarCategorias() {
    for (const tab of pestanas) {
      tab.onclick = () => cambiarPestana(tab);
      tab.onkeydown = e => {
        if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
        e.preventDefault();
        const destino = e.key==="Home" ? pestanas[0] : e.key==="End" ? pestanas[1] : pestanas.find(t=>t!==tab);
        cambiarPestana(destino);
        destino.focus({preventScroll:true});
      };
    }
    const grupos = [
      ["Clásicas","basica","yo_nunca","dilema","redes"],
      ["Retos y juegos","accion","mimica","tabu","lectura_labios","quien_soy","duelo"],
      ["Efectos","virus","regla_global"],
      ["Cultura y trivial","cultura_general","cultura_musica","cultura_cine","cultura_deportes"],
      ["Especial","caos","roast","bomba","castigo_maximo"],
      ["Extensiones","casino","arcade","traicion"],
    ];
    for (const [titulo,...ids] of grupos) {
      const grupo = crear("section","grupo");
      const lista = crear("div","categorias-grupo");
      const activos = ids.filter(id=>disponibles.includes(id));
      if (!activos.length) continue;
      const encabezado = crear("h4");
      const boton = crear("button","seleccionarGrupo",titulo);
      boton.type = "button";
      boton.setAttribute("aria-label","Seleccionar grupo "+titulo);
      boton.onclick = () => alternar(activos);
      gruposVisibles.push({boton,ids:activos});
      encabezado.append(boton);
      grupo.append(encabezado,lista);
      for (const id of activos) lista.append(botonCategoria(id,titulo==="Extensiones"));
      $("mazosFlipp").append(grupo);
    }
    if (!DATA.editor) $("mazosPropios").append(crear("p","explicacion","El editor de mazos no está disponible en este dispositivo."));
    DATA.editor?.montar({panel:$("mazosPropios"),marcaSeleccion,seleccion,disponibles,actualizarCategorias,ajustes,guardar,jugadores,
      configuracion:()=>({
        tipo:formulario.elements.tipo_castigo.value,
        personalizado:castigoPersonalizado({singular:singular.value,plural:plural.value}),
        intensidad:intensidades[$("cantidadCastigo").querySelector("input").value],
        progresivo:progresivo.checked,
        humor:1 + Number($("humor").querySelector("input").value),
        hot:Number($("hot").querySelector("input").value)
      })});
    $("btnTodas").onclick = () => alternar(visibles());
    const ayuda = crear("li");
    ayuda.dataset.mazo = "propios";
    const texto = crear("div");
    texto.append(crear("strong","","Tus cartas, tus reglas"),
      crear("p","","Pulsa «Crear mazo» para elegir el nombre, el diseño y la frecuencia. Añade al menos una carta para poder seleccionarlo."),
      crear("p","","Toca un mazo para incluirlo en la partida. Usa los tres puntos para editarlo, duplicarlo o eliminarlo."),
      crear("p","","Tus mazos se guardan en este dispositivo."));
    ayuda.append(texto);
    $("descripciones").append(ayuda);
    $("infoCategorias").onclick = () => abrirGuia($("mazosFlipp").hidden ? "propios" : null);
  }

  function abrirGuia(id) {
    $("tituloGuia").textContent = id==="propios" ? "Mis mazos" : id ? "Vista del mazo" : "Guía de mazos";
    for (const fila of $("descripciones").children) {
      fila.hidden = id ? fila.dataset.mazo!==id : fila.dataset.mazo==="propios";
    }
    abrirDialogo($("guiaCategorias"));
    $("descripciones").scrollTop = 0;
  }

  function iconoCategoria(id,indice=0) {
    const dibujo = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const uso = document.createElementNS(dibujo.namespaceURI,"use");
    const signo = fondos[id][indice];
    uso.setAttribute("href",rutaSimbolo(signo));
    dibujo.setAttribute("aria-hidden","true");
    dibujo.append(uso);
    return dibujo;
  }

  function agregarDescripcion(id) {
    const cat = DATA.categorias[id];
    const fila = crear("li");
    fila.dataset.mazo = id;
    fila.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const texto = crear("div");
    texto.append(crear("strong","",cat.nombre),crear("p","",descripcion[id]));
    texto.append(crear("p","ejemploMazo","«"+ejemplos[id]+"»"));
    fila.append(iconoCategoria(id),texto);
    $("descripciones").append(fila);
  }

  function marcaSeleccion() {
    const marca = document.createElementNS("http://www.w3.org/2000/svg","svg");
    marca.classList.add("seleccion");
    marca.setAttribute("aria-hidden","true");
    marca.setAttribute("viewBox","0 0 20 20");
    const trazo = document.createElementNS(marca.namespaceURI,"path");
    trazo.setAttribute("d","M4 10l4 4 8-8");
    marca.append(trazo);
    return marca;
  }

  function botonCategoria(id,extension) {
    const cat = DATA.categorias[id];
    const boton = crear("button","categoria");
    boton.type = "button";
    boton.dataset.categoria = id;
    boton.title = "Mantén pulsado para ver un ejemplo";
    boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const nombre = crear("span","",cat.nombre);
    boton.append(iconoCategoria(id),nombre);
    if (extension) {
      boton.classList.add("extension");
      nombre.append(crear("small","",descripcion[id]));
      const fondo = iconoCategoria(id,1);
      fondo.classList.add("fondoMazo");
      boton.append(fondo);
    }
    agregarDescripcion(id);
    boton.append(marcaSeleccion());
    let espera, consulta = false;
    boton.onpointerdown = e => {
      if (!e.isPrimary || e.button!==0) return;
      consulta = false;
      espera = setTimeout(()=>{
        if (formulario.hidden || $("mazosFlipp").hidden || document.querySelector("dialog[open]")) return;
        consulta = true;
        pulso();
        abrirGuia(id);
      },550);
    };
    boton.onpointerup = boton.onpointerleave = boton.onpointercancel = () => clearTimeout(espera);
    boton.oncontextmenu = e => e.preventDefault();
    boton.onclick = e => {
      if (!consulta || !e.detail) alternar([id]);
      consulta = false;
    };
    return boton;
  }

  let origen;
  function abrirAjustes(evento) {
    $("estadoHistorial").textContent = "";
    origen = evento.currentTarget;
    $("nombreJugador").blur();
    seleccion.clear();
    ajustes.categorias.forEach(id => seleccion.add(id));
    progresivo.checked = ajustes.progresivo;
    escalas.forEach(e => e.cargar());
    for (const opcion of formulario.querySelectorAll("input[type=radio]")) {
      opcion.checked = ajustes[opcion.name] === opcion.value;
    }
    singular.value = ajustes.personalizado?.singular ?? "";
    plural.value = ajustes.personalizado?.plural ?? "";
    cambiarPestana(pestanas[0]);
    $("lobby").hidden = true;
    formulario.hidden = false;
    animar(formulario,[{opacity:0,translate:"22px 0"},{opacity:1,translate:"0 0"}]);
    $("opciones").scrollTop = 0;
    $("btnAtras").focus({preventScroll:true});
  }

  function cerrarAjustes() {
    formulario.hidden = true;
    $("lobby").hidden = false;
    animar($("lobby"),[{opacity:0,translate:"-22px 0"},{opacity:1,translate:"0 0"}]);
    origen.focus({preventScroll:true});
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

  escala("cantidadCastigo","cantidad_castigo",intensidades,$("ayudaProgresivo"),actualizarProgresivo);
  selectorTipo();
  escala("humor","humor",nivelesHumor,$("ayudaHumor"),nivel=>humor[nivel.id]);
  if (!hotDisponible) {
    const campo = $("hot").closest("fieldset");
    campo.disabled = true;
    campo.querySelector("legend").textContent = "Nivel Hot · Próximamente";
    campo.querySelector(".explicacion").textContent = "Desactivado durante la beta.";
    ajustes.hot = "no";
  }
  escala("hot","hot",nivelesHot,$("ayudaHot"),nivel=>hot[nivel.id]);
  mostrarCategorias();
  resumen();
  $("btnPersonalizar").onclick = abrirAjustes;
  $("resumen").onclick = abrirAjustes;
  $("btnAtras").onclick = cerrarAjustes;
  formulario.onsubmit = guardarAjustes;
  document.addEventListener("keydown",evento => {
    if (!formulario.hidden && evento.key === "Escape" && !document.querySelector("dialog[open]")) cerrarAjustes();
  });
  return resumen;
}
