import { msg } from "../../locales/index.js";
import { colores, identidad } from "./historias.js";

// Los mismos trazos se usan en las tarjetas del resumen y en el PNG.
const trazos={
  daga:"M6 18 2 22M2 14 10 22M4 16 15 5 22 2 19 9 8 20M10 14 16 8",
  cuernos:"M3 2Q1 14 9 11Q12 10 15 11Q23 14 21 2Q19 8 15 6Q12 5 9 6Q5 8 3 2ZM7 15Q12 25 17 15M9 14V15M15 14V15",
  virus:"M19 12A7 7 0 1 1 5 12A7 7 0 1 1 19 12M12 2V5M12 19V22M2 12H5M19 12H22M5 5 7 7M17 17 19 19M5 19 7 17M17 7 19 5M10 10H10.2M14 14H14.2",
  corona:"M3 17 2 6 8 11 12 3 16 11 22 6 21 17ZM5 21H19",
  fantasma:"M4 21V10A8 8 0 0 1 20 10V21L16 18 12 21 8 18ZM9 10V12M15 10V12",
  espia:"M2 10H22M5 10 8 3 12 5 16 3 19 10M3 14H10V16A3.5 3.5 0 0 1 3 16ZM14 14H21V16A3.5 3.5 0 0 1 14 16ZM10 15H14",
  dados:"M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3ZM8 8H8.2M16 8H16.2M12 12H12.2M8 16H8.2M16 16H16.2",
  placa:"M12 2 21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12 11 15 16 9",
  explosion:"M12 2 14 8 21 5 17 11 22 15 15 15 14 22 10 16 4 20 6 13 1 10 8 9Z",
  calavera:"M8 21V17A8 8 0 1 1 16 17V21ZM9 10V12M15 10V12M12 18V21",
  corazon:"M12 21 4 13C-2 6 7 0 12 7C17 0 26 6 20 13Z",
  ojos:"M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  rayo:"M14 2 4 14H11L10 22 20 10H13Z",
  trofeo:"M6 3H18V9A6 6 0 0 1 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17"
};

export function iconoPremio(id) {
  const [color,simbolo]=identidad[id];
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  const path=document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",trazos[simbolo]);
  svg.append(path);
  const tono={Noche:"#c5a5ff",Hardcore:"#ff8695"}[color] ?? colores[color];
  return {svg,tono};
}

const negro="#171525", blanco="#fffaff";
const familia='-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';
let marca;
function logo() {
  if (!marca) {
    const simbolo=document.getElementById("logoFlipp");
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 52 52">'+simbolo.innerHTML+'</svg>';
    marca=new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>resolve(null);
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    });
  }
  return marca;
}

// https://abellpzx.github.io/flipp/ · QR versión 3, nivel M, máscara 0.
// Cada fila contiene 29 módulos, de izquierda a derecha.
const qrFlipp=[
  0x1fc1467f,0x105c8341,0x1742245d,0x174a935d,0x17549e5d,
  0x10437641,0x1fd5557f,0x000f2a00,0x154a1b12,0x1f2eb1c9,
  0x08c77597,0x0790df92,0x194478cb,0x07a96149,0x1bd5887b,
  0x18981e8a,0x03dc3fcb,0x08bb814d,0x174d5803,0x0ea3edea,
  0x125d49f0,0x001a5b17,0x1fc19b5b,0x10492918,0x175209f1,
  0x17441337,0x175242b9,0x104dabc2,0x1fd3b953
];

