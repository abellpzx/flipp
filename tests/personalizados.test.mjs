import test from "node:test";
import assert from "node:assert/strict";
import { catalogo, compilar, nuevaCarta, nuevoMazo } from "../personalizados/modelo.js";
import { crearMotor } from "../js/motor/motor.js";
import { recuperarBorrador, historialEdicion, moverCarta, duplicarCartas, problemasCartas } from "../personalizados/edicion.js";

test("el borrador antiguo recupera la carta pendiente y conserva al autor importado",()=>{
  const c={...nuevaCarta(),texto:"<j1>"};
  const original={...nuevoMazo(),autor:"Ana",importado:true,cartas:[c]};
  const pendiente={...c,texto:"<j2>"};
  const {m,seleccion}=recuperarBorrador(original,{m:{...original,autor:"Otro"},carta:pendiente});
  assert.equal(m.autor,"Ana");assert.equal(m.cartas.length,1);assert.equal(m.cartas[0].texto,"<j2>");
  assert.equal(seleccion,c.id);assert.equal(original.cartas[0].texto,"<j1>");
  const nueva=nuevaCarta();
  assert.equal(recuperarBorrador(original,{m:original,carta:nueva}).m.cartas.length,2);
});

test("el historial permite deshacer y rehacer texto, apariencia, duplicación y orden",()=>{
  const m=nuevoMazo(),a={...nuevaCarta(),texto:"A"},b={...nuevaCarta(),texto:"B"};m.cartas=[a,b];
  let reloj=0;const h=historialEdicion(m,a.id,()=>reloj);
  a.texto="AA";h.registrar(m,a.id,"texto");reloj+=100;
  a.texto="AAA";h.registrar(m,a.id,"texto");
  m.color="#123456";h.registrar(m,a.id);
  const [copia]=duplicarCartas(m,[a.id]);assert.notEqual(copia,a.id);h.registrar(m,copia);
  assert(moverCarta(m,copia,0));h.registrar(m,copia);
  assert.deepEqual(h.deshacer().m.cartas.map(c=>c.id),[a.id,copia,b.id]);
  assert.equal(h.deshacer().m.cartas.length,2);
  assert.equal(h.deshacer().m.color,"#C6A7FF");
  assert.equal(h.deshacer().m.cartas[0].texto,"A");
  assert.equal(h.rehacer().m.cartas[0].texto,"AAA");
  assert.equal(h.rehacer().m.color,"#123456");
  assert.equal(h.rehacer().m.cartas.length,3);
  assert.equal(h.rehacer().m.cartas[0].id,copia);
  assert(!h.puedeRehacer());
});

test("la validación distingue advertencias de duplicados y errores que impiden guardar",()=>{
  const m=nuevoMazo();
  const [a,b,c,d,e]=["Texto"," texto ","<inexistente>","", "<j3>"].map(texto=>({...nuevaCarta(),texto}));
  e.max=2;m.cartas=[a,b,c,d,e];
  const problemas=problemasCartas(m,{});
  assert(problemas.get(a.id).aviso);assert(problemas.get(b.id).aviso);
  for (const carta of [c,d,e]) assert(problemas.get(carta.id).error);
  d.texto="Otro";assert(!problemasCartas(m,{}).has(d.id));
});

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
  assert.match(pantalla.detalle.texto,/12 s [3-7] tragos/);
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

import { exportar, importar, prepararEdicion } from "../personalizados/archivo.js";

