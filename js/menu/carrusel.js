import { msg } from "../../locales/index.js";
import { contarCartas, etiquetas } from "../../locales/index.js";
import { $, crear, pulso } from "../comun/interfaz.js";
import { coincide, modoGuardado, modosDisponibles, personalizado } from "./modos.js";

function ilustracion(id) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const uso=document.createElementNS(svg.namespaceURI,"use");
  uso.setAttribute("href",new URL("../../icons/modos.svg#"+id,import.meta.url).href);
  svg.setAttribute("viewBox","0 0 160 160");
  svg.setAttribute("aria-hidden","true");
  svg.append(uso);
  return svg;
}

// El desplazamiento horizontal no debe impedir hacer scroll vertical por el menú.
function permitirArrastre(pista,mover) {
  let inicio,arrastrando=false;
  pista.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    arrastrando=false;
    inicio={x:e.clientX,y:e.clientY,id:e.pointerId};
    e.target.setPointerCapture(e.pointerId);
  };
  pista.onpointermove=e=>{
    if (e.pointerId!==inicio?.id) return;
    const dx=e.clientX-inicio.x;
    if (!arrastrando) {
      const dy=Math.abs(e.clientY-inicio.y);
      if (dy>6 && dy>Math.abs(dx)) { inicio=null;arrastrando=true;return; }
      if (Math.abs(dx)<6) return;
      arrastrando=true;
      pista.classList.add("arrastrando");
    }
    const limite=pista.clientWidth*.85;
    pista.style.setProperty("--arrastre",Math.max(-limite,Math.min(limite,dx))+"px");
  };
  pista.onpointerup=pista.onpointercancel=pista.onlostpointercapture=e=>{
    if (e.pointerId!==inicio?.id) return;
    const dx=e.clientX-inicio.x;
    inicio=null;
    pista.classList.remove("arrastrando");
    pista.style.removeProperty("--arrastre");
    if (e.type==="pointerup" && arrastrando && Math.abs(dx)>pista.clientWidth*.12) mover(-Math.sign(dx));
  };
  pista.addEventListener("click",e=>{
    if (arrastrando && e.detail) e.stopPropagation();
  },true);
}

