import { adaptarHotBeta, memoriaCaos, crearEstadisticas, registrarCarta, registrarResultado, registrarEleccion, registrarSalto, crearBloqueo,
  leerSesion, guardarSesion, borrarSesion } from "./sesion.js";
import { crearPreferencias, separarRoast, migrarEspecial } from "./storage.js";
import { maxJugadores } from "./jugadores.js";
import { montarJuego, reglasTraidor } from "./juegos.js";
import { esperaPantalla, esMinijuego } from "./equilibrado.js";
import { nivelesCastigo } from "./castigos.js";
import { crearReloj } from "./reloj.js";
import { crearDestacador } from "./destacados.js";
import { $, crear, abrirDialogo, fondos, rutaSimbolo, nivelNombre, animar, pulso } from "./interfaz.js";
import { prepararMenu } from "./menu.js";
import { prepararAjustes } from "./ajustes.js";
import { prepararPausa } from "./pausa.js";
import { mostrarResumen } from "./finPartida.js";

const subcategorias = {
  juicio:"El juicio", sincronizados:"Sincronizados", roast:"Roast", senala:"Señala al culpable", herencia:"La herencia",
  mision:"Misión secreta", traidor:"El traidor", sacrificio:"El sacrificio", bomba:"Bomba",
  reflejos:"Reflejos", precision:"Punto exacto", cronometro:"A ciegas",
  casino:"Casino", mimica:"Mímica", tabu:"Tabú"
};

const pistasPrivadas = {
  mimica:{objeto:"pista",titulo:"Solo para quien actúa"},
  tabu:{objeto:"palabras",titulo:"Tabú · Palabra secreta y cinco prohibidas"},
  lectura_labios:{objeto:"frase",titulo:"Solo para quien vocaliza"},
  quien_soy:{objeto:"identidad",titulo:"Solo para el grupo · Ocultadla antes de empezar"}
};

