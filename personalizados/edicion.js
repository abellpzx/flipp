import { msg } from "../locales/index.js";
import { id, prepararCompilador } from "./modelo.js";
import { maxJugadores } from "../js/comun/jugadores.js";

// Los borradores de versiones anteriores guardaban una carta aparte del mazo.
export function recuperarBorrador(original, borrador) {
  if (!borrador?.m || !Array.isArray(borrador.m.cartas)) return null;
  const m = structuredClone(borrador.m);
  if (original.importado) Object.assign(m,{importado:true,autor:original.autor,editado:original.editado});
  if (borrador.carta) {
    const i=m.cartas.findIndex(c=>c.id===borrador.carta.id);
    if (i<0) m.cartas.push(structuredClone(borrador.carta));
    else m.cartas[i]=structuredClone(borrador.carta);
  }
  return {m,seleccion:borrador.seleccion ?? borrador.carta?.id};
}

// El historial pertenece al borrador, no al formato de intercambio ni al motor.
// Agrupar escritura consecutiva y limitar la memoria incluso con mazos grandes.
export function historialEdicion(m,seleccion,ahora=()=>Date.now()) {
  let actual={datos:JSON.stringify(m),seleccion}, grupoAnterior,ultimo=0;
  const pasados=[],futuros=[];
  function acotar(pila) {
    let total=pila.reduce((s,e)=>s+e.datos.length,0);
    while (pila.length>1 && (pila.length>60 || total>4000000)) total-=pila.shift().datos.length;
  }
  function registrar(m,seleccion,grupo) {
    const datos=JSON.stringify(m), instante=ahora();
    if (actual.datos===datos) {actual.seleccion=seleccion;return false;}
    if (!grupo || grupo!==grupoAnterior || instante-ultimo>800 || !pasados.length) pasados.push(actual);
    acotar(pasados);
    futuros.length=0;
    actual={datos,seleccion}; grupoAnterior=grupo;ultimo=instante;
    return true;
  }
  function mover(origen,destino) {
    if (!origen.length) return null;
    destino.push(actual);acotar(destino);
    actual=origen.pop(); grupoAnterior=null;
    return {m:JSON.parse(actual.datos),seleccion:actual.seleccion};
  }
  return {registrar,seleccionar:seleccion=>{actual.seleccion=seleccion;grupoAnterior=null;},
    deshacer:()=>mover(pasados,futuros),rehacer:()=>mover(futuros,pasados),
    puedeDeshacer:()=>!!pasados.length,puedeRehacer:()=>!!futuros.length};
}

export function moverCarta(m,identificador,destino) {
  const origen=m.cartas.findIndex(c=>c.id===identificador);
  if (origen<0 || !Number.isInteger(destino) || destino<0 || destino>=m.cartas.length || origen===destino) return false;
  m.cartas.splice(destino,0,m.cartas.splice(origen,1)[0]);
  return true;
}

export function duplicarCartas(m,identificadores) {
  const ids=new Set(identificadores), copias=[];
  m.cartas=m.cartas.flatMap(c=>{
    if (!ids.has(c.id)) return [c];
    const copia={...structuredClone(c),id:id()};
    copias.push(copia.id);
    return [c,copia];
  });
  return copias;
}

export function problemasCartas(m,oficiales) {
  const problemas=new Map(), firmas=new Map(), convertir=prepararCompilador(m,oficiales);
  const normalizar=s=>s.trim().replace(/\s+/g," ").toLowerCase().normalize("NFC");
  for (const c of m.cartas) {
    try {
      if (!Number.isInteger(c.min) || !Number.isInteger(c.max) || c.min<2 || c.max>maxJugadores || c.min>c.max)
        throw Error(msg.revisaElNumeroDeJugadores);
      convertir(c);
    } catch (e) {problemas.set(c.id,{error:e.message});continue;}
    const firma=JSON.stringify([normalizar(c.texto),normalizar(c.detalle)]);
    if (firmas.has(firma)) {
      const aviso={aviso:msg.hayOtraCartaConElMismoTexto};
      problemas.set(c.id,aviso);problemas.set(firmas.get(firma),aviso);
    } else firmas.set(firma,c.id);
  }
  return problemas;
}
