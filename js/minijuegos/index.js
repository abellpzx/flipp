import { preferenciasGenerales } from "../almacenamiento/generales.js";
import { crear } from "../comun/interfaz.js";
import { partidaBomba } from "./bomba.js";
import { ruleta } from "./ruleta.js";
import { dadoGrupo, dadosDuelo } from "./dado.js";
import { moneda } from "./moneda.js";
import { naipes } from "./casino.js";
import { egoista, confianza, sacrificio, traidor } from "./traicion.js";
import { maldita } from "./maldita.js";
import { mision } from "./mision.js";
import { arcade } from "./arcade.js";
import { partidaPenaltis } from "./penaltis.js";

export { ritmoBomba, trazarMecha, estadoMecha, carreraBomba } from "./bomba.js";
export { recorridoRuleta, caidaRuleta } from "./ruleta.js";
export { agujaArcade, evaluarArcade } from "./arcade.js";
export { reglasTraidor, resultadoTraidor } from "./traicion.js";

export function montarJuego(datos,estado,ajustar,actualizar,escribirDestacados,ahora,guardar,resultado) {
  const {juego,protagonistas = [],penalizacion} = datos;
  const [uno,dos] = protagonistas;
  const zona = document.getElementById("zonaCarta");
  const texto = document.getElementById("textoCarta");
  const panel = document.getElementById("minijuego");
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let terminado=false;
  const vida={pausado:false,cerrado:false,reproduciendo:true,audio:null,salida:null,pulso:null};
  // Reproducir sin animaciones solo los pasos de la carta en curso. Así una
  // recarga conserva las tiradas, el bote y las decisiones que siguen ocultas.
  let posicion=0;
  function azar(n) {
    estado.azar[posicion] ??= Math.floor(Math.random()*n);
    return estado.azar[posicion++];
  }
  const escena = crear("div","escena");
  const ayuda = crear("div","ayuda");
  const botones = crear("div","mandos");
  panel.replaceChildren(escena,ayuda,botones);
  panel.hidden = false;
  function ajustarPanel() {
    if (vida.reproduciendo) return;
    ajustar();
    zona.scrollTop = 0;
  }
  function opciones(...acciones) {
    botones.replaceChildren(...acciones.map(([nombre,accion],indice) => {
      const b = crear("button","",nombre);
      b.type = "button";
      b.onclick = () => {
        if (!vida.reproduciendo) {
          estado.pasos.push(indice);
          actualizar();
        }
        accion();
        if (!vida.reproduciendo) guardar();
      };
      return b;
    }));
    ajustarPanel();
  }
  function animar(nodo,fotogramas,ms,fin,easing="ease-out") {
    botones.querySelectorAll("button").forEach(b => b.disabled = true);
    if (vida.reproduciendo) return fin();
    const animacion=nodo.animate(reducido ? [] : fotogramas,{duration:reducido ? 50 : ms,easing});
    animacion.onfinish=()=>{ if (!vida.cerrado) fin(); };
  }
  function terminar(mensaje,detalle="",evento) {
    terminado = true;
    if (!estado.resuelto) {
      estado.resuelto=true;
      resultado(evento);
      guardar();
    }
    escribirDestacados(texto,mensaje);
    escribirDestacados(ayuda,detalle);
    opciones();
    if (!vida.reproduciendo) actualizar();
  }
  function liberarAudio() {
    vida.audio?.close().catch(()=>{});
    vida.audio = null;
  }
  function vibrar(patron) {
    try { if (preferenciasGenerales.vibracion || patron===0) navigator.vibrate?.(patron); } catch { /* No disponible. */ }
  }
  const modos = {reflejos:arcade,precision:arcade,cronometro:arcade,penaltis:partidaPenaltis,
    bomba:partidaBomba,ruleta,dados:dadosDuelo,moneda,naipes,maldita,mision,
    dadoGrupo,sacrificio,egoista,confianza,traidor};
  modos[juego]({
    datos,estado,juego,uno,dos,penalizacion,vida,ahora,reducido,
    panel,texto,escena,ayuda,botones,escribirDestacados,ajustarPanel,
    azar,opciones,animar,terminar,liberarAudio,vibrar
  });
  for (const i of estado.pasos) botones.children[i].click();
  vida.reproduciendo=false;
  ajustarPanel();
  function detener() {
    if (vida.cerrado) return;
    vida.cerrado=true;
    for (const b of botones.children) b.disabled=true;
    for (const a of panel.getAnimations({subtree:true})) a.pause();
    clearInterval(vida.pulso);
    if (["bomba","ruleta","penaltis","dados","dadoGrupo","moneda"].includes(juego)) vibrar(0);
    liberarAudio();
  }
  return {
    get activo() { return !terminado; },
    pausar(valor) {
      vida.pausado=valor;
      if (vida.audio || juego==="bomba") {
        if (valor) {
          vibrar(0);
          vida.audio?.suspend().catch(()=>{});
        } else vida.audio?.resume().catch(()=>{});
      }
    },
    detener,
    cerrar() {
      detener();
      for (const a of panel.getAnimations({subtree:true})) a.cancel();
      if (juego==="ruleta") panel.classList.remove("casinoRuleta","saleRuleta","aciertoRuleta","falloRuleta");
      if (juego==="dadoGrupo") panel.classList.remove("casinoDado");
      panel.replaceChildren();
      panel.hidden = true;
    }
  };
}
