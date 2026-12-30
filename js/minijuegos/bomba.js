import { crear } from "../comun/interfaz.js";

// Ritmo orientativo: el azar impide deducir el instante exacto de explosión.
export function ritmoBomba(progreso,azar=Math.random()) {
  const avance=Math.max(0,Math.min(1,progreso));
  return Math.round((850-590*avance**1.25)*(.85+.3*azar));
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

export function partidaBomba(ctx) {
  const {datos,texto,escena,ayuda,liberarAudio,vibrar,terminar,penalizacion,vida,ahora,estado,azar,opciones,reducido} = ctx;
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
    if (!vida.audio || vida.audio.state !== "running") return;
    const osc = vida.audio.createOscillator(), gain = vida.audio.createGain();
    const t = vida.audio.currentTime;
    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuencia,t);
    osc.frequency.exponentialRampToValueAtTime(final,t+duracion);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(volumen,t+.008);
    gain.gain.exponentialRampToValueAtTime(.001,t+duracion);
    osc.connect(gain).connect(vida.audio.destination);
    osc.start(t);
    osc.stop(t+duracion);
  }
  function estallido() {
    if (!vida.audio || vida.audio.state !== "running") return liberarAudio();
    // Sonido de arcade: golpe grave, tono descendente y ruido filtrado.
    tono(185,55,.8,.25,"sine");
    tono(720,100,.32,.18);
    const duracion=.9;
    const buffer=vida.audio.createBuffer(1,Math.floor(vida.audio.sampleRate*duracion),vida.audio.sampleRate);
    const muestras=buffer.getChannelData(0);
    for (let i=0;i<muestras.length;i++) muestras[i]=Math.random()*2-1;
    const ruido=vida.audio.createBufferSource(), filtro=vida.audio.createBiquadFilter(), gain=vida.audio.createGain();
    ruido.buffer=buffer;
    filtro.type="lowpass";
    filtro.frequency.setValueAtTime(4600,vida.audio.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(250,vida.audio.currentTime+duracion);
    gain.gain.setValueAtTime(.001,vida.audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.48,vida.audio.currentTime+.012);
    gain.gain.exponentialRampToValueAtTime(.001,vida.audio.currentTime+duracion);
    ruido.connect(filtro).connect(gain).connect(vida.audio.destination);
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
        vida.audio=new Contexto();
        vida.audio.resume().catch(()=>{});
      }
    } catch { /* Modo silencioso */ }
    if (!vida.reproduciendo) {
      vibrar(20);
      try { tono(350,740,.14,.12,"sine"); } catch { liberarAudio(); }
    }
    texto.textContent = tema;
    ayuda.textContent = "Responde y pasa el móvil.";
    bomba.classList.add("encendida");
    opciones();
    let proximo=inicio+(vida.reproduciendo?0:280);
    vida.pulso = setInterval(() => {
      if (vida.pausado) return;
      const tiempo = ahora();
      if (tiempo >= estado.fin) {
        clearInterval(vida.pulso);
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
