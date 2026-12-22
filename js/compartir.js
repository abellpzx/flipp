const verde="#d0fa54", blanco="#faf8ff", gris="#c6bfd8";
const tonos=["#cfb4ff","#8be5d1","#ffb693"];

// Usar el símbolo de la propia aplicación sin cargar imágenes externas.
function cargarMarca() {
  const logo=document.getElementById("logoFlipp");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 52 52">'+logo.innerHTML+'</svg>';
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>resolve(null);
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
  });
}

function pintar(ctx,datos,logo) {
  function caja(x,y,w,h,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,r);
    else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function fuente(tam,peso) {
    ctx.font=peso+" "+tam+"px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  }
  function texto(valor,x,y,tam,peso,color,ancho,alinear="left") {
    fuente(tam,peso);
    ctx.fillStyle=color;
    ctx.textAlign=alinear;
    ctx.fillText(String(valor),x,y,ancho);
  }
  function centro(valor,y,tam,peso,color=blanco) {
    texto(valor,540,y,tam,peso,color,952,"center");
  }
  function estrellas(x,y,r,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r/50,r/50);
    ctx.translate(-50,-50);
    ctx.fillStyle=color;
    ctx.fill(new Path2D(document.querySelector("#spark path").getAttribute("d")));
    ctx.restore();
  }

  const fondo=ctx.createRadialGradient(420,0,10,540,100,1500);
  fondo.addColorStop(0,"#54368a");
  fondo.addColorStop(.43,"#251d3c");
  fondo.addColorStop(1,"#14121f");
  caja(0,0,1080,1920,0,fondo);
  estrellas(88,105,68,"#af88ff55");
  estrellas(181,67,22,verde);
  estrellas(965,114,50,"#d0fa54bb");
  estrellas(900,60,18,"#cfb4ff");
  if (logo) ctx.drawImage(logo,382,60,101,101);
  texto("flipp",logo?496:432,140,96,"italic 900",blanco,180);
  texto(".",logo?676:612,140,96,"italic 900",verde,32);
  centro(datos.mensaje,231,47,800);
  const cifras=[[datos.duracion,"DURACIÓN"],[datos.rondas,"RONDAS"],[datos.jugadores,"JUGADORES"]];
  caja(60,282,960,158,36,"#ffffff10");
  cifras.forEach(([valor,titulo],i)=>{
    const x=220+320*i;
    if (i) caja(x-160,314,2,94,1,"#ffffff29");
    texto(valor,x,359,60,850,verde,280,"center");
    texto(titulo,x,401,24,700,gris,280,"center");
  });

  // Reservar primero el espacio de las categorías. Las tarjetas crecen si hay pocos premios.
  const premios=datos.premios, categorias=datos.categorias;
  const columnas=categorias.length>12 ? 3 : categorias.length>6 ? 2 : 1;
  const filas=Math.ceil(categorias.length/columnas);
  const paso=Math.min(104,Math.floor((1150-premios.length*151)/Math.max(1,filas)));
  const alto=Math.min(320,Math.floor((1150-filas*paso)/Math.max(1,premios.length)));
  const espacio=1150-filas*paso-alto*premios.length;
  let y=510+espacio*.35;
  if (premios.length) {
    texto("Premios de la noche",60,y,40,800,verde,940);
    y+=28;
    premios.forEach((p,i)=>{
      const h=alto-12;
      const tono=tonos[i%tonos.length];
      caja(60,y,960,h,28,"#ffffff0e");
      caja(60,y+27,7,h-54,4,tono);
      const top=y+h/2;
      const separacion=Math.min(69,h*.30);
      texto(p.titulo,94,top-separacion+9,Math.min(35,h*.20),750,tono,415);
      texto(p.detalle,988,top-separacion+9,25,550,gris,448,"right");
      // Los empates muy grandes se abrevian solo en la imagen.
      const nombres=p.nombres.slice();
      const etiqueta=()=>nombres.join(", ")+(nombres.length<p.nombres.length ? " y "+(p.nombres.length-nombres.length)+" más" : "");
      fuente(31,800);
      while (nombres.length>1 && ctx.measureText(etiqueta()).width>887) nombres.pop();
      texto(etiqueta(),94,top+13,Math.min(57,h*.29),800,blanco,887);
      texto(p.frase,94,top+separacion+8,Math.min(35,h*.21),500,"#e8e2f5",890);
      y+=alto;
    });
    y+=54;
  } else {
    // Sin ganadores, destacar la distribución del mazo en lugar de dejar huecos.
    const cy=730+Math.max(0,6-filas)*35;
    const radio=190+Math.max(0,6-filas)*16;
    let inicio=-Math.PI/2;
    for (const {color,total} of categorias) {
      const fin=inicio+Math.PI*2*total/datos.rondas;
      ctx.beginPath();
      ctx.arc(540,cy,radio,inicio,fin);
      ctx.strokeStyle=color;
      ctx.lineWidth=52;
      ctx.stroke();
      inicio=fin;
    }
    centro(categorias.length,cy+18,100,850);
    centro(categorias.length===1 ? "categoría" : "categorías",cy+74,37,650,gris);
    y=cy+radio+119;
  }
  if (categorias.length) {
    texto("Cartas por categoría",60,y,36,750,blanco,930);
    y+=22;
    const ancho=984/columnas;
    categorias.forEach(({color,nombre,total},i)=>{
      const x=60+(i%columnas)*ancho;
      const top=y+Math.floor(i/columnas)*paso;
      const tam=Math.min(38,paso*.61);
      if (columnas===1 && paso>75) {
        caja(x,top+paso-9,ancho-24,6,3,"#ffffff14");
        caja(x,top+paso-9,(ancho-24)*total/datos.rondas,6,3,color);
      } else {
        caja(x,top+paso-2,ancho-24,2,1,"#ffffff19");
      }
      caja(x,top+(paso-16)/2,16,16,8,color);
      texto(nombre,x+32,top+paso*.5+tam*.34,tam,600,gris,ancho-135);
      texto(total,x+ancho-28,top+paso*.5+tam*.34,tam,800,blanco,72,"right");
    });
  }
  caja(60,1793,960,2,1,"#ffffff26");
  texto("Intensidad · "+datos.intensidad,60,1852,30,650,gris,555);
  texto("Flipp  /  @abelpzz",1020,1852,30,750,verde,380,"right");
}

