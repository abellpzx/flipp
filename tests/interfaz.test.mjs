import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { vigilarActualizaciones } from "../js/actualizaciones.js";

const leer = ruta => readFileSync(new URL("../"+ruta,import.meta.url),"utf8");

test("la caché sin conexión incluye todos los módulos de la interfaz",()=>{
  const sw = leer("sw.js");
  for (const archivo of readdirSync(new URL("../js/",import.meta.url))) {
    if (archivo.endsWith(".js")) assert.ok(sw.includes('"js/'+archivo+'"'),archivo);
  }
});

test("los controles de cada pantalla existen y no tienen identificadores repetidos",()=>{
  const ids = [...leer("index.html").matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for (const archivo of readdirSync(new URL("../js/",import.meta.url))) {
    for (const [,id] of leer("js/"+archivo).matchAll(/(?:\$|document\.getElementById)\("([^"]+)"\)/g)) {
      assert.ok(ids.includes(id),archivo+" · "+id);
    }
  }
});

test("la actualización espera al menú libre y solo recarga tras aceptar",t=>{
  const controles = {};
  const nodo = id => controles[id] ??= Object.assign(new EventTarget(),{
    classList:{toggle(){}},getClientRects:()=>[{}],showModal(){ this.open=true; },close(){ this.open=false; }
  });
  const aviso=nodo("actualizacion"), fin=nodo("finPartida"), menu=nodo("lobby");
  const servicio=new EventTarget(), registro=new EventTarget();
  let recargas=0, solicitud;
  class Observer { observe(){} }
  const entorno={
    document:Object.assign(new EventTarget(),{
      getElementById:nodo,querySelector:()=>fin.open||aviso.open,querySelectorAll:()=>[fin,aviso]
    }),
    window:new EventTarget(),navigator:{serviceWorker:servicio},location:{reload(){ recargas++; }},
    ResizeObserver:Observer,MutationObserver:Observer
  };
  for (const [k,v] of Object.entries(entorno)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value:v});
    t.after(()=>original ? Object.defineProperty(globalThis,k,original) : delete globalThis[k]);
  }
  const comprobar=()=>document.dispatchEvent(new Event("visibilitychange"));
  vigilarActualizaciones(registro);
  assert.ok(!aviso.open);
  registro.active={};
  menu.hidden=true;
  registro.waiting={};
  comprobar();
  assert.ok(!aviso.open);
  menu.hidden=false;
  fin.open=true;
  comprobar();
  assert.ok(!aviso.open);
  fin.close();
  fin.dispatchEvent(new Event("close"));
  assert.ok(aviso.open);
  nodo("masTarde").onclick();
  comprobar();
  assert.ok(!aviso.open);
  servicio.dispatchEvent(new Event("controllerchange"));
  assert.equal(recargas,0);
  registro.waiting={postMessage(m){ solicitud=m; }};
  comprobar();
  nodo("actualizar").onclick();
  assert.deepEqual(solicitud,{tipo:"ACTUALIZAR"});
  servicio.controller=registro.waiting;
  servicio.dispatchEvent(new Event("controllerchange"));
  assert.equal(recargas,1);
});
