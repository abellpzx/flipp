import { crear } from "../comun/interfaz.js";

// Lo que comparten el dado y la moneda: giros, cámara, dibujo con WebGL y ritmo del lanzamiento.
const distancia=12;

// Cuaterniones [x,y,z,w].
export const giro=(x,y,z,a)=>[x*Math.sin(a/2),y*Math.sin(a/2),z*Math.sin(a/2),Math.cos(a/2)];
export const por=([a,b,c,d],[e,f,g,h])=>[d*e+a*h+b*g-c*f,d*f-a*g+b*h+c*e,d*g+a*f-b*e+c*h,d*h-a*e-b*f-c*g];
export const contrario=([x,y,z,w])=>[-x,-y,-z,w];
export function matriz([x,y,z,w]) {
  return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)];
}
function mezclar(a,b,t) {
  const signo=a.reduce((s,n,i)=>s+n*b[i],0)<0 ? -1 : 1;
  const q=a.map((n,i)=>n+(signo*b[i]-n)*t), l=Math.hypot(...q);
  return q.map(n=>n/l);
}
export const suave=t=>{ t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
export const quizasSuspense=()=>Math.random()<1/3 ? "suspense" : "normal";

// Lo que ocupa la pieza en el lienzo (de -1 a 1) con el zoom a uno: [izquierda, derecha, arriba, abajo].
function silueta({puntos,borde,foco,mira,elevacion},m,centro) {
  const seno=Math.sin(elevacion), coseno=Math.cos(elevacion), lados=[0,0,0,0];
  for (const [i,j,k] of puntos) {
    const [x,y,z]=[0,1,2].map(n=>m[n]*i+m[3+n]*j+m[6+n]*k+centro[n]-mira[n]);
    const escala=foco/(distancia-y*seno-z*coseno), alto=y*coseno-z*seno;
    [-x,x,alto,-alto].forEach((n,l)=>{ lados[l]=Math.max(lados[l],(n+borde)*escala); });
  }
  return lados;
}

// Convierte cuadros a 120 por segundo {q,p,golpe,tension} en un lanzamiento que se puede consultar
// en cualquier momento. La tensión frena el tiempo y acerca la cámara. `limites` dice hasta dónde
// puede llegar la pieza en el lienzo hacia la izquierda, la derecha, arriba y abajo.
export function montarLanzamiento(cuadros,pieza,limites=[1,1,1,1],baja=pieza.baja) {
  const tiempos=[0];
  for (let n=1;n<cuadros.length;n++) tiempos.push(tiempos[n-1]+(1+.8*cuadros[n].tension)/120);
  // La cámara se aleja lo justo en los botes altos para que la pieza no se corte nunca.
  const topes=[limites[0],limites[1],limites[2]+baja,(limites[3]??1)-baja];
  const cabe=cuadros.map(({q,p,tension})=>
    Math.min(1+.1*tension,...silueta(pieza,matriz(q),p).map((o,i)=>topes[i]/o)));
  const margen=20, vecinos=(lista,n,junta)=>junta(lista.slice(Math.max(0,n-margen),n+margen+1));
  const minimos=cabe.map((_,n)=>vecinos(cabe,n,l=>Math.min(...l)));
  const zoom=minimos.map((_,n)=>vecinos(minimos,n,l=>l.reduce((a,b)=>a+b)/l.length));
  const golpes=[];
  cuadros.forEach(({golpe},n)=>{ if (golpe) golpes.push([tiempos[n],golpe]); });
  return {
    duracion:tiempos.at(-1), golpes, holgura:Math.min(...cabe),
    en(t) {
      let a=0, b=tiempos.length-1;
      while (b-a>1) {
        const c=(a+b)>>1;
        if (tiempos[c]<=t) a=c;
        else b=c;
      }
      const f=Math.max(0,Math.min(1,(t-tiempos[a])/(tiempos[b]-tiempos[a])));
      const entre=(x,y)=>x+(y-x)*f, antes=cuadros[a], luego=cuadros[b], q=mezclar(antes.q,luego.q,f);
      return {
        q,matriz:matriz(q),centro:antes.p.map((n,j)=>entre(n,luego.p[j])),
        tension:entre(antes.tension,luego.tension),zoom:entre(zoom[a],zoom[b])
      };
    }
  };
}

const vertice="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
// `forma` define caja(p), la distancia a la pieza, y color(p), su pintura. Todo cabe en `radio`.
// `filo` es el grosor del contorno en tinta que la rodea, como en los dibujos de la portada.
const fragmento=({forma,foco,mira,elevacion,filo=0,radio=1.9})=>`
precision highp float;
uniform vec2 tam;uniform float zoom,baja;uniform mat3 giro;uniform vec3 centro;uniform sampler2D sello;
const vec3 L=vec3(-.30,.93,.21);
${forma}
void main(){
  vec2 s=(gl_FragCoord.xy*2.-tam)/tam.y;
  vec2 e=smoothstep(1.,.9,abs(s));
  // El lienzo sobresale por arriba para los botes; la pieza descansa en el centro de su hueco.
  s.y+=baja;
  float el=${elevacion.toFixed(4)},f=${foco.toFixed(3)}*zoom;
  vec3 mira=vec3(${mira.map(n=>n.toFixed(2))}),ro=mira+vec3(0.,sin(el),cos(el))*${distancia.toFixed(1)};
  vec3 z=normalize(mira-ro),x=vec3(1,0,0),y=cross(x,z);
  vec3 rd=normalize(s.x*x+s.y*y+f*z);
  vec4 o=vec4(0.);
  // Sombra sobre el tapete.
  float tp=-ro.y/rd.y;vec3 q=ro+rd*tp;
  if(length(q-centro)<6.5){
    float sm=1.,t=.02;
    vec3 a=(q-centro)*giro,b=L*giro;
    // Solo se calcula donde la pieza puede dar sombra.
    if(length(a-b*dot(a,b))<2.5)for(int i=0;i<18;i++){float d=caja(a+b*t);sm=min(sm,14.*d/t);t+=clamp(d,.06,.5);if(sm<.01||t>7.)break;}
    float al=.34*(1.-clamp(sm,0.,1.));
    al*=e.x*e.y;
    o=vec4(vec3(0.,.09,.06)*al,al);
  }
  vec3 a=(ro-centro)*giro,b=rd*giro;
  float h=dot(a,b),dis=dot(a,a)-h*h;
  if(dis<${(radio**2).toFixed(3)}){
    float t=-h-2.,px=2./(tam.y*f),m=9.,tm=t,cerca=9.;bool dentro=false;
    for(int i=0;i<56;i++){
      float d=caja(a+b*t),k=d/(t*px);
      cerca=min(cerca,d);
      if(k<m){m=k;tm=t;}
      if(d<.0015){dentro=true;m=0.;tm=t;break;}
      t+=d;if(t>-h+2.2)break;
    }
    ${filo ? `o=mix(o,vec4(.106,.086,.161,1.),clamp((${filo.toFixed(3)}-cerca)/(tm*px)+.5,0.,1.));` : ""}
    if(m<1.)o=mix(o,vec4(color(a+b*tm),1.),dentro?1.:1.-m);
  }
  gl_FragColor=o;
}`;

const guardados=new Map();
// Devuelve el visor de una pieza, o null si no hay WebGL. Se crea una vez y se reutiliza.
export function crearVisor(pieza) {
  if (guardados.has(pieza)) return guardados.get(pieza);
  const lienzo=crear("canvas","lienzoPieza");
  const gl=lienzo.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  if (!gl) return null;
  const programa=gl.createProgram();
  for (const [tipo,codigo] of [[gl.VERTEX_SHADER,vertice],[gl.FRAGMENT_SHADER,fragmento(pieza)]]) {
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
  const vertices=gl.getAttribLocation(programa,"a");
  gl.enableVertexAttribArray(vertices);
  gl.vertexAttribPointer(vertices,2,gl.FLOAT,false,0,0);
  // El sello es el dibujo de la pieza: solo la tinta, en blanco sobre negro, o a todo color.
  const sello=crear("canvas"), [ancho,alto]=pieza.sello, tinta=sello.getContext("2d");
  sello.width=ancho;
  sello.height=alto;
  tinta.fillStyle="#000";
  tinta.fillRect(0,0,ancho,alto);
  tinta.fillStyle=tinta.strokeStyle="#fff";
  tinta.textAlign="center";
  tinta.textBaseline="alphabetic";
  pieza.sellar(tinta);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sello);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const [tam,giroU,centro,zoom,bajaU]=["tam","giro","centro","zoom","baja"].map(n=>gl.getUniformLocation(programa,n));
  lienzo.addEventListener("webglcontextlost",()=>guardados.delete(pieza));
  // Con `copia` se dibuja en otro lienzo: así varias piezas comparten el mismo WebGL.
  const visor={lienzo,dibujar(estado,copia,baja=pieza.baja) {
    const css=(copia ?? lienzo).clientWidth;
    if (!css) return;
    const lado=Math.round(Math.min(css*(window.devicePixelRatio||1),pieza.nitidez ?? 760));
    if (lienzo.width!==lado) lienzo.width=lienzo.height=lado;
    gl.viewport(0,0,lado,lado);
    gl.uniform2f(tam,lado,lado);
    gl.uniform1f(zoom,estado.zoom||1);
    gl.uniform1f(bajaU,baja);
    gl.uniformMatrix3fv(giroU,false,estado.matriz);
    gl.uniform3fv(centro,estado.centro);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (!copia) return;
    if (copia.width!==lado) copia.width=copia.height=lado;
    const dos=copia.getContext("2d");
    dos.clearRect(0,0,lado,lado);
    dos.drawImage(lienzo,0,0);
  }};
  guardados.set(pieza,visor);
  return visor;
}

// Vuelve a dibujar cuando cambia el tamaño, mientras el nodo siga en la carta.
export function alCambiarTamano(nodo,pintar) {
  new ResizeObserver((_,observador)=>{
    if (!nodo.isConnected) return observador.disconnect();
    pintar();
  }).observe(nodo);
}

// Lugar dentro de la partida, sin contar el giro que lleva cuando el móvil está en vertical.
export function lugarEnPartida(nodo) {
  let x=0, y=0;
  for (let n=nodo;n && n.id!=="partida";n=n.offsetParent) {
    x+=n.offsetLeft;
    y+=n.offsetTop;
  }
  return [x,y];
}
// Parte del lienzo que cabe en la pantalla, con un pequeño margen.
export function sitioVisible(lienzo) {
  const {clientWidth:ancho,clientHeight:alto}=document.getElementById("partida");
  const [x,y]=lugarEnPartida(lienzo), medio=lienzo.clientWidth/2, aire=6;
  return [x+medio-aire,ancho-aire-x-medio,y+medio-aire,alto-aire-y-medio].map(n=>Math.min(.98,n/medio));
}

// Mueve una o varias piezas con sus golpes, los latidos del suspense y la vibración.
export function lanzarPiezas({vida,vibrar,liberarAudio},{tono},golpe,piezas,alTerminar) {
  const total=Math.max(...piezas.map(({tirada,retraso=0})=>tirada.duracion+retraso))+.25;
  let transcurrido=0, previo, anterior=0, latido=0;
  function fotograma(ahora) {
    if (vida.cerrado) return;
    if (!vida.pausado) transcurrido+=Math.min(60,ahora-(previo ?? ahora))/1000;
    previo=ahora;
    let tension=0;
    for (const {tirada,retraso=0,mostrar} of piezas) {
      const estado=tirada.en(Math.max(0,transcurrido-retraso));
      tension=Math.max(tension,estado.tension);
      mostrar(estado);
    }
    try {
      for (const {tirada,retraso=0} of piezas) for (const [momento,fuerza] of tirada.golpes)
        if (anterior<momento+retraso && transcurrido>=momento+retraso) golpe(fuerza);
      // Un latido mientras no se sabe hacia dónde va a caer.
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
