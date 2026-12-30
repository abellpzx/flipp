import { crear } from "../comun/interfaz.js";

export function ruleta(ctx) {
  const {escena,panel,penalizacion,uno,escribirDestacados,ayuda,vida,liberarAudio,azar,botones,vibrar,terminar,texto,ajustarPanel,reducido,opciones} = ctx;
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
    if (vida.audio?.state!=="running") return;
    const t=vida.audio.currentTime, osc=vida.audio.createOscillator(), gain=vida.audio.createGain();
    const duracion=fin ? .45 : .035;
    osc.type="triangle";
    osc.frequency.setValueAtTime(fin?880:1600,t);
    osc.frequency.exponentialRampToValueAtTime(fin?440:420,t+duracion);
    gain.gain.setValueAtTime(fin ? .36 : .2,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+duracion);
    osc.connect(gain).connect(vida.audio.destination);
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
      clearInterval(vida.pulso);
      botones.replaceChildren();
      rotor.style.transform=destino;
      if (!vida.reproduciendo) {
        clic(true);
        vibrar(90);
      }
      // Las partidas antiguas usaban apuestas individuales en voz alta.
      terminar("¡"+color+"!",!uno ? "Quienes fallen reciben "+penalizacion+"." :
        acierto ? uno+" acierta. ¡Os salváis todos!" :
        uno+" eligió "+apuesta.toLowerCase()+". Todos reciben "+penalizacion+" cada uno.");
    }
    if (vida.reproduciendo) return revelar();
    try {
      const Contexto=window.AudioContext || window.webkitAudioContext;
      if (Contexto) {
        vida.audio=new Contexto();
        vida.audio.resume().catch(()=>{});
      }
    } catch { /* El giro funciona también sin sonido. */ }
    texto.textContent=uno ? uno+" apuesta al "+apuesta.toLowerCase()+"." : "¡Gira la ruleta!";
    botones.replaceChildren();
    ajustarPanel();
    const giro=rotor.animate(reducido ? [{opacity:.7},{opacity:1}] :
      [{transform:"rotate(0deg)"},{transform:destino}],
      {duration:reducido?600:4800,easing:"cubic-bezier(.16,.52,.36,1)"});
    giro.onfinish=()=>{ if (!vida.cerrado) revelar(); };
    // El avance de la animación ya incluye la curva de frenado y las pausas.
    let anterior=-1;
    if (!reducido) vida.pulso=setInterval(()=>{
      if (vida.pausado || vida.cerrado) return;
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
