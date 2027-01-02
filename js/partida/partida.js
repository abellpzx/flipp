import { msg } from "../../locales/index.js";
import { memoriaCaos, crearEstadisticas, registrarCarta, registrarResultado, registrarEleccion, registrarSalto, crearBloqueo,
  leerSesion, guardarSesion, borrarSesion } from "../almacenamiento/sesion.js";
import { crearPreferencias, separarRoast, migrarCategorias } from "../almacenamiento/storage.js";
import { maxJugadores } from "../comun/jugadores.js";
import { montarJuego } from "../minijuegos/index.js";
import { esperaPantalla, esMinijuego } from "../motor/equilibrado.js";
import { nivelesCastigo } from "../motor/castigos.js";
import { crearReloj } from "./reloj.js";
import { crearDestacador } from "./destacados.js";
import { $, crear, abrirDialogo, fondos, rutaSimbolo, nivelNombre, animar, pulso } from "../comun/interfaz.js";
import { prepararGenerales } from "../menu/generales.js";
import { preferenciasGenerales } from "../almacenamiento/generales.js";
import { prepararOrientacion } from "../comun/orientacion.js";
import { prepararMenu } from "../menu/menu.js";
import { prepararAjustes } from "../menu/ajustes.js";
import { prepararPausa } from "./pausa.js";
import { mostrarResumen } from "../resultados/finPartida.js";

import { subcategorias, pistasPrivadas } from "../../locales/index.js";
import { actualizarEfectos, mostrarEfectos } from "./efectos.js";
import { ajustarCarta as ajustarContenido, prepararAyuda, escribirEnunciado } from "./carta.js";

