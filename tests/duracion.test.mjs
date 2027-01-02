import test from "node:test";
import assert from "node:assert/strict";
import { crearPreferencias, CLAVE_STORAGE, normalizarMaxRondas, opcionesRondas } from "../js/almacenamiento/storage.js";

test("duración de partida: 60 por defecto y cuatro opciones válidas",()=>{
  assert.deepEqual(opcionesRondas,[30,60,100,0]);
  for(const n of opcionesRondas) {
    assert.equal(normalizarMaxRondas(n),n);
    assert.equal(normalizarMaxRondas(String(n)),n);
  }
  for(const invalido of [undefined,null,"",false,true,20,-1,120,"sin_limite",{},[]]) {
    assert.equal(normalizarMaxRondas(invalido),60);
  }
});

test("la duración se migra desde preferencias antiguas y conserva la última elección",t=>{
  const valores=new Map([[CLAVE_STORAGE,JSON.stringify({jugadores:["Ana","Pablo"]})]]);
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>valores.get(k),setItem:(k,v)=>valores.set(k,v)
  }});
  t.after(()=>anterior ? Object.defineProperty(globalThis,"localStorage",anterior) : delete globalThis.localStorage);
  const data={cartas:[{categorias:["mas_probable"]}],categorias:{mas_probable:{}}};
  let prefs=crearPreferencias(data);
  assert.equal(prefs.ajustes.max_rondas,60);
  for(const n of [30,100,0,60]) {
    prefs.ajustes.max_rondas=n;
    prefs.guardar();
    prefs=crearPreferencias(data);
    assert.equal(prefs.ajustes.max_rondas,n);
    assert.equal(typeof prefs.ajustes.max_rondas,"number");
    assert.deepEqual(prefs.jugadores,["Ana","Pablo"]);
  }
});
