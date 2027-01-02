import { prepararPreajustes, modosGuardadosActivos } from "./preajustes.js";
import { mismaMezcla } from "../almacenamiento/preajustes.js";
import { msg } from "../../locales/index.js";
import { $, crear, fondos, rutaSimbolo, iconoUI, abrirDialogo, animar, pulso } from "../comun/interfaz.js";
import { tiposCastigo, opcionesRondas, normalizarMaxRondas } from "../almacenamiento/storage.js";
import { nivelesHumor } from "../motor/humor.js";
import { prepararModos } from "./carrusel.js";
import { nivelesCastigo, turnosPorNivel, limiteCastigo, castigoPersonalizado, formatoCastigo } from "../motor/castigos.js";

import { avances, descripcion, ejemplos, humor, titulosGrupo } from "../../locales/index.js";
import { mercado } from "../region.js";
import { gruposMenu } from "../comun/catalogo.js";

export function prepararAjustes(DATA,{ajustes,disponibles,guardar,jugadores,preajustes},mensaje) {
  const personalizado = $("personalizado");
  const progresivo = $("progresivo");
  const picante = $("modoPicante");
  const plural = $("plural");
  function validarAjustes() {
    const activo = formulario.elements.tipo_castigo.value === "personalizado";
    personalizado.hidden = !activo;
    const valor = castigoPersonalizado({plural:plural.value});
    const ayuda = $("ayudaCastigo");
    const error = activo && !valor && !!plural.value;
    plural.disabled=!activo;
    plural.setAttribute("aria-invalid",String(error));
    ayuda.classList.toggle("error",error);
    $("contadorCastigo").textContent=Array.from(plural.value).length+"/"+limiteCastigo;
    ayuda.textContent=error ? msg.escribeDe2A+limiteCastigo+msg.caracteresEnPluralSoloLetrasYEspacios : msg.escribeloEnPlural;
    $("valorCastigo").textContent=formatoCastigo(valor ?? {plural:msg.ejemploCastigoPersonalizado},3)+".";
    $("btnGuardar").disabled = !seleccion.size || (activo && !valor);
    return activo ? valor : ajustes.personalizado;
  }

  function selectorDuracion() {
    const contenedor=$("duracionPartida");
    for (const rondas of opcionesRondas) {
      const etiqueta=crear("label");
      const opcion=crear("input");
      opcion.type="radio";
      opcion.name="max_rondas";
      opcion.value=String(rondas);
      etiqueta.append(opcion,crear("span","",rondas ? rondas+msg.rondas : msg.sinLimiteRondas));
      contenedor.append(etiqueta);
    }
    contenedor.onchange=pulso;
  }

  function selectorTipo() {
    const contenedor = $("tipoCastigo");
    for (const {nombre,id} of tiposCastigo) {
      const etiqueta = crear("label");
      const opcion = crear("input");
      opcion.type = "radio";
      opcion.name = "tipo_castigo";
      opcion.value = id;
      const contenido=crear("span");
      const icono=iconoUI(id==="personalizado" ? "editar" : "rayo");
      if (id==="castigo") {
        icono.querySelector("use").setAttribute("href",rutaSimbolo("rayo"));
        icono.classList.add("iconoRayoCastigo");
      }
      contenido.append(icono,document.createTextNode(nombre));
      etiqueta.append(opcion,contenido);
      contenedor.append(etiqueta);
    }
    contenedor.onchange = () => { validarAjustes(); pulso(); };
    progresivo.onchange = pulso;
    plural.oninput=()=>{
      if (Array.from(plural.value).length>limiteCastigo) {
        plural.value=Array.from(plural.value.normalize("NFC").replace(/ +/g," ")).slice(0,limiteCastigo).join("");
      }
      validarAjustes();
    };
    plural.onblur=()=>{ const valor=castigoPersonalizado({plural:plural.value}); if (valor) plural.value=valor.plural; validarAjustes(); };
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
      const nivel=opciones[indice];
      rango.setAttribute("aria-valuetext",nivel.nombre);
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
    return progresivo.disabled ? msg.disponibleDesdeNormal :
      msg.subeUnNivelCada + turnosPorNivel + msg.rondasHasta + nivel.nombre + ".";
  }
  function resumen() {
    const buscar = (lista,valor) => lista.find(o => o.id === valor);
    const intensidad = buscar(intensidades,ajustes.cantidad_castigo);
    const humor = buscar(nivelesHumor,ajustes.humor);
    const linea = $("resumen");
    const nivel=ajustes.progresivo ? msg.progresivaHasta : msg.intensidad;
    const tono={basica:msg.basico,gamberra:msg.gamberro}[humor.id] ?? humor.nombre.toLowerCase();
    linea.textContent=nivel+intensidad.nombre.toLowerCase()+msg.humor+tono+(ajustes.hot && ajustes.modo!=="picante"?msg.picante:"");
  }

  const formulario = $("personalizar");
  const seleccion = new Set();
  const pestanas = [$("tabFlipp"),$("tabPropios")];
  const gruposVisibles = [];
  const esPropio = id => !!DATA.categorias[id]?.personalizada;
  const carrusel = prepararModos({datos:DATA,disponibles,seleccion,picante,
    nombreMezcla:mezcla=>modosGuardadosActivos && preajustes.listar("modos").find(m=>mismaMezcla(m,mezcla))?.nombre,
    alElegir() {
      ajustes.modo=carrusel.id;
      ajustes.hot=Number(picante.checked);
      ajustes.categorias=[...seleccion];
      guardar();
      resumen();
      mensaje();
    },
    verMazos() {
      abrirAjustes(true);
      const tab=pestanas[seleccion.size && [...seleccion].every(esPropio) ? 1 : 0];
      cambiarPestana(tab);
      tab.focus({preventScroll:true});
      $("tituloCategorias").scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    }
  });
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
    carrusel.comprobar();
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
    $("btnTodas").textContent = ids.every(id=>seleccion.has(id)) ? msg.quitarTodos : msg.marcarTodos;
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
    for (const [clave,ids] of gruposMenu) {
      const titulo=titulosGrupo[clave];
      const grupo = crear("section","grupo");
      const lista = crear("div","categorias-grupo");
      const activos = ids.filter(id=>disponibles.includes(id));
      const anticipos=ids.filter(id=>avances[id] && mercado.avances?.includes(id));
      if (!activos.length && !anticipos.length) continue;
      const encabezado = crear("h4");
      const boton = crear("button","seleccionarGrupo",titulo);
      boton.type = "button";
      boton.setAttribute("aria-label",msg.seleccionarGrupo+titulo);
      boton.disabled=!activos.length;
      boton.onclick = () => alternar(activos);
      if (activos.length) gruposVisibles.push({boton,ids:activos});
      encabezado.append(boton);
      grupo.append(encabezado,lista);
      for (const id of ids) {
        if (activos.includes(id)) lista.append(botonCategoria(id,clave==="packs"));
        else if (anticipos.includes(id)) lista.append(botonAvance(id));
      }
      $("mazosFlipp").append(grupo);
    }
    if (!DATA.editor) $("mazosPropios").append(crear("p","explicacion",msg.elEditorDeMazosNoEstaDisponible));
    DATA.editor?.montar({panel:$("mazosPropios"),marcaSeleccion,seleccion,disponibles,actualizarCategorias,ajustes,guardar,jugadores,
      configuracion:()=>({
        tipo:formulario.elements.tipo_castigo.value,
        personalizado:castigoPersonalizado({plural:plural.value}),
        intensidad:intensidades[$("cantidadCastigo").querySelector("input").value],
        progresivo:progresivo.checked,
        humor:1 + Number($("humor").querySelector("input").value),
        hot:Number(picante.checked)
      })});
    $("btnTodas").onclick = () => alternar(visibles());
    const ayuda = crear("li");
    ayuda.dataset.mazo = "propios";
    const texto = crear("div");
    texto.append(crear("strong","",msg.tusCartasTusReglas),
      crear("p","",msg.pulsaCrearMazoParaElegirElNombre),
      crear("p","",msg.tocaUnMazoParaIncluirloEnLa),
      crear("p","",msg.losCambiosSeGuardanEnEsteDispositivo));
    ayuda.append(texto);
    $("descripciones").append(ayuda);
    $("infoCategorias").onclick = () => abrirGuia($("mazosFlipp").hidden ? "propios" : null);
  }

  function abrirGuia(id) {
    $("tituloGuia").textContent = id==="propios" ? msg.misMazos : id ? msg.vistaDelMazo : msg.guiaDeMazos;
    for (const fila of $("descripciones").children) {
      fila.hidden = id ? fila.dataset.mazo!==id : fila.dataset.mazo==="propios";
    }
    abrirDialogo($("guiaCategorias"));
    $("descripciones").scrollTop = 0;
  }

  function botonAvance(id) {
    const avance = avances[id];
    const boton = crear("button","categoria extension avance");
    boton.type = "button";
    boton.style.setProperty("--color",avance.color);
    boton.setAttribute("aria-haspopup","dialog");
    boton.setAttribute("aria-controls","avanceMazo");
    const nombre = crear("span","",avance.nombre);
    nombre.append(crear("small","",avance.descripcion));
    const fondo = iconoCategoria(id,1);
    fondo.classList.add("fondoMazo");
    boton.append(iconoCategoria(id),nombre,fondo,crear("strong","",msg.vistaPrevia));
    boton.onclick = () => {
      $("tituloAvance").textContent = avance.nombre;
      const lista = $("disenosMazo");
      lista.replaceChildren();
      avance.estilos.forEach((estilo,i)=>{
        const codigo = avance.prefijo+(i+1);
        const carta = crear("div","muestraExtension "+codigo);
        carta.setAttribute("aria-hidden","true");
        const texto = crear("p");
        texto.append(crear("mark","",avance.jugador),", "+avance.texto);
        const inferior = crear("div","fila");
        inferior.append(crear("b","","←"),crear("b","",msg.siguiente));
        const adorno = codigo==="F3" ? iconoCategoria("cultura_musica") : iconoCategoria(id,1);
        carta.append(iconoCategoria(id),adorno,crear("i"),crear("b","","flipp."),texto,inferior);
        const figura = crear("figure");
        figura.append(crear("figcaption","",codigo+" · "+estilo),carta);
        lista.append(figura);
      });
      abrirDialogo($("avanceMazo"));
      lista.scrollTop = 0;
    };
    return boton;
  }

  function iconoCategoria(id,indice=0) {
    const dibujo = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const uso = document.createElementNS(dibujo.namespaceURI,"use");
    const signo = (fondos[id] ?? avances[id].iconos)[indice];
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
    texto.append(crear("strong","",cat.nombre),crear("p","",cat.descripcion??descripcion[id]??""));
    const ejemplo=cat.ejemplo??ejemplos[id];
    if (ejemplo) texto.append(crear("p","ejemploMazo","«"+ejemplo+"»"));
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
    boton.title = msg.mantenPulsadoParaVerUnEjemplo;
    boton.style.setProperty("--color",cat.colorMenu ?? cat.color);
    const nombre = crear("span","",cat.nombre);
    boton.append(iconoCategoria(id),nombre);
    if (extension) {
      boton.classList.add("extension");
      nombre.append(crear("small","",cat.descripcion??descripcion[id]??""));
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

  let desdePortada;
  function abrirAjustes(portada=false) {
    desdePortada=portada;
    $("nombreJugador").blur();
    progresivo.checked = ajustes.progresivo;
    escalas.forEach(e => e.cargar());
    for (const opcion of formulario.querySelectorAll("input[type=radio]")) {
      const valor=opcion.name==="max_rondas" ? normalizarMaxRondas(ajustes.max_rondas) : ajustes[opcion.name];
      opcion.checked = String(valor) === opcion.value;
    }
    plural.value = ajustes.personalizado?.plural ?? "";
    cambiarPestana(pestanas[0]);
    $("lobby").hidden = true;
    formulario.hidden = false;
    animar(formulario,[{opacity:0,translate:"22px 0"},{opacity:1,translate:"0 0"}]);
    $("opciones").scrollTop = 0;
    $("btnAtras").focus({preventScroll:true});
  }

  function restaurarModo() {
    seleccion.clear();
    ajustes.categorias.forEach(id=>seleccion.add(id));
    picante.checked=!!ajustes.hot;
    carrusel.cargar(ajustes);
    resumen();
  }

  function cerrarAjustes() {
    restaurarModo();
    formulario.hidden = true;
    $("lobby").hidden = false;
    animar($("lobby"),[{opacity:0,translate:"-22px 0"},{opacity:1,translate:"0 0"}]);
    const origen=desdePortada ? $("portadasModo").querySelector(".central") : $("btnPersonalizar");
    origen.focus({preventScroll:true});
  }

  function guardarAjustes(evento) {
    evento.preventDefault();
    const personalizado = validarAjustes();
    if ($("btnGuardar").disabled) return;
    escalas.forEach(e => e.guardar());
    ajustes.progresivo = progresivo.checked && !progresivo.disabled;
    ajustes.hot = Number(picante.checked);
    ajustes.modo = carrusel.id;
    const valores=Object.fromEntries(new FormData(formulario));
    Object.assign(ajustes,valores,{personalizado,categorias:[...seleccion],max_rondas:normalizarMaxRondas(valores.max_rondas)});
    guardar();
    mensaje();
    cerrarAjustes();
  }

  escala("cantidadCastigo","cantidad_castigo",intensidades,$("ayudaProgresivo"),actualizarProgresivo);
  selectorTipo();
  selectorDuracion();
  escala("humor","humor",nivelesHumor,$("ayudaHumor"),nivel=>humor[nivel.id]);
  mostrarCategorias();
  restaurarModo();
  prepararPreajustes({
    tipo:"modos",almacen:preajustes,
    actual:()=>({mazos:[...ajustes.categorias],hot:Number(!!ajustes.hot)}),
    valido:modo=>modo.mazos.length>0,
    disponible:modo=>modo.mazos.every(id=>disponibles.includes(id)),
    describir:modo=>{
      const faltan=modo.mazos.filter(id=>!disponibles.includes(id)).length;
      return modo.mazos.length+" "+(modo.mazos.length===1 ? msg.mazoGuardado : msg.mazosGuardados)+
        (modo.hot?msg.picante:"")+" · "+modo.mazos.map(id=>DATA.categorias[id]?.nombre ?? id).join(", ")+
        (faltan?" · "+msg.mazosNoDisponibles:"");
    },
    aplicar:modo=>{
      ajustes.categorias=[...modo.mazos];
      ajustes.hot=modo.hot;
      ajustes.modo="personalizado";
      restaurarModo();
      guardar();
      mensaje();
    },
    alCambiar:()=>carrusel.refrescar()
  });
  $("btnPersonalizar").onclick = ()=>abrirAjustes();
  $("btnAtras").onclick = cerrarAjustes;
  formulario.onsubmit = guardarAjustes;
  document.addEventListener("keydown",evento => {
    if (!formulario.hidden && evento.key === "Escape" && !document.querySelector("dialog[open]")) cerrarAjustes();
  });
  return restaurarModo;
}
