import { nivelHumor, nivelesHot, prepararListas, opcionesHumor } from "./humor.js";
import { nivelCastigo, nivelEnTurno, rangoCastigo, unidadCastigo, formatoCastigo, castigoPersonalizado } from "./castigos.js";

// 02. Motor local. No depende del DOM ni del almacenamiento.
// ================================================================
export function crearMotor(DATA) {
  const casino = new Set(["ruleta","dados","moneda","naipes","dadoSolo","dadoGrupo"]);
  let tipo_castigo;
  let objetivo, progresivo, nivel, mazoExtra;
  const fijas = new Map();
  let listas;
  let jugadores, mazos, efectosActivos, turno, policia, decidir;
  function finalizar() {
    policia = decidir = null;
    jugadores = [];
    mazos = [];
    fijas.clear();
    mazoExtra = null;
    efectosActivos = [];
    turno = 0;
  }
  finalizar();

  function iniciar(configuracion) {
    finalizar();
    jugadores = [...configuracion.jugadores];
    if (jugadores.length < 2) throw new Error("Se necesitan al menos dos jugadores.");
    objetivo = nivelCastigo(configuracion.cantidad_castigo);
    progresivo = configuracion.progresivo === true;
    tipo_castigo = configuracion.tipo_castigo === "trago" ? "trago" : "castigo";
    if (configuracion.tipo_castigo === "personalizado") {
      tipo_castigo = castigoPersonalizado(configuracion.personalizado);
      if (!tipo_castigo) throw new Error("Revisa el castigo personalizado en los ajustes.");
    }
    const pesosHumor = nivelHumor(configuracion.humor).pesos;
    const limite = pesosHumor.length;
    const hot = Math.max(0,nivelesHot.findIndex(n => n.id === configuracion.hot));
    listas = prepararListas(DATA.variables ?? {},limite);
    const activas = Object.keys(DATA.categorias).filter(id => {
      if (id === "castigo_maximo") return objetivo.probabilidadHardcore > 0;
      const cat = DATA.categorias[id];
      return !cat.multijugador && (cat.siempreActiva || configuracion.categorias.includes(cat.activarCon ?? id));
    });
    // La primera categoría decide el mazo. Las demás son requisitos.
    const grupos = new Map(activas.map(id => [id, new Map()]));
    for (const carta of DATA.cartas) {
      if (carta.hot > hot || carta.humor > limite || jugadores.length < (carta.minJugadores ?? 2)) continue;
      if (!carta.turnoFijo && !carta.categorias.every(c => grupos.has(c))) continue;
      const opciones = opcionesHumor(carta,contarVariables(carta),listas,limite);
      if (!opciones.length) continue;
      // El brindis fijo no requiere activar Básica, pero sí respeta los filtros.
      if (carta.turnoFijo) {
        fijas.set(carta.turnoFijo,opciones[0]);
        continue;
      }
      const id = carta.categorias[0];
      const variantes = grupos.get(id);
      const tipo = casino.has(carta.juego) ? "casino" :
        ["bomba","mision"].includes(carta.juego) ? carta.juego : "normal";
      if (!variantes.has(tipo)) {
        const pesos = id === "especial" ? {normal:45,bomba:30,casino:25} : {normal:80,mision:20};
        variantes.set(tipo,{tipo,peso:pesos[tipo] || 1,niveles:new Map(),total:0,ultima:null});
      }
      const variante = variantes.get(tipo);
      variante.total++;
      for (const opcion of opciones) {
        const h = opcion.humor;
        if (!variante.niveles.has(h)) {
          variante.niveles.set(h,{humor:h,peso:pesosHumor[h-1],cartas:[],pendientes:[]});
        }
        variante.niveles.get(h).cartas.push(opcion);
      }
    }
    for (const [id,variantes] of grupos) {
      if (!variantes.size) continue;
      const desdeTurno = DATA.categorias[id].desdeTurno ?? 1;
      const mazo = {id,desdeTurno,variantes:[...variantes.values()]};
      if (id === "castigo_maximo") mazoExtra = mazo;
      else mazos.push(mazo);
    }
    if (!mazos.some(m => m.desdeTurno <= 1)) throw new Error("Selecciona al menos una categoría con cartas disponibles.");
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

  function ponderar(opciones) {
    let azar = Math.random() * opciones.reduce((s,v) => s + v.peso,0);
    return opciones.find(v => (azar -= v.peso) < 0);
  }

  function extraerDeVariante(variante) {
    const niveles = [...variante.niveles.values()];
    const libre = ({carta}) => !efectosActivos.some(e => e.id === carta.id);
    // El mismo id puede alcanzar varios niveles según sus variables.
    const distinta = opcion => libre(opcion) && opcion.carta !== variante.ultima;
    const hayOtra = niveles.some(n => n.cartas.some(distinta));
    const valida = hayOtra ? distinta : libre;
    const disponibles = niveles.filter(n => n.cartas.some(valida));
    if (!disponibles.length) throw new Error("No quedan cartas libres en esta variante.");
    const neutro = disponibles.find(n => n.humor === 0);
    const conHumor = disponibles.filter(n => n.humor !== 0);
    // El peso neutral depende del número de cartas únicas, no de sus combinaciones.
    const neutral = neutro && (!conHumor.length || Math.random() < neutro.cartas.length / variante.total);
    const mazo = neutral ? neutro : ponderar(conHumor);
    if (!mazo.pendientes.some(valida)) {
      // Si quedan efectos activos, se reservan al principio del siguiente ciclo.
      const reservadas = new Set(mazo.pendientes);
      mazo.pendientes.push(...barajar(mazo.cartas.filter(c => !reservadas.has(c))));
    }
    const familia = variante.ultima?.familia;
    let indice = familia ? mazo.pendientes.findIndex(o => valida(o) && o.carta.familia !== familia) : -1;
    if (indice < 0) indice = mazo.pendientes.findIndex(valida);
    const [opcion] = mazo.pendientes.splice(indice,1);
    variante.ultima = opcion.carta;
    return opcion;
  }

  function extraerCarta() {
    // Un único sorteo independiente del número de categorías activas.
    const disponibles = mazos.filter(m => turno >= m.desdeTurno);
    const hardcore = nivel.probabilidadHardcore > 0 && mazoExtra && turno >= mazoExtra.desdeTurno
      && Math.random() < nivel.probabilidadHardcore;
    const grupo = hardcore ? mazoExtra : disponibles[entero(0,disponibles.length - 1)];
    const opciones = grupo.variantes.filter(v => v.tipo !== "mision" ||
      !efectosActivos.some(e => e.juego === "mision"));
    return extraerDeVariante(ponderar(opciones));
  }

  // Solo se reconocen marcadores completos. Los valores no se vuelven a interpretar.
  const patron = /(\{[^{}\r\n]+\})/g;
  const participante = /^\{J[1-4]\}$/;
  const castigos = new Set(["{cantidad_castigo}","{tipo_castigo}","{tipo_castigo_plural}","{castigo_maximo}"]);

  function marcadores(carta) {
    return new Set([carta.texto, carta.detalle || "", carta.textoFin || "", carta.pista || ""].flatMap(t => t.match(patron) || []));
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

  function asignarVariables({carta,humor,elevan},perfil) {
    // Si la plantilla es más suave, una de sus variables debe alcanzar el nivel sorteado.
    const forzar = humor > carta.humor ? elevan[entero(0,elevan.length-1)] : null;
    // Un único sorteo para todas las alternativas, pistas y cierres de la carta.
    const cantidad = entero(...rangoCastigo(nivel,perfil));
    const maximo = carta.categorias[0] === "castigo_maximo" || nivel.id === "hardcore"
      ? "el castigo máximo" : formatoCastigo(tipo_castigo,nivel.max);
    const valores = new Map([
      ["{cantidad_castigo}",String(cantidad)],
      ["{tipo_castigo}",unidadCastigo(tipo_castigo,cantidad)],
      ["{tipo_castigo_plural}",unidadCastigo(tipo_castigo,2)],
      ["{castigo_maximo}",maximo]
    ]);
    const disponibles = new Map();
    let bolsa = [];
    for (const token of marcadores(carta)) {
      if (castigos.has(token)) continue;
      if (participante.test(token)) {
        if (!bolsa.length) bolsa = barajar(jugadores);
        valores.set(token,bolsa.pop());
      } else {
        const clave = claveLista(token);
        const nivelLista = listas.get(clave).niveles[humor];
        const primera = !disponibles.has(clave);
        if (primera) disponibles.set(clave,[...nivelLista.acumuladas]);
        const lista = disponibles.get(clave);
        const candidatas = primera && clave === forzar ? nivelLista.propias : lista;
        const valor = candidatas[entero(0,candidatas.length-1)];
        lista.splice(lista.indexOf(valor),1);
        valores.set(token,valor);
      }
    }
    return valores;
  }

  function sustituirVariables(texto,valores) {
    const fragmentos = texto.split(patron).filter(Boolean).map(parte => ({
      tipo: participante.test(parte) ? "jugador" : "texto",
      valor: valores.get(parte) ?? parte
    }));
    return {texto:fragmentos.map(p => p.valor).join(""),fragmentos};
  }


  function resolverDuracion(d) {
    if (Number.isInteger(d) && d > 0) return d;
    if (Array.isArray(d) && d.length === 2 && d.every(Number.isInteger)) {
      return entero(Math.max(1,Math.min(...d)),Math.max(1,...d));
    }
    return 0;
  }

  function registrarEfecto(carta,nombres,contenido) {
    const turnosRestantes = resolverDuracion(carta.duracion);
    if (!turnosRestantes || !carta.textoFin) return;
    const etiquetaFin = carta.etiquetaFin || (
      carta.categorias.includes("virus") ? "FIN DE VIRUS" :
      carta.categorias.includes("regla_global") ? "FIN DE REGLA" : "GIRO DE GUIÓN"
    );
    const efecto = {
      id:carta.id, categorias:carta.categorias, turnosRestantes, etiquetaFin, juego:carta.juego,
      penalizacion:contenido.penalizacion, inmediato:turnosRestantes === 1,
      revelar() {
        const resultado = sustituirVariables(carta.textoFin,nombres);
        if (nombres.has("{color_ruleta}")) resultado.colorRuleta = nombres.get("{color_ruleta}");
        return resultado;
      }
    };
    if (carta.juego === "mision") {
      contenido.pista += "\nTienes " + turnosRestantes + " rondas. No vale pedirlo directamente. Si adivinan tu misión, pierdes.";
    }
    // Conservar solo la parte pública, sin volver a sortear jugadores ni castigos.
    const categoria = carta.categorias[0];
    if ((categoria === "virus" && carta.juego !== "mision") || categoria === "regla_global") {
      efecto.publico = {categoria, texto:contenido.texto, fragmentos:contenido.fragmentos};
    }
    if (carta.eleccion) {
      const candidatos = jugadores.filter(j => j !== nombres.get("{J1}"));
      contenido.opciones = [carta.eleccion, ...candidatos, "Pasar"];
      decidir = indice => {
        const elegido = candidatos[indice-1];
        if (elegido) nombres.set("{J2}",elegido);
        else efectosActivos.splice(efectosActivos.indexOf(efecto),1);
      };
    }
    // El giro o la respuesta de la última carta va antes de los avisos anteriores.
    if (efecto.inmediato || carta.cierrePrioritario) efectosActivos.unshift(efecto);
    else efectosActivos.push(efecto);
  }

  function avanzarEfectos() {
    for (const efecto of efectosActivos) {
      efecto.turnosRestantes = Math.max(0,efecto.turnosRestantes - 1);
    }
    // Los virus caducan en su turno aunque coincidan con un giro u otro virus.
    const vencidos = efectosActivos.filter(e => e.turnosRestantes === 0);
    efectosActivos = efectosActivos.filter(e => e.turnosRestantes > 0);
    return vencidos;
  }

  function efectosVisibles() {
    return efectosActivos.filter(e => e.publico).map(e => ({
      ...e.publico, rondas:e.turnosRestantes
    }));
  }

  function pantallaCierre(efecto) {
    const categoriaPrincipal = efecto.categorias[0];
    return {
      id:efecto.id + "_fin_" + turno, tipo:"cierre", categorias:[...efecto.categorias],
      categoriaPrincipal, etiqueta:efecto.etiquetaFin, color:DATA.categorias[categoriaPrincipal].color,
      ...efecto.revelar(), juego:efecto.juego, penalizacion:efecto.penalizacion, turno, policia, intensidad:nivel.id,
      efectosVisibles:efectosVisibles()
    };
  }

  function siguienteCarta(indice) {
    if (!mazos.length) throw new Error("No hay partida en curso.");
    decidir?.(indice);
    decidir = null;
    turno++;
    nivel = nivelEnTurno(objetivo,progresivo,turno);
    const fija = fijas.get(turno);
    const pendientes = avanzarEfectos();
    // Los resultados simultáneos se leen por separado sin consumir turnos.
    const vencido = !fija || pendientes[0]?.inmediato ? pendientes.shift() : null;
    const resultados = pendientes.map(pantallaCierre);
    if (!fija && vencido) return {...pantallaCierre(vencido), resultados};
    const opcion = fija || extraerCarta();
    const {carta,humor} = opcion;
    const categoriaPrincipal = carta.categorias[0];
    const categoria = DATA.categorias[categoriaPrincipal];
    const perfil = carta.perfilCastigo ?? categoria.perfilCastigo ?? "normal";
    const nombres = asignarVariables(opcion,perfil);
    if (carta.policia) policia = nombres.get("{J1}");
    const contenido = sustituirVariables(carta.texto,nombres);
    if (perfil === "acumulativo") {
      const limite = " Hasta " + formatoCastigo(tipo_castigo,nivel.max) + " en total por persona.";
      contenido.texto += limite;
      contenido.fragmentos.push({tipo:"texto",valor:limite});
    }
    if (carta.detalle) contenido.detalle = sustituirVariables(carta.detalle,nombres);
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
        : formatoCastigo(tipo_castigo,Number(nombres.get("{cantidad_castigo}")));
      if (carta.juego === "naipes") contenido.limiteBote = nivel.max;
      contenido.protagonistas = [nombres.get("{J1}"),nombres.get("{J2}")];
    }
    if (carta.pista) contenido.pista = sustituirVariables(carta.pista,nombres).texto;
    registrarEfecto(carta,nombres,contenido);
    const pantalla = {
      id:carta.id, tipo:"normal", intensidad:nivel.id, humor, hot:carta.hot, categorias:[...carta.categorias],
      categoriaPrincipal, familia:carta.familia, etiqueta:categoria.nombre,
      subcategoria:["tabu","mimica"].includes(categoriaPrincipal) ? categoriaPrincipal :
        casino.has(carta.juego) ? "casino" : carta.policia ? "policia" : carta.juego ?? carta.familia,
      policia,
      color:categoria.color, ...contenido, turno, efectosVisibles:efectosVisibles()
    };
    // Si coincide con el brindis fijo, enseñar primero el giro sin perder el brindis.
    if (vencido) return {...pantallaCierre(vencido), resultados:[pantalla,...resultados]};
    return {...pantalla,resultados};
  }
  return Object.freeze({iniciar,siguienteCarta,finalizar});
}
