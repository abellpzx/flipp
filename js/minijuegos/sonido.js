import { preferenciasGenerales } from "../almacenamiento/generales.js";
// Sonidos creados al momento, sin archivos de audio. Comparten vida.audio, así que
// index.js los pausa y los libera con el resto de recursos de la carta.
export function crearSonido({vida}) {
  function prepararAudio() {
    if (!preferenciasGenerales.sonido) return;
    const Contexto=window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    vida.audio=new Contexto();
    vida.audio.resume().catch(()=>{});
    // El compresor sube el volumen percibido y evita que la explosión sature.
    vida.salida=vida.audio.createDynamicsCompressor();
    vida.salida.connect(vida.audio.destination);
  }
  function envolvente(volumen,inicio,duracion,ataque=.008) {
    const gain=vida.audio.createGain();
    gain.gain.setValueAtTime(.001,inicio);
    gain.gain.exponentialRampToValueAtTime(volumen,inicio+ataque);
    gain.gain.exponentialRampToValueAtTime(.001,inicio+duracion);
    gain.connect(vida.salida);
    return gain;
  }
  function tono(frecuencia,final,duracion,volumen,tipo="triangle",retraso=0) {
    if (!vida.audio || vida.audio.state !== "running") return;
    const osc=vida.audio.createOscillator(), t=vida.audio.currentTime+retraso;
    osc.type=tipo;
    osc.frequency.setValueAtTime(frecuencia,t);
    osc.frequency.exponentialRampToValueAtTime(final,t+duracion);
    osc.connect(envolvente(volumen,t,duracion));
    osc.start(t);
    osc.stop(t+duracion);
    return osc;
  }
  function ruido(filtrado,desde,hasta,duracion,volumen,retraso=0,ataque=.008) {
    if (!vida.audio || vida.audio.state !== "running") return;
    const buffer=vida.audio.createBuffer(1,Math.ceil(vida.audio.sampleRate*duracion),vida.audio.sampleRate);
    const muestras=buffer.getChannelData(0);
    for (let i=0;i<muestras.length;i++) muestras[i]=Math.random()*2-1;
    const fuente=vida.audio.createBufferSource(), filtro=vida.audio.createBiquadFilter(), t=vida.audio.currentTime+retraso;
    fuente.buffer=buffer;
    filtro.type=filtrado;
    filtro.frequency.setValueAtTime(desde,t);
    filtro.frequency.exponentialRampToValueAtTime(hasta,t+duracion);
    fuente.connect(filtro).connect(envolvente(volumen,t,duracion,ataque));
    fuente.start(t);
    return fuente;
  }
  return {prepararAudio,tono,ruido};
}
