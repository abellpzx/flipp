import { msg } from "../../locales/index.js";
import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";

// Ruleta de 18 casillas en tres capas: el cuenco quieto, el plato que gira y la bola.
// Cada sorteo de 0 a 8 aparece dos veces, así que las probabilidades no cambian.
const casillasRuleta = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "00", "9", "10", "11", "12", "13", "14", "15", "16"];
const cuencoRuleta = `
<svg viewBox="0 0 400 400" aria-hidden="true">
  <defs>
    <linearGradient id="ruletaMadera" x2=".6" y2="1"><stop stop-color="#b5642f"/><stop offset=".5" stop-color="#7d3a1b"/><stop offset="1" stop-color="#532010"/></linearGradient>
    <linearGradient id="ruletaOro" x2=".7" y2="1"><stop stop-color="#fff0b4"/><stop offset=".45" stop-color="#f0b949"/><stop offset="1" stop-color="#a9651d"/></linearGradient>
  </defs>
  <circle cx="200" cy="200" r="195" fill="url(#ruletaMadera)" stroke="#1a0c0a" stroke-width="7"/>
  <circle cx="200" cy="200" r="184" fill="none" stroke="url(#ruletaOro)" stroke-width="6"/>
  <circle cx="200" cy="200" r="167" fill="none" stroke="#3d170c" stroke-width="28"/>
  <path d="M48 128A168 168 0 0 1 150 40" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".2"/>
  <g fill="url(#ruletaOro)" stroke="#1a0c0a" stroke-width="1.6" stroke-linejoin="round"><path transform="rotate(22.5 200 200)" d="M200 21M190 31L200 25L210 31L200 37Z"/><path transform="rotate(67.5 200 200)" d="M200 21L206 31L200 41L194 31Z"/><path transform="rotate(112.5 200 200)" d="M200 21M190 31L200 25L210 31L200 37Z"/><path transform="rotate(157.5 200 200)" d="M200 21L206 31L200 41L194 31Z"/><path transform="rotate(202.5 200 200)" d="M200 21M190 31L200 25L210 31L200 37Z"/><path transform="rotate(247.5 200 200)" d="M200 21L206 31L200 41L194 31Z"/><path transform="rotate(292.5 200 200)" d="M200 21M190 31L200 25L210 31L200 37Z"/><path transform="rotate(337.5 200 200)" d="M200 21L206 31L200 41L194 31Z"/></g>
</svg>`;
const platoRuleta = `
<svg viewBox="0 0 400 400" aria-hidden="true">
  <circle cx="200" cy="200" r="155" fill="#1a0c0a"/>
  <path d="M173.6 50.3A152 152 0 0 1 226.4 50.3L219.4 89.7A112 112 0 0 0 180.6 89.7Z" fill="#19a866"/><path d="M180.6 89.7A112 112 0 0 1 219.4 89.7L214.6 117.3A84 84 0 0 0 185.4 117.3Z" fill="#0f7a49"/><path d="M226.4 50.3A152 152 0 0 1 276.0 68.4L256.0 103.0A112 112 0 0 0 219.4 89.7Z" fill="#d3213d"/><path d="M219.4 89.7A112 112 0 0 1 256.0 103.0L242.0 127.3A84 84 0 0 0 214.6 117.3Z" fill="#97142b"/><path d="M276.0 68.4A152 152 0 0 1 316.4 102.3L285.8 128.0A112 112 0 0 0 256.0 103.0Z" fill="#1b1626"/><path d="M256.0 103.0A112 112 0 0 1 285.8 128.0L264.3 146.0A84 84 0 0 0 242.0 127.3Z" fill="#0e0b16"/><path d="M316.4 102.3A152 152 0 0 1 342.8 148.0L305.2 161.7A112 112 0 0 0 285.8 128.0Z" fill="#d3213d"/><path d="M285.8 128.0A112 112 0 0 1 305.2 161.7L278.9 171.3A84 84 0 0 0 264.3 146.0Z" fill="#97142b"/><path d="M342.8 148.0A152 152 0 0 1 352.0 200.0L312.0 200.0A112 112 0 0 0 305.2 161.7Z" fill="#1b1626"/><path d="M305.2 161.7A112 112 0 0 1 312.0 200.0L284.0 200.0A84 84 0 0 0 278.9 171.3Z" fill="#0e0b16"/><path d="M352.0 200.0A152 152 0 0 1 342.8 252.0L305.2 238.3A112 112 0 0 0 312.0 200.0Z" fill="#d3213d"/><path d="M312.0 200.0A112 112 0 0 1 305.2 238.3L278.9 228.7A84 84 0 0 0 284.0 200.0Z" fill="#97142b"/><path d="M342.8 252.0A152 152 0 0 1 316.4 297.7L285.8 272.0A112 112 0 0 0 305.2 238.3Z" fill="#1b1626"/><path d="M305.2 238.3A112 112 0 0 1 285.8 272.0L264.3 254.0A84 84 0 0 0 278.9 228.7Z" fill="#0e0b16"/><path d="M316.4 297.7A152 152 0 0 1 276.0 331.6L256.0 297.0A112 112 0 0 0 285.8 272.0Z" fill="#d3213d"/><path d="M285.8 272.0A112 112 0 0 1 256.0 297.0L242.0 272.7A84 84 0 0 0 264.3 254.0Z" fill="#97142b"/><path d="M276.0 331.6A152 152 0 0 1 226.4 349.7L219.4 310.3A112 112 0 0 0 256.0 297.0Z" fill="#1b1626"/><path d="M256.0 297.0A112 112 0 0 1 219.4 310.3L214.6 282.7A84 84 0 0 0 242.0 272.7Z" fill="#0e0b16"/><path d="M226.4 349.7A152 152 0 0 1 173.6 349.7L180.6 310.3A112 112 0 0 0 219.4 310.3Z" fill="#19a866"/><path d="M219.4 310.3A112 112 0 0 1 180.6 310.3L185.4 282.7A84 84 0 0 0 214.6 282.7Z" fill="#0f7a49"/><path d="M173.6 349.7A152 152 0 0 1 124.0 331.6L144.0 297.0A112 112 0 0 0 180.6 310.3Z" fill="#d3213d"/><path d="M180.6 310.3A112 112 0 0 1 144.0 297.0L158.0 272.7A84 84 0 0 0 185.4 282.7Z" fill="#97142b"/><path d="M124.0 331.6A152 152 0 0 1 83.6 297.7L114.2 272.0A112 112 0 0 0 144.0 297.0Z" fill="#1b1626"/><path d="M144.0 297.0A112 112 0 0 1 114.2 272.0L135.7 254.0A84 84 0 0 0 158.0 272.7Z" fill="#0e0b16"/><path d="M83.6 297.7A152 152 0 0 1 57.2 252.0L94.8 238.3A112 112 0 0 0 114.2 272.0Z" fill="#d3213d"/><path d="M114.2 272.0A112 112 0 0 1 94.8 238.3L121.1 228.7A84 84 0 0 0 135.7 254.0Z" fill="#97142b"/><path d="M57.2 252.0A152 152 0 0 1 48.0 200.0L88.0 200.0A112 112 0 0 0 94.8 238.3Z" fill="#1b1626"/><path d="M94.8 238.3A112 112 0 0 1 88.0 200.0L116.0 200.0A84 84 0 0 0 121.1 228.7Z" fill="#0e0b16"/><path d="M48.0 200.0A152 152 0 0 1 57.2 148.0L94.8 161.7A112 112 0 0 0 88.0 200.0Z" fill="#d3213d"/><path d="M88.0 200.0A112 112 0 0 1 94.8 161.7L121.1 171.3A84 84 0 0 0 116.0 200.0Z" fill="#97142b"/><path d="M57.2 148.0A152 152 0 0 1 83.6 102.3L114.2 128.0A112 112 0 0 0 94.8 161.7Z" fill="#1b1626"/><path d="M94.8 161.7A112 112 0 0 1 114.2 128.0L135.7 146.0A84 84 0 0 0 121.1 171.3Z" fill="#0e0b16"/><path d="M83.6 102.3A152 152 0 0 1 124.0 68.4L144.0 103.0A112 112 0 0 0 114.2 128.0Z" fill="#d3213d"/><path d="M114.2 128.0A112 112 0 0 1 144.0 103.0L158.0 127.3A84 84 0 0 0 135.7 146.0Z" fill="#97142b"/><path d="M124.0 68.4A152 152 0 0 1 173.6 50.3L180.6 89.7A112 112 0 0 0 144.0 103.0Z" fill="#1b1626"/><path d="M144.0 103.0A112 112 0 0 1 180.6 89.7L185.4 117.3A84 84 0 0 0 158.0 127.3Z" fill="#0e0b16"/>
  <path d="M214.6 117.3L226.4 50.3M242.0 127.3L276.0 68.4M264.3 146.0L316.4 102.3M278.9 171.3L342.8 148.0M284.0 200.0L352.0 200.0M278.9 228.7L342.8 252.0M264.3 254.0L316.4 297.7M242.0 272.7L276.0 331.6M214.6 282.7L226.4 349.7M185.4 282.7L173.6 349.7M158.0 272.7L124.0 331.6M135.7 254.0L83.6 297.7M121.1 228.7L57.2 252.0M116.0 200.0L48.0 200.0M121.1 171.3L57.2 148.0M135.7 146.0L83.6 102.3M158.0 127.3L124.0 68.4M185.4 117.3L173.6 50.3" stroke="#f6cf73" stroke-width="3"/>
  <g fill="none" stroke="#f6cf73" stroke-width="3.5"><circle cx="200" cy="200" r="152"/><circle cx="200" cy="200" r="112"/></g>
  <g fill="#fffaf0" font-size="27" font-weight="850" text-anchor="middle" letter-spacing="-1.5"><text transform="rotate(0 200 200)" x="200" y="77">0</text><text transform="rotate(20 200 200)" x="200" y="77">1</text><text transform="rotate(40 200 200)" x="200" y="77">2</text><text transform="rotate(60 200 200)" x="200" y="77">3</text><text transform="rotate(80 200 200)" x="200" y="77">4</text><text transform="rotate(100 200 200)" x="200" y="77">5</text><text transform="rotate(120 200 200)" x="200" y="77">6</text><text transform="rotate(140 200 200)" x="200" y="77">7</text><text transform="rotate(160 200 200)" x="200" y="77">8</text><text transform="rotate(180 200 200)" x="200" y="77">00</text><text transform="rotate(200 200 200)" x="200" y="77">9</text><text transform="rotate(220 200 200)" x="200" y="77">10</text><text transform="rotate(240 200 200)" x="200" y="77">11</text><text transform="rotate(260 200 200)" x="200" y="77">12</text><text transform="rotate(280 200 200)" x="200" y="77">13</text><text transform="rotate(300 200 200)" x="200" y="77">14</text><text transform="rotate(320 200 200)" x="200" y="77">15</text><text transform="rotate(340 200 200)" x="200" y="77">16</text></g>
  <circle cx="200" cy="200" r="84" fill="url(#ruletaMadera)" stroke="url(#ruletaOro)" stroke-width="6"/>
  <g fill="url(#ruletaOro)" stroke="#1a0c0a" stroke-width="2.5" stroke-linejoin="round"><path transform="rotate(45 200 200)" d="M194 196L196 140A5 5 0 0 1 204 140L206 196Z"/><circle transform="rotate(45 200 200)" cx="200" cy="136" r="8"/><path transform="rotate(135 200 200)" d="M194 196L196 140A5 5 0 0 1 204 140L206 196Z"/><circle transform="rotate(135 200 200)" cx="200" cy="136" r="8"/><path transform="rotate(225 200 200)" d="M194 196L196 140A5 5 0 0 1 204 140L206 196Z"/><circle transform="rotate(225 200 200)" cx="200" cy="136" r="8"/><path transform="rotate(315 200 200)" d="M194 196L196 140A5 5 0 0 1 204 140L206 196Z"/><circle transform="rotate(315 200 200)" cx="200" cy="136" r="8"/></g>
</svg>`;
// Queda fijo sobre la casilla de arriba, donde siempre termina la bola.
const premioRuleta = `
<svg class="premioRuleta" viewBox="0 0 400 400" aria-hidden="true"><path d="M173.4 49.3A153 153 0 0 1 226.6 49.3L214.4 118.3A83 83 0 0 0 185.6 118.3Z"/></svg>
<span class="monedasRuleta" aria-hidden="true"><i style="--x:0.49;--y:0.10;--d:0.00s"></i><i style="--x:0.49;--y:0.37;--d:0.05s"></i><i style="--x:0.34;--y:0.66;--d:0.10s"></i><i style="--x:0.01;--y:0.50;--d:0.15s"></i><i style="--x:-0.26;--y:0.56;--d:0.00s"></i><i style="--x:-0.57;--y:0.48;--d:0.05s"></i><i style="--x:-0.48;--y:0.12;--d:0.10s"></i><i style="--x:-0.61;--y:-0.12;--d:0.15s"></i><i style="--x:-0.59;--y:-0.45;--d:0.00s"></i><i style="--x:-0.23;--y:-0.45;--d:0.05s"></i><i style="--x:-0.02;--y:-0.62;--d:0.10s"></i><i style="--x:0.30;--y:-0.67;--d:0.15s"></i><i style="--x:0.38;--y:-0.32;--d:0.00s"></i><i style="--x:0.60;--y:-0.15;--d:0.05s"></i></span>`;

