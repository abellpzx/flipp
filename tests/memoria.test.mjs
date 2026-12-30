import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearMotor} from "../js/motor/motor.js";
import {historialLocal, CLAVE_HISTORIAL} from "../js/almacenamiento/memoria.js";
import {nivelesHumor,nivelesHot} from "../js/motor/humor.js";

const datos = leerCartas(fuente);
const config = {jugadores:["Ana","Leo","Sara","Eva","Luis","Mario"],categorias:["mas_probable"],humor:"sin_filtro",hot:0};
const carta = (id,texto="Prueba")=>({id,texto,categorias:["mas_probable"],humor:1,hot:0});
const abrir = d=>crearMotor(d,undefined,historialLocal);

function dispositivo(t) {
  const anterior = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  const disco = new Map();
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>disco.get(k),setItem:(k,v)=>disco.set(k,v),removeItem:k=>disco.delete(k)
  }});
  t.after(()=>anterior ? Object.defineProperty(globalThis,"localStorage",anterior) : delete globalThis.localStorage);
  let semilla=985;
  t.mock.method(Math,"random",()=>((semilla=(Math.imul(1664525,semilla)+1013904223)>>>0)/4294967296));
  return disco;
}

test("tres partidas de 50 cartas sin repetir ID al reabrir en los ocho modos",t=>{
  const disco = dispositivo(t);
  for (const humor of nivelesHumor) for (const hot of nivelesHot) {
    disco.clear();
    const ids = new Set();
    for (let partida=1;partida<=3;partida++) {
      const m = abrir(datos);
      m.iniciar({...config,categorias:Object.keys(datos.categorias),humor:humor.id,hot:hot.id,cantidad_castigo:"normal"});
      for (let paso=0;ids.size<partida*50;paso++) {
        assert(paso<200);
        const c = m.siguienteCarta(1);
        if (c.tipo!=="normal") continue;
        assert(!ids.has(c.id),c.id);
        assert(c.humor<=humor.pesos.length && c.hot<hot.pesos.length);
        ids.add(c.id);
      }
      m.finalizar();
      assert.equal(historialLocal.leer().partida,partida);
      assert.equal(historialLocal.leer().reloj,partida*50);
    }
  }
});

test("las palabras se comparten entre listas, sin registrar nombres ni duplicar al restaurar o saltar",t=>{
  const disco = dispositivo(t);
  const d = {...datos,variables:{animal:{1:["Gato"]},otra:{1:["gato","perro"]}},
    cartas:[carta("uno","{J1} {animal}"),{...carta("dos","{otra}"),categorias:["accion"]}]};
  const m = abrir(d);
  m.iniciar(config);
  const primera = m.siguienteCarta();
  const estado = JSON.parse(JSON.stringify(m.exportar()));
  const otro = abrir(d);
  otro.restaurar(config,estado);
  assert.equal(historialLocal.leer().reloj,1);
  otro.saltarCarta(primera);
  assert.equal(historialLocal.leer().reloj,2);
  const siguiente = abrir(d);
  siguiente.iniciar({...config,categorias:["accion"],jugadores:["Luis","Eva"]});
  assert.equal(siguiente.siguienteCarta().texto,"perro");
  const h = historialLocal.leer();
  assert.equal(h.partida,2);
  assert.equal(h.palabras.length,2);
  for (const nombre of config.jugadores) assert(!disco.get(CLAVE_HISTORIAL).includes(nombre));
  disco.set("ajustes","conservar");
  assert(siguiente.borrarHistorial());
  assert.equal(historialLocal.leer(),null);
  assert.equal(disco.get("ajustes"),"conservar");
  siguiente.iniciar(config);
  siguiente.siguienteCarta();
  assert.equal(historialLocal.leer().reloj,1);
});

test("una plantilla que alcanza tres niveles se consume una sola vez, incluso sin Hot",t=>{
  dispositivo(t);
  const d = {...datos,variables:{animal:{1:["a"],2:["b"],3:["c","d"]}},
    cartas:[carta("multi","{animal}"),...Array.from({length:12},(_,i)=>carta("base"+i))]};
  const m = abrir(d);
  m.iniciar(config);
  const ids = new Set();
  for (const _ of d.cartas) ids.add(m.siguienteCarta().id);
  assert.equal(ids.size,d.cartas.length);
});

test("si se agota una lista de nivel tres, otra puede elevar la carta",t=>{
  dispositivo(t);
  const d = {...datos,variables:{animal:{1:["a"],3:["raro"]},lugar:{1:["b"],3:["nuevo"]}},
    cartas:[carta("uno","{animal}"),carta("dos","{animal}|{lugar}")]};
  const m = crearMotor(d,()=> (_nivel,_libre,turno)=>({
    carta:d.cartas[turno-1],humor:3,elevan:turno===1 ? ["{animal}"] : ["{animal}","{lugar}"]
  }),historialLocal);
  m.iniciar(config);
  assert.equal(m.siguienteCarta().texto,"raro");
  assert.equal(m.siguienteCarta().texto,"a|nuevo");
});

test("un historial corrupto o sin cuota no bloquea la partida ni su recuperación",t=>{
  const disco = dispositivo(t);
  disco.set(CLAVE_HISTORIAL,"{");
  localStorage.setItem=()=>{throw Error("sin espacio");};
  const d = {...datos,cartas:[carta("a","{animal}"),carta("b","{animal}")],variables:{animal:{1:["uno","dos"]}}};
  const m=abrir(d);
  m.iniciar(config);
  const a=m.siguienteCarta();
  const otro=abrir(d);
  otro.restaurar(config,JSON.parse(JSON.stringify(m.exportar())));
  const b=otro.siguienteCarta();
  assert.notEqual(a.id,b.id);
  assert.notEqual(a.texto,b.texto);
});
