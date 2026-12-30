import test from "node:test";
import assert from "node:assert/strict";
import { limpiarNombre } from "../js/comun/jugadores.js";
import { crearPreferencias } from "../js/almacenamiento/storage.js";
import { crearMotor } from "../js/motor/motor.js";
import { ajustarVentanaJugadores, evitarSaltoIOS, mostrarEnMenu } from "../js/menu/menu.js";

test("el menú sigue el viewport visual de iOS, incluido el desplazamiento del documento",()=>{
  const propiedades=new Map();
  const lobby={
    parentElement:{getBoundingClientRect:()=>({top:-20})},
    style:{setProperty:(k,v)=>propiedades.set(k,v),removeProperty:k=>propiedades.delete(k)}
  };
  ajustarVentanaJugadores(lobby,{height:390,offsetTop:84,scale:1});
  assert.equal(propiedades.get("--alto-visible"),"390px");
  assert.equal(propiedades.get("--inicio-visible"),"104px");
  ajustarVentanaJugadores(lobby,{height:810,offsetTop:0,scale:1.5});
  assert.equal(propiedades.size,0);
  ajustarVentanaJugadores(lobby,{height:390,offsetTop:84,scale:1});
  ajustarVentanaJugadores(lobby);
  assert.equal(propiedades.size,0);
});

test("al añadir nombres se desplaza solo el menú lo necesario para mantener visible el formulario",()=>{
  const lobby={scrollTop:100,getBoundingClientRect:()=>({top:84,bottom:474})};
  const control=(top,bottom)=>({getBoundingClientRect:()=>({top,bottom})});
  mostrarEnMenu(lobby,control(420,466));
  assert.equal(lobby.scrollTop,104);
  mostrarEnMenu(lobby,control(180,226));
  assert.equal(lobby.scrollTop,104);
  mostrarEnMenu(lobby,control(70,116));
  assert.equal(lobby.scrollTop,78);
  mostrarEnMenu(lobby,control(400,446),control(454,484));
  assert.equal(lobby.scrollTop,100);
});

test("solo se pone en mayúscula la inicial y se limita el nombre a 16 caracteres",()=>{
  assert.equal(limpiarNombre("  álex   de la Vega "), "Álex de la Vega");
  assert.equal(limpiarNombre("iSa"), "ISa");
  assert.equal(limpiarNombre("abcdefghijklmnopq"), "Abcdefghijklmnop");
  assert.equal(limpiarNombre("123456789012345😀"), "123456789012345");
});

test("el menú recupera hasta 20 nombres distintos y el motor rechaza al jugador 21",t=>{
  const anteriores = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  t.after(()=>{
    if (anteriores) Object.defineProperty(globalThis,"localStorage",anteriores);
    else delete globalThis.localStorage;
  });
  const grupo = Array.from({length:21},(_,i)=>"jugador "+i);
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:()=>JSON.stringify({jugadores:["","JUGADOR 0",...grupo]})
  }});
  const datos = {cartas:[],categorias:{}};
  const {jugadores} = crearPreferencias(datos);
  assert.equal(jugadores.length,20);
  assert.equal(jugadores.at(-1),"Jugador 19");
  assert.throws(()=>crearMotor(datos).iniciar({jugadores:grupo}),/20 jugadores/);
});

test("al tocar el nombre en iPhone el campo se aparta un fotograma para que Safari no mueva la página",t=>{
  let pendiente;
  const anterior=globalThis.requestAnimationFrame;
  t.after(()=>{ globalThis.requestAnimationFrame=anterior; });
  globalThis.requestAnimationFrame=fn=>{ pendiente=fn; };
  const campo={style:{transform:""}};
  evitarSaltoIOS(campo);
  assert.match(campo.style.transform,/translateY\(-/);
  pendiente();
  assert.equal(campo.style.transform,"");
});
