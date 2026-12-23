import test from "node:test";
import assert from "node:assert/strict";
import {premios,mensajeFinal} from "../js/resumen.js";
import {crearEstadisticas,registrarCarta,registrarResultado,registrarEleccion} from "../js/sesion.js";

function grupo(rondas=30) {
  const s=crearEstadisticas();
  const jugadores=["Ana","Leo","Eva","Juan"];
  for(let turno=1;turno<=rondas;turno++) registrarCarta(s,{turno,tipo:"normal",fragmentos:[]},jugadores);
  return s;
}
const premio=(s,id)=>premios(s).find(p=>p.id===id);

test("participación ponderada, mínimo de diez rondas y 40 %, empates parciales y totales",()=>{
  const s=grupo(30);
  const [a,b,c,d]=s.personas;
  assert.deepEqual(premios(s),[]);
  a.apariciones=15;
  b.rondas=12;b.apariciones=6;
  c.rondas=11;c.apariciones=10;
  assert.deepEqual(premio(s,"apariciones").nombres,["Ana","Leo"]);
  assert.deepEqual(premio(s,"ausencias").nombres,["Juan"]);
  d.rondas=9;
  assert.deepEqual(premios(s),[]);
  const corta=grupo(9);
  corta.personas[0].apariciones=7;
  assert.deepEqual(premios(corta),[]);
});

test("se cuentan decisiones reveladas, sacrificios, misiones y casino individual",()=>{
  const s=grupo();
  const protagonistas=["Ana","Leo"];
  const resultado=(juego,e)=>registrarResultado(s,{juego,protagonistas},e);
  resultado("traidor",{traidores:["Ana"]});
  resultado("traidor",{traidores:["Leo","Ana"]});
  resultado("sacrificio",{acepta:false});
  resultado("sacrificio",{acepta:true});
  resultado("dados",{perdedor:"Leo"});
  resultado("dadoSolo",{perdedor:"Ana"});
  resultado("moneda",{perdedor:null});
  resultado("dadoGrupo",{});
  registrarResultado(s,{juego:"mision",fragmentos:[{tipo:"jugador",valor:"Leo"}]});
  const [a,b]=s.personas;
  assert.deepEqual([a.traiciones,b.traiciones,b.traicionado,b.pactos,s.traiciones],[2,1,1,1,3]);
  assert.deepEqual([a.sacrificios,a.rechazos,b.fallos],[1,1,1]);
  assert.deepEqual([a.casino,a.derrotas,b.derrotas],[3,1,1]);
});

test("cuenta el último candidato y se ignoran índices inválidos y cierres de efectos",()=>{
  const s=grupo(), c={tipo:"normal",opciones:["Elegir","Ana","Leo"]};
  for(const i of [1,1,3,0]) registrarEleccion(s,c,i);
  registrarEleccion(s,{...c,tipo:"limite"},2);
  assert.deepEqual(premio(s,"elecciones").nombres,["Ana"]);
  assert.equal(s.personas[1].elecciones,undefined);
  registrarEleccion(s,c,2);
  assert.equal(s.personas[1].elecciones,1);
});

test("catálogo completo, mínimos y frases disponibles en todos los niveles",t=>{
  const s=grupo(60),p=s.personas[0];
  let valor=0;
  t.mock.method(Math,"random",()=>valor);
  for(const id of ["virus","logros","traiciones","policia","sacrificios","rechazos","pactos","traicionado",
    "encargos","fallos","casino","derrotas","elecciones","hardcore","inmune","completo"]){
    const caso=structuredClone(s);
    if(id==="inmune") caso.personas[0].exposiciones=3;
    else if(id==="completo") caso.personas.slice(1).forEach(j=>j.rondas--);
    else caso.personas[0][id]=2;
    for(const nivel of ["basica","gamberra","sin_filtro","cancelable"]){
      for(valor of [0,.999]) assert(premios(caso,nivel).find(x=>x.id===id)?.frase);
    }
  }
  p.policia=p.virus=p.traiciones=1;
  assert.deepEqual(premios(s),[]);
});

test("hasta seis premios, dos por persona y sin sustituir a un ganador por el segundo",()=>{
  const s=grupo(60);
  Object.assign(s.personas[0],{logros:4,virus:3,traiciones:5,policia:4});
  Object.assign(s.personas[1],{logros:2,elecciones:2,sacrificios:2});
  Object.assign(s.personas[2],{rechazos:2,pactos:3});
  Object.assign(s.personas[3],{casino:2,derrotas:3});
  const lista=premios(s);
  assert.equal(lista.length,6);
  for(const p of s.personas) assert(lista.filter(x=>x.nombres.includes(p.nombre)).length<=2);
  for(const x of lista) assert.equal(x.nombres[0],s.personas.find(p=>p[x.id]===Math.max(...s.personas.map(j=>j[x.id]??0))).nombre);
});

test("los mensajes cambian en los siete tramos de duración",t=>{
  t.mock.method(Math,"random",()=>0);
  const inicios=[5,11,26,51,76,101,151];
  assert.equal(new Set(inicios.map(mensajeFinal)).size,7);
  for(let i=1;i<inicios.length;i++) assert.equal(mensajeFinal(inicios[i]-1),mensajeFinal(inicios[i-1]));
});
