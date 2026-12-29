import { $, crear } from "../js/interfaz.js";
import { claveLocal } from "../js/entorno.js";
import { catalogo, nuevoMazo, id } from "./modelo.js";
import { abrirEditor, boton, confirmar, modal, ponerSimbolo, simbolo } from "./editor.js";

function abrirBase() {
  return new Promise((resolve,reject)=>{
    const peticion = indexedDB.open(claveLocal("flipp_mazos"),1);
    peticion.onupgradeneeded = ()=>peticion.result.createObjectStore("mazos",{keyPath:"id"});
    peticion.onerror = ()=>reject(peticion.error);
    peticion.onsuccess = ()=>resolve(peticion.result);
  });
}

function operar(db,accion,valor) {
  return new Promise((resolve,reject)=>{
    const tx = db.transaction("mazos",accion==="getAll"?"readonly":"readwrite");
    const tabla = tx.objectStore("mazos");
    const peticion = accion==="getAll" ? tabla.getAll() : tabla[accion](valor);
    tx.oncomplete = ()=>resolve(peticion.result);
    tx.onabort = ()=>reject(tx.error);
  });
}

export async function instalar(datos) {
  const estilo = crear("link");
  estilo.rel = "stylesheet";
  estilo.href = new URL("estilos.css",import.meta.url);
  document.head.append(estilo);
  const {aplicar,oficiales} = catalogo(datos);
  let db, mazos = [];
  try {
    db = await abrirBase();
    mazos = (await operar(db,"getAll")).sort((a,b)=>a.fecha-b.fecha);
    aplicar(mazos);
  } catch (e) {
    console.warn(e);
    db = null;
  }

  function montar(ctx) {
    // El borrado general enumera los datos que elimina. Los mazos se gestionan aparte.
    if (db) $("confirmarBorrado").querySelector("p").append(" Los mazos personalizados y sus borradores se conservan.");
    const {seleccion,disponibles,actualizarCategorias,ajustes,guardar} = ctx;
    const grupo = ctx.panel;
    const predefinidas = disponibles.filter(k=>!datos.categorias[k].personalizada);
    async function cambiar(m,eliminar=false) {
      const anterior = mazos.find(x=>x.id===m.id);
      if (!anterior) m.fecha = Date.now();
      const nuevos = anterior ? mazos.flatMap(x=>x.id!==m.id?[x]:eliminar?[]:[m]) : [...mazos,m];
      await operar(db,eliminar?"delete":"put",eliminar?m.id:m);
      mazos = nuevos;
      aplicar(mazos);
      disponibles.splice(0,disponibles.length,...predefinidas,...mazos.filter(x=>x.cartas.length).map(x=>x.id));
      if (!disponibles.includes(m.id)) {
        seleccion.delete(m.id);
        ajustes.categorias = ajustes.categorias.filter(k=>k!==m.id);
        if (!ajustes.categorias.length) ajustes.categorias.push("mas_probable");
        guardar();
      } else if (!anterior?.cartas.length) seleccion.add(m.id);
      pintar();
      actualizarCategorias();
    }
    function editar(m) {
      abrirEditor(structuredClone(m),{...ctx,datos,oficiales,cambiar,existe:mazos.some(x=>x.id===m.id)});
    }
    function opciones(m) {
      const panel = modal(m.logo+" "+m.nombre);
      panel.cuerpo.append(
        boton("Editar mazo",()=>{panel.cerrar();editar(m);},"principal"),
        boton("Duplicar",()=>{
          panel.cerrar();
          editar({...m,id:id(),nombre:(m.nombre+" · Copia").slice(0,32),
            cartas:m.cartas.map(c=>({...c,id:id()}))});
        }),
        boton("Eliminar mazo",async ()=>{
          if (!await confirmar("¿Eliminar «"+m.nombre+"» y sus "+m.cartas.length+" cartas?","Eliminar")) return;
          try {
            await cambiar(m,true);
            try { localStorage.removeItem(claveLocal("borrador_"+m.id)); } catch {}
            panel.cerrar();
          } catch { panel.error("No se pudo completar la eliminación."); }
        },"peligro")
      );
    }
    function pintar() {
      grupo.replaceChildren();
      if (!db) {
        grupo.append(crear("small","","No se pudo abrir el almacenamiento de mazos en este dispositivo."));
        return;
      }
      if (!mazos.length) {
        const vacio = crear("div","mp-vacio");
        const cartas = crear("div","mp-abanico");
        cartas.setAttribute("aria-hidden","true");
        for (const signo of ["diamante","corona","#spark"]) {
          const carta = crear("i");
          carta.append(simbolo(signo));
          cartas.append(carta);
        }
        vacio.append(cartas,crear("strong","","Crea tu primer mazo"),
          crear("p","explicacion","Escribe tus cartas, elige un color y añade los símbolos de tu grupo."));
        grupo.append(vacio);
      }
      grupo.append(boton("＋ Crear mazo",()=>editar(nuevoMazo()),"mp-nuevo"));
      for (const m of mazos) {
        const fila = crear("div","mp-fila");
        const activar = boton("",()=>{
          if (!m.cartas.length) return editar(m);
          if (!seleccion.delete(m.id)) seleccion.add(m.id);
          actualizarCategorias();
        },"categoria");
        const n = m.cartas.length;
        const nombre = crear("span","",m.nombre);
        nombre.append(crear("small","",n ? n+(n===1?" carta":" cartas") : "Añadir cartas"));
        activar.style.setProperty("--color",m.color);
        activar.append(crear("b","",m.logo),nombre);
        for (const signo of m.simbolos) {
          const fondo = simbolo(signo);
          fondo.setAttribute("aria-hidden","true");
          fondo.classList.add("fondoMazo");
          activar.append(fondo);
        }
        if (n) {
          activar.dataset.categoria = m.id;
          activar.append(ctx.marcaSeleccion());
        }
        const mas = boton("•••",()=>opciones(m),"mp-mas");
        mas.setAttribute("aria-label","Opciones de "+m.nombre);
        fila.append(activar,mas);
        grupo.append(fila);
      }
    }
    pintar();
  }
  datos.editor = {montar,ponerSimbolo};
}