export function iniciarInterfaz(DATA, motor, revision) {
  prepararOrientacion();
  prepararGenerales(motor.borrarHistorial);
  const preferencias = crearPreferencias(DATA);
  const {jugadores,ajustes,guardar} = preferencias;
  let escribirDestacados = crearDestacador();
  const simbolos = document.querySelectorAll("#partida .simbolo-fondo use");
  const nivelActual = $("nivelActual");
  const {mensaje,mostrarJugadores,restaurarGrupo}=prepararMenu(preferencias,empezar,revision?.botonOrden);
  const resumen=prepararAjustes(DATA,preferencias,mensaje);
  const {dialogo,abrir,continuar}=prepararPausa(preferencias,{
    alPausar(){ actualizarTiempo(); actualizarControles(); guardarPartida(); },
    alContinuar(){ actualizarTiempo(); actualizarControles(); },
    guardarGrupo,finalizarConResumen
  });

  function abrirPausa() {
    if (enPartida) abrir(stats.rondas,ahora());
  }

  const dialogoLimite = $("dialogoLimite");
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
  const bloqueo = crearBloqueo();
  const pantallaEncendida = activo => bloqueo(activo && preferenciasGenerales.pantalla);
  let configPartida=ajustes, estadoLimite=null, recorridoOrdenado=false;
  const limiteRondas=()=>recorridoOrdenado || estadoLimite==="continuado" ? 0 : configPartida.max_rondas;
  let stats, statsAntesJuego, resultadoFijado=false, estadoJuego, acumulado=0, inicio=null, pausadas=[];
  const ahora = () => acumulado + (inicio===null ? 0 : performance.now()-inicio);
  function actualizarTiempo() {
    const pausa = document.hidden || dialogo.open || dialogoLimite.open || revision?.editando() || !enPartida;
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
    const ok=guardarSesion({config:{jugadores,...configPartida},motor:motor.exportar(),stats,
      pantalla:pantallaActual,resultados,eleccion,estadoJuego,misionPendiente,estadoLimite,...(revision?{statsAntesJuego,resultadoFijado}:{}),reloj:cuenta?.estado,tiempo:ahora()});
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
    $("tituloPista").textContent = inicial ? titulo : nombre+" · "+(queda ? queda+" s" : msg.tiempo2);
    const ocultar = inicial ? msg.empezar : msg.ocultar+objeto;
    if ($("ocultarPista").textContent!==ocultar) $("ocultarPista").textContent = ocultar;
    if (resultadoTiempo.hidden===!!queda) return;
    btnPista.textContent = (queda ? msg.ver : msg.revisar)+objeto;
    resultadoTiempo.hidden = !!queda;
    resultadoTiempo.textContent = queda ? "" : msg.tiempo2+(objeto==="pista" ? "" : " · "+pista.split("\n")[0]);
  }

  let enPartida = false, pantallaActual = null;
  let espera = null, consultandoHistorial = false;

  const ajustarCarta=()=>{ if (enPartida) ajustarContenido(); };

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


  // Solo la carta viva conserva manejadores, temporizadores y estado de juego.
  const anterior = $("btnAnterior");
  const historial = [];
  let distancia = 0, viva = null, entrada = null;

  function decorar(datos) {
    revision?.mostrar(datos,configPartida,jugadores.length);
    const cierre = datos.tipo === "cierre";
    const maximo = datos.categoriaPrincipal === "castigo_maximo";
    const especial = esMinijuego(datos.categoriaPrincipal);
    const cierreNormal = cierre && !maximo && !especial;
    $("partida").classList.toggle("especial",especial);
    $("partida").dataset.tema = datos.categoriaPrincipal ?? "";
    $("partida").classList.toggle("maximo",maximo);
    $("partida").classList.toggle("cierre",cierreNormal);
    document.documentElement.style.setProperty("--tema",datos.color);
    const propia = DATA.categorias[datos.categoriaPrincipal]?.personalizada;
    const par = propia?.simbolos ?? fondos[datos.categoriaPrincipal] ?? ["#spark","#spark"];
    $("partida").classList.toggle("mazo-oscuro",!!propia?.oscuro);
    simbolos.forEach((uso,i) => {
      const id = par[i];
      if (DATA.editor) DATA.editor.ponerSimbolo(uso.parentNode,id);
      else uso.setAttribute("href",rutaSimbolo(id));
    });
    const limite=limiteRondas();
    $("numeroTurno").textContent = msg.ronda + String(datos.turno).padStart(2,"0") + (limite ? "/"+limite : "");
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
      boton.textContent=msg.ver+pistasPrivadas[categoriaPrincipal].objeto;
      boton.onclick=()=>{
        if (espera || entrada || !distancia) return;
        dialogoPista.classList.toggle("tabu",tabu);
        $("tituloPista").textContent=nombre+msg.cartaAnterior;
        $("ocultarPista").textContent=msg.ocultar2;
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

  function mostrarCarta(datos,sesion,reinicio=false) {
    estadoJuego=sesion?.estadoJuego ?? {pasos:[],azar:[]};
    if (datos.categoriaPrincipal==="virus") estadoJuego.grupo ??= [...jugadores];
    registrarCarta(stats,datos,jugadores);
    if (revision && !reinicio) {
      // La estadística de la ronda ya cuenta; solo se deshacen resultados del juego.
      statsAntesJuego=sesion?.statsAntesJuego ?? structuredClone(stats);
      resultadoFijado=sesion?.resultadoFijado ?? Boolean(sesion?.estadoJuego?.resuelto && !sesion.statsAntesJuego);
    }
    pantallaActual = datos;
    juego?.cerrar();
    juego = null;
    actualizarEfectos(btnEfectos,datos.efectosVisibles);
    misionPendiente = datos.juego === "mision" && datos.tipo === "normal";
    prepararDecision(datos.opciones,datos.tipo === "limite");
    limpiarReloj();
    privada = pistasPrivadas[datos.categoriaPrincipal];
    const segundosPista = datos.segundos;
    $("modoPista").hidden = !datos.modo;
    $("modoPista").textContent = datos.modo || "";
    btnPista.textContent = segundosPista ? msg.ver+privada.objeto : msg.verPistaEnPrivado;
    dialogoPista.classList.toggle("tabu",privada===pistasPrivadas.tabu);
    $("tituloPista").textContent = privada?.titulo ?? msg.soloParaQuienActua;
    $("ocultarPista").textContent = segundosPista ? msg.empezar : msg.ocultarYJugar;
    pista = datos.pista || "";
    $("controlesPista").hidden = !pista;
    if (misionPendiente) {
      btnPista.textContent = msg.verMisionEnPrivado;
      $("tituloPista").textContent = msg.misionSecretaSoloParaTi;
      $("ocultarPista").textContent = msg.ocultarMision;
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
    const sinCabecera = categoriaPrincipal==="casino";
    $("cabeceraCarta").hidden = sinCabecera || !etiqueta;
    rotulo.textContent = etiqueta;
    escribirEnunciado(datos,montarReloj,escribirDestacados);
    $("detalleCarta").hidden = !datos.detalle;
    escribirDestacados($("detalleCarta"),datos.detalle?.texto ?? "",datos.detalle?.fragmentos,montarReloj);
    $("carta").classList.remove("entrando");
    if (sinCabecera) $("btnInfo").hidden = true;
    else prepararAyuda(datos,jugadores);
    if (datos.juego && !misionPendiente && estadoLimite!=="pendiente") {
      // Los mandos del minijuego ya ajustan el texto y el desplazamiento.
      juego = montarJuego(datos,estadoJuego,ajustarCarta,actualizarControles,escribirDestacados,
        ahora,guardarPartida,evento=>{if (!resultadoFijado) registrarResultado(stats,datos,evento)});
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
    const bloqueado = !enPartida || !!espera || dialogo.open || dialogoLimite.open;
    revision?.bloquear(bloqueado);
    $("btnInfo").disabled = bloqueado;
    btnEfectos.disabled = bloqueado;
    btnPista.disabled = bloqueado;
    siguiente.hidden = !enPartida;
    $("textoSiguiente").textContent = distancia ? msg.siguiente2 : requiereAccion() ? msg.saltar :
      pantallaActual?.soloReglas ? msg.siguienteRegla : msg.siguiente2;
    decision.disabled = bloqueado;
    const ocupado = bloqueado || !!entrada;
    revision?.bloquearReinicio?.(ocupado || !!distancia || !pantallaActual);
    anterior.disabled = ocupado || distancia>=historial.length || cuenta?.activo ||
      !!(juego?.activo && estadoJuego.pasos.length);
    siguiente.disabled = ocupado || (!distancia && pantallaActual?.tipo==="limite" && !eleccion);
    siguiente.setAttribute("aria-busy",String(!!espera));
  }

  function abrirLimite() {
    estadoLimite="pendiente";
    cuenta?.cerrar();
    $("tituloLimite").textContent=msg.rondasCompletadas.replace("{rondas}",stats.rondas);
    abrirDialogo(dialogoLimite);
    actualizarTiempo();
    actualizarControles();
    guardarPartida();
  }

  function avanzar(descartar=false,desdeLimite=false) {
    if (!enPartida) return;
    try {
      if (resultados.length) {
        mostrarCarta(resultados.shift());
      } else {
        const datos = descartar ? motor.saltarCarta(pantallaActual,limiteRondas())
          : motor.siguienteCarta(desdeLimite ? undefined : eleccion,memoriaCaos(stats,jugadores),limiteRondas());
        // La última carta ya se registró al abrir el aviso; continuar no la puntúa otra vez.
        if (!desdeLimite) {
          if (descartar) registrarSalto(stats,pantallaActual,estadoJuego.grupo ?? jugadores);
          else registrarEleccion(stats,pantallaActual,eleccion);
        }
        if (datos === null) return finalizarConResumen();
        if (datos.tipo==="fin_rondas") return abrirLimite();
        resultados = datos.resultados;
        delete datos.resultados;
        mostrarCarta(datos);
      }
      actualizarControles();
      guardarPartida();
    } catch (error) {
      volverAlLobby();
      mensaje(error.message || msg.noSePudoCargarLaCarta);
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

  function empezar(sesion,enOrden=false,carta) {
    if (enPartida || jugadores.length < 2) {
      if (carta) throw Error(msg.anadeAlMenosDosJugadoresAntesDe);
      return;
    }
    configPartida=sesion ? {...ajustes,max_rondas:sesion.config.max_rondas} : {...ajustes};
    recorridoOrdenado=sesion ? Number.isInteger(sesion.motor.posicion) : enOrden;
    estadoLimite=sesion?.estadoLimite ?? null;
    if (carta) {
      // Ampliar solo la configuración de esta partida, sin modificar los ajustes del menú.
      configPartida={...ajustes,categorias:[...new Set([...ajustes.categorias,...carta.categorias])],
        humor:"sin_filtro",hot:Math.max(Number(ajustes.hot)||0,Number(!!carta.hot))};
    }
    $("nombreJugador").blur();
    guardar();
    try {
      if (sesion) motor.restaurar(sesion.config,sesion.motor,[sesion.pantalla,...sesion.resultados].filter(Boolean));
      else motor.iniciar({jugadores,...configPartida,enOrden,cartaInicial:carta?.id});
    }
    catch (error) {
      if (sesion || carta) throw error;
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
    if (estadoLimite==="pendiente") abrirLimite();
    else {
      actualizarControles();
      guardarPartida();
    }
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
    actualizarEfectos(btnEfectos);
    pantallaActual = null;
    enPartida = false;
    cancelarEspera();
    if (dialogo.open) dialogo.close();
    if (dialogoLimite.open) dialogoLimite.close();
    estadoLimite=null;
    motor.finalizar();
    $("partida").hidden = true;
    document.documentElement.style.removeProperty("--tema");
    $("lobby").hidden = false;
    restaurarGrupo();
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
    const conservar=motor.cambiarJugadores({jugadores:borrador,...configPartida},actual,resultados);
    jugadores.splice(0,jugadores.length,...borrador);
    mostrarJugadores();
    guardar();
    if (!conservar) {
      cancelarEspera();
      continuar();
      avanzar();
      return;
    }
    actualizarEfectos(btnEfectos,actual.efectosVisibles);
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
      actual.detalle={texto:msg.elGrupoHaCambiadoPodeisContinuarSin};
      mostrarCarta(actual);
    }
    continuar();
    ajustarCarta();
    guardarPartida();
  }

  function finalizarConResumen() {
    const ms=ahora();
    volverAlLobby();
    mostrarResumen(DATA,stats,configPartida.humor,ms,configPartida.categorias);
  }

  function recuperar() {
    const sesion=leerSesion();
    if (!sesion || sesion.config.jugadores.length > maxJugadores) return;
    const aviso=$("recuperacion");
    $("datosRecuperar").textContent=sesion.config.jugadores.length+msg.jugadoresRonda+
      sesion.motor.turno+" · "+nivelNombre(sesion.stats.intensidad);
    aviso.oncancel=e=>e.preventDefault();
    $("descartar").onclick=()=>{ borrarSesion(); aviso.close(); };
    $("recuperar").onclick=()=>{
      aviso.close();
      try {
        separarRoast(sesion.config);
        migrarCategorias(sesion.config,sesion,DATA);
        const {jugadores:grupo,max_rondas,...opciones}=sesion.config;
        jugadores.splice(0,jugadores.length,...grupo);
        Object.assign(ajustes,opciones);
        mostrarJugadores();
        resumen();
        empezar(sesion);
      } catch {
        volverAlLobby();
        mensaje(msg.noSePudoRecuperarEstaPartida);
      }
    };
    abrirDialogo(aviso);
  }

  function reiniciarCarta() {
    if (!enPartida || !pantallaActual || espera || entrada || distancia || document.querySelector("dialog[open]")) return;
    if (statsAntesJuego) stats=structuredClone(statsAntesJuego);
    mostrarCarta(pantallaActual,undefined,true);
    actualizarControles();
    guardarPartida();
  }

  function iniciar() {
    revision?.alElegirCarta?.(carta=>empezar(undefined,false,carta));
    revision?.alReiniciar?.(reiniciarCarta);
    revision?.alEditar(actualizarTiempo);
    actualizarControles();
    siguiente.onclick = () => iniciarEspera();
    anterior.onclick = () => iniciarEspera(true);
    $("btnInfo").onclick = () => abrirDialogo(info);
    btnEfectos.onclick = () => mostrarEfectos(pantallaActual.efectosVisibles,DATA,escribirDestacados);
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
    dialogoLimite.oncancel=e=>e.preventDefault();
    $("finalizarLimite").onclick=finalizarConResumen;
    $("seguirLimite").onclick=()=>{
      if (!dialogoLimite.open || estadoLimite!=="pendiente") return;
      estadoLimite="continuado";
      dialogoLimite.close();
      actualizarTiempo();
      avanzar(false,true);
    };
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
