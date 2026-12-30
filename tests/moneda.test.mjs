import test from "node:test";
import assert from "node:assert/strict";
import { monedaQuieta, prepararMoneda } from "../js/minijuegos/moneda.js";

const todas=function*() {
  for (const final of ["normal","suspense"]) for (const sale of ["Cara","Cruz"])
    for (let cual=0;cual<4;cual++) yield [sale,final,cual,final+" "+sale+"."+cual];
};
const iguales=(a,b,margen)=>a.every((n,i)=>Math.abs(n-b[i])<margen);

test("la moneda sale con la cara arriba y acaba plana, derecha y con el lado sorteado",()=>{
  for (const [sale,final,cual,nombre] of todas()) {
    const tirada=prepararMoneda(sale,final,cual), inicio=tirada.en(0), fin=tirada.en(tirada.duracion);
    assert.ok(iguales(inicio.matriz,monedaQuieta("Cara").matriz,.01),nombre+" salta al empezar");
    assert.ok(iguales(fin.matriz,monedaQuieta(sale).matriz,.01) && iguales(fin.centro,[0,.19,0],.01),nombre);
  }
});

test("la moneda sube de verdad, no se va de su sitio, no atraviesa la mesa y solo duda en el suspense",()=>{
  for (const [sale,final,cual,nombre] of todas()) {
    const tirada=prepararMoneda(sale,final,cual,[.98,.98,.45,.98]);
    let previo=tirada.en(0), duda=0, alto=0;
    for (let t=0;t<tirada.duracion;t+=1/60) {
      const e=tirada.en(t), derecho=Math.abs(e.matriz[4]);
      assert.ok(Math.abs(e.centro[0])<=.3 && e.centro[2]>=0 && e.centro[2]<.4 && e.centro[1]<4.5,nombre+" se va");
      assert.ok(e.centro[1]-(Math.sqrt(Math.max(0,1-derecho**2))+.19*derecho)>-.03,nombre+" se hunde");
      assert.ok(Math.abs(e.centro[1]-previo.centro[1])<.45 && Math.abs(e.zoom-previo.zoom)<.03,nombre+" da un salto");
      alto=Math.max(alto,e.centro[1]);
      if (e.tension>.45) duda+=1/60;
      previo=e;
    }
    assert.ok(alto>2,nombre+" sube "+alto.toFixed(2));
    assert.ok(final==="suspense" ? duda>1 : duda===0,nombre+" duda "+duda.toFixed(2));
    assert.ok(tirada.duracion>1.5 && tirada.duracion<5.6,nombre+" dura "+tirada.duracion);
  }
});
