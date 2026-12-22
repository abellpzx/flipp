import test from "node:test";
import assert from "node:assert/strict";
import { calcularVista } from "../js/orientacion.js";

const vertical = {ancho:390,alto:844,angulo:0,movil:true};
const horizontal = {ancho:844,alto:390,angulo:90,movil:true};

test("el ángulo sin cambio de tamaño no gira una ventana vertical bloqueada",()=>{
  for (const angulo of [0,90,-90,270]) {
    const vista = calcularVista({...vertical,angulo});
    assert.equal(vista.menu,0);
    assert.equal(vista.partida,90);
  }
});

test("en horizontal la partida queda recta y el menú compensa el sentido del giro",()=>{
  for (const [angulo,giro] of [[90,-90],[-90,90],[270,90]]) {
    const vista = calcularVista({...horizontal,angulo});
    assert.equal(vista.menu,giro);
    assert.equal(vista.partida,0);
    const retorno = calcularVista({...horizontal,angulo:0},vista);
    assert.equal(retorno.menu,giro);
    assert.equal(calcularVista(vertical,retorno).menu,0);
  }
});

test("el teclado no cambia de eje aunque el campo pierda el foco antes de cerrarse",()=>{
  const inicio = calcularVista(vertical);
  const teclado = calcularVista({...vertical,alto:310,escribiendo:true},inicio);
  const cierre = calcularVista({...vertical,alto:350},teclado);
  assert.equal(teclado.menu,0);
  assert.equal(cierre.menu,0);
  assert.deepEqual(calcularVista(vertical,cierre),inicio);
  assert.equal(calcularVista({...horizontal,escribiendo:true},teclado).partida,0);
});

test("el escritorio conserva el menú sin rotar",()=>{
  assert.equal(calcularVista({...horizontal,movil:false}).menu,0);
});
