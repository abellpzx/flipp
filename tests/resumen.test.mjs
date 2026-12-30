import test from "node:test";
import assert from "node:assert/strict";
import {premios,mensajeFinal} from "../js/resultados/resumen.js";
import {crearEstadisticas,registrarCarta,registrarResultado,registrarEleccion} from "../js/almacenamiento/sesion.js";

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
  a.apariciones=25;
  b.rondas=12;b.apariciones=10;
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
  resultado("moneda",{perdedor:"Ana"});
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
  for(const i of [1,1,1,3,0]) registrarEleccion(s,c,i);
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
  for(const id of ["virus","logros","traiciones","sacrificios","traicionado","derrotas","elecciones",
    "hardcore","inmune","actor","discurso","romance","acusado","autoridad","objetivo","hater","tension","rivales"]){
    const caso=structuredClone(s);
    if(id==="inmune") caso.personas[0].exposiciones=5;
    else if(id==="tension" || id==="rivales") caso.parejas={"0-1":{indices:[0,1],[id==="tension"?"romance":id]:3}};
    else caso.personas[0][id]=3;
    if(id==="derrotas") caso.personas[0].casino=4;
    for(const nivel of ["basica","gamberra","sin_filtro"]){
      for(valor of [0,.999]) assert(premios(caso,nivel).find(x=>x.id===id)?.frase);
    }
  }
  p.virus=p.actor=p.hardcore=1;
  assert.deepEqual(premios(s),[]);
});

test("hasta seis premios, dos por persona y sin sustituir a un ganador por el segundo",()=>{
  const s=grupo(120);
  Object.assign(s.personas[0],{logros:4,virus:3,traiciones:5});
  Object.assign(s.personas[1],{logros:2,elecciones:3,sacrificios:2});
  Object.assign(s.personas[2],{actor:3,hater:3});
  Object.assign(s.personas[3],{casino:4,derrotas:3});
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

test("los papeles necesitan tres apariciones, liderazgo claro y respetan los topes",()=>{
  for (const [rondas,tope] of [[19,2],[20,3],[40,4],[80,5],[120,6]]) {
    const s=grupo(rondas),[a,b,c]=s.personas;
    a.actor=2;
    assert.equal(premio(s,"actor"),undefined);
    a.actor=b.actor=3;
    assert.equal(premio(s,"actor"),undefined);
    a.actor=5;b.actor=4;
    assert.equal(premio(s,"actor"),undefined);
    b.actor=3;
    assert.deepEqual(premio(s,"actor").nombres,["Ana"]);
    a.hater=b.objetivo=b.acusado=c.discurso=c.autoridad=4;
    assert.equal(premios(s).length,tope);
  }
});
