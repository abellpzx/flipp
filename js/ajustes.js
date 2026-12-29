import { $, crear, fondos, rutaSimbolo, abrirDialogo, animar, pulso } from "./interfaz.js";
import { tiposCastigo } from "./storage.js";
import { nivelesHumor, nivelesHot, hotDisponible } from "./humor.js";
import { nivelesCastigo, turnosPorNivel, limitesCastigo, palabraCastigo, sugerirPlural, castigoPersonalizado } from "./castigos.js";

// Los botones de futuras categorías no forman parte del mazo jugable.
const proximamente = {
  cartas_personalizadas:{nombre:"Cartas personalizadas",color:"#BFA0FF"}
};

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
  castigo_maximo:"Cartas de castigo máximo que pueden aparecer en intensidad Fuerte o Hardcore."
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
    ...n, icono:n.id === "hardcore" ? "💀" : "🔥".repeat(i + 1)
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
      ["Retos y juegos","accion","mimica","tabu","lectura_labios","quien_soy","duelo"],
      ["Efectos","virus","regla_global"],
      ["Cultura y trivial","cultura_general","cultura_musica","cultura_cine","cultura_deportes"],
      ["Especial","caos","roast","bomba"],
      ["Extensiones","casino","arcade","traicion"],
      ...(!DATA.editor ? [["Personalizadas","cartas_personalizadas"]] : [])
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
    DATA.editor?.montar({seleccion,disponibles,actualizarCategorias,ajustes,guardar,jugadores,
      configuracion:()=>({
        tipo:formulario.elements.tipo_castigo.value,
        personalizado:castigoPersonalizado({singular:singular.value,plural:plural.value}),
        intensidad:intensidades[$("cantidadCastigo").querySelector("input").value],
        progresivo:progresivo.checked,
        humor:1 + Number($("humor").querySelector("input").value),
        hot:Number($("hot").querySelector("input").value)
      })});
    $("btnTodas").onclick = () => {
      pulso();
      if (seleccion.size === disponibles.length) seleccion.clear();
      else disponibles.forEach(id => seleccion.add(id));
      actualizarCategorias();
    };
    const guia = $("guiaCategorias");
    $("infoCategorias").onclick = () => {
      abrirDialogo(guia);
      $("descripciones").scrollTop = 0;
    };
    agregarDescripcion("castigo_maximo");
  }

  function iconoCategoria(id) {
    const dibujo = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const uso = document.createElementNS(dibujo.namespaceURI,"use");
    const signo = fondos[id]?.[0];
    uso.setAttribute("href",proximamente[id] ? "#lock" : rutaSimbolo(signo));
    dibujo.setAttribute("aria-hidden","true");
    if (proximamente[id]) dibujo.classList.add("icono");
    dibujo.append(uso);
    return dibujo;
  }

  function agregarDescripcion(id) {
    const cat = DATA.categorias[id];
    const fila = crear("li");
    fila.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const texto = crear("div");
    texto.append(crear("strong","",cat.nombre),crear("p","",descripcion[id]));
    fila.append(iconoCategoria(id),texto);
    $("descripciones").append(fila);
  }

  function botonCategoria(id) {
    const cat = proximamente[id] ?? DATA.categorias[id];
    const boton = crear("button","categoria");
    boton.type = "button";
    boton.dataset.categoria = id;
    boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const dibujo = iconoCategoria(id);
    boton.append(dibujo,crear("span","",cat.nombre));
    if (proximamente[id]) {
      boton.disabled = true;
      boton.append(crear("small","","Próximamente"));
    } else {
      agregarDescripcion(id);
      const marca = document.createElementNS(dibujo.namespaceURI,"svg");
      marca.classList.add("seleccion");
      marca.setAttribute("aria-hidden","true");
      marca.setAttribute("viewBox","0 0 20 20");
      const trazo = document.createElementNS(dibujo.namespaceURI,"path");
      trazo.setAttribute("d","M4 10l4 4 8-8");
      marca.append(trazo);
      boton.append(marca);
      boton.onclick = () => {
        pulso();
        if (seleccion.has(id)) seleccion.delete(id);
        else seleccion.add(id);
        actualizarCategorias();
      };
    }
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
    actualizarCategorias();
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
    if (!formulario.hidden && evento.key === "Escape" && !$("guiaCategorias").open && !confirmar.open) cerrarAjustes();
  });
  return resumen;
}
