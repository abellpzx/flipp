import { formatoCastigo } from "./castigos.js";
import { crear } from "./interfaz.js";

export function reglasTraidor({pacto,doble,penalizacion}) {
  return [
    "Si ambos cumplís, recibís " + pacto + " cada uno.",
    "Si solo uno traiciona, se salva y el otro recibe " + penalizacion + ".",
    "Si ambos traicionáis, recibís " + doble + " cada uno."
  ];
}

export function resultadoTraidor({protagonistas:[uno,dos],pacto,doble,penalizacion},a,b) {
  if (a && b) return "¡Doble traición! Recibís " + doble + " cada uno.";
  if (!a && !b) return "¡Pacto cumplido! Recibís " + pacto + " cada uno.";
  return (a ? uno : dos) + " se salva. " + (a ? dos : uno) + " recibe " + penalizacion + ".";
}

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
        if (!reproduciendo) estado.pasos.push(indice);
        accion();
        if (!reproduciendo) guardar();
      };
      return b;
    }));
    ajustarPanel();
  }
  function animar(nodo,fotogramas,ms,fin) {
    botones.querySelectorAll("button").forEach(b => b.disabled = true);
    if (reproduciendo) return fin();
    const animacion=nodo.animate(reducido ? [] : fotogramas,{duration:reducido ? 50 : ms,easing:"ease-out"});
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
  function partidaBomba() {
    const tema = datos.texto.split("\n")[0];
    const bomba = crear("span","mecha","💣");
    escena.append(bomba);
    escribirDestacados(ayuda,"Cuando explote, quien tenga el móvil recibe "+penalizacion+".");
    function sonido(frecuencia,duracion,ultimo=false) {
      if (!audio || audio.state !== "running") return;
      const osc = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime;
      osc.frequency.setValueAtTime(frecuencia,t);
      osc.frequency.exponentialRampToValueAtTime(55,t+duracion);
      gain.gain.setValueAtTime(.14,t);
      gain.gain.exponentialRampToValueAtTime(.001,t+duracion);
      osc.connect(gain).connect(audio.destination);
      if (ultimo) osc.onended = liberarAudio;
      osc.start(t);
      osc.stop(t+duracion);
    }
    function empezar() {
      estado.fin ??= ahora() + 15000 + azar(25001);
      if (estado.resuelto) {
        bomba.textContent="💥";
        return terminar("¡BOOOOM!","Quien tenga el móvil recibe "+penalizacion+".");
      }
      try { if (window.AudioContext) audio = new AudioContext(); } catch { /* Modo silencioso */ }
      texto.textContent = tema;
      ayuda.textContent = "Responde sin repetir y pasa el móvil.";
      bomba.classList.add("encendida");
      opciones();
      let ultimo = 0;
      pulso = setInterval(() => {
        if (pausado) return;
        const tiempo = ahora();
        if (tiempo >= estado.fin) {
          clearInterval(pulso);
          if (audio?.state === "running") sonido(380,.65,true);
          else liberarAudio();
          bomba.className = "mecha explosion";
          bomba.textContent = "💥";
          terminar("¡BOOOOM!","Quien tenga el móvil recibe "+penalizacion+".");
          navigator.vibrate?.([150,50,250]);
        } else if (tiempo - ultimo >= 700) {
          sonido(950,.065);
          ultimo = tiempo;
        }
      },100);
    }
    opciones(["Iniciar bomba",empezar]);
  }
  function ruleta() {
    const rueda = crear("div","rueda");
    const rotor = crear("div","rotor");
    rueda.append(rotor);
    escena.append(rueda);
    const regla = "Quienes fallen el color reciben "+penalizacion+".";
    escribirDestacados(ayuda,regla);
    opciones(["Girar ruleta",() => {
      // Nueve sectores iguales: un verde y cuatro por cada uno de los otros colores.
      const sector = azar(9);
      const color = sector === 0 ? "Verde" : sector % 2 ? "Rojo" : "Negro";
      const destino = "rotate(" + (1800 - sector*40) + "deg)";
      rotor.style.transform = destino;
      animar(rotor,[{transform:"rotate(0deg)"},{transform:destino}],2200,() => {
        terminar("¡"+color+"!",regla);
      });
    }]);
  }
  function moneda() {
    const ficha = crear("div","moneda","?");
    escena.append(ficha);
    function lanzar(apuesta) {
      const sale = azar(2) ? "Cara" : "Cruz";
      ficha.textContent = "✦";
      ayuda.textContent = uno+" ha elegido "+apuesta.toLowerCase()+".";
      animar(ficha,[{transform:"rotateX(0)"},{transform:"rotateX(1440deg)"}],1300,() => {
        ficha.textContent = sale;
        terminar("¡"+sale+"!",uno+(apuesta === sale ? " decide quién recibe " : " recibe ")+penalizacion+".",
          {perdedor:apuesta===sale ? null : uno});
      });
    }
    opciones(["Cara",()=>lanzar("Cara")],["Cruz",()=>lanzar("Cruz")]);
  }
  function lanzarDado(ficha,fin) {
    const valor = azar(6)+1;
    ficha.textContent = "·";
    animar(ficha,[{transform:"rotate(0)"},{transform:"rotate(720deg)"}],550,()=>{
      ficha.textContent = "⚀⚁⚂⚃⚄⚅"[valor-1];
      ficha.setAttribute("aria-label",String(valor));
      fin(valor);
    });
  }
  function numeroMaldito() {
    const dado = crear("span","dado","?");
    escena.append(dado);
    function tirar(apuesta) {
      ayuda.textContent = apuesta ? uno+" eligió el "+apuesta+"." : "¡Sin cambiar de número!";
      lanzarDado(dado,valor=>{
        const resultado = apuesta
          ? uno+" eligió el "+apuesta+(valor===apuesta ? " y recibe "+penalizacion : " y se salva")
          : "Quien haya elegido el "+valor+" recibe "+penalizacion;
        terminar("¡Ha salido el "+valor+"!",resultado+".",{perdedor:valor===apuesta ? uno : null});
      });
    }
    if (juego==="dadoGrupo") opciones(["Lanzar dado",()=>tirar()]);
    else opciones(...[1,2,3,4,5,6].map(n=>[String(n),()=>tirar(n)]));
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
      opciones(["Respetar el pacto",()=>guardar(false)],["Traicionar",()=>guardar(true)]);
    }
    function revelar(a,b) {
      const resultado = resultadoTraidor(datos,a,b);
      const voto = v=>v ? " traicionó" : " cumplió";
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
  function dados() {
    const valores = [], fichas = [uno,dos].map(j => {
      const caja = crear("div","tirador");
      const dado = crear("span","dado","?");
      caja.append(dado,crear("span","",j));
      escena.append(caja);
      return dado;
    });
    function turno(i) {
      opciones([i ? "Lanzar segundo dado" : "Lanzar primer dado",()=> {
        lanzarDado(fichas[i],valor=>{
          valores[i] = valor;
          if (!i) { ayuda.textContent = "Turno de "+dos; turno(1); }
          else if (valores[0]===valor) {
            ayuda.textContent = "¡Empate! Repetid la tirada.";
            opciones(["Repetir",preparar]);
          } else {
            const perdedor=valores[0]<valor ? uno : dos;
            terminar(perdedor+" recibe "+penalizacion+".",valores.join(" contra "),{perdedor});
          }
        });
      }]);
    }
    function preparar() {
      fichas.forEach(f=>{ f.textContent="?"; f.removeAttribute("aria-label"); });
      ayuda.textContent = "Turno de "+uno;
      turno(0);
    }
    preparar();
  }
  function naipes() {
    const mazo = [];
    function robar() {
      if (!mazo.length) for (let i=0;i<52;i++) mazo.push(i);
      const n = mazo.splice(azar(mazo.length),1)[0];
      const valor = n%13+1, palo = "♠♥♦♣"[Math.floor(n/13)];
      const nombre = ({1:"A",11:"J",12:"Q",13:"K"}[valor] || valor) + palo;
      const ficha = crear("div","naipe",nombre);
      ficha.classList.toggle("roja",palo==="♥" || palo==="♦");
      return {valor,ficha};
    }
    let bote = 1, actual = robar();
    escena.append(actual.ficha);
    function importe() {
      return formatoCastigo(datos.tipo_castigo,bote);
    }
    function mostrarBote() {
      escribirDestacados(ayuda,"En juego: " + importe() + " · Tope " + datos.limiteBote + " · A = 1 · K = 13");
    }
    mostrarBote();
    function elegir(mayor) {
      const anterior = actual;
      actual = robar();
      anterior.ficha.classList.add("previa");
      escena.replaceChildren(anterior.ficha,crear("span","flecha",mayor?"↑":"↓"),actual.ficha);
      animar(actual.ficha,[{transform:"rotateY(90deg)"},{transform:"rotateY(0deg)"}],280,()=>{
        if (actual.valor === anterior.valor) {
          texto.textContent = "Empate. Repites tú. ¿Mayor o menor?";
        } else if ((actual.valor > anterior.valor) === mayor) {
          bote = Math.min(datos.limiteBote,bote+1);
          mostrarBote();
          texto.textContent = "Siguiente del círculo, ¿mayor o menor?";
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
  const modos = {bomba:partidaBomba,ruleta,dados,moneda,naipes,mision,
    dadoSolo:numeroMaldito,dadoGrupo:numeroMaldito,sacrificio,traidor};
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
    liberarAudio();
  }
  return {
    get activo() { return !terminado; },
    pausar(valor) { pausado=valor; },
    detener,
    cerrar() {
      detener();
      for (const a of panel.getAnimations({subtree:true})) a.cancel();
      panel.replaceChildren();
      panel.hidden = true;
    }
  };
}
