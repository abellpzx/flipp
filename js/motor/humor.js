import { msg } from "../../locales/index.js";
// Pesos de Básica a Sin filtro. Las cartas neutras se sortean por separado.
export const nivelesHumor = [
  {id:"basica", nombre:msg.basica, icono:"😇", pesos:[100]},
  {id:"gamberra", nombre:msg.gamberra, icono:"😏", pesos:[30,70]},
  {id:"sin_filtro", nombre:msg.sinFiltro, icono:"😈", pesos:[10,20,70]}
];

export const nivelesHot = [
  {id:0, nombre:msg.normal, pesos:[100]},
  {id:1, nombre:msg.picante2, pesos:[60,40]}
];

// Preferencias antiguas usaban cadenas y las cartas de Muy Hot guardaban un 2.
export function normalizarPicante(valor) {
  return Number(valor===1 || valor===2 || valor==="hot" || valor==="muy_hot");
}

// Proyección sobre las celdas viables. Se minimiza la suma de los errores
// marginales al cuadrado, con igual importancia para Humor y Hot.
// El producto normalizado inicial determina el reparto entre soluciones
// equivalentes. Con Hot 0 se conserva el reparto proporcional original.
export function pesosCombinados(celdas,humor,hot) {
  const inicial = celdas.map(c => humor[c.humor-1] * hot[c.hot]);
  const total = inicial.reduce((s,p) => s+p,0);
  if (hot.length === 1 || total === 10000) return inicial;

  let pesos = inicial.map(p => p/total);
  const paso = 1/(humor.length+hot.length);
  for (let iteracion=0; iteracion<1024; iteracion++) {
    const filas = humor.map(p => -p/100);
    const columnas = hot.map(p => -p/100);
    celdas.forEach(({humor:h,hot:z},i) => {
      filas[h-1] += pesos[i];
      columnas[z] += pesos[i];
    });
    const candidatos = celdas.map(({humor:h,hot:z},i) =>
      pesos[i]-paso*(filas[h-1]+columnas[z]));
    // Proyección sobre probabilidades no negativas que suman uno.
    const orden = [...candidatos].sort((a,b) => b-a);
    let suma = 0, umbral = 0;
    for (const [i,p] of orden.entries()) {
      suma += p;
      const corte = (suma-1)/(i+1);
      if (p <= corte) break;
      umbral = corte;
    }
    const siguientes = candidatos.map(p => Math.max(0,p-umbral));
    if (siguientes.every((p,i) => Math.abs(p-pesos[i]) < 1e-12)) return siguientes;
    pesos = siguientes;
  }
  return pesos;
}

export const normalizarHumor = valor => valor===4 ? 3 : valor;

export function nivelHumor(id) {
  const clave = id === "negro" || id === "cancelable" ? "sin_filtro" : id;
  return nivelesHumor.find(n => n.id === clave) ?? nivelesHumor[1];
}

// Para cada nivel, guardar las opciones acumuladas y las que alcanzan ese nivel.
// Las listas se comparten entre cartas y nunca se modifican durante el sorteo.
export function prepararListas(variables, limite) {
  const listas = new Map();
  for (const [id,grupos] of Object.entries(variables)) {
    const niveles = [];
    let acumuladas = [];
    for (let h=0; h<=limite; h++) {
      const propias = grupos[h] ?? [];
      if (propias.length) acumuladas = acumuladas.concat(propias);
      niveles.push({propias,acumuladas});
    }
    listas.set("{" + id + "}",{hot:grupos.hot ?? 0,niveles});
  }
  return listas;
}

// Una carta de nivel 1 con un lugar de nivel 3 se sortea como nivel 3.
// Para subir de nivel debe existir al menos un valor que justifique el salto.
export function opcionesHumor(carta, cantidades, listas, limite) {
  const opciones = [];
  for (let h=carta.humor; h<=limite; h++) {
    const elevan = [];
    let viable = true;
    for (const [clave,cantidad] of cantidades) {
      const lista = listas.get(clave);
      if (!lista || lista.hot > carta.hot || lista.niveles[h].acumuladas.length < cantidad) {
        viable = false;
        break;
      }
      if (lista.niveles[h].propias.length) elevan.push(clave);
    }
    if (viable && (h === carta.humor || elevan.length)) opciones.push({carta,humor:h,hot:carta.hot,elevan});
    if (carta.humor === 0) break;
  }
  return opciones;
}
