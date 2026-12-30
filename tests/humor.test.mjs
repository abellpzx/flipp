import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
// Ejecutar desde la raíz con node --test tests/humor.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearPreferencias} from "../js/almacenamiento/storage.js";
import {crearMotor} from "../js/motor/motor.js";
import {nivelHumor, nivelesHumor, nivelesHot, pesosCombinados} from "../js/motor/humor.js";

const datos = leerCartas(fuente);
const categorias = Object.keys(datos.categorias);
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
  assert.equal(nivelHumor("cancelable").id,"sin_filtro");
  assert.equal(nivelHumor().id,"gamberra");
  assert.equal(nivelHumor("negro").id,"sin_filtro");
});

test("el Modo Picante conserva la preferencia anterior y guarda solo 0 o 1", t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis,"localStorage",descriptor);
    else delete globalThis.localStorage;
  });
  let valor;
  const almacen = {getItem:()=>valor, setItem:(_,s)=>{valor=s;}};
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:almacen});
  for (const [hot,esperado] of [[undefined,0],["no",0],["hot",1],["muy_hot",1],[0,0],[1,1],[2,1]]) {
    valor = JSON.stringify({hot});
    const preferencias = crearPreferencias(datos);
    assert.equal(preferencias.ajustes.hot,esperado);
    preferencias.guardar();
    assert.equal(JSON.parse(valor).hot,esperado);
  }
});

test("el reparto con ambas variantes disponibles es 60/40 para cada humor",() => {
  assert.deepEqual(nivelesHot.map(n => n.id),[0,1]);
  assert.deepEqual(nivelesHot[0].pesos,[100]);
  for (const {pesos} of nivelesHumor) {
    const celdas = pesos.flatMap((_,i)=>[0,1].map(hot=>({humor:i+1,hot})));
    const reparto = pesosCombinados(celdas,pesos,nivelesHot[1].pesos);
    assert.deepEqual(reparto,pesos.flatMap(p=>[p*60,p*40]));
  }
});

test("al recuperar una partida se unen las dos colas picantes sin repetir ni perder cartas",() => {
  const cartas = ["a","b","c","d"].map(id=>({id,humor:1,hot:1,categorias:["mas_probable"],texto:"Prueba"}));
  const motor = crearMotor({...datos,cartas});
  const config = {jugadores,categorias:["mas_probable"],humor:"basica",hot:"muy_hot"};
  motor.iniciar(config);
  const estado = motor.exportar();
  estado.colas[0][2] = [[1,["b","a"],1],[1,["d","c"],2]];
  motor.restaurar(config,estado);
  assert.deepEqual(motor.exportar().colas[0][2],[[1,["b","a","d","c"],1]]);
});

test("las celdas ausentes conservan los marginales compatibles y proyectan los incompatibles",() => {
  const celdas = [{humor:1,hot:0},{humor:2,hot:0},{humor:2,hot:1}];
  const pesos = pesosCombinados(celdas,[30,70],[35,65]);
  [0.30,0.05,0.65].forEach((esperado,i) => assert(Math.abs(pesos[i]-esperado)<1e-8));
  const diagonal = pesosCombinados([celdas[0],celdas[2]],[30,70],[10,90]);
  assert(Math.abs(diagonal[0]-0.20)<1e-8);
  assert(Math.abs(diagonal[1]-0.80)<1e-8);
});

test("las colas picantes conservan su celda al restaurar la partida",t => {
  semilla(t);
  const motor = crearMotor(datos);
  const config = {jugadores,categorias:["yo_nunca"],humor:"sin_filtro",hot:1};
  motor.iniciar(config);
  for (let i=0; i<80; i++) motor.siguienteCarta();
  const guardado = motor.exportar();
  assert(guardado.colas.some(([, , filas]) => filas.some(([,ids,hot]) => hot && ids.length)));
  motor.restaurar(config,guardado);
  assert.deepEqual(motor.exportar(),guardado);
});

test("el Modo Picante no pondera las categorías ni las variantes disponibles",t => {
  semilla(t);
  const cartas = [
    {id:"base",categorias:["mas_probable"],humor:1,hot:0,texto:"Prueba"},
    {id:"cine",categorias:["cultura_cine"],humor:1,hot:0,texto:"Prueba"},
    ...["especial_014","especial_017","especial_021"].flatMap(id => {
      const carta = porId.get(id);
      return [{...carta,hot:0},{...carta,id:id+"_hot",hot:1}];
    })
  ];
  const motor = crearMotor({...datos,cartas});
  for (const {id:hot} of nivelesHot) {
    motor.iniciar({jugadores,categorias:["mas_probable","cultura_cine","traicion","casino","bomba"],humor:"sin_filtro",hot});
    const total = 12000, conteo = {};
    for (let i=0; i<total; i++) {
      const id = motor.siguienteCarta().id.replace(/_hot$/,"");
      conteo[id] = (conteo[id] ?? 0)+1;
    }
    for (const [id,p] of Object.entries({base:2/5,cine:1/5,especial_014:2/15,especial_017:2/15,especial_021:2/15})) {
      assert(Math.abs(conteo[id]/total-p)<.015,id);
    }
  }
});

