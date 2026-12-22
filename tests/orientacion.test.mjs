import test from "node:test";
import assert from "node:assert/strict";
import { iniciarOrientacion, solicitarVertical } from "../js/orientacion.js";

function simularMovil(t,movil=true) {
  const horizontal = new EventTarget();
  horizontal.matches = false;
  const aviso = {open:false, showModal(){this.open=true;}, close(){this.open=false;}};
  t.mock.method(aviso,"showModal");
  const entorno = {
    document:{getElementById:()=>aviso,activeElement:null},
    window:new EventTarget(),screen:{width:390,height:844},innerWidth:390,
    matchMedia:consulta=>consulta.includes("pointer") ? {matches:movil} : horizontal
  };
  for (const [clave,valor] of Object.entries(entorno)) {
    const anterior = Object.getOwnPropertyDescriptor(globalThis,clave);
    Object.defineProperty(globalThis,clave,{value:valor,configurable:true});
    t.after(()=>anterior ? Object.defineProperty(globalThis,clave,anterior) : delete globalThis[clave]);
  }
  iniciarOrientacion();
  return {aviso,girar(valor){
    horizontal.matches=valor;
    horizontal.dispatchEvent(new Event("change"));
  }};
}

test("el aviso bloquea la cancelación y se cierra al volver a vertical",t=>{
  const {aviso,girar}=simularMovil(t);
  assert.equal(aviso.open,false);
  girar(true);
  window.dispatchEvent(new Event("pageshow"));
  assert.equal(aviso.showModal.mock.callCount(),1);
  const evento=new Event("cancel",{cancelable:true});
  aviso.oncancel(evento);
  assert.equal(evento.defaultPrevented,true);
  girar(false);
  assert.equal(aviso.open,false);
});

test("el teclado en vertical no abre el aviso",t=>{
  const {aviso,girar}=simularMovil(t);
  document.activeElement={type:"text"};
  girar(true);
  assert.equal(aviso.open,false);
});

test("el escritorio sigue funcionando en horizontal",t=>{
  const {aviso,girar}=simularMovil(t,false);
  girar(true);
  assert.equal(aviso.open,false);
});

test("se pide el bloqueo vertical una sola vez",async()=>{
  const peticiones = [];
  await solicitarVertical({lock:async eje=>peticiones.push(eje)});
  assert.deepEqual(peticiones,["portrait-primary"]);
});

test("la falta de soporte o permiso para bloquear no interrumpe el inicio",async()=>{
  await solicitarVertical(undefined);
  await solicitarVertical({});
  await solicitarVertical({lock:async()=>{ throw new Error("Sin permiso"); }});
});