// Recorrido del plato y de la bola, que gira al revés y cae en su casilla cuando pierde fuerza.
// Los grados de la bola son relativos a la casilla ganadora: 0 es arriba. El radio va de 0 a .5.
export const caidaRuleta=.7;
export function recorridoRuleta(p,grados) {
  const plato=q=>grados*(1-(1-q)**2.6);
  const bola=p<caidaRuleta ? plato(caidaRuleta)-grados+1980*(1-p/caidaRuleta)**1.6 : plato(p)-grados;
  const puntos=[[0,.425],[.47,.425],[.59,.375],[.635,.4],[caidaRuleta,.255],[.735,.295],[.77,.245],[.795,.262],[.82,.245],[1,.245]];
  const i=Math.max(1,puntos.findIndex(([q])=>q>=p));
  const [a,ra]=puntos[i-1], [b,rb]=puntos[i], t=(p-a)/(b-a);
  return {plato:plato(p),bola,radio:ra+(rb-ra)*t*t*(3-2*t)};
}

export function ruleta(ctx) {
  const {escena,panel,penalizacion,uno,escribirDestacados,ayuda,vida,liberarAudio,azar,botones,vibrar,terminar,texto,ajustarPanel,reducido,opciones} = ctx;
  const {prepararAudio,tono,ruido} = crearSonido(ctx);
  const rueda=crear("div","rueda"), plato=crear("div","platoRuleta"), orbita=crear("div","orbitaRuleta");
  const bola=crear("i","bolaRuleta"), colores=[msg.rojo,msg.negro,msg.verde], tintes=["rojo","negro","verde"];
  const colocar=radio=>"translate(-50%,-50%) translateY(calc(var(--diametro) * -"+radio.toFixed(4)+"))";
  const duracion=6200;
  rueda.setAttribute("aria-hidden","true");
  rueda.innerHTML=cuencoRuleta;
  plato.innerHTML=platoRuleta;
  orbita.append(bola);
  bola.style.transform=colocar(.425);
  // El recorte evita que las esquinas del plato, al girar, cuenten como contenido desbordado.
  const hueco=crear("div","huecoRuleta");
  hueco.append(plato,orbita);
  rueda.append(hueco,crear("span","ejeRuleta","f."));
  rueda.insertAdjacentHTML("beforeend",premioRuleta);
  escena.append(rueda);
  panel.classList.add("casinoRuleta");
  escribirDestacados(ayuda,msg.siFallasTodosReciben+penalizacion+msg.cadaUno);

  function ficha(color,rotulo) {
    return crear("span","fichaRuleta "+tintes[color],rotulo);
  }
  function golpe(fuerza) {
    tono(2100,900,.05,.3*fuerza,"triangle");
    ruido("bandpass",3200,1500,.045,.9*fuerza);
  }
  // Fanfarria al acertar y bajón de trompeta al fallar.
  function remate(acierto) {
    let ultimo;
    if (acierto===false) {
      [311,294,277].forEach((n,i)=>tono(n,n*.97,.24,.2,"sawtooth",i*.25));
      ultimo=tono(262,196,.8,.22,"sawtooth",.75);
    } else {
      [523,659,784].forEach((n,i)=>tono(n,n,.22,.28,"triangle",i*.1));
      for (let i=0;i<7;i++) tono(2400+Math.random()*1500,2300,.09,.1,"sine",.35+i*.085);
      ultimo=tono(1047,1047,1,.32,"triangle",.3);
    }
    if (ultimo) ultimo.onended=liberarAudio;
    else liberarAudio();
  }

  function girar(apuesta) {
    const sector=azar(9), color=sector===0 ? 2 : sector%2 ? 0 : 1, nombre=colores[color];
    const casilla=sector+9*azar(2), final=-casilla*20;
    const acierto=apuesta===nombre;
    function revelar() {
      clearInterval(vida.pulso);
      rueda.classList.add("girando");
      plato.style.transform="rotate("+final+"deg)";
      orbita.style.transform="none";
      bola.style.transform=colocar(.245);
      // Las partidas antiguas usaban apuestas individuales en voz alta.
      terminar("¡"+nombre+"!",!uno ? msg.quienesFallenReciben+penalizacion+"." :
        acierto ? uno+msg.aciertaOsSalvaisTodos :
        uno+msg.eligio+apuesta.toLowerCase()+msg.todosReciben+penalizacion+msg.cadaUno);
      botones.append(ficha(color,casillasRuleta[casilla]));
      panel.classList.add("saleRuleta",acierto || !uno ? "aciertoRuleta" : "falloRuleta");
      if (!vida.reproduciendo) {
        try { remate(uno ? acierto : null); } catch { liberarAudio(); }
        vibrar(acierto ? [40,50,40,50,120] : 260);
      }
      ajustarPanel();
    }
    if (vida.reproduciendo) return revelar();
    try { prepararAudio(); } catch { /* El giro funciona también sin sonido. */ }
    texto.textContent=uno ? uno+msg.apuestaAl+apuesta.toLowerCase()+"." : msg.giraLaRuleta;
    botones.replaceChildren(...(uno ? [ficha(colores.indexOf(apuesta),apuesta)] : []));
    ajustarPanel();

    // Continúa desde donde estuviera el plato, que antes de apostar gira despacio.
    const matriz=new DOMMatrixReadOnly(getComputedStyle(plato).transform);
    const inicio=Math.atan2(matriz.b,matriz.a)*180/Math.PI;
    const grados=3*360+(((final-inicio)%360)+360)%360;
    rueda.classList.add("girando");
    if (reducido) {
      const pausa=plato.animate([{opacity:.6},{opacity:1}],{duration:600});
      pausa.onfinish=()=>{ if (!vida.cerrado) revelar(); };
      return;
    }
    const pasos=Array.from({length:125},(_,i)=>recorridoRuleta(i/124,grados));
    const opcionesGiro={duration:duracion,easing:"linear",fill:"forwards"};
    const giro=plato.animate(pasos.map(x=>({transform:"rotate("+(inicio+x.plato).toFixed(2)+"deg)"})),opcionesGiro);
    const vuelo=orbita.animate(pasos.map(x=>({transform:"rotate("+x.bola.toFixed(2)+"deg)"})),opcionesGiro);
    const salto=bola.animate(pasos.map(x=>({transform:colocar(x.radio)})),opcionesGiro);
    giro.onfinish=()=>{
      if (vida.cerrado) return;
      revelar();
      for (const a of [giro,vuelo,salto]) a.cancel();
    };

    // La bola rueda por la madera, choca con los rombos y salta hasta quedarse en su casilla.
    let rodar, previa, anterior=0;
    const choques=[[.59,.75],[caidaRuleta,1],[.77,.6],[.82,.35]];
    function rodadura() {
      if (rodar || vida.audio?.state!=="running") return;
      const buffer=vida.audio.createBuffer(1,vida.audio.sampleRate*2,vida.audio.sampleRate), muestras=buffer.getChannelData(0);
      for (let i=0;i<muestras.length;i++) muestras[i]=Math.random()*2-1;
      const fuente=vida.audio.createBufferSource(), filtro=vida.audio.createBiquadFilter(), gain=vida.audio.createGain();
      fuente.buffer=buffer;
      fuente.loop=true;
      filtro.type="bandpass";
      filtro.Q.value=1.6;
      gain.gain.value=0;
      fuente.connect(filtro).connect(gain).connect(vida.salida);
      fuente.start();
      rodar={tono:filtro.frequency,volumen:gain.gain};
    }
    vida.pulso=setInterval(()=>{
      if (vida.pausado || vida.cerrado) return;
      const avance=giro.effect.getComputedTiming().progress;
      if (avance==null) return;
      try {
        rodadura();
        const x=recorridoRuleta(avance,grados), t=vida.audio?.currentTime;
        const impulso=Math.max(0,1-avance/caidaRuleta);
        // El volumen sube y baja con cada vuelta, como si la bola pasara cerca.
        rodar?.tono.setTargetAtTime(420+1100*impulso,t,.03);
        rodar?.volumen.setTargetAtTime(avance<caidaRuleta ? (.3+.6*impulso)*(.75+.25*Math.cos(x.bola*Math.PI/180)) : 0,t,.03);
        const paso=Math.floor((avance<caidaRuleta ? x.plato-x.bola : x.plato)/20);
        if (previa!==undefined && paso!==previa) {
          if (avance>=caidaRuleta) tono(1250,520,.035,.13);
          else if (avance>.25) tono(1700,700,.028,.07);
        }
        previa=paso;
        for (const [momento,fuerza] of choques) if (anterior<momento && avance>=momento) {
          golpe(fuerza);
          vibrar(Math.round(35*fuerza));
        }
      } catch { liberarAudio(); }
      anterior=avance;
    },16);
  }
  if (!uno) {
    escribirDestacados(ayuda,msg.quienesFallenReciben+penalizacion+".");
    opciones([msg.girarRuleta,()=>girar(null)]);
  } else {
    opciones(...colores.map(color=>[color,()=>girar(color)]));
    Array.from(botones.children,(b,i)=>b.classList.add("fichaRuleta",tintes[i]));
  }
}
