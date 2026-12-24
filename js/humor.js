// Pesos de Básica a Cancelable. Las cartas neutras se sortean por separado.
export const nivelesHumor = [
  {id:"basica", nombre:"Básica", icono:"😇", pesos:[100]},
  {id:"gamberra", nombre:"Gamberra", icono:"😏", pesos:[30,70]},
  {id:"sin_filtro", nombre:"Sin filtro", icono:"🤬", pesos:[10,30,60]},
  {id:"cancelable", nombre:"Cancelable", icono:"😈", pesos:[5,20,30,45]}
];

export const hotDisponible = false; // Beta
export const nivelesHot = [
  {id:"no", nombre:"No", icono:"🧊"},
  {id:"hot", nombre:"Hot", icono:"🌶️"},
  {id:"muy_hot", nombre:"Muy Hot", icono:"🌶️🌶️🌶️"}
];

export function nivelHumor(id) {
  const clave = id === "negro" ? "cancelable" : id;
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

// Una carta de nivel 1 con un lugar de nivel 4 se sortea como nivel 4.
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
    if (viable && (h === carta.humor || elevan.length)) opciones.push({carta,humor:h,elevan});
    if (carta.humor === 0) break;
  }
  return opciones;
}
