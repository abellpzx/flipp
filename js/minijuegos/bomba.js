import { msg } from "../../locales/index.js";
import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";

// Ritmo orientativo: el azar impide deducir el instante exacto de explosión.
export function ritmoBomba(progreso,azar=Math.random()) {
  const avance=Math.max(0,Math.min(1,progreso));
  return Math.round((850-590*avance**1.25)*(.85+.3*azar));
}

// La mecha arde a tirones: calma, acelerón, frenazo y vuelta a empezar. Cada bomba
// tiene su propio recorrido, que se guarda como puntos [milisegundos, parte quemada, ritmo].
export const carreraBomba = 620;
export function trazarMecha(duracion,azar=Math.random) {
  const entre=(a,b)=>a+(b-a)*azar();
  const calmas=[[700,2400,.08],[1200,3200,1],[900,2100,2.6]];
  const total=duracion-carreraBomba, tramos=[];
  // Unas arden sobre todo al principio y luego apuran un cabo corto; otras, al revés.
  const reparto=entre(-5,2);
  let tiempo=0, anterior=0, seguidas=0;
  while (tiempo<total) {
    let ms, velocidad, ritmo="rapido";
    if (seguidas && total-tiempo>1300 && (seguidas>1 || azar()<.65)) {
      [ms,velocidad]=[entre(320,850),entre(8,14)];
      seguidas=0;
    } else {
      // Nunca empieza parada ni repite la misma calma dos veces seguidas.
      const posibles=[0,1,2].filter(i=>i!==anterior);
      anterior=posibles[Math.min(1,Math.floor(azar()*2))];
      const [min,max,v]=calmas[anterior];
      [ms,velocidad]=[entre(min,max),v];
      ritmo=anterior ? "calma" : "parada";
      seguidas++;
    }
    ms=Math.min(ms,total-tiempo);
    tiempo+=ms;
    tramos.push([tiempo,ms*velocidad*Math.exp(reparto*tiempo/total),ritmo]);
  }
  // Lo que queda sin quemar cambia mucho: puede explotar con media mecha o apurarla.
  const quemada=azar()<.6 ? entre(.7,.82) : entre(.2,.7);
  const suma=tramos.reduce((n,[,c])=>n+c,0);
  // Cada acelerón quema un mínimo para que siempre se note.
  const rapidos=tramos.filter(([,,ritmo])=>ritmo==="rapido").length;
  const minimo=rapidos ? Math.min(.02,quemada*.5/rapidos) : 0;
  let parte=0;
  return [[0,0],...tramos.map(([t,c,ritmo])=>[Math.round(t),+(parte+=(ritmo==="rapido" ? minimo : 0)+c/suma*(quemada-minimo*rapidos)).toFixed(4),ritmo]),[duracion,1,"rapido"]];
}
export function estadoMecha(puntos,tiempo) {
  const i=puntos.findIndex(([t],n)=>n && t>tiempo);
  if (i<0) return {parte:1,tramo:puntos.length-1,resto:0,ritmo:"rapido"};
  const [t0,a]=puntos[i-1], [t1,b,ritmo]=puntos[i];
  return {parte:a+(b-a)*Math.max(0,tiempo-t0)/(t1-t0),tramo:i,resto:t1-tiempo,ritmo};
}

