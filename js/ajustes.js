import { $, crear, fondos, rutaSimbolo } from "./interfaz.js";
import { tiposCastigo } from "./storage.js";
import { nivelesHumor, nivelesHot } from "./humor.js";
import { nivelesCastigo, turnosPorNivel, limitesCastigo, palabraCastigo, sugerirPlural, castigoPersonalizado } from "./castigos.js";

// Los botones de futuras categorías no forman parte del mazo jugable.
const proximamente = {
  cartas_personalizadas:{nombre:"Cartas personalizadas",color:"#BFA0FF"}
};

export function prepararAjustes(DATA,{ajustes,disponibles,guardar},mensaje) {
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

  escala("cantidadCastigo","cantidad_castigo",intensidades,actualizarProgresivo);
  selectorTipo();
  escala("humor","humor",nivelesHumor);
  escala("hot","hot",nivelesHot);
  mostrarCategorias();
  resumen();
  $("btnPersonalizar").onclick = abrirAjustes;
  $("btnAtras").onclick = cerrarAjustes;
  formulario.onsubmit = guardarAjustes;
  document.addEventListener("keydown",evento => {
    if (!formulario.hidden && evento.key === "Escape") cerrarAjustes();
  });
  return resumen;
}
