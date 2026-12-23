import test from "node:test";
import assert from "node:assert/strict";
import { limpiarNombre } from "../js/jugadores.js";
import { crearPreferencias } from "../js/storage.js";
import { crearMotor } from "../js/motor.js";

test("solo se pone en mayúscula la inicial y se limita el nombre a 16 caracteres",()=>{
  assert.equal(limpiarNombre("  álex   de la Vega "), "Álex de la Vega");
  assert.equal(limpiarNombre("iSa"), "ISa");
  assert.equal(limpiarNombre("abcdefghijklmnopq"), "Abcdefghijklmnop");
  assert.equal(limpiarNombre("123456789012345😀"), "123456789012345");
});

test("el menú recupera hasta 20 nombres distintos y el motor rechaza al jugador 21",t=>{
  const anteriores = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  t.after(()=>{
    if (anteriores) Object.defineProperty(globalThis,"localStorage",anteriores);
    else delete globalThis.localStorage;
  });
  const grupo = Array.from({length:21},(_,i)=>"jugador "+i);
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:()=>JSON.stringify({jugadores:["","JUGADOR 0",...grupo]})
  }});
  const datos = {cartas:[],categorias:{}};
  const {jugadores} = crearPreferencias(datos);
  assert.equal(jugadores.length,20);
  assert.equal(jugadores.at(-1),"Jugador 19");
  assert.throws(()=>crearMotor(datos).iniciar({jugadores:grupo}),/20 jugadores/);
});
