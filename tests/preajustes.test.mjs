import test from "node:test";
import assert from "node:assert/strict";
import { crearPreajustes, CLAVE_PREAJUSTES, normalizarPreajuste } from "../js/almacenamiento/preajustes.js";

function memoria() {
  const datos=new Map();
  return {getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
}

test("los modos guardados persisten, validan nombres y conservan la selección al renombrar",()=>{
  const storage=memoria();
  let prefs=crearPreajustes(storage);
  assert.equal(prefs.guardar("modos",{nombre:"  Fiesta  ",mazos:["caos","yo_nunca","caos"],hot:1}),"ok");
  assert.equal(prefs.guardar("modos",{nombre:"fiesta",mazos:["dilema"]}),"nombre");
  assert.equal(prefs.guardar("modos",{nombre:"Otro",mazos:["yo_nunca","caos"],hot:1}),"mezcla");
  prefs=crearPreajustes(storage);
  const [original]=prefs.listar("modos");
  assert.deepEqual(original,{nombre:"Fiesta",mazos:["caos","yo_nunca"],hot:1});
  assert.equal(prefs.guardar("modos",{...original,nombre:"Noche"},original),"ok");
  assert.equal(crearPreajustes(storage).listar("modos")[0].nombre,"Noche");
});

test("migra el grupo del menú y las instantáneas antiguas sin perder jugadores",()=>{
  const storage=memoria();
  storage.setItem(CLAVE_PREAJUSTES,JSON.stringify({grupos:[{nombre:"Amigos",jugadores:["Pablo","Eva"]}]}));
  const prefs=crearPreajustes(storage,["Ana","Luis"]);
  assert.deepEqual(prefs.grupoActivo().jugadores,["Ana","Luis"]);
  assert.deepEqual(prefs.listar("grupos").map(g=>g.nombre),["Mi grupo","Amigos"]);
  assert.notEqual(prefs.listar("grupos")[0].id,prefs.listar("grupos")[1].id);
  assert.ok(prefs.persistir());
  assert.equal(crearPreajustes(storage,["Otro"]).grupoActivo().nombre,"Mi grupo");
});

test("crear, editar y cambiar grupos conserva el grupo activo y sus colores",()=>{
  const storage=memoria(), prefs=crearPreajustes(storage,["Ana","Luis"]);
  const inicial=prefs.grupoActivo().id;
  assert.equal(prefs.guardarGrupo({nombre:"Amigos",jugadores:[],color:"#FF98BD"}),"ok");
  assert.equal(prefs.grupoActivo().nombre,"Amigos");
  assert.ok(prefs.guardarJugadores([" ana ","pablo","Ana"]));
  assert.deepEqual(prefs.grupoActivo().jugadores,["Ana","Pablo"]);
  const amigos=prefs.grupoActivo().id;
  assert.ok(prefs.activarGrupo(inicial));
  assert.deepEqual(prefs.grupoActivo().jugadores,["Ana","Luis"]);
  assert.equal(prefs.guardarGrupo({nombre:"mi grupo",jugadores:[]},amigos),"nombre");
  assert.equal(prefs.guardarGrupo({nombre:"Casa",jugadores:["Ana","Pablo"],color:"#FFCB73"},amigos),"ok");
  assert.equal(prefs.grupoActivo().id,inicial);
  const restaurado=crearPreajustes(storage);
  assert.equal(restaurado.grupoActivo().id,inicial);
  assert.ok(restaurado.activarGrupo(amigos));
  assert.equal(restaurado.grupoActivo().color,"#FFCB73");
  assert.ok(restaurado.eliminarGrupo(amigos));
  assert.equal(restaurado.grupoActivo().id,inicial);
  assert.equal(restaurado.eliminarGrupo(inicial),false);
  assert.ok(restaurado.guardarJugadores([]));
  assert.deepEqual(crearPreajustes(storage).grupoActivo().jugadores,[]);
  assert.equal(normalizarPreajuste("grupos",{nombre:"G",jugadores:Array.from({length:25},(_,i)=>"Jugador "+i)}).jugadores.length,20);
});

test("los datos dañados y los fallos de escritura no modifican las listas de modos",()=>{
  const storage=memoria();
  storage.setItem(CLAVE_PREAJUSTES,'{"modos":[null,{"nombre":"X","mazos":[]}],"grupos":false}');
  const prefs=crearPreajustes({getItem:storage.getItem,setItem(){throw Error("sin espacio");}});
  assert.equal(prefs.guardar("modos",{nombre:"X",mazos:["caos"]}),"almacen");
  assert.deepEqual(prefs.listar("modos"),[]);
  assert.equal(prefs.guardarJugadores(["Ana"]),false);
  assert.deepEqual(prefs.grupoActivo().jugadores,["Ana"]);
});

test("una sesión puede cambiar los jugadores sin alterar el grupo habitual",async()=>{
  const {crearPreferencias,CLAVE_STORAGE}=await import("../js/almacenamiento/storage.js");
  const storage=memoria();
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:storage});
  try {
    storage.setItem(CLAVE_STORAGE,JSON.stringify({jugadores:["Ana","Pablo"]}));
    const data={cartas:[],categorias:{}};
    const prefs=crearPreferencias(data);
    prefs.preajustes.persistir();
    prefs.jugadores.splice(0,2,"Eva","Luis");
    prefs.guardar();
    assert.deepEqual(crearPreferencias(data).jugadores,["Ana","Pablo"]);
    assert.deepEqual(prefs.preajustes.grupoActivo().jugadores,["Ana","Pablo"]);
  } finally {
    if(anterior) Object.defineProperty(globalThis,"localStorage",anterior);
    else delete globalThis.localStorage;
  }
});