function pintar(ctx,h,color,ocultar,logo) {
  const fondo=colores[color], oscuro=color==="Hardcore"||color==="Noche";
  const tinta=oscuro?blanco:negro, acento=oscuro?colores.Lima:negro;
  ctx.textBaseline="middle";
  ctx.lineJoin=ctx.lineCap="round";
  function caja(x,y,w,h,r,tono) {
    ctx.fillStyle=tono;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,r);
    else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function icono(tipo,x,y,tam,tono,angulo=0,opacidad=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angulo);
    ctx.scale(tam/24,tam/24);
    ctx.translate(-12,-12);
    ctx.strokeStyle=tono;
    ctx.lineWidth=2.1;
    ctx.globalAlpha=opacidad;
    ctx.stroke(new Path2D(trazos[tipo]));
    ctx.restore();
  }
  function destello(x,y,r,tono) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r/50,r/50);
    ctx.fillStyle=tono;
    ctx.fill(new Path2D(document.querySelector("#spark path").getAttribute("d")));
    ctx.restore();
  }
  function fuente(tam,peso) {
    ctx.font=peso+" "+tam+"px "+familia;
    if ("letterSpacing" in ctx) ctx.letterSpacing=(peso===900?-tam*.05:0)+"px";
  }
  function linea(texto,x,y,tam,ancho=904,tono=tinta,peso=900,alineacion="left") {
    fuente(tam,peso);
    ctx.textAlign=alineacion;
    ctx.fillStyle=tono;
    ctx.fillText(texto,x,y,ancho);
  }
  // Ajustar el bloque completo, incluidos nombres sin espacios y empates largos.
  function bloque(texto,y,max,alto,ancho=904,peso=900,tono=tinta) {
    let tam=max,filas;
    do {
      fuente(tam,peso);
      filas=[];
      let fila="";
      for (const palabra of texto.split(" ")) {
        const prueba=fila ? fila+" "+palabra : palabra;
        if (fila && ctx.measureText(prueba).width>ancho) {
          filas.push(fila);
          fila=palabra;
        } else fila=prueba;
      }
      filas.push(fila);
      if (filas.length*tam*1.04<=alto && filas.every(f=>ctx.measureText(f).width<=ancho)) break;
      tam-=2;
    } while (tam>36);
    filas.forEach((f,i)=>linea(f,88,y+(i-(filas.length-1)/2)*tam*1.04,tam,ancho,tono,peso));
  }
  function nombres(lista,limite) {
    if (ocultar) return lista.length===1?msg.alguien:lista.length+msg.personas2;
    const partes=lista.slice(0,limite);
    while (partes.length>1 && partes.join(", ").length>23) partes.pop();
    const resto=lista.length-partes.length;
    return partes.join(", ")+(resto?msg.y+resto+msg.mas:"");
  }
  function ajustarNombre(texto,tam,ancho) {
    fuente(tam,900);
    return Math.max(42,tam*Math.min(1,ancho/ctx.measureText(texto).width));
  }
  function destacado(texto,y,ancho,alto,tono) {
    const tam=ajustarNombre(texto,alto*.72,ancho-60);
    fuente(tam,900);
    const w=Math.min(ancho,ctx.measureText(texto).width+60);
    caja(88,y-alto/2,w,alto,alto*.15,tono);
    linea(texto,115,y+2,tam,w-56,oscuro?negro:fondo);
  }
  function pie() {
    linea(h.rondas+msg.rondas2+h.jugadores+msg.jugadores4+h.duracion,88,1485,43,904,tinta,750);
  }

  caja(0,0,1080,1920,0,fondo);
  icono(h.icono,950,230,740,tinta,.27,.09);
  icono(h.icono,70,1815,680,tinta,-.32,.08);
  if (logo) ctx.drawImage(logo,84,211,97,97);
  linea("flipp.",logo?187:88,267,95,250,tinta,"italic 900");
  destello(925,263,60,acento);
  destello(840,318,21,acento);
  // Cuatro módulos blancos de margen y píxeles enteros para evitar desenfoque.
  const modulo=6, lado=(qrFlipp.length+8)*modulo;
  const izquierda=(ctx.canvas.width-lado)/2, arriba=1550;
  caja(izquierda,arriba,lado,lado,20,"#fff");
  ctx.fillStyle="#000";
  qrFlipp.forEach((fila,y)=>{
    for (let x=0;x<qrFlipp.length;x++) {
      if (fila & (1<<(qrFlipp.length-1-x))) {
        ctx.fillRect(izquierda+(x+4)*modulo,arriba+(y+4)*modulo,modulo,modulo);
      }
    }
  });

  if (h.tipo==="resumen") {
    bloque(h.titulo,521,116,260);
    linea(String(h.rondas),69,936,500,914);
    destacado(msg.rondas3,1222,880,118,acento);
    linea(h.jugadores+msg.jugadores4+h.duracion,88,1410,66);
    linea(msg.intensidad+h.intensidad,88,1500,45,900,tinta,700);
  } else if (h.tipo==="premios") {
    linea(msg.premiosDe,88,450,132);
    linea(msg.laNoche,88,582,132,900,acento);
    const tonos=oscuro?[colores.Lima,colores.Rosa,colores.Azul]:[negro,negro,negro];
    h.premios.forEach((p,i)=>{
      const y=1050+(i-(h.premios.length-1)/2)*235;
      const tono=tonos[i];
      const pastel=[colores.Lima,colores.Rosa,colores.Azul][i];
      caja(88,y-92,72,72,22,oscuro?tono:negro);
      icono(identidad[p.id][1],124,y-56,50,oscuro?negro:pastel);
      linea(p.titulo.toUpperCase(),183,y-54,39,800,tono,800);
      const ganador=nombres(p.nombres,3);
      linea(ganador,86,y+49,ajustarNombre(ganador,113,902),902);
    });
    pie();
  } else {
    const premio=h.tipo==="individual";
    const quien=premio||h.nombres;
    icono(h.icono,193,516,212,tinta,-.13);
    linea(premio?msg.premioDeLaNoche:h.nombre.toUpperCase(),88,695,39,904,tinta,800);
    if (quien) destacado(nombres(h.nombres,3),850,904,146,acento);
    bloque(h.titulo,quien?1097:965,quien?126:153,quien?310:440);
    const dato=premio?h.detalle:h.dato;
    if (dato) linea(dato,88,1310,54,904,tinta,800);
    bloque(h.frase,dato?1445:1400,49,170,900,650);
  }
}

export async function imagenHistoria(historia,color,ocultar) {
  const lienzo=document.createElement("canvas");
  lienzo.width=1080;
  lienzo.height=1920;
  try {
    pintar(lienzo.getContext("2d"),historia,color,ocultar,await logo());
    return await new Promise((resolve,reject)=>lienzo.toBlob(blob=>{
      if (blob) resolve(blob);
      else reject(new Error(msg.noSePudoCrearElPng));
    },"image/png"));
  } finally {
    lienzo.width=lienzo.height=0;
  }
}
