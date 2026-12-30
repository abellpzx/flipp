import {test} from "node:test";
import assert from "node:assert/strict";
import {CLAVE_GENERALES, leerGenerales, preferenciasGenerales} from "../js/almacenamiento/generales.js";
import {crearSonido} from "../js/minijuegos/sonido.js";

test("los ajustes generales conservan los valores por defecto y las preferencias guardadas",()=>{
  assert.deepEqual(leerGenerales({getItem:()=>null}),{sonido:true,vibracion:true,pantalla:true});
  assert.deepEqual(leerGenerales({getItem:clave=>{
    assert.equal(clave,CLAVE_GENERALES);
    return JSON.stringify({sonido:false,pantalla:false});
  }}),{sonido:false,vibracion:true,pantalla:false});
  assert.deepEqual(leerGenerales({getItem:()=>"{malformado"}),{sonido:true,vibracion:true,pantalla:true});
});

test("desactivar el sonido evita crear el contexto de audio",()=>{
  const anterior=preferenciasGenerales.sonido;
  const vida={audio:null};
  try {
    preferenciasGenerales.sonido=false;
    crearSonido({vida}).prepararAudio();
    assert.equal(vida.audio,null);
  } finally { preferenciasGenerales.sonido=anterior; }
});
