import test from "node:test";
import assert from "node:assert/strict";
import { dadoQuieto, prepararLanzamiento } from "../js/minijuegos/dado.js";
import { lanzamientos, simularDado } from "../js/minijuegos/fisicaDado.js";

// Eje del dado que ocupa cada valor: las caras opuestas suman siete.
const caras=[,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const arriba=(m,valor)=>m[1]*caras[valor][0]+m[4]*caras[valor][1]+m[7]*caras[valor][2];
const todos=function*() {
  for (const final of ["normal","suspense"]) for (let valor=1;valor<=6;valor++)
    for (let cual=0;cual<lanzamientos[final][valor-1].length;cual++) yield [final,valor,cual,final+" "+valor+"."+cual];
};

test("cada lanzamiento sale de su sitio y termina en él con el valor sorteado hacia arriba",()=>{
  for (const [final,valor,cual,nombre] of todos()) {
    const tirada=prepararLanzamiento(valor,final,cual), inicio=tirada.en(0), fin=tirada.en(tirada.duracion), quieto=dadoQuieto(1);
    inicio.matriz.forEach((n,i)=>assert.ok(Math.abs(n-quieto.matriz[i])<1e-4,nombre));
    assert.ok(Math.hypot(inicio.centro[0],inicio.centro[2])<1e-6,nombre);
    assert.ok(arriba(fin.matriz,valor)>.999 && arriba(dadoQuieto(valor).matriz,valor)>.9999,nombre);
    assert.ok(Math.hypot(fin.centro[0],fin.centro[1]-1,fin.centro[2])<.02,nombre);
  }
});

test("el dado no sale de su zona, no atraviesa la mesa ni da saltos, y solo duda en el suspense",()=>{
  for (const [final,valor,cual,nombre] of todos()) {
    for (const {p,q:[x,y,z,w]} of simularDado(lanzamientos[final][valor-1][cual])) {
      const bajo=.3+.7*(Math.abs(2*(x*y+z*w))+Math.abs(1-2*(x*x+z*z))+Math.abs(2*(y*z-x*w)));
      assert.ok(p[1]-bajo>-.15,nombre+" se hunde "+(p[1]-bajo));
    }
    const tirada=prepararLanzamiento(valor,final,cual);
    let previo=tirada.en(0), duda=0;
    for (let t=0;t<tirada.duracion;t+=1/60) {
      const e=tirada.en(t);
      if (e.tension>.45) duda+=1/60;
      assert.ok(Math.abs(e.centro[0])<2.4 && Math.abs(e.centro[2])<2.4 && e.centro[1]<4.5,nombre+" se va");
      e.centro.forEach((n,j)=>assert.ok(Math.abs(n-previo.centro[j])<.35,nombre));
      previo=e;
    }
    assert.ok(final==="suspense" ? duda>.6 : duda===0,nombre+" duda "+duda.toFixed(2));
    assert.ok(tirada.duracion>1.4 && tirada.duracion<5.5,nombre+" dura "+tirada.duracion);
  }
});

test("la cámara se aleja en las pantallas justas y vuelve a su sitio al terminar",()=>{
  let minimo=1;
  for (const [final,valor,cual,nombre] of todos()) {
    const tirada=prepararLanzamiento(valor,final,cual,[.8,.98,.7]);
    let previo=tirada.en(0).zoom;
    for (let t=0;t<tirada.duracion;t+=1/60) {
      const {zoom}=tirada.en(t);
      assert.ok(zoom>.8 && zoom<1.11 && Math.abs(zoom-previo)<.03,nombre+" "+zoom);
      minimo=Math.min(minimo,zoom);
      previo=zoom;
    }
    assert.ok(Math.abs(tirada.en(tirada.duracion).zoom-1)<.02,nombre);
  }
  assert.ok(minimo<.95);
});

test("al repetir la tirada cada dado arranca justo como había quedado y saca el valor sorteado",()=>{
  for (const [final,valor,cual,nombre] of todos()) {
    const antes=prepararLanzamiento(1+(valor+cual)%6,"normal",cual);
    const desde=antes.en(antes.duracion), tirada=prepararLanzamiento(valor,final,cual,[1,1,1,1],desde);
    tirada.en(0).matriz.forEach((n,i)=>assert.ok(Math.abs(n-desde.matriz[i])<.02,nombre+" salta al empezar"));
    const fin=tirada.en(tirada.duracion);
    assert.ok(arriba(fin.matriz,valor)>.999,nombre+" no saca el "+valor);
    assert.ok(Math.hypot(fin.centro[0],fin.centro[1]-1,fin.centro[2])<.02,nombre);
  }
});
