import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
import test from "node:test";
import assert from "node:assert/strict";
import "../js/motor/mazo.js";
import {crearEscenario} from "./escenarios.mjs";
import {crearPreferencias,separarRoast} from "../js/almacenamiento/storage.js";
import {elegirJugador, esperaPantalla, importesTraidor} from "../js/motor/equilibrado.js";
import {reglasTraidor, resultadoTraidor} from "../js/minijuegos/index.js";

const datos = leerCartas(fuente);
const buscar = id => datos.cartas.find(c => c.id === id);
const jugadores = ["Ana","Leo","Eva","Pablo","Rita","Mario"];
const config = {jugadores,categorias:["mas_probable"],humor:"sin_filtro",hot:1};
const base = {id:"base",categorias:["mas_probable"],texto:"{J1}",humor:0,hot:0};
const fija = (id,turnoFijo,duracion) => ({...buscar(id),turnoFijo,...(duracion ? {duracion} : {})});
function partida(cartas,ajustes={}) {
  const motor = crearEscenario({...datos,cartas});
  motor.iniciar({...config,...ajustes});
  return motor;
}
function semilla(t) {
  let s=935;
  t.mock.method(Math,"random",()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296));
}
const nombres = c => c.fragmentos.filter(f=>f.tipo==="jugador").map(f=>f.valor);

test("el reparto prioriza al menos reciente, desempata al azar y se reinicia",t=>{
  let azar=0;
  t.mock.method(Math,"random",()=>azar);
  assert.equal(elegirJugador(["Ana","Leo","Eva"],new Map([["Ana",5]]),3),"Leo");
  assert.equal(elegirJugador(["Ana","Leo"],new Map([["Ana",5]]),2),"Ana");
  azar=0.99;
  assert.equal(elegirJugador(["Ana","Leo","Eva"],new Map(),3),"Eva");
  azar=0;
  const m=partida([base]);
  assert.equal(m.siguienteCarta().texto,"Ana");
  assert.equal(m.siguienteCarta().texto,"Leo");
  m.iniciar(config);
  assert.equal(m.siguienteCarta().texto,"Ana");
  const grupo=partida([{...base,texto:"{J1} {J2} {J3} {J4} {J1}"}]);
  const lista=nombres(grupo.siguienteCarta());
  assert.equal(new Set(lista).size,4);
  assert.equal(lista[0],lista[4]);
});

test("la elección solo ofrece jugadores y Saltar cancela el giro sin gastar turno extra",t=>{
  t.mock.method(Math,"random",()=>0);
  const m=partida([base,fija("accion_002",1)]);
  const inicio=m.siguienteCarta();
  assert.equal(inicio.opciones[1],"Leo");
  const giro=m.siguienteCarta(1);
  assert.equal(giro.turno,1);
  assert.ok(nombres(giro).includes("Leo"));
  assert.equal(m.siguienteCarta().texto,"Ana");
  const otro=partida([base,fija("accion_002",1)]);
  const opcion=otro.siguienteCarta();
  assert.deepEqual(opcion.opciones.slice(1),jugadores.slice(1));
  const nueva=otro.saltarCarta(opcion);
  assert.equal(nueva.turno,2);
  assert.equal(nueva.texto,"Leo");
});

test("pesos relativos y categorías bloqueadas, con mazos independientes",t=>{
  semilla(t);
  const {disponibles}=crearPreferencias(datos);
  assert.equal(disponibles.length,23);
  assert(disponibles.includes("lectura_labios") && disponibles.includes("quien_soy"));
  assert(!disponibles.includes("cartas_personalizadas"));
  assert(!("cartas_personalizadas" in datos.categorias));
  const anterior={...datos,categorias:{...datos.categorias,cartas_personalizadas:{}}};
  assert.deepEqual(crearPreferencias(anterior).disponibles,disponibles);
  for(const id of disponibles){
    const esperado=["bomba","casino","traicion","arcade"].includes(id) ? 1/3 : id.startsWith("cultura_") ? 0.5 : id==="redes" ? 0.75 : 1;
    assert.equal(datos.categorias[id].peso ?? 1,esperado);
  }
  const m=partida([base,{...base,id:"trivial",categorias:["cultura_cine"]},
    buscar("especial_014"),buscar("especial_017"),buscar("especial_021")],
    {categorias:["mas_probable","cultura_cine","traicion","casino","bomba"]});
  const total=12000, conteo={};
  for(let i=0;i<total;i++){
    const c=m.siguienteCarta();
    conteo[c.id]=(conteo[c.id]??0)+1;
  }
  for(const [id,p] of Object.entries({base:2/5,trivial:1/5,especial_014:2/15,especial_017:2/15,especial_021:2/15})){
    assert(Math.abs(conteo[id]/total-p)<.015,id);
  }
  for(const peso of [0,-1,"1",null]){
    assert.throws(()=>leerCartas(JSON.stringify({categorias:{mas_probable:{peso}},cartas:[base]})),/peso/);
  }
});

