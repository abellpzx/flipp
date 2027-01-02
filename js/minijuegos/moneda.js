import { msg } from "../../locales/index.js";
import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";
import { monedaSencilla, resolverMoneda } from "./casino.js";
import {
  alCambiarTamano, crearVisor, giro, lanzarPiezas, matriz, montarLanzamiento, por, quizasSuspense, sitioVisible, suave
} from "./visor3d.js";

// Moneda de Casino con el estilo de los dibujos de la portada: contorno en tinta, colores
// vivos, sombra de corte duro y brillo blanco. La cara es morada, con la f. del logo, y la
// cruz, lima. Radio 1, medio grosor .19 y la mesa en y = 0.
const grosor=.19, bisel=.03, filo=.04, PI=Math.PI, tinta="#1b1629";
const morado={aro:"#b79bff",aroSombra:"#9676fb",fondo:"#9a7aff",fondoSombra:"#7a58ea"};
const lima={aro:"#dcff6e",aroSombra:"#b9ea3c",fondo:"#c8f548",fondoSombra:"#a3d52b"};

// Dibuja un lado en un círculo de radio 70: el aro, el fondo hundido, el brillo y su figura.
function pintarLado(c,{aro,aroSombra,fondo,fondoSombra},figura) {
  const circulo=(r,relleno)=>{
    c.beginPath();
    c.arc(0,0,r,0,2*PI);
    c.fillStyle=relleno;
    c.fill();
  };
  const dentro=(r,color,trazo)=>{
    c.save();
    c.beginPath();
    c.arc(0,0,r,0,2*PI);
    c.clip();
    c.fillStyle=color;
    c.fill(new Path2D(trazo));
    c.restore();
  };
  c.lineCap=c.lineJoin="round";
  circulo(74,tinta);
  circulo(67.5,aro);
  dentro(67.5,aroSombra,"M80 -34C74 34 30 74 -44 66L-40 90H90V-34Z");
  circulo(56,tinta);
  circulo(52,fondo);
  dentro(52,fondoSombra,"M-60 34L60 -34V70H-60Z");
  dentro(52,"#1b162929","M-56 24A56 56 0 0 1 34 -46A58 58 0 0 0 -56 24Z");
  c.strokeStyle="#fff";
  c.lineWidth=5;
  c.stroke(new Path2D("M-61.5 -7A62 62 0 0 1 -30 -54M-19 -59L-16 -60"));
  // La figura lleva un contorno grueso y una sombra desplazada, como la F de la portada.
  for (const [x,y] of [[4,5],[2,2.5],[0,0]]) {
    c.save();
    c.translate(x,y);
    figura(tinta,tinta,10);
    c.restore();
  }
  figura("#fff","#d0fa54",0);
}

const vueltaEntera=Array.from({length:16},(_,i)=>i*PI/8);
const pieza={
  puntos:vueltaEntera.flatMap(a=>[-1,1].map(l=>[Math.cos(a)*(1-bisel),l*(grosor-bisel),Math.sin(a)*(1-bisel)])),borde:bisel+filo,
  foco:3.28,mira:[0,grosor,0],baja:.5,elevacion:57*PI/180,filo,radio:1.12,nitidez:1450,
  forma:`
float caja(vec3 p){vec2 d=vec2(length(p.xz)-${(1-bisel).toFixed(2)},abs(p.y)-${(grosor-bisel).toFixed(2)});return length(max(d,0.))+min(max(d.x,d.y),0.)-${bisel.toFixed(2)};}
vec3 color(vec3 p){
  float r=length(p.xz),arriba=step(0.,p.y),plano=step(${(grosor-.012).toFixed(3)},abs(p.y));
  vec3 n=mix(vec3(p.x/r,0.,p.z/r),vec3(0.,sign(p.y),0.),plano);
  float luz=mix(.74,1.,smoothstep(-.55,.35,dot(giro*n,vec3(-.30,.90,.32))));
  vec2 u=vec2(p.x,mix(p.z,-p.z,arriba))*.5+.5;
  vec3 dibujo=texture2D(sello,vec2((clamp(u.x,.004,.996)+1.-arriba)*.5,u.y)).rgb;
  // El canto toma el color del lado que se ve y cambia de uno a otro al ponerse de canto.
  float mirada=dot(giro*vec3(0.,1.,0.),vec3(0.,${Math.sin(57*PI/180).toFixed(4)},${Math.cos(57*PI/180).toFixed(4)}));
  float morado=smoothstep(-.012,.012,p.y+${(grosor+.02).toFixed(2)}*clamp(mirada*5.,-1.,1.));
  float sombra=smoothstep(.19,.21,(giro*p).x);
  vec3 canto=mix(mix(vec3(.663,.863,.200),vec3(.518,.710,.110),sombra),mix(vec3(.498,.361,.941),vec3(.373,.247,.812),sombra),morado);
  float raya=abs(fract(atan(p.z,p.x)*${(34/(2*PI)).toFixed(4)})-.5)*2.;
  float marca=max(smoothstep(.72,.78,raya),smoothstep(${(grosor-.045).toFixed(3)},${(grosor-.035).toFixed(3)},abs(p.y)));
  canto=mix(canto,vec3(.106,.086,.161),marca);
  return mix(canto,dibujo,plano)*luz;
}`,
  sello:[1024,512],
  sellar(c) {
    const lado=(x,colores,figura)=>{
      c.save();
      c.translate(x,256);
      c.scale(256/70,256/70);
      pintarLado(c,colores,figura);
      c.restore();
    };
    c.textAlign="left";
    c.font='italic 900 74px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
    const ancho=c.measureText("f").width, punto=7.6, inicio=-(ancho+2*punto)/2-1;
    lado(256,morado,(letra,remate,borde)=>{
      c.fillStyle=letra;
      c.strokeStyle=tinta;
      c.lineWidth=borde;
      if (borde) c.strokeText("f",inicio,19);
      c.fillText("f",inicio,19);
      c.fillStyle=remate;
      c.beginPath();
      c.arc(inicio+ancho+punto,19-punto,punto,0,2*PI);
      if (borde) c.stroke();
      c.fill();
    });
    lado(768,lima,(trazo,_,borde)=>{
      c.strokeStyle=trazo;
      c.lineWidth=16+borde;
      c.stroke(new Path2D("M-21 -21L21 21M21 -21L-21 21"));
    });
  }
};

