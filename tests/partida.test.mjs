import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import "../js/mazo.js";
import {crearEscenario} from "./escenarios.mjs";
import {castigoPersonalizado, formatoCastigo, sugerirPlural} from "../js/castigos.js";

const datos = leerCartas(readFileSync(new URL("../data/cartas.jsonc",import.meta.url),"utf8"));
const jugadores = ["Ana","Pablo","Leo","Eva"];

test("el castigo personalizado acepta letras y limita ambas formas",() => {
  for (const valor of ["","a","123","{J1}","dos cosas","hola!","😈","a\nb","a\u200bb"]) {
    assert.equal(castigoPersonalizado({singular:valor,plural:"besos"}),null);
    assert.equal(castigoPersonalizado({singular:"beso",plural:valor}),null);
  }
  assert.equal(castigoPersonalizado({singular:"a".repeat(11),plural:"besos"}),null);
  assert.equal(castigoPersonalizado({singular:"beso",plural:"a".repeat(13)}),null);
  assert.equal(sugerirPlural("flexión"),"flexiones");
  assert.equal(sugerirPlural("luz"),"luces");
  assert.equal(sugerirPlural("beso"),"besos");
  const tipo = castigoPersonalizado({singular:"  LÁPIZ ",plural:"lápices"});
  assert.equal(formatoCastigo(tipo,1),"1 lápiz");
  assert.equal(formatoCastigo(tipo,3),"3 lápices");
});

test("las cartas, los efectos y Casino comparten el castigo personalizado",() => {
  const motor = crearEscenario({...datos,cartas:["regla_global_018","especial_020","tabu_001","castigo_maximo_001"]
    .map((id,i)=>({...datos.cartas.find(c=>c.id===id),turnoFijo:i+1}))
    .concat(datos.cartas.find(c=>c.id==="basica_001"))});
  const opciones = {jugadores,categorias:["basica"],tipo_castigo:"personalizado",humor:"cancelable",hot:"muy_hot"};
  assert.throws(()=>motor.iniciar(opciones),/personalizado/);
  motor.iniciar({...opciones,personalizado:{singular:"flexión",plural:"flexiones"}});
  const regla = motor.siguienteCarta();
  assert.match(regla.texto,/toquen flexiones.*\d flexiones/);
  const casino = motor.siguienteCarta();
  assert.equal(casino.efectosVisibles[0].texto,regla.texto);
  assert.equal(formatoCastigo(casino.tipo_castigo,1),"1 flexión");
  assert.match(motor.siguienteCarta().detalle.texto,/\d flexiones/);
  // La regla dura entre tres y seis rondas. Su cierre puede preceder a la cuarta.
  let cuarta = motor.siguienteCarta();
  if (cuarta.tipo==="cierre") {
    assert.equal(cuarta.etiqueta,"FIN DE REGLA");
    assert.equal(cuarta.turno,3);
    cuarta=motor.siguienteCarta();
  }
  assert.equal(cuarta.turno,4);
  assert.match(cuarta.texto,/castigo máximo/);
});

// Forzar el orden de las cartas para comprobar las pantallas de una partida real.
function partida(cartas) {
  const orden = cartas.map((c,i) => ({...c,turnoFijo:i+1}));
  const motor = crearEscenario({...datos,cartas:[...orden,datos.cartas.find(c => c.id === "basica_001")]});
  motor.iniciar({jugadores,categorias:["basica"],humor:"cancelable",hot:"muy_hot",tipo_castigo:"trago"});
  return motor;
}

test("las pistas privadas de Tabú y Mímica llevan reloj y una única penalización",() => {
  const cartas = datos.cartas.filter(c => ["mimica","tabu"].includes(c.categorias[0]));
  const motor = partida(cartas);
  for (const carta of cartas) {
    const pantalla = motor.siguienteCarta();
    assert.equal(pantalla.id,carta.id);
    assert.equal(pantalla.subcategoria,carta.categorias[0]);
    if (!carta.pista) {
      assert.equal(pantalla.segundos,undefined);
      continue;
    }
    const pareja = carta.actuacion === "pareja";
    assert.equal(pantalla.segundos,pareja || pantalla.subcategoria === "tabu" ? 40 : 30);
    assert.equal(pantalla.pista.includes("{"),false);
    assert.equal(pantalla.detalle.texto.match(/\d+ tragos?/g)?.length,1);
    assert.equal(pantalla.detalle.texto.includes("los dos"),pareja);
    if (pantalla.subcategoria === "mimica") {
      assert.equal(pantalla.modo,carta.soloGestos ? "Solo gestos" : pareja ? "Podéis hablar" : "Puedes hablar");
    }
  }
});

test("Virus incluye al titular de la misión sin revelar el objetivo ni los giros",() => {
  const buscar = id => datos.cartas.find(c => c.id === id);
  const motor = partida([
    {...buscar("virus_001"),duracion:4},
    {...buscar("regla_global_085"),duracion:3},
    {...buscar("virus_066"),duracion:5},
    {...buscar("accion_001"),duracion:3}
  ]);
  const virus = motor.siguienteCarta();
  const regla = motor.siguienteCarta();
  const mision = motor.siguienteCarta();
  const giro = motor.siguienteCarta();
  assert.ok(mision.pista);
  for (const pantalla of [mision,giro]) {
    assert.equal(pantalla.efectosVisibles.length,3);
    const nombre=mision.protagonistas[0];
    assert.deepEqual(pantalla.efectosVisibles.at(-1),{
      categoria:"virus",texto:nombre+" tiene una misión secreta.",rondas:8-pantalla.turno,
      fragmentos:[{tipo:"jugador",valor:nombre},{tipo:"texto",valor:" tiene una misión secreta."}]
    });
    for (const original of [virus,regla]) {
      const efecto = pantalla.efectosVisibles.find(e => e.categoria === original.categoriaPrincipal);
      assert.deepEqual(efecto.fragmentos,original.fragmentos);
      assert.equal(efecto.texto,original.texto);
      assert.equal(efecto.rondas,5-pantalla.turno);
    }
  }
  const cierre = motor.siguienteCarta();
  assert.equal(cierre.resultados.length,1);
  assert.deepEqual(cierre.efectosVisibles,[giro.efectosVisibles.at(-1)]);
  assert.deepEqual(cierre.resultados[0].efectosVisibles,cierre.efectosVisibles);
});
