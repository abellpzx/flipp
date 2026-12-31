// Prueba del editor sin servidor, con Edge headless (véase docs/publicacion.md).
import {readdirSync,readFileSync,writeFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,posix} from "node:path";

async function prueba(vista=false) {
  const {abrirEditor}=await import("flipp/personalizados/editor.js");
  const {nuevoMazo,nuevaCarta}=await import("flipp/personalizados/modelo.js");
  const {claveLocal}=await import("flipp/js/entorno.js");
  const espera=(ms=40)=>new Promise(r=>setTimeout(r,ms));
  const check=(v,msg)=>{if (!v) throw Error(msg);};
  const q=(s,raiz=document)=>raiz.querySelector(s);
  const abrir=()=>q("dialog.mp-estudio[open]");
  const boton=(nombre,raiz=abrir())=>[...raiz.querySelectorAll("button")].find(b=>b.textContent===nombre||b.getAttribute("aria-label")===nombre);
  const pulsar=(nombre,raiz=abrir())=>{const b=boton(nombre,raiz);check(b&&!b.disabled,"botón "+nombre);b.click();};
  const texto=()=>q(".mp-escribir",abrir());
  function escribir(s) {const t=texto();t.focus();t.textContent=s;t.dispatchEvent(new InputEvent("input",{bubbles:true,data:s}));}
  const original={...nuevoMazo(),nombre:"Prueba",autor:"Ana",importado:true,cartas:[{...nuevaCarta(),texto:"<j1>"},{...nuevaCarta(),texto:"Segunda"}]};
  let guardado;
  const ctx={existe:true,oficiales:{},jugadores:["Ana","Leo"],configuracion:()=>({tipo:"castigo",intensidad:"normal",humor:3,hot:0}),cambiar:async m=>{guardado=m;}};
  const clave=claveLocal("borrador_"+original.id);
  const borrador=()=>JSON.parse(localStorage.getItem(clave));
  window.frameElement.style.cssText="width:390px;height:844px";
  abrirEditor(structuredClone(original),ctx);await espera();
  check(abrir().querySelectorAll(".mp-tira .mp-miniatura").length===2,"carrusel inicial");
  check(q(".mp-cuerpo",abrir()).clientHeight>100,"espacio de edición");
  check(q(".mp-barra",abrir()).scrollWidth<=q(".mp-barra",abrir()).clientWidth,"barra de herramientas");
  if (vista) return;
  escribir("Primera editada");await espera(180);
  check(borrador().m.cartas[0].texto==="Primera editada","borrador en escritura");
  q(".mp-tira .mp-miniatura:nth-child(2)",abrir()).click();check(texto().textContent==="Segunda","cambio continuo");
  pulsar("Deshacer");check(texto().textContent==="<j1>","deshacer texto global");
  pulsar("Rehacer");check(borrador().m.cartas[0].texto==="Primera editada","rehacer texto global");
  pulsar("Vista general");pulsar("Seleccionar");
  for (const id of original.cartas.map(c=>c.id)) q(".mp-general [data-carta='"+id+"']",abrir()).click();
  pulsar("Duplicar");check(borrador().m.cartas.length===4,"duplicación múltiple");
  pulsar("Deshacer");check(borrador().m.cartas.length===2,"deshacer duplicación");
  pulsar("Carrusel");q(".mp-tira .mp-miniatura:nth-child(2)",abrir()).click();
  pulsar("Acciones de carta");pulsar("Mover a la izquierda",q('dialog[aria-label="Carta 2"][open]'));await espera();
  check(borrador().m.cartas[0].id===original.cartas[1].id,"reordenación");
  pulsar("Probar mazo");await espera();
  const prueba=q("dialog.mp-prueba[open]");check(prueba&&prueba.offsetWidth>prueba.offsetHeight,"prueba horizontal");
  pulsar("Carta de prueba siguiente",prueba);pulsar("Cerrar prueba",prueba);await espera();
  pulsar("Ampliar vista");await espera();
  const ampliada=q("dialog.mp-ampliada[open]");check(ampliada&&ampliada.offsetWidth>ampliada.offsetHeight,"ampliación horizontal");
  pulsar("Cerrar vista ampliada",ampliada);await espera();
  pulsar("Mazo");check(q('input[readonly]',abrir())?.value==="Ana","autor protegido");
  pulsar("Cartas");pulsar("Añadir carta");await espera(180);
  check(abrir().querySelector(".mp-invalida"),"indicador carta vacía");
  pulsar("Guardar");check(!guardado&&abrir().querySelector(".mp-error").textContent,"guardar bloqueado");
  escribir("Tercera");await espera(180);pulsar("Cerrar");await espera();
  check(!abrir()&&borrador().m.cartas.length===3,"cierre conserva borrador");
  abrirEditor(structuredClone(original),ctx);await espera();check(texto().textContent==="Tercera","recuperación y selección");
  window.frameElement.style.cssText="width:320px;height:400px";texto().focus();await espera(120);
  check(abrir().classList.contains("mp-teclado"),"modo teclado");
  const cuerpo=q(".mp-cuerpo",abrir()),barra=q(".mp-barra",abrir());
  check(cuerpo.clientHeight>45&&barra.getBoundingClientRect().bottom<=innerHeight+1,"edición con teclado");
  texto().blur();window.frameElement.style.cssText="width:390px;height:844px";await espera();
  pulsar("Guardar");await espera();check(guardado?.cartas.length===3&&guardado.autor==="Ana"&&!borrador(),"guardar toda la edición");
  const grande={...nuevoMazo(),nombre:"Grande",cartas:Array.from({length:120},(_,i)=>({...nuevaCarta(),texto:"Texto "+i}))};
  abrirEditor(grande,ctx);await espera();pulsar("Vista general");
  const buscar=q('input[type="search"]',abrir());buscar.value="Texto 119";buscar.dispatchEvent(new Event("input"));
  check(abrir().querySelectorAll(".mp-general .mp-miniatura").length===1,"buscar entre 120 cartas");
  pulsar("Cerrar");
}

