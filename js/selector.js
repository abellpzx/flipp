import { pesosCombinados } from "./humor.js";

export function crearSelector(memoria,variables,pesosHumor,pesosHot,barajar) {
  const distribuciones = new Map();
  function pesos(niveles,total) {
    const clave = niveles.map(n=>n.clave).join(",");
    if (!distribuciones.has(clave)) {
      const humor = niveles.filter(n=>n.humor);
      const ponderados = humor.length ? pesosCombinados(humor,pesosHumor,pesosHot) : [];
      const suma = ponderados.reduce((s,p)=>s+p,0);
      const neutras = niveles.filter(n=>!n.humor);
      const sumaHot = neutras.reduce((s,n)=>s+pesosHot[n.hot],0);
      distribuciones.set(clave,niveles.map(n=>n.humor ?
        ponderados[humor.indexOf(n)]/suma : pesosHot[n.hot]/sumaHot));
    }
    const proporcion = niveles.reduce((s,n)=>s+(n.humor ? 0 : n.cartas.length),0)/total;
    return distribuciones.get(clave).map((p,i)=>p*(niveles[i].humor ? 1-proporcion : proporcion));
  }

  function extraerDeVariante(grupo,variante,libre,admitir) {
    const distinta = o=>o.carta!==variante.ultima && libre(o);
    const aceptar = variante.niveles.some(n=>n.cartas.some(o=>admitir(o) && distinta(o))) ? distinta : libre;
    const disponibles = variante.niveles.map(n=>({nivel:n,opciones:n.cartas.filter(aceptar)}))
      .filter(f=>f.opciones.length);
    const objetivos = pesos(disponibles.map(f=>f.nivel),variante.total);
    // Una plantilla dinámica ocupa varias celdas pero solo se juega una vez.
    const candidatas = disponibles.flatMap(f=>f.opciones.filter(admitir));
    const sinVer = candidatas.some(o=>memoria.edad(o.carta.id)===Infinity);
    const frescas = candidatas.some(o=>variables.viable(o));
    const filas = disponibles.map(({nivel,opciones},i)=>{
      let mejor = Infinity;
      const empatadas = new Set();
      let factor = 0;
      for (const o of opciones) {
        const {id,familia} = o.carta;
        if (!admitir(o)) continue;
        const edad = memoria.edad(id);
        const repetida = frescas && !variables.viable(o);
        const conocida = sinVer && edad!==Infinity;
        const coste = (repetida ? 100 : 0) + (conocida ? 50 : 0) +
          (familia && memoria.familiaReciente(familia) ? 2 : 0) +
          memoria.costeCarta(id) + memoria.usos(id);
        if (coste<mejor) {
          mejor=coste;
          empatadas.clear();
          factor = (repetida ? .02 : 1) * (conocida ? .15 : 1) * Math.min(1,.5+edad/80);
        }
        if (coste===mejor) empatadas.add(o);
      }
      return {id:nivel.clave,peso:objetivos[i],factor,valor:{nivel,empatadas}};
    });
    const {nivel,empatadas} = memoria.repartir(filas,"nivel/"+grupo.id+"/"+variante.tipo);
    // La cola barajada desempata opciones equivalentes y sobrevive a una pausa.
    if (!nivel.pendientes.length) nivel.pendientes=barajar(nivel.cartas);
    const indice = nivel.pendientes.findIndex(o=>empatadas.has(o));
    const [opcion] = nivel.pendientes.splice(indice,1);
    nivel.pendientes.push(opcion);
    if (!memoria.usos(opcion.carta.id)) variante.ineditas--;
    variante.ultima = opcion.carta;
    return opcion;
  }

  function elegir(grupos,libre,extra,ultimaFamiliaRedes) {
    const viable = v=>v.niveles.some(n=>n.cartas.some(libre));
    let disponibles = grupos.filter(m=>m.variantes.some(viable));
    if (!disponibles.length) return null;
    if (extra && extra.variantes.some(viable)) disponibles=[extra];
    // El historial entre partidas se relaja antes que el de esta partida.
    // Nunca se relajan el filtro de jugadores, los efectos ni los límites de nivel.
    const nueva = o=>!memoria.usos(o.carta.id);
    const hay = (v,criterio)=>v.niveles.some(n=>n.cartas.some(o=>criterio(o) && libre(o)));
    const distinta = o=>memoria.edad(o.carta.id)>1;
    const criterios = disponibles.some(g=>g.variantes.some(v=>v.ineditas)) ?
      [o=>nueva(o) && memoria.edad(o.carta.id)>150, o=>nueva(o) && distinta(o), nueva] : [];
    const prioridad = variantes => criterios.find(criterio=>variantes.some(v=>hay(v,criterio))) ?? (()=>true);
    const admitir = prioridad(disponibles.flatMap(g=>g.variantes));
    function repartir(lista,id,clave,separacion,tieneNuevas) {
      if (lista.length===1) return lista[0];
      const opciones = lista.map(v=>({id:v[clave],peso:v.peso,valor:v,factor:tieneNuevas(v) ? 1 : 0}));
      return memoria.repartir(opciones,id,separacion);
    }
    const grupo = repartir(disponibles,"categoria","id",2,g=>g.variantes.some(v=>hay(v,admitir)));
    const variantes = grupo.variantes.filter(viable);
    if (grupo.id==="redes") {
      // Mantener todas las familias viables en el cálculo de saldos, incluso la
      // última. La preferencia por cartas inéditas se aplica dentro de la elegida.
      const variante = repartir(variantes,"variante/redes","tipo",0,v=>v.tipo!==ultimaFamiliaRedes);
      return extraerDeVariante(grupo,variante,libre,prioridad([variante]));
    }
    const separacion = grupo.id==="dilema" ? 0 : 4;
    const variante = repartir(variantes,"variante/"+grupo.id,"tipo",separacion,v=>hay(v,admitir));
    return extraerDeVariante(grupo,variante,libre,admitir);
  }
  return elegir;
}
