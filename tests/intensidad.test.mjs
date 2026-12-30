import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearMotor} from "../js/motor/motor.js";
import {crearEscenario} from "./escenarios.mjs";
import {nivelCastigo, rangoCastigo} from "../js/motor/castigos.js";
import {crearPreferencias} from "../js/almacenamiento/storage.js";

const datos = leerCartas(fuente);
const buscar = id => datos.cartas.find(c => c.id === id);
const config = {jugadores:["Ana","Pablo","Leo","Eva"],categorias:["mas_probable"],humor:"sin_filtro",hot:1};
const basica = {id:"prueba",categorias:["mas_probable"],humor:0,hot:0,texto:"{cantidad_castigo} {tipo_castigo}"};
const extra = buscar("castigo_maximo_001");
const niveles = ["suave","normal","fuerte"];

test("rangos por perfil y nivel",() => {
  for (const [perfil,rangos] of Object.entries({
    normal:[[1,3],[2,5],[3,7]],
    bajo:[[1,2],[2,3],[3,4]],
    alto:[[2,3],[4,5],[6,7]],
    acumulativo:[[1,1],[1,1],[1,2]]
  })) {
    assert.deepEqual(niveles.map(id => rangoCastigo(nivelCastigo(id),perfil)),rangos);
  }
});

test("el modo progresivo respeta el techo y el reinicio",t => {
  t.mock.method(Math,"random",()=>0.999);
  const motor = crearMotor({...datos,cartas:[basica,extra]});
  for (const [tope,id] of niveles.entries()) {
    motor.iniciar({...config,cantidad_castigo:id,progresivo:true});
    for (let turno=1;turno<=45;turno++) {
      const carta = motor.siguienteCarta();
      const tramo = Math.min(tope,Math.floor((turno-1)/10));
      assert.equal(carta.intensidad,niveles[tramo]);
      assert.equal(carta.texto,[3,5,7][tramo]+" castigos");
    }
    motor.iniciar({...config,cantidad_castigo:id});
    assert.equal(motor.siguienteCarta().intensidad,id);
  }
});

test("Hardcore solo aparece al seleccionarlo y funciona como único mazo",()=>{
  const motor = crearMotor({...datos,cartas:[basica,extra]});
  for (const id of niveles) {
    motor.iniciar({...config,cantidad_castigo:id});
    assert.deepEqual(motor.exportar().colas.map(f=>f[0]),["mas_probable/normal"]);
    motor.iniciar({...config,cantidad_castigo:id,categorias:["castigo_maximo"]});
    assert.match(motor.siguienteCarta().texto,/el castigo máximo/);
    motor.iniciar({...config,cantidad_castigo:id,categorias:["mas_probable","castigo_maximo"]});
    assert.deepEqual(motor.exportar().colas.map(f=>f[0]),["mas_probable/normal","castigo_maximo/normal"]);
  }
});

test("Hacienda y los fallos repetidos reducen la cantidad y anuncian el tope por persona",t => {
  t.mock.method(Math,"random",()=>0.999);
  const cartas = ["caos_008","virus_053","regla_global_004","regla_global_003","especial_021","especial_020"]
    .map((id,i)=>({...buscar(id),turnoFijo:i+1}));
  // Forzar el cierre antes de la siguiente regla para comprobar el orden.
  cartas[2].duracion = 1;
  const motor = crearEscenario({...datos,cartas:[basica,...cartas]});
  for (const [i,id] of niveles.entries()) {
    motor.iniciar({...config,cantidad_castigo:id,tipo_castigo:"personalizado",personalizado:{singular:"reto",plural:"retos"}});
    const max = [3,5,7][i];
    for (let n=0;n<3;n++) {
      const c = motor.siguienteCarta();
      if (n===2) {
        assert.ok(c.texto.includes(["1 reto","2 retos","3 retos"][i]));
        assert.equal(c.limiteRegla,max+" retos");
        assert.doesNotMatch(c.texto,/en total por persona/);
        assert.equal(c.efectosVisibles.find(e=>e.id===c.id).texto,c.texto);
      } else {
        assert.match(c.texto,i<2 ? /\b1 reto\b/ : /\b2 retos\b/);
        assert.ok(c.texto.endsWith("Hasta "+max+" retos en total por persona."));
      }
      assert.equal(c.fragmentos.map(f=>f.valor).join(""),c.texto);
    }
    const finRegla = motor.siguienteCarta();
    assert.equal(finRegla.etiqueta,"FIN DE REGLA");
    assert.equal(finRegla.turno,3);
    assert.ok(motor.siguienteCarta().texto.includes(["1 reto","2 retos","3 retos"][i]));
    assert.equal(motor.siguienteCarta().penalizacion,max+" retos");
    assert.equal(motor.siguienteCarta().limiteBote,max);
  }
});

test("el cambio de intensidad conserva los importes de efectos y misiones en curso",t => {
  t.mock.method(Math,"random",()=>0.999);
  const cartas = [basica,
    {...buscar("virus_053"),turnoFijo:9,duracion:3},
    {...buscar("virus_066"),turnoFijo:10,duracion:2},
    {...buscar("especial_016"),turnoFijo:11}];
  const motor = crearEscenario({...datos,cartas});
  motor.iniciar({...config,cantidad_castigo:"fuerte",progresivo:true});
  for (let n=1;n<=8;n++) motor.siguienteCarta();
  const virus = motor.siguienteCarta();
  const mision = motor.siguienteCarta();
  assert.equal(mision.penalizacion,"3 castigos");
  const dado = motor.siguienteCarta();
  assert.equal(dado.penalizacion,"5 castigos");
  assert.ok(dado.texto.includes(dado.penalizacion));
  assert.equal(dado.efectosVisibles[0].texto,virus.texto);
  const cierre = motor.siguienteCarta();
  assert.equal(cierre.intensidad,"normal");
  assert.equal(cierre.resultados[0].penalizacion,mision.penalizacion);
  assert.equal(cierre.turno,11);
  assert.equal(cierre.resultados[0].turno,11);
  assert.equal(motor.siguienteCarta().turno,12);
});

