import test from "node:test";
import assert from "node:assert/strict";
import {crearEstadisticas,registrarResultado} from "../js/almacenamiento/sesion.js";
import {crearHistorias,logrosGrupo,colores,identidad} from "../js/resultados/historias.js";

function partida(extra={}) {
  const personas=["Abel","Iván","Alejo"].map(nombre=>({nombre,apariciones:1,rondas:30}));
  return {...crearEstadisticas(),personas,rondas:30,intensidad:"normal",...extra};
}

test("una partida sin premios genera tres historias sin inventar ganadores",()=>{
  const historias=crearHistorias(partida(),[],42000,"basica");
  assert.deepEqual(historias.map(h=>h.tipo),["resumen","grupo","momento"]);
  assert.equal(historias[0].duracion,"42 s");
  assert.equal(historias[0].intensidad,"Normal");
  assert.equal(historias[2].nombres,undefined);
});

test("la portada conserva los tres primeros premios y cada tarjeta su frase y empates",()=>{
  const lista=Object.keys(identidad).map(id=>({
    id,titulo:id,nombres:["Iván","Alejo"],frase:"Frase de "+id,detalle:"Detalle"
  }));
  const historias=crearHistorias(partida(),lista,900000,"sin_filtro");
  assert.deepEqual(historias[1].premios,lista.slice(0,3));
  assert.equal(historias.length,lista.length+4);
  for (const [i,h] of historias.slice(4).entries()) {
    assert.equal(h.frase,lista[i].frase);
    assert.deepEqual(h.nombres,lista[i].nombres);
    assert.ok(colores[h.color] && h.icono);
  }
});

test("el perfil usa los hechos de la partida y los umbrales de las categorías activas",()=>{
  function perfil(s,ms=120000,categorias=["basica","accion","especial","caos","virus"]) {
    return crearHistorias(s,[],ms,"basica",categorias)[1];
  }
  const s=partida({traiciones:2});
  s.personas[0].encargos=2;
  assert.equal(perfil(s).titulo,"Una red criminal.");
  assert.equal(perfil(partida({virus:9})).titulo,"Estado de alarma");
  assert.equal(perfil(partida({casino:5})).titulo,"Un casino clandestino.");
  assert.equal(perfil(partida({porCategoria:{regla_global:10}})).titulo,"La secta");
  const caos=partida({porCategoria:{caos:10,basica:20}});
  assert.equal(perfil(caos).titulo,"Un desastre organizado.");
  assert.notEqual(perfil(caos,120000,["caos","basica"]).titulo,"Un desastre organizado.");
  assert.equal(perfil(partida({porCategoria:{cultura_cine:5,cultura_musica:4}})).titulo,"Una reunión de intelectuales.");
  assert.equal(perfil(partida({traiciones:1,porCategoria:{dilema:12}})).titulo,"Una familia disfuncional.");
  const solidarios=partida();
  solidarios.personas[1].sacrificios=2;
  assert.equal(perfil(solidarios).titulo,"Vecinos ejemplares.");
  assert.equal(perfil(partida({porCategoria:{castigo_maximo:8},rondas:30})).titulo,"Sin miedo al rojo.");
  assert.equal(perfil(partida(),100*60000).titulo,"¿No ibais a salir?");
});

test("el momento identifica al protagonista y adapta el remate al humor",()=>{
  const s=partida({traiciones:4});
  s.personas[2].traiciones=4;
  const suave=crearHistorias(s,[],54000,"basica")[2];
  const fuerte=crearHistorias(s,[],54000,"sin_filtro")[2];
  assert.deepEqual(fuerte.nombres,["Alejo"]);
  assert.match(fuerte.titulo,/4 veces/);
  assert.notEqual(suave.frase,fuerte.frase);
  assert.equal(s.personas[0].nombre,"Abel");
});

test("el casino cuenta una partida por resultado y no una por participante",()=>{
  const s=partida();
  registrarResultado(s,{juego:"dados",subcategoria:"casino",protagonistas:["Abel","Iván"]},{perdedor:"Iván"});
  assert.equal(s.casino,1);
  registrarResultado(s,{juego:"ruleta",subcategoria:"casino"});
  assert.equal(s.casino,2);
});

test("los doce logros respetan los umbrales y se comparten como máximo tres",()=>{
  for (const [id,campo,min] of [["riesgo","castigo_maximo",10],["alarma","virus",8],["amistad","traiciones",3],
    ["operacion","logros",4],["vegas","casino",6],["guerra","bombas",5],["secta","regla_global",6],
    ["ong","sacrificios",3],["academia","cultura_general",15],["after","hot",10],["centenario","rondas",100],["previa","minutos",90]]) {
    for(const valor of [min-1,min]) {
      const s=partida({[campo]:valor,porCategoria:{[campo]:valor}});
      if(campo==="sacrificios") s.personas[0].sacrificios=valor;
      assert.deepEqual(logrosGrupo(s,(s.minutos??0)*60000).map(l=>l.id),valor===min?[id]:[]);
    }
  }
  const historias=crearHistorias(partida({rondas:120,virus:10,hot:20,bombas:7}),[],100*60000,"basica");
  assert.equal(historias.filter(h=>h.tipo==="logro").length,3);
  assert.equal(historias[1].id,"after");
});
