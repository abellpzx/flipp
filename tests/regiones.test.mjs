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
