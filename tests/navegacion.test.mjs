import test from "node:test";
import assert from "node:assert/strict";
import { protegerBordes } from "../js/comun/navegacion.js";
import { guardarArchivo } from "../js/comun/archivos.js";

const ios={userAgent:"iPhone",standalone:true};
const ventana={innerWidth:390,matchMedia:()=>({matches:false})};

test("los bordes físicos de iOS se protegen sin cancelar los gestos interiores",()=>{
  let inicio;
  const doc={addEventListener(tipo,fn,opciones){
    assert.equal(tipo,"touchstart");
    assert.deepEqual(opciones,{capture:true,passive:false});
    inicio=fn;
  }};
  protegerBordes(doc,ios,ventana);
  function bloqueado(x,n=1,cancelable=true){
    let cancelado=false;
    inicio({touches:Array.from({length:n},()=>({clientX:x})),cancelable,preventDefault(){cancelado=true}});
    return cancelado;
  }
  assert.ok(bloqueado(4));
  assert.ok(bloqueado(386));
  assert.ok(!bloqueado(100));
  assert.ok(!bloqueado(4,2));
  assert.ok(!bloqueado(4,1,false));
  ventana.innerWidth=844;
  assert.ok(bloqueado(840));
  inicio=undefined;
  protegerBordes(doc,{...ios,standalone:false},ventana);
  protegerBordes(doc,{userAgent:"Android",standalone:true},ventana);
  assert.equal(inicio,undefined);
});

test("en iOS instalado se comparte el archivo sin crear una URL de descarga",async ()=>{
  let recibido;
  const nav={...ios,canShare:()=>true,share:async dato=>{recibido=dato.files[0]}};
  const blob=new Blob(['{"formato":"flipp"}'],{type:"application/octet-stream"});
  await guardarArchivo(blob,"Grupo.flipp",null,nav,ventana);
  assert.equal(recibido.name,"Grupo.flipp");
  assert.equal(recibido.type,blob.type);
  assert.equal(await recibido.text(),await blob.text());
  await assert.rejects(guardarArchivo(blob,"Grupo.flipp",null,{...nav,canShare:()=>false},ventana),/No se puede guardar/);
});

test("en el navegador normal se conserva la descarga y se libera el enlace",async t=>{
  const pasos=[];
  const enlace={click(){pasos.push("descarga")},remove(){pasos.push("retirar")}};
  const panel={ownerDocument:{createElement:()=>enlace},append(){pasos.push("adjuntar")}};
  t.mock.method(URL,"createObjectURL",()=>"blob:prueba");
  t.mock.method(URL,"revokeObjectURL",url=>pasos.push(url));
  t.mock.method(globalThis,"setTimeout",fn=>{fn()});
  await guardarArchivo(new Blob(["datos"]),"Grupo.flipp",panel,{userAgent:"Android"},ventana);
  assert.equal(enlace.download,"Grupo.flipp");
  assert.deepEqual(pasos,["adjuntar","descarga","retirar","blob:prueba"]);
});
