import test from "node:test";
import assert from "node:assert/strict";
import { calcularVista, solicitarVertical } from "../js/orientacion.js";

const vertical = {ancho:390,alto:844};
const horizontal = {ancho:844,alto:390};

test("el eje sigue las dimensiones disponibles en cada giro y al volver",()=>{
  let vista = calcularVista(vertical);
  for (let i=0;i<4;i++) {
    assert.equal(vista.vertical,true);
    vista = calcularVista(horizontal,vista);
    assert.equal(vista.vertical,false);
    vista = calcularVista(vertical,vista);
  }
  assert.deepEqual(vista,calcularVista(vertical));
});

test("el teclado no cambia de eje aunque el campo pierda el foco antes de cerrarse",()=>{
  const inicio = calcularVista(vertical);
  const teclado = calcularVista({...vertical,alto:310,escribiendo:true},inicio);
  const cierre = calcularVista({...vertical,alto:350},teclado);
  assert.equal(teclado.vertical,true);
  assert.equal(cierre.vertical,true);
  assert.deepEqual(calcularVista(vertical,cierre),inicio);
  assert.equal(calcularVista({...horizontal,escribiendo:true},teclado).vertical,false);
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
