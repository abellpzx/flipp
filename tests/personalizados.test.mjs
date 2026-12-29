import test from "node:test";
import assert from "node:assert/strict";
import { catalogo, compilar, nuevaCarta, nuevoMazo } from "../personalizados/modelo.js";
import { crearMotor } from "../js/motor.js";

const datos=()=>({cartas:[],categorias:{},variables:{objeto:{1:["un sofá"],4:["un ataúd"]},picante:{hot:1,2:["ejemplo"]}}});
const config=m=>({categorias:[m.id],jugadores:["Lola","Ana","Paco","Leo","Sofía"],humor:"basica",tipo_castigo:"trago"});
test("los cambios de catálogo se aplican sin recargar ni duplicar cartas",()=>{
  const base=datos(),editor=catalogo(base),motor=crearMotor(base);
  const m=nuevoMazo();
  m.listas.push({clave:"casa",valores:["el piso"]});
  m.frecuencia=4;
  m.cartas.push({...nuevaCarta(),texto:"<j1> <j5> <j1> <c:1> <c:2-4> <objeto> <casa>",detalle:"<t:12> <c>"});
  editor.aplicar([m]);
  editor.aplicar([m]);
  assert.equal(base.categorias[m.id].peso,4);
  assert.equal(base.cartas.length,1);
  assert.throws(()=>motor.iniciar({...config(m),jugadores:["A","B"]}));
  motor.iniciar(config(m));
  const pantalla=motor.siguienteCarta();
  const jugadores=pantalla.fragmentos.filter(x=>x.tipo==="jugador").map(x=>x.valor);
  assert.equal(jugadores[0],jugadores[2]);
  assert.notEqual(jugadores[0],jugadores[1]);
  assert.match(pantalla.texto,/1 trago [234] tragos un sofá el piso/);
  assert.match(pantalla.detalle.texto,/12 s [2-5] tragos/);
  assert.equal(pantalla.detalle.fragmentos[0].tipo,"timer");
  editor.aplicar([]);
  assert.equal(base.cartas.length,0);
  assert.deepEqual(base.variables,datos().variables);
  assert.throws(()=>motor.iniciar(config(m)));
});

test("las cartas personalizadas de nivel 2 se conservan solo en Modo Picante",()=>{
  const base=datos(),editor=catalogo(base);
  const m=nuevoMazo();
  m.cartas.push({...nuevaCarta(),texto:"Prueba",hot:2});
  editor.aplicar([m]);
  assert.equal(base.cartas[0].hot,1);
  const motor=crearMotor(base);
  assert.throws(()=>motor.iniciar(config(m)),/disponibles/);
  motor.iniciar({...config(m),hot:1});
  assert.equal(motor.siguienteCarta().hot,1);
});

test("cada mazo conserva su lista y respeta los filtros de humor y Modo Picante",()=>{
  const base=datos(),editor=catalogo(base);
  const mazos=["A","B"].map(nombre=>{
    const m=nuevoMazo();
    m.listas.push({clave:"sitio",valores:[nombre]});
    m.cartas.push({...nuevaCarta(),texto:"<sitio>"},{...nuevaCarta(),texto:"<picante>"});
    return m;
  });
  editor.aplicar(mazos);
  const motor=crearMotor(base);
  motor.iniciar({...config(mazos[0]),categorias:mazos.map(m=>m.id),enOrden:true});
  assert.equal(motor.siguienteCarta().texto,"A");
  assert.equal(motor.siguienteCarta().texto,"B");
  assert.equal(motor.siguienteCarta(),null);
  const filtrada=base.cartas[1];
  assert.equal(filtrada.humor,2);
  assert.equal(filtrada.hot,1);
});

test("el editor rechaza marcadores rotos, rangos imposibles y dos relojes",()=>{
  const m=nuevoMazo();
  const convertir=(texto,detalle="")=>compilar(m,{...nuevaCarta(),texto,detalle},datos().variables);
  for(const s of ["","<j21>","{J1}","<constructor>","<j1","<t:0>","<c:9-2>","<c:0>","<lista_inexistente>"]) {
    assert.throws(()=>convertir(s));
  }
  assert.throws(()=>convertir("<t>","<t:5>"));
  assert.equal(convertir("<J2> <t>").texto,"{J2} {timer:15}");
});
