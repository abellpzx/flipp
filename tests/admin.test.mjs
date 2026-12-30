import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import "../js/motor/mazo.js";
import { crearMotor } from "../js/motor/motor.js";
import { CLAVE, crearCaptura, leer, guardar, agrupar, informe } from "../admin/revisiones.js";

const carta = {id:"basica_001",categorias:["basica"],humor:1,hot:0,
  texto:"{J2}, dale {objeto1} a {J1}.",detalle:"{J1} usa {objeto2}.",
  pista:"{J2} esconde {objeto1}.",duracion:1,textoFin:"{J1}, devuelve {objeto1}."};
const datos = {cartas:[carta],categorias:{basica:{nombre:"Básica",color:"#fff"}},
  variables:{objeto:{1:["un cazo","una cuchara"]}}};
const config={jugadores:["PrivadoAna","PrivadoLeo"],categorias:["basica"],humor:"basica",hot:0};

function partida() {
  const motor=crearMotor(datos,undefined,undefined,crearCaptura(datos));
  motor.iniciar(config);
  return motor;
}

test("ninguna plantilla del catálogo exporta los nombres de los participantes",()=>{
  const catalogo=leerCartas(fuente);
  const capturar=crearCaptura(catalogo);
  const jugadores=Array.from({length:9},(_,i)=>"PRIVADO"+i);
  for (const carta of catalogo.cartas) {
    const mazo={...catalogo,cartas:[carta,catalogo.cartas.find(c=>c.id!==carta.id && c.categorias[0]==="mas_probable")]};
    const motor=crearMotor(mazo,()=>()=>({carta,humor:carta.humor,elevan:[]}),undefined,capturar);
    motor.iniciar({jugadores,humor:"sin_filtro",hot:1,categorias:Object.keys(catalogo.categorias)});
    const {revision}=motor.siguienteCarta(0,{[carta.memoria]:jugadores.slice(0,2)});
    assert.equal(revision.id,carta.id);
    assert.ok(revision.texto,carta.id);
    assert.doesNotMatch(JSON.stringify(revision),/PRIVADO/,carta.id);
  }
});

test("Admin conserva la combinación y el ID del cierre sin incluir nombres ni alterar la versión pública",()=>{
  const publico=crearMotor(datos);
  publico.iniciar(config);
  assert.equal(publico.siguienteCarta().revision,undefined);
  const motor=partida();
  const primera=motor.siguienteCarta().revision;
  assert.equal(primera.original.texto,carta.texto);
  assert.equal(primera.palabras.length,2);
  assert.equal(primera.palabras[0].lista,"objeto");
  assert.notEqual(primera.palabras[0].valor,primera.palabras[1].valor);
  assert.equal(primera.texto,"J2, dale "+primera.palabras[0].valor+" a J1.");
  assert.equal(primera.pista,"J2 esconde "+primera.palabras[0].valor+".");
  const recarga=partida();
  recarga.restaurar(config,JSON.parse(JSON.stringify(motor.exportar())));
  const cierre=recarga.siguienteCarta().revision;
  assert.equal(cierre.tipo,"cierre");
  assert.equal(cierre.id,carta.id);
  assert.equal(cierre.humor,1);
  assert.equal(cierre.original.texto,carta.textoFin);
  assert.equal(cierre.texto,"J1, devuelve "+primera.palabras[0].valor+".");
  assert.notEqual(cierre.marca,primera.marca);
  assert.doesNotMatch(JSON.stringify([primera,cierre]),/Privado/);
});

test("cada aparición admite una marca editable y el informe agrupa varias partidas por carta",t=>{
  const almacen=new Map();
  const anterior=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>almacen.get(k),setItem:(k,v)=>almacen.set(k,v)
  }});
  t.after(()=>anterior ? Object.defineProperty(globalThis,"localStorage",anterior) : delete globalThis.localStorage);
  const a=partida().siguienteCarta().revision;
  const b=partida().siguienteCarta().revision;
  guardar(a);
  const {fecha}=leer()[0];
  guardar({...a,comentario:"Instrucciones largas",marcadas:["{objeto1}"],motivo:"Modificar"});
  guardar(b);
  assert.equal(leer().length,2);
  assert.equal(leer()[0].fecha,fecha);
  assert.equal(agrupar(leer(),"cantidad").length,1);
  assert.match(informe(leer()),/Instrucciones largas/);
  assert.match(informe(leer()),/⚑ \{objeto1\}/);
  assert.doesNotMatch(informe(leer()),/Privado/);
  guardar(a,true);
  assert.equal(leer()[0].marca,b.marca);
  assert.equal(almacen.size,1);
  almacen.set(CLAVE,"incompleto");
  assert.throws(()=>guardar(a));
  assert.equal(almacen.get(CLAVE),"incompleto");
});

