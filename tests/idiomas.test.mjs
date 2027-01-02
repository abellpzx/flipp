import test from "node:test";
import assert from "node:assert/strict";
import {validarTextos,validarPlantilla} from "../scripts/idiomas.mjs";
import {recursos} from "../scripts/recursos.mjs";
import {texto} from "../scripts/datos.mjs";
import {msg} from "../locales/es-ES/mensajes.js";

test("una traducción conserva los marcadores y los atributos de accesibilidad",()=>{
  const base={turno:"Le toca a {nombre}."};
  validarTextos(base,{turno:"{nombre} juega."},"prueba");
  assert.throws(()=>validarTextos(base,{turno:"Le toca."},"prueba"),/marcadores/);
  assert.throws(()=>validarTextos(base,{},"prueba"),/turno/);
  assert.throws(()=>validarPlantilla('<button data-i18n="texto aria-label:cerrar">',{texto:"X"},"prueba"),/cerrar/);
});

test("los mensajes dinámicos y los iconos de la interfaz existen localmente",()=>{
  const {publicos,admin}=recursos();
  const html=texto("../index.html");
  for (const p of [...publicos,...admin].filter(p=>/\.(js|html)$/.test(p))) {
    const s=texto("../"+p);
    for (const [,clave] of s.matchAll(/\bmsg\.(\w+)/g)) assert.ok(msg[clave]?.trim(),p+" "+clave);
    for (const [,id] of s.matchAll(/href="#(ui-[\w-]+)"/g)) assert.ok(html.includes('id="'+id+'"'),p+" "+id);
  }
});
