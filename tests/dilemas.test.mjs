import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import "../js/mazo.js";
import {crearMotor} from "../js/motor.js";
import {crearCaptura} from "../admin/revisiones.js";

const datos = leerCartas(readFileSync(new URL("../data/cartas.jsonc",import.meta.url),"utf8"));
const pesos = {prefieres:35,conoces:30,precio:20,mente_colectiva:15};
const config = n=>({
  jugadores:Array.from({length:n},(_,i)=>"Persona"+i), categorias:["dilema"],
  humor:"gamberra",hot:"no",cantidad_castigo:"suave",tipo_castigo:"trago"
});

test("Admin muestra los dilemas con dos alternativas, detalle y sin votación en pantalla",()=>{
  const motor = crearMotor(datos,undefined,undefined,crearCaptura(datos));
  for (const n of [2,3,6,7,20]) {
    motor.iniciar({...config(n),enOrden:true});
    const recuento = {};
    for (let p=motor.siguienteCarta();p;p=motor.siguienteCarta()) {
      recuento[p.familia] = (recuento[p.familia] ?? 0)+1;
      assert.equal(p.texto.split("\n").length,3);
      assert.equal(p.opciones,undefined);
      assert.equal(p.juego,undefined);
      assert.doesNotMatch(p.detalle.texto,/dedos|\n/);
      assert.doesNotMatch(p.texto+p.detalle.texto,/[{}]|empate/i);
      assert.doesNotMatch(p.revision.texto+p.revision.detalle,/Persona/);
      if (p.familia==="precio") assert.match(p.texto,/ €\?\nSí\nNo$/);
      if (p.familia==="mente_colectiva") {
        assert.equal(p.detalle.texto,"Coincidid sin hablar o recibid 1 trago cada uno.");
      } else if (p.familia==="conoces") {
        assert.match(p.revision.detalle,/^Votad qué elegiría J1\. Quien falle recibe/);
        assert.match(p.revision.texto,/J1/);
      } else assert.match(p.detalle.texto,/^Votad a la vez\. La minoría recibe/);
    }
    const esperadas = {conoces:5};
    if (n>=3) Object.assign(esperadas,{prefieres:5,precio:5});
    if (n<=6) esperadas.mente_colectiva=5;
    assert.deepEqual(recuento,esperadas);
  }
});

test("Dilemas respeta la rotación y redistribuye los pesos según el grupo",t=>{
  let semilla=812;
  t.mock.method(Math,"random",()=>((semilla=(Math.imul(1664525,semilla)+1013904223)>>>0)/4294967296));
  for (const n of [2,6,7]) {
    const disponibles = {...pesos};
    if (n===2) {
      delete disponibles.prefieres;
      delete disponibles.precio;
    }
    if (n>6) delete disponibles.mente_colectiva;
    const suma = Object.values(disponibles).reduce((a,b)=>a+b,0);
    const motor = crearMotor(datos);
    motor.iniciar(config(n));
    const apariciones = {}, vistas = new Set();
    const total = 1000;
    for (let i=0;i<total;i++) {
      if (i===8) motor.restaurar(config(n),structuredClone(motor.exportar()));
      const {familia,id} = motor.siguienteCarta();
      assert(Object.hasOwn(disponibles,familia));
      if (i<Object.keys(disponibles).length*5) assert(!vistas.has(id),id);
      vistas.add(id);
      apariciones[familia]=(apariciones[familia] ?? 0)+1;
    }
    for (const [familia,peso] of Object.entries(disponibles)) {
      const esperado = peso/suma;
      assert(Math.abs((apariciones[familia] ?? 0)/total-esperado)<.01,familia);
    }
  }
});

test("al editar el grupo se retiran los dilemas que ya no se pueden jugar",()=>{
  const motor = crearMotor(datos);
  motor.iniciar({...config(3),enOrden:true});
  const grupo = motor.siguienteCarta();
  assert.match(grupo.detalle.texto,/minoría/);
  assert.equal(motor.cambiarJugadores(config(2),grupo,[]),null);
  const pareja = motor.siguienteCarta();
  assert.equal(pareja.familia,"conoces");
  assert.equal(motor.cambiarJugadores(config(6),pareja,[]),pareja);
  let mente;
  while ((mente=motor.siguienteCarta()) && mente.familia!=="mente_colectiva") {}
  assert(mente);
  assert.equal(motor.cambiarJugadores(config(7),mente,[]),null);
  assert.equal(motor.siguienteCarta(),null);
});
