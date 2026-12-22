// Ejecutar desde la raíz con node --test tests/humor.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import "../js/mazo.js";
import {crearMotor} from "../js/motor.js";
import {nivelHumor, nivelesHumor, nivelesHot} from "../js/humor.js";

const datos = leerCartas(readFileSync(new URL("../data/cartas.jsonc",import.meta.url),"utf8"));
const categorias = Object.keys(datos.categorias).filter(id => id !== "castigo_maximo");
const jugadores = ["Ana","Pablo","Leo","Eva","Alba","Mario"];
const porId = new Map(datos.cartas.map(c => [c.id,c]));

function semilla(t) {
  let valor = 4321;
  t.mock.method(Math,"random",() => {
    valor = (Math.imul(valor,1664525) + 1013904223) >>> 0;
    return valor / 4294967296;
  });
}

test("Gamberra por defecto y continuidad de la antigua opción Humor negro",() => {
  assert.equal(nivelHumor().id,"gamberra");
  assert.equal(nivelHumor("negro").id,"cancelable");
});

test("las doce combinaciones permiten jugar cada categoría con dos y seis personas",t => {
  semilla(t);
  const motor = crearMotor(datos);
  for (const [i,h] of nivelesHumor.entries()) for (const [j,z] of nivelesHot.entries()) {
    for (const categoria of categorias) for (const n of [2,6]) {
      motor.iniciar({jugadores:jugadores.slice(0,n),categorias:[categoria],humor:h.id,hot:z.id});
      let ronda=0;
      for (let paso=1; ronda<100; paso++) {
        assert(paso<=400,"No avanza la partida de "+categoria);
        const salida = motor.siguienteCarta(1);
        if (salida.tipo === "normal") {
          ronda++;
          assert.equal(salida.id==="basica_070",ronda===26 && categoria!=="regla_global");
        }
        assert.equal(salida.turno,ronda);
        if (salida.tipo==="limite") {
          assert.equal(categoria,"virus");
          assert(salida.opciones.length>1);
          continue;
        }
        const pantallas = [salida,...salida.resultados];
        for (const c of pantallas) {
          assert.equal(c.turno,ronda);
          const origen = porId.get(c.id.split("_fin_")[0]);
          assert(origen.humor <= i+1 && origen.hot <= j,c.id);
          assert(origen.turnoFijo || c.categoriaPrincipal === categoria,c.id);
          assert.doesNotMatch([c.texto,c.pista,c.penalizacion].join(" "),/[{}]|undefined|\\n/);
          if (c.tipo === "normal") assert(c.humor >= origen.humor && c.humor <= i+1,c.id);
        }
      }
    }
  }
});

test("las listas dinámicas respetan el nivel, también en las pistas y los giros",t => {
  semilla(t);
  const carta = {id:"prueba",categorias:["basica"],humor:1,hot:0,
    texto:"{objeto1}",pista:"{objeto2}",duracion:1,textoFin:"{objeto1}|{objeto2}|{lugar}"};
  const variables = {
    objeto:{1:["1A","1B"],2:["2C"],3:["3D"],4:["4E"]},
    lugar:{1:["1F"],4:["4G"]}
  };
  const motor = crearMotor({...datos,variables,cartas:[carta]});
  for (const [i,h] of nivelesHumor.entries()) {
    motor.iniciar({jugadores,categorias:["basica"],humor:h.id});
    const vistos = new Set();
    for (let k=0; k<300; k++) {
      const inicio = motor.siguienteCarta();
      const fin = motor.siguienteCarta().texto.split("|");
      assert.notEqual(inicio.texto,inicio.pista);
      assert.deepEqual(fin.slice(0,2),[inicio.texto,inicio.pista]);
      assert.equal(Math.max(...fin.map(v => Number(v[0]))),inicio.humor);
      assert(inicio.humor <= i+1);
      vistos.add(inicio.humor);
    }
    assert.equal(vistos.size,i+1);
  }
  variables.objeto.hot = 2;
  assert.throws(() => motor.iniciar({jugadores,categorias:["basica"],hot:"no"}),/disponibles/);
});

test("las cartas neutras conservan su proporción y el resto sigue los pesos de humor",t => {
  semilla(t);
  const cartas = [0,1,2,3,4].flatMap(humor => [1,2,3].map(n => ({
    id:humor+"_"+n,categorias:["basica"],humor,hot:0,texto:"Prueba"
  })));
  const motor = crearMotor({...datos,cartas});
  for (const [i,pesos] of [[100],[30,70],[10,30,60],[5,20,30,45]].entries()) {
    motor.iniciar({jugadores,categorias:["basica"],humor:nivelesHumor[i].id});
    const total = 10000, conteo = [0,0,0,0,0];
    let anterior;
    for (let n=0; n<total; n++) {
      const c = motor.siguienteCarta();
      assert.notEqual(c.id,anterior);
      anterior = c.id;
      conteo[c.humor]++;
    }
    assert(Math.abs(conteo[0]/total - 1/(pesos.length+1)) < .02);
    pesos.forEach((peso,j) => assert(Math.abs(conteo[j+1]/(total-conteo[0]) - peso/100) < .02));
  }
});
