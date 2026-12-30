import test from "node:test";
import assert from "node:assert/strict";
import {recorridoRuleta,caidaRuleta} from "../js/minijuegos/index.js";

test("la bola de la ruleta cae en la casilla ganadora y ya no se separa de ella",()=>{
  for (const grados of [1080,1200.5,1439]) {
    assert.equal(recorridoRuleta(0,grados).plato,0);
    const fin=recorridoRuleta(1,grados);
    assert.equal(fin.plato,grados);
    assert.equal(fin.bola,0);
    for (let p=caidaRuleta;p<=1;p+=.01) {
      const x=recorridoRuleta(p,grados);
      assert.ok(Math.abs(x.plato-grados-x.bola)<1e-9);
    }
    const antes=recorridoRuleta(caidaRuleta-1e-6,grados), despues=recorridoRuleta(caidaRuleta,grados);
    assert.ok(Math.abs(antes.bola-despues.bola)<.1 && Math.abs(antes.radio-despues.radio)<.001);
    for (let p=0;p<=1;p+=.01) {
      const {radio}=recorridoRuleta(p,grados);
      assert.ok(radio>=.24 && radio<=.43);
    }
  }
});
