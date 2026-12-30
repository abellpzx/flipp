import { formatoCastigo } from "./castigos.js";
import { crear, rutaSimbolo } from "./interfaz.js";

export function reglasTraidor({pacto,doble,penalizacion}) {
  return [
    "Si ambos cooperáis, recibís " + pacto + " cada uno.",
    "Si solo uno traiciona, se salva y el otro recibe " + penalizacion + ".",
    "Si ambos traicionáis, recibís " + doble + " cada uno."
  ];
}

export function resultadoTraidor({protagonistas:[uno,dos],pacto,doble,penalizacion},a,b) {
  if (a && b) return "¡Doble traición! Recibís " + doble + " cada uno.";
  if (!a && !b) return "¡Habéis cooperado! Recibís " + pacto + " cada uno.";
  return (a ? uno : dos) + " se salva. " + (a ? dos : uno) + " recibe " + penalizacion + ".";
}

// Ritmo orientativo: el azar impide deducir el instante exacto de explosión.
export function ritmoBomba(progreso,azar=Math.random()) {
  const avance=Math.max(0,Math.min(1,progreso));
  return Math.round((850-590*avance**1.25)*(.85+.3*azar));
}

// La posición va de 0 a 100 y vuelve al origen sin saltos.
export const agujaArcade = ms => 100-Math.abs(100-(ms/9)%200);

export function evaluarArcade(juego,ms,objetivo) {
  if (juego==="reflejos") {
    const reaccion = ms-objetivo;
    return {acierto:reaccion>=0 && reaccion<=500,
      marca:reaccion<0 ? "¡Te has adelantado!" : Math.round(reaccion)+" ms"};
  }
  if (juego==="precision") {
    const acierto=Math.abs(agujaArcade(ms)-objetivo)<=10;
    return {acierto,marca:acierto?"¡En el blanco!":"¡Fuera de la zona!"};
  }
  return {acierto:Math.abs(ms-10000)<=500,marca:(ms/1000).toFixed(2).replace(".",",")+" s"};
}

// Ilustración fija. El texto de la carta se inserta por separado.
const ilustracionBomba = `
<svg viewBox="0 0 200 200" aria-hidden="true">
  <defs>
    <radialGradient id="grafito" cx=".28" cy=".2" r=".82">
      <stop stop-color="#565163"/><stop offset=".44" stop-color="#2a2538"/>
      <stop offset=".83" stop-color="#100e1d"/><stop offset="1" stop-color="#26121c"/>
    </radialGradient>
    <linearGradient id="casquillo">
      <stop stop-color="#613327"/><stop offset=".24" stop-color="#ffce88"/>
      <stop offset=".62" stop-color="#ed7c33"/><stop offset="1" stop-color="#80321e"/>
    </linearGradient>
    <linearGradient id="borde" x2=".8" y2="1">
      <stop stop-color="#fff5e0"/><stop offset=".43" stop-color="#554455"/>
      <stop offset=".74" stop-color="currentColor"/><stop offset="1" stop-color="#ffbf70"/>
    </linearGradient>
  </defs>
  <g class="carcasa">
    <path d="M119 52Q128 11 158 27" fill="none" stroke="#351c25" stroke-width="12" stroke-linecap="round"/>
    <path d="M119 52Q128 11 158 27" fill="none" stroke="#ffca82" stroke-width="7" stroke-dasharray="5 1.5"/>
    <g transform="rotate(29 118 48)">
      <rect x="99" y="35" width="38" height="27" rx="6" fill="url(#casquillo)"/>
      <rect x="96" y="47" width="44" height="9" rx="4" fill="#171320"/>
    </g>
    <circle cx="90" cy="116" r="71" fill="url(#grafito)" stroke="url(#borde)" stroke-width="3"/>
    <path d="M38 96Q48 70 76 63" fill="none" stroke="#fff" opacity=".42" stroke-width="7" stroke-linecap="round"/>
    <path d="M153 115Q148 172 92 179Q142 165 153 115" fill="currentColor"/>
    <g fill="currentColor" transform="translate(68 85) skewX(-11)">
      <path d="M12 59V22Q12 1 32 1H44V14H34Q26 14 26 22H42V35H26V59Z"/>
      <circle cx="43" cy="52" r="7"/>
    </g>
    <g class="chispa" transform="translate(161 27)">
      <path d="M0-24L5-6L23-11L10 2L22 16L4 10L-5 25L-6 7L-23 3L-7-4Z" fill="currentColor"/>
      <circle r="7" fill="#fff9cd"/>
    </g>
  </g>
  <g class="estampa" fill="none" stroke-linecap="round">
    <circle class="onda" cx="100" cy="100" r="87" stroke="#ffe2a3" stroke-width="4"/>
    <path stroke="#ffac46" stroke-width="7" d="M100 8v22m0 140v22M8 100h22m140 0h22M35 35l16 16m98 98 16 16M35 165l16-16m98-98 16-16"/>
    <path fill="#ff7628" d="M100 22l14 46 49-21-26 46 42 21-50 6 8 53-37-37-40 36 10-50-50-9 44-23-23-44 44 22Z"/>
    <path fill="#fff2b0" d="M100 55l10 34 32-12-20 27 21 9-33 2-10 26-9-26-33-2 23-11-18-26 26 13Z"/>
  </g>
</svg>`;

