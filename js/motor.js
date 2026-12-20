import { nivelCastigo, unidadCastigo, formatoCastigo } from "./castigos.js";

// 02. Motor local. No depende del DOM ni del almacenamiento.
// ================================================================
export function crearMotor(DATA) {
  const casino = new Set(["ruleta","dados","moneda","naipes","dadoSolo","dadoGrupo"]);
  const tipo_castigo = DATA.variables?.tipo_castigo?.[0] ?? "castigo";
  const probabilidadHardcoreEnFuerte = 0.01;
  let nivel, mazoExtra;
  // Las cartas de turno fijo salen una sola vez, incluso con su categoría desactivada.
  const fijas = new Map(DATA.cartas.filter(c => c.turnoFijo).map(c => [c.turnoFijo,c]));
  let jugadores, mazos, efectosActivos, turno, policia, decidir;
  function finalizar() {
    policia = decidir = null;
    jugadores = [];
    mazos = [];
    mazoExtra = null;
    efectosActivos = [];
    turno = 0;
  }
  finalizar();

  function iniciar(configuracion) {
    finalizar();
    jugadores = [...configuracion.jugadores];
    if (jugadores.length < 2) throw new Error("Se necesitan al menos dos jugadores.");
    nivel = nivelCastigo(configuracion.cantidad_castigo);
    const activas = Object.keys(DATA.categorias).filter(id => {
      if (id === "castigo_maximo") return nivel.id === "fuerte" || nivel.id === "hardcore";
      const cat = DATA.categorias[id];
      return !cat.multijugador && (cat.siempreActiva || configuracion.categorias.includes(cat.activarCon ?? id));
    });
    // La primera categoría decide el mazo. Las demás son requisitos.
    const grupos = new Map(activas.map(id => [id, []]));
    for (const carta of DATA.cartas) {
      if (carta.turnoFijo) continue;
      if (!carta.categorias.length || !carta.categorias.every(c => grupos.has(c))) continue;
      if (tieneValores(carta)) grupos.get(carta.categorias[0]).push(carta);
    }
    for (const [id,cartas] of grupos) {
      const desdeTurno = DATA.categorias[id].desdeTurno ?? 1;
      if (!cartas.length) continue;
      // Primero se sortea la categoría. Cada variante conserva su propia baraja.
      const variantes = new Map();
      for (const carta of cartas) {
        const tipo = casino.has(carta.juego) ? "casino" :
          ["bomba","mision"].includes(carta.juego) ? carta.juego : "normal";
        const pesos = id === "especial" ? {normal:45,bomba:30,casino:25} : {normal:80,mision:20};
        if (!variantes.has(tipo)) variantes.set(tipo,{tipo,peso:pesos[tipo] || 1,cartas:[],pendientes:[],ultima:null});
        variantes.get(tipo).cartas.push(carta);
      }
      const mazo = {id,desdeTurno,variantes:[...variantes.values()]};
      if (id === "castigo_maximo") mazoExtra = mazo;
      else mazos.push(mazo);
    }
    if (!mazos.some(m => m.desdeTurno <= 1)) throw new Error("Selecciona al menos una categoría con cartas disponibles.");
    // En Hardcore el mazo participa en el sorteo con su peso original.
    if (nivel.id === "hardcore" && mazoExtra) mazos.push(mazoExtra);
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

  // Intercalar las cartas de una misma dinámica sin cambiar cuántas salen.
  function prepararMazo(mazo) {
    const cartas = barajar(mazo.cartas);
    const familia = cartas.find(c => c.familia)?.familia;
    if (familia) {
      let similares = cartas.filter(c => c.familia === familia);
      const otras = cartas.filter(c => c.familia !== familia);
      // Si faltan rivales o jurado, puede haber más preguntas de Sincronizados
      // que duelos clásicos. Rotarlas sin descartar las que no han salido.
      if (otras.length && similares.length > otras.length) {
        mazo.reserva ??= [];
        if (mazo.reserva.length < otras.length) {
          mazo.reserva.push(...similares.filter(c => !mazo.reserva.includes(c)));
        }
        similares = mazo.reserva.splice(0,otras.length);
        cartas.length = similares.length + otras.length;
      }
      const paso = similares.length;
      let acumulado = mazo.ultima?.familia === familia ? 0 : entero(0,cartas.length-1);
      for (let i = cartas.length-1; i >= 0; i--) {
        acumulado += paso;
        if (acumulado >= cartas.length) {
          cartas[i] = similares.pop();
          acumulado -= cartas.length;
        } else cartas[i] = otras.pop();
      }
    }
    const fin = cartas.length - 1;
    if (fin > 0 && cartas[fin] === mazo.ultima) {
      const pareja = cartas.findIndex((c,i) => i < fin && c.familia === mazo.ultima.familia);
      const i = pareja < 0 ? 0 : pareja;
      [cartas[i],cartas[fin]] = [cartas[fin],cartas[i]];
    }
    return cartas;
  }

  function extraerCarta() {
    // En Fuerte la probabilidad es fija, independientemente de las categorías activas.
    const disponibles = mazos.filter(m => turno >= m.desdeTurno);
    const especialFuerte = nivel.id === "fuerte" && mazoExtra && turno >= mazoExtra.desdeTurno
      && Math.random() < probabilidadHardcoreEnFuerte;
    const grupo = especialFuerte ? mazoExtra : disponibles[entero(0,disponibles.length - 1)];
    const opciones = grupo.variantes.filter(v => v.tipo !== "mision" ||
      !efectosActivos.some(e => e.juego === "mision"));
    let azar = entero(1,opciones.reduce((s,v) => s + v.peso,0));
    const mazo = opciones.find(v => (azar -= v.peso) <= 0);
    if (!mazo.pendientes.length) mazo.pendientes = prepararMazo(mazo);
    // Al volver a barajar, aplazar los efectos que todavía siguen activos.
    const pendientes = mazo.pendientes;
    const libre = carta => !efectosActivos.some(e => e.id === carta.id);
    let i = pendientes.length - 1;
    while (i > 0 && !libre(pendientes[i])) i--;
    mazo.ultima = pendientes.splice(i,1)[0];
    return mazo.ultima;
  }

  // Solo se reconocen marcadores completos. Los valores no se vuelven a interpretar.
  const patron = /(\{[^{}\r\n]+\})/g;
  const participante = /^\{J[1-4]\}$/;
  const castigos = new Set(["{cantidad_castigo}","{tipo_castigo}","{tipo_castigo_plural}","{castigo_maximo}"]);
  const listas = new Map(Object.entries(DATA.variables || {}).map(([id,lista]) =>
    ["{" + id + "}", [...new Set(lista.map(s => s.trim()).filter(Boolean))]]
  ));

  function marcadores(carta) {
    return new Set([carta.texto, carta.textoFin || "", carta.pista || ""].flatMap(t => t.match(patron) || []));
  }

  const soloHot = new Set(["{postura}", "{fetiche}", "{juguete}"]);

  // Las claves literales tienen prioridad sobre los índices de una lista.
  function claveLista(token) {
    return listas.has(token) ? token : token.replace(/[1-9]\d*}$/, "}");
  }

  function tieneValores(carta) {
    if (jugadores.length < (carta.minJugadores ?? 2)) return false;
    const cantidades = new Map();
    for (const token of marcadores(carta)) {
      if (participante.test(token) || castigos.has(token)) continue;
      const clave = claveLista(token);
      if ((clave.endsWith("_hot}") || soloHot.has(clave)) && !carta.categorias.includes("hot")) return false;
      const cantidad = (cantidades.get(clave) || 0) + 1;
      if (cantidad > (listas.get(clave)?.length || 0)) return false;
      cantidades.set(clave,cantidad);
    }
    return true;
  }

  function asignarVariables(carta) {
    // Un único sorteo para todas las alternativas, pistas y cierres de la carta.
    const cantidad = entero(nivel.min,nivel.max);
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
        if (!disponibles.has(clave)) disponibles.set(clave,[...listas.get(clave)]);
        const lista = disponibles.get(clave);
        valores.set(token,lista.splice(entero(0,lista.length-1),1)[0]);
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

  function pantallaCierre(efecto) {
    const categoriaPrincipal = efecto.categorias[0];
    return {
      id:efecto.id + "_fin_" + turno, tipo:"cierre", categorias:[...efecto.categorias],
      categoriaPrincipal, etiqueta:efecto.etiquetaFin, color:DATA.categorias[categoriaPrincipal].color,
      ...efecto.revelar(), juego:efecto.juego, penalizacion:efecto.penalizacion, turno, policia, efectosActivos:efectosActivos.length
    };
  }

  function siguienteCarta(indice) {
    if (!mazos.length) throw new Error("No hay partida en curso.");
    decidir?.(indice);
    decidir = null;
    turno++;
    const fija = fijas.get(turno);
    const pendientes = avanzarEfectos();
    // Los resultados simultáneos se leen por separado sin consumir turnos.
    const vencido = !fija || pendientes[0]?.inmediato ? pendientes.shift() : null;
    const resultados = pendientes.map(pantallaCierre);
    if (!fija && vencido) return {...pantallaCierre(vencido), resultados};
    const carta = fija || extraerCarta();
    const categoriaPrincipal = carta.categorias[0];
    const categoria = DATA.categorias[categoriaPrincipal];
    const nombres = asignarVariables(carta);
    if (carta.policia) policia = nombres.get("{J1}");
    const contenido = sustituirVariables(carta.texto,nombres);
    if (carta.juego) {
      contenido.juego = carta.juego;
      contenido.tipo_castigo = tipo_castigo;
      contenido.penalizacion = ["ruleta","dados","mision"].includes(carta.juego)
        ? formatoCastigo(tipo_castigo,Number(nombres.get("{cantidad_castigo}")))
        : nombres.get("{castigo_maximo}");
      contenido.protagonistas = [nombres.get("{J1}"),nombres.get("{J2}")];
    }
    if (carta.pista) contenido.pista = sustituirVariables(carta.pista,nombres).texto;
    registrarEfecto(carta,nombres,contenido);
    const pantalla = {
      id:carta.id, tipo:"normal", categorias:[...carta.categorias],
      categoriaPrincipal, etiqueta:carta.policia ? "Especial · Policía" : categoria.nombre,
      policia,
      color:categoria.color, ...contenido, turno, efectosActivos:efectosActivos.length
    };
    // Si coincide con el brindis fijo, enseñar primero el giro sin perder el brindis.
    if (vencido) return {...pantallaCierre(vencido), resultados:[pantalla,...resultados]};
    return {...pantalla,resultados};
  }
  return Object.freeze({iniciar,siguienteCarta,finalizar});
}
