import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearMotor} from "../js/motor/motor.js";
import {crearEscenario} from "./escenarios.mjs";
import {premios} from "../js/resultados/resumen.js";
import {memoriaCaos,crearEstadisticas,registrarCarta,registrarEleccion,registrarResultado,registrarSalto,crearBloqueo,
  leerSesion,guardarSesion,borrarSesion} from "../js/almacenamiento/sesion.js";

const datos=leerCartas(fuente);
const config={jugadores:["Ana","Leo","Cris","Sara"],categorias:["mas_probable"],humor:"sin_filtro",hot:1};
const copia=x=>JSON.parse(JSON.stringify(x));
const buscar=id=>datos.cartas.find(c=>c.id===id);
function partida(...ids) {
  const cartas=ids.map((id,i)=>({...buscar(id),turnoFijo:i+1,duracion:5}));
  const m=crearEscenario({...datos,cartas:[...cartas,buscar("mas_probable_001")]});
  m.iniciar(config);
  return m;
}

test("un guardado conserva efectos, barajas y reparto en 150 rondas",t=>{
  let seed=44;
  t.mock.method(Math,"random",()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  const opciones={...config,categorias:Object.keys(datos.categorias),cantidad_castigo:"fuerte",progresivo:true};
  const m=crearMotor(datos),otro=crearMotor(datos);
  m.iniciar(opciones);
  let c=m.siguienteCarta();
  while(c.turno<150) {
    otro.restaurar(opciones,copia(m.exportar()));
    const anterior=seed;
    c=m.siguienteCarta(1);
    seed=anterior;
    assert.deepEqual(copia(otro.siguienteCarta(1)),copia(c));
  }
});

test("los papeles de autoridad cuentan para el premio a partir de tres apariciones",()=>{
  const m=partida("especial_008");
  const s=crearEstadisticas();
  const c=m.siguienteCarta();
  registrarCarta(s,c,config.jugadores);
  const siguiente=m.siguienteCarta();
  registrarCarta(s,siguiente,config.jugadores);
  assert.equal(s.personas.reduce((total,p)=>total+(p.autoridad??0),0),1);
  assert(!premios(s).some(p=>p.id==="autoridad"));
  registrarCarta(s,{...c,turno:3},config.jugadores);
  assert(!premios(s).some(p=>p.id==="autoridad"));
  registrarCarta(s,{...c,turno:4},config.jugadores);
  registrarCarta(s,{tipo:"normal",fragmentos:[],turno:5},config.jugadores);
  assert(premios(s).some(p=>p.id==="autoridad"));
});

test("saltar cancela la carta actual y conserva los efectos anteriores sin inventar resultados",()=>{
  for (const id of ["virus_001","virus_066","accion_002","especial_021","especial_014","especial_008","cultura_general_016"]) {
    const m=partida("regla_global_085",id);
    const s=crearEstadisticas();
    registrarCarta(s,m.siguienteCarta(),config.jugadores);
    const antes=copia(s);
    const carta=m.siguienteCarta();
    assert.equal(carta.id,id);
    registrarCarta(s,carta,config.jugadores);
    const nueva=m.saltarCarta(carta);
    assert.deepEqual(nueva.efectosVisibles.map(e=>e.categoria),["regla_global"]);
    registrarSalto(s,carta,config.jugadores);
    assert.equal(nueva.turno,3);
    assert.deepEqual(m.exportar().activos.map(([id])=>id),["regla_global_085"]);
    assert.equal(m.exportar().decidir,null);
    assert.equal(s.rondas,2);
    assert.equal(s.virus+s.traiciones+s.bombas+s.misiones,0);
    for (const [i,p] of s.personas.entries()) {
      assert.equal(p.apariciones,antes.personas[i].apariciones);
      assert.equal(p.rondas,2);
      assert(!p.autoridad && !p.virus && !p.encargos && !p.exposiciones);
    }
  }
});

test("el desglose cuenta una categoría por ronda, incluidos los saltos y sin duplicar cierres o recargas",()=>{
  const grupo=config.jugadores;
  const s=crearEstadisticas();
  const carta={tipo:"normal",turno:1,categoriaPrincipal:"especial",categorias:["especial","basica"],fragmentos:[]};
  registrarCarta(s,carta,grupo);
  registrarSalto(s,carta,grupo);
  const guardado=copia(s);
  registrarCarta(guardado,carta,grupo);
  registrarCarta(guardado,{...carta,turno:2,categoriaPrincipal:"castigo_maximo"},grupo);
  registrarCarta(guardado,{...carta,turno:2,tipo:"cierre"},grupo);
  registrarCarta(guardado,{...carta,turno:3},grupo);
  assert.deepEqual(guardado.porCategoria,{especial:2,castigo_maximo:1});
  assert.equal(guardado.rondas,3);
  delete guardado.porCategoria;
  registrarCarta(guardado,{...carta,turno:4},grupo);
  assert.deepEqual(guardado.porCategoria,{especial:1});
});

test("saltar respeta un cierre pendiente de otra carta",()=>{
  const m=partida("virus_004","mas_probable_002","mas_probable_003","mas_probable_004","especial_021");
  for(let i=1;i<=4;i++) m.siguienteCarta();
  const fin=m.saltarCarta(m.siguienteCarta());
  assert.equal(fin.etiqueta,"FIN DE VIRUS");
  assert.equal(fin.turno,5);
  assert.equal(m.siguienteCarta().turno,6);
});

test("recuperar una partida antigua reconstruye los avisos sin copiar la pista",()=>{
  const m=partida("virus_066");
  const carta=m.siguienteCarta();
  const pantalla={efectosVisibles:[]}, pendiente={efectosVisibles:[]};
  m.restaurar(config,copia(m.exportar()),[pantalla,pendiente]);
  for (const p of [pantalla,pendiente]) {
    assert.deepEqual(p.efectosVisibles,carta.efectosVisibles);
    assert.equal(p.efectosVisibles[0].rondas,5);
    assert(!JSON.stringify(p).includes(carta.pista.split("\n")[0]));
  }
});

test("al salir se cancelan el virus compartido y la misión del ausente, sin reiniciar",()=>{
  const m=partida("virus_001","virus_066");
  const a=m.siguienteCarta(),b=m.siguienteCarta();
  const ausentes=[a.afectados[0],b.protagonistas[0]];
  const jugadores=config.jugadores.filter(j=>!ausentes.includes(j));
  assert.throws(()=>m.cambiarJugadores({...config,jugadores:["Ana"]},b,[]));
  m.cambiarJugadores({...config,jugadores},b,[]);
  assert.equal(m.exportar().activos.length,0);
  assert.equal(b.efectosVisibles.length,0);
  assert.equal(m.siguienteCarta().turno,3);
});

test("al cambiar el grupo y restaurar se conserva la elección del giro",()=>{
  const m=partida("accion_002");
  const c=m.siguienteCarta();
  const opciones={...config,jugadores:[...config.jugadores,"Bea"]};
  m.cambiarJugadores(opciones,c,[]);
  assert.equal(c.opciones.at(-1),"Bea");
  m.restaurar(opciones,copia(m.exportar()));
  m.siguienteCarta(c.opciones.indexOf("Bea"));
  for(let i=3;i<=5;i++) m.siguienteCarta();
  assert.match(m.siguienteCarta().texto,/Bea/);
});

test("los cierres y las recargas no duplican estadísticas y se reconoce al reincorporado",()=>{
  const s=crearEstadisticas();
  for(let i=1;i<=6;i++){
    const c={tipo:"normal",turno:i,fragmentos:[{tipo:"jugador",valor:"Ana"}]};
    registrarCarta(s,c,["Ana",i===1?"leo":"Leo",...(i===6?["Sara"]:[])]);
    registrarCarta(s,c,["Ana","Leo"]);
    registrarCarta(s,{tipo:"cierre",turno:i},[]);
  }
  registrarResultado(s,{juego:"traidor",protagonistas:["Ana","Leo"]},{traidores:["Ana","Leo"]});
  registrarResultado(s,{juego:"mision"},{logro:"Leo"});
  registrarResultado(s,{juego:"bomba"});
  assert.deepEqual([s.rondas,s.personas.length,s.traiciones,s.logros,s.bombas],[6,3,2,1,1]);
  assert.equal(s.personas[0].apariciones,6);
  assert(!premios(s).some(p=>p.id==="ausencias"));
  assert.deepEqual(premios(s).find(p=>p.id==="logros").nombres,["leo"]);
});

test("la intensidad Hardcore antigua pasa a Fuerte sin activar el mazo",t=>{
  const s={config:{...config,cantidad_castigo:"hardcore"},stats:{...crearEstadisticas(),intensidad:"hardcore"},
    motor:{turno:1,colas:[]},pantalla:{turno:1,intensidad:"hardcore"},fecha:Date.now(),
    tiempo:0,estadoJuego:{pasos:[],azar:[]},resultados:[{intensidad:"hardcore"}]};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>JSON.stringify(s)}});
  t.after(()=>delete globalThis.localStorage);
  const partida=leerSesion();
  assert.equal(partida.config.cantidad_castigo,"fuerte");
  assert.deepEqual(partida.config.categorias,config.categorias);
  for (const vista of [partida.stats,partida.pantalla,...partida.resultados]) assert.equal(vista.intensidad,"fuerte");
});