export function prepararModos({datos,disponibles,seleccion,picante,alElegir,verMazos,nombreMezcla=()=>null}) {
  const mostrarPlus=!/^1\.0(?:\.|$)/.test(globalThis.FLIPP_VERSION);
  const opciones=modosDisponibles(disponibles,datos.categorias);
  const mezcla={...personalizado,mazos:[]};
  const pista=$("portadasModo"), puntos=$("puntosModo");
  let actual,manual,picanteManual,picanteMezcla;

  const tarjetas=[...opciones,mezcla].map(modo=>{
    const portada=crear("button","portadaModo");
    portada.type="button";
    portada.dataset.modo=modo.id;
    portada.style.setProperty("--tono",modo.color);
    const nombre=crear("strong","",modo.id==="flipp" ? "flipp." : modo.nombre);
    const cantidad=crear("span","cantidadCartas");
    const gratis=crear("span"), flippPlus=crear("span","flippPlusModo");
    cantidad.append(gratis);
    if (mostrarPlus) cantidad.append(" · ",flippPlus);
    portada.append(nombre,crear("span","fraseModo",modo.texto),cantidad,ilustracion(modo.id));
    const punto=crear("button","puntoModo");
    punto.type="button";
    punto.setAttribute("aria-label",modo.nombre);
    punto.style.setProperty("--tono",modo.color);
    punto.onclick=()=>elegir(modo);
    portada.onclick=()=>modo===actual ? verMazos() : elegir(modo);
    pista.append(portada);
    puntos.append(punto);
    return {modo,portada,punto,gratis,flippPlus,nombre};
  });

  const total=()=>opciones.length+Number(manual);
  const indice=()=>tarjetas.findIndex(t=>t.modo===actual);
  function mostrar(animar) {
    const n=total(), centro=indice();
    pista.classList.toggle("sinTransicion",!animar);
    tarjetas.forEach(({modo,portada,punto,gratis,flippPlus,nombre},i)=>{
      const titulo=modo===mezcla ? nombreMezcla({mazos:mezcla.mazos,hot:Number(!!picanteMezcla)}) || modo.nombre : modo.nombre;
      nombre.textContent=modo.id==="flipp" ? "flipp." : titulo;
      punto.setAttribute("aria-label",titulo);
      const totalCartas=datos.cartas.filter(c=>c.categorias.every(id=>modo.mazos.includes(id))).length;
      gratis.textContent=contarCartas(totalCartas);
      flippPlus.replaceChildren(gratis.textContent+etiquetas.conPlus,crear("i","simboloPlus","+"));
      punto.hidden=portada.hidden=i>=n;
      const activo=modo===actual;
      let lado=i-centro;
      if (lado>n/2) lado-=n;
      if (lado< -n/2) lado+=n;
      portada.style.setProperty("--lado",Math.max(-2,Math.min(2,lado)));
      portada.classList.toggle("lejana",Math.abs(lado)>1);
      portada.classList.toggle("central",activo);
      portada.tabIndex=activo ? 0 : -1;
      portada.setAttribute("aria-hidden",String(!activo));
      punto.setAttribute("aria-pressed",String(activo));
      portada.setAttribute("aria-label",titulo+". "+modo.texto+" "+gratis.textContent+". "+(mostrarPlus?flippPlus.textContent+". ":"")+msg.verMazos);
      if (activo) $("estadoModo").textContent=titulo;
    });
    $("ayudaPicante").textContent=actual.id==="picante"
      ? msg.elModoPicanteDaPrioridadALas
      : msg.incluyePreguntasIntimasYRetosDeContenido;
  }

  function elegir(modo) {
    if (modo===actual) return;
    pulso();
    actual=modo;
    seleccion.clear();
    for (const id of modo.mazos) if (disponibles.includes(id)) seleccion.add(id);
    picante.checked=modo===mezcla ? picanteMezcla : modo.id==="picante" || picanteManual;
    mostrar(true);
    alElegir();
  }
  function mover(paso) {
    elegir(tarjetas[(indice()+paso+total())%total()].modo);
  }
  permitirArrastre(pista,mover);
  $("modos").onkeydown=e=>{
    if (!pista.contains(e.target) && !puntos.contains(e.target)) return;
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
    e.preventDefault();
    if (e.key==="Home" || e.key==="End") elegir(tarjetas[e.key==="Home" ? 0 : total()-1].modo);
    else mover(e.key==="ArrowLeft" ? -1 : 1);
    const t=tarjetas[indice()];
    if (puntos.contains(e.target)) t.punto.focus({preventScroll:true});
    if (pista.contains(e.target)) t.portada.focus({preventScroll:true});
  };

  // El borrador manual se puede recuperar al recorrer los modos hasta salir del menú.
  function personalizar() {
    actual=mezcla;
    manual=true;
    mezcla.mazos=[...seleccion];
    picanteMezcla=picante.checked;
    picanteManual=picante.checked;
    mostrar(false);
  }
  picante.onchange=()=>{
    pulso();
    picanteManual=picante.checked;
    if (actual===mezcla || (actual.id==="picante" && !picante.checked)) personalizar();
  };
  return {
    cargar(ajustes) {
      const id=modoGuardado(ajustes.modo,ajustes.hot,seleccion,opciones);
      actual=opciones.find(m=>m.id===id);
      manual=false;
      picanteManual=!!ajustes.hot && id!=="picante";
      if (!actual) personalizar();
      else mostrar(false);
    },
    comprobar() {
      if (actual && !coincide(actual,seleccion)) personalizar();
    },
    refrescar() { mostrar(false); },
    get id() { return actual.id; }
  };
}
