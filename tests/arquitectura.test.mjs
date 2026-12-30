import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {posix} from "node:path";
import {execFileSync} from "node:child_process";
import {raiz,archivosWeb,recursos} from "../scripts/recursos.mjs";
import {leer} from "../scripts/datos.mjs";
import {gruposMenu,fondos} from "../js/comun/catalogo.js";
import {descripcion,ejemplos,titulosGrupo} from "../locales/index.js";
import {iniciarInterfaz} from "../js/partida/partida.js";

test("la interfaz y el editor se pueden importar y el catálogo cubre cada mazo una vez",async ()=>{
  assert.equal(typeof iniciarInterfaz,"function");
  assert.equal(typeof (await import("../personalizados/index.js")).instalar,"function");
  const catalogo=leer("catalogo.json");
  const ids=[];
  for(const [grupo,mazos] of gruposMenu){
    assert.ok(titulosGrupo[grupo]);
    for(const id of mazos.filter(id=>Object.hasOwn(catalogo,id))){
      assert.equal(catalogo[id].grupo,grupo);
      assert.deepEqual(fondos[id],catalogo[id].iconos);
      assert.ok(descripcion[id] && ejemplos[id],id);
      ids.push(id);
    }
  }
  assert.deepEqual(ids.sort(),Object.keys(catalogo).sort());
});

test("los índices y las huellas publicados están al día",()=>{
  execFileSync(process.execPath,["scripts/manifest.mjs","--comprobar"],{cwd:raiz});
});

test("la distribución contiene las dependencias de ambos arranques y excluye las fuentes privadas",()=>{
  const rutas=new Set(archivosWeb());
  const {publicos}=recursos();
  assert.ok(!publicos.some(p=>p.startsWith("admin/")));
  for (const p of rutas) {
    assert.doesNotMatch(p,/^(docs|tests|scripts|\.git)\/|\.(md|zip)$/);
    const fuente=readFileSync(new URL(p,raiz),"utf8");
    if (!/\.(js|css)$/.test(p)) continue;
    for(const [,relativa] of fuente.matchAll(/(?:from\s+|import\s*\(?|@import url\(|new URL\()["'](\.{1,2}\/[^"'#]+(?:\.js|\.css|\.svg))/g)){
      const destino=posix.join(posix.dirname(p),relativa);
      assert.ok(rutas.has(destino),p+" → "+destino);
    }
  }
});
