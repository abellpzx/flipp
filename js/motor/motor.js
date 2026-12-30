import { crearMemoria } from "../almacenamiento/memoria.js";
import { crearSelector } from "./selector.js";
import { crearVariables } from "./variables.js";
import { normalizarHumor, nivelHumor, nivelesHot, normalizarPicante, prepararListas, opcionesHumor } from "./humor.js";
import { nivelCastigo, nivelEnTurno, rangoCastigo, unidadCastigo, formatoCastigo, castigoPersonalizado } from "./castigos.js";
import { equilibrio, elegirJugador, importesTraidor } from "./equilibrado.js";
import { maxJugadores } from "../comun/jugadores.js";

// Motor de partida independiente de la interfaz y del almacenamiento.
export function crearMotor(DATA, selector, archivo, capturar) {
  const historial = crearMemoria(DATA,archivo);
  let variables, elegir;
  let tipo_castigo;
  let objetivo, progresivo, nivel, soloReglas;
  const seleccionar = selector ? selector(extraerCarta) : extraerCarta;
  const activos = new Map();
  const reglasPorId = new Map(DATA.cartas.filter(c=>c.categorias[0]==="regla_global").map(c=>[c.id,c]));
  const ultima = new Map();
  const recienCurados = new Set();
  const tokens = new WeakMap();
  let listas;
  let orden, posicion, ultimaRedes, primera;
  let jugadores, mazos, turno, decidir;
  function finalizar() {
    decidir = null;
    jugadores = [];
    orden = null;
    primera = null;
    ultimaRedes = null;
    posicion = 0;
    mazos = [];
    activos.clear();
    ultima.clear();
    recienCurados.clear();
    turno = 0;
  }
  finalizar();

  function iniciar(configuracion, memoriaGuardada) {
    finalizar();
    jugadores = [...configuracion.jugadores];
    if (jugadores.length < 2) throw new Error("Se necesitan al menos dos jugadores.");
    if (jugadores.length > maxJugadores) throw new Error("Máximo de "+maxJugadores+" jugadores.");
    objetivo = nivelCastigo(configuracion.cantidad_castigo);
    progresivo = configuracion.progresivo === true;
    tipo_castigo = configuracion.tipo_castigo === "trago" ? "trago" : "castigo";
    if (configuracion.tipo_castigo === "personalizado") {
      tipo_castigo = castigoPersonalizado(configuracion.personalizado);
      if (!tipo_castigo) throw new Error("Revisa el castigo personalizado en los ajustes.");
    }
    const pesosHumor = nivelHumor(configuracion.humor).pesos;
    const limite = pesosHumor.length;
    const hot = normalizarPicante(configuracion.hot);
    const pesosHot = hot && configuracion.modo==="picante" ? [20,80] : nivelesHot[hot].pesos;
    historial.iniciar(memoriaGuardada);
    listas = prepararListas(DATA.variables ?? {},limite);
    variables = crearVariables(listas,historial);
    if (configuracion.enOrden) orden = new Map();
    else elegir = crearSelector(historial,variables,pesosHumor,pesosHot,barajar);
    const activas = Object.keys(DATA.categorias).filter(id => configuracion.categorias.includes(id));
    soloReglas = activas.length === 1 && activas[0] === "regla_global";
    // La primera categoría decide el mazo. Las demás son requisitos.
    const grupos = new Map(activas.map(id => [id, new Map()]));
    for (const [indice,original] of DATA.cartas.entries()) {
      if (soloReglas && original.categorias[0] !== "regla_global") continue;
      let carta = soloReglas && original.textoSoloReglas ? {...original,texto:original.textoSoloReglas} : original;
      if (carta.familia==="roast" && jugadores.length===2) {
        carta = {...carta,detalle:"Si no haces reír a {J2}, recibes {cantidad_castigo} {tipo_castigo}."};
      }
      if (carta.soloImpares && jugadores.length % 2 === 0) continue;
      if (carta.hot > hot || carta.humor > limite || jugadores.length < (carta.minJugadores ?? 2) ||
          jugadores.length > (carta.maxJugadores ?? maxJugadores)) continue;
      if (!carta.categorias.every(c => grupos.has(c))) continue;
      const id = carta.categorias[0];
      const cantidades = contarVariables(carta);
      const opciones = opcionesHumor(carta,cantidades,listas,limite);
      if (!opciones.length) continue;
      if (orden) {
        if (configuracion.categorias.includes(carta.categorias[0])) orden.set(indice,opciones[0]);
        continue;
      }
      const variantes = grupos.get(id);
      const porFamilia = id === "redes" || id === "dilema";
      const tipo = porFamilia ? carta.familia ?? "normal" :
        carta.juego==="mision" ? "mision" : "normal";
      if (!variantes.has(tipo)) {
        const pesos = porFamilia ? equilibrio[id] : equilibrio.variantes;
        variantes.set(tipo,{tipo,peso:pesos[tipo] ?? 1,niveles:new Map(),total:0,ineditas:0,ultima:null});
      }
      const variante = variantes.get(tipo);
      variante.total++;
      if (!historial.usos(carta.id)) variante.ineditas++;
      for (const opcion of opciones) {
        const {humor,hot} = opcion;
        const clave = humor*nivelesHot.length+hot;
        if (!variante.niveles.has(clave)) {
          variante.niveles.set(clave,{clave,humor,hot,cartas:[],pendientes:[]});
        }
        variante.niveles.get(clave).cartas.push({...opcion,cantidades});
      }
    }
    for (const [id,variantes] of grupos) {
      if (!variantes.size) continue;
      const mazo = {id,peso:DATA.categorias[id].peso ?? 1,variantes:[...variantes.values()]};
      for (const variante of mazo.variantes) variante.niveles = [...variante.niveles.values()];
      mazos.push(mazo);
    }
    // Admin puede elegir la primera carta. El resto sigue el selector habitual.
    if (configuracion.cartaInicial) {
      for (const [,variante] of variantes()) {
        const opcion=variante.niveles.flatMap(n=>n.cartas).find(o=>o.carta.id===configuracion.cartaInicial);
        if (opcion) { primera={opcion,variante}; break; }
      }
      if (!primera || !disponibilidad().libre(primera.opcion))
        throw Error("Esta carta no está disponible con este grupo o requiere rondas anteriores.");
    }
    // Solo comparten el peso si ambas categorías tienen cartas jugables.
    const separadas = mazos.filter(m => m.id==="caos" || m.id==="roast");
    if (separadas.length===2) for (const m of separadas) m.peso /= 2;
    if (activas.length===1 && activas[0]==="bomba" && jugadores.length<3) {
      throw new Error("Bomba necesita al menos 3 jugadores. Añade a alguien o elige otra categoría.");
    }
    if (!(orden?.size ?? mazos.length)) throw new Error("Selecciona al menos una categoría con cartas disponibles.");
  }

  function entero(min,max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function barajar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = entero(0,i);
      [copia[i],copia[j]] = [copia[j],copia[i]];
    }
    return copia;
  }

  // Calcular una sola vez por reparto las plazas y las personas disponibles.
  function disponibilidad(memoria={}) {
    const virus = new Set(), misiones = new Set();
    const familias = new Set(), vetos = new Set();
    let totalVirus = 0, reglas = 0, carga = 0;
    for (const e of activos.values()) {
      if (e.juego === "mision") misiones.add(e.afectados[0]);
      else if (e.categorias[0] === "virus") {
        totalVirus++;
        for (const nombre of e.afectados) virus.add(nombre);
      } else if (e.categorias[0] === "regla_global") {
        const regla = reglasPorId.get(e.id);
        reglas++;
        familias.add(regla?.familia);
        carga += regla?.carga ?? 3;
        for (const id of regla?.incompatibles ?? []) vetos.add(id);
      }
    }
    const n = jugadores.length;
    function libre({carta}) {
      if (carta.memoria && !memoria[carta.memoria]) return false;
      if (activos.has(carta.id) || vetos.has(carta.id)) return false;
      if (carta.juego === "mision") return misiones.size < equilibrio.maxMisiones(n);
      if (carta.categorias[0] === "virus") {
        return totalVirus < equilibrio.maxVirus(n) && n - virus.size >= (carta.afectados ?? 1);
      }
      if (carta.categorias[0] !== "regla_global") return true;
      return reglas < equilibrio.maxReglas && !familias.has(carta.familia) &&
        carga + carta.carga <= equilibrio.cargaMaxima &&
        !carta.incompatibles?.some(id=>activos.has(id));
    }
    return {libre,virus,misiones};
  }

  function extraerCarta(_nivel,libre) {
    return elegir(mazos,libre,ultimaRedes?.familia);
  }

  // Solo se reconocen marcadores completos. Los valores no se vuelven a interpretar.
  const patron = /(\{[^{}\r\n]+\})/g;
  const participante = /^\{J[1-9]\d*\}$/;
  const puestos = Array.from({length:maxJugadores},(_,i)=>"{J"+(i+1)+"}");
  const castigos = new Set(["{record_partida}","{manos_grupo}","{cantidad_castigo}","{tipo_castigo}","{tipo_castigo_plural}","{castigo_bajo}","{castigo_medio}","{tope_numerico}","{castigo_maximo}"]);

  function marcadores(carta) {
    if (!tokens.has(carta)) {
      const textos = [carta.texto, carta.detalle || "", carta.textoFin || "", ...(carta.giros ?? []), carta.pista || ""];
      tokens.set(carta,new Set(textos.flatMap(t => t.match(patron) || []).filter(t=>!t.startsWith("{timer:") && !carta.importes?.[t])));
    }
    return tokens.get(carta);
  }

  // Las claves literales tienen prioridad sobre los índices de una lista.
  function claveLista(token) {
    return listas.has(token) ? token : token.replace(/[1-9]\d*}$/, "}");
  }

  function contarVariables(carta) {
    const cantidades = new Map();
    for (const token of marcadores(carta)) {
      if (participante.test(token) || castigos.has(token)) continue;
      const clave = claveLista(token);
      cantidades.set(clave,(cantidades.get(clave) || 0) + 1);
    }
    return cantidades;
  }

  function repartirJugadores(carta,valores,{virus,misiones}) {
    const mision = carta.juego === "mision";
    const esVirus = !mision && carta.categorias[0] === "virus";
    const obligados = mision ? 1 : esVirus ? carta.afectados ?? 1 : 0;
    const usados = new Set();
    // Repartir primero las obligaciones, luego las meras referencias a otros jugadores.
    for (const token of puestos) {
      if (!marcadores(carta).has(token) || (carta.eleccion && token === "{J2}")) continue;
      let candidatos = jugadores.filter(n => !usados.has(n));
      const protagonistaRedes = !orden && carta.categorias[0]==="redes" && token==="{J1}";
      if (protagonistaRedes && candidatos.length>1) {
        candidatos = candidatos.filter(n=>n!==ultimaRedes?.jugador);
      }
      if (usados.size < obligados) {
        const ocupados = mision ? misiones : virus;
        const otros = mision ? virus : misiones;
        candidatos = candidatos.filter(n => !ocupados.has(n));
        if (esVirus) {
          const descansados = candidatos.filter(n => !recienCurados.has(n));
          if (descansados.length) candidatos = descansados;
        }
        const sinEfectos = candidatos.filter(n => !otros.has(n));
        if (sinEfectos.length) candidatos = sinEfectos;
      }
      const nombre = elegirJugador(candidatos,ultima,jugadores.length);
      if (nombre === undefined) throw new Error("Faltan participantes para " + carta.id);
      usados.add(nombre);
      valores.set(token,nombre);
      ultima.set(nombre,turno);
    }
    recienCurados.clear();
  }

  function asignarVariables(opcion,cantidad,estado) {
    const {carta} = opcion;
    const maximo = carta.categorias[0] === "castigo_maximo"
      ? "el castigo máximo" : formatoCastigo(tipo_castigo,nivel.max);
    const valores = new Map([
      ["{cantidad_castigo}",String(cantidad)],
      ["{tipo_castigo}",unidadCastigo(tipo_castigo,cantidad)],
      ["{tipo_castigo_plural}",unidadCastigo(tipo_castigo,2)],
      ["{castigo_bajo}",formatoCastigo(tipo_castigo,nivel.min)],
      ["{castigo_medio}",formatoCastigo(tipo_castigo,Math.floor((nivel.min+nivel.max)/2))],
      ["{tope_numerico}",formatoCastigo(tipo_castigo,nivel.max)],
      ["{castigo_maximo}",maximo]
    ]);
    if (marcadores(carta).has("{manos_grupo}")) valores.set("{manos_grupo}",String(Math.ceil(jugadores.length/2)));
    repartirJugadores(carta,valores,estado);
    if (!orden && carta.categorias[0]==="redes") {
      ultimaRedes = {familia:carta.familia, jugador:valores.get("{J1}")};
    }
    const campos = [...marcadores(carta)].filter(t=>!castigos.has(t) && !participante.test(t))
      .map(token=>({token,clave:claveLista(token)}));
    const palabras = variables.generar(opcion,campos);
    for (const [k,v] of palabras) valores.set(k,v);
    return {nombres:valores,palabras:[...palabras.values()]};
  }

  function sustituirVariables(texto,valores) {
    const fragmentos = texto.split(patron).filter(Boolean).flatMap(parte => {
      if (parte.startsWith("{timer:")) {
        const segundos = Number(parte.slice(7,-1));
        return {tipo:"timer",segundos,valor:segundos+" s"};
      }
      const valor = valores.get(parte) ?? parte;
      if (parte==="{record_partida}" && Array.isArray(valor)) {
        const lista = [];
        valor.forEach((nombre,i)=>{
          if (i) lista.push({tipo:"texto",valor:i===valor.length-1 ? " y " : ", "});
          lista.push({tipo:"jugador",valor:nombre});
        });
        return lista;
      }
      return {tipo:participante.test(parte) ? "jugador" : "texto",valor};
    });
    return {texto:fragmentos.map(p => p.valor).join(""),fragmentos};
  }


  function resolverDuracion(d) {
    if (Number.isInteger(d) && d > 0) return d;
    if (Array.isArray(d) && d.length === 2 && d.every(Number.isInteger)) {
      return entero(Math.max(1,Math.min(...d)),Math.max(1,...d));
    }
    return 0;
  }

  function registrarEfecto(carta,nombres,contenido,humor) {
    if (soloReglas || !carta.textoFin) return;
    let duracion = resolverDuracion(carta.duracion);
    if (carta.categorias[0]==="regla_global" && Array.isArray(carta.duracion)) {
      // Repartir los cierres sin salir del intervalo de la carta.
      const ocupadas = new Set([...activos.values()].filter(e=>reglasPorId.has(e.id)).map(e=>e.hasta-turno+1));
      if (ocupadas.has(duracion)) {
        const libres = [];
        for (let d=carta.duracion[0]; d<=carta.duracion[1]; d++) if (!ocupadas.has(d)) libres.push(d);
        if (libres.length) duracion = libres[entero(0,libres.length-1)];
      }
    }
    if (!duracion) return;
    const etiquetaFin = carta.etiquetaFin || (
      carta.categorias.includes("virus") ? "FIN DE VIRUS" :
      carta.categorias.includes("regla_global") ? "FIN DE REGLA" : "GIRO DE GUIÓN"
    );
    const finales = [carta.textoFin,...(carta.giros ?? [])];
    const efecto = {
      ...(capturar && {humor}),
      id:carta.id, categorias:carta.categorias, etiquetaFin, juego:carta.juegoFin ?? carta.juego,
      hasta:turno + duracion - 1, prioridad:duracion === 1 ? 2 : carta.cierrePrioritario ? 1 : 0,
      penalizacion:carta.juegoFin ? nombres.get("{castigo_maximo}") : contenido.penalizacion,
      costeLealtad:carta.juegoFin ? formatoCastigo(tipo_castigo,nivel.min) : undefined,
      afectados:carta.afectados === 2 ? [nombres.get("{J1}"),nombres.get("{J2}")] : [nombres.get("{J1}")],
      textoFin:finales.length===1 ? finales[0] : finales[entero(0,finales.length-1)], valores:[...nombres]
    };
    if (carta.juego === "mision") {
      contenido.pista += "\nTienes " + duracion + " rondas contando esta. No vale pedirlo directamente. Si adivinan tu misión, pierdes.";
    }
    // Conservar solo la parte pública, sin volver a sortear jugadores ni castigos.
    const categoria = carta.categorias[0];
    if (categoria === "regla_global") reglasPorId.set(carta.id,carta);
    if ((categoria === "virus" && carta.juego !== "mision") || categoria === "regla_global") {
      efecto.publico = {categoria, texto:contenido.texto, fragmentos:contenido.fragmentos};
    }
    if (carta.eleccion) {
      const candidatos = jugadores.filter(j => j !== nombres.get("{J1}"));
      contenido.opciones = [carta.eleccion, ...candidatos];
      decidir = {id:carta.id,candidatos};
    }
    activos.set(carta.id,efecto);
  }

  function cerrarEfectos(anticipado) {
    const vencidos = [];
    for (const e of activos.values()) {
      if (e.hasta > turno && e !== anticipado) continue;
      activos.delete(e.id);
      if (e.publico?.categoria === "virus") {
        for (const nombre of e.afectados) recienCurados.add(nombre);
      }
      vencidos.push(e);
    }
    // Mostrar el giro inmediato primero, con todos los efectos vencidos ya retirados.
    return vencidos.sort((a,b) => b.prioridad - a.prioridad).map(pantallaCierre);
  }

  function efectosVisibles() {
    const visibles = [];
    for (const e of activos.values()) {
      const rondas = e.hasta - turno + 1;
      if (e.juego === "mision") {
        // Mostrar al titular sin copiar la pista ni permitir un cierre anticipado.
        const nombre = e.afectados[0];
        const aviso = " tiene una misión secreta.";
        visibles.push({categoria:"virus",rondas,texto:nombre + aviso,
          fragmentos:[{tipo:"jugador",valor:nombre},{tipo:"texto",valor:aviso}]});
      } else if (e.publico) {
        const regla = reglasPorId.get(e.id);
        visibles.push({...e.publico,rondas,...(regla ? {id:e.id,titulo:regla.titulo,familia:regla.familia} : {})});
      }
    }
    return visibles;
  }

  // El grupo solo puede terminar virus ordinarios y reglas, nunca misiones.
  function elegirFin() {
    const opciones = [...activos.values()].filter(e => e.publico);
    if (!opciones.length) throw new Error("No hay cartas disponibles para esta ronda.");
    decidir = {efectos:opciones.map(e=>e.id)};
    return {
      tipo:"limite", turno, intensidad:nivel.id, resultados:[],
      categoriaPrincipal:opciones[0].publico.categoria, color:DATA.categorias[opciones[0].publico.categoria].color,
      texto:"Todos los efectos disponibles están en juego. Elegid uno para terminarlo y seguir jugando.",
      opciones:["Finalizar efecto",...opciones.map(e => e.publico.categoria === "regla_global"
        ? reglasPorId.get(e.id)?.titulo ?? "Regla global" : "Virus · " + e.afectados.join(" y "))],
      efectosVisibles:efectosVisibles()
    };
  }

  function pantallaCierre(efecto) {
    const categoriaPrincipal = efecto.categorias[0];
    const valores = new Map(efecto.valores);
    const pantalla = {
      id:efecto.id + "_fin_" + turno, tipo:"cierre", categorias:[...efecto.categorias],
      categoriaPrincipal, etiqueta:efecto.etiquetaFin, color:DATA.categorias[categoriaPrincipal].color,
      ...(efecto.juego==="confianza" ? {protagonistas:[valores.get("{J1}"),valores.get("{J2}")],costeLealtad:efecto.costeLealtad} : {}),
      ...sustituirVariables(efecto.textoFin,valores), juego:efecto.juego, penalizacion:efecto.penalizacion, turno, intensidad:nivel.id,
      efectosVisibles:efectosVisibles()
    };
    if (capturar) pantalla.revision = capturar(pantalla,efecto.id,efecto.textoFin,valores,efecto.humor);
    return pantalla;
  }

  function saltarCarta(pantalla) {
    if (pantalla.tipo==="normal" && pantalla.turno===turno) {
      activos.delete(pantalla.id);
      decidir=null;
    }
    return siguienteCarta();
  }

  function siguienteCarta(indice,memoria={}) {
    if (!orden && !mazos.length) throw new Error("No hay partida en curso.");
    const anticipado = activos.get(decidir?.efectos?.[indice-1]);
    if (decidir?.id) {
      const elegido = decidir.candidatos[indice-1];
      if (elegido) {
        activos.get(decidir.id).valores.push(["{J2}",elegido]);
        ultima.set(elegido,turno);
      } else activos.delete(decidir.id);
    }
    decidir = null;
    const [primero,...resultados] = cerrarEfectos(anticipado);
    if (primero) return {...primero,resultados};
    // Solo consumir una ronda cuando ya haya una nueva carta que mostrar.
    const estado = disponibilidad(memoria);
    const proximo = nivelEnTurno(objetivo,progresivo,turno + 1);
    let opcion;
    if (primera) {
      const {variante}=primera;
      opcion=primera.opcion;
      variante.ultima=opcion.carta;
      if (!historial.usos(opcion.carta.id)) variante.ineditas--;
      primera=null;
    } else if (orden) {
      // Guardar el índice original para conservar el avance al cambiar jugadores.
      while (posicion < DATA.cartas.length) {
        opcion = orden.get(posicion++);
        if (!opcion || (opcion.carta.memoria && !memoria[opcion.carta.memoria])) {
          opcion = null;
          continue;
        }
        if (!estado.libre(opcion) && activos.size) {
          posicion--;
          return {...cerrarEfectos(activos.values().next().value)[0],resultados:[]};
        }
        break;
      }
      if (!opcion) {
        if (!activos.size) return null;
        return {...cerrarEfectos(activos.values().next().value)[0],resultados:[]};
      }
    } else opcion = seleccionar(proximo,estado.libre,turno + 1);
    if (!opcion) return elegirFin();
    turno++;
    nivel = proximo;
    const {carta,humor} = opcion;
    const categoriaPrincipal = carta.categorias[0];
    const categoria = DATA.categorias[categoriaPrincipal];
    const perfil = carta.perfilCastigo ?? categoria.perfilCastigo ?? "normal";
    // Un único sorteo para todas las alternativas, pistas y cierres de la carta.
      const sorteo = carta.juego==="ruleta" ? Math.min(3,Math.floor((nivel.min+nivel.max)/2))
        : entero(...rangoCastigo(nivel,perfil));
    const traidor = carta.juego === "traidor" ? importesTraidor(sorteo) : null;
    const cantidad = traidor?.completo ?? sorteo;
    const {nombres,palabras} = asignarVariables(opcion,cantidad,estado);
    if (carta.importes) {
      for (const [clave,rango] of Object.entries(carta.importes)) {
        nombres.set(clave,formatoCastigo(tipo_castigo,entero(...rango)));
      }
    }
    if (carta.memoria) nombres.set("{record_partida}",memoria[carta.memoria]);
    const contenido = sustituirVariables(carta.texto,nombres);
    if (perfil === "acumulativo" && categoriaPrincipal === "regla_global") {
      contenido.limiteRegla = formatoCastigo(tipo_castigo,nivel.max);
    } else if (perfil === "acumulativo") {
      const limite = " Hasta " + formatoCastigo(tipo_castigo,nivel.max) + " en total por persona.";
      contenido.texto += limite;
      contenido.fragmentos.push({tipo:"texto",valor:limite});
    }
    if (carta.detalle) contenido.detalle = sustituirVariables(carta.detalle,nombres);
    if (categoriaPrincipal === "lectura_labios" || categoriaPrincipal === "quien_soy") {
      const identidad = categoriaPrincipal === "quien_soy";
      contenido.segundos = identidad ? 60 : 30;
      contenido.detalle = sustituirVariables(identidad
        ? "Si aciertas, reparte {cantidad_castigo} {tipo_castigo}. Si fallas, te toca a ti."
        : "Quien acierte reparte {cantidad_castigo} {tipo_castigo}. Si nadie acierta, te toca a ti.",nombres);
    }
    if (categoriaPrincipal === "tabu" || carta.actuacion) {
      const pareja = carta.actuacion === "pareja";
      contenido.segundos = carta.actuacion === "individual" ? 30 : 40;
      if (carta.actuacion) contenido.modo = carta.soloGestos ? "Solo gestos" : pareja ? "Podéis hablar" : "Puedes hablar";
      const fallo = carta.actuacion ? "Si nadie acierta" : "Si fallas o se acaba el tiempo";
      contenido.detalle = sustituirVariables(
        "Quien acierte reparte {cantidad_castigo} {tipo_castigo}. " + fallo +
        (pareja ? ", os toca a los dos." : ", te toca a ti."),nombres);
    }
    if (carta.juego) {
      contenido.juego = carta.juego;
      contenido.tipo_castigo = tipo_castigo;
      contenido.penalizacion = carta.texto.includes("{castigo_maximo}")
        ? nombres.get("{castigo_maximo}")
        : formatoCastigo(tipo_castigo,cantidad);
      if (carta.juego === "egoista") {
        contenido.solidario = nombres.get("{castigo_bajo}");
        contenido.penalizacion = nombres.get("{castigo_medio}");
      }
      if (carta.juego === "penaltis") {
        // Parar es más difícil que marcar: una de cada tres. Por eso vale el doble.
        contenido.penalizacion = formatoCastigo(tipo_castigo,nivel.min);
        contenido.parada = formatoCastigo(tipo_castigo,nivel.min*2);
      }
      if (carta.juego === "naipes") contenido.limiteBote = nivel.max;
      if (traidor) {
        contenido.pacto = formatoCastigo(tipo_castigo,traidor.pacto);
        contenido.doble = formatoCastigo(tipo_castigo,traidor.doble);
      }
      contenido.protagonistas = [nombres.get("{J1}"),nombres.get("{J2}")];
    }
    if (carta.pista) contenido.pista = sustituirVariables(carta.pista,nombres).texto;
    registrarEfecto(carta,nombres,contenido,humor);
    const papeles = Object.fromEntries(Object.entries(carta.papeles ?? {}).map(([rol,indices])=>
      [rol,[...indices].map(i=>nombres.get("{J"+i+"}"))]));
    const pantalla = {
      papeles,
      id:carta.id, tipo:"normal", soloReglas, intensidad:nivel.id, humor, hot:carta.hot, categorias:[...carta.categorias],
      categoriaPrincipal, familia:carta.familia, etiqueta:categoria.nombre,
      subcategoria:["tabu","mimica"].includes(categoriaPrincipal) ? categoriaPrincipal :
        categoriaPrincipal==="casino" ? "casino" : carta.juego ?? carta.familia,
      afectados:categoriaPrincipal==="virus" ? activos.get(carta.id)?.afectados : undefined,
      color:categoria.color, ...contenido, turno, efectosVisibles:efectosVisibles()
    };
    if (capturar) pantalla.revision = capturar(pantalla,carta.id,carta.texto,nombres,humor);
    historial.registrar(carta,palabras);
    return {...pantalla,resultados};
  }
  // Solo se guardan referencias al mazo. Las variables ya repartidas de un efecto
  // se conservan hasta el cierre aunque cambie la intensidad o se recargue la app.
  function variantes() {
    return mazos.flatMap(m =>
      m.variantes.map(v=>[m.id+"/"+v.tipo,v]));
  }

  function exportar() {
    const colas = variantes().map(([id,v])=>[id,v.ultima?.id,
      v.niveles.map(n=>[n.humor,n.pendientes.map(o=>o.carta.id),...(n.hot ? [n.hot] : [])])]);
    return {...(orden ? {posicion} : {ultimaRedes}),turno,decidir,ultima:[...ultima],activos:[...activos],curados:[...recienCurados],memoria:historial.exportar(),colas};
  }

  // Las sesiones anteriores guardaban el límite como último fragmento de la regla.
  function separarLimiteRegla(regla) {
    const ultimo = regla?.fragmentos?.at(-1);
    const coincidencia = ultimo?.valor?.match(/^ Hasta (.+) en total por persona\.$/);
    if (!coincidencia || !regla.texto.endsWith(ultimo.valor)) return;
    regla.limiteRegla = coincidencia[1];
    regla.texto = regla.texto.slice(0,-ultimo.valor.length);
    regla.fragmentos = regla.fragmentos.slice(0,-1);
  }

  function restaurar(config,estado,pantallas=[]) {
    iniciar({...config,enOrden:Number.isInteger(estado.posicion)},estado.memoria);
    posicion = estado.posicion ?? 0;
    ultimaRedes = estado.ultimaRedes ?? null;
    turno = estado.turno;
    nivel = nivelEnTurno(objetivo,progresivo,turno);
    decidir = estado.decidir;
    for (const [j,t] of estado.ultima) ultima.set(j,t);
    for (const j of estado.curados) recienCurados.add(j);
    for (const [id,e] of estado.activos) {
      if (e.publico?.categoria==="regla_global") separarLimiteRegla(e.publico);
      activos.set(id,e);
    }
    // Los guardados anteriores no incluían las misiones en la lista visible.
    for (const pantalla of pantallas) {
      if (pantalla.categoriaPrincipal==="regla_global") separarLimiteRegla(pantalla);
      pantalla.efectosVisibles = efectosVisibles();
    }
    const grupos = new Map(variantes());
    for (const [id,anterior,filas,usadas=[]] of estado.colas) {
      const v = grupos.get(id);
      if (!v) continue;
      if (!estado.memoria) historial.importar(usadas,anterior);
      // Al unir Hot y Muy Hot, conservar las dos colas antes de añadir cartas nuevas.
      for (const n of v.niveles) {
        const ids = filas.filter(([h,,hot])=>normalizarHumor(h)===n.humor && normalizarPicante(hot)===n.hot)
          .flatMap(([,pendientes])=>pendientes);
        const porId = new Map(n.cartas.map(o=>[o.carta.id,o]));
        if (porId.has(anterior)) v.ultima = porId.get(anterior).carta;
        n.pendientes = ids.map(i=>porId.get(i)).filter(Boolean);
        if (n.pendientes.length && n.pendientes.length<n.cartas.length) {
          const reservadas = new Set(n.pendientes);
          n.pendientes.push(...n.cartas.filter(o=>!reservadas.has(o)));
        }
      }
    }
  }

  function cambiarJugadores(config,pantalla,pendientes) {
    const grupo = config.jugadores;
    if (grupo.length<2 || new Set(grupo).size!==grupo.length) throw Error("Se necesitan dos jugadores distintos.");
    const estado = exportar();
    // Una referencia en un virus no ocupa plaza, pero sin ella la instrucción deja de tener sentido.
    estado.activos = estado.activos.filter(([,e])=>e.valores.every(([k,v])=>!participante.test(k)||grupo.includes(v)));
    restaurar(config,estado,[pantalla,...pendientes]);
    if (pantalla.categoriaPrincipal==="dilema") {
      const carta = DATA.cartas.find(c=>c.id===pantalla.id);
      const ausente = campo=>campo?.fragmentos?.some(f=>f.tipo==="jugador" && !grupo.includes(f.valor));
      if (grupo.length > carta?.maxJugadores || grupo.length < carta?.minJugadores ||
          ausente(pantalla) || ausente(pantalla.detalle)) return null;
    }
    if (pantalla.tipo==="limite") {
      decidir = null;
      return null;
    }
    if (decidir?.id) {
      const efecto = activos.get(decidir.id);
      if (efecto) {
        const uno = new Map(efecto.valores).get("{J1}");
        decidir = {id:efecto.id,candidatos:grupo.filter(j=>j!==uno)};
        pantalla.opciones = [pantalla.opciones[0],...decidir.candidatos];
      } else {
        decidir = null;
        delete pantalla.opciones;
      }
    }
    return pantalla;
  }
  return Object.freeze({borrarHistorial:historial.borrar,iniciar,siguienteCarta,saltarCarta,finalizar,exportar,restaurar,cambiarJugadores});
}
