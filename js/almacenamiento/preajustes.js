import { claveLocal } from "../entorno.js";
import { limpiarNombre, maxJugadores } from "../comun/jugadores.js";
import { msg } from "../../locales/index.js";

export const CLAVE_PREAJUSTES = claveLocal("flipp_preajustes_v1");
export const limiteNombre = 24;
export const coloresGrupo = ["#79D7F5","#FF98BD","#FFCB73","#83E4C0","#FF867C","#BEA4FF","#D0FA54"];
export const nombrePreajuste = valor => typeof valor==="string"
  ? Array.from(valor.trim().replace(/\s+/g," ").normalize("NFC")).slice(0,limiteNombre).join("").trimEnd() : "";
const clave = nombre => nombre.toLocaleLowerCase();
export const mismaMezcla = (a,b) => a.hot===b.hot && a.mazos.length===b.mazos.length &&
  a.mazos.every(id=>b.mazos.includes(id));

export function normalizarPreajuste(tipo,valor) {
  const nombre=nombrePreajuste(valor?.nombre);
  if (!nombre) return null;
  if (tipo==="modos") {
    const mazos=Array.isArray(valor.mazos) ? [...new Set(valor.mazos.filter(id=>typeof id==="string" && id))] : [];
    return mazos.length ? {nombre,mazos,hot:Number(!!valor.hot)} : null;
  }
  const jugadores=[];
  for (const raw of Array.isArray(valor.jugadores) ? valor.jugadores : []) {
    const jugador=typeof raw==="string" && limpiarNombre(raw);
    if (jugador && !jugadores.some(n=>clave(n)===clave(jugador))) jugadores.push(jugador);
    if (jugadores.length===maxJugadores) break;
  }
  return {nombre,jugadores};
}

export function crearPreajustes(almacen,jugadoresIniciales=[]) {
  let datos={};
  try {
    almacen ??= globalThis.localStorage;
    datos=JSON.parse(almacen.getItem(CLAVE_PREAJUSTES)) || {};
  } catch {}
  const listas={modos:[],grupos:[]};
  const nuevoId=()=>{
    let n=1;
    while (listas.grupos.some(g=>g.id==="grupo-"+n)) n++;
    return "grupo-"+n;
  };
  const siguienteColor=()=>coloresGrupo.find(c=>!listas.grupos.some(g=>g.color===c)) ??
    coloresGrupo[listas.grupos.length%coloresGrupo.length];
  for (const tipo of ["modos","grupos"]) {
    for (const raw of Array.isArray(datos[tipo]) ? datos[tipo] : []) {
      const item=normalizarPreajuste(tipo,raw);
      if (!item || listas[tipo].some(o=>clave(o.nombre)===clave(item.nombre))) continue;
      if (tipo==="grupos") {
        item.id=typeof raw.id==="string" && raw.id && !listas.grupos.some(g=>g.id===raw.id) ? raw.id : nuevoId();
        item.color=coloresGrupo.includes(raw.color) ? raw.color : siguienteColor();
      }
      listas[tipo].push(item);
    }
  }
  let activo=listas.grupos.find(g=>g.id===datos.grupoActivo)?.id;
  // Los guardados antiguos eran instantáneas sin grupo activo; conservarlos y
  // migrar también los nombres que el jugador tenía en el menú.
  if (!activo) {
    let nombre=msg.miGrupo, n=2;
    while (listas.grupos.some(g=>clave(g.nombre)===clave(nombre))) nombre=msg.miGrupo+" "+n++;
    const grupo={...normalizarPreajuste("grupos",{nombre,jugadores:jugadoresIniciales}),
      id:nuevoId(),color:siguienteColor()};
    listas.grupos.unshift(grupo);
    activo=grupo.id;
  }
  function escribir(tipo,lista,id=activo,permitirMemoria=false) {
    const siguiente={...listas,[tipo]:lista,grupoActivo:id};
    let ok=true;
    try { almacen.setItem(CLAVE_PREAJUSTES,JSON.stringify(siguiente)); } catch { ok=false; }
    if (ok || permitirMemoria) {
      listas[tipo]=lista;
      activo=id;
    }
    return ok;
  }
  const grupoActivo=()=>listas.grupos.find(g=>g.id===activo);
  const nombreRepetido=(lista,item,anterior)=>lista.some(o=>o!==anterior && clave(o.nombre)===clave(item.nombre));
  return {
    listar:tipo=>listas[tipo],
    persistir:()=>escribir("grupos",listas.grupos),
    grupoActivo,siguienteColor,
    activarGrupo(id) {
      if (!listas.grupos.some(g=>g.id===id)) return false;
      return escribir("grupos",listas.grupos,id);
    },
    guardarJugadores(jugadores) {
      const grupo=grupoActivo();
      const item={...grupo,...normalizarPreajuste("grupos",{nombre:grupo.nombre,jugadores})};
      return escribir("grupos",listas.grupos.map(g=>g===grupo ? item : g),activo,true);
    },
    guardarGrupo(valor,id) {
      const anterior=listas.grupos.find(g=>g.id===id);
      const item=normalizarPreajuste("grupos",valor);
      if (!item) return "invalido";
      if (nombreRepetido(listas.grupos,item,anterior)) return "nombre";
      item.id=anterior?.id ?? nuevoId();
      item.color=coloresGrupo.includes(valor.color) ? valor.color : anterior?.color ?? siguienteColor();
      const lista=anterior ? listas.grupos.map(g=>g===anterior ? item : g) : [...listas.grupos,item];
      return escribir("grupos",lista,anterior ? activo : item.id) ? "ok" : "almacen";
    },
    eliminarGrupo(id) {
      const lista=listas.grupos.filter(g=>g.id!==id);
      if (!lista.length || lista.length===listas.grupos.length) return false;
      return escribir("grupos",lista,activo===id ? lista[0].id : activo);
    },
    guardar(tipo,valor,anterior) {
      if (tipo!=="modos") return "invalido";
      const item=normalizarPreajuste(tipo,valor);
      if (!item) return "invalido";
      const lista=listas[tipo];
      if (nombreRepetido(lista,item,anterior)) return "nombre";
      if (lista.some(o=>o!==anterior && mismaMezcla(o,item))) return "mezcla";
      return escribir(tipo,anterior ? lista.map(o=>o===anterior ? item : o) : [...lista,item]) ? "ok" : "almacen";
    },
    eliminar:(tipo,item)=>tipo==="modos" && escribir(tipo,listas[tipo].filter(o=>o!==item))
  };
}