test("las preferencias antiguas empiezan sin progresión y Suave la desactiva",() => {
  const anterior = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  let valor = '{"cantidad_castigo":"hardcore"}';
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:()=>valor, setItem:(_,json)=>{valor=json;}
  }});
  try {
    const prefs = crearPreferencias(datos);
    assert.equal(prefs.ajustes.progresivo,false);
    assert.equal(prefs.ajustes.cantidad_castigo,"fuerte");
    assert.ok(prefs.ajustes.categorias.includes("castigo_maximo"));
    prefs.ajustes.modo="personalizado";
    prefs.ajustes.categorias=["castigo_maximo"];
    prefs.ajustes.progresivo = true;
    prefs.guardar();
    assert.deepEqual(crearPreferencias(datos).ajustes.categorias,["castigo_maximo"]);
    assert.equal(crearPreferencias(datos).ajustes.progresivo,true);
    prefs.ajustes.cantidad_castigo = "suave";
    prefs.guardar();
    assert.equal(crearPreferencias(datos).ajustes.progresivo,false);
  } finally {
    if (anterior) Object.defineProperty(globalThis,"localStorage",anterior);
    else delete globalThis.localStorage;
  }
});

test("la carta maldita pertenece a Casino y usa el máximo de la ronda",()=>{
  const motor=crearMotor({...datos,cartas:[buscar("especial_064")]});
  for (const [i,id] of niveles.entries()) {
    for (const progresivo of [false,true]) {
      motor.iniciar({...config,categorias:["casino"],cantidad_castigo:id,progresivo});
      const c=motor.siguienteCarta();
      assert.equal(c.subcategoria,"casino");
      assert.equal(c.penalizacion,progresivo?"3 castigos":["3 castigos","5 castigos","7 castigos"][i]);
      assert.ok(config.jugadores.includes(c.protagonistas[0]));
      assert.ok(c.texto.includes(c.protagonistas[0]));
    }
  }
});

test("los giros se sortean una vez y conservan la elección al restaurar",t=>{
  let azar;
  t.mock.method(Math,"random",()=>azar);
  const ajustes={...config,categorias:["traicion"]};
  for (const carta of datos.cartas.filter(c=>c.giros)) {
    const finales=[carta.textoFin,...carta.giros];
    for (const [i,fin] of finales.entries()) {
      azar=(i+.5)/finales.length;
      const motor=crearMotor({...datos,cartas:[carta]});
      motor.iniciar(ajustes);
      const inicio=motor.siguienteCarta();
      const estado=JSON.parse(JSON.stringify(motor.exportar()));
      assert.equal(estado.activos[0][1].textoFin,fin);
      azar=0;
      motor.restaurar(ajustes,estado);
      const cierre=motor.siguienteCarta(1);
      assert.equal(cierre.tipo,"cierre");
      assert.doesNotMatch(cierre.texto,/[{}]/);
      if (carta.eleccion) assert.ok(cierre.texto.includes(inicio.opciones[1]));
    }
  }
});

test("la confianza usa el mínimo y el máximo del nivel activo",()=>{
  const motor=crearMotor({...datos,cartas:[buscar("especial_010")]});
  for (const [i,id] of niveles.entries()) {
    motor.iniciar({...config,categorias:["traicion"],cantidad_castigo:id});
    const inicio=motor.siguienteCarta();
    const cierre=motor.siguienteCarta(2);
    assert.equal(cierre.juego,"confianza");
    assert.equal(cierre.protagonistas[1],inicio.opciones[2]);
    assert.equal(cierre.costeLealtad,["1 castigo","2 castigos","3 castigos"][i]);
    assert.equal(cierre.penalizacion,["3 castigos","5 castigos","7 castigos"][i]);
  }
});

test("reparto y subasta muestran el tope numérico del nivel con la unidad elegida",()=>{
  for (const id of ["especial_066","especial_073"]) {
    const motor=crearMotor({...datos,cartas:[buscar(id)]});
    motor.iniciar({...config,categorias:["traicion"],cantidad_castigo:"fuerte",progresivo:true,
      tipo_castigo:"personalizado",personalizado:{singular:"punto",plural:"puntos"}});
    for (let ronda=0;ronda<31;ronda++) {
      const c=motor.siguienteCarta();
      const total=[3,5,7][Math.min(2,Math.floor(ronda/10))]+" puntos";
      assert.equal(c.texto.split(total).length,id==="especial_066"?2:3);
      assert.doesNotMatch(c.texto,/castigo máximo|segundos/);
    }
  }
});

test("el egoísta distingue el coste individual de compartir y de salvarse",()=>{
  const motor=crearMotor({...datos,cartas:[buscar("especial_067")]});
  for (const [i,id] of niveles.entries()) {
    motor.iniciar({...config,categorias:["traicion"],cantidad_castigo:id,tipo_castigo:"trago"});
    const c=motor.siguienteCarta();
    assert.equal(c.solidario,["1 trago","2 tragos","3 tragos"][i]);
    assert.equal(c.penalizacion,[2,3,5][i]+" tragos");
  }
});
