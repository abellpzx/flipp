import { normalizarPicante } from "../js/motor/humor.js";
export const CLAVE = "flipp_admin_revisiones_v1";
export const motivos = ["Pendiente de revisar","Modificar","Eliminar","No tiene gracia","Mal explicada",
  "Demasiado repetitiva","Humor incorrecto","Clasificación picante incorrecta","Palabra dinámica"];

// Solo se transferirán al informe campos explícitos. Las pantallas completas
// contienen nombres, votos, opciones y efectos de otros jugadores.
export function crearCaptura(datos) {
  const cartas = new Map(datos.cartas.map(c=>[c.id,c]));
  return (pantalla,id,plantilla,valores,humor) => {
    const carta = cartas.get(id);
    const cierre = pantalla.tipo==="cierre";
    const nombres = new Map();
    for (const [k,v] of valores) {
      if (/^\{J[1-4]\}$/.test(k)) nombres.set(v,k.slice(1,-1));
    }
    const ocultar = campo => campo?.fragmentos?.map(f=>{
      if (f.tipo!=="jugador") return f.valor;
      if (!nombres.has(f.valor)) nombres.set(f.valor,"J"+(nombres.size+1));
      return nombres.get(f.valor);
    }).join("");
    const original = {texto:plantilla,detalle:cierre ? undefined : carta?.detalle,pista:cierre ? undefined : carta?.pista};
    const palabras = [];
    for (const token of new Set(Object.values(original).join(" ").match(/\{[^{}]+\}/g))) {
      const clave = token.slice(1,-1);
      const lista = Object.hasOwn(datos.variables ?? {},clave) ? clave : clave.replace(/[1-9]\d*$/,"");
      const valor = valores.get(token);
      if (typeof valor==="string" && Object.hasOwn(datos.variables ?? {},lista)) {
        palabras.push({token,lista,valor});
      }
    }
    // La pista no tiene fragmentos. Resolver desde el original sin insertar nombres.
    const pista = original.pista && !original.pista.includes("{") ? pantalla.pista : original.pista?.replace(/\{[^{}]+\}/g,k=>
      /^\{J[1-4]\}$/.test(k) ? k.slice(1,-1) : k==="{record_partida}" ? "Grupo" : valores.get(k) ?? k);
    return {
      marca:crypto.getRandomValues(new Uint32Array(4)).join("-"),id,version:globalThis.FLIPP_VERSION,revision:globalThis.FLIPP_REVISION,
      categoria:datos.categorias[pantalla.categoriaPrincipal].nombre,
      subcategoria:pantalla.subcategoria ?? carta?.familia ?? carta?.juego,
      tipo:pantalla.tipo,ronda:pantalla.turno,humorBase:carta?.humor,humor,hot:carta?.hot,
      intensidad:pantalla.intensidad,original,texto:ocultar(pantalla),detalle:ocultar(pantalla.detalle),
      pista,palabras,motivo:motivos[0],comentario:"",marcadas:[]
    };
  };
}

export function leer() {
  const lista = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
  if (!Array.isArray(lista) || !lista.every(r=>typeof r?.marca==="string" && typeof r.id==="string" &&
    Array.isArray(r.palabras) && Array.isArray(r.marcadas))) throw Error("Informe no válido");
  for (const r of lista) if (r.motivo==="Hot incorrecto") r.motivo="Clasificación picante incorrecta";
  return lista;
}

export function guardar(ficha, quitar=false) {
  const lista = leer();
  const i = lista.findIndex(r=>r.marca===ficha.marca);
  if (quitar) {
    if (i>=0) lista.splice(i,1);
  } else {
    const registro = {...ficha,fecha:lista[i]?.fecha ?? new Date().toISOString()};
    if (i>=0) lista[i]=registro;
    else lista.push(registro);
  }
  localStorage.setItem(CLAVE,JSON.stringify(lista));
  return lista;
}

export function agrupar(lista,orden) {
  const grupos = new Map();
  for (const r of [...lista].reverse()) {
    if (!grupos.has(r.id)) grupos.set(r.id,[]);
    grupos.get(r.id).push(r);
  }
  const filas = [...grupos.values()];
  if (orden==="cantidad") filas.sort((a,b)=>b.length-a.length);
  return filas;
}

export function informe(lista) {
  const grupos = agrupar(lista,"cantidad");
  const cabecera = "flipp Admin · "+grupos.length+" cartas · "+lista.length+" marcas";
  return [cabecera,...grupos.map(grupo=>{
    const {id,categoria} = grupo[0];
    return [id+" · "+categoria+" × "+grupo.length,...grupo.map(r=>[
      r.fecha.slice(0,10)+" · v"+r.version+" · "+r.motivo+(r.tipo==="cierre" ? " · Cierre" : ""),
      r.texto,r.detalle,r.pista && "Pista · "+r.pista,
      ...r.palabras.map(p=>(r.marcadas.includes(p.token) ? "⚑ " : "")+p.token+" = "+p.valor),
      r.jugadores+" jugadores · Humor "+r.humor+" ("+r.humorElegido+") · Carta picante "+(r.hot?"sí":"no")+" (Modo Picante "+(normalizarPicante(r.hotElegido)?"activado":"desactivado")+")",
      r.comentario
    ].filter(Boolean).join("\n"))].join("\n");
  })].join("\n\n");
}