test("la recuperación elimina la opción antigua sin perder a un jugador llamado Pasar",t=>{
  const s={config,stats:crearEstadisticas(),motor:{turno:1,colas:[],decidir:{candidatos:["Leo","Pasar"]}},
    pantalla:{turno:1,tipo:"normal",opciones:["Elige","Leo","Pasar","Pasar"]},fecha:Date.now(),
    tiempo:0,estadoJuego:{pasos:[],azar:[]},resultados:[],eleccion:3};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>JSON.stringify(s)}});
  t.after(()=>delete globalThis.localStorage);
  assert.deepEqual(leerSesion().pantalla.opciones,["Elige","Leo","Pasar"]);
  assert.equal(leerSesion().eleccion,0);
  s.eleccion=2;
  assert.equal(leerSesion().eleccion,2);
});

test("caducidad de doce horas, borrado y almacenamiento no disponible",t=>{
  let valor=null,fecha=100;
  t.mock.method(Date,"now",()=>fecha);
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    setItem:(k,v)=>{valor=v;},getItem:()=>valor,removeItem:()=>{valor=null;}
  }});
  t.after(()=>delete globalThis.localStorage);
  const s={config,stats:crearEstadisticas(),motor:{turno:1,colas:[]},pantalla:{turno:1},
    tiempo:0,estadoJuego:{pasos:[],azar:[]},resultados:[]};
  assert(guardarSesion(s));
  fecha+=12*3600000-1;
  assert(leerSesion());
  fecha++;
  assert.equal(leerSesion(),null);
  assert.equal(valor,null);
  guardarSesion(s);
  borrarSesion();
  assert.equal(leerSesion(),null);
  delete globalThis.localStorage;
  assert.equal(guardarSesion(s),false);
  assert.equal(leerSesion(),null);
});

