// Funciona tanto en la página como en el service worker.
// Respeta textos entre comillas, incluidos enlaces, barras y comillas escapadas.
globalThis.leerJSONC = function(fuente) {
  const json = fuente.replace(/^\uFEFF/,"")
    .replace(/"(?:\\.|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,
      parte => parte.startsWith('"') ? parte : parte.replace(/[^\r\n]/g," "))
    .replace(/"(?:\\.|[^"\\])*"|,(?=\s*[\]}])/g, parte => parte === "," ? "" : parte);
  return JSON.parse(json);
};

globalThis.leerCartas = function leerCartas(fuente, inspeccionar) {
  const datos = typeof fuente==="string" ? leerJSONC(fuente) : fuente;
  if (!datos?.categorias || typeof datos.categorias !== "object" || Array.isArray(datos.categorias) ||
      !Array.isArray(datos.cartas) || !datos.cartas.length) {
    throw new Error("Faltan cartas o categorías.");
  }
  const nivelValido = (n,max) => Number.isInteger(n) && n >= 0 && n <= max;
  const texto = valor => typeof valor === "string" && valor.trim().length > 0;
  const rondas = n => Number.isSafeInteger(n) && n > 0;
  const duracionValida = d => rondas(d) ||
    (Array.isArray(d) && d.length === 2 && d.every(rondas) && d[0] <= d[1]);
  const juegos = new Set(["reflejos","precision","cronometro","penaltis","bomba","mision","ruleta","dados","moneda","naipes","maldita",
    "dadoGrupo","egoista","sacrificio","traidor"]);
  const reservados = new Set(["record_partida","manos_grupo","castigo","cantidad_castigo","tipo_castigo","tipo_castigo_plural","castigo_bajo","castigo_medio","tope_numerico","castigo_maximo"]);
  const perfilValido = perfil => perfil === undefined || ["acumulativo","bajo","normal","alto"].includes(perfil);
  for (const [id,categoria] of Object.entries(datos.categorias)) {
    if (!categoria || typeof categoria !== "object") throw new Error("Categoría incorrecta: " + id);
    if (!perfilValido(categoria.perfilCastigo)) throw new Error("Revisa el perfil de castigo de " + id);
    if (categoria.peso !== undefined && (!Number.isFinite(categoria.peso) || categoria.peso <= 0)) {
      throw new Error("Revisa el peso de " + id);
    }
    if (!texto(categoria.nombre) || !texto(categoria.color)) {
      throw new Error("Falta el nombre o color de " + id);
    }
  }
  for (const [id,grupos] of Object.entries(datos.variables || {})) {
    if (!/^[a-z][a-z_0-9]*$/.test(id) || !grupos || typeof grupos !== "object" || Array.isArray(grupos) ||
        !nivelValido(grupos.hot ?? 0,1)) {
      throw new Error("Revisa la lista " + id);
    }
    const vistos = new Set();
    for (const [nivel,valores] of Object.entries(grupos)) {
      if (nivel === "hot") continue;
      if (!/^[0-3]$/.test(nivel) || !Array.isArray(valores)) throw new Error("Revisa el nivel de " + id);
      for (const valor of valores) {
        if (typeof valor !== "string" || !valor.trim() || vistos.has(valor.trim())) {
          throw new Error("Valor vacío o repetido en " + id);
        }
        vistos.add(valor.trim());
      }
    }
  }
  // El informe de desarrollo recibe los mismos marcadores que se validan en la PWA.
  const requierePista = c => c.actuacion || ["tabu","lectura_labios","quien_soy"].includes(c.categorias[0]);
  function revisarTexto(carta, principal) {
    const listas = new Map(), personas = new Set(), vistos = new Set();
    // Texto y detalle se ven juntos. Cada giro se juega en una pantalla independiente.
    const propio = requierePista(carta) || carta.juego==="bomba";
    const contar = campo => (campo?.match(/\{timer:/g) ?? []).length;
    if (contar(carta.pista) || contar(principal)+contar(carta.detalle) > (propio ? 0 : 1) ||
        [carta.textoFin,...(carta.giros ?? [])].some(t=>contar(t)>1)) {
      throw new Error("Usa solo un temporizador por pantalla y ninguno en la pista de " + carta.id);
    }
    for (const campo of [principal,carta.detalle,carta.pista,carta.textoFin,...(carta.giros ?? [])]) {
      if (!campo) continue;
      for (const token of campo.match(/\{[^{}\r\n]*\}/g) ?? []) {
        if (vistos.has(token)) continue;
        vistos.add(token);
        const id = token.slice(1,-1);
        if (reservados.has(id)) continue;
        if (/^timer:[1-9]\d{0,2}$/.test(id)) continue;
        if (/^J[1-4]$/.test(id)) {
          personas.add(id);
          continue;
        }
        const existe = clave => Object.prototype.hasOwnProperty.call(datos.variables ?? {},clave);
        const clave = existe(id) ? id : id.replace(/[1-9]\d*$/,"");
        if (!existe(clave)) throw new Error(carta.id + " contiene un marcador desconocido: " + token);
        const nombre = "{" + clave + "}";
        listas.set(nombre,(listas.get(nombre) ?? 0) + 1);
      }
      if (/[{}]/.test(campo.replace(/\{[^{}\r\n]*\}/g,""))) {
        throw new Error("Llaves incorrectas en " + carta.id);
      }
    }
    if (personas.size > (carta.minJugadores ?? 2)) throw new Error("Revisa minJugadores en " + carta.id);
    inspeccionar?.(carta,listas);
  }
  const ids = new Set();
  for (const c of datos.cartas) {
    if (!c?.id || ids.has(c.id) || typeof c.texto !== "string" || !c.texto.trim() ||
        !Array.isArray(c.categorias) || !c.categorias.length ||
        c.categorias.some(k => !Object.prototype.hasOwnProperty.call(datos.categorias,k)) ||
        !nivelValido(c.humor,3) || !nivelValido(c.hot,1) || !perfilValido(c.perfilCastigo) ||
        (c.afectados !== undefined && (c.categorias[0] !== "virus" || c.juego === "mision" ||
          c.afectados !== 2 || !c.texto.includes("{J1}") || !c.texto.includes("{J2}"))) ||
        (c.textoSoloReglas !== undefined && (c.categorias[0] !== "regla_global" ||
          typeof c.textoSoloReglas !== "string" || !c.textoSoloReglas.trim())) ||
        (c.soloImpares !== undefined && typeof c.soloImpares !== "boolean") ||
        (c.minJugadores !== undefined && (!Number.isInteger(c.minJugadores) || c.minJugadores < 2)) ||
        (c.maxJugadores !== undefined && (!Number.isInteger(c.maxJugadores) || c.maxJugadores < (c.minJugadores ?? 2))) ||
        (c.pista !== undefined && (typeof c.pista !== "string" || !c.pista.trim())) ||
        (c.detalle !== undefined && (typeof c.detalle !== "string" || !c.detalle.trim())) ||
        (c.actuacion !== undefined && (!["individual","pareja"].includes(c.actuacion) || c.categorias[0] !== "mimica")) ||
        (requierePista(c) && !c.pista) ||
        (c.textoFin !== undefined && typeof c.textoFin !== "string")) {
      throw new Error("Carta incorrecta o repetida: " + c?.id);
    }
    // El historial y las revisiones usan los identificadores anteriores a la separación.
    const prefijo = ["bomba","casino","traicion"].includes(c.categorias[0]) &&
      /^especial_\d{3}$/.test(c.id) ? "especial" : c.categorias[0];
    if (typeof c.id !== "string" || !c.id.startsWith(prefijo+"_") ||
        !/^(?!000$)\d{3}$/.test(c.id.slice(prefijo.length+1))) {
      throw new Error("Identificador incorrecto: " + c.id);
    }
    if (c.categorias[0]==="dilema") {
      const lineas = c.texto.split("\n");
      if (!["prefieres","conoces","precio","mente_colectiva"].includes(c.familia) ||
          lineas.length!==3 || !lineas.every(texto) || !texto(c.detalle)) {
        throw new Error("Revisa la familia, la pregunta, las dos alternativas y el detalle de "+c.id);
      }
    }
    // Los índices corresponden a J1…J4, incluso cuando aparecen en el detalle.
    for (const [rol,indices] of Object.entries(c.papeles ?? {})) {
      if (!["actor","discurso","romance","acusado","autoridad","objetivo","hater","rivales"].includes(rol) ||
          typeof indices!=="string" || !/^[1-4]+$/.test(indices) || new Set(indices).size!==indices.length ||
          [...indices].some(i=>!(c.texto+(c.detalle??"")).includes("{J"+i+"}"))) {
        throw new Error("Papel incorrecto en "+c.id+": "+rol);
      }
    }
    if (c.juego !== undefined && !juegos.has(c.juego)) throw new Error("Juego desconocido en " + c.id);
    if (c.duracion !== undefined || c.textoFin !== undefined) {
      if (!duracionValida(c.duracion) || !texto(c.textoFin)) {
        throw new Error("Revisa duracion y textoFin en " + c.id);
      }
    }
    if (c.giros !== undefined && (!c.textoFin || !Array.isArray(c.giros) || !c.giros.length ||
        c.giros.some(g=>!texto(g) || (c.eleccion && !g.includes("{J2}"))))) {
      throw new Error("Revisa los giros en " + c.id);
    }
    if (c.juegoFin !== undefined && (c.juegoFin !== "confianza" || !c.eleccion || c.juego)) {
      throw new Error("Revisa el juego final en " + c.id);
    }
    if (c.soloGestos !== undefined && (typeof c.soloGestos !== "boolean" || !c.actuacion)) {
      throw new Error("Revisa soloGestos en " + c.id);
    }
    if (c.eleccion !== undefined && (!texto(c.eleccion) || !c.texto.includes("{J1}") ||
        !c.textoFin?.includes("{J2}") || c.texto.includes("{J2}"))) {
      throw new Error("Revisa la elección en " + c.id);
    }
    if (c.juego === "mision" && (c.categorias[0] !== "virus" || !c.pista || !c.textoFin ||
        !c.texto.includes("{J1}") || !c.textoFin.includes("{J1}"))) {
      throw new Error("Revisa la misión en " + c.id);
    }
    revisarTexto(c,c.texto);
    if (c.textoSoloReglas) revisarTexto(c,c.textoSoloReglas);
    ids.add(c.id);
  }
  const familias = new Set(["bebida","musica","convivencia","lenguaje","comportamiento","autoridad","castigos"]);
  for (const c of datos.cartas) {
    if (c.categorias[0] !== "regla_global") continue;
    if (!familias.has(c.familia) || !texto(c.titulo) || ![1,2,3].includes(c.carga) ||
        (c.incompatibles !== undefined && (!Array.isArray(c.incompatibles) ||
          c.incompatibles.some(id=>id===c.id || !ids.has(id))))) {
      throw new Error("Revisa la familia, carga o incompatibilidades de " + c.id);
    }
  }
  return datos;
};

// Cada mercado tiene todas las variantes principales y solo sus packs autorizados.
globalThis.catalogoRegional = function(catalogo,ficha) {
  const ids=ficha.extensiones;
  if (!Array.isArray(ids) || new Set(ids).size!==ids.length ||
      ids.some(id=>catalogo[id]?.grupo!=="packs")) throw Error("Extensiones regionales incorrectas");
  return Object.entries(catalogo).filter(([id,m])=>m.grupo!=="packs" || ids.includes(id));
};

// La aplicación, Admin, el instalador offline y los scripts comparten el ensamblado.
globalThis.cargarRegion = async function(leer,region,inspeccionar) {
  const regiones=await leer("regiones.json");
  region ??= regiones.predeterminada;
  if (!Object.hasOwn(regiones.regiones,region)) throw new Error("Región desconocida "+region);
  const local=(ruta,hash)=>leer(region+"/"+ruta,hash);
  const [catalogo,indice]=await Promise.all([
    leer("catalogo.json"),local("manifest.json")
  ]);
  if (indice.region!==region) throw new Error("Manifiesto regional incorrecto");
  const ficha=regiones.regiones[region];
  const activos=catalogoRegional(catalogo,ficha);
  if (activos.length!==Object.keys(indice.mazos).length || activos.some(([id])=>!Object.hasOwn(indice.mazos,id)))
    throw Error("Catálogo incompleto o extensión no autorizada en "+region);
  const cargarMazo=async ([id])=>{
    const {archivo,sha256,comun}=indice.mazos[id];
    if (!Object.hasOwn(catalogo,id) || archivo!==catalogo[id].grupo+"/"+id+".jsonc")
      throw new Error("Ruta de mazo incorrecta "+id);
    const mazo=await local(archivo,sha256);
    if (comun) {
      const base=await leer("comun/"+ficha.idioma+"/"+archivo,comun);
      if (base.id!==id || !Array.isArray(base.cartas)) throw Error("Base común incorrecta "+id);
      const excluir=new Set(mazo.excluir??[]);
      const propias=new Set(mazo.cartas.map(c=>c.id));
      const ids=new Set(base.cartas.map(c=>c.id));
      if (ids.size!==base.cartas.length || [...excluir].some(k=>!ids.has(k) || propias.has(k)))
        throw Error("Revisa identificadores comunes y exclusiones de "+id);
      const comunes=base.cartas.filter(c=>!propias.has(c.id) && !excluir.has(c.id));
      mazo.cartas=[...comunes,...mazo.cartas];
      mazo.variables={...base.variables,...mazo.variables};
      mazo.comunes=comunes.length;
    } else if (mazo.excluir?.length) throw Error("Falta base común para "+id);
    if (mazo.id!==id || !mazo.cartas?.length) throw new Error("Mazo incorrecto "+archivo);
    return mazo;
  };
  const [{variables},mazos]=await Promise.all([
    local("variables.jsonc",indice.variables),
    Promise.all(activos.map(cargarMazo))
  ]);
  const categorias={},cartas=[];
  for (const {id,...mazo} of mazos) {
    const {grupo,orden,posicion,iconos,...config}=catalogo[id];
    categorias[id]={...config,nombre:mazo.nombre,
      ...(mazo.descripcion && {descripcion:mazo.descripcion}),
      ...(mazo.ejemplo && {ejemplo:mazo.ejemplo}),
      ...(mazo.comunes===undefined?{}:{comunes:mazo.comunes})};
    for (const [clave,valores] of Object.entries(mazo.variables??{})) {
      if (Object.hasOwn(variables,clave)) throw new Error("Lista repetida "+clave+" en "+id);
      variables[clave]=valores;
    }
  }
  mazos.sort((a,b)=>catalogo[a.id].orden-catalogo[b.id].orden);
  for (const mazo of mazos) for (const carta of mazo.cartas) {
    if (carta.categorias===undefined) carta.categorias=[mazo.id];
    if (carta.categorias?.[0]!==mazo.id) throw new Error("Mazo incorrecto para "+carta.id);
    cartas.push(carta);
  }
  return leerCartas({categorias,variables,cartas},inspeccionar);
};
