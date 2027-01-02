import { msg } from "../../locales/index.js";
import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";
import { juegoDados } from "./casino.js";
import { lanzamientos, simularDado } from "./fisicaDado.js";
import {
  alCambiarTamano, contrario, crearVisor, giro, lanzarPiezas, lugarEnPartida, matriz, montarLanzamiento,
  por, quizasSuspense, sitioVisible, suave
} from "./visor3d.js";

// Dado de Casino en tres dimensiones, dibujado con WebGL y sin librerías.
// Medio lado = 1 y esquinas redondeadas de radio .3. La mesa está en y = 0.
const radio=.3, interior=1-radio;
const guinada=-27*Math.PI/180;

// Giro que deja cada valor arriba. Las caras opuestas suman siete.
const arriba=[,[0,0,0,1],giro(1,0,0,-Math.PI/2),giro(0,0,1,Math.PI/2),giro(0,0,1,-Math.PI/2),giro(1,0,0,Math.PI/2),giro(1,0,0,Math.PI)];
// Dirección de cada cara en el dado.
const caras=[,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const signos=[-interior,interior];
// Crema liso, con los puntos en la tinta de la app y la f. de la marca en lugar del uno.
const dado={
  puntos:signos.flatMap(x=>signos.flatMap(y=>signos.map(z=>[x,y,z]))),borde:radio*1.05,
  foco:3.35,mira:[-.25,1.05,-.1],baja:.26,elevacion:50*Math.PI/180,
  forma:`
float caja(vec3 p){vec3 q=abs(p)-${interior.toFixed(2)};return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-${radio.toFixed(2)};}
vec3 normal(vec3 p){vec3 q=max(abs(p)-${interior.toFixed(2)},0.);return normalize(q*sign(p)+1e-5);}
float punto(vec2 u,vec2 c){return length(u-c);}
// Distancia al punto más próximo y su centro, según el valor de la cara.
vec3 puntos(vec2 u,float v){
  vec3 m=vec3(9.,0.,0.);vec2 s=vec2(.46);
  vec2 k=vec2(u.x<0.?-s.x:s.x,u.y<0.?-s.y:s.y);
  float par=k.x*k.y;
  if(v>3.5||(v<3.5&&par>0.))m=vec3(punto(u,k),k);
  if(v>5.5){vec2 c=vec2(k.x,0.);float d=punto(u,c);if(d<m.x)m=vec3(d,c);}
  if(v==3.||v==5.){float d=length(u);if(d<m.x)m=vec3(d,0.,0.);}
  return m;
}
// Colores planos, como el resto de la app: un tono por cara y los puntos en tinta.
vec3 color(vec3 p){
  vec3 n=normal(p),a=abs(p),N=giro*n;vec2 u;float v;
  if(a.y>a.x&&a.y>a.z){v=p.y>0.?1.:6.;u=vec2(p.x,-p.z);}
  else if(a.z>a.x){v=p.z>0.?2.:5.;u=p.xy;}
  else{v=p.x>0.?3.:4.;u=p.zy;}
  float luz=dot(N,vec3(-.30,.90,.32));
  vec3 base=mix(vec3(.78,.72,.65),vec3(1.,.98,.94),smoothstep(-.35,.80,luz));
  float marca=v==1.?smoothstep(.2,.8,texture2D(sello,u/1.5+.5).r):smoothstep(.195,.175,puntos(u,v).x);
  return mix(base,vec3(.09,.082,.145),marca);
}`,
  sello:[128,128],
  sellar(tinta) {
    tinta.font='italic 900 75px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
    tinta.letterSpacing="-4px";
    tinta.fillText("f.",63,90);
  }
};

export function dadoQuieto(valor) {
  const q=por(giro(0,1,0,guinada),arriba[valor]);
  return {valor,q,matriz:matriz(q),centro:[0,1,0]};
}

// `limites` dice hasta dónde puede llegar el dado en el lienzo hacia la izquierda, la derecha,
// arriba y abajo; `desde`, cómo está antes de lanzarlo; `baja`, dónde descansa en el lienzo.
export function prepararLanzamiento(valor,final,cual,limites=[1,1,1,1],desde=dadoQuieto(1),baja) {
  // Los lanzamientos salen con el uno arriba. Si el dado muestra otro valor, se usa el que
  // termina en la cara equivalente, girado para que arranque justo como estaba.
  const muda=arriba[desde.valor], m=matriz(muda), cara=caras[valor];
  const destino=[0,1,2].map(n=>Math.round(m[n]*cara[0]+m[3+n]*cara[1]+m[6+n]*cara[2]));
  const equivale=caras.findIndex(c=>c?.every((n,i)=>n===destino[i]));
  const vuelta=por(por(desde.q,contrario(muda)),giro(0,1,0,-guinada)), v=matriz(vuelta);
  const cuadros=simularDado(lanzamientos[final][equivale-1][cual]).map(c=>({
    ...c,q:por(por(vuelta,c.q),muda),p:[0,1,2].map(n=>v[n]*c.p[0]+v[3+n]*c.p[1]+v[6+n]*c.p[2])
  })), fin=cuadros.at(-1);
  // Mientras vuela, corrige poco a poco lo que se aparta para acabar en su sitio.
  const bote=Math.max(1,cuadros.findIndex(({golpe},n)=>golpe>2 && n>25));
  // En el final de suspense el tiempo se frena mientras el dado duda sobre un canto.
  const duda=cuadros.map(({q,giro:g},n)=>{
    if (final!=="suspense" || n<bote) return 0;
    const m=matriz(q), llano=Math.max(Math.abs(m[1]),Math.abs(m[4]),Math.abs(m[7]));
    return suave((.86-llano)/.12)*suave((3.4-g)/2);
  });
  const ancho=9, tension=duda.map((_,n)=>{
    let suma=0;
    for (let k=-ancho;k<=ancho;k++) suma+=duda[Math.max(0,Math.min(duda.length-1,n+k))];
    return suma/(2*ancho+1);
  });
  const lugar=n=>{
    const {p}=cuadros[n], parte=Math.min(1,n/bote);
    return [p[0]-fin.p[0]*parte,p[1],p[2]-fin.p[2]*parte];
  };
  let previo=-9;
  const tirada=montarLanzamiento(cuadros.map(({q,golpe},n)=>{
    const suena=golpe>1.4 && n>25 && n-previo>8;
    if (suena) previo=n;
    return {q,p:lugar(n),tension:tension[n],golpe:suena ? Math.min(1,golpe/11) : 0};
  }),dado,limites,baja);
  return {...tirada,en:t=>({valor,...tirada.en(t)})};
}

function golpeDado({tono,ruido},vibrar) {
  return fuerza=>{
    tono(240+90*fuerza,90,.09,.55*fuerza,"triangle");
    ruido("bandpass",2600,900,.05,.8*fuerza);
    vibrar(Math.round(8+26*fuerza));
  };
}

// Duelo: la carta de siempre, con dos dados que se lanzan uno detrás de otro.
export function dadosDuelo(ctx) {
  const {estado,uno,dos,escena,azar,ayuda,botones,opciones,terminar,penalizacion,vida,reducido,vibrar} = ctx;
  let visor=null;
  try { visor=crearVisor(dado); } catch { /* Sin WebGL se usan los dados sencillos. */ }
  if (!visor) return juegoDados(ctx);
  estado.simultaneo=true;
  const sonido=crearSonido(ctx), descanso=.4;
  const mesas=[uno,dos].map(nombre=>{
    const caja=crear("div","tirador"), hueco=crear("div","dadoDuelo"), lienzo=crear("canvas","lienzoPieza");
    hueco.setAttribute("aria-hidden","true");
    hueco.append(lienzo);
    caja.append(crear("span","nombreDado",nombre),hueco);
    escena.append(caja);
    const mesa={caja,hueco,lienzo,actual:dadoQuieto(1),mostrar(nuevo) {
      mesa.actual=nuevo;
      visor.dibujar(nuevo,lienzo,descanso);
    }};
    alCambiarTamano(hueco,()=>mesa.mostrar(mesa.actual));
    return mesa;
  });
  // Cada dado se queda en su mitad y no tapa el enunciado.
  function preparar(mesa,i,valor) {
    const medio=mesa.lienzo.clientWidth/2, [x,y]=lugarEnPartida(mesa.lienzo);
    const [otroX]=lugarEnPartida(mesas[1-i].lienzo), [,arribaY]=lugarEnPartida(mesa.caja);
    const mitad=Math.min(.98,Math.abs(otroX-x)/2/medio), alto=Math.min(.98,(y+medio-arribaY)/medio);
    const limites=i ? [mitad,.98,alto,.98] : [.98,mitad,alto,.98];
    const final=i ? quizasSuspense() : "normal";
    // De los cuatro lanzamientos sale uno de los dos que mejor caben.
    const tiros=lanzamientos[final][valor-1].map((_,cual)=>prepararLanzamiento(valor,final,cual,limites,mesa.actual,descanso))
      .sort((a,b)=>b.holgura-a.holgura);
    return {tirada:tiros[Math.floor(Math.random()*2)],retraso:i*.75,mostrar:mesa.mostrar};
  }
  function tirar() {
    const valores=mesas.map(()=>azar(6)+1);
    ayuda.textContent="";
    for (const b of botones.children) b.disabled=true;
    function revelar() {
      const [a,b]=valores;
      mesas.forEach((mesa,i)=>{
        if (vida.reproduciendo || reducido) mesa.mostrar(dadoQuieto(valores[i]));
        mesa.hueco.setAttribute("aria-hidden","false");
        mesa.hueco.setAttribute("role","img");
        mesa.hueco.setAttribute("aria-label",msg.dadoDe+valores[i]+msg.puntos);
      });
      if (a===b) {
        ayuda.textContent=msg.empateA+a+"!";
        opciones([msg.repetirTirada,tirar]);
        return;
      }
      const ganador=a>b?uno:dos, perdedor=a>b?dos:uno;
      mesas[a>b?0:1].caja.classList.add("ganador");
      mesas[a>b?1:0].caja.classList.add("perdedor");
      terminar(msg.gana+ganador+"!",perdedor+msg.recibe+penalizacion+".",{perdedor});
    }
    if (vida.reproduciendo) return revelar();
    for (const {hueco} of mesas) hueco.setAttribute("aria-hidden","true");
    try { sonido.prepararAudio(); } catch { /* Los dados ruedan también sin sonido. */ }
    if (reducido) return setTimeout(()=>{ if (!vida.cerrado) revelar(); },500);
    lanzarPiezas(ctx,sonido,golpeDado(sonido,vibrar),mesas.map((mesa,i)=>preparar(mesa,i,valores[i])),revelar);
  }
  opciones([msg.lanzarDados,tirar]);
}

export function dadoGrupo(ctx) {
  const {escena,panel,texto,azar,opciones,botones,terminar,vida,reducido,vibrar,ajustarPanel} = ctx;
  let visor=null;
  try { visor=crearVisor(dado); } catch { /* Sin WebGL se usa el dado sencillo. */ }
  if (!visor) return juegoDados(ctx);
  const sonido=crearSonido(ctx);
  const mesa=crear("div","mesaDado");
  let actual=dadoQuieto(1);
  const pintar=()=>visor.dibujar(actual);
  mesa.append(visor.lienzo);
  escena.append(mesa);
  panel.classList.add("casinoDado");
  visor.lienzo.setAttribute("aria-hidden","true");
  alCambiarTamano(mesa,pintar);

  function tirar() {
    const valor=azar(6)+1;
    // El botón deja su hueco para que el texto no se mueva en toda la carta.
    const hueco=botones.firstElementChild;
    hueco.disabled=true;
    hueco.style.visibility="hidden";
    function revelar() {
      const enunciado=[...texto.childNodes];
      if (vida.reproduciendo || reducido) actual=dadoQuieto(valor);
      pintar();
      terminar("");
      texto.replaceChildren(...enunciado);
      botones.append(hueco);
      const salida=crear("p","salidaDado",msg.haSalidoEl);
      salida.append(crear("b","",String(valor)));
      mesa.append(salida);
      ajustarPanel();
    }
    if (vida.reproduciendo) return revelar();
    try { sonido.prepararAudio(); } catch { /* El dado rueda también sin sonido. */ }
    if (reducido) return setTimeout(()=>{ if (!vida.cerrado) revelar(); },500);
    // Una de cada tres tiradas acaba en suspense. El número ya está sorteado: el final no influye.
    const final=quizasSuspense(), cual=Math.floor(Math.random()*lanzamientos[final][valor-1].length);
    const tirada=prepararLanzamiento(valor,final,cual,sitioVisible(visor.lienzo));
    lanzarPiezas(ctx,sonido,golpeDado(sonido,vibrar),[{tirada,mostrar(estado) { actual=estado; pintar(); }}],revelar);
  }
  opciones([msg.lanzarDado,tirar]);
}