test("solo reglas sustituye directamente, sin duraciones, brindis ni mazo Hardcore",t=>{
  semilla(t);
  const ajustes={categorias:["regla_global"],cantidad_castigo:"fuerte",progresivo:true};
  const m=partida(datos.cartas,ajustes);
  for(let i=1;i<=200;i++){
    const c=m.siguienteCarta();
    assert.equal(c.categoriaPrincipal,"regla_global");
    assert.equal(c.soloReglas,true);
    assert.equal(c.turno,i);
    assert.deepEqual(c.efectosVisibles,[]);
    assert.doesNotMatch(c.texto,/rondas|undefined|[{}]/i);
    if(i===31)assert.equal(c.intensidad,"fuerte");
  }
  for(const regla of datos.cartas.filter(c=>c.textoSoloReglas)){
    const c=partida([regla],ajustes).siguienteCarta();
    assert.doesNotMatch(c.texto,/rondas|undefined|[{}]/i);
  }
});

test("los efectos compartidos reservan a los dos afectados, las referencias quedan libres",t=>{
  t.mock.method(Math,"random",()=>0);
  const m=partida([base,fija("virus_001",1),fija("virus_005",2),fija("virus_004",3)]);
  const a=m.siguienteCarta(),b=m.siguienteCarta(),c=m.siguienteCarta();
  assert.deepEqual(nombres(a).slice(0,2),["Ana","Leo"]);
  assert.equal(nombres(b)[0],"Eva");
  assert.equal(nombres(c)[0],"Pablo");
  const otro=partida([base,fija("virus_005",1),fija("virus_004",2)],{jugadores:jugadores.slice(0,2)});
  const ref=nombres(otro.siguienteCarta())[1];
  assert.equal(nombres(otro.siguienteCarta())[0],ref);
});

test("se reparten primero los efectos, se admite uno de cada tipo y se deja descansar al curado",t=>{
  t.mock.method(Math,"random",()=>0);
  const dos={jugadores:jugadores.slice(0,2)};
  const m=partida([base,fija("virus_004",1,3),fija("virus_066",2,4),fija("virus_005",3,3)],dos);
  const virus=m.siguienteCarta(),mision=m.siguienteCarta(),otro=m.siguienteCarta();
  assert.equal(nombres(virus)[0],"Ana");
  assert.equal(nombres(mision)[0],"Leo");
  assert.equal(nombres(otro)[0],"Leo");
  const fin=m.siguienteCarta();
  assert.equal(fin.turno,3);
  assert.equal(fin.efectosVisibles.length,2);
  assert.equal(fin.efectosVisibles[0].texto,"Leo tiene una misión secreta.");
  const nueva=partida([base,fija("virus_004",1,1),fija("virus_005",2)],dos);
  assert.equal(nombres(nueva.siguienteCarta())[0],"Ana");
  assert.equal(nueva.siguienteCarta().tipo,"cierre");
  assert.equal(nombres(nueva.siguienteCarta())[0],"Leo");
});

test("Virus mantiene el reparto 80/20 cuando ambas variantes están disponibles",t=>{
  semilla(t);
  const cartas=["virus_004","virus_066"].map(id=>({...buscar(id),duracion:1}));
  const m=partida(cartas,{categorias:["virus"]});
  let misiones=0;
  for(let i=1;i<=4000;i++){
    const c=m.siguienteCarta();
    if(c.juego==="mision") misiones++;
    const cierre=m.siguienteCarta();
    assert.equal(cierre.tipo,"cierre");
    assert.equal(cierre.turno,i);
  }
  assert(Math.abs(misiones/4000-0.2)<0.02);
});