const apoyo=angulo=>Math.abs(Math.sin(angulo))+grosor*Math.abs(Math.cos(angulo));
export function monedaQuieta(lado) {
  const q=lado===msg.cara ? [0,0,0,1] : [1,0,0,0];
  return {q,matriz:matriz(q),centro:[0,grosor,0]};
}

// La moneda sale disparada hacia arriba, sube y baja como una de verdad y bota sobre el tapete.
// En el final normal da media vuelta más en el bote y se asienta temblando. En el de suspense cae
// de canto, gira como una peonza hasta pararse de perfil y se balancea entre los dos lados antes
// de tumbarse. El vuelo es igual en los dos, para que no se note cuál toca. `cual` (de 0 a 3)
// cambia las vueltas, la dirección y los amagos.
function componer(sale,final,cual,alto) {
  const paso=1/120, cuadros=[], sentido=cual<2 ? 1 : -1;
  // Ángulo final: con un número par de medias vueltas queda la cara arriba.
  const meta=((sale===msg.cara ? 8 : 9)+(cual%2 ? 2 : 0))*PI, canto=meta-PI/2;
  let angulo=0, rumbo=0, propio=0, x=0, z=0, vuelo=0;
  // rumbo es hacia dónde se inclina; al rodar sobre su borde, la moneda gira al revés.
  function anotar(nuevo,altura,rapidez=0,tension=0) {
    angulo=nuevo;
    rumbo+=rapidez*paso;
    propio+=rapidez*Math.cos(angulo)*paso;
    cuadros.push({
      q:por(por(giro(0,1,0,rumbo),giro(1,0,0,angulo)),giro(0,1,0,-propio)),
      p:[x,Math.max(altura,apoyo(angulo)),z],golpe:0,tension
    });
  }
  const golpear=fuerza=>{ cuadros.at(-1).golpe=fuerza; };
  const pasos=(segundos,hacer)=>{
    const n=Math.round(segundos/paso);
    for (let i=1;i<=n;i++) hacer(i/n);
  };
  function volar(segundos,hasta,subida,lado=0,rapidez=()=>0) {
    const desde=angulo, x0=x, y0=apoyo(desde), y1=apoyo(hasta);
    pasos(segundos,s=>{
      x=x0+(lado-x0)*s;
      anotar(desde+(hasta-desde)*s,y0+(y1-y0)*s+4*subida*s*(1-s),rapidez(s));
    });
  }
  // Se tumba rodando sobre el borde, cada vez más rápido y con menos ángulo.
  function asentar(segundos,rapidez) {
    const inclinada=angulo-meta;
    let vuelta=0;
    pasos(segundos,s=>{
      const ritmo=(rapidez+(34-rapidez)*s*s)*suave(s*8);
      vuelta+=ritmo*paso;
      anotar(meta+inclinada*(1-s)**1.15,0,sentido*ritmo);
      if (vuelta>PI && s<.97) {
        vuelta-=PI;
        golpear(.1+.3*(1-s));
      }
    });
  }

  anotar(0,grosor);
  // Coge impulso y sale con un tintineo.
  pasos(.15,s=>anotar(-.3*suave(s),0));
  golpear(.45);
  if (final!=="suspense") {
    volar(1.12,meta-PI-.5,alto,.3*sentido);
    vuelo=cuadros.length;
    golpear(1);
    volar(.46,meta-.34,.62,.05*sentido);
    golpear(.7);
    volar(.2,meta+.24,.1);
    golpear(.45);
    asentar(.72,11);
  } else {
    volar(1.12,canto-.2,alto,.3*sentido);
    vuelo=cuadros.length;
    golpear(1);
    // Al botar empieza a girar sobre sí misma. Frena justo al quedar de perfil.
    const bote=.3, gira=1.2, caida=1.1, recorrido=(cual%2 ? 6.5 : 5.5)*PI;
    const tope=recorrido/(bote/2+gira/(caida+1));
    // De pie es más alta: se acerca un poco para no tapar el enunciado.
    volar(bote,canto,.3,0,s=>{ z=.36*suave(s); return sentido*tope*s; });
    golpear(.6);
    let vuelta=0;
    pasos(gira,s=>{
      const ritmo=tope*(1-s)**caida;
      vuelta+=ritmo*paso;
      anotar(canto+.045*Math.sin(s*26)*s*(1-s)*2,0,sentido*ritmo,.8*suave((s-.6)/.4));
      if (vuelta>PI) {
        vuelta-=PI;
        golpear(.12);
      }
    });
    // Amaga hacia un lado, hacia el otro y se decide. El último amago no delata el resultado.
    const amagos=[[.34,-.5],[-.36,.46],[-.5,.28],[.5,-.26]][cual];
    for (const amago of amagos) {
      const desde=angulo, hasta=canto+amago;
      pasos(.13+.29*Math.abs(hasta-desde),s=>anotar(desde+(hasta-desde)*suave(s),0,0,1));
    }
    const desde=angulo;
    pasos(.07,()=>anotar(desde,0,0,1));
    pasos(.5,s=>{ z=.36*(1-suave(s)); anotar(desde+(meta-desde)*s**2.2,0,0,1-suave(s/.65)); });
    golpear(1);
    volar(.17,meta+.2,.09);
    golpear(.5);
    asentar(.55,14);
  }
  // Durante el vuelo gira lo justo sobre su eje para que el dibujo acabe derecho.
  const [ejeX,,ejeZ]=matriz(cuadros.at(-1).q), torcida=Math.atan2(ejeZ,ejeX)*(sale===msg.cara ? 1 : -1);
  cuadros.forEach((c,n)=>{ c.q=por(c.q,giro(0,1,0,torcida*suave(n/vuelo))); });
  return cuadros;
}