// La pantalla entera es la bomba. El CSS cambia su cara con las clases encendida,
// nerviosa, peligro y corre. El texto de la carta se escribe por separado, encima.
const ilustracionBomba = `
<svg class="bola" viewBox="0 0 844 390" aria-hidden="true">
  <defs>
    <radialGradient id="bombaHierro" cx=".34" cy=".2" r=".85">
      <stop stop-color="#4b425e"/><stop offset=".42" stop-color="#262036"/><stop offset="1" stop-color="#130f1e"/>
    </radialGradient>
    <radialGradient id="bombaCalor" cx=".5" cy="1" r=".95">
      <stop stop-color="#ff5a24" stop-opacity=".95"/><stop offset=".55" stop-color="#d92a20" stop-opacity=".5"/>
      <stop offset="1" stop-color="#d92a20" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bombaLaton">
      <stop stop-color="#b5562c"/><stop offset=".25" stop-color="#ffd48c"/>
      <stop offset=".7" stop-color="#ffa550"/><stop offset="1" stop-color="#b5562c"/>
    </linearGradient>
    <radialGradient id="bombaHalo">
      <stop stop-color="#ffd65a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g class="cuerpo">
    <g class="cuerda" fill="none" stroke-linecap="round">
      <path d="M438 30C450 -2 500 2 530 26C562 52 606 60 642 40C676 20 716 24 744 58" pathLength="100" stroke="#2a0d14" stroke-width="15"/>
      <path d="M438 30C450 -2 500 2 530 26C562 52 606 60 642 40C676 20 716 24 744 58" pathLength="100" stroke="#f3b566" stroke-width="8.5"/>
      <path class="trenza" d="M438 30C450 -2 500 2 530 26C562 52 606 60 642 40C676 20 716 24 744 58" stroke="#a85a2c" stroke-width="8.5" stroke-linecap="butt" stroke-dasharray="2.6 8.4" stroke-dashoffset="-6"/>
    </g>
    <g transform="rotate(5 428 48)">
      <rect x="370" y="9" width="110" height="61" rx="10" fill="url(#bombaLaton)" stroke="#0d0913" stroke-width="5"/>
      <text class="marcaBomba" x="423" y="43" text-anchor="middle">flipp.</text>
    </g>
    <circle cx="422" cy="338" r="281" fill="url(#bombaHierro)" stroke="#0d0913" stroke-width="7"/>
    <circle class="calor" cx="422" cy="338" r="278" fill="url(#bombaCalor)"/>
    <g fill="none" stroke-linecap="round">
      <path d="M221 181A255 255 0 0 1 335 98" stroke="#fff" stroke-width="12" opacity=".3"/>
      <path d="M590 137A262 262 0 0 1 681 301" stroke="#ffb03f" stroke-width="7" opacity=".6"/>
    </g>
    <g class="cara">
      <g class="ojo" style="transform-origin:384px 116px"><ellipse cx="384" cy="116" rx="22" ry="27" fill="#fff8ea" stroke="#0d0913" stroke-width="3.5"/><g class="pupila" style="transform-origin:384px 116px"><circle cx="384" cy="116" r="11" fill="#160f20"/><circle cx="388" cy="112" r="3.5" fill="#fff"/></g></g>
      <g class="ojo" style="transform-origin:460px 116px"><ellipse cx="460" cy="116" rx="22" ry="27" fill="#fff8ea" stroke="#0d0913" stroke-width="3.5"/><g class="pupila" style="transform-origin:460px 116px"><circle cx="460" cy="116" r="11" fill="#160f20"/><circle cx="464" cy="112" r="3.5" fill="#fff"/></g></g>
      <g fill="none" stroke="#ffb65c" stroke-width="7.5" stroke-linecap="round">
        <path class="ceja" style="transform-origin:384px 78px" d="M367 81Q384 71 401 81"/>
        <path class="ceja derecha" style="transform-origin:460px 78px" d="M443 81Q460 71 477 81"/>
      </g>
      <path class="boca pilla" d="M403 158Q424 174 443 154" fill="none" stroke="#ffb65c" stroke-width="6" stroke-linecap="round"/>
      <path class="boca ola" d="M398 163q6-9 12 0t12 0 12 0 12 0" fill="none" stroke="#ffb65c" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="boca dientes"><rect x="394" y="152" width="56" height="20" rx="8" fill="#fff8ea" stroke="#ffb65c" stroke-width="4"/>
        <path d="M396 162H448M408 154V170M422 154V170M436 154V170" stroke="#160f20" stroke-width="2.4"/></g>
      <ellipse class="boca susto" cx="422" cy="162" rx="9" ry="11" fill="#5a0f1c" stroke="#ffb65c" stroke-width="4.5"/>
    </g>
    <g class="sudor" fill="#8fe0ff" stroke="#0d0913" stroke-width="2.5"><path class="gota" style="--d:-0s" d="M526 95.9C530.6 105.1 535.2 110.8 535.2 116.6A9.2 9.2 0 0 1 516.8 116.6C516.8 110.8 521.4 105.1 526 95.9Z"/><path class="gota" style="--d:-0.5s" d="M318 106.0C322.0 114.0 326.0 119.0 326.0 124.0A8.0 8.0 0 0 1 310.0 124.0C310.0 119.0 314.0 114.0 318 106.0Z"/><path class="gota" style="--d:-0.8s" d="M556 134.1C559.4 140.9 562.8 145.2 562.8 149.4A6.8 6.8 0 0 1 549.2 149.4C549.2 145.2 552.6 140.9 556 134.1Z"/></g>
    <g class="chispa">
      <circle r="52" fill="url(#bombaHalo)"/>
      <g class="chispas" fill="#ffe08a"><circle r="3" style="--x:38px;--y:-18px;--d:-0.05s"/><circle r="2.2" style="--x:26px;--y:30px;--d:-0.2s"/><circle r="2.8" style="--x:-16px;--y:36px;--d:-0.35s"/><circle r="2" style="--x:44px;--y:10px;--d:-0.42s"/><circle r="2.6" style="--x:-34px;--y:16px;--d:-0.12s"/><circle r="2.2" style="--x:10px;--y:-40px;--d:-0.28s"/><circle r="2" style="--x:-26px;--y:-28px;--d:-0.5s"/></g>
      <g class="llama">
        <path d="M30 6L10 7L16 25L3 13L-7 34L-7 10L-29 19L-12 2L-30 -6L-8 -5L-19 -29L-2 -9L7 -33L5 -8L19 -13L13 -3Z" fill="#ff6a28" stroke="#3a0d16" stroke-width="3" stroke-linejoin="round"/>
        <path d="M18 10L5 7L4 21L-2 8L-13 14L-7 3L-21 -1L-6 -3L-12 -16L-1 -7L4 -15L6 -7L15 -6L9 0Z" fill="#ffcb3b"/><circle r="6.5" fill="#fffbe2"/>
      </g>
    </g>
  </g>
</svg>
<i class="onda"></i>
<svg class="estrella" viewBox="0 0 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <path fill="#ff7a2e" d="M422 150L1517 260L1474 471ZM422 150L1391 670L1271 849ZM422 150L1118 1002L939 1121ZM422 150L739 1203L528 1245ZM422 150L312 1245L101 1202ZM422 150L-98 1119L-277 999ZM422 150L-430 846L-549 667ZM422 150L-631 467L-673 256ZM422 150L-673 40L-630 -171ZM422 150L-547 -370L-427 -549ZM422 150L-274 -702L-95 -821ZM422 150L105 -903L316 -945ZM422 150L532 -945L743 -902ZM422 150L942 -819L1121 -699ZM422 150L1274 -546L1393 -367ZM422 150L1475 -167L1517 44Z"/>
  <g stroke="#3a0d16" stroke-width="0" stroke-linejoin="round">
    <path class="punta" transform="translate(422 150)" d="M433 88L288 136L338 275L200 265L185 432L52 317L-37 471L-100 300L-237 376L-202 195L-408 236L-264 77L-461 19L-273 -55L-352 -166L-255 -208L-242 -321L-124 -290L-64 -388L23 -292L146 -440L150 -239L312 -300L264 -153L412 -120L270 -11Z" fill="#ffb02e" stroke-width="6"/>
    <path class="punta" transform="translate(422 150)" d="M362 18L223 72L286 185L139 154L165 322L43 199L-18 354L-63 196L-162 251L-181 164L-274 141L-228 49L-301 -15L-206 -67L-299 -193L-140 -155L-152 -296L-48 -221L16 -329L61 -191L162 -250L157 -142L302 -155L195 -42Z" fill="#ffe06a"/>
    <path class="punta" transform="translate(422 150)" d="M201 62L134 89L137 163L55 124L32 250L-22 138L-103 218L-91 102L-191 119L-156 43L-216 -3L-144 -45L-195 -129L-96 -115L-83 -190L-17 -134L34 -217L66 -140L138 -154L123 -77L234 -65L135 2Z" fill="#fffbe2"/>
  </g>
  <g class="trozos" transform="translate(422 150)" stroke="#3a0d16" stroke-width="3" stroke-linejoin="round"><path d="M18 0L3 6L-9 15L-10 0L-9 -15L5 -8Z" fill="#2b2338" style="--x:549px;--y:126px;--g:-200deg"/><path d="M8 12L-6 12L-20 1L-7 -11L9 -18L14 -1Z" fill="#ffcb3b" style="--x:455px;--y:352px;--g:230deg"/><path d="M-11 25L-14 1L-16 -22L6 -12L30 -3L9 13Z" fill="#ff6a28" style="--x:90px;--y:519px;--g:-260deg"/><path d="M-29 4L-11 -14L10 -26L19 -3L21 27L-7 17Z" fill="#2b2338" style="--x:-275px;--y:347px;--g:290deg"/><path d="M-11 -13L3 -9L19 -4L7 9L-6 17L-11 2Z" fill="#2b2338" style="--x:-611px;--y:225px;--g:-320deg"/><path d="M6 -19L14 -3L16 17L-4 13L-23 6L-9 -9Z" fill="#ffcb3b" style="--x:-769px;--y:-31px;--g:350deg"/><path d="M28 -8L12 11L-7 27L-16 5L-19 -18L3 -14Z" fill="#ff6a28" style="--x:-379px;--y:-183px;--g:-380deg"/><path d="M25 22L-3 18L-32 11L-13 -11L6 -29L12 -4Z" fill="#2b2338" style="--x:-78px;--y:-333px;--g:410deg"/><path d="M-3 18L-11 4L-14 -11L1 -10L11 -5L9 7Z" fill="#2b2338" style="--x:384px;--y:-343px;--g:-440deg"/><path d="M-22 10L-10 -7L2 -21L8 -4L19 14L-1 8Z" fill="#ffcb3b" style="--x:509px;--y:-78px;--g:470deg"/></g>
</svg>
<svg class="hollin" viewBox="0 150 844 240" aria-hidden="true">
  <g fill="#0d0913" stroke="#0d0913" stroke-width="11"><circle cx="60" cy="392" r="72"/><circle cx="150" cy="330" r="74"/><circle cx="238" cy="272" r="66"/><circle cx="322" cy="236" r="62"/><circle cx="422" cy="226" r="70"/><circle cx="522" cy="236" r="62"/><circle cx="606" cy="272" r="66"/><circle cx="694" cy="330" r="74"/><circle cx="784" cy="392" r="72"/><path d="M-40 392H60L150 330 238 272 322 236H522L606 272 694 330 784 392H900V560H-40Z"/></g>
  <g fill="#241d32"><circle cx="60" cy="392" r="72"/><circle cx="150" cy="330" r="74"/><circle cx="238" cy="272" r="66"/><circle cx="322" cy="236" r="62"/><circle cx="422" cy="226" r="70"/><circle cx="522" cy="236" r="62"/><circle cx="606" cy="272" r="66"/><circle cx="694" cy="330" r="74"/><circle cx="784" cy="392" r="72"/><path d="M-40 392H60L150 330 238 272 322 236H522L606 272 694 330 784 392H900V560H-40Z"/></g>
  <path d="M112 340Q124 300 160 292M206 246Q222 228 246 226M574 226Q606 226 626 244M684 292Q722 300 734 336" fill="none" stroke="#4a4061" stroke-width="8" stroke-linecap="round"/>
  <g class="ojo" style="transform-origin:386px 206px"><ellipse cx="386" cy="206" rx="22" ry="27" fill="#fff8ea" stroke="#0d0913" stroke-width="3.5"/><g class="pupila" style="transform-origin:386px 206px"><circle cx="386" cy="206" r="11" fill="#160f20"/><circle cx="390" cy="202" r="3.5" fill="#fff"/></g></g>
  <g class="ojo" style="transform-origin:458px 206px"><ellipse cx="458" cy="206" rx="22" ry="27" fill="#fff8ea" stroke="#0d0913" stroke-width="3.5"/><g class="pupila" style="transform-origin:458px 206px"><circle cx="458" cy="206" r="11" fill="#160f20"/><circle cx="462" cy="202" r="3.5" fill="#fff"/></g></g>
  <ellipse class="tos" cx="422" cy="240" rx="8" ry="6" fill="#5a0f1c" stroke="#fff4dc" stroke-width="4"/>
</svg>
<i class="destello"></i>`;

