import test from "node:test";
import assert from "node:assert/strict";
import { iniciarOrientacion, solicitarVertical } from "../js/orientacion.js";

function simularMovil(t,movil=true,standalone=false) {
  const horizontal = new EventTarget();
  horizontal.matches = false;
  const aviso = {open:false, showModal(){this.open=true;}, close(){this.open=false;}};
  t.mock.method(aviso,"showModal");
  const frames = new Map(), alturas = [];
  let id = 0;
  const app = {style:{height:""},get offsetHeight(){alturas.push(this.style.height);return 843;}};
  const entorno = {
    navigator:{standalone,userAgent:"iPhone"},innerHeight:844,
    document:{getElementById:id=>id==="app" ? app : aviso,activeElement:null,body:{scrollTop:0}},
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},
    cancelAnimationFrame:n=>frames.delete(n),
    window:new EventTarget(),screen:{width:390,height:844},innerWidth:390,
    matchMedia:consulta=>consulta.includes("pointer") ? {matches:movil} : horizontal
  };
  for (const [clave,valor] of Object.entries(entorno)) {
    const anterior = Object.getOwnPropertyDescriptor(globalThis,clave);
    Object.defineProperty(globalThis,clave,{value:valor,configurable:true});
    t.after(()=>anterior ? Object.defineProperty(globalThis,clave,anterior) : delete globalThis[clave]);
  }
  window.scrollTo = t.mock.fn();
  iniciarOrientacion();
  const inicio = performance.now();
  return {aviso,app,alturas,frame(ms){
    for (const [n,fn] of [...frames]) {
      frames.delete(n);
      fn(inicio+ms);
    }
  },girar(valor){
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

test("iOS espera una altura estable y restaura el CSS sin repetir el ajuste",t=>{
  const {girar,frame,app,alturas}=simularMovil(t,true,true);
  document.body.scrollTop=59;
  girar(true);
  girar(false);
  frame(10);
  Object.defineProperty(globalThis,"innerHeight",{value:852});
  frame(100);
  frame(150);
  assert.equal(alturas.length,0);
  frame(210);
  frame(400);
  assert.equal(window.scrollTo.mock.callCount(),1);
  assert.deepEqual(window.scrollTo.mock.calls[0].arguments,[0,0]);
  assert.equal(document.body.scrollTop,0);
  assert.equal(alturas.length,1);
  assert.equal(app.style.height,"");
});

test("un nuevo giro cancela la recuperación pendiente",t=>{
  const {girar,frame,alturas}=simularMovil(t,true,true);
  girar(true);
  girar(false);
  frame(10);
  girar(true);
  frame(300);
  assert.equal(alturas.length,0);
});

test("el navegador normal no reajusta la ventana al girar",t=>{
  const {girar,frame}=simularMovil(t);
  girar(true);
  girar(false);
  frame(10);
  frame(200);
  assert.equal(window.scrollTo.mock.callCount(),0);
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