// Sube todo lo que deja la pantalla, sin que la cámara tenga que alejarse.
export function prepararMoneda(sale,final,cual,limites) {
  for (let alto=3.2;;alto-=.2) {
    const tirada=montarLanzamiento(componer(sale,final,cual,alto),pieza,limites);
    if (tirada.holgura>=.97 || alto<1.2) return tirada;
  }
}

export function moneda(ctx) {
  const {escena,azar,ayuda,uno,ajustarPanel,botones,reducido,opciones,vida,vibrar} = ctx;
  let visor=null;
  try { visor=crearVisor(pieza); } catch { /* Sin WebGL se usa la moneda sencilla. */ }
  if (!visor) return monedaSencilla(ctx);
  const sonido=crearSonido(ctx), hueco=crear("div","moneda");
  let actual=monedaQuieta(msg.cara);
  const pintar=()=>visor.dibujar(actual);
  visor.lienzo.setAttribute("aria-hidden","true");
  hueco.append(visor.lienzo);
  escena.append(hueco);
  alCambiarTamano(hueco,pintar);

  // Un tintineo metálico, más corto y suave cuanto más flojo es el golpe.
  function golpe(fuerza) {
    sonido.tono(2610,2540,.06+.3*fuerza,.16*fuerza+.02,"sine");
    sonido.tono(1860,1820,.05+.22*fuerza,.14*fuerza+.02,"sine");
    if (fuerza>.5) {
      sonido.tono(300,120,.07,.3*fuerza,"triangle");
      vibrar(Math.round(24*fuerza));
    }
  }
  function lanzar(apuesta) {
    const sale=azar(2) ? msg.cara : msg.cruz;
    ayuda.textContent=uno+msg.haElegido+apuesta.toLowerCase()+".";
    ajustarPanel();
    for (const b of botones.children) b.disabled=true;
    function revelar() {
      if (vida.reproduciendo || reducido) actual=monedaQuieta(sale);
      pintar();
      resolverMoneda(ctx,hueco,sale,apuesta);
    }
    if (vida.reproduciendo) return revelar();
    try { sonido.prepararAudio(); } catch { /* La moneda vuela también sin sonido. */ }
    if (reducido) return setTimeout(()=>{ if (!vida.cerrado) revelar(); },500);
    // El lado ya está sorteado: el final solo cambia cómo se llega a él.
    const tirada=prepararMoneda(sale,quizasSuspense(),Math.floor(Math.random()*4),sitioVisible(visor.lienzo));
    lanzarPiezas(ctx,sonido,golpe,[{tirada,mostrar(estado) { actual=estado; pintar(); }}],revelar);
  }
  opciones([msg.cara,()=>lanzar(msg.cara)],[msg.cruz,()=>lanzar(msg.cruz)]);
}