test("un archivo .flipp conserva el mazo sin compartir identificadores ni listas locales",async ()=>{
  const original={...nuevoMazo(),nombre:"Peña",autor:"@ana",descripcion:"Una previa",fecha:123,modificado:456,
    frecuencia:4,simbolos:["emoji:🎲","#spark"],listas:[{clave:"sitio",nombre:"Sitio",valores:["aquí","allí"]}],
    cartas:[{...nuevaCarta(),texto:"<j1> <sitio> <j5> <objeto>",detalle:"<t:15> <c>",hot:1,humor:3}]};
  const base=datos();
  const archivo=await exportar(original).text();
  assert.ok(!archivo.includes(original.id));
  const copia=importar(archivo,base.variables);
  assert.notEqual(copia.id,original.id);
  assert.notEqual(copia.cartas[0].id,original.cartas[0].id);
  assert.deepEqual(JSON.parse(await exportar(copia).text()),JSON.parse(archivo));
  catalogo(base).aplicar([original,copia]);
  assert.equal(base.cartas[1].minJugadores,5);
  assert.ok(base.cartas[1].texto.includes(copia.id+"_sitio"));
  assert.equal(base.cartas.length,2);
});

test("los mazos antiguos sin autor y con frecuencias extremas se pueden importar",async ()=>{
  const m=nuevoMazo();
  delete m.autor;
  delete m.descripcion;
  m.nombre="Antiguo";
  m.frecuencia=0;
  m.cartas.push({...nuevaCarta(),texto:"<todos> <j20>",hot:2});
  const copia=importar(await exportar(m).text(),{});
  assert.equal(copia.autor,"");
  assert.equal(copia.frecuencia,0);
  assert.equal(copia.cartas[0].hot,1);
});

test("rechaza archivos dañados, versiones incompatibles y contenido inválido",async ()=>{
  const s=await exportar({...nuevoMazo(),nombre:"Test",cartas:[{...nuevaCarta(),texto:"<j1>"}]}).text();
  for (const texto of ["{","null","{}",s.replace('"version":1','"version":2'),s.replace("<j1>","<j21>"),
    s.replace("diamante","https://example.org"),s.replace("#C6A7FF","red"),s.replace('"max":20','"max":1'),
    s.replace("<j1>","<sin_lista>"),s.replace('"listas":[]','"listas":[{"nombre":"Test","clave":"j1","valores":["a"]}]')])
    assert.throws(()=>importar(texto,{}));
});

test("la autoría y la marca de edición sobreviven a sucesivos intercambios",async ()=>{
  const propio={...nuevoMazo(),nombre:"Grupo",autor:"Ana",modificado:123,
    cartas:[{...nuevaCarta(),texto:"<j1>"}]};
  const compartir=async m=>importar(await exportar(m).text(),{});
  const recibido=await compartir(propio);
  assert.equal(recibido.importado,true);
  assert.equal(recibido.editado,false);
  assert.equal(prepararEdicion(recibido,{...structuredClone(recibido),autor:"Otro",color:"#c6a7ff"}),recibido);
  const cambio=structuredClone(recibido);
  cambio.cartas[0].texto="<j2>";
  cambio.autor="Otro";
  const editado=prepararEdicion(recibido,cambio);
  assert.equal(recibido.cartas[0].texto,"<j1>");
  assert.equal(editado.autor,"Ana");
  assert.equal(editado.editado,true);
  const siguiente=await compartir(await compartir(editado));
  assert.equal(siguiente.autor,"Ana");
  assert.equal(siguiente.editado,true);
  assert.equal(siguiente.cartas[0].texto,"<j2>");
  assert.equal(prepararEdicion(siguiente,structuredClone(siguiente)),siguiente);
  for (const cambio of [{color:"#113355"},{nombre:"Otro"},{frecuencia:3},{descripcion:"Grupo"}])
    assert.equal(prepararEdicion(recibido,{...recibido,...cambio}).editado,true);
  const local=prepararEdicion(propio,{...propio,autor:"Eva"});
  assert.equal(local.autor,"Eva");
  assert.equal(local.editado,undefined);
});

test("los archivos anteriores sin campos opcionales se abren sin atribuirles cambios",async ()=>{
  const datos=JSON.parse(await exportar({...nuevoMazo(),nombre:"Antes"}).text());
  for (const k of ["autor","descripcion","editado"]) delete datos.mazo[k];
  const m=importar(JSON.stringify(datos),{});
  assert.equal(m.autor,"");
  assert.equal(m.editado,false);
  assert.equal(m.importado,true);
});