test("bloqueo de pantalla al jugar, volver a primer plano y salir",async t=>{
  let peticiones=0,liberaciones=0;
  globalThis.document={hidden:false};
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"navigator");
  Object.defineProperty(globalThis,"navigator",{configurable:true,value:{wakeLock:{request:async tipo=>{
    assert.equal(tipo,"screen");
    peticiones++;
    return {addEventListener(){},async release(){liberaciones++;}};
  }}}});
  t.after(()=>{delete globalThis.document;if(anterior)Object.defineProperty(globalThis,"navigator",anterior);else delete globalThis.navigator;});
  const activar=crearBloqueo();
  await activar(true);
  await activar(true);
  document.hidden=true;
  await activar(true);
  document.hidden=false;
  await activar(true);
  await activar(false);
  assert.deepEqual([peticiones,liberaciones],[2,2]);
  navigator.wakeLock.request=async()=>{throw Error("Denegado");};
  await activar(true);
});

test("las parejas se conservan al invertir el orden y se deshacen al saltar",()=>{
  const s=crearEstadisticas();
  for(let turno=1;turno<=5;turno++) {
    const c={tipo:"normal",turno,hot:1,fragmentos:[],papeles:{romance:turno%2?["Ana","Leo"]:["Leo","Ana"]}};
    registrarCarta(s,c,config.jugadores);
    registrarCarta(s,c,config.jugadores);
    if(turno>3) registrarSalto(s,c,config.jugadores);
  }
  assert.equal(s.hot,3);
  assert.equal(s.personas[0].romance,3);
  assert.deepEqual(premios(copia(s)).find(p=>p.id==="tension").nombres,["Ana","Leo"]);
});

