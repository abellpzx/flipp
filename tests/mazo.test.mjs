import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {nivelesHumor,prepararListas,opcionesHumor} from "../js/motor/humor.js";

const basica = {nombre:"Básica",color:"#D0FA54"};
const carta = {id:"basica_001",categorias:["basica"],texto:"{J1}, elige.",humor:1,hot:0};
const leer = (cambios={},extra={}) => leerCartas(JSON.stringify({
  categorias:{basica},cartas:[{...carta,...cambios}],...extra
}));

test("las cartas y listas del mazo oficial solo admiten hot 0 o 1",()=>{
  for (const hot of [0,1]) {
    assert.doesNotThrow(()=>leer({hot},{variables:{prueba:{hot,1:["uno"]}}}));
  }
  for (const hot of [-1,2,"1",true]) {
    assert.throws(()=>leer({hot}));
    assert.throws(()=>leer({},{variables:{prueba:{hot,1:["uno"]}}}));
  }
});

test("se rechazan identificadores incorrectos o repetidos y categorías incompletas",()=>{
  assert.throws(()=>leer({id:"virus_001"}),/Identificador/);
  assert.throws(()=>leer({id:"basica_000"}),/Identificador/);
  assert.throws(()=>leer({},{cartas:[carta,carta]}),/repetida/);
  for (const campo of ["nombre","color"]) {
    assert.throws(()=>leer({},{categorias:{basica:{...basica,[campo]:" "}}}),/nombre o color/);
  }
});

test("el máximo de jugadores es entero e incluye el mínimo de la carta",()=>{
  assert.doesNotThrow(()=>leer({minJugadores:4,maxJugadores:4}));
  assert.throws(()=>leer({minJugadores:4,maxJugadores:3}));
  for (const maxJugadores of [1,2.5,"6",null]) assert.throws(()=>leer({maxJugadores}));
});

test("un temporizador por pantalla, independiente de los plazos informativos",()=>{
  assert.doesNotThrow(()=>leer({texto:"{timer:15} y 3 s",duracion:1,textoFin:"{timer:5}",giros:["{timer:10}"]}));
  assert.doesNotThrow(()=>leer({detalle:"{timer:1}"}));
  for (const valor of ["0","-1","1.5","03","","1000"]) {
    assert.throws(()=>leer({texto:"{timer:"+valor+"}"}),/marcador/);
  }
  assert.throws(()=>leer({texto:"{timer:15}",detalle:"{timer:15}"}),/temporizador/);
  assert.throws(()=>leer({pista:"{timer:5}"}),/temporizador/);
  assert.throws(()=>leer({juego:"bomba",texto:"{timer:5}"}),/temporizador/);
});

test("las cartas interactivas y los giros requieren parámetros válidos",()=>{
  assert.throws(()=>leer({juego:"inventado"}),/Juego/);
  assert.throws(()=>leer({soloGestos:"sí"}),/soloGestos/);
  assert.throws(()=>leer({eleccion:"Elegir"}),/elección/);
  assert.throws(()=>leer({juego:"mision"}),/misión/);
  assert.throws(()=>leer({duracion:1}),/textoFin/);
  for (const duracion of [undefined,0,-1,1.5,[1],[0,2],[5,1]]) {
    assert.throws(()=>leer({duracion,textoFin:"Fin"}),/duracion/);
  }
  assert.doesNotThrow(()=>leer({duracion:[1,3],textoFin:"Fin"}));
});

test("los marcadores reservados, indexados y de jugadores se validan en todos los textos",()=>{
  const texto="{J1} recibe {cantidad_castigo} {tipo_castigo}, {tipo_castigo_plural} o {castigo_maximo}.";
  assert.doesNotThrow(()=>leer({texto}));
  assert.doesNotThrow(()=>leer({texto:"{objeto1} y {objeto2}"},{variables:{objeto:{1:["a","b"]}}}));
  assert.throws(()=>leer({texto:"{J1} {J2} {J3}"}),/minJugadores/);
  assert.throws(()=>leer({texto:"{J5}"}),/desconocido/);
  assert.throws(()=>leer({texto:"{lugar"}),/Llaves/);
  for (const campo of ["texto","detalle","pista","textoFin"]) {
    assert.throws(()=>leer({[campo]:"{inexistente}",...(campo==="textoFin"?{duracion:1}:{})}),/inexistente/);
  }
});

test("el mazo publicado solo contiene listas reales y cada carta tiene un nivel viable",()=>{
  const variantes=[];
  const datos=leerCartas(fuente,
    (carta,variables)=>variantes.push({carta,variables}));
  for (const id of ["color_ruleta","dado","cantidad_castigo","tipo_castigo","tipo_castigo_plural"]) {
    assert.ok(!(id in datos.variables),id);
  }
  const limite=nivelesHumor.length;
  const listas=prepararListas(datos.variables,limite);
  assert.ok(variantes.length>=datos.cartas.length);
  for (const {carta,variables} of variantes) {
    assert.ok(opcionesHumor(carta,variables,listas,limite).length,carta.id);
  }
});
