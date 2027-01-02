// El historial del dispositivo solo contiene identificadores del catálogo y
// contadores. Los jugadores, los castigos y los textos resueltos no se guardan.
import { claveLocal } from "../entorno.js";
import { claveRegional } from "../region.js";
export const CLAVE_HISTORIAL = claveRegional(claveLocal("flipp_historial_v1"));

export const historialLocal = {
  leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE_HISTORIAL)); }
    catch { return null; }
  },
  guardar(datos) {
    try { localStorage.setItem(CLAVE_HISTORIAL,JSON.stringify(datos)); return true; }
    catch { return false; }
  },
  borrar() {
    try { localStorage.removeItem(CLAVE_HISTORIAL); return true; }
    catch { return false; }
  }
};

const natural = n => Number.isSafeInteger(n) && n >= 0;
const normalizar = s => s.trim().normalize("NFC").toLowerCase();

export function crearMemoria(datos,archivo) {
  const claves = new Map();
  for (const grupos of Object.values(datos.variables ?? {})) {
    for (const lista of Object.values(grupos)) {
      if (Array.isArray(lista)) for (const valor of lista) claves.set(valor,normalizar(valor));
    }
  }
  const ids = new Set(datos.cartas.map(c=>c.id)), vocabulario = new Set(claves.values());
  let reloj, partida, cartas, palabras, combinaciones, vistas, saldos, recientes, guardado;

  function cargar(h) {
    reloj = natural(h?.reloj) ? h.reloj : 0;
    partida = natural(h?.partida) ? h.partida : 0;
    // [apariciones, turno global, partida de la última aparición]
    const registros = (filas,validas) => new Map(Array.isArray(filas) ? filas.filter(f =>
      Array.isArray(f) && validas.has(f[0]) && Array.isArray(f[1]) && f[1].length===3 &&
      f[1].every(natural) && f[1][1]<=reloj && f[1][2]<=partida) : []);
    cartas = registros(h?.cartas,ids);
    palabras = registros(h?.palabras,vocabulario);
    combinaciones = new Map(Array.isArray(h?.combinaciones) ? h.combinaciones.slice(-60).filter(f =>
      Array.isArray(f) && typeof f[0]==="string" && natural(f[1]) && f[1]<=reloj) : []);
  }
  cargar(archivo?.leer());
  guardado = !!archivo;

  function iniciar(estado) {
    if (estado?.historial) cargar(estado.historial);
    if (!estado) partida++;
    vistas = new Map(estado?.vistas);
    saldos = new Map(estado?.saldos);
    recientes = new Map(estado?.recientes);
  }

  function historial() {
    return {reloj,partida,cartas:[...cartas],palabras:[...palabras],combinaciones:[...combinaciones]};
  }

  function exportar() {
    return {vistas:[...vistas],saldos:[...saldos],recientes:[...recientes],
      ...(!guardado ? {historial:historial()} : {})};
  }

  function borrar() {
    const ok = !archivo || archivo.borrar();
    if (ok) cargar(null);
    return ok;
  }

  const clave = valor => claves.get(valor) ?? normalizar(valor);
  const firma = valores => JSON.stringify(valores.map(clave).sort());
  const distancia = registro => registro ? reloj+1-registro[1] : Infinity;
  const edad = id => distancia(cartas.get(id));
  const edadPalabra = valor => distancia(palabras.get(clave(valor)));
  const usos = id => vistas.get(id) ?? 0;
  function coste(registro) {
    if (!registro) return 0;
    return 1 + registro[0] + Math.max(0,5-(partida-registro[2])) + 40/distancia(registro);
  }

  function registrar(carta,valores) {
    reloj++;
    const anotar = (mapa,id) => mapa.set(id,[(mapa.get(id)?.[0] ?? 0)+1,reloj,partida]);
    anotar(cartas,carta.id);
    vistas.set(carta.id,usos(carta.id)+1);
    for (const id of new Set(valores.map(clave))) anotar(palabras,id);
    if (valores.length>1) combinaciones.set(firma(valores),reloj);
    for (const [id,t] of combinaciones) if (reloj-t>=60) combinaciones.delete(id);
    if (carta.familia) recientes.set("familia/"+carta.familia,reloj);
    if (archivo) guardado = archivo.guardar(historial());
  }

  // Corregir de forma gradual los desvíos del sorteo. Acotar el saldo evita
  // acumular una racha pendiente si un nivel tiene muy pocas cartas.
  function repartir(opciones,grupo,separacion=0) {
    const total = opciones.reduce((s,o)=>s+o.peso,0);
    let suma = 0;
    for (const o of opciones) {
      const id = grupo+"/"+o.id;
      const saldo = saldos.get(id) ?? 0;
      saldos.set(id,Math.min(3,saldo+o.peso/total));
      const reciente = reloj+1-(recientes.get(id) ?? -Infinity) <= separacion;
      suma += o.azar = o.factor * o.peso * Math.exp(saldo) * (reciente ? .12 : 1);
    }
    // Una proyección puede asignar peso cero a las únicas opciones nuevas.
    if (!suma) for (const o of opciones) suma += o.azar = o.factor;
    let r = Math.random()*suma;
    const elegida = opciones.find(o=>(r-=o.azar)<0) ?? opciones.findLast(o=>o.azar>0);
    const id = grupo+"/"+elegida.id;
    saldos.set(id,Math.max(-3,saldos.get(id)-1));
    if (separacion) recientes.set(id,reloj+1);
    return elegida.valor;
  }

  function importar(usadas,anterior) {
    for (const id of [...usadas,anterior]) if (ids.has(id)) vistas.set(id,1);
  }

  return {iniciar,importar,exportar,borrar,registrar,repartir,clave,edad,edadPalabra,usos,
    costeCarta:id=>coste(cartas.get(id)),costePalabra:v=>coste(palabras.get(clave(v))),
    combinacionReciente:valores=>reloj+1-combinaciones.get(firma(valores))<=60,
    familiaReciente:f=>reloj+1-recientes.get("familia/"+f)<=5};
}