export function partidaBomba(ctx) {
  const {datos,texto,escena,ayuda,liberarAudio,vibrar,terminar,penalizacion,vida,ahora,estado,azar,opciones,reducido,escribirDestacados} = ctx;
  const {prepararAudio,tono,ruido} = crearSonido(ctx);
  const [tema,turno] = datos.texto.split("\n");
  const bomba = crear("span","mecha");
  bomba.innerHTML = ilustracionBomba;
  escena.append(bomba);
  // La cara cambia en un momento distinto cada vez y no delata el tiempo que queda.
  const nervios=.3+Math.random()*.25, panico=.62+Math.random()*.2;
  const cuerdas=bomba.querySelectorAll?.(".cuerda path") ?? [], chispa=bomba.querySelector?.(".chispa");
  const largo=cuerdas[0]?.getTotalLength?.() ?? 0;
  let siseo, tramo=0;
  function dibujarMecha({parte,ritmo}) {
    if (!largo) return;
    const queda=largo*(1-parte), {x,y}=cuerdas[0].getPointAtLength(queda);
    chispa.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) scale("+(ritmo==="rapido" ? 1.35 : 1)+")";
    const trenza=[0,6];
    for (let d=6;d<queda;d+=11) trenza.push(Math.min(2.6,queda-d),8.4);
    cuerdas.forEach(c=>{
      c.style.strokeDasharray=c.classList.contains("trenza") ? trenza.join(" ")+" 0 9999" : 100*(1-parte)+" 200";
      if (c.classList.contains("trenza")) c.style.strokeDashoffset=0;
    });
  }
  function presentar() {
    const instrucciones=msg.diUnaPasaElMovilYQue;
    escribirDestacados(texto,tema);
    // La segunda línea de la carta dice quién empieza. Se conserva su nombre destacado.
    const lineas=[[]];
    for (const parte of datos.fragmentos ?? []) {
      if (parte.tipo!=="texto") { lineas.at(-1).push(parte); continue; }
      parte.valor.split("\n").forEach((valor,i)=>{
        if (i) lineas.push([]);
        if (valor) lineas.at(-1).push({tipo:"texto",valor});
      });
    }
    const inicio=lineas[1]?.length ? lineas[1] : turno ? [{tipo:"texto",valor:turno}] : [];
    escribirDestacados(ayuda,instrucciones,
      [...inicio,{tipo:"texto",valor:(inicio.length ? "\n" : "")+instrucciones}]);
  }
  function explotar(enDirecto) {
    bomba.className = enDirecto ? "mecha explosion estalla" : "mecha explosion";
    if (enDirecto) {
      try { estallido(); } catch { liberarAudio(); }
      vibrar([320,60,140,60,70]);
    }
    terminar(msg.boom,msg.quienTengaElMovilRecibe+penalizacion+".");
  }
  // Cerilla al encender y siseo continuo mientras arde la mecha.
  function encender() {
    ruido("bandpass",1800,5200,.5,1.6,0,.05);
    tono(350,740,.14,.14,"sine");
    if (!vida.audio || vida.audio.state !== "running") return;
    const buffer=vida.audio.createBuffer(1,vida.audio.sampleRate*2,vida.audio.sampleRate);
    const muestras=buffer.getChannelData(0);
    for (let i=0;i<muestras.length;i++) muestras[i]=(Math.random()*2-1)*(Math.random()<.004 ? 1 : .22);
    const fuente=vida.audio.createBufferSource(), filtro=vida.audio.createBiquadFilter(), gain=vida.audio.createGain();
    fuente.buffer=buffer;
    fuente.loop=true;
    filtro.type="highpass";
    filtro.frequency.value=3800;
    gain.gain.value=.12;
    fuente.connect(filtro).connect(gain).connect(vida.salida);
    fuente.start();
    siseo=gain.gain;
  }
  function latido(progreso) {
    tono(170,62,.13,.5,"sine");
    tono(670+progreso*320,410,.095,.15,"sine");
    // En el pánico late dos veces seguidas, como un corazón.
    if (progreso>panico) tono(150,58,.12,.42,"sine",.11);
  }
  // Todos los acelerones suenan igual: no se sabe cuál es el último.
  function correrMecha(ms) {
    vibrar([15,55,20,50,25,45,30,40,35,35,45,30,60,25,75].slice(0,Math.max(5,Math.round(ms/42))));
    const s=ms/1000;
    siseo?.setTargetAtTime?.(.34,vida.audio.currentTime,.04);
    tono(420,420+3350*Math.min(1,s),s,.12,"sawtooth");
    ruido("highpass",2500,7000,s,.45,0,s*.9);
  }
  function calmarMecha(parada) {
    siseo?.setTargetAtTime?.(parada ? .035 : .14,vida.audio.currentTime,.09);
  }
  function estallido() {
    if (!vida.audio || vida.audio.state !== "running") return liberarAudio();
    siseo?.setValueAtTime(0,vida.audio.currentTime);
    ruido("highpass",1800,900,.09,.7);
    ruido("lowpass",5200,140,1.7,.8);
    tono(165,34,1.1,.75,"sine");
    tono(720,90,.34,.2,"square");
    // Trozos que caen y dos toses cuando los ojos se abren entre el hollín.
    for (let i=0;i<6;i++) ruido("bandpass",900+Math.random()*2200,500,.07,.16,.35+Math.random()*.7);
    ruido("bandpass",950,520,.1,.5,1.45);
    const ultima=ruido("bandpass",880,460,.14,.5,1.65);
    ultima.onended=liberarAudio;
  }
  function empezar() {
    const inicio=ahora();
    if (estado.fin == null) {
      estado.inicioBomba=inicio;
      estado.fin=inicio+15000+azar(25001);
      estado.mecha=trazarMecha(estado.fin-inicio);
    }
    // Sesiones de versiones anteriores solo conservaban el instante final.
    estado.inicioBomba ??= Math.min(inicio,estado.fin-15000);
    if (estado.resuelto) return explotar(false);
    estado.mecha ??= trazarMecha(estado.fin-estado.inicioBomba);
    try { prepararAudio(); } catch { /* Modo silencioso */ }
    if (!vida.reproduciendo) {
      vibrar(20);
      try {
        // El navegador puede tardar un instante en activar el sonido.
        if (vida.audio && vida.audio.state!=="running") vida.audio.resume().then(()=>{ if (vida.audio && !estado.resuelto) encender(); }).catch(()=>{});
        else encender();
      } catch { liberarAudio(); }
    }
    texto.textContent = tema;
    ayuda.textContent = msg.respondeYPasaElMovil;
    bomba.classList.add("encendida");
    opciones();
    let proximo=inicio+(vida.reproduciendo?0:700);
    vida.pulso = setInterval(() => {
      if (vida.pausado) return;
      const tiempo = ahora();
      if (tiempo >= estado.fin) {
        clearInterval(vida.pulso);
        explotar(true);
        return;
      }
      const mecha=estadoMecha(estado.mecha,tiempo-estado.inicioBomba), rapida=mecha.ritmo==="rapido";
      dibujarMecha(mecha);
      if (mecha.tramo!==tramo) {
        tramo=mecha.tramo;
        bomba.classList.toggle("corre",rapida);
        try {
          if (rapida) correrMecha(mecha.resto);
          else calmarMecha(mecha.ritmo==="parada");
        } catch { liberarAudio(); }
      }
      if (!rapida && tiempo >= proximo) {
        // El calor, la cara y los latidos siguen a la mecha, no al tiempo que queda.
        const progreso=mecha.parte;
        const intervalo=ritmoBomba(progreso);
        if (progreso>nervios) bomba.classList.add("nerviosa");
        if (progreso>panico) bomba.classList.add("peligro");
        bomba.style.setProperty("--calor",progreso.toFixed(2));
        if (!reducido) {
          bomba.querySelector?.(".cuerpo")?.animate([
            {transform:"scale(1)"},{transform:"scale("+(1.018+.017*progreso)+")",offset:.22},{transform:"scale(1)"}
          ],{duration:intervalo*.85,easing:"ease-out"});
          bomba.querySelector?.(".onda")?.animate([
            {transform:"scale(1)",opacity:.6},{transform:"scale(1.55)",opacity:0}
          ],{duration:Math.max(420,intervalo),easing:"ease-out"});
        }
        try { latido(progreso); } catch { liberarAudio(); }
        vibrar(progreso>panico ? [30,70,45] : progreso>.3 ? 25 : 14);
        proximo=tiempo+intervalo;
      }
    },40);
  }
  presentar();
  opciones([msg.encenderLaMecha,empezar]);
}
