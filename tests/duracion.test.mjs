import test from "node:test";
import assert from "node:assert/strict";
import { crearPreferencias, CLAVE_STORAGE, normalizarMaxRondas, opcionesRondas } from "../js/almacenamiento/storage.js";

test("duración de partida: 60 por defecto y cuatro opciones válidas",()=>{
  assert.deepEqual(opcionesRondas,[30,60,100,0]);
  for(const n of opcionesRondas) {
    assert.equal(normalizarMaxRondas(n),n);
    assert.equal(normalizarMaxRondas(String(n)),n);
  }
  for(const invalido of [undefined,null,"",false,true,20,-1,120,"sin_limite",{},[]]) {
    assert.equal(normalizarMaxRondas(invalido),60);
  }
});

test("la duración se migra desde preferencias antiguas y conserva la última elección",t=>{
  const valores=new Map([[CLAVE_STORAGE,JSON.stringify({jugadores:["Ana","Pablo"]})]]);
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>valores.get(k),setItem:(k,v)=>valores.set(k,v)
  }});
  t.after(()=>anterior ? Object.defineProperty(globalThis,"localStorage",anterior) : delete globalThis.localStorage);
  const data={cartas:[{categorias:["mas_probable"]}],categorias:{mas_probable:{}}};
  let prefs=crearPreferencias(data);
  assert.equal(prefs.ajustes.max_rondas,60);
  for(const n of [30,100,0,60]) {
    prefs.ajustes.max_rondas=n;
    prefs.guardar();
    prefs=crearPreferencias(data);
    assert.equal(prefs.ajustes.max_rondas,n);
    assert.equal(typeof prefs.ajustes.max_rondas,"number");
    assert.deepEqual(prefs.jugadores,["Ana","Pablo"]);
  }
});

import { fuenteRegional } from "../scripts/datos.mjs";
import "../js/motor/mazo.js";
import { crearMotor } from "../js/motor/motor.js";
import { crearEscenario } from "./escenarios.mjs";
import { CLAVE_PARTIDA, leerSesion, crearEstadisticas, registrarCarta } from "../js/almacenamiento/sesion.js";

const datos=leerCartas(await fuenteRegional());
const config={jugadores:["Ana","Pablo","Leo","Eva","Luz","Max"],categorias:["mas_probable"],humor:"sin_filtro",hot:1};
const buscar=id=>datos.cartas.find(c=>c.id===id);

test("el motor detiene las rondas 30, 60 y 100 sin consumir otra carta; cero no limita",()=>{
  for (const limite of [30,60,100,0]) {
    const m=crearMotor(datos);
    m.iniciar(config);
    const total=limite || 105;
    for (let i=1;i<=total;i++) {
      const c=m.siguienteCarta(undefined,{},limite);
      assert.equal(c.tipo,"normal");
      assert.equal(c.turno,i);
    }
    const estado=m.exportar();
    if (limite) {
      assert.deepEqual(m.siguienteCarta(undefined,{},limite),{tipo:"fin_rondas",turno:limite});
      assert.deepEqual(m.exportar(),estado);
      const restaurado=crearMotor(datos);
      restaurado.restaurar(config,structuredClone(estado));
      assert.deepEqual(restaurado.siguienteCarta(undefined,{},limite),{tipo:"fin_rondas",turno:limite});
      assert.equal(restaurado.siguienteCarta(undefined,{},0).turno,limite+1);
    }
    assert.equal(m.siguienteCarta(undefined,{},0).turno,total+1);
  }
});

test("en la última ronda se muestran todos los cierres vencidos sin sumar rondas",()=>{
  const m=crearEscenario({...datos,cartas:[
    buscar("mas_probable_001"),
    {...buscar("regla_global_009"),duracion:3,turnoFijo:28},
    {...buscar("virus_001"),duracion:2,turnoFijo:29},
    {...buscar("accion_001"),duracion:1,turnoFijo:30}
  ]});
  m.iniciar(config);
  const stats=crearEstadisticas();
  for(let i=1;i<=30;i++) {
    const c=m.siguienteCarta(undefined,{},30);
    assert.equal(c.turno,i);
    assert.equal(c.tipo,"normal");
    registrarCarta(stats,c,config.jugadores);
  }
  const cierre=m.siguienteCarta(undefined,{},30);
  assert.equal(cierre.tipo,"cierre");
  assert.equal(cierre.turno,30);
  assert.ok(cierre.id.startsWith("accion_001"));
  assert.equal(cierre.resultados.length,2);
  for (const c of [cierre,...cierre.resultados]) {
    assert.equal(c.turno,30);
    assert.equal(c.tipo,"cierre");
    registrarCarta(stats,c,config.jugadores);
  }
  assert.equal(stats.rondas,30);
  assert.deepEqual(m.siguienteCarta(undefined,{},30),{tipo:"fin_rondas",turno:30});
  assert.equal(m.siguienteCarta(undefined,{},0).turno,31);
});

test("saltar la última carta conserva los cierres de otros efectos",()=>{
  const m=crearEscenario({...datos,cartas:[
    buscar("mas_probable_001"),
    {...buscar("regla_global_009"),duracion:2,turnoFijo:29},
    {...buscar("accion_001"),duracion:1,turnoFijo:30}
  ]});
  m.iniciar(config);
  for(let i=1;i<30;i++) m.siguienteCarta(undefined,{},30);
  const carta=m.siguienteCarta(undefined,{},30);
  const cierre=m.saltarCarta(carta,30);
  assert.equal(cierre.tipo,"cierre");
  assert.ok(cierre.id.startsWith("regla_global_009"));
  assert.equal(cierre.turno,30);
  assert.equal(cierre.resultados.length,0);
  assert.deepEqual(m.siguienteCarta(undefined,{},30),{tipo:"fin_rondas",turno:30});
});

test("el recorrido ordenado de Admin no queda limitado",()=>{
  const m=crearMotor(datos);
  m.iniciar({...config,enOrden:true});
  for(let i=1;i<=5;i++) assert.equal(m.siguienteCarta(undefined,{},1).turno,i);
  assert.equal(m.siguienteCarta(undefined,{},1),null);
});

test("el lector conserva el aviso y la continuación y migra sesiones antiguas",t=>{
  const sesion={fecha:Date.now(),config:{...config,max_rondas:30},tiempo:0,
    motor:{turno:30,colas:[]},pantalla:{turno:30},stats:crearEstadisticas(),
    estadoJuego:{pasos:[],azar:[]},resultados:[],estadoLimite:"pendiente"};
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>k===CLAVE_PARTIDA ? JSON.stringify(sesion) : null,removeItem(){}
  }});
  t.after(()=>anterior ? Object.defineProperty(globalThis,"localStorage",anterior) : delete globalThis.localStorage);
  assert.equal(leerSesion().estadoLimite,"pendiente");
  sesion.estadoLimite="continuado";
  assert.equal(leerSesion().estadoLimite,"continuado");
  assert.equal(leerSesion().config.max_rondas,30);
  delete sesion.estadoLimite;
  sesion.motor.turno=sesion.pantalla.turno=31;
  assert.equal(leerSesion().estadoLimite,"continuado");
  delete sesion.config.max_rondas;
  assert.equal(leerSesion().config.max_rondas,0);
});
