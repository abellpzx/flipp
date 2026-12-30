import {fuenteRegional} from "../scripts/datos.mjs";
const fuente=await fuenteRegional();
// Prueba local en PowerShell desde la raíz. El título debe ser OK.
// $dir = node tests/historial.mjs
// & 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' --headless --disable-gpu "--user-data-dir=$dir/profile" --dump-dom --virtual-time-budget=25000 --mute-audio "$dir/test.html" | Select-Object -First 1
import {readdirSync,writeFileSync,readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,posix} from "node:path";

async function prueba(){
  const {iniciarInterfaz}=await import("flipp/js/partida/partida.js");
  await import("flipp/js/motor/mazo.js");
  const data=leerCartas(window.mazo);
  const $=id=>document.getElementById(id);
  const check=(v,msg)=>{if(!v) throw Error(msg)};
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  localStorage.setItem("flipp_fase1_configuracion_v1",JSON.stringify({
    jugadores:["Alejandrisimo","Maximiliano"],progresivo:true,intensidad:"fuerte"
  }));
  let n=0;
  function generar(){
    const turno=++n;
    if(n===12){
      const fragmentos=[{tipo:"texto",valor:"Carta 12 ¿Qué elegiría "},{tipo:"jugador",valor:"Ana"},
        {tipo:"texto",valor:"?\nPizza\nKebab"}];
      return {tipo:"normal",turno,color:"#BEA4FF",intensidad:"normal",categoriaPrincipal:"dilema",
        familia:"conoces",subcategoria:"conoces",texto:fragmentos.map(p=>p.valor).join(""),fragmentos,
        detalle:{texto:"Votad qué elegiría Ana. Quien falle recibe 2 castigos."},
        efectosVisibles:[],resultados:[]};
    }
    const juego=["ruleta","moneda","naipes","maldita","dadoGrupo"][n-7];
    if(juego) return {tipo:"normal",turno,color:"#abcdef",intensidad:"fuerte",fragmentos:[],
      categoriaPrincipal:"especial",subcategoria:"casino",juego,protagonistas:["Alejandro","Maximiliano"],
      texto:"Carta "+n+" Alejandro, juega por 2 castigos.",penalizacion:"2 castigos",resultados:[]};
    const texto=n===2?"Carta 2 Alejandro contra Pino. Quien saque menos recibe 2 castigos.":"Carta "+n+" "+"Alejandrisimo reparte 9 penitencias. ".repeat(6);
    return {tipo:"normal",turno,color:"#abcdef",intensidad:"fuerte",texto,fragmentos:[],
      ...(n===1?{detalle:{texto:"En 10 s. Máximo 3 s por turno.",fragmentos:[
        {tipo:"texto",valor:"En "},{tipo:"timer",valor:"10 s",segundos:10},{tipo:"texto",valor:". Máximo 3 s por turno."}
      ]}}:{}),
      ...(n===2?{juego:"dados",subcategoria:"casino",protagonistas:["Alejandro","Pino"]}:{}),
      categoriaPrincipal:n===2?"especial":n===3?"mimica":n===4 || n===5?"tabu":n===6?"especial":"basica",
      efectosVisibles:["virus","regla_global"].map(categoria=>({categoria,texto:"Efecto",rondas:3})),
      resultados:[],...(n>=3 && n<=5?{pista:"Secreto "+n+"\nProhibidas",segundos:1}:n===6?{juego:"bomba",penalizacion:"2"}:{})};
  }
  iniciarInterfaz(data,{iniciar(){},exportar:()=>({turno:n}),siguienteCarta:generar,
    saltarCarta:generar,finalizar(){}});
  $("app").inert=false;
  window.frameElement.style.cssText="width:390px;height:844px";
  await espera(60);
  // El modo del menú se aplica antes de entrar en ajustes o comenzar la partida.
  const modo=()=>document.querySelector(".portadaModo.central").dataset.modo;
  const elegir=id=>document.querySelector('.portadaModo[data-modo="'+id+'"]').click();
  elegir("picante");
  check(modo()==="picante" && JSON.parse(localStorage.getItem("flipp_fase1_configuracion_v1")).hot===1,"modo directo");
  $("btnPersonalizar").click();
  $("modoPicante").click();
  $("btnAtras").click();
  check(modo()==="picante" && $("modoPicante").checked,"volver sin guardar");
  elegir("flipp");
  check(!$("modoPicante").checked,"salir de Picante");
  const campo=$("nombreJugador"),lista=$("listaJugadores");
  check(!$("formJugador").getClientRects().length,"entrada oculta");
  $("abrirJugador").click();
  check(lista.querySelectorAll(".jugador").length===2 && lista.getBoundingClientRect().bottom<=campo.getBoundingClientRect().top,"nombres encima del campo");
  check(document.activeElement===campo,"foco al abrir");
  check(!$("modos").offsetHeight && !$("btnEmpezar").offsetHeight && !$("btnPersonalizar").offsetHeight,
    "edición sin modos ni acciones de partida");
  window.frameElement.style.height="490px";
  await espera(60);
  check(Math.abs(campo.getBoundingClientRect().bottom-478)<2 && campo.getBoundingClientRect().top>=0,
    "campo visible al reducir la altura");
  for (const nombre of ["Lola","lola","Eva"]) {
    campo.value=nombre;
    campo.dispatchEvent(new Event("input"));
    $("formJugador").requestSubmit();
  }
  check(lista.querySelectorAll(".jugador").length===4 && document.activeElement===campo,"alta consecutiva sin duplicados");
  window.frameElement.style.height="844px";
  await espera(60);
  check($("formJugador").hidden && $("lobby").scrollTop===0,"restaurar tras cerrar el teclado");
  check($("modos").offsetHeight && $("btnEmpezar").offsetHeight && modo()==="flipp","volver al modo elegido");
  $("abrirJugador").click();
  $("formJugador").requestSubmit();
  await espera(30);
  check($("formJugador").hidden && $("abrirJugador").offsetHeight,"volver a añadir");
  for(let i=0;i<2;i++) lista.querySelector(".jugador:nth-last-child(2) button").click();
  $("abrirJugador").click();
  for(let i=0;i<18;i++) {
    campo.value=String(i).padStart(16,"W");
    $("formJugador").requestSubmit();
    if (i===12) {
      window.frameElement.style.height="370px";
      await espera(80);
      const ultimo=lista.querySelector(".jugador:nth-last-child(2)").getBoundingClientRect();
      const zona=lista.getBoundingClientRect();
      check(zona.height>=3*ultimo.height+12 && zona.top>=0 && ultimo.bottom<=zona.bottom+1 &&
        ultimo.top>=zona.top-1 && campo.getBoundingClientRect().bottom<=370,
        "filas al escribir "+[zona.top,zona.height,ultimo.top,ultimo.bottom,campo.getBoundingClientRect().bottom]);
    }
  }
  await espera(30);
  check(campo.disabled && !$("abrirJugador").offsetHeight,"límite de jugadores");
  for(const [w,h] of [[320,568],[375,667],[430,932],[390,844]]) {
    window.frameElement.style.cssText="width:"+w+"px;height:"+h+"px";
    await espera(60);
    lista.querySelector(".largo button").click();
    $("abrirJugador").click();
    campo.value=String(h).padStart(16,"W");
    $("formJugador").requestSubmit();
    const largos=lista.querySelectorAll(".largo");
    check(largos[0].offsetTop===largos[1].offsetTop && largos[2].offsetTop>largos[1].offsetTop,
      "dos nombres largos por fila "+w);
    check(lista.scrollWidth<=lista.clientWidth && $("btnEmpezar").getBoundingClientRect().bottom<=h,
      "menú con veinte jugadores "+w);
    if (h===932) check(lista.clientHeight>=6*largos[0].offsetHeight+30,"más de cinco filas");
    const hueco=$("btnPersonalizar").getBoundingClientRect().top-lista.getBoundingClientRect().bottom;
    const margen=parseFloat(getComputedStyle(lista.closest(".participantes")).marginBottom);
    check(hueco>=0 && (lista.scrollHeight<=lista.clientHeight+1 || hueco-margen<largos[0].offsetHeight+7),
      "aprovechar todas las filas disponibles "+w);
  }
  while(lista.querySelector(".largo")) lista.querySelector(".largo button").click();
  $("btnEmpezar").click();
  window.frameElement.style.cssText="";
  const back=$("btnAnterior"),next=$("btnSiguiente");
  const sesion=()=>localStorage.getItem("flipp_partida_v1");
  async function listo(){
    for(let i=0;i<150 && next.disabled;i++) {
      for(const a of $("partida").getAnimations({subtree:true})){
        if(a.onfinish && a.playState!=="finished"){
          const fn=a.onfinish;
          a.finish();
          a.onfinish=null;
          fn();
        }
      }
      await espera(20);
    }
    check(!next.disabled,"bloqueo "+n);
  }
  async function mover(b,i){
    b.click();
    check(back.disabled && next.disabled,"doble clic "+i);
    next.click();back.click();
    await listo();
    check($("textoCarta").textContent.startsWith("Carta "+i+" "),"carta "+i);
    check($("consulta").hidden===(n===i),"indicador");
  }
  await listo();
  check(back.disabled && n===1,"primera");
  const timer=document.querySelector("#detalleCarta button");
  check(timer.textContent==="10 s" && document.querySelectorAll("#detalleCarta button").length===1,"plazo único");
  const ancho=timer.offsetWidth;
  timer.click();
  await espera(1150);
  check(timer.textContent==="9 s" && timer.offsetWidth===ancho && !$("barraTiempo").hidden,"cuenta estable");
  timer.click();
  const resto=JSON.parse(sesion()).reloj.restante;
  await espera(1100);
  check(resto>8000 && resto<9000 && timer.textContent==="9 s","pausa manual");
  timer.click();
  $("btnPausa").click();
  await espera(1200);
  check(timer.textContent==="9 s","pausa general");
  $("continuar").click();
  await espera(1100);
  check(timer.textContent==="8 s","reanudar");
  timer.dispatchEvent(new PointerEvent("pointerdown",{isPrimary:true,button:0}));
  await espera(650);
  timer.dispatchEvent(new PointerEvent("pointerup"));
  timer.dispatchEvent(new MouseEvent("click",{detail:1}));
  check(timer.textContent==="10 s" && $("barraTiempo").hidden && !JSON.parse(sesion()).reloj.fin,"pulsación larga");
  timer.click();
  async function probarReloj(){
    const antes=sesion();
    if(n===3) $("reloj").querySelector("button").click();
    else $("btnPista").click();
    await espera(1200);
    check($("dialogoPista").open && sesion()===antes && $("ocultarPista").textContent==="Empezar","lectura sin reloj");
    $("ocultarPista").click();
    const fin=JSON.parse(sesion()).reloj.fin;
    check(back.disabled && fin,"inicio manual");
    await espera(250);
    $("btnPista").click();
    $("ocultarPista").click();
    check(JSON.parse(sesion()).reloj.fin===fin,"reconsulta sin reinicio");
    await espera(1100);
    check(!back.disabled && $("reloj").textContent.includes("Tiempo"),"fin del reloj");
    const boton=$("reloj").querySelector("button");
    check(boton.textContent==="0 s","repetición disponible");
    boton.click();
    check(JSON.parse(sesion()).reloj.fin>fin && !$("reloj").textContent.includes("Tiempo"),"repetir");
    await espera(1150);
    check(!back.disabled && $("reloj").textContent.includes("Tiempo"),"segundo fin");
  }
  for(let i=2;i<=5;i++){
    await mover(next,i);
    if(i===2){
      check($("barraTiempo").hidden,"cancelar al avanzar");
      await mover(back,1);
      check(!$("detalleCarta").querySelector("button") && $("detalleCarta").textContent.includes("10 s."),"historial estático");
      await mover(next,2);
      for(const [w,h] of [[393,784],[784,393],[390,776],[776,390],[393,784],[375,720],[568,320],[320,568],[480,280],[844,390]]){
        window.frameElement.style.width=w+"px";
        window.frameElement.style.height=h+"px";
        await espera(100);
        window.dispatchEvent(new Event("pageshow"));
        const zona=$("zonaCarta");
        const boton=document.querySelector(".mandos button").getBoundingClientRect();
        const marco=zona.getBoundingClientRect();
        check(boton.left>=marco.left && boton.right<=marco.right && boton.top>=marco.top && boton.bottom<=marco.bottom &&
          zona.scrollHeight<=zona.clientHeight && zona.scrollWidth<=zona.clientWidth &&
          $("carta").offsetHeight<=zona.clientHeight-12,
          "dados "+w+"x"+h+" "+$("carta").offsetHeight+"/"+zona.clientHeight);
      }
    }
    if(i===3) await probarReloj();
  }
  const actual=$("carta"),guardada=sesion();
  function revisar(i){
    const antes=sesion();
    $("btnPista").click();
    check($("dialogoPista").open && $("textoPista").textContent.includes("Secreto "+i),"pista "+i);
    $("ocultarPista").click();
    check($("reloj").hidden && sesion()===antes,"consulta sin reloj");
  }
  for(let i=4;i>=2;i--){
    await mover(back,i);
    if(i>=3) revisar(i);
  }
  back.click();
  check(back.disabled && n===5,"cuarta");
  $("btnEfectos").click();
  check($("listaEfectos").querySelectorAll("li").length===2,"efectos");
  $("dialogoEfectos").close();
  for(const [w,h] of [[568,320],[844,390],[480,280],[390,844],[1024,768],[320,568]]){
    const app=window.frameElement;
    app.style.width=w+"px";app.style.height=h+"px";
    await espera(60);
    check(innerWidth===w && innerHeight===h,"viewport");
    const zona=$("zonaCarta"),pie=document.querySelector("#partida footer");
    check(zona.offsetTop>=document.querySelector("#partida header").offsetTop+document.querySelector("#partida header").offsetHeight && zona.offsetTop+zona.offsetHeight<=pie.offsetTop && $("ronda").offsetLeft+$("ronda").offsetWidth<=$("firma").offsetLeft && zona.scrollWidth<=zona.clientWidth,"margen "+w);
  }
  for(let i=3;i<=5;i++) await mover(next,i);
  check(n===5 && actual===$("carta") && guardada && guardada===sesion(),"sesión");
  await probarReloj();
  await mover(back,4);await mover(next,5);
  check($("reloj").textContent.includes("Tiempo"),"reinicio");
  await mover(next,6);
  await mover(back,5);
  revisar(5);
  await mover(next,6);
  document.querySelector(".mandos button").click();
  check(back.disabled && JSON.parse(sesion()).estadoJuego.fin,"bomba");
  for(let i=7;i<=11;i++){
    await mover(next,i);
    for(const [w,h] of [[393,784],[568,320],[480,280],[844,390]]){
      window.frameElement.style.width=w+"px";
      window.frameElement.style.height=h+"px";
      await espera(60);
      window.dispatchEvent(new Event("pageshow"));
      const zona=$("zonaCarta");
      check(zona.scrollHeight<=zona.clientHeight && zona.scrollWidth<=zona.clientWidth,
        "juego "+i+" "+w+"x"+h+" "+$("carta").offsetHeight+"/"+zona.clientHeight);
      for(const b of document.querySelectorAll("#carta button")){
        if(b.offsetWidth) check(b.offsetHeight>=44 && b.offsetWidth>=44,"botón "+i);
      }
    }
  }
  await mover(next,12);
  const opciones=()=>$("alternativasDilema").querySelectorAll("li");
  check($("cabeceraCarta").hidden && !$("alternativasDilema").hidden && opciones().length===2 &&
    opciones()[0].querySelector("use").getAttribute("href").endsWith("#favor") &&
    opciones()[1].querySelector("use").getAttribute("href").endsWith("#contra") &&
    opciones()[0].textContent==="Pizza" && opciones()[1].textContent==="Kebab" &&
    $("textoCarta").querySelector(".nombre-destacado").textContent==="Ana",
    "alternativas de Dilemas");
  const antes=sesion();
  opciones()[0].click();
  check(n===12 && antes===sesion() && !next.disabled && $("decision").hidden,"voto fuera de la pantalla");
  await mover(next,13);
  check($("alternativasDilema").hidden,"salir de Dilemas");
  await mover(back,12);
  check(!$("alternativasDilema").hidden && opciones()[1].textContent==="Kebab","historial de Dilemas");

  // Reconstruir las decisiones ya guardadas sin volver a sortear ni puntuar.
  const {montarJuego}=await import("flipp/js/minijuegos/index.js");
  const recorridos={
    reflejos:[0,0],precision:[0,0],cronometro:[0,0],penaltis:[1,0,1],bomba:[0],mision:[0],
    ruleta:[0],moneda:[0],dados:[0],dadoGrupo:[0],naipes:[1],maldita:[0],
    egoista:[0,0,0],confianza:[0,0,0],sacrificio:[0],traidor:[0,0,0,0,0]
  };
  for (const [juego,pasos] of Object.entries(recorridos)) {
    const datos={juego,texto:"Prueba",protagonistas:["Ana","Leo"],fragmentos:[{tipo:"jugador",valor:"Ana"}],
      tipo_castigo:"castigo",limiteBote:5,penalizacion:"2",pacto:"1",doble:"4",solidario:"1",costeLealtad:"1",parada:"4"};
    const estado={pasos,azar:[0,1],resuelto:true,fin:1000,inicioBomba:0,inicioArcade:0,marca:500};
    const fallo=()=>{throw Error("Resultado duplicado "+juego);};
    const controlador=montarJuego(datos,estado,()=>{},()=>{},(el,t)=>el.textContent=t,()=>500,()=>{},fallo);
    check(!controlador.activo,"Reanudación de "+juego);
    controlador.pausar(true);
    controlador.pausar(false);
    controlador.cerrar();
    check($("minijuego").hidden,"Cierre de "+juego);
  }
}