test("cada misión conserva su dueño y penalización, incluso si varias terminan juntas",t=>{
  t.mock.method(Math,"random",()=>0.99);
  const m=partida([base,fija("virus_066",9,4),fija("virus_067",10,3),fija("virus_068",11,2),
    fija("accion_001",12,1)],{cantidad_castigo:"fuerte",progresivo:true});
  for(let i=1;i<9;i++)m.siguienteCarta();
  const misiones=[m.siguienteCarta(),m.siguienteCarta(),m.siguienteCarta()];
  assert.equal(new Set(misiones.map(c=>nombres(c)[0])).size,3);
  assert.deepEqual(misiones.map(c=>c.penalizacion),["4 castigos","4 castigos","7 castigos"]);
  for(const [i,c] of misiones.entries()) {
    assert.equal(c.efectosVisibles.length,i+1);
    for(const [j,efecto] of c.efectosVisibles.entries()) {
      assert.equal(efecto.texto,nombres(misiones[j])[0]+" tiene una misión secreta.");
      assert.equal(efecto.rondas,4-i);
    }
  }
  const ultima=m.siguienteCarta();
  assert.equal(ultima.turno,12);
  assert.deepEqual(ultima.efectosVisibles.map(e=>e.rondas),[1,1,1]);
  const primera=m.siguienteCarta();
  assert.equal(primera.etiqueta,"GIRO DE GUIÓN");
  assert.equal(primera.resultados.length,3);
  for(const [i,c] of primera.resultados.entries()){
    assert.equal(c.turno,12);
    assert.equal(nombres(c)[0],nombres(misiones[i])[0]);
    assert.equal(c.penalizacion,misiones[i].penalizacion);
    assert.deepEqual(c.efectosVisibles,[]);
  }
  assert.equal(m.siguienteCarta().turno,13);
});

test("el brindis se baraja como cualquier carta sin reservar la ronda 26",t=>{
  t.mock.method(Math,"random",()=>0);
  const brindis={...base,id:"basica_070",texto:"¡Todos de pie! Brindad por esta noche."};
  const m=partida([base,brindis]);
  for(let i=1;i<=26;i++) assert.equal(m.siguienteCarta().id,i%2 ? "basica_070" : base.id);
});

test("las resoluciones preceden al cambio de nivel sin acortar el virus",()=>{
  const m=partida([base,fija("virus_001",7,5),fija("accion_001",10,1),fija("accion_001",25,1)],
    {cantidad_castigo:"normal",progresivo:true});
  for(let i=1;i<=26;i++){
    const c=m.siguienteCarta();
    assert.equal(c.turno,i);
    if(i>=7 && i<=11) assert.equal(c.efectosVisibles[0].rondas,12-i);
    if([10,11,25].includes(i)){
      const fin=m.siguienteCarta();
      assert.equal(fin.turno,i);
      assert.equal(fin.tipo,"cierre");
      assert.equal(fin.intensidad,i===10?"suave":"normal");
    }
    if(i===26)assert.equal(c.id,base.id);
  }
});

test("al saturarse solo los efectos, el grupo elige un cierre público sin avanzar de ronda",t=>{
  t.mock.method(Math,"random",()=>0);
  const m=partida([fija("virus_001",1),buscar("virus_004"),buscar("virus_066")],
    {jugadores:jugadores.slice(0,2),categorias:["virus"]});
  const a=m.siguienteCarta(),b=m.siguienteCarta(),limite=m.siguienteCarta();
  assert.equal(a.id,"virus_001");
  assert.equal(b.juego,"mision");
  assert.equal(limite.tipo,"limite");
  assert.equal(limite.turno,2);
  assert.equal(limite.efectosVisibles.length,2);
  assert.equal(limite.opciones.length,2);
  assert(!JSON.stringify(limite).includes(b.pista.split("\n")[0]));
  const fin=m.siguienteCarta(1);
  assert.equal(fin.etiqueta,"FIN DE VIRUS");
  assert.equal(fin.turno,2);
  assert.equal(m.siguienteCarta().turno,3);
});

test("las reglas son neutras y conservan sus siete familias en todos los niveles",()=>{
  const reglas=datos.cartas.filter(c=>c.categorias[0]==="regla_global");
  assert.equal(reglas.length,38);
  assert.equal(new Set(reglas.map(c=>c.familia)).size,7);
  for(const regla of reglas){
    assert.equal(regla.humor,0);
    assert.deepEqual(regla.duracion,[4,10]);
    assert.doesNotMatch(regla.texto,/\{cantidad_castigo\}/);
    if(regla.perfilCastigo==="acumulativo") assert.match(regla.texto,/\{castigo_bajo\}/);
  }
  for(const humor of ["basica","gamberra","sin_filtro"]){
    const m=partida(reglas,{categorias:["regla_global"],humor});
    const ciclo=Array.from({length:reglas.length},()=>m.siguienteCarta());
    assert.equal(new Set(ciclo.map(c=>c.id)).size,reglas.length);
    assert(ciclo.every(c=>c.humor===0));
  }
});