test("las ocho combinaciones permiten jugar cada categoría con dos y seis personas",t => {
  semilla(t);
  const motor = crearMotor(datos);
  for (const [i,h] of nivelesHumor.entries()) for (const [j,z] of nivelesHot.entries()) {
    for (const categoria of categorias) for (const n of [2,6]) {
      if (categoria==="bomba" && n===2) {
        assert.throws(()=>motor.iniciar({jugadores:jugadores.slice(0,n),categorias:[categoria],humor:h.id,hot:z.id}),/3 jugadores/);
        continue;
      }
      motor.iniciar({jugadores:jugadores.slice(0,n),categorias:[categoria],humor:h.id,hot:z.id});
      let ronda=0;
      for (let paso=1; ronda<100; paso++) {
        assert(paso<=400,"No avanza la partida de "+categoria);
        const salida = motor.siguienteCarta(1);
        if (salida.tipo === "normal") {
          ronda++;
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
          assert.equal(c.categoriaPrincipal,categoria,c.id);
          assert.doesNotMatch([c.texto,c.pista,c.penalizacion].join(" "),/[{}]|undefined|\\n/);
          if (c.tipo === "normal") assert(c.humor >= origen.humor && c.humor <= i+1,c.id);
        }
      }
    }
  }
});

test("las listas dinámicas respetan el nivel, también en las pistas y los giros",t => {
  semilla(t);
  const carta = {id:"prueba",categorias:["mas_probable"],humor:1,hot:0,
    texto:"{objeto1}",pista:"{objeto2}",duracion:1,textoFin:"{objeto1}|{objeto2}|{lugar}"};
  const variables = {
    objeto:{1:["1A","1B"],2:["2C"],3:["3D","3E"]},
    lugar:{1:["1F"],3:["3G"]}
  };
  const motor = crearMotor({...datos,variables,cartas:[carta]});
  for (const [i,h] of nivelesHumor.entries()) {
    motor.iniciar({jugadores,categorias:["mas_probable"],humor:h.id});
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
  variables.objeto.hot = 1;
  assert.throws(() => motor.iniciar({jugadores,categorias:["mas_probable"],hot:0}),/disponibles/);
});

test("las cartas neutras conservan su proporción y el resto sigue los pesos de humor",t => {
  semilla(t);
  const cartas = [0,1,2,3].flatMap(humor => [1,2,3].map(n => ({
    id:humor+"_"+n,categorias:["mas_probable"],humor,hot:0,texto:"Prueba"
  })));
  const motor = crearMotor({...datos,cartas});
  for (const [i,pesos] of [[100],[30,70],[10,20,70]].entries()) {
    motor.iniciar({jugadores,categorias:["mas_probable"],humor:nivelesHumor[i].id});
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

test("Redes pondera familias disponibles y alterna familia y protagonista incluso al reanudar",t => {
  semilla(t);
  assert.equal(datos.categorias.redes.peso,0.75);
  const pesos = {notas:25,mensajes:25,audios:20,inspeccion:20,control_remoto:10};
  const cartas = Object.keys(pesos).flatMap((familia,i) =>
    Array.from({length:[3,8,90,2,6][i]},(_,j) => ({
      id:familia+j,categorias:["redes"],familia,humor:1,hot:i===3 ? 1 : 0,texto:"{J1}"
    })));
  const motor = crearMotor({...datos,cartas});
  for (const hot of [0,1]) {
    const config = {jugadores:jugadores.slice(0,2),categorias:["redes"],humor:"basica",hot};
    motor.iniciar(config);
    const conteo = new Map(), total = 6000;
    let anterior;
    for (let i=0;i<total;i++) {
      if (i===100) motor.restaurar(config,JSON.parse(JSON.stringify(motor.exportar())));
      const carta = motor.siguienteCarta();
      assert.notEqual(carta.familia,anterior?.familia);
      assert.notEqual(carta.texto,anterior?.texto);
      conteo.set(carta.familia,(conteo.get(carta.familia) ?? 0)+1);
      anterior = carta;
    }
    const suma = hot===0 ? 80 : 100;
    for (const [familia,peso] of Object.entries(pesos)) {
      const esperado = hot===0 && familia==="inspeccion" ? 0 : peso/suma;
      assert(Math.abs((conteo.get(familia) ?? 0)/total-esperado)<0.01,familia);
    }
  }
});