// Empaquetar en memoria para probar sin servidor ni dependencias externas.
const imports={};
for(const dir of ["js","locales"]) for(const ruta of readdirSync(dir,{recursive:true})){
  if (!ruta.endsWith(".js")) continue;
  const name=dir+"/"+ruta.replaceAll("\\","/");
  const source=readFileSync(name,"utf8")
    .replace(/(from |import )"([.]+\/[^"]+)"/g,(_,prefijo,rel)=>prefijo+'"flipp/'+posix.join(posix.dirname(name),rel)+'"')
    .replaceAll("import.meta.url",JSON.stringify(new URL("../"+name,import.meta.url).href));
  imports["flipp/"+name]="data:text/javascript;base64,"+Buffer.from(source).toString("base64");
}
const html=readFileSync("index.html","utf8").replace(/<link[^>]*>/g,"")
  .replace("</head>",`<style>${readFileSync("css/styles.css","utf8").replace(/@import url\("\.\/([^"]+)"\);/g,(_,p)=>readFileSync("css/"+p,"utf8"))}</style></head>`)
  .replace('<script type="module" src="./js/app.js"></script>',
    `<script type="importmap">${JSON.stringify({imports})}</script>
    <script>window.mazo=${JSON.stringify(fuente)};
    (${prueba})().then(()=>"OK",e=>e.message+" "+e.stack.slice(0,150)).then(r=>parent.document.title=r)</script>`);
const dir=mkdtempSync(join(tmpdir(),"flipp-test-"));

writeFileSync(join(dir,"test.html"),'<title>ERROR</title><iframe width="850" height="390" srcdoc="'+html.replaceAll("&","&amp;").replaceAll('"',"&quot;")+'" ></iframe>');
console.log(dir);

