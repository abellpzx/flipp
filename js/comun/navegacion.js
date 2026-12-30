import { esIOS, instalada } from "../entorno.js";

// WebKit decide el gesto de navegación al empezar el toque, antes del scroll.
export function protegerBordes(doc=document,nav=navigator,ventana=window) {
  if (!esIOS(nav) || !instalada(nav,ventana)) return;
  doc.addEventListener("touchstart",evento=>{
    if (!evento.cancelable || evento.touches.length!==1) return;
    const x=evento.touches[0].clientX;
    if (x<=20 || x>=ventana.innerWidth-20) evento.preventDefault();
  },{capture:true,passive:false});
}