const imports={};
for (const dir of ["js","locales","personalizados"]) for (const ruta of readdirSync(dir,{recursive:true})) {
  if (!ruta.endsWith(".js")) continue;
  const name=dir+"/"+ruta.replaceAll("\\","/");
  const source=readFileSync(name,"utf8")
    .replace(/(from |import )"([.]+\/[^\"]+)"/g,(_,p,r)=>p+'"flipp/'+posix.join(posix.dirname(name),r)+'"')
    .replaceAll("import.meta.url",JSON.stringify(new URL("../"+name,import.meta.url).href));
  imports["flipp/"+name]="data:text/javascript;base64,"+Buffer.from(source).toString("base64");
}
const css=readFileSync("css/styles.css","utf8").replace(/@import url\("\.\/([^\"]+)"\);/g,(_,p)=>readFileSync("css/"+p,"utf8"));
const html=readFileSync("index.html","utf8").replace(/<link[^>]*>/g,"")
  .replace("</head>",`<style>${css}\n${readFileSync("personalizados/estilos.css","utf8")}</style></head>`)
  .replace('<script type="module" src="./js/app.js"></script>',`<script type="importmap">${JSON.stringify({imports})}</script>
  <script>(${prueba})(${process.argv.includes("--vista")}).then(()=>"OK",e=>e.message+" "+e.stack.slice(0,200)).then(r=>parent.document.title=r)</script>`);
const dir=mkdtempSync(join(tmpdir(),"flipp-editor-"));
writeFileSync(join(dir,"test.html"),'<title>ERROR</title><iframe width="390" height="844" srcdoc="'+html.replaceAll("&","&amp;").replaceAll('"',"&quot;")+'"></iframe>');
console.log(dir);
