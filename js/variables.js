// Evaluar las listas antes de comprometer el nivel de una plantilla.
// Las plantillas que comparten lista también comparten el cálculo de ese turno.
export function crearVariables(listas,memoria) {
  const libres = new Map();
  function frescas(lista) {
    if (!libres.has(lista)) libres.set(lista,lista.filter(v=>memoria.edadPalabra(v)>25).length);
    return libres.get(lista);
  }

  function viable({carta,humor,elevan,cantidades}) {
    for (const [clave,n] of cantidades) {
      if (frescas(listas.get(clave).niveles[humor].acumuladas)<n) return false;
    }
    return humor===carta.humor || elevan.some(k=>frescas(listas.get(k).niveles[humor].propias));
  }

  function generar({carta,humor,elevan},campos) {
    libres.clear();
    if (!campos.length) return new Map();
    const nivel = k=>listas.get(k).niveles[humor];
    let forzar;
    if (humor>carta.humor) {
      let mejor = -Infinity;
      for (const k of elevan) {
        const lista = nivel(k).propias;
        const nuevas = frescas(lista);
        const puntuacion = nuevas ? nuevas + Math.random() :
          -Math.min(...lista.map(v=>memoria.costePalabra(v))) + Math.random();
        if (puntuacion>mejor) { mejor=puntuacion; forzar=k; }
      }
    }
    // Reservar primero el valor que justifica el nivel, aunque su marcador
    // esté al final del texto. No repetir valores entre listas solapadas.
    const obligatorio = campos.find(c=>c.clave===forzar);
    const orden = obligatorio ? [obligatorio,...campos.filter(c=>c!==obligatorio)] : campos;
    const valores = new Map(), usados = new Set(), porLista = new Map();
    for (const campo of orden) {
      const {token,clave} = campo;
      const {acumuladas,propias} = nivel(clave);
      const opciones = campo===obligatorio ? propias : acumuladas;
      if (!porLista.has(clave)) porLista.set(clave,new Set());
      const asignados = porLista.get(clave);
      let mejor = Infinity, elegido;
      for (const valor of opciones) {
        if (asignados.has(valor)) continue;
        const edad = memoria.edadPalabra(valor);
        let coste = memoria.costePalabra(valor) + Math.random();
        if (edad<=25) coste += 100 + (26-edad)*2;
        if (usados.has(memoria.clave(valor))) coste += 10000;
        if (campo!==obligatorio && propias.length<=2 && propias.includes(valor) && humor>=3) coste += .8;
        if (valores.size && valores.size===orden.length-1 &&
            memoria.combinacionReciente([...valores.values(),valor])) coste += 30;
        if (coste<mejor) { mejor=coste; elegido=valor; }
      }
      asignados.add(elegido);
      usados.add(memoria.clave(elegido));
      valores.set(token,elegido);
    }
    libres.clear();
    return valores;
  }
  return {viable,generar};
}