test("familias, carga e incompatibilidades se aplican en ambos sentidos",()=>{
  for(const par of [["085","090"],["002","158"],["142","153"],["009","025"],["025","093"],["021","virus_006"],["002","virus_001"]]){
    const ids=par.map(id=>id.startsWith("virus")?id:"regla_global_"+id);
    for(const [a,b] of [ids,[...ids].reverse()]){
      const m=partida([base,fija(a,1),fija(b,2)]);
      assert.equal(m.siguienteCarta().id,a);
      assert.equal(m.siguienteCarta().id,base.id);
    }
  }
  const m=partida([base,fija("regla_global_002",1),fija("regla_global_001",2),fija("regla_global_097",3)]);
  assert.equal(m.siguienteCarta().efectosVisibles.length,1);
  assert.equal(m.siguienteCarta().efectosVisibles.length,2);
  assert.equal(m.siguienteCarta().id,base.id);
});

test("al recargar se conservan las tres reglas hasta su cierre automático",()=>{
  const ids=["regla_global_097","regla_global_085","regla_global_002"];
  const cartas=[base,...ids.map((id,i)=>fija(id,i+1,10)),fija("regla_global_111",4,10)];
  const m=partida(cartas);
  for(const id of ids) assert.equal(m.siguienteCarta().id,id);
  const estado=JSON.parse(JSON.stringify(m.exportar()));
  // El escenario retira del mazo las cartas de turno fijo. Al recargar se usa el mazo real.
  const nuevo=partida([base,...ids.map(buscar),fija("regla_global_111",4,10)]);
  nuevo.restaurar(config,estado);
  assert.equal(nuevo.siguienteCarta().id,base.id);
  for(let turno=5;turno<=10;turno++){
    const c=nuevo.siguienteCarta();
    assert.equal(c.turno,turno);
    assert.deepEqual(c.efectosVisibles.map(e=>e.id),ids);
  }
  const cierre=nuevo.siguienteCarta();
  assert.equal(cierre.id,ids[0]+"_fin_10");
  assert.deepEqual(cierre.efectosVisibles.map(e=>e.id),ids.slice(1));
});

test("los límites por persona y por grupo se mantienen en partidas largas de efectos",t=>{
  semilla(t);
  for(const n of [2,3,4,5,6,8,15,20]){
    const grupo=Array.from({length:n},(_,i)=>"J"+i);
    const m=partida(datos.cartas,{jugadores:grupo,categorias:["virus","regla_global"]});
    const misiones=new Map(), virus=new Map();
    let ronda=0;
    for(let i=0;i<500;i++){
      const salida=m.siguienteCarta(1);
      for(const c of [salida,...salida.resultados]){
        if(c.tipo==="normal")ronda++;
        assert.equal(c.turno,ronda);
        if(c.tipo==="cierre"){
          const id=c.id.split("_fin_")[0];
          misiones.delete(id);virus.delete(id);
        } else if(c.tipo==="normal" && c.categoriaPrincipal==="virus"){
          if(c.juego==="mision")misiones.set(c.id,nombres(c)[0]);
          else virus.set(c.id,nombres(c).slice(0,buscar(c.id).afectados??1));
        }
        const reglas=c.efectosVisibles.filter(e=>e.categoria==="regla_global");
        assert(reglas.length<=3);
        assert.equal(new Set(reglas.map(r=>r.familia)).size,reglas.length);
        assert.equal(new Set(reglas.map(r=>r.rondas)).size,reglas.length);
        assert(reglas.reduce((s,r)=>s+buscar(r.id).carga,0)<=6);
        for(const r of reglas) for(const id of buscar(r.id).incompatibles??[]) {
          assert(!virus.has(id) && !reglas.some(otra=>otra.id===id));
        }
        assert(c.efectosVisibles.every(e=>e.categoria==="regla_global" || e.categoria==="virus"));
        const personas=[...virus.values()].flat();
        assert.equal(new Set(personas).size,personas.length);
        assert.equal(new Set(misiones.values()).size,misiones.size);
        assert(virus.size<=Math.floor(n/2)+1);
        assert(misiones.size<=Math.ceil(n/2));
      }
    }
    assert(ronda>100);
  }
});

