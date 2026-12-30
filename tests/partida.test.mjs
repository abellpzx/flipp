import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearEscenario} from "./escenarios.mjs";
import {castigoPersonalizado, formatoCastigo, sugerirPlural} from "../js/motor/castigos.js";

const datos = leerCartas(fuente);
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
  const buscar = id => datos.cartas.find(c=>c.id===id);
  const motor = crearEscenario({...datos,cartas:[
    {...buscar("regla_global_009"),turnoFijo:1,duracion:4,
      texto:"Cuando te toquen {tipo_castigo_plural}, brinda o recibes {castigo_bajo}."},
    {...buscar("especial_020"),turnoFijo:2},
    {...buscar("tabu_001"),turnoFijo:3},
    {...buscar("castigo_maximo_001"),turnoFijo:4},
    buscar("mas_probable_001")
  ]});
  const opciones = {jugadores,categorias:["mas_probable"],tipo_castigo:"personalizado",humor:"sin_filtro",hot:1};
  assert.throws(()=>motor.iniciar(opciones),/personalizado/);
  motor.iniciar({...opciones,personalizado:{singular:"flexión",plural:"flexiones"}});
  const regla = motor.siguienteCarta();
  assert.match(regla.texto,/toquen flexiones.*\d flexiones/);
  const casino = motor.siguienteCarta();
  assert.equal(casino.efectosVisibles[0].texto,regla.texto);
  assert.equal(formatoCastigo(casino.tipo_castigo,1),"1 flexión");
  assert.match(motor.siguienteCarta().detalle.texto,/\d flexiones/);
  const cuarta = motor.siguienteCarta();
  assert.equal(cuarta.turno,4);
  assert.match(cuarta.texto,/castigo máximo/);
  assert.equal(motor.siguienteCarta().etiqueta,"FIN DE REGLA");
});

// Forzar el orden de las cartas para comprobar las pantallas de una partida real.
function partida(cartas) {
  const orden = cartas.map((c,i) => ({...c,turnoFijo:i+1}));
  const motor = crearEscenario({...datos,cartas:[...orden,datos.cartas.find(c => c.id === "mas_probable_001")]});
  motor.iniciar({jugadores,categorias:["mas_probable"],humor:"sin_filtro",hot:1,tipo_castigo:"trago"});
  return motor;
}

test("los relojes conservan el texto legible en cartas, detalles y cierres",()=>{
  const buscar = id => datos.cartas.find(c=>c.id===id);
  const conReloj = {id:"temporizador",categorias:["accion"],humor:1,hot:0,texto:"Tenéis {timer:15}. Si hay 3 s de silencio, perdéis."};
  const motor = partida([conReloj,buscar("accion_027"),buscar("mas_probable_002"),
    buscar("accion_006"),buscar("mimica_024")]);
  const tiempos = campo => {
    assert.equal(campo.texto,campo.fragmentos.map(f=>f.valor).join(""));
    assert.ok(!campo.texto.includes("{timer:"));
    return campo.fragmentos.filter(f=>f.tipo==="timer").map(f=>f.segundos);
  };
  const carta = motor.siguienteCarta();
  assert.deepEqual(tiempos(carta),[15]);
  assert.match(carta.texto,/15 s.*3 s de silencio/);
  assert.deepEqual(tiempos(motor.siguienteCarta().detalle),[15]);
  assert.deepEqual(tiempos(motor.siguienteCarta()),[]);
  assert.deepEqual(tiempos(motor.siguienteCarta()),[]);
  assert.deepEqual(tiempos(motor.siguienteCarta()),[10]);
  assert.deepEqual(tiempos(motor.siguienteCarta()),[15]);
  const caos = partida([buscar("caos_023"),buscar("caos_048")]);
  assert.deepEqual(tiempos(caos.siguienteCarta()),[5]);
  assert.deepEqual(tiempos(caos.siguienteCarta().detalle),[30]);
});

test("Más probable sustituye a Básica con cinco votaciones y un castigo por persona",()=>{
  assert.equal(datos.categorias.basica,undefined);
  assert(!datos.cartas.some(c=>c.id.startsWith("basica_")));
  const mazo = datos.cartas.filter(c=>c.categorias[0]==="mas_probable");
  assert.equal(mazo.length,5);
  const motor = crearEscenario(datos);
  motor.iniciar({jugadores,categorias:["mas_probable"],humor:"basica",hot:0,enOrden:true});
  for (const {id} of mazo) {
    const pantalla = motor.siguienteCarta();
    assert.equal(pantalla.id,id);
    assert.equal(pantalla.etiqueta,"Más probable");
    assert.match(pantalla.texto,/^¿Quién es más probable que .+\?$/);
    assert.match(pantalla.detalle.texto,/Señalad a la de tres.*\d+ castigos? cada uno/);
  }
  assert.equal(motor.siguienteCarta(),null);
});

test("Lectura de labios y ¿Quién soy? tienen tres pistas privadas dinámicas cada una",()=>{
  for (const [id,segundos] of [["lectura_labios",30],["quien_soy",60]]) {
    const cartas = datos.cartas.filter(c=>c.categorias[0]===id);
    assert.equal(cartas.length,3);
    const motor = partida(cartas);
    for (const carta of cartas) {
      const pantalla = motor.siguienteCarta();
      assert.equal(pantalla.id,carta.id);
      assert.equal(pantalla.segundos,segundos);
      assert.match(carta.pista,/\{.+\}/);
      assert.ok(pantalla.pista && !pantalla.pista.includes("{"));
      assert.ok(!pantalla.texto.includes(pantalla.pista));
      assert.match(pantalla.detalle.texto,/\d+ tragos?/);
    }
  }
});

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
