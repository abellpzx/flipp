import {fuenteRegional} from "../scripts/datos.mjs";
import {readdirSync,writeFileSync,readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,posix} from "node:path";

// Prueba de interfaz con un motor real y recargas en el aviso y tras continuar.
async function prueba(){
  const {iniciarInterfaz}=await import("flipp/js/partida/partida.js");
  const {crearMotor}=await import("flipp/js/motor/motor.js");
  const {guardarSesion,crearEstadisticas,registrarCarta,CLAVE_PARTIDA}=await import("flipp/js/almacenamiento/sesion.js");
  const {localizarDocumento,msg}=await import("flipp/locales/index.js");
  await import("flipp/js/motor/mazo.js");
  const data=leerCartas(window.mazo);
  const $=id=>document.getElementById(id);
  const check=(v,m)=>{if(!v) throw Error(m)};
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  const guardado=()=>JSON.parse(localStorage.getItem(CLAVE_PARTIDA));
  const preferencia=()=>JSON.parse(localStorage.getItem("flipp_fase1_configuracion_v1")).max_rondas;
  const turno=()=>$("numeroTurno").textContent;
  const fase=parent.fase;
  const config={jugadores:["Ana","Pablo","Leo","Eva"],categorias:["mas_probable","regla_global","traicion"],
    cantidad_castigo:"normal",tipo_castigo:"castigo",humor:"sin_filtro",hot:1,max_rondas:30};
  const regla={...data.cartas.find(c=>c.id==="regla_global_009"),duracion:2};
  const juego=data.cartas.find(c=>c.juego==="sacrificio");
  const base={...data,cartas:data.cartas.filter(c=>c.categorias[0]==="mas_probable")};
  const motor=crearMotor(base,sortear=>(nivel,libre,ronda)=>{
    const carta=ronda===29 ? regla : ronda===30 ? juego : null;
    return carta && libre({carta}) ? {carta,humor:carta.humor,elevan:[]} : sortear(nivel,libre);
  });
  async function listo(condicion=()=>!$("btnSiguiente").disabled) {
    for(let i=0;i<150 && !condicion();i++){
      for(const a of $("partida").getAnimations({subtree:true})){
        if(a.onfinish && a.playState!=="finished" && a.playState!=="paused"){
          const fn=a.onfinish;
          a.finish();
          a.onfinish=null;
          fn();
        }
      }
      await espera(20);
    }
    check(condicion(),"transición de la ronda "+turno());
  }
  async function avanzar(condicion){
    $("btnSiguiente").click();
    await listo(condicion);
  }
  if(fase===0){
    localStorage.setItem("flipp_fase1_configuracion_v1",JSON.stringify(config));
    motor.iniciar(config);
    const stats=crearEstadisticas();
    let pantalla;
    for(let i=1;i<=29;i++){
      pantalla=motor.siguienteCarta(undefined,{},30);
      registrarCarta(stats,pantalla,config.jugadores);
    }
    const {resultados,...carta}=pantalla;
    guardarSesion({config,motor:motor.exportar(),stats,pantalla:carta,resultados,eleccion:0,
      estadoJuego:{pasos:[],azar:[]},misionPendiente:false,estadoLimite:null,tiempo:0});
  } else {
    localStorage.setItem(CLAVE_PARTIDA,fase===2 ? parent.continuada : parent.pendiente);
  }
  localizarDocumento(document);
  iniciarInterfaz(data,motor);
  $("app").inert=false;
  check($("recuperacion").open,"recuperación fase "+fase);
  $("recuperar").click();
  if(fase===0){
    await listo();
    check(turno()==="Ronda 29/30","contador antes del límite");
    await avanzar();
    check(turno()==="Ronda 30/30" && guardado().pantalla.juego==="sacrificio" &&
      !$("dialogoLimite").open && $("textoSiguiente").textContent===msg.saltar,"la última ronda deja jugar");
    document.querySelector("#minijuego .mandos button").click();
    check(guardado().estadoJuego.resuelto && !$("dialogoLimite").open &&
      guardado().stats.personas.reduce((s,p)=>s+(p.sacrificios??0),0)===1,"resolver el último minijuego");
    await avanzar();
    check(turno()==="Ronda 30/30" && guardado().pantalla.tipo==="cierre" &&
      guardado().stats.rondas===30 && !$("dialogoLimite").open,"cierre sin consumir una ronda");
    await avanzar(()=>$("dialogoLimite").open);
    const s=guardado();
    check(s.motor.turno===30 && s.stats.rondas===30 && s.estadoLimite==="pendiente","guardar aviso en el límite");
    const cancelar=new Event("cancel",{cancelable:true});
    $("dialogoLimite").dispatchEvent(cancelar);
    check(cancelar.defaultPrevented && $("dialogoLimite").open && $("btnSiguiente").disabled,"el aviso exige una decisión");
    parent.pendiente=localStorage.getItem(CLAVE_PARTIDA);
  } else if(fase===1){
    check($("dialogoLimite").open && turno()==="Ronda 30/30","recuperar el aviso");
    $("seguirLimite").click();
    await listo();
    const s=guardado();
    check(turno()==="Ronda 31" && s.stats.rondas===31 && s.motor.turno===31 &&
      s.estadoLimite==="continuado" && s.config.max_rondas===30 && preferencia()===30,"seguir sin cambiar preferencias");
    check(s.stats.personas.reduce((a,p)=>a+(p.sacrificios??0),0)===1,"minijuego no puntuado dos veces");
    parent.continuada=localStorage.getItem(CLAVE_PARTIDA);
  } else if(fase===2){
    await listo();
    check(turno()==="Ronda 31" && !$("dialogoLimite").open,"recuperar partida continuada");
    await avanzar();
    check(turno()==="Ronda 32" && guardado().stats.rondas===32,"seguir tras recarga");
  } else {
    check($("dialogoLimite").open,"recuperar aviso para finalizar");
    $("finalizarLimite").click();
    check(!$("dialogoLimite").open && $("finPartida").open && $("rondasFin").textContent==="30" &&
      !guardado() && preferencia()===30,"finalizar con el resumen exacto");
    $("finPartida").close();
    $("btnEmpezar").click();
    await listo();
    check(turno()==="Ronda 01/30" && guardado().estadoLimite===null,"la nueva partida conserva la duración");
  }
}

const fuente=await fuenteRegional();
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
    (${prueba})().then(()=>parent.siguienteFase(),e=>parent.document.title=e.message+" "+e.stack.slice(0,150))</script>`);
const dir=mkdtempSync(join(tmpdir(),"flipp-duracion-"));
const escapar=s=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;");
writeFileSync(join(dir,"test.html"),'<title>ERROR</title><iframe id="prueba" width="390" height="844" srcdoc="'+escapar(html)+'"></iframe><script>window.fase=0;window.siguienteFase=()=>{if(++fase===4)document.title="OK";else setTimeout(()=>{let f=document.getElementById("prueba");f.srcdoc=f.srcdoc;},0);};</script>');
console.log(dir);
