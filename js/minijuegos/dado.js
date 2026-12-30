import { crear } from "../comun/interfaz.js";
import { crearSonido } from "./sonido.js";
import { juegoDados } from "./casino.js";
import { lanzamientos, simularDado } from "./fisicaDado.js";

// Dado de Casino en tres dimensiones, dibujado con WebGL y sin librerías.
// Medio lado = 1 y esquinas redondeadas de radio .3. La mesa está en y = 0.
const radio=.3, interior=1-radio, rad=Math.PI/180;
const guinada=-27*rad;

// Cuaterniones [x,y,z,w].
const giro=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)];
const por=([a,b,c,d],[e,f,g,h])=>[d*e+a*h+b*g-c*f,d*f-a*g+b*h+c*e,d*g+a*f-b*e+c*h,d*h-a*e-b*f-c*g];
function matriz([x,y,z,w]) {
  return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)];
}
function mezclar(a,b,t) {
  const signo=a.reduce((s,n,i)=>s+n*b[i],0)<0 ? -1 : 1;
  const q=a.map((n,i)=>n+(signo*b[i]-n)*t), l=Math.hypot(...q);
  return q.map(n=>n/l);
}
// Giro que deja cada valor arriba. Las caras opuestas suman siete.
const arriba=[,[0,0,0,1],giro(1,0,0,-Math.PI/2),giro(0,0,1,Math.PI/2),giro(0,0,1,-Math.PI/2),giro(1,0,0,Math.PI/2),giro(1,0,0,Math.PI)];
const suave=t=>{ t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };

export function dadoQuieto(valor) {
  const q=por(giro(0,1,0,guinada),arriba[valor]);
  return {valor,q,matriz:matriz(q),centro:[0,1,0]};
}
const contrario=([x,y,z,w])=>[-x,-y,-z,w];
// Dirección de cada cara en el dado. Las caras opuestas suman siete.
const caras=[,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];

// Cámara desde arriba, para que el resultado sea la cara que más se ve.
const elevacion=50*rad, foco=3.35, distancia=12, mira=[-.25,1.05,-.1], bajada=.26;

// Lo que ocupa el dado en el lienzo (de -1 a 1) con el zoom a uno: [izquierda, derecha, arriba, abajo].
function silueta(m,centro) {
  const seno=Math.sin(elevacion), coseno=Math.cos(elevacion);
  let izquierda=0, derecha=0, alto=0, bajo=0;
  for (const i of [-interior,interior]) for (const j of [-interior,interior]) for (const k of [-interior,interior]) {
    const [x,y,z]=[0,1,2].map(n=>m[n]*i+m[3+n]*j+m[6+n]*k+centro[n]-mira[n]);
    const escala=foco/(distancia-y*seno-z*coseno), borde=radio*1.05;
    izquierda=Math.max(izquierda,(borde-x)*escala);
    derecha=Math.max(derecha,(x+borde)*escala);
    alto=Math.max(alto,(y*coseno-z*seno+borde)*escala);
    bajo=Math.max(bajo,(z*seno-y*coseno+borde)*escala);
  }
  return [izquierda,derecha,alto,bajo];
}

// `limites` dice hasta dónde puede llegar el dado en el lienzo hacia la izquierda, la derecha,
// arriba y abajo; `desde`, cómo está antes de lanzarlo; `baja`, dónde descansa en el lienzo.
export function prepararLanzamiento(valor,final,cual,limites=[1,1,1,1],desde=dadoQuieto(1),baja=bajada) {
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
  const tiempos=[0];
  for (let n=1;n<cuadros.length;n++) tiempos.push(tiempos[n-1]+(1+.8*tension[n])/120);
  const lugar=n=>{
    const {p}=cuadros[n], parte=Math.min(1,n/bote);
    return [p[0]-fin.p[0]*parte,p[1],p[2]-fin.p[2]*parte];
  };
  // La cámara se aleja lo justo en los botes altos para que el dado no se corte nunca.
  const topes=[limites[0],limites[1],limites[2]+baja,(limites[3]??1)-baja], cabe=cuadros.map(({q},n)=>{
    const ocupa=silueta(matriz(q),lugar(n));
    return Math.min(1+.1*tension[n],...ocupa.map((o,i)=>topes[i]/o));
  });
  const margen=20, vecinos=(lista,n,junta)=>junta(lista.slice(Math.max(0,n-margen),n+margen+1));
  const minimos=cabe.map((_,n)=>vecinos(cabe,n,l=>Math.min(...l)));
  const zoom=minimos.map((_,n)=>vecinos(minimos,n,l=>l.reduce((a,b)=>a+b)/l.length));
  const golpes=[];
  cuadros.forEach(({golpe},n)=>{
    if (golpe>1.4 && n>25 && (!golpes.length || tiempos[n]-golpes.at(-1)[0]>.07)) golpes.push([tiempos[n],Math.min(1,golpe/11)]);
  });
  return {
    duracion:tiempos.at(-1), golpes, holgura:Math.min(...cabe),
    en(t) {
      let a=0, b=tiempos.length-1;
      while (b-a>1) {
        const c=(a+b)>>1;
        if (tiempos[c]<=t) a=c;
        else b=c;
      }
      const f=Math.max(0,Math.min(1,(t-tiempos[a])/(tiempos[b]-tiempos[a]))), antes=lugar(a), luego=lugar(b);
      const q=mezclar(cuadros[a].q,cuadros[b].q,f);
      return {
        valor,q,matriz:matriz(q),
        centro:antes.map((n,j)=>n+(luego[j]-n)*f),
        tension:tension[a]+(tension[b]-tension[a])*f,
        zoom:zoom[a]+(zoom[b]-zoom[a])*f
      };
    }
  };
}

