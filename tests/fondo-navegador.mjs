// Prueba del fondo sin servidor. Ejecutar como historial.mjs (véase docs/publicacion.md).
import {readFileSync,writeFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

async function prueba() {
  const $=id=>document.getElementById(id);
  const espera=()=>new Promise(r=>setTimeout(r,60));
  const check=(v,msg)=>{if(!v) throw Error(msg)};
  const fondo=document.querySelector(".fondoMenu"), simbolos=[...fondo.querySelectorAll("svg")];
  const centro=n=>{const r=n.getBoundingClientRect();return (r.left+r.right)/2};
  const visible=()=>getComputedStyle(fondo).display!=="none";
  for (const [ancho,alto] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[2560,1440]]) {
    window.frameElement.style.cssText=`width:${ancho}px;height:${alto}px`;
    await espera();
    const r=fondo.getBoundingClientRect(), l=$("lobby").getBoundingClientRect();
    check(r.width===ancho && r.height===alto && r.left===0 && r.top===0,"fondo completo "+ancho);
    check(l.width===Math.min(ancho,520) && Math.abs(centro($("lobby"))-ancho/2)<1,"lobby centrado "+ancho);
    check(getComputedStyle(fondo).pointerEvents==="none" && simbolos.every(s=>
      s.getBBox().width>0 && getComputedStyle(s).animationName==="none"),"símbolos visibles y estáticos "+ancho);
    if(ancho>=768) check([0,2].every(i=>centro(simbolos[i])<l.left) &&
      [1,3,4].every(i=>centro(simbolos[i])>l.right),"símbolos en los laterales "+ancho);
  }
  window.frameElement.style.cssText="width:390px;height:844px";
  await espera();
  const lobby=$("lobby"), previo=fondo.getBoundingClientRect();
  // Simular el tamaño del lobby cuando se abre el teclado en el viewport visual.
  $("formJugador").hidden=false;
  lobby.style.setProperty("--alto-visible","420px");
  lobby.style.setProperty("--inicio-visible","20px");
  check(lobby.getBoundingClientRect().height===420 && fondo.getBoundingClientRect().height===previo.height &&
    fondo.getBoundingClientRect().top===previo.top,"fondo independiente de la edición de jugadores");
  for(const id of ["ajustesGenerales","personalizar","partida"]) {
    lobby.hidden=true;
    $(id).hidden=false;
    check(!visible(),"fondo oculto en "+id);
    $(id).hidden=true;
    lobby.hidden=false;
    check(visible(),"fondo visible al volver de "+id);
  }
  document.documentElement.classList.add("giroPreparacion");
  check(!visible(),"fondo oculto al pedir el giro");
  document.documentElement.classList.remove("giroPreparacion");
  check(visible(),"fondo visible al volver a vertical");
}

// Los símbolos se incluyen en el documento para probar su renderizado sin servidor.
const css=readFileSync("css/styles.css","utf8").replace(/@import url\("\.\/([^"]+)"\);/g,(_,p)=>readFileSync("css/"+p,"utf8"));
const simbolos=readFileSync("icons/fondos.svg","utf8").replace("<svg ",'<svg width="0" height="0" style="position:absolute" ');
const html=readFileSync("index.html","utf8").replace(/<link[^>]*>|<script[^>]*><\/script>/g,"")
  .replace("</head>",`<style>${css}</style></head>`)
  .replace("<body>","<body>"+simbolos).replaceAll('href="./icons/fondos.svg#','href="#')
  .replace("</body>",`<script>(${prueba})().then(()=>"OK",e=>e.message).then(r=>parent.document.title=r)</script></body>`);
const dir=mkdtempSync(join(tmpdir(),"flipp-fondo-"));
writeFileSync(join(dir,"test.html"),'<title>ERROR</title><iframe srcdoc="'+html.replaceAll("&","&amp;").replaceAll('"',"&quot;")+'"></iframe>');
console.log(dir);