export function montarJuego(datos,estado,ajustar,actualizar,escribirDestacados,ahora,guardar,resultado) {
  const {juego,protagonistas = [],penalizacion} = datos;
  const [uno,dos] = protagonistas;
  const zona = document.getElementById("zonaCarta");
  const texto = document.getElementById("textoCarta");
  const panel = document.getElementById("minijuego");
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let terminado = false, pulso, audio, pausado=false, cerrado=false;
  // Reproducir sin animaciones solo los pasos de la carta en curso. Así una
  // recarga conserva las tiradas, el bote y las decisiones que siguen ocultas.
  let reproduciendo=true, posicion=0;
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
    if (reproduciendo) return;
    ajustar();
    zona.scrollTop = 0;
  }
  function opciones(...acciones) {
    botones.replaceChildren(...acciones.map(([nombre,accion],indice) => {
      const b = crear("button","",nombre);
      b.type = "button";
      b.onclick = () => {
        if (!reproduciendo) {
          estado.pasos.push(indice);
          actualizar();
        }
        accion();
        if (!reproduciendo) guardar();
      };
      return b;
    }));
    ajustarPanel();
  }
  function animar(nodo,fotogramas,ms,fin,easing="ease-out") {
    botones.querySelectorAll("button").forEach(b => b.disabled = true);
    if (reproduciendo) return fin();
    const animacion=nodo.animate(reducido ? [] : fotogramas,{duration:reducido ? 50 : ms,easing});
    animacion.onfinish=()=>{ if (!cerrado) fin(); };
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
    if (!reproduciendo) actualizar();
  }
  function liberarAudio() {
    audio?.close().catch(()=>{});
    audio = null;
  }
  function vibrar(patron) {
    try { navigator.vibrate?.(patron); } catch { /* No disponible. */ }
  }
  function partidaBomba() {
    const tema = datos.texto.split("\n")[0];
    const bomba = crear("span","mecha");
    bomba.innerHTML = ilustracionBomba;
    escena.append(bomba);
    ayuda.textContent="Responde sin repetir y pasa el móvil.";
    function explotar(enDirecto) {
      bomba.className = enDirecto ? "mecha explosion estalla" : "mecha explosion";
      if (enDirecto) {
        try { estallido(); } catch { liberarAudio(); }
        vibrar([160,60,100]);
      }
      terminar("¡BOOM!","Quien tenga el móvil recibe "+penalizacion+".");
    }
    function tono(frecuencia,final,duracion,volumen,tipo="triangle") {
      if (!audio || audio.state !== "running") return;
      const osc = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime;
      osc.type = tipo;
      osc.frequency.setValueAtTime(frecuencia,t);
      osc.frequency.exponentialRampToValueAtTime(final,t+duracion);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(volumen,t+.008);
      gain.gain.exponentialRampToValueAtTime(.001,t+duracion);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t+duracion);
    }
    function estallido() {
      if (!audio || audio.state !== "running") return liberarAudio();
      // Sonido de arcade: golpe grave, tono descendente y ruido filtrado.
      tono(185,55,.8,.25,"sine");
      tono(720,100,.32,.18);
      const duracion=.9;
      const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*duracion),audio.sampleRate);
      const muestras=buffer.getChannelData(0);
      for (let i=0;i<muestras.length;i++) muestras[i]=Math.random()*2-1;
      const ruido=audio.createBufferSource(), filtro=audio.createBiquadFilter(), gain=audio.createGain();
      ruido.buffer=buffer;
      filtro.type="lowpass";
      filtro.frequency.setValueAtTime(4600,audio.currentTime);
      filtro.frequency.exponentialRampToValueAtTime(250,audio.currentTime+duracion);
      gain.gain.setValueAtTime(.001,audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.48,audio.currentTime+.012);
      gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duracion);
      ruido.connect(filtro).connect(gain).connect(audio.destination);
      ruido.onended=liberarAudio;
      ruido.start();
    }
    function empezar() {
      const inicio=ahora();
      if (estado.fin == null) {
        estado.inicioBomba=inicio;
        estado.fin=inicio+15000+azar(25001);
      }
      // Sesiones de versiones anteriores solo conservaban el instante final.
      estado.inicioBomba ??= Math.min(inicio,estado.fin-15000);
      if (estado.resuelto) return explotar(false);
      try {
        const Contexto=window.AudioContext || window.webkitAudioContext;
        if (Contexto) {
          audio=new Contexto();
          audio.resume().catch(()=>{});
        }
      } catch { /* Modo silencioso */ }
      if (!reproduciendo) {
        vibrar(20);
        try { tono(350,740,.14,.12,"sine"); } catch { liberarAudio(); }
      }
      texto.textContent = tema;
      ayuda.textContent = "Responde y pasa el móvil.";
      bomba.classList.add("encendida");
      opciones();
      let proximo=inicio+(reproduciendo?0:280);
      pulso = setInterval(() => {
        if (pausado) return;
        const tiempo = ahora();
        if (tiempo >= estado.fin) {
          clearInterval(pulso);
          explotar(true);
        } else if (tiempo >= proximo) {
          const progreso=Math.max(0,Math.min(1,(tiempo-estado.inicioBomba)/(estado.fin-estado.inicioBomba)));
          const intervalo=ritmoBomba(progreso);
          if (progreso>.55) bomba.classList.add("peligro");
          if (!reducido) bomba.animate?.([
            {transform:"scale(1)",opacity:.88}, {transform:"scale("+(1.045+.055*progreso)+")",offset:.22,opacity:1},
            {transform:"scale(1)"}
          ],{duration:intervalo*.85,easing:"ease-out"});
          try { tono(670+progreso*320,410,.095,.135,"sine"); } catch { liberarAudio(); }
          if (progreso>.3) vibrar(progreso>.7?35:18);
          proximo=tiempo+intervalo;
        }
      },40);
    }
    opciones(["Iniciar",empezar]);
  }
  function ruleta() {
    const rueda=crear("div","rueda"), rotor=crear("div","rotor");
    const colores=["Rojo","Negro","Verde"];
    const sectores=Array.from({length:9},(_,i)=>i===0?2:i%2?0:1);
    rueda.setAttribute("aria-hidden","true");
    rotor.style.backgroundImage="conic-gradient(from -20deg,"+sectores.map((color,i)=>
      ["#c72039","#161420","var(--verde-ruleta)"][color]+" "+i*40+"deg "+(i*40+39)+"deg, #edc46f "+(i*40+39)+"deg "+(i+1)*40+"deg"
    ).join(",")+")";
    sectores.forEach((_,i)=>{
      const numero=crear("span","numeroRuleta",String(i));
      if (i===0) numero.classList.add("cero");
      numero.style.transform="rotate("+i*40+"deg)";
      rotor.append(numero);
    });
    rueda.append(rotor,crear("span","ejeRuleta","f."));
    escena.append(rueda);
    panel.classList.add("casinoRuleta");
    const regla="Si fallas, todos reciben "+penalizacion+" cada uno.";
    escribirDestacados(ayuda,regla);

    function clic(fin=false) {
      if (audio?.state!=="running") return;
      const t=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
      const duracion=fin ? .45 : .035;
      osc.type="triangle";
      osc.frequency.setValueAtTime(fin?880:1600,t);
      osc.frequency.exponentialRampToValueAtTime(fin?440:420,t+duracion);
      gain.gain.setValueAtTime(fin ? .36 : .2,t);
      gain.gain.exponentialRampToValueAtTime(.001,t+duracion);
      osc.connect(gain).connect(audio.destination);
      if (fin) osc.onended=liberarAudio;
      osc.start(t);
      osc.stop(t+duracion);
    }

    function girar(apuesta) {
      const sector=azar(9), color=colores[sectores[sector]];
      const grados=6*360-sector*40;
      const destino="rotate("+grados+"deg)";
      const acierto=apuesta===color;
      function revelar() {
        clearInterval(pulso);
        botones.replaceChildren();
        rotor.style.transform=destino;
        if (!reproduciendo) {
          clic(true);
          vibrar(90);
        }
        // Las partidas antiguas usaban apuestas individuales en voz alta.
        terminar("¡"+color+"!",!uno ? "Quienes fallen reciben "+penalizacion+"." :
          acierto ? uno+" acierta. ¡Os salváis todos!" :
          uno+" eligió "+apuesta.toLowerCase()+". Todos reciben "+penalizacion+" cada uno.");
      }
      if (reproduciendo) return revelar();
      try {
        const Contexto=window.AudioContext || window.webkitAudioContext;
        if (Contexto) {
          audio=new Contexto();
          audio.resume().catch(()=>{});
        }
      } catch { /* El giro funciona también sin sonido. */ }
      texto.textContent=uno ? uno+" apuesta al "+apuesta.toLowerCase()+"." : "¡Gira la ruleta!";
      botones.replaceChildren();
      ajustarPanel();
      const giro=rotor.animate(reducido ? [{opacity:.7},{opacity:1}] :
        [{transform:"rotate(0deg)"},{transform:destino}],
        {duration:reducido?600:4800,easing:"cubic-bezier(.16,.52,.36,1)"});
      giro.onfinish=()=>{ if (!cerrado) revelar(); };
      // El avance de la animación ya incluye la curva de frenado y las pausas.
      let anterior=-1;
      if (!reducido) pulso=setInterval(()=>{
        if (pausado || cerrado) return;
        const avance=giro.effect.getComputedTiming().progress;
        if (avance==null) return;
        const casilla=Math.round(avance*grados/40);
        if (casilla!==anterior) {
          anterior=casilla;
          clic();
        }
      },16);
    }
    if (!uno) {
      escribirDestacados(ayuda,"Quienes fallen reciben "+penalizacion+".");
      opciones(["Girar ruleta",()=>girar(null)]);
    } else opciones(...colores.map(color=>[color,()=>girar(color)]));
  }
  function efectoCasino(final=false) {
    if (reproduciendo) return;
    if (final) vibrar(35);
    try {
      const Contexto=window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      audio ??= new Contexto();
      if (audio.state!=="running") audio.resume().catch(()=>{});
      const metal=juego==="moneda";
      const jugandoDados=juego==="dados" || juego==="dadoGrupo";
      const notas=jugandoDados ? (final?[780,415,270]:[360,540]) : metal ? (final?[1250,1960]:[1860,2610]) : [520,320];
      notas.forEach((hz,i)=>{
        const t=audio.currentTime+i*(metal ? .045 : .025);
        const osc=audio.createOscillator(), gain=audio.createGain();
        const fin=t+(metal ? .32 : .08);
        osc.type=metal?"sine":"triangle";
        osc.frequency.setValueAtTime(hz,t);
        if (!metal) osc.frequency.exponentialRampToValueAtTime(120,fin);
        gain.gain.setValueAtTime(.001,t);
        gain.gain.exponentialRampToValueAtTime(.12,t+.004);
        gain.gain.exponentialRampToValueAtTime(.001,fin);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(fin);
      });
    } catch { liberarAudio(); }
  }
  function moneda() {
    const ficha = crear("div","moneda");
    ficha.setAttribute("aria-hidden","true");
    for (const [simbolo,lado] of [["f.","Cara"],["✕","Cruz"]]) {
      const cara=crear("span","ladoMoneda");
      cara.append(crear("b","",simbolo),crear("small","",lado));
      ficha.append(cara);
    }
    escena.append(ficha);
    function lanzar(apuesta) {
      const sale = azar(2) ? "Cara" : "Cruz";
      const vuelta=sale==="Cara"?1440:1620;
      efectoCasino();
      ayuda.textContent = uno+" ha elegido "+apuesta.toLowerCase()+".";
      ajustarPanel();
      const pose=(y,angulo,escala)=>"translateY("+y+"%) rotateX("+angulo+"deg) scale("+escala+")";
      animar(ficha, reducido ? [{opacity:.6},{opacity:1}] : [
        {transform:pose(0,0,1)},
        {transform:pose(-18,vuelta*.54,1.12),offset:.47},
        {transform:pose(3,vuelta-18,.96),offset:.8},
        {transform:pose(-3,vuelta+9,1.02),offset:.91},
        {transform:pose(0,vuelta,1)}
      ],1550,() => {
        ficha.style.transform=pose(0,vuelta,1);
        efectoCasino(true);
        terminar("¡"+sale+"!",uno+(apuesta === sale ? " decide quién recibe " : " recibe ")+penalizacion+".",
          {perdedor:apuesta===sale ? null : uno});
      });
    }
    opciones(["Cara",()=>lanzar("Cara")],["Cruz",()=>lanzar("Cruz")]);
  }
  function juegoDados() {
    const duelo=juego==="dados";
    if (duelo) estado.simultaneo=true;
    const posiciones=["","19","159","1379","13579","134679"];
    // Cada cara gira desde el frente. El giro inverso deja el resultado a la vista.
    const caras=[[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]];
    const jugadores=duelo?[uno,dos]:[null];
    const pose=(x,y)=>"rotateX("+x+"deg) rotateY("+y+"deg)";
    const orientaciones=jugadores.map(()=>[-15,22]);
    const cubos=jugadores.map((nombre,i)=>{
      const caja=crear("div","tirador");
      const cubo=crear("div","cubo");
      cubo.setAttribute("aria-hidden","true");
      caras.forEach(([x,y],j)=>{
        const cara=crear("div","caraDado",j===0?"f.":"");
        cara.style.transform=pose(x,y)+" translateZ(calc(var(--lado-dado) / 2))";
        for (const punto of posiciones[j]) {
          const marca=crear("i");
          marca.style.gridArea=Math.ceil(punto/3)+" / "+((punto-1)%3+1);
          cara.append(marca);
        }
        cubo.append(cara);
      });
      // Un núcleo cerrado del mismo material rellena los encuentros redondeados.
      for (const [x,y] of caras) {
        const fondo=crear("div","interiorDado");
        fondo.style.transform=pose(x,y)+" translateZ(calc(var(--lado-dado) * .48))";
        cubo.append(fondo);
      }
      if (nombre) caja.append(crear("span","nombreDado",nombre));
      caja.append(cubo);
      escena.append(caja);
      return cubo;
    });
    function tirar() {
      const valores=cubos.map(()=>azar(6)+1);
      ayuda.textContent=duelo?"":"¡Sin cambiar de número!";
      if (!duelo) ajustarPanel();
      efectoCasino();
      let pendientes=cubos.length;
      cubos.forEach((cubo,i)=>{
        const [x,y]=caras[valores[i]-1];
        const [desdeX,desdeY]=orientaciones[i];
        const sentido=i?-1:1;
        // Conservar los mismos ejes en todos los fotogramas evita giros
        // inesperados al interpolar matrices. El último cuarto de vuelta
        // se hace sobre un solo eje, con el otro ya apoyado.
        const hastaX=desdeX+360+((360-x-desdeX)%360);
        const hastaY=desdeY+sentido*(180+((540-sentido*(y+desdeY))%360));
        const tramo=(offset,altura,rx,ry,easing="linear")=>({
          offset,easing,transform:"translateY("+altura+"%) "+pose(rx,ry)
        });
        const dx=hastaX-desdeX-90, dy=hastaY-desdeY;
        const duracion=duelo?(i?3310:2340):2750;
        cubo.setAttribute("aria-hidden","true");
        animar(cubo,[
          tramo(0,0,desdeX,desdeY,"ease-in"),
          tramo(.08,3,desdeX+12,desdeY+sentido*5),
          tramo(.25,-12,desdeX+dx*.38,desdeY+dy*.39),
          tramo(.43,2,desdeX+dx*.76,desdeY+dy*.78,"ease-out"),
          tramo(.54,-5,desdeX+dx*.91,desdeY+dy*.94),
          tramo(.65,0,hastaX-90,hastaY,"cubic-bezier(.25,.55,.55,1)"),
          tramo(.82,-12,hastaX-43,hastaY,"ease-in"),
          tramo(.93,1,hastaX+4,hastaY,"ease-out"),
          tramo(1,0,hastaX,hastaY)
        ],duracion,()=>{
          orientaciones[i]=[-x,-y];
          cubo.style.transform=pose(-x,-y);
          cubo.setAttribute("aria-hidden","false");
          cubo.setAttribute("role","img");
          cubo.setAttribute("aria-label","Dado de "+valores[i]+" puntos");
          efectoCasino(true);
          if (--pendientes) return;
          const [a,b]=valores;
          if (!duelo) return terminar("Número maldito: "+a,"Quien haya elegido el "+a+" recibe "+penalizacion+".");
          if (a===b) {
            ayuda.textContent="¡Empate a "+a+"!";
            opciones(["Repetir tirada",tirar]);
            return;
          }
          const ganador=a>b?uno:dos, perdedor=a>b?dos:uno;
          escena.children[a>b?0:1].classList.add("ganador");
          escena.children[a>b?1:0].classList.add("perdedor");
          terminar("¡Gana "+ganador+"!",perdedor+" recibe "+penalizacion+".",{perdedor});
        },"linear");
      });
    }
    opciones([duelo?"Lanzar dados":"Lanzar dado",tirar]);
  }
  function egoista() {
    function decidir(solo) {
      texto.textContent="Decisión tomada. Enseña la pantalla al grupo.";
      ayuda.textContent="";
      opciones(["Revelar",()=>solo
        ? terminar(uno+" se salva.","El resto recibe "+penalizacion+" por persona.")
        : terminar(uno+" ha elegido compartir.","Todos recibís "+datos.solidario+" por persona.")]);
    }
    opciones(["Ver en privado",()=>{
      escribirDestacados(texto,uno+", ¿compartes o te salvas?");
      escribirDestacados(ayuda,"Si compartes, todos recibís "+datos.solidario+" por persona. Si te salvas, los demás reciben "+penalizacion+" cada uno.");
      opciones(["Compartir",()=>decidir(false)],["Salvarme",()=>decidir(true)]);
    }]);
  }
  function confianza() {
    function decidir(vender) {
      texto.textContent="Decisión tomada. Enseña la pantalla al grupo.";
      ayuda.textContent="";
      opciones(["Revelar",()=>terminar(vender ? dos+" ha vendido a "+uno+"." : dos+" ha sido leal.",
        vender ? uno+" recibe "+penalizacion+"." : dos+" recibe "+datos.costeLealtad+".")]);
    }
    opciones(["Ver en privado",()=>{
      escribirDestacados(texto,dos+", ¿cuánto vale tu lealtad?");
      escribirDestacados(ayuda,"Si eres leal, recibes "+datos.costeLealtad+". Si traicionas a "+uno+", recibe "+penalizacion+".");
      opciones(["Ser leal",()=>decidir(false)],["Traicionar",()=>decidir(true)]);
    }]);
  }
  function sacrificio() {
    opciones(["Acepto",()=>terminar(uno+" recibe "+penalizacion+".",
      "¡Has salvado a quienes están a tu izquierda y a tu derecha!",{acepta:true})],
      ["Me niego",()=>terminar("¡Te salvas, "+uno+"!",
        "Quienes están a tu izquierda y a tu derecha reciben "+penalizacion+" cada uno.",{acepta:false})]);
  }
  function traidor() {
    escribirDestacados(ayuda,reglasTraidor(datos).join(" "));
    function elegir(nombre,guardar) {
      texto.textContent = nombre+", elige sin que nadie mire.";
      ayuda.textContent = "Tu decisión se revelará al final.";
      opciones(["Cooperar",()=>guardar(false)],["Traicionar",()=>guardar(true)]);
    }
    function revelar(a,b) {
      const resultado = resultadoTraidor(datos,a,b);
      const voto = v=>v ? " traicionó" : " cooperó";
      terminar(resultado,uno+voto(a)+" · "+dos+voto(b),{traidores:[uno,dos].filter((_,i)=>[a,b][i])});
    }
    opciones(["Empieza "+uno,()=>elegir(uno,a=>{
      texto.textContent = "Pasa el móvil a "+dos+".";
      ayuda.textContent = "";
      opciones(["Elegir en privado",()=>elegir(dos,b=>{
        texto.textContent = "¡Decisiones tomadas! Enseñad la pantalla al grupo.";
        ayuda.textContent = "";
        opciones(["Revelar",()=>revelar(a,b)]);
      })]);
    })]);
  }
  function maldita() {
    const mal = azar(6);
    let quedan = 6;
    // Los dorsos no dependen de la posición de la maldición.
    function ilustrar(carta,estado) {
      const ns="http://www.w3.org/2000/svg";
      const dibujo=document.createElementNS(ns,"svg");
      dibujo.setAttribute("viewBox","0 0 100 140");
      dibujo.setAttribute("aria-hidden","true");
      function trazo(d,clase="") {
        const path=document.createElementNS(ns,"path");
        path.setAttribute("d",d);
        path.setAttribute("class",clase);
        dibujo.append(path);
      }
      if (!estado) {
        trazo("M16 7H84Q84 16 93 16V124Q84 124 84 133H16Q16 124 7 124V16Q16 16 16 7Z","filete");
        trazo("M50 28 83 70 50 112 17 70Z","sello");
        trazo("M50 13 54 18 50 23 46 18ZM50 117 54 122 50 127 46 122Z");
        const marca=document.createElementNS(ns,"text");
        marca.setAttribute("x","48");
        marca.setAttribute("y","82");
        marca.setAttribute("text-anchor","middle");
        marca.textContent="f.";
        dibujo.append(marca);
      } else {
        const uso=document.createElementNS(ns,"use");
        uso.setAttribute("href",rutaSimbolo(estado==="maldita"?"calavera":"trebolSeguro"));
        for (const [k,v] of Object.entries({x:21,y:41,width:58,height:58})) uso.setAttribute(k,v);
        dibujo.append(uso);
        trazo("M15 10 21 18 15 26 9 18ZM85 114 91 122 85 130 79 122Z");
      }
      carta.replaceChildren(dibujo);
    }
    botones.classList.add("mazoMaldito");
    ayuda.setAttribute("aria-live","polite");
    ayuda.textContent="Elige una carta. Si te salvas, pasa el móvil a quien quieras.";
    opciones(...Array.from({length:6},(_,i)=>["",()=>revelar(i)]));
    const cartas = Array.from(botones.children);
    cartas.forEach((b,i)=>{
      ilustrar(b);
      b.setAttribute("aria-label","Elegir carta "+(i+1));
    });
    ajustarPanel();
    function revelar(i) {
      const carta = cartas[i];
      efectoCasino();
      const pose=(angulo,altura,escala)=>"perspective(650px) translateY("+altura+"%) rotateY("+angulo+"deg) scale("+escala+")";
      const reposo={transform:pose(0,0,1)};
      // Se frena de canto antes de enseñar el resultado.
      animar(carta,[reposo,
        {transform:pose(9,-6,1.05),offset:.22},
        {transform:pose(65,-6,1.05),offset:.57},
        {transform:pose(80,-6,1.05),offset:.73},
        {transform:pose(82,-6,1.05),offset:.93},
        {transform:pose(90,-6,1.05)}],
        quedan<=2 ? 1550 : 1060,()=>{
          const estadoCarta=i===mal?"maldita":"segura";
          carta.classList.add(estadoCarta);
          ilustrar(carta,estadoCarta);
          carta.setAttribute("aria-label",i===mal?"Carta maldita":"Carta segura");
          if (i===mal) efectoCasino(true);
          animar(carta,[{transform:pose(-90,-6,1.05)},
            {transform:pose(7,-3,1.04),offset:.66},reposo],420,()=>{
            if (i===mal) {
              if (!reproduciendo) vibrar([140,70,200]);
              escena.classList.add("mazoMaldito");
              escena.append(...cartas);
              botones.classList.remove("mazoMaldito");
              return terminar("¡Carta maldita!","Recibes "+penalizacion+".");
            }
            quedan--;
            texto.textContent="¡Te salvas! Pasa el móvil a quien quieras.";
            ayuda.textContent=(quedan===1?"Solo queda una carta.":"Quedan "+quedan+" cartas.")+" La maldita vale "+penalizacion+".";
            for (const b of cartas) b.disabled=b.classList.contains("segura");
            ajustarPanel();
          });
        },"linear");
    }
  }
  function naipes() {
    const mazo = [];
    function dorso() {
      const reverso=crear("span","dorsoCasino","f.");
      reverso.setAttribute("aria-hidden","true");
      return reverso;
    }
    function robar() {
      if (!mazo.length) for (let i=0;i<52;i++) mazo.push(i);
      const n = mazo.splice(azar(mazo.length),1)[0];
      const valor = n%13+1, palo = "♠♥♦♣"[Math.floor(n/13)];
      const nombre = ({1:"A",11:"J",12:"Q",13:"K"}[valor] || valor) + palo;
      const ficha = crear("div","cartaCasino");
      const cara=crear("span","anversoCasino");
      cara.classList.toggle("roja",palo==="♥" || palo==="♦");
      cara.append(crear("small","",nombre),crear("b","",palo),crear("small","",nombre));
      ficha.append(cara,dorso());
      return {valor,ficha};
    }
    let bote = 1, actual = robar();
    escena.append(actual.ficha,crear("span","flecha","→"),dorso());
    function importe() {
      return formatoCastigo(datos.tipo_castigo,bote);
    }
    function mostrarBote() {
      escribirDestacados(ayuda,"Bote · " + importe() + " de " + datos.limiteBote);
      ayuda.append(crear("small","valoresNaipes","A = 1   ·   J = 11   ·   Q = 12   ·   K = 13"));
    }
    mostrarBote();
    function elegir(mayor) {
      const anterior = actual;
      actual = robar();
      anterior.ficha.classList.add("previa");
      escena.replaceChildren(anterior.ficha,crear("span","flecha",mayor?"↑":"↓"),actual.ficha);
      efectoCasino();
      animar(actual.ficha,reducido ? [{opacity:.5},{opacity:1}] : [
        {transform:"translateX(18%) rotateZ(6deg) rotateY(180deg)"},
        {transform:"translateX(0) rotateZ(0deg) rotateY(180deg)",offset:.32},
        {transform:"translateX(0) rotateZ(0deg) rotateY(90deg) scale(1.08)",offset:.66},
        {transform:"translateX(0) rotateZ(0deg) rotateY(0deg) scale(1)"}
      ],680,()=>{
        efectoCasino(true);
        if (actual.valor === anterior.valor) {
          texto.textContent = "Empate. Repites tú. ¿Mayor o menor?";
        } else if ((actual.valor > anterior.valor) === mayor) {
          bote = Math.min(datos.limiteBote,bote+1);
          mostrarBote();
          texto.textContent = "¡Acierto! ¿Mayor o menor?";
        } else {
          terminar("¡Has fallado!","Recibes " + importe() + ".");
          return;
        }
        botones.querySelectorAll("button").forEach(b => b.disabled = false);
        ajustarPanel();
      });
    }
    opciones(["↑ Mayor",()=>elegir(true)],["↓ Menor",()=>elegir(false)]);
  }
  function mision() {
    const nombre = datos.fragmentos.find(f=>f.tipo==="jugador").valor;
    opciones(["Lo consiguió",()=>terminar(nombre+" reparte "+penalizacion+".","",{logro:nombre})],
      ["Falló o le pillaron",()=>terminar(nombre+" recibe "+penalizacion+".")]);
  }
  function arcade() {
    const reflejos=juego==="reflejos", precision=juego==="precision";
    const objetivo=reflejos ? 1500+azar(3001) : precision ? 20+azar(61) : 10000;
    const visor=crear("div",precision?"pistaArcade":"visorArcade");
    const aguja=crear("i");
    if (precision) {
      visor.style.setProperty("--centro",objetivo+"%");
      visor.append(aguja);
    } else visor.textContent=reflejos?"¿Listo?":"10,00 s";
    escena.append(visor);
    const regla=reflejos?"Tienes medio segundo. Si te adelantas, pierdes.":
      precision?"Pulsa cuando la aguja esté dentro de la franja.":"Detén la cuenta entre 9,5 y 10,5 segundos.";
    escribirDestacados(ayuda,regla+" Si fallas, recibes "+penalizacion+".");
    function pintar(ms) {
      if (precision) aguja.style.left=agujaArcade(ms)+"%";
      else if (reflejos) {
        visor.textContent=ms>=objetivo?"¡YA!":"Espera…";
        if (ms>=objetivo) clearInterval(pulso);
        visor.classList.toggle("senal",ms>=objetivo);
      } else visor.textContent="• • •";
    }
    function parar() {
      clearInterval(pulso);
      estado.marca ??= ahora()-estado.inicioArcade;
      const {marca,acierto}=evaluarArcade(juego,estado.marca,objetivo);
      if (precision) pintar(estado.marca);
      else visor.textContent=marca;
      terminar(precision?marca:acierto?"¡Lo has conseguido!":"¡Has fallado!",
        uno+(acierto?" reparte ":" recibe ")+penalizacion+".");
    }
    opciones(["Empezar",()=>{
      estado.inicioArcade ??= ahora();
      if (reflejos) texto.textContent="Pulsa al ver la señal.";
      const avanzar=()=>{if (!pausado) pintar(ahora()-estado.inicioArcade);};
      avanzar();
      if (!estado.resuelto && juego!=="cronometro") pulso=setInterval(avanzar,16);
      opciones([reflejos?"Pulsar":"Parar",parar]);
    }]);
  }
  const modos = {reflejos:arcade,precision:arcade,cronometro:arcade,
    bomba:partidaBomba,ruleta,dados:juegoDados,moneda,naipes,maldita,mision,
    dadoGrupo:juegoDados,sacrificio,egoista,confianza,traidor};
  modos[juego]();
  for (const i of estado.pasos) botones.children[i].click();
  reproduciendo=false;
  ajustarPanel();
  function detener() {
    if (cerrado) return;
    cerrado=true;
    for (const b of botones.children) b.disabled=true;
    for (const a of panel.getAnimations({subtree:true})) a.pause();
    clearInterval(pulso);
    if (juego==="bomba") vibrar(0);
    liberarAudio();
  }
  return {
    get activo() { return !terminado; },
    pausar(valor) {
      pausado=valor;
      if (audio || juego==="bomba") {
        if (valor) {
          vibrar(0);
          audio?.suspend().catch(()=>{});
        } else audio?.resume().catch(()=>{});
      }
    },
    detener,
    cerrar() {
      detener();
      for (const a of panel.getAnimations({subtree:true})) a.cancel();
      if (juego==="ruleta") panel.classList.remove("casinoRuleta");
      panel.replaceChildren();
      panel.hidden = true;
    }
  };
}
