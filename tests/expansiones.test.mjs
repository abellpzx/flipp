import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearMotor} from "../js/motor/motor.js";
import {migrarCategorias} from "../js/almacenamiento/storage.js";
import {evaluarArcade,agujaArcade} from "../js/minijuegos/index.js";

const datos=leerCartas(fuente);

test("cada modalidad se selecciona por separado sin duplicar la antigua Especial",()=>{
  assert.equal(datos.categorias.especial,undefined);
  for (const [id,n] of Object.entries({casino:6,traicion:16,bomba:40,arcade:4})) {
    const cartas=datos.cartas.filter(c=>c.categorias[0]===id);
    assert.equal(cartas.length,n);
    if (id==="bomba") assert(cartas.every(c=>c.juego==="bomba"));
    if (id==="arcade") assert.deepEqual(cartas.map(c=>c.juego),["reflejos","precision","cronometro","penaltis"]);
  }
});

test("Bomba permite jugar desde dos personas en todas las regiones",async()=>{
  for (const region of ["es-ES","es-MX","es-AR"]) {
    const data=leerCartas(await fuenteRegional(region));
    const cartas=data.cartas.filter(c=>c.categorias[0]==="bomba");
    assert.equal(cartas.length,40);
    assert.ok(cartas.every(c=>(c.minJugadores??2)===2));
    const motor=crearMotor(data);
    motor.iniciar({jugadores:["Ana","Pablo"],categorias:["bomba"],humor:"sin_filtro",hot:1});
    for(let i=0;i<45;i++) {
      const carta=motor.siguienteCarta();
      assert.equal(carta.juego,"bomba");
      assert.match(carta.texto,/Empieza (Ana|Pablo)\./);
    }
    motor.finalizar();
  }
});

test("una sesión de Especial conserva el juego, la cola y el giro pendiente",()=>{
  const config={categorias:["basica","especial"]};
  const sesion={
    pantalla:{categoriaPrincipal:"especial",subcategoria:"casino",tipo:"normal"},
    resultados:[{categoriaPrincipal:"especial",tipo:"cierre",etiqueta:"EL TRAIDOR"}],
    motor:{colas:[["especial/bomba"],["especial/normal"],["especial/casino"]],
      activos:[["especial_010",{categorias:["especial"]}]]}
  };
  migrarCategorias(config,sesion,datos);
  assert.deepEqual(config.categorias,["mas_probable","traicion","casino","bomba"]);
  assert.equal(sesion.pantalla.categoriaPrincipal,"casino");
  assert.equal(sesion.resultados[0].etiqueta,"EL TRAIDOR");
  assert.equal(sesion.motor.activos[0][1].categorias[0],"traicion");
  assert.deepEqual(sesion.motor.colas.map(f=>f[0]),["bomba/normal","traicion/normal","casino/normal"]);
});

test("Arcade mide la reacción, los dos sentidos de la aguja y el margen del reloj",()=>{
  for (const ms of [1999,2000,2500,2501]) {
    assert.equal(evaluarArcade("reflejos",ms,2000).acierto,ms>=2000 && ms<=2500);
  }
  assert.equal(agujaArcade(900),100);
  assert.equal(agujaArcade(1800),0);
  assert(evaluarArcade("precision",450,50).acierto);
  assert(evaluarArcade("precision",1350,50).acierto);
  assert(!evaluarArcade("precision",900,50).acierto);
  for (const ms of [9499,9500,10000,10500,10501]) {
    assert.equal(evaluarArcade("cronometro",ms).acierto,ms>=9500 && ms<=10500);
  }
});
