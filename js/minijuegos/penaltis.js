import { msg } from "../../locales/index.js";
import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";

// Penaltis · Portería de neón. Todo se dibuja en 844 x 390, como la bomba.
const neon="#ff5be3", cian="#52f7ff", hueco="#260450";
const extremidad=(d,color=neon)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="19"/><path d="${d}" fill="none" stroke="${hueco}" stroke-width="11"/>`;
const guante=(x,y)=>`<circle cx="${x}" cy="${y}" r="12" fill="#0b4a63" stroke="${cian}" stroke-width="4.5"/>`;
const pieza=(etiqueta)=>`<${etiqueta} fill="${hueco}" stroke="${neon}" stroke-width="4.5"/>`;
const carasPortero={
  listo:`<path d="M-10 -5L-3 -3M10 -5L3 -3M-4 9H4"/><path d="M-6 2h.1M6 2h.1" stroke-width="5"/>`,
  triste:`<path d="M-11 -3L-4 -6M11 -3L4 -6M-6 11Q0 5 6 11"/><path d="M-6 2h.1M6 2h.1" stroke-width="5"/>`,
  feliz:`<path d="M-10 1Q-7 -4 -3 1M10 1Q7 -4 3 1M-8 7Q0 17 8 7Z"/>`
};
const cabezaPortero=(x,y,cara)=>`<g transform="translate(${x} ${y})">${pieza('circle r="19"')}<path d="M-18 -6Q-6 -8 2 -13Q8 -7 18 -6" fill="none" stroke="${neon}" stroke-width="4"/><g fill="none" stroke="#fff" stroke-width="3">${carasPortero[cara]}</g></g>`;
function dibujoPortero(pose,cara) {
  if (pose==="vuela") return extremidad("M-46 -6L-92 -16L-95 -26")+extremidad("M-46 8L-84 26L-82 36")+extremidad("M12 11L74 9")+
    pieza('path d="M-30 -20L-60 -16V20L-30 21Z"')+pieza('rect x="-34" y="-22" width="62" height="44" rx="14"')+
    extremidad("M16 -9L74 -11")+guante(82,-14)+guante(82,9)+cabezaPortero(36,-30,cara);
  const abrazo=pose==="agarra";
  return extremidad("M-12 -42L-20 -6H-28")+extremidad("M12 -42L20 -6H28")+pieza('path d="M-24 -62H24L27 -38H4L0 -46L-4 -38H-27Z"')+
    (abrazo ? "" : extremidad("M-20 -93L-43 -76L-50 -96")+extremidad("M20 -93L43 -76L50 -96"))+
    pieza('rect x="-25" y="-106" width="50" height="46" rx="14"')+
    (abrazo ? extremidad("M-22 -94L-38 -74L-20 -70")+extremidad("M22 -94L38 -74L20 -70") : `<text y="-74" text-anchor="middle" font-size="24" font-weight="900" fill="#fff">1</text>`)+
    cabezaPortero(0,-122,cara)+(abrazo ? "" : guante(-52,-103)+guante(52,-103));
}
// La red cede alrededor del balón.
function dibujoRed(bx=0,by=0,fuerza=0) {
  const lineas=[], punto=(x,y)=>{
    const d=Math.exp(-((x-bx)**2+(y-by)**2)/2600)*fuerza;
    return (x+(bx-x)*d*.55).toFixed(1)+" "+(y+(by-y)*d*.55+d*12).toFixed(1);
  };
  for (let x=242;x<=602;x+=20) { let s=""; for (let y=124;y<=262;y+=23) s+=(s?"L":"M")+punto(x,y); lineas.push(s); }
  for (let y=136;y<=258;y+=17) { let s=""; for (let x=226;x<=618;x+=28) s+=(s?"L":"M")+punto(x,y); lineas.push(s); }
  return lineas.join("");
}
const sueloPenaltis=Array.from({length:61},(_,i)=>`M${422+(i-30)*34} 266L${422+(i-30)*250} 482`).join("")+
  [266,274,285,301,323,353,392,440].map(y=>`M-900 ${y}H1744`).join("");
const porteria="M222 266V120H622V266";
const ilustracionPenaltis=`
<svg viewBox="0 0 844 390" aria-hidden="true">
  <defs>
    <linearGradient id="penaltiCesped" x1="0" y1="266" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#7b10b8"/><stop offset="1" stop-color="#2a0550"/></linearGradient>
    <linearGradient id="penaltiLineas" x1="0" y1="266" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="${neon}" stop-opacity=".95"/><stop offset="1" stop-color="${neon}" stop-opacity=".22"/></linearGradient>
  </defs>
  <g class="camara" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-900" y="266" width="2644" height="400" fill="url(#penaltiCesped)"/>
    <path d="${sueloPenaltis}" stroke="url(#penaltiLineas)" stroke-width="2" fill="none"/>
    <rect x="222" y="120" width="400" height="146" fill="#16022e" opacity=".62"/>
    <path class="red" fill="none" stroke="#b77bff" stroke-width="1.4" opacity=".65"/>
    <g fill="none" stroke="${cian}"><path d="${porteria}" stroke-width="34" opacity=".08"/><path d="${porteria}" stroke-width="22" opacity=".16"/><path d="${porteria}" stroke-width="9"/><path d="${porteria}" stroke="#e9feff" stroke-width="3"/></g>
    <g class="porteroPenalti"></g>
    <ellipse class="sombraBalon" fill="#12011f" opacity=".6"/>
    <g class="balonPenalti">
      <circle r="62" fill="#fff" opacity=".18"/><circle r="50" fill="#1b0238" stroke="#fff" stroke-width="8"/>
      <g transform="translate(-50 -50)" fill="#fff"><path d="M50 30L69 44L62 66H38L31 44ZM30 11L50 22L70 11L50 5ZM8 54L24 40L20 19L8 35ZM92 54L76 40L80 19L92 35ZM17 78L39 75L50 94L30 90ZM83 78L61 75L50 94L70 90Z"/><path d="M50 18V34M20 39L35 45M80 39L65 45M40 64L34 79M60 64L66 79" stroke="#fff" stroke-width="4"/></g>
    </g>
    <g class="manosPenalti">${guante(-17,-74)}${guante(17,-74)}</g>
    <g class="botaPenalti" stroke="${cian}" stroke-width="5">
      <path d="M-190 170L-52 -4L-8 22L-120 200Z" fill="${hueco}" stroke="${neon}"/><path d="M-84 36L-38 62M-96 52L-52 79" stroke="${neon}"/>
      <path d="M-60 -2C-48 -20 -30 -28 -14 -22C2 -10 24 -10 46 -8C62 -6 66 10 52 16L-18 34C-34 38 -66 22 -60 -2Z" fill="#0b4a63"/>
      <path d="M-4 -12L4 0M10 -9L17 2M-30 37l-3 9M0 30l0 9M28 23l3 9" fill="none"/>
    </g>
  </g>
</svg>`;

export function partidaPenaltis(ctx) {
  const {datos,texto,escena,ayuda,liberarAudio,vibrar,terminar,penalizacion,vida,ahora,azar,opciones,reducido,escribirDestacados,uno,dos} = ctx;
  const {prepararAudio,tono,ruido} = crearSonido(ctx);
  const huecos=[[msg.izquierda,290],[msg.centro,422],[msg.derecha,554]];
  const cancha=crear("span","cancha");
  cancha.innerHTML=ilustracionPenaltis;
  escena.append(cancha);
  const [camara,red,portero,sombra,balon,manos,bota]=["camara","red","porteroPenalti","sombraBalon","balonPenalti","manosPenalti","botaPenalti"]
    .map(clase=>cancha.querySelector?.("."+clase));
  const altura=azar(3), alturaPortero=azar(3);
  const mezcla=(a,b,t)=>a+(b-a)*t, tope=t=>Math.max(0,Math.min(1,t));
  const mover=(nodo,x,y,giro=0,sx=1,sy=sx)=>nodo?.setAttribute("transform",
    "translate("+x.toFixed(1)+" "+y.toFixed(1)+") rotate("+giro.toFixed(1)+") scale("+sx.toFixed(3)+" "+sy.toFixed(3)+")");
  const ver=(nodo,si)=>{ if (nodo) nodo.style.display=si ? "" : "none"; };
  // Los nombres van resaltados, como en el resto de cartas.
  const escribir=(nodo,...partes)=>escribirDestacados(nodo,partes.join(""),
    partes.map(valor=>({tipo:valor===uno || valor===dos ? "jugador" : "texto",valor})));
  let dibujado;
  function ponerPortero(pose,cara,x,y,giro=0,lado=1) {
    if (portero && dibujado!==pose+cara) portero.innerHTML=dibujoPortero(pose,cara);
    dibujado=pose+cara;
    mover(portero,x,y,giro,.9*lado,.9);
    mover(manos,x,y,0,.9);
    ver(manos,pose==="agarra");
  }
  function ponerBalon(x,y,tamano,giro=0,suelo=null) {
    mover(balon,x,y,giro,tamano);
    ver(sombra,suelo!==null);
    if (suelo===null) return;
    for (const [nombre,valor] of [["cx",x],["cy",suelo],["rx",54*tamano],["ry",13*tamano]]) sombra?.setAttribute(nombre,valor.toFixed(1));
  }
  function reposo() {
    ponerPortero("quieto","listo",422,264);
    ponerBalon(422,332,.44,0,352);
    red?.setAttribute("d",dibujoRed());
    ver(bota,false);
  }
  // El navegador puede tardar un instante en activar el sonido.
  function sonar(accion) {
    if (vida.reproduciendo) return;
    try {
      if (!vida.audio) prepararAudio();
      const tocar=()=>{ if (vida.audio && !vida.cerrado) try { accion(); } catch { liberarAudio(); } };
      if (vida.audio?.state==="running") tocar();
      else vida.audio?.resume().then(tocar).catch(()=>{});
    } catch { liberarAudio(); }
  }
  function toque() {
    if (!vida.reproduciendo) vibrar(12);
    sonar(()=>tono(520,780,.09,.18,"square"));
  }
  function elegir(accion) {
    cancha.className="cancha zonas";
    opciones(...huecos.map(([nombre],i)=>[nombre,()=>{ toque(); accion(i); }]));
  }
  function pasar(tiro) {
    cancha.className="cancha pase";
    escribir(texto,msg.pasaElMovilA,dos,".");
    escribir(ayuda,msg.elTiroYaEstaElegido);
    opciones([msg.soy+dos,()=>{
      toque();
      escribir(texto,dos,msg.haciaDondeTeLanzas);
      escribirDestacados(ayuda,msg.siEsGolRecibes+penalizacion+msg.siLoParas+uno+msg.recibe+datos.parada+".");
      elegir(lado=>lanzar(tiro,lado));
    }]);
  }
  function acabar(gol) {
    cancha.className="cancha "+(gol ? "gol" : "parada");
    if (!vida.reproduciendo && !reducido) confeti();
    const paga=gol ? dos : uno, castigo=msg.recibe+(gol ? penalizacion : datos.parada)+".";
    terminar(gol ? msg.goool : msg.paradon,paga+castigo);
    escribir(ayuda,paga,castigo);
    // Sin tramos sueltos, para que el brillo de una letra no pise a la anterior.
    texto.textContent=gol ? msg.goool : msg.paradon;
  }
  function confeti() {
    const colores=[neon,cian,"#fff","#a65bff"];
    for (let i=0;i<36;i++) {
      const papel=crear("i"), lado=i%2 ? 1 : -1, x=lado*(60+Math.random()*400), y=-60-Math.random()*110;
      papel.style.background=colores[i%4];
      papel.style.left=lado>0 ? "-3%" : "103%";
      cancha.append(papel);
      const paso=(px,py,giro)=>"translate(calc("+px+" * var(--u)),calc("+py+" * var(--u))) rotate("+giro+"deg)";
      papel.animate([{transform:paso(0,0,0)},{transform:paso(x*.7,y,300),offset:.3,easing:"ease-in"},{transform:paso(x,280,Math.random()*1200)}],
        {duration:1700+Math.random()*1100,easing:"ease-out"}).onfinish=()=>papel.remove();
    }
  }
  function lanzar(tiro,lado) {
    const gol=tiro!==lado, sentido=Math.sign(lado-1), alto=tiro===1 ? (gol ? 162 : 197) : [168,192,214][altura];
    const destino=huecos[tiro][1]+Math.sign(tiro-1)*(gol ? 10 : 0), altoPortero=gol ? [178,194,208][alturaPortero] : alto+3;
    const xPortero=huecos[lado][1]-sentido*68, carrerilla=1650, llegada=1000;
    // Lo que se ve cuando el balón ya ha llegado. «ms» es el tiempo desde entonces.
    function desenlace(ms) {
      const c=tope(ms/480), salto=lado===1 && !gol && ms<1500 ? Math.abs(Math.sin(ms/160))*7 : 0;
      if (lado===1) ponerPortero(gol ? "quieto" : "agarra",gol ? "triste" : "feliz",422,264-salto);
      else ponerPortero("vuela",gol ? "triste" : "feliz",mezcla(xPortero,huecos[lado][1]-sentido*57,c),mezcla(altoPortero,242,c*c),sentido*mezcla(-4,3,c),sentido);
      if (gol) {
        red?.setAttribute("d",dibujoRed(destino,alto,1.25*Math.exp(-ms/420)*Math.cos(ms/95)));
        const caida=tope(ms/520), resto=ms-520;
        const y=resto>0 ? 254-Math.abs(Math.sin(resto/150))*22*Math.exp(-resto/260) : alto+(254-alto)*caida**2;
        ponerBalon(destino,y,.24,760+Math.min(ms,1200)/7,caida===1 ? 265 : null);
      } else if (lado===1) ponerBalon(422,264-salto-67,.25,760);
      else {
        const q=tope(ms/900), y=alto-Math.sin(tope(q*1.15)*Math.PI*.62)*46+q*q*(330-alto);
        ponerBalon(destino+sentido*(6+150*q),Math.min(y,318),mezcla(.25,.36,q),760+q*500,q===1 ? 335 : null);
      }
    }
    cancha.className="cancha tiro";
    texto.textContent=msg.queMireTodoElMundo;
    ayuda.textContent="";
    opciones();
    if (vida.reproduciendo || reducido) {
      desenlace(1e4);
      if (!vida.reproduciendo) sonarFinal(gol);
      return acabar(gol);
    }
    sonar(()=>{
      // Silbato, murmullo de la grada y dos latidos antes de tirar.
      for (let i=0;i<7;i++) tono(i%2 ? 2300 : 2050,i%2 ? 2300 : 2050,.06,.1,"square",.25+i*.05);
      ruido("bandpass",380,760,2.6,.5,.2,2.2);
      for (const t of [.8,1.3]) { tono(78,44,.16,.5,"sine",t); tono(66,40,.16,.36,"sine",t+.17); }
    });
    const inicio=ahora(), hechos=new Set();
    const una=(clave,accion)=>{ if (!hechos.has(clave)) { hechos.add(clave); accion(); } };
    function cuadro() {
      if (vida.cerrado) return;
      const ms=ahora()-inicio, final=ms-carrerilla-llegada;
      if (vida.pausado) return requestAnimationFrame(cuadro);
      if (ms<carrerilla) {
        const vaiven=Math.sin(ms/105), s=tope((ms-carrerilla+330)/330)**2;
        ponerPortero("quieto","listo",422+vaiven*9,264-Math.abs(vaiven)*5);
        ver(bota,ms>carrerilla-330);
        mover(bota,mezcla(150,352,s),mezcla(560,352,s),mezcla(38,-8,s));
      } else {
        una("patada",()=>{
          sonar(()=>{ tono(190,48,.2,.8,"sine"); ruido("bandpass",1700,900,.07,.4); });
          vibrar(40);
        });
        const v=tope((ms-carrerilla)/llegada), s=tope((ms-carrerilla)/420);
        mover(bota,mezcla(352,440,s),mezcla(352,600,s*s),mezcla(-8,-55,s));
        // Sale fuerte, se frena a mitad de camino y remata.
        const p=v<.24 ? .46*(1-(1-v/.24)**1.6) : v<.68 ? mezcla(.46,.72,(v-.24)/.44) : mezcla(.72,1,((v-.68)/.32)**1.5);
        const suave=t=>t*t*(3-2*t), zoom=1+.13*suave(tope(v*1.3))*(1-suave(tope((final-250)/500)));
        const golpe=final>0 && final<260 ? (1-final/260)*5 : 0;
        camara?.setAttribute("transform","translate("+(422+Math.sin(final/14)*golpe).toFixed(1)+" "+(200+Math.cos(final/11)*golpe).toFixed(1)+") scale("+zoom.toFixed(3)+") translate(-422 -200)");
        if (v<1) {
          ponerBalon(mezcla(422,destino,p),mezcla(332,alto,p)-Math.sin(p*Math.PI)*24,mezcla(.44,.25,p),p*760);
          const q=tope((p-.1)/.9), brinco=Math.sin(q*Math.PI);
          if (lado===1) ponerPortero("quieto","listo",422,264-brinco*8);
          else ponerPortero("vuela","listo",mezcla(422,xPortero,q),mezcla(210,altoPortero,q)-brinco*16,sentido*mezcla(-38,-4,q),sentido);
        } else {
          una("llega",()=>{ ver(bota,false); sonarFinal(gol); });
          desenlace(final);
          if (final>260) una("fin",()=>acabar(gol));
        }
      }
      if (final<2300) requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }
  function sonarFinal(gol) {
    vibrar(gol ? [60,40,60,40,160] : [90,50,30]);
    sonar(()=>{
      if (gol) {
        ruido("bandpass",950,620,2.4,.6,.05,.18);
        // Melodía de máquina recreativa.
        [523,659,784,1047,784,1047,1319].forEach((f,i)=>tono(f,f,i===6 ? .5 : .13,.13,"square",.12+i*.11));
      } else {
        ruido("bandpass",900,420,.12,.7);
        tono(150,70,.13,.5,"sine");
        ruido("bandpass",900,300,1.5,.45,.05,.12);
        [392,330,262,196].forEach((f,i)=>tono(f,f*.94,.2,.12,"square",.12+i*.16));
      }
    });
  }
  reposo();
  escribir(texto,uno,msg.dondeTiras);
  escribirDestacados(ayuda,msg.queNoLoVea+dos+".");
  elegir(pasar);
}