test("el juicio incluye al defensor y al juez del detalle sin duplicar menciones",()=>{
  const s=crearEstadisticas(),m=partida("accion_027");
  const c=m.siguienteCarta();
  registrarCarta(s,c,config.jugadores);
  for(const rol of ["acusado","discurso","autoridad"]) {
    const p=s.personas.find(j=>j.nombre===c.papeles[rol][0]);
    assert.equal(p[rol],1);
    assert.equal(p.apariciones,1);
  }
});

test("Roast registra la elección del funeral, los piques y los saltos sin inventar votos",()=>{
  for (const id of ["roast_048","roast_049","roast_050","roast_051","roast_052","roast_066"]) {
    const m=crearMotor({...datos,cartas:[buscar(id)]});
    m.iniciar({...config,categorias:["roast"]});
    const c=m.siguienteCarta(), s=crearEstadisticas();
    const contar=rol=>s.personas.reduce((total,p)=>total+(p[rol]??0),0);
    registrarCarta(s,c,config.jugadores);
    registrarCarta(s,c,config.jugadores);
    if(c.opciones) {
      registrarEleccion(s,c,1);
      assert.equal(s.personas.find(p=>p.nombre===c.opciones[1]).hater,1);
    }
    if(c.id==="roast_048"||c.id==="roast_049") {
      registrarCarta(s,m.siguienteCarta(1),config.jugadores);
    }
    const total=id==="roast_052"?0:["roast_051","roast_066"].includes(id)?2:1;
    assert.equal(contar("hater"),total,id);
    assert.equal(contar("objetivo"),total,id);
    const salto=crearEstadisticas();
    registrarCarta(salto,c,config.jugadores);
    registrarSalto(salto,c,config.jugadores);
    assert.ok(salto.personas.every(p=>!p.hater&&!p.objetivo));
  }
});

test("Caos revela empates guardados y reinicia la ausencia al reaparecer",()=>{
  const s=crearEstadisticas(), grupo=config.jugadores;
  for(let turno=1;turno<=5;turno++) {
    const j=grupo[turno===1?2:turno%2];
    registrarCarta(s,{turno,tipo:"normal",fragmentos:[{tipo:"jugador",valor:j}],
      familia:turno>3?"juicio":"otra",papeles:{acusado:[j]}},grupo);
    if(turno<5) assert.deepEqual(memoriaCaos(s,grupo),{});
  }
  const respuestas=memoriaCaos(s,grupo);
  assert.deepEqual(respuestas,{ausente:["Sara"],protagonista:["Ana","Leo"],juicio:["Ana","Leo"]});
  for(const id of ["caos_053","caos_054","caos_055"]){
    const m=crearMotor({...datos,cartas:[buscar(id)]}), cfg={...config,categorias:["caos"]};
    m.iniciar(cfg);
    const c=m.siguienteCarta(0,respuestas);
    if(id==="caos_053"){
      assert.match(c.texto,/Sara/);
      const anterior=copia(s);
      registrarCarta(anterior,{...c,turno:6},grupo);
      assert.deepEqual(memoriaCaos(anterior,grupo).ausente,["Cris"]);
    } else {
      assert.doesNotMatch(c.texto,/Ana|Leo/);
      m.restaurar(cfg,copia(m.exportar()));
      assert.match(m.siguienteCarta().texto,/Ana y Leo/);
    }
  }
});
test("Modo Picante migra sesiones antiguas sin alterar pantallas ni efectos",t=>{
  const s={config:{...config},stats:crearEstadisticas(),motor:{turno:1,colas:[],activos:[["a",{}],["b",{}]]},
    pantalla:{turno:1,id:"a",hot:2},resultados:[{id:"a_fin_4",hot:2},{id:"b",hot:0}],
    fecha:Date.now(),tiempo:0,estadoJuego:{pasos:[],azar:[]}};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>JSON.stringify(s)}});
  t.after(()=>delete globalThis.localStorage);
  for (const hot of ["hot","muy_hot",1]) {
    s.config.hot=hot;
    const partida=leerSesion();
    assert.equal(partida.config.hot,1);
    assert.deepEqual(partida.pantalla,{turno:1,id:"a",hot:1});
    assert.deepEqual(partida.resultados,[{id:"a_fin_4",hot:1},{id:"b",hot:0}]);
    assert.deepEqual(partida.motor.activos,s.motor.activos);
  }
});
