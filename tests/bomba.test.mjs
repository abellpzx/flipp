import test from "node:test";
import assert from "node:assert/strict";
import {carreraBomba,estadoMecha,montarJuego,ritmoBomba,trazarMecha} from "../js/minijuegos/index.js";

test("el ritmo se acelera con una pequeña variación sin cambiar la duración de la bomba",()=>{
  assert.ok(ritmoBomba(0,.5)>ritmoBomba(.5,.5));
  assert.ok(ritmoBomba(.5,.5)>ritmoBomba(1,.5));
  assert.ok(ritmoBomba(1,0)>=200);
  assert.notEqual(ritmoBomba(.8,0),ritmoBomba(.8,1));
});

test("la mecha avanza a tirones, nunca retrocede y siempre termina con la explosión",()=>{
  const restos=[];
  for (let n=0;n<500;n++) {
    const duracion=15000+n*50, puntos=trazarMecha(duracion);
    for (let i=1;i<puntos.length;i++) {
      assert.ok(puntos[i][0]>=puntos[i-1][0] && puntos[i][1]>=puntos[i-1][1]);
    }
    assert.ok(puntos.slice(1,-1).some(([,,ritmo])=>ritmo==="rapido"));
    assert.deepEqual(puntos.at(-1),[duracion,1,"rapido"]);
    assert.equal(estadoMecha(puntos,0).parte,0);
    assert.equal(estadoMecha(puntos,duracion).parte,1);
    const resto=1-estadoMecha(puntos,duracion-carreraBomba).parte;
    assert.ok(resto>.15);
    restos.push(resto);
  }
  // La longitud que queda justo antes de explotar cambia mucho entre bombas.
  assert.ok(Math.max(...restos)-Math.min(...restos)>.4);
});

test("la bomba vibra, respeta la pausa, registra una sola explosión y no la repite al recuperar",t=>{
  const nodos={};
  function nodo() {
    return {
      children:[],className:"",style:{setProperty(){}},
      animate(){},classList:{add(){},toggle(){}},
      append(...hijos){this.children.push(...hijos);},
      replaceChildren(...hijos){this.children=hijos;},
      click(){this.onclick?.();},
      getAnimations(){return [];}
    };
  }
  const vibraciones=[];
  let reloj=0,activar,cuentas=0;
  const entorno={
    document:{createElement:nodo,getElementById:id=>nodos[id]??=nodo()},
    navigator:{vibrate:p=>vibraciones.push(p)},window:{},
    matchMedia:()=>({matches:false}),
    setInterval:fn=>{activar=fn;return 1;},clearInterval:()=>{activar=null;}
  };
  for(const [k,v] of Object.entries(entorno)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value:v});
    t.after(()=>original ? Object.defineProperty(globalThis,k,original) : delete globalThis[k]);
  }
  t.mock.method(Math,"random",()=>.5);
  const estado={azar:[0],pasos:[]};
  const datos={juego:"bomba",texto:"Animales.\nEmpieza Ana.",penalizacion:"2 castigos"};
  const montar=()=>montarJuego(datos,estado,()=>{},()=>{},(n,txt)=>{n.textContent=txt;},()=>reloj,()=>{},()=>cuentas++);
  const juego=montar();
  assert.equal(nodos.minijuego.children[1].textContent,"Empieza Ana.");
  assert.equal(nodos.minijuego.children[2].children[0].textContent,"Empezar");
  nodos.minijuego.children[2].children[0].click();
  assert.equal(nodos.minijuego.children[1].textContent,"Responde y pasa el móvil al siguiente.");
  assert.equal(vibraciones.at(-1),20);
  const escena=nodos.minijuego.children[0];
  assert.match(escena.children[0].innerHTML,/<svg /);
  assert.equal(estado.fin,15000);
  reloj=10000;
  activar();
  assert.equal(vibraciones.at(-1),25);
  juego.pausar(true);
  assert.equal(vibraciones.at(-1),0);
  reloj=15000;
  activar();
  assert.equal(cuentas,0);
  juego.pausar(false);
  reloj=14500;
  activar();
  const carrera=vibraciones.at(-1), previas=vibraciones.length;
  assert.ok(Array.isArray(carrera));
  assert.equal(cuentas,0);
  activar();
  assert.equal(vibraciones.length,previas);
  reloj=15000;
  activar();
  assert.deepEqual(vibraciones.at(-1),[320,60,140,60,70]);
  assert.match(escena.children[0].className,/estalla/);
  assert.equal(cuentas,1);
  assert.equal(juego.activo,false);
  assert.equal(nodos.textoCarta.textContent,"¡BOOM!");
  juego.cerrar();
  assert.equal(vibraciones.at(-1),0);
  const antes=vibraciones.length;
  const recuperado=montar();
  assert.equal(recuperado.activo,false);
  assert.equal(nodos.minijuego.children[0].children[0].className,"mecha explosion");
  assert.equal(vibraciones.length,antes);
  assert.equal(cuentas,1);
  recuperado.cerrar();
});