const vertice="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const fragmento=`
precision highp float;
uniform vec2 tam;uniform float zoom,baja;uniform mat3 giro;uniform vec3 centro;uniform vec3 claro,sombra;uniform sampler2D sello;
const vec3 L=vec3(-.30,.93,.21);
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
  vec3 base=mix(sombra,claro,smoothstep(-.35,.80,luz));
  float marca=v==1.?smoothstep(.2,.8,texture2D(sello,u/1.5+.5).r):smoothstep(.195,.175,puntos(u,v).x);
  return mix(base,vec3(.09,.082,.145),marca);
}
void main(){
  vec2 s=(gl_FragCoord.xy*2.-tam)/tam.y;
  vec2 e=smoothstep(1.,.9,abs(s));
  // El lienzo sobresale por arriba para los botes; el dado descansa en el centro de su hueco.
  s.y+=baja;
  float el=${elevacion.toFixed(4)},f=${foco}*zoom;
  vec3 mira=vec3(${mira.map(n=>n.toFixed(2))}),ro=mira+vec3(0.,sin(el),cos(el))*${distancia.toFixed(1)};
  vec3 z=normalize(mira-ro),x=vec3(1,0,0),y=cross(x,z);
  vec3 rd=normalize(s.x*x+s.y*y+f*z);
  vec4 o=vec4(0.);
  // Sombra sobre el tapete.
  float tp=-ro.y/rd.y;vec3 q=ro+rd*tp;
  if(length(q-centro)<6.5){
    float sm=1.,t=.02;
    vec3 a=(q-centro)*giro,b=L*giro;
    for(int i=0;i<18;i++){float d=caja(a+b*t);sm=min(sm,14.*d/t);t+=clamp(d,.06,.5);if(sm<.01||t>7.)break;}
    float al=.34*(1.-clamp(sm,0.,1.));
    al*=e.x*e.y;
    o=vec4(vec3(0.,.09,.06)*al,al);
  }
  vec3 a=(ro-centro)*giro,b=rd*giro;
  float h=dot(a,b),dis=dot(a,a)-h*h;
  if(dis<3.6){
    float t=-h-2.,px=2./(tam.y*f),m=9.,tm=t;bool dentro=false;
    for(int i=0;i<56;i++){
      float d=caja(a+b*t),k=d/(t*px);
      if(k<m){m=k;tm=t;}
      if(d<.0015){dentro=true;m=0.;tm=t;break;}
      t+=d;if(t>-h+2.2)break;
    }
    if(m<1.)o=mix(o,vec4(color(a+b*tm),1.),dentro?1.:1.-m);
  }
  gl_FragColor=o;
}`;

// Crema liso; los puntos van en la tinta de la app.
const pintura={claro:[1,.98,.94],sombra:[.78,.72,.65]};
let guardado=null;
function crearLienzo() {
  if (guardado) return guardado;
  const lienzo=crear("canvas","lienzoDado");
  const gl=lienzo.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  if (!gl) return null;
  const programa=gl.createProgram();
  for (const [tipo,codigo] of [[gl.VERTEX_SHADER,vertice],[gl.FRAGMENT_SHADER,fragmento]]) {
    const s=gl.createShader(tipo);
    gl.shaderSource(s,codigo);
    gl.compileShader(s);
    gl.attachShader(programa,s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa,gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(programa,0,"a");
  gl.vertexAttribPointer(gl.getAttribLocation(programa,"a"),2,gl.FLOAT,false,0,0);
  // La f. de la marca hace de uno.
  const sello=crear("canvas"), dos=sello.getContext("2d");
  sello.width=sello.height=128;
  dos.fillStyle="#000";
  dos.fillRect(0,0,128,128);
  dos.fillStyle="#fff";
  dos.font='italic 900 75px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
  dos.letterSpacing="-4px";
  dos.textAlign="center";
  dos.textBaseline="alphabetic";
  dos.fillText("f.",63,90);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sello);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const u=n=>gl.getUniformLocation(programa,n);
  const [tam,giroU,centro,claro,sombra,zoom,bajaU]=["tam","giro","centro","claro","sombra","zoom","baja"].map(u);
  lienzo.addEventListener("webglcontextlost",()=>{ guardado=null; });
  // Con `copia` dibuja el dado en otro lienzo: así varios dados comparten el mismo WebGL.
  guardado={lienzo,dibujar(estado,copia,baja=bajada) {
    const css=(copia ?? lienzo).clientWidth;
    if (!css) return;
    const lado=Math.round(Math.min(css*(window.devicePixelRatio||1),760));
    if (lienzo.width!==lado) lienzo.width=lienzo.height=lado;
    gl.viewport(0,0,lado,lado);
    gl.uniform2f(tam,lado,lado);
    gl.uniform1f(zoom,estado.zoom||1);
    gl.uniform1f(bajaU,baja);
    gl.uniformMatrix3fv(giroU,false,estado.matriz);
    gl.uniform3fv(centro,estado.centro);
    gl.uniform3f(claro,...pintura.claro);
    gl.uniform3f(sombra,...pintura.sombra);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!copia) return;
    if (copia.width!==lado) copia.width=copia.height=lado;
    const dos=copia.getContext("2d");
    dos.clearRect(0,0,lado,lado);
    dos.drawImage(lienzo,0,0);
  }};
  return guardado;
}

// Lugar dentro de la partida, sin contar el giro que lleva cuando el móvil está en vertical.
function lugarEnPartida(nodo) {
  let x=0, y=0;
  for (let n=nodo;n && n.id!=="partida";n=n.offsetParent) {
    x+=n.offsetLeft;
    y+=n.offsetTop;
  }
  return [x,y];
}
const quizasSuspense=()=>Math.random()<1/3 ? "suspense" : "normal";

// Hace rodar uno o varios dados con sus golpes, los latidos del suspense y la vibración.
function rodar({vida,vibrar,liberarAudio},{tono,ruido},dados,alTerminar) {
  const total=Math.max(...dados.map(({tirada,retraso=0})=>tirada.duracion+retraso))+.25;
  let transcurrido=0, previo, anterior=0, latido=0;
  function golpe(fuerza) {
    tono(240+90*fuerza,90,.09,.55*fuerza,"triangle");
    ruido("bandpass",2600,900,.05,.8*fuerza);
    vibrar(Math.round(8+26*fuerza));
  }
  function fotograma(ahora) {
    if (vida.cerrado) return;
    if (!vida.pausado) transcurrido+=Math.min(60,ahora-(previo ?? ahora))/1000;
    previo=ahora;
    let tension=0;
    for (const {tirada,retraso=0,mostrar} of dados) {
      const estado=tirada.en(Math.max(0,transcurrido-retraso));
      tension=Math.max(tension,estado.tension);
      mostrar(estado);
    }
    try {
      for (const {tirada,retraso=0} of dados) for (const [momento,fuerza] of tirada.golpes)
        if (anterior<momento+retraso && transcurrido>=momento+retraso) golpe(fuerza);
      // Un latido mientras el dado duda sobre el canto.
      if (tension>.45 && transcurrido>latido) {
        latido=transcurrido+.42;
        tono(66,44,.13,.8,"sine");
        tono(58,40,.13,.5,"sine",.13);
        vibrar(18);
      }
    } catch { liberarAudio(); }
    anterior=transcurrido;
    if (transcurrido<total) return requestAnimationFrame(fotograma);
    try {
      const {audio}=vida, fin=tono(784,1047,.4,.22,"triangle");
      // Si mientras suena empieza otra tirada, solo se cierra el audio de esta.
      if (fin) fin.onended=()=>vida.audio===audio ? liberarAudio() : audio.close().catch(()=>{});
      else liberarAudio();
    } catch { liberarAudio(); }
    alTerminar();
  }
  requestAnimationFrame(fotograma);
}

// Duelo: la carta de siempre, con dos dados que se lanzan uno detrás de otro.
export function dadosDuelo(ctx) {
  const {estado,uno,dos,escena,azar,ayuda,botones,opciones,terminar,penalizacion,vida,reducido} = ctx;
  let dado=null;
  try { dado=crearLienzo(); } catch { /* Sin WebGL se usan los dados sencillos. */ }
  if (!dado) return juegoDados(ctx);
  estado.simultaneo=true;
  const sonido=crearSonido(ctx), descanso=.4;
  const mesas=[uno,dos].map(nombre=>{
    const caja=crear("div","tirador"), hueco=crear("div","dadoDuelo"), lienzo=crear("canvas","lienzoDado");
    hueco.setAttribute("aria-hidden","true");
    hueco.append(lienzo);
    caja.append(crear("span","nombreDado",nombre),hueco);
    escena.append(caja);
    const mesa={caja,hueco,lienzo,actual:dadoQuieto(1),mostrar(nuevo) {
      mesa.actual=nuevo;
      dado.dibujar(nuevo,lienzo,descanso);
    }};
    new ResizeObserver((_,observador)=>{
      if (!hueco.isConnected) return observador.disconnect();
      mesa.mostrar(mesa.actual);
    }).observe(hueco);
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
        mesa.hueco.setAttribute("aria-label","Dado de "+valores[i]+" puntos");
      });
      if (a===b) {
        ayuda.textContent="¡Empate a "+a+"!";
        opciones(["Repetir tirada",tirar]);
        return;
      }
      const ganador=a>b?uno:dos, perdedor=a>b?dos:uno;
      mesas[a>b?0:1].caja.classList.add("ganador");
      mesas[a>b?1:0].caja.classList.add("perdedor");
      terminar("¡Gana "+ganador+"!",perdedor+" recibe "+penalizacion+".",{perdedor});
    }
    if (vida.reproduciendo) return revelar();
    for (const {hueco} of mesas) hueco.setAttribute("aria-hidden","true");
    try { sonido.prepararAudio(); } catch { /* Los dados ruedan también sin sonido. */ }
    if (reducido) return setTimeout(()=>{ if (!vida.cerrado) revelar(); },500);
    rodar(ctx,sonido,mesas.map((mesa,i)=>preparar(mesa,i,valores[i])),revelar);
  }
  opciones(["Lanzar dados",tirar]);
}

export function dadoGrupo(ctx) {
  const {escena,panel,texto,azar,opciones,botones,terminar,vida,reducido,ajustarPanel} = ctx;
  let dado=null;
  try { dado=crearLienzo(); } catch { /* Sin WebGL se usa el dado sencillo. */ }
  if (!dado) return juegoDados(ctx);
  const sonido=crearSonido(ctx);
  const mesa=crear("div","mesaDado");
  let actual=dadoQuieto(1);
  const pintar=()=>dado.dibujar(actual);
  mesa.append(dado.lienzo);
  escena.append(mesa);
  panel.classList.add("casinoDado");
  dado.lienzo.setAttribute("aria-hidden","true");
  new ResizeObserver((_,observador)=>{
    if (!mesa.isConnected) return observador.disconnect();
    pintar();
  }).observe(mesa);

  // Parte del lienzo que cabe en la pantalla, con un pequeño margen.
  function sitioVisible() {
    const {clientWidth:ancho,clientHeight:alto}=document.getElementById("partida");
    const [x,y]=lugarEnPartida(dado.lienzo), medio=dado.lienzo.clientWidth/2, aire=6;
    return [x+medio-aire,ancho-aire-x-medio,y+medio-aire,alto-aire-y-medio].map(n=>Math.min(.98,n/medio));
  }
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
      const salida=crear("p","salidaDado","Ha salido el ");
      salida.append(crear("b","",String(valor)));
      mesa.append(salida);
      ajustarPanel();
    }
    if (vida.reproduciendo) return revelar();
    try { sonido.prepararAudio(); } catch { /* El dado rueda también sin sonido. */ }
    if (reducido) return setTimeout(()=>{ if (!vida.cerrado) revelar(); },500);
    // Una de cada tres tiradas acaba en suspense. El número ya está sorteado: el final no influye.
    const final=quizasSuspense(), cual=Math.floor(Math.random()*lanzamientos[final][valor-1].length);
    const tirada=prepararLanzamiento(valor,final,cual,sitioVisible());
    rodar(ctx,sonido,[{tirada,mostrar(estado) { actual=estado; pintar(); }}],revelar);
  }
  opciones(["Lanzar dado",tirar]);
}