export async function imagenResumen(datos) {
  const lienzo=document.createElement("canvas");
  lienzo.width=1080;
  lienzo.height=1920;
  try {
    pintar(lienzo.getContext("2d"),datos,await cargarMarca());
    return await new Promise((resolve,reject)=>lienzo.toBlob(blob=>{
      if (blob) resolve(blob);
      else reject(new Error("No se pudo generar la imagen."));
    },"image/png"));
  } finally {
    lienzo.width=lienzo.height=0;
  }
}

function descargar(blob,nombre,contenedor) {
  const enlace=document.createElement("a");
  const url=URL.createObjectURL(blob);
  enlace.href=url;
  enlace.download=nombre;
  contenedor.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// Preparar el fichero antes de pulsar para conservar la activación del usuario al compartir.
export async function prepararCompartir(datos) {
  const dialogo=document.getElementById("finPartida");
  const boton=document.getElementById("compartirFin");
  const etiqueta=boton.querySelector("span");
  const aviso=document.getElementById("avisoCompartir");
  const nombre="Flipp-resumen.png";
  let vigente=true;
  boton.disabled=true;
  boton.onclick=null;
  etiqueta.textContent="Preparando…";
  aviso.hidden=true;
  dialogo.onclose=()=>{
    vigente=false;
    boton.onclick=null;
  };
  let blob;
  try {
    blob=await imagenResumen(datos);
  } catch {
    if (!vigente) return;
    aviso.textContent="No se pudo crear la imagen. Vuelve a intentarlo.";
    aviso.hidden=false;
    etiqueta.textContent="Reintentar";
    boton.disabled=false;
    boton.onclick=()=>prepararCompartir(datos);
    return;
  }
  if (!vigente || !dialogo.open) return;
  let archivo;
  try {
    const file=new File([blob],nombre,{type:blob.type});
    if (navigator.share && navigator.canShare?.({files:[file]})) archivo=file;
  } catch { /* Algunos navegadores solo comparten texto. */ }
  boton.disabled=false;
  etiqueta.textContent=archivo ? "Compartir resumen" : "Descargar resumen";
  boton.onclick=async ()=>{
    if (!archivo) return descargar(blob,nombre,dialogo);
    boton.disabled=true;
    try {
      await navigator.share({files:[archivo]});
    } catch (error) {
      if (!vigente || error.name==="AbortError") return;
      archivo=null;
      aviso.textContent="No se pudo compartir. Puedes guardar la imagen en el dispositivo.";
      aviso.hidden=false;
      etiqueta.textContent="Descargar resumen";
    } finally {
      if (vigente) boton.disabled=false;
    }
  };
}
