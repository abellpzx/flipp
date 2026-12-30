import test from "node:test";
import assert from "node:assert/strict";
import {fuenteRegional} from "../scripts/datos.mjs";
import "../js/motor/mazo.js";
import {crearMotor} from "../js/motor/motor.js";
import {montarJuego} from "../js/minijuegos/index.js";

const DATA=leerCartas(await fuenteRegional());

test("parar un penalti vale el doble que marcarlo en todas las intensidades",()=>{
  const cartas=DATA.cartas.filter(c=>c.juego==="penaltis");
  assert.equal(cartas.length,1);
  for (const [cantidad_castigo,gol,parada] of [["suave",1,2],["normal",2,4],["fuerte",3,6]]) {
    const motor=crearMotor({...DATA,cartas});
    motor.iniciar({jugadores:["Ana","Leo"],categorias:["arcade"],cantidad_castigo,humor:"basica",hot:0,tipo_castigo:"trago"});
    const c=motor.siguienteCarta();
    assert.equal(c.subcategoria,"penaltis");
    assert.deepEqual([...c.protagonistas].sort(),["Ana","Leo"]);
    assert.equal(parseInt(c.penalizacion),gol);
    assert.equal(parseInt(c.parada),parada);
  }
});

test("si adivina el lado paga quien tira y, si no, quien para. Al recuperar no se repite",t=>{
  let nodos={};
  function nodo() {
    return {
      children:[],className:"",style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},
      append(...hijos){this.children.push(...hijos);},
      replaceChildren(...hijos){this.children=hijos;},
      click(){this.onclick?.();},getAnimations(){return [];}
    };
  }
  const vibraciones=[];
  for (const [k,v] of Object.entries({
    document:{createElement:nodo,getElementById:id=>nodos[id]??=nodo()},
    navigator:{vibrate:p=>vibraciones.push(p)},window:{},matchMedia:()=>({matches:true})
  })) {
    const original=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value:v});
    t.after(()=>original ? Object.defineProperty(globalThis,k,original) : delete globalThis[k]);
  }
  const datos={juego:"penaltis",protagonistas:["Ana","Leo"],penalizacion:"2 tragos",parada:"4 tragos"};
  for (let tiro=0;tiro<3;tiro++) for (let lado=0;lado<3;lado++) {
    nodos={};
    let cuentas=0;
    const estado={azar:[],pasos:[]};
    const montar=()=>montarJuego(datos,estado,()=>{},()=>{},(n,txt)=>{n.textContent=txt;},()=>0,()=>{},()=>cuentas++);
    const pulsar=i=>nodos.minijuego.children[2].children[i].click();
    const juego=montar();
    assert.equal(nodos.textoCarta.textContent,"Ana, ¿dónde tiras?");
    pulsar(tiro);
    assert.equal(nodos.textoCarta.textContent,"Pasa el móvil a Leo.");
    // Lo que ve quien para no puede delatar el tiro.
    assert.doesNotMatch(nodos.minijuego.children[1].textContent,/izquierda|centro|derecha/i);
    pulsar(0);
    assert.equal(juego.activo,true);
    pulsar(lado);
    const final=[tiro===lado ? "¡PARADÓN!" : "¡GOOOL!",tiro===lado ? "Ana recibe 4 tragos." : "Leo recibe 2 tragos."];
    assert.deepEqual([nodos.textoCarta.textContent,nodos.minijuego.children[1].textContent],final);
    assert.equal(juego.activo,false);
    juego.cerrar();
    const antes=vibraciones.length, recuperado=montar();
    assert.deepEqual([nodos.textoCarta.textContent,nodos.minijuego.children[1].textContent],final);
    assert.equal(recuperado.activo,false);
    assert.equal(vibraciones.length,antes);
    assert.equal(cuentas,1);
    recuperado.cerrar();
  }
});