const instrucciones = {
  regla_global:[
    "Pueden coincidir hasta tres reglas. Consulta los efectos activos para verlas.",
    "Si hay conflicto, manda la carta actual, después el Virus o misión y luego la regla global. Las normas inventadas van al final.",
    "Una misma acción solo se penaliza una vez. Cumplir un castigo no provoca otro."
  ],
  mimica:[
    "Solo quienes actúan pueden ver la pista. El tiempo empieza al pulsar «Empezar».",
    "En «Solo gestos» no vale hablar. Si se permite hablar, no digáis la respuesta.",
    "Quien acierte reparte. Si nadie acierta, paga cada intérprete."
  ],
  tabu:[
    "Mira la palabra en privado. El reloj arranca al pulsar «Empezar».",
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
  senala:["Señalad a otra persona a la vez. Si hay empate en cabeza, la penalización se aplica a cada persona empatada."],
  roast:[
    "Improvisa una pulla sobre la persona de la carta siguiendo el tema.",
    "El público decide si ha tenido gracia. Si no le convences, te toca a ti."
  ],
  ruleta:["La persona indicada elige por todo el grupo. Al tocar un color gira la ruleta.",
    "Hay cuatro casillas rojas, cuatro negras y una verde. Si acertáis, os salváis. Si falláis, la penalización es para cada uno."],
  moneda:["Elige cara o cruz. Si aciertas, eliges quién recibe la penalización. Si fallas, la recibes tú."],
  dados:["Pulsad una vez para lanzar los dos dados.","Pierde el número más bajo. Si empatáis, repetid la tirada."],
  dadoGrupo:["Mostrad a la vez del 1 al 6 con los dedos. No cambiéis de número.","Lanzad el dado. Pierden quienes coincidan con el resultado."],
  maldita:["Elige una de las seis cartas. Si te salvas, pasa el móvil a quien quieras.","Quien descubra la maldita recibe el máximo de la intensidad actual."],
  naipes:["Adivina si la próxima carta es mayor o menor. El as vale 1 y el rey 13.",
    "Si empatas, repites. Cada acierto suma uno al bote. Vosotros decidís quién sigue.",
    "Quien falle recibe todo el bote. El bote se detiene en el máximo de la intensidad actual."]
};

export function iniciarInterfaz(DATA, motor, revision) {
  const preferencias = crearPreferencias(DATA);
  const {jugadores,ajustes,guardar} = preferencias;
  let escribirDestacados = crearDestacador();
  const simbolos = document.querySelectorAll("#partida .simbolo-fondo use");
  const nivelActual = $("nivelActual");
  const {mensaje,mostrarJugadores}=prepararMenu(preferencias,empezar,revision?.botonOrden);
  const resumen=prepararAjustes(DATA,preferencias,mensaje,motor.borrarHistorial);
  const {dialogo,abrir,continuar}=prepararPausa(preferencias,{
    alPausar(){ actualizarTiempo(); actualizarControles(); guardarPartida(); },
    alContinuar(){ actualizarTiempo(); actualizarControles(); },
    guardarGrupo,finalizarConResumen
  });

  function abrirPausa() {
    if (enPartida) abrir(stats.rondas,ahora());
  }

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
  const resultadoTiempo = $("resultadoTiempo");
  let cuenta = null, privada = null;
  let juego = null, misionPendiente = false;
  const pantallaEncendida = crearBloqueo();
  let stats, estadoJuego, acumulado=0, inicio=null, pausadas=[];
  const ahora = () => acumulado + (inicio===null ? 0 : performance.now()-inicio);
  function actualizarTiempo() {
    const pausa = document.hidden || dialogo.open || revision?.editando() || !enPartida;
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
      pantalla:pantallaActual,resultados,eleccion,estadoJuego,misionPendiente,reloj:cuenta?.estado,tiempo:ahora()});
    if (!ok) borrarSesion();
  }

  function limpiarReloj() {
    cuenta?.cerrar();
    cuenta = null;
    reloj.hidden = true;
    resultadoTiempo.hidden = true;
    resultadoTiempo.textContent = "";
    reloj.replaceChildren(resultadoTiempo);
  }

  function mostrarTiempoPista(queda,inicial) {
    const {titulo,objeto} = privada;
    const nombre = pantallaActual.etiqueta;
    $("tituloPista").textContent = inicial ? titulo : nombre+" · "+(queda ? queda+" s" : "¡Tiempo!");
    const ocultar = inicial ? "Empezar" : "Ocultar "+objeto;
    if ($("ocultarPista").textContent!==ocultar) $("ocultarPista").textContent = ocultar;
    if (resultadoTiempo.hidden===!!queda) return;
    btnPista.textContent = (queda ? "Ver " : "Revisar ")+objeto;
    resultadoTiempo.hidden = !!queda;
    resultadoTiempo.textContent = queda ? "" : "¡Tiempo!"+(objeto==="pista" ? "" : " · "+pista.split("\n")[0]);
  }

  let enPartida = false, pantallaActual = null;
  let espera = null, consultandoHistorial = false;

  // Medidas locales para que el giro de la PWA no intercambie los ejes.
  function ajustarCarta() {
    const zona = $("zonaCarta"), carta = $("carta");
    if (!enPartida || !zona.clientHeight) return;
    // Dejar aire a ambos lados para sombras y redondeos de WebKit.
    const alto = zona.clientHeight - 12;
    const aplicar = porcentaje => carta.style.setProperty("--escala",porcentaje / 100);
    const cabe = () => Math.max(carta.offsetHeight,carta.scrollHeight) <= alto &&
      zona.scrollHeight <= zona.clientHeight && zona.scrollWidth <= zona.clientWidth &&
      carta.scrollWidth <= carta.clientWidth;

    aplicar(100);
    if (cabe()) return;
    // Buscar el mayor tamaño que cabe. CSS conserva los mínimos táctiles
    // y de lectura. Si se alcanzan, la zona central admite desplazamiento.
    let min = 40, max = 99;
    while (min < max) {
      const medio = Math.ceil((min + max) / 2);
      aplicar(medio);
      if (cabe()) min = medio;
      else max = medio - 1;
    }
    aplicar(min);
  }

  // El viewport de iOS puede estabilizarse después del cambio de orientación.
  let reajuste;
  function reajustarTrasGiro() {
    if (!enPartida) return;
    cancelAnimationFrame(reajuste);
    reajuste=requestAnimationFrame(()=>{
      reajuste=requestAnimationFrame(ajustarCarta);
    });
  }

  // El selector nativo se abriría en la orientación del móvil, incluso con la carta girada.
  function seleccionar(indice) {
    eleccion=indice;
    decision.textContent=pantallaActual.opciones[indice]+" ▾";
    ajustarCarta();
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
      for (const {texto,fragmentos,rondas,titulo:nombre,familia} of activos) {
        const item = crear("li");
        const regla = crear("div");
        escribirDestacados(regla,texto,fragmentos);
        if (id==="regla_global") {
          const iconos = {bebida:"🥂",musica:"🎧",convivencia:"🚪",lenguaje:"💬",comportamiento:"🎭",autoridad:"👑",castigos:"⚖️"};
          item.append(crear("strong","cabeceraRegla",(iconos[familia] ?? "⚖️")+" "+(nombre ?? "Regla global")),regla);
        } else item.append(regla,crear("small","",rondas === 1 ? "Última ronda" : "Quedan " + rondas + " rondas"));
        items.append(item);
      }
      grupo.append(crear("h3","",titulo),items);
      lista.append(grupo);
    }
    abrirDialogo(efectos);
    lista.scrollTop = 0;
  }

  function prepararAyuda(datos) {
    const clave = datos.categoriaPrincipal==="regla_global" && datos.tipo==="normal" ? "regla_global" : datos.subcategoria;
    let pasos = instrucciones[clave === "casino" ? datos.juego : clave];
    if (clave==="regla_global") {
      if (datos.soloReglas) pasos = ["Cada nueva regla sustituye a la anterior.",pasos.at(-1)];
      if (datos.limiteRegla) pasos = [...pasos,"Cada persona puede recibir como máximo " + datos.limiteRegla + " mientras dure esta regla."];
    }
    if (clave === "roast" && jugadores.length===2) {
      pasos = ["Improvisa una pulla sobre la otra persona. Si no consigues que se ría, te toca a ti."];
    }
    if (clave === "traidor") {
      pasos = ["Decidid por separado y en privado. Revelad ambas decisiones al grupo al final.",...reglasTraidor(datos)];
    }
    if (clave === "mimica" && !datos.pista) {
      pasos = ["Interpretad la escena de la carta. En este reto no hay pista secreta.",
        "Seguid la condición indicada para decidir quién recibe la penalización."];
    }
    $("btnInfo").hidden = !pasos;
    if (!pasos) return;
    const titulo = clave==="regla_global" ? "Regla global" : subcategorias[clave];
    $("btnInfo").setAttribute("aria-label","Cómo se juega a " + titulo);
    $("tituloInfo").textContent = titulo;
    $("reglasInfo").replaceChildren(...pasos.map(p => crear("li","",p)));
  }

  // Solo la carta viva conserva manejadores, temporizadores y estado de juego.
  const anterior = $("btnAnterior");
  const historial = [];
  let distancia = 0, viva = null, entrada = null;

  function decorar(datos) {
    revision?.mostrar(datos,ajustes,jugadores.length);
    const cierre = datos.tipo === "cierre";
    const maximo = datos.categoriaPrincipal === "castigo_maximo";
    const especial = esMinijuego(datos.categoriaPrincipal);
    const cierreNormal = cierre && !maximo && !especial;
    $("partida").classList.toggle("especial",especial);
    $("partida").dataset.tema = especial ? datos.categoriaPrincipal : "";
    $("partida").classList.toggle("maximo",maximo);
    $("partida").classList.toggle("cierre",cierreNormal);
    document.documentElement.style.setProperty("--tema",datos.color);
    const propia = DATA.categorias[datos.categoriaPrincipal]?.personalizada;
    const par = propia?.simbolos ?? fondos[datos.categoriaPrincipal] ?? fondos.basica;
    $("partida").classList.toggle("mazo-oscuro",!!propia?.oscuro);
    simbolos.forEach((uso,i) => {
      const id = par[i];
      if (DATA.editor) DATA.editor.ponerSimbolo(uso.parentNode,id);
      else uso.setAttribute("href",rutaSimbolo(id));
    });
    $("numeroTurno").textContent = "Ronda " + String(datos.turno).padStart(2,"0");
    if (ajustes.progresivo && nivelActual.dataset.nivel !== datos.intensidad) {
      const nivel = nivelesCastigo.find(n => n.id === datos.intensidad);
      nivelActual.textContent = " · " + nivel.nombre;
      nivelActual.dataset.nivel = nivel.id;
    }
  }

  function archivar() {
    const copia = $("carta").cloneNode(true);
    // El historial conserva el plazo original, nunca la cuenta que estaba en marcha.
    for (const id of ["textoCarta","detalleCarta"]) {
      const campo = copia.querySelector("#"+id);
      if (!campo.querySelector(".temporizador")) continue;
      const datos = id==="textoCarta" ? pantallaActual : pantallaActual.detalle;
      escribirDestacados(campo,datos.texto,datos.fragmentos);
    }
    copia.querySelectorAll("button").forEach(b => b.disabled=true);
    copia.querySelector("#btnInfo").hidden=true;
    // La pista archivada se puede leer sin ejecutar la acción de la carta viva.
    const {categoriaPrincipal,pista:original}=pantallaActual;
    if (original && pistasPrivadas[categoriaPrincipal]) {
      const nombre=pantallaActual.etiqueta;
      const boton=copia.querySelector("#btnPista");
      const tabu=categoriaPrincipal==="tabu";
      copia.querySelector("#reloj").hidden=true;
      boton.disabled=false;
      boton.textContent="Ver "+pistasPrivadas[categoriaPrincipal].objeto;
      boton.onclick=()=>{
        if (espera || entrada || !distancia) return;
        dialogoPista.classList.toggle("tabu",tabu);
        $("tituloPista").textContent=nombre+" · Carta anterior";
        $("ocultarPista").textContent="Ocultar";
        escribirDestacados($("textoPista"),original);
        abrirDialogo(dialogoPista);
      };
    }
    historial.unshift({carta:copia,datos:pantallaActual,terminado:juego && !juego.activo});
    if (historial.length>3) historial.pop();
  }

  function consultar(posicion) {
    const zona=$("zonaCarta");
    if (!distancia) viva={carta:$("carta"),datos:pantallaActual,scroll:zona.scrollTop,
      titulo:$("tituloPista").textContent,ocultar:$("ocultarPista").textContent};
    distancia=posicion;
    const vista=distancia ? historial[distancia-1] : viva;
    $("carta").replaceWith(vista.carta);
    $("consulta").hidden=!distancia;
    decorar(vista.datos);
    ajustarCarta();
    zona.scrollTop=vista.scroll ?? 0;
    if (!distancia) {
      dialogoPista.classList.toggle("tabu",privada===pistasPrivadas.tabu);
      $("tituloPista").textContent=viva.titulo;
      $("ocultarPista").textContent=viva.ocultar;
      viva=null;
    }
  }

  function animarEntrada(atras=false) {
    $("partida").classList.toggle("retroceso",atras);
    const carta=$("carta");
    carta.classList.remove("entrando");
    void carta.offsetWidth;
    carta.classList.add("entrando");
    entrada=carta.getAnimations().find(a=>a.animationName==="entrada");
    const activa=entrada;
    if (!activa) reajustarTrasGiro();
    if (activa) activa.onfinish=activa.oncancel=()=>{
      if (entrada!==activa) return;
      entrada=null;
      ajustarCarta();
      actualizarControles();
    };
  }

  // El historial y Admin conservan la carta completa. Solo se separa al dibujarla.
  function escribirEnunciado(datos,montarReloj) {
    const alternativas = $("alternativasDilema");
    const pregunta = $("textoCarta");
    // Las partidas guardadas antes del cambio pueden contener el formato antiguo.
    if (datos.categoriaPrincipal!=="dilema" || !datos.familia) {
      alternativas.hidden = true;
      escribirDestacados(pregunta,datos.texto,datos.fragmentos,montarReloj);
      return;
    }
    alternativas.hidden = false;
    const campos = [pregunta,...alternativas.querySelectorAll("li > span")];
    const lineas = [[]];
    for (const parte of datos.fragmentos) {
      if (parte.tipo!=="texto") {
        lineas.at(-1).push(parte);
        continue;
      }
      parte.valor.split("\n").forEach((valor,i)=>{
        if (i) lineas.push([]);
        if (valor) lineas.at(-1).push({tipo:"texto",valor});
      });
    }
    campos.forEach((campo,i)=>escribirDestacados(campo,"",lineas[i],montarReloj));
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
    privada = pistasPrivadas[datos.categoriaPrincipal];
    const segundosPista = datos.segundos;
    $("modoPista").hidden = !datos.modo;
    $("modoPista").textContent = datos.modo || "";
    btnPista.textContent = segundosPista ? "Ver "+privada.objeto : "Ver pista en privado";
    dialogoPista.classList.toggle("tabu",privada===pistasPrivadas.tabu);
    $("tituloPista").textContent = privada?.titulo ?? "Solo para quien actúa";
    $("ocultarPista").textContent = segundosPista ? "Empezar" : "Ocultar y jugar";
    pista = datos.pista || "";
    $("controlesPista").hidden = !pista;
    if (misionPendiente) {
      btnPista.textContent = "Ver misión en privado";
      $("tituloPista").textContent = "Misión secreta · Solo para ti";
      $("ocultarPista").textContent = "Ocultar misión";
    }
    function montarReloj(segundos) {
      cuenta = crearReloj(segundos,{
        ahora, barra:$("barraTiempo"),
        guardado:sesion?.reloj ?? (segundosPista ? {fin:sesion?.finPista} : undefined),
        abrirPista:segundosPista ? ()=>btnPista.click() : null,
        alMostrar:segundosPista ? mostrarTiempoPista : null,
        alCambiar() {
          actualizarControles();
          guardarPartida();
          if (segundosPista) ajustarCarta();
        }
      });
      return cuenta.boton;
    }
    if (segundosPista) {
      reloj.hidden = false;
      reloj.prepend(montarReloj(segundosPista));
    }
    decorar(datos);
    const {tipo,categoriaPrincipal}=datos;
    const cierre=tipo==="cierre", especial=esMinijuego(categoriaPrincipal);
    const nombre = subcategorias[datos.subcategoria ?? datos.juego];
    const rotulo = $("etiquetaCarta");
    rotulo.classList.toggle("subcategoria",especial || !!nombre);
    let etiqueta = cierre ? datos.etiqueta : nombre || (especial ? datos.etiqueta : "");
    if ((datos.categoriaPrincipal==="regla_global" || DATA.categorias[datos.categoriaPrincipal]?.personalizada) && datos.tipo==="normal") etiqueta = datos.etiqueta;
    if (cierre && !especial && !nombre) etiqueta = "ϟ " + etiqueta;
    const sinCabecera = categoriaPrincipal==="casino" || categoriaPrincipal==="bomba";
    $("cabeceraCarta").hidden = sinCabecera || !etiqueta;
    rotulo.textContent = etiqueta;
    escribirEnunciado(datos,montarReloj);
    $("detalleCarta").hidden = !datos.detalle;
    escribirDestacados($("detalleCarta"),datos.detalle?.texto ?? "",datos.detalle?.fragmentos,montarReloj);
    $("carta").classList.remove("entrando");
    if (sinCabecera) $("btnInfo").hidden = true;
    else prepararAyuda(datos);
    if (datos.juego && !misionPendiente) {
      // Los mandos del minijuego ya ajustan el texto y el desplazamiento.
      juego = montarJuego(datos,estadoJuego,ajustarCarta,actualizarControles,escribirDestacados,
        ahora,guardarPartida,evento=>registrarResultado(stats,datos,evento));
    } else {
      ajustarCarta();
      $("zonaCarta").scrollTop = 0;
    }
    if (sesion) {
      if (sesion.eleccion) seleccionar(sesion.eleccion);
      if (misionPendiente && !sesion.misionPendiente) misionPendiente=false;
    }
    animarEntrada();
  }

  function requiereAccion() {
    return juego?.activo || misionPendiente || (!decision.hidden && !eleccion && pantallaActual?.tipo==="normal");
  }

  function actualizarControles() {
    const bloqueado = !enPartida || !!espera || dialogo.open;
    revision?.bloquear(bloqueado);
    $("btnInfo").disabled = bloqueado;
    btnEfectos.disabled = bloqueado;
    btnPista.disabled = bloqueado;
    siguiente.hidden = !enPartida;
    $("textoSiguiente").textContent = distancia ? "Siguiente" : requiereAccion() ? "Saltar" :
      pantallaActual?.soloReglas ? "Siguiente regla" : "Siguiente";
    decision.disabled = bloqueado;
    const ocupado = bloqueado || !!entrada;
    anterior.disabled = ocupado || distancia>=historial.length || cuenta?.activo ||
      !!(juego?.activo && estadoJuego.pasos.length);
    siguiente.disabled = ocupado || (!distancia && pantallaActual?.tipo==="limite" && !eleccion);
    siguiente.setAttribute("aria-busy",String(!!espera));
  }

  function avanzar(descartar=false) {
    if (!enPartida) return;
    try {
      if (resultados.length) {
        mostrarCarta(resultados.shift());
      } else {
        const datos = descartar ? motor.saltarCarta(pantallaActual) : motor.siguienteCarta(eleccion,memoriaCaos(stats,jugadores));
        if (descartar) registrarSalto(stats,pantallaActual,estadoJuego.grupo ?? jugadores);
        else registrarEleccion(stats,pantallaActual,eleccion);
        if (datos === null) return finalizarConResumen();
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
  function iniciarEspera(atras=false) {
    if (atras ? anterior.disabled : siguiente.disabled) return;
    if (!enPartida || espera || document.querySelector("dialog[open]")) return;
    const consulta=atras || distancia>0;
    const visible=historial[distancia-1];
    const descartar=!consulta && requiereAccion();
    $("carta").inert=true;
    $("barraProgreso").style.transformOrigin=atras ? "right" : "left";
    // Detener el juego al pulsar para que no se resuelva durante la transición.
    if (!consulta) cuenta?.cerrar();
    if (descartar) juego?.detener();
    $("progreso").hidden = false;
    const animacion = $("barraProgreso").animate(
      [{transform:"scaleX(0)"},{transform:"scaleX(1)"}],
      {duration:esperaPantalla(visible?.datos ?? pantallaActual,visible ? visible.terminado : juego && !juego.activo),easing:"linear",fill:"forwards"}
    );
    consultandoHistorial = consulta;
    espera = animacion;
    actualizarControles();
    animacion.onfinish = () => {
      if (espera !== animacion || !enPartida) return;
      cancelarEspera();
      if (consulta) {
        consultar(distancia+(atras ? 1 : -1));
        animarEntrada(atras);
        actualizarControles();
      } else {
        archivar();
        avanzar(descartar);
      }
    };
  }

  function cancelarEspera() {
    if (espera) {
      espera.onfinish = null;
      espera.cancel();
      consultandoHistorial = false;
      espera = null;
    }
    $("carta").inert=false;
    $("progreso").hidden = true;
  }

  function empezar(sesion,enOrden=false) {
    if (enPartida || jugadores.length < 2) return;
    $("nombreJugador").blur();
    guardar();
    try {
      if (sesion) motor.restaurar(sesion.config,sesion.motor,[sesion.pantalla,...sesion.resultados].filter(Boolean));
      else motor.iniciar({jugadores,...ajustes,enOrden});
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
    $("lobby").hidden = true;
    $("partida").hidden = false;
    if (!sesion) {
      avanzar();
      if (enPartida) {
        pulso();
        animar($("partida"),[{clipPath:"circle(0% at center)"},{clipPath:"circle(72% at center)"}],300);
      }
      return;
    }
    resultados=sesion.resultados;
    if (!sesion.pantalla) return avanzar();
    mostrarCarta(sesion.pantalla,sesion);
    actualizarControles();
    guardarPartida();
  }

  function volverAlLobby() {
    if (distancia) consultar(0);
    historial.length=0;
    pantallaEncendida(false);
    inicio=null;
    pausadas=[];
    borrarSesion();
    juego?.cerrar();
    juego = null;
    misionPendiente = false;
    resultados = [];
    limpiarReloj();
    privada = null;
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
    document.documentElement.style.removeProperty("--tema");
    $("lobby").hidden = false;
    actualizarControles();
    mensaje();
    guardar();
  }

  function guardarGrupo(borrador) {
    if (distancia || consultandoHistorial) {
      cancelarEspera();
      if (distancia) consultar(0);
    }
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
      actual.detalle={texto:"El grupo ha cambiado. Podéis continuar sin penalización."};
      mostrarCarta(actual);
    }
    continuar();
    ajustarCarta();
    guardarPartida();
  }

  function finalizarConResumen() {
    const ms=ahora();
    volverAlLobby();
    mostrarResumen(DATA,stats,ajustes.humor,ms,ajustes.categorias);
  }

  function recuperar() {
    const sesion=leerSesion();
    if (!sesion || sesion.config.jugadores.length > maxJugadores) return;
    const aviso=$("recuperacion");
    $("datosRecuperar").textContent=sesion.config.jugadores.length+" jugadores · Ronda "+
      sesion.motor.turno+" · "+nivelNombre(sesion.stats.intensidad);
    aviso.oncancel=e=>e.preventDefault();
    $("descartar").onclick=()=>{ borrarSesion(); aviso.close(); };
    $("recuperar").onclick=()=>{
      aviso.close();
      try {
        adaptarHotBeta(sesion,DATA.cartas);
        separarRoast(sesion.config);
        migrarEspecial(sesion.config,sesion,DATA);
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
    abrirDialogo(aviso);
  }

  function iniciar() {
    revision?.alEditar(actualizarTiempo);
    actualizarControles();
    siguiente.onclick = () => iniciarEspera();
    anterior.onclick = () => iniciarEspera(true);
    $("btnInfo").onclick = () => abrirDialogo(info);
    btnEfectos.onclick = () => mostrarEfectos(pantallaActual.efectosVisibles);
    decision.onclick = () => abrirDialogo(dialogoDecision);
    $("cancelarDecision").onclick = () => dialogoDecision.close();
    btnPista.onclick = () => {
      if (!pista || btnPista.disabled) return;
      escribirDestacados($("textoPista"),pista);
      abrirDialogo(dialogoPista);
      if (misionPendiente) {
        misionPendiente = false;
        actualizarControles();
        guardarPartida();
      }
    };
    dialogoPista.onclose = () => { if (!dialogoPista.open) $("textoPista").textContent = ""; };
    $("ocultarPista").onclick = evento => {
      evento.preventDefault();
      dialogoPista.close();
      $("textoPista").textContent = "";
      if (!distancia && pantallaActual?.segundos && cuenta?.inicial) cuenta.alternar();
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && dialogoPista.open) dialogoPista.close();
      actualizarTiempo();
      pantallaEncendida(enPartida);
      if (document.hidden) guardarPartida();
    });
    $("btnPausa").onclick = abrirPausa;
    recuperar();
    window.addEventListener("pagehide",()=>{ guardarPartida(); pantallaEncendida(false); });
    window.addEventListener("pageshow",()=>{
      pantallaEncendida(enPartida);
      ajustarCarta();
    });
    document.addEventListener("keydown",evento => {
      if (!enPartida || document.querySelector("dialog[open]") || evento.repeat) return;
      if (evento.key === "Escape") { evento.preventDefault(); abrirPausa(); }
      if (evento.key === "ArrowLeft") iniciarEspera(true);
      if (evento.key === "ArrowRight" && evento.target !== decision) iniciarEspera();
    });
    if ("ResizeObserver" in window) new ResizeObserver(ajustarCarta).observe($("zonaCarta"),{box:"border-box"});
    window.addEventListener("resize",reajustarTrasGiro);
    window.visualViewport?.addEventListener("resize",reajustarTrasGiro);
    window.matchMedia("(orientation: portrait)").addEventListener("change",reajustarTrasGiro);
  }
  iniciar();
}