test("El traidor muestra las cuatro resoluciones con la misma unidad y tres importes distintos",t=>{
  t.mock.method(Math,"random",()=>0.999);
  const carta=buscar("especial_014");
  for(let n=2;n<=9;n++){
    const {pacto,doble,completo}=importesTraidor(n);
    assert(0<pacto && pacto<doble && doble<completo);
  }
  const m=partida([carta],{categorias:["traicion"],cantidad_castigo:"fuerte",
    tipo_castigo:"personalizado",personalizado:{singular:"reto",plural:"retos"}});
  const c=m.siguienteCarta(),[uno,dos]=c.protagonistas;
  assert.deepEqual([c.pacto,c.doble,c.penalizacion],["3 retos","7 retos","10 retos"]);
  assert.match(resultadoTraidor(c,false,false),/3 retos/);
  assert.match(resultadoTraidor(c,true,true),/7 retos/);
  assert.equal(resultadoTraidor(c,true,false),uno+" se salva. "+dos+" recibe 10 retos.");
  assert.equal(resultadoTraidor(c,false,true),dos+" se salva. "+uno+" recibe 10 retos.");
  assert(reglasTraidor(c).every(s=>s.includes("retos")));
  m.iniciar({...config,categorias:["traicion"],cantidad_castigo:"suave"});
  const suave=m.siguienteCarta();
  assert.deepEqual([suave.pacto,suave.doble,suave.penalizacion],["1 castigo","3 castigos","4 castigos"]);
});

test("la espera depende de la pantalla que se deja",()=>{
  assert.equal(esperaPantalla({categoriaPrincipal:"mas_probable"}),650);
  assert.equal(esperaPantalla({categoriaPrincipal:"traicion"}),900);
  assert.equal(esperaPantalla({categoriaPrincipal:"castigo_maximo"}),1200);
  for (const categoriaPrincipal of ["regla_global","virus","accion","cultura_general","traicion"]) {
    assert.equal(esperaPantalla({tipo:"cierre",categoriaPrincipal}),["virus","regla_global"].includes(categoriaPrincipal)?350:500);
  }
  assert.equal(esperaPantalla({categoriaPrincipal:"traicion"},true),500);
});

test("Roast y Caos se eligen por separado y comparten peso cuando coinciden",t=>{
  semilla(t);
  const anterior={categorias:["caos"]};
  separarRoast(anterior);
  assert.deepEqual(anterior.categorias,["caos","roast"]);
  anterior.categorias=["caos"];
  separarRoast(anterior);
  assert.deepEqual(anterior.categorias,["caos"]);
  const cartas=[base,buscar("caos_001"),buscar("roast_009")];
  const roast=partida(cartas,{categorias:["roast"]}).siguienteCarta();
  assert.equal(roast.categoriaPrincipal,"roast");
  assert.match(roast.detalle.texto,/público/);
  const pareja=partida(cartas,{categorias:["roast"],jugadores:jugadores.slice(0,2)}).siguienteCarta();
  assert.ok(pareja.detalle.texto.includes("reír a "+pareja.papeles.objetivo[0]));
  assert.notEqual(roast.papeles.hater[0],roast.papeles.objetivo[0]);
  assert.equal(partida(cartas,{categorias:["caos"]}).siguienteCarta().categoriaPrincipal,"caos");
  const motor=partida(cartas,{categorias:["mas_probable","caos","roast"]});
  const recuento={mas_probable:0,caos:0,roast:0};
  for(let i=0;i<4000;i++) recuento[motor.siguienteCarta().categoriaPrincipal]++;
  for(const id of ["caos","roast"]) assert.ok(Math.abs(recuento[id]-1000)<130);
});

test("Caos adapta parejas, susurros, teléfono y manos al tamaño del grupo",()=>{
  for(let n=2;n<=20;n++){
    const ajustes={categorias:["caos"],jugadores:Array.from({length:n},(_,i)=>"Jugador "+i)};
    for(const [id,admitida] of [["caos_028",n>=5&&n%2===1],["caos_043",n>=4],["caos_051",n>=6],["caos_052",n>=4]]){
      const iniciar=()=>partida([buscar(id)],ajustes);
      if(!admitida){
        assert.throws(iniciar,/categoría con cartas disponibles/);
        continue;
      }
      const c=iniciar().siguienteCarta();
      assert.equal(c.id,id);
      assert.doesNotMatch(c.texto,/[{}]/);
      if(id==="caos_043") assert.ok(c.texto.includes("exactamente "+Math.ceil(n/2)+" manos"));
      if(id==="caos_052") assert.ok(c.detalle.texto.includes("7 castigos"));
    }
  }
});