test("los dos manifiestos se resuelven a instalaciones distintas y Admin tiene sus recursos sin conexión",()=>{
  const archivo=nombre=>new URL("../"+nombre,import.meta.url);
  const texto=nombre=>readFileSync(archivo(nombre),"utf8");
  const sw=texto("recursos.js");
  const ids=new Set();
  for (const dir of ["","admin/"]) {
    const url=new URL(dir+"manifest.json","https://example.org/flipp/");
    const manifest=JSON.parse(texto(dir+"manifest.json"));
    const inicio=new URL(manifest.start_url,url);
    assert.equal(inicio.pathname,"/flipp/"+dir);
    assert.equal(new URL(manifest.scope,url).href,inicio.href);
    ids.add(new URL(manifest.id,url).href);
    for (const icono of manifest.icons) {
      const png=readFileSync(archivo(dir+icono.src));
      assert.equal(png.readUInt32BE(16)+"x"+png.readUInt32BE(20),icono.sizes);
    }
  }
  assert.equal(ids.size,2);
  for (const nombre of readdirSync(archivo("admin/"))) {
    if (nombre!=="sw.js") assert.ok(sw.includes('"admin/'+nombre+'"'),nombre);
  }
  const html=texto("index.html")+texto("admin/index.html");
  const controles=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(controles).size,controles.length);
  for (const [,id] of texto("admin/admin.js").matchAll(/\$\("([^"]+)"\)/g)) assert.ok(controles.includes(id),id);
});

test("Admin recorre las categorías en orden de archivo una sola vez y reanuda en el mismo punto",()=>{
  const data=leerCartas(fuente);
  const categorias=Object.keys(data.categorias).filter(id=>id!=="castigo_maximo" && id!=="redes");
  const jugadores=Array.from({length:7},(_,i)=>"Jugador"+i);
  const ajustes={jugadores,categorias,humor:"sin_filtro",hot:1};
  const esperadas=data.cartas.filter(c=>c.categorias.every(id=>categorias.includes(id)) &&
    (c.minJugadores??2)<=jugadores.length && jugadores.length<=(c.maxJugadores??Infinity) && !c.memoria).map(c=>c.id);
  const motor=crearMotor(data,()=>()=>assert.fail("Se llamó al selector aleatorio"));
  motor.iniciar({...ajustes,enOrden:true});
  let n=0;
  for(let i=0;i<esperadas.length*3;i++){
    const p=motor.siguienteCarta(1);
    if (!p) break;
    if (p.tipo==="normal") assert.equal(p.id,esperadas[n++]);
    if (i===10) motor.restaurar(ajustes,structuredClone(motor.exportar()));
  }
  assert.equal(n,esperadas.length);
  assert.equal(motor.siguienteCarta(),null);
});

test("la biblioteca busca por ID y texto y combina filtros sin modificar el catálogo",async ()=>{
  const {buscarCartas}=await import("../admin/biblioteca.js");
  const ejemplo={categorias:{basica:{nombre:"Básica"},casino:{nombre:"Casino"}},cartas:[
    {id:"basica_001",categorias:["basica"],texto:"Prueba",detalle:"Canción",humor:1,hot:0},
    {id:"casino_001",categorias:["casino"],texto:"Prueba",humor:4,hot:1}
  ]};
  assert.deepEqual(buscarCartas(ejemplo,{texto:"cancion"}).map(c=>c.id),["basica_001"]);
  assert.deepEqual(buscarCartas(ejemplo,{texto:"casino",humor:"3",hot:"1"}).map(c=>c.id),["casino_001"]);
  assert.equal(buscarCartas(ejemplo,{mazo:"casino",hot:"0"}).length,0);
  assert.equal(buscarCartas(ejemplo).length,2);
});

test("Admin empieza por la carta elegida y luego vuelve al selector",()=>{
  const simple={id:"basica_001",categorias:["basica"],texto:"{J1}",humor:1,hot:0};
  const segunda={...simple,id:"basica_002"};
  const base={...datos,cartas:[simple,segunda]};
  let sorteos=0;
  const motor=crearMotor(base,elegir=>(...args)=>{sorteos++;return elegir(...args)});
  motor.iniciar({...config,cartaInicial:segunda.id});
  const primera=motor.siguienteCarta();
  assert.equal(primera.id,segunda.id);
  assert.equal(primera.turno,1);
  assert.equal(sorteos,0);
  motor.siguienteCarta();
  assert.equal(sorteos,1);
});
