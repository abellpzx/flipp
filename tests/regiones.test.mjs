import test from "node:test";
import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import {readFileSync} from "node:fs";
import {leer} from "../scripts/datos.mjs";

test("cada región reconstruye el catálogo en orden y rechaza listas duplicadas",async ()=>{
  await assert.rejects(cargarRegion(leer,"xx-XX"),/desconocida/);
  const datos=await cargarRegion(leer);
  const indice=leer("es-ES/manifest.json");
  assert.deepEqual(Object.keys(datos.categorias),Object.keys(leer("catalogo.json")));
  for (const [id,ficha] of Object.entries(indice.mazos)) {
    assert.equal(datos.categorias[id].nombre,ficha.nombre);
    assert.equal(datos.cartas.filter(c=>c.categorias[0]===id).length,ficha.cartas);
  }
  const clave=Object.keys(leer("es-ES/variables.jsonc").variables)[0];
  await assert.rejects(cargarRegion(p=>{
    const d=leer(p);
    if (p.endsWith("/yo_nunca.jsonc")) d.variables[clave]={};
    return d;
  }),/Lista repetida/);
});

for (const admin of [false,true]) test("instalación offline y reutilización de mazos en "+(admin?"Admin":"Flipp"),async ()=>{
  const base="https://example.org/flipp/";
  const archivos=new Map(),eventos={},descargas=[];
  const script=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  const abrir=async nombre=>{
    if (!archivos.has(nombre)) archivos.set(nombre,new Map());
    const m=archivos.get(nombre);
    return {
      async addAll(peticiones){for (const p of peticiones) script(p.url.slice(base.length));},
      async match(url){return m.get(url)?.clone();},
      async put(url,r){m.set(url,r);}
    };
  };
  const ctx={
    URL,Request,TextEncoder,crypto:globalThis.crypto,
    location:new URL(base),registration:{scope:base+(admin?"admin/":"")},flippAdmin:admin,
    caches:{open:abrir,keys:async()=>[...archivos.keys()]},
    addEventListener(tipo,f){eventos[tipo]=f;},
    importScripts(...urls){for (const url of urls) runInNewContext(script(url.slice(base.length)),ctx);},
    async fetch(url){descargas.push(url);return new Response(script(url.slice(base.length)));}
  };
  ctx.self=ctx;
  runInNewContext(script("sw.js"),ctx);
  const instalar=()=>new Promise((resolve,reject)=>eventos.install({waitUntil:p=>p.then(resolve,reject)}));
  await instalar();
  const [nombre]=archivos.keys();
  archivos.set(nombre+"-previa",archivos.get(nombre));
  archivos.delete(nombre);
  descargas.length=0;
  await instalar();
  assert.ok(!descargas.some(url=>url.endsWith(".jsonc")));
  ctx.fetch=()=>{throw Error("Sin conexión");};
  const datos=await cargarRegion(async archivo=>{
    let respuesta;
    eventos.fetch({request:new Request(base+"data/"+archivo),respondWith:p=>respuesta=p});
    return leerJSONC(await (await respuesta).text());
  });
  assert.deepEqual(datos,await cargarRegion(leer));
});

import { elegirRegion, claveRegional } from "../js/region.js";
import { modosDisponibles } from "../js/menu/modos.js";

test("selección manual, dispositivos y regiones de prueba",()=>{
  const registro={predeterminada:"es-ES",regiones:{
    "es-ES":{idioma:"es",publicada:true},"es-MX":{idioma:"es",publicada:true},"es-AR":{idioma:"es",publicada:true},
    "en-US":{idioma:"en",publicada:false}
  }};
  assert.equal(elegirRegion(registro,false,null,["es-MX"]),"es-MX");
  assert.equal(elegirRegion(registro,false,null,["es-AR"]),"es-AR");
  assert.equal(elegirRegion(registro,false,"es-ES",["es-AR"]),"es-ES");
  assert.equal(elegirRegion(registro,false,"en-US",["en-US"]),"es-ES");
  assert.equal(elegirRegion(registro,true,"en-US",["es-ES"]),"en-US");
  assert.equal(claveRegional("historial","es-ES"),"historial");
  assert.notEqual(claveRegional("historial","es-MX"),"historial");
});

test("variantes independientes, exclusión y sustitución de cartas compartidas",async()=>{
  const indice=leer("es-ES/manifest.json");
  indice.region="es-MX";
  const ficha={idioma:"es",extensiones:["casino"]};
  const activos=catalogoRegional(leer("catalogo.json"),ficha);
  indice.mazos=Object.fromEntries(activos.map(([id])=>[id,indice.mazos[id]]));
  const rutaMazo=indice.mazos.mas_probable.archivo;
  indice.mazos.mas_probable.comun="base";
  const base=leer("es-ES/"+rutaMazo);
  const [compartida,adaptada,omitida]=base.cartas;
  const lecturas=[];
  function cargar(p) {
    lecturas.push(p);
    if (p==="regiones.json") return {regiones:{"es-MX":ficha}};
    if (p==="es-MX/manifest.json") return indice;
    if (p==="comun/es/"+rutaMazo) return structuredClone(base);
    if (p==="es-MX/"+rutaMazo) return {id:base.id,nombre:"Variante",
      cartas:[{...adaptada,peso:2}],excluir:[omitida.id]};
    return leer(p.replace("es-MX/","es-ES/"));
  }
  const datos=await cargarRegion(cargar,"es-MX");
  assert.equal(datos.categorias.mas_probable.nombre,"Variante");
  assert.equal(datos.categorias.mas_probable.comunes,base.cartas.length-2);
  assert.ok(datos.cartas.some(c=>c.id===compartida.id));
  assert.equal(datos.cartas.find(c=>c.id===adaptada.id).peso,2);
  assert.ok(!datos.cartas.some(c=>c.id===omitida.id));
  assert.ok(!lecturas.some(p=>/packs\/(arcade|traicion)/.test(p)));
  const modos=modosDisponibles(Object.keys(datos.categorias),datos.categorias);
  assert.ok(modos.every(m=>!m.mazos.includes("arcade")));
  assert.ok(modos[0].mazos.includes("casino"));
  indice.mazos.arcade=leer("es-ES/manifest.json").mazos.arcade;
  await assert.rejects(cargarRegion(cargar,"es-MX"),/no autorizada/);
  assert.throws(()=>catalogoRegional(leer("catalogo.json"),{extensiones:["yo_nunca"]}),/Extensiones/);
});
