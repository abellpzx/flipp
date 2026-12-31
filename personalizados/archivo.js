import { fondos } from "../js/comun/interfaz.js";
import { maxJugadores } from "../js/comun/jugadores.js";
import { normalizarHumor, normalizarPicante } from "../js/motor/humor.js";
import { prepararCompilador, id } from "./modelo.js";

export const limite = 5 * 1024 * 1024;
const iconos = new Set([...Object.values(fondos).flat(),"diamante","corona","#spark"]);
const segmento = Intl.Segmenter && new Intl.Segmenter();
const simbolo = s => typeof s==="string" && s.length<=24 && s.trim() && (!segmento || [...segmento.segment(s)].length===1);
const entero = (n,min,max) => Number.isInteger(n) && n>=min && n<=max;
const nombre = s => typeof s==="string" && s.trim() && s.length<=32;

function contenidoMazo(m) {
  const {nombre,autor="",descripcion="",logo,color,simbolos,frecuencia,listas}=m;
  const cartas=m.cartas.map(({texto,detalle,min,max,hot,humor})=>
    ({texto,detalle,min,max,hot:normalizarPicante(hot),humor:normalizarHumor(humor)}));
  return {nombre,autor,descripcion,logo,color,simbolos,frecuencia,listas,cartas};
}

// Comparar solo lo que se comparte, sin fechas ni identificadores locales.
export function prepararEdicion(anterior,m) {
  if (!anterior.importado) return m;
  const copia={...m,importado:true,autor:anterior.autor};
  const comparar=mazo=>JSON.stringify({...contenidoMazo(mazo),color:mazo.color.toUpperCase()});
  if (comparar(copia)===comparar(anterior)) return anterior;
  return {...copia,editado:true};
}

export function exportar(m) {
  const contenido=JSON.stringify({formato:"flipp",version:1,mazo:{
    ...contenidoMazo(m),fecha:m.fecha,modificado:m.modificado,editado:m.editado || undefined
  }});
  const archivo=new Blob([contenido],{type:"application/octet-stream"});
  if (archivo.size>limite) throw Error("El mazo supera los 5 MB.");
  return archivo;
}

export function importar(texto,oficiales) {
  let datos;
  try { datos=JSON.parse(texto); } catch { throw Error("El archivo está dañado o no es un mazo de flipp."); }
  if (datos?.formato!=="flipp" || !datos.mazo || typeof datos.mazo!=="object") throw Error("El archivo no es un mazo de flipp.");
  if (datos.version!==1) throw Error("Versión de archivo incompatible. Prueba a actualizar flipp.");
  const m=datos.mazo;
  if (m.autor===undefined) m.autor="";
  if (m.descripcion===undefined) m.descripcion="";
  if (!nombre(m.nombre) || typeof m.autor!=="string" || m.autor.length>32 ||
      typeof m.descripcion!=="string" || m.descripcion.length>150 ||
      !simbolo(m.logo) || typeof m.color!=="string" || !/^#[a-f0-9]{6}$/i.test(m.color) ||
      !Array.isArray(m.simbolos) || m.simbolos.length!==2 ||
      !m.simbolos.every(s=>iconos.has(s) || typeof s==="string" && s.startsWith("emoji:") && simbolo(s.slice(6))) ||
      !entero(m.frecuencia,0,4) || !Array.isArray(m.listas) || !Array.isArray(m.cartas))
    throw Error("Los datos del mazo no son válidos.");
  const claves=new Set();
  const listas=m.listas.map(l=>{
    if (!nombre(l?.nombre) || typeof l.clave!=="string" || !/^[a-z][a-z0-9_]*$/.test(l.clave) ||
        /^(j\d+|c|t|todos)$/.test(l.clave) || claves.has(l.clave) || Object.hasOwn(oficiales,l.clave) ||
        !Array.isArray(l.valores) || !l.valores.length || !l.valores.every(v=>typeof v==="string" && v.trim()))
      throw Error("Hay una lista inválida o con un nombre reservado.");
    claves.add(l.clave);
    return {nombre:l.nombre,clave:l.clave,valores:l.valores};
  });
  // Reconstruir solo campos conocidos y asignar identificadores locales nuevos.
  const nuevo={id:id(),importado:true,editado:m.editado===true,nombre:m.nombre.trim(),autor:m.autor.trim(),descripcion:m.descripcion.trim(),
    logo:m.logo,color:m.color,simbolos:m.simbolos,frecuencia:m.frecuencia,listas};
  for (const k of ["fecha","modificado"]) if (entero(m[k],1,8640000000000000)) nuevo[k]=m[k];
  const convertir=prepararCompilador(nuevo,oficiales);
  nuevo.cartas=m.cartas.map((c,i)=>{
    if (typeof c?.texto!=="string" || typeof c.detalle!=="string" || !entero(c.min,2,maxJugadores) ||
        !entero(c.max,c.min,maxJugadores) || !entero(c.humor,0,4) || !entero(c.hot,0,1))
      throw Error("Revisa los datos de la carta "+(i+1)+".");
    const carta={id:id(),texto:c.texto,detalle:c.detalle,min:c.min,max:c.max,humor:normalizarHumor(c.humor),hot:c.hot};
    try { convertir(carta); } catch(e) { throw Error("Carta "+(i+1)+". "+e.message); }
    return carta;
  });
  return nuevo;
}
