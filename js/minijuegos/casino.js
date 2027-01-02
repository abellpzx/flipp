import { msg } from "../../locales/index.js";
import { preferenciasGenerales } from "../almacenamiento/generales.js";
import { crear } from "../comun/interfaz.js";
import { formatoCastigo } from "../motor/castigos.js";

export function efectoCasino({vida,vibrar,juego,liberarAudio},final=false) {
  if (vida.reproduciendo) return;
  if (final) vibrar(35);
  if (!preferenciasGenerales.sonido) return;
  try {
    const Contexto=window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    vida.audio ??= new Contexto();
    if (vida.audio.state!=="running") vida.audio.resume().catch(()=>{});
    const metal=juego==="moneda";
    const jugandoDados=juego==="dados" || juego==="dadoGrupo";
    const notas=jugandoDados ? (final?[780,415,270]:[360,540]) : metal ? (final?[1250,1960]:[1860,2610]) : [520,320];
    notas.forEach((hz,i)=>{
      const t=vida.audio.currentTime+i*(metal ? .045 : .025);
      const osc=vida.audio.createOscillator(), gain=vida.audio.createGain();
      const fin=t+(metal ? .32 : .08);
      osc.type=metal?"sine":"triangle";
      osc.frequency.setValueAtTime(hz,t);
      if (!metal) osc.frequency.exponentialRampToValueAtTime(120,fin);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(.12,t+.004);
      gain.gain.exponentialRampToValueAtTime(.001,fin);
      osc.connect(gain).connect(vida.audio.destination);
      osc.start(t);
      osc.stop(fin);
    });
  } catch { liberarAudio(); }
}

// El enunciado no cambia en toda la carta: el resultado sale debajo de la moneda.
export function resolverMoneda({texto,uno,ajustarPanel,terminar,penalizacion},hueco,sale,apuesta) {
  const enunciado=[...texto.childNodes];
  terminar("",uno+(apuesta===sale ? msg.decideQuienRecibe : msg.recibe)+penalizacion+".",
    {perdedor:apuesta===sale ? null : uno});
  texto.replaceChildren(...enunciado);
  const salida=crear("p","salidaMoneda",msg.haSalido);
  salida.append(crear("b","",sale.toLowerCase()));
  hueco.append(salida);
  ajustarPanel();
}

// Moneda y dados sencillos, para los navegadores sin WebGL.
export function monedaSencilla(ctx) {
  const {escena,azar,ayuda,uno,ajustarPanel,animar,reducido,opciones} = ctx;
  const hueco = crear("div","moneda"), ficha = crear("div","fichaMoneda");
  ficha.setAttribute("aria-hidden","true");
  for (const [simbolo,lado] of [["f.",msg.cara],["✕",msg.cruz]]) {
    const cara=crear("span","ladoMoneda");
    cara.append(crear("b","",simbolo),crear("small","",lado));
    ficha.append(cara);
  }
  hueco.append(ficha);
  escena.append(hueco);
  function lanzar(apuesta) {
    const sale = azar(2) ? msg.cara : msg.cruz;
    const vuelta=sale===msg.cara?1440:1620;
    efectoCasino(ctx);
    ayuda.textContent = uno+msg.haElegido+apuesta.toLowerCase()+".";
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
      efectoCasino(ctx,true);
      resolverMoneda(ctx,hueco,sale,apuesta);
    });
  }
  opciones([msg.cara,()=>lanzar(msg.cara)],[msg.cruz,()=>lanzar(msg.cruz)]);
}

export function juegoDados(ctx) {
  const {juego,estado,uno,dos,escena,azar,ayuda,ajustarPanel,animar,terminar,penalizacion,opciones} = ctx;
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
    ayuda.textContent=duelo?"":msg.sinCambiarDeNumero;
    if (!duelo) ajustarPanel();
    efectoCasino(ctx);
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
        cubo.setAttribute("aria-label",msg.dadoDe+valores[i]+msg.puntos);
        efectoCasino(ctx,true);
        if (--pendientes) return;
        const [a,b]=valores;
        if (!duelo) return terminar(msg.numeroMaldito+a,msg.quienHayaElegidoEl+a+msg.recibe+penalizacion+".");
        if (a===b) {
          ayuda.textContent=msg.empateA+a+"!";
          opciones([msg.repetirTirada,tirar]);
          return;
        }
        const ganador=a>b?uno:dos, perdedor=a>b?dos:uno;
        escena.children[a>b?0:1].classList.add("ganador");
        escena.children[a>b?1:0].classList.add("perdedor");
        terminar(msg.gana+ganador+"!",perdedor+msg.recibe+penalizacion+".",{perdedor});
      },"linear");
    });
  }
  opciones([duelo?msg.lanzarDados:msg.lanzarDado,tirar]);
}

export function naipes(ctx) {
  const {azar,escena,datos,escribirDestacados,ayuda,animar,reducido,texto,terminar,botones,ajustarPanel,opciones} = ctx;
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
    escribirDestacados(ayuda,msg.bote + importe() + msg.de + datos.limiteBote);
    ayuda.append(crear("small","valoresNaipes",msg.a1J11Q12K));
  }
  mostrarBote();
  function elegir(mayor) {
    const anterior = actual;
    actual = robar();
    anterior.ficha.classList.add("previa");
    escena.replaceChildren(anterior.ficha,crear("span","flecha",mayor?"↑":"↓"),actual.ficha);
    efectoCasino(ctx);
    animar(actual.ficha,reducido ? [{opacity:.5},{opacity:1}] : [
      {transform:"translateX(18%) rotateZ(6deg) rotateY(180deg)"},
      {transform:"translateX(0) rotateZ(0deg) rotateY(180deg)",offset:.32},
      {transform:"translateX(0) rotateZ(0deg) rotateY(90deg) scale(1.08)",offset:.66},
      {transform:"translateX(0) rotateZ(0deg) rotateY(0deg) scale(1)"}
    ],680,()=>{
      efectoCasino(ctx,true);
      if (actual.valor === anterior.valor) {
        texto.textContent = msg.empateRepitesTuMayorOMenor;
      } else if ((actual.valor > anterior.valor) === mayor) {
        bote = Math.min(datos.limiteBote,bote+1);
        mostrarBote();
        texto.textContent = msg.aciertoMayorOMenor;
      } else {
        terminar(msg.hasFallado,msg.recibes + importe() + ".");
        return;
      }
      botones.querySelectorAll("button").forEach(b => b.disabled = false);
      ajustarPanel();
    });
  }
  opciones([msg.mayor,()=>elegir(true)],[msg.menor,()=>elegir(false)]);
}
