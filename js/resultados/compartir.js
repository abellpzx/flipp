import { msg } from "../../locales/index.js";
import { $, crear, animar } from "../comun/interfaz.js";
import { guardarArchivo, guardarNativo, puedeCompartir } from "../comun/archivos.js";
const tonos={"Noche":msg.noche,"Rosa":msg.rosa,"Lima":msg.lima,"Naranja":msg.naranja,"Azul":msg.azul,"Hardcore":msg.hardcore,"Oro":msg.oro,"Menta":msg.menta};
import { colores } from "./historias.js";
import { imagenHistoria } from "./imagen.js";

export function prepararCompartir(historias) {
  const dialogo=$("finPartida"), galeria=$("galeria"), vista=$("imagenHistoria");
  const guardar=$("guardarHistoria"), enviar=$("enviarHistoria"), privacidad=$("ocultarNombres");
  const paleta=$("paleta"), aviso=$("avisoCompartir"), reintentar=$("reintentarHistoria");
  const elegidos=historias.map(h=>h.color);
  let indice,origen,url,revision=0,inicio,desplazamiento=0;
  const eventos=new AbortController();
  const opciones={signal:eventos.signal};
  privacidad.checked=false;

  function informar(texto="") {
    aviso.hidden=!texto;
    aviso.textContent=texto;
  }
  function limpiar() {
    revision++;
    vista.removeAttribute("src");
    vista.alt="";
    if (url) URL.revokeObjectURL(url);
    url=null;
    guardar.disabled=enviar.disabled=true;
    guardar.onclick=enviar.onclick=null;
    reintentar.hidden=true;
    informar();
  }
  async function pintar() {
    limpiar();
    const actual=revision, historia=historias[indice];
    const color=elegidos[indice];
    $("tituloGaleria").textContent=historia.nombre;
    $("posicionGaleria").textContent=(indice+1)+" / "+historias.length;
    for (const boton of paleta.children) boton.setAttribute("aria-pressed",String(boton.dataset.tono===color));
    const nombre="flipp-"+(historia.id ?? historia.tipo)+".png";
    try {
      const blob=await imagenHistoria(historia,color,privacidad.checked);
      if (revision!==actual) return;
      url=URL.createObjectURL(blob);
      vista.src=url;
      vista.alt=historia.nombre+" · "+tonos[color];
      await vista.decode();
      if (revision!==actual) return;
      animar(vista,[{opacity:.3,scale:.98},{opacity:1,scale:1}],160);
      guardar.disabled=false;
      guardar.onclick=async()=>{
        guardar.disabled=true;
        try { await guardarArchivo(blob,nombre,galeria); }
        catch(e) {
          if (revision===actual && e.name!=="AbortError") informar(e.message);
        } finally { if (revision===actual) guardar.disabled=false; }
      };
      let archivo;
      try {
        const png=new File([blob],nombre,{type:"image/png"});
        if (puedeCompartir(png)) archivo=png;
      } catch { /* En algunos navegadores solo se pueden compartir enlaces. */ }
      const copiar=!archivo && navigator.clipboard?.write && window.ClipboardItem;
      guardar.textContent=guardarNativo() && archivo ? msg.guardarOCompartir : msg.guardarImagen;
      enviar.hidden=(guardarNativo() && !!archivo) || (!archivo && !copiar);
      guardar.classList.toggle("principal",enviar.hidden);
      enviar.textContent=archivo?msg.compartir:msg.copiarImagen;
      enviar.disabled=false;
      enviar.onclick=async()=>{
        enviar.disabled=true;
        try {
          if (archivo) await navigator.share({files:[archivo]});
          else {
            await navigator.clipboard.write([new ClipboardItem({"image/png":blob})]);
            if (revision===actual) informar(msg.imagenCopiada);
          }
        } catch (error) {
          if (revision===actual && error.name!=="AbortError") informar(msg.noSePudoEnviarLaImagenPuedes);
        } finally {
          if (revision===actual) enviar.disabled=false;
        }
      };
    } catch {
      if (revision!==actual) return;
      informar(msg.noSePudoPrepararLaImagen);
      reintentar.hidden=false;
    }
  }

  paleta.replaceChildren(...Object.entries(colores).map(([nombre,hex])=>{
    const boton=crear("button");
    boton.dataset.tono=nombre;
    boton.title=tonos[nombre];
    boton.setAttribute("aria-label",tonos[nombre]);
    boton.style.setProperty("--color",hex);
    boton.onclick=()=>{
      if (elegidos[indice]===nombre) return;
      elegidos[indice]=nombre;
      pintar();
    };
    return boton;
  }));
  function navegar(paso) {
    indice=(indice+paso+historias.length)%historias.length;
    pintar();
  }
  function volver() {
    limpiar();
    galeria.hidden=true;
    $("detalleFin").hidden=$("accionesFin").hidden=false;
    $("detalleFin").scrollTop=desplazamiento;
    dialogo.setAttribute("aria-labelledby","tituloFin");
    origen?.focus({preventScroll:true});
  }
  function abrir(i,boton) {
    origen=boton;
    indice=i;
    desplazamiento=$("detalleFin").scrollTop;
    $("detalleFin").hidden=$("accionesFin").hidden=true;
    galeria.hidden=false;
    galeria.scrollTop=0;
    dialogo.setAttribute("aria-labelledby","tituloGaleria");
    $("atrasGaleria").focus({preventScroll:true});
    pintar();
  }
  const portada=historias.findIndex(h=>h.tipo==="premios");
  $("compartirFin").onclick=e=>abrir(Math.max(0,portada),e.currentTarget);
  $("atrasGaleria").onclick=volver;
  $("anteriorHistoria").onclick=()=>navegar(-1);
  $("siguienteHistoria").onclick=()=>navegar(1);
  privacidad.onchange=reintentar.onclick=pintar;
  dialogo.addEventListener("cancel",e=>{
    if (galeria.hidden) return;
    e.preventDefault();
    volver();
  },opciones);
  dialogo.addEventListener("keydown",e=>{
    if (galeria.hidden || e.repeat) return;
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
      e.preventDefault();
      navegar(e.key==="ArrowLeft"?-1:1);
    }
  },opciones);
  const zona=$("carrusel");
  zona.addEventListener("touchstart",e=>{
    inicio=e.touches.length===1 ? e.touches[0] : null;
  },{...opciones,passive:true});
  zona.addEventListener("touchend",e=>{
    if (!inicio) return;
    const dx=e.changedTouches[0].clientX-inicio.clientX;
    const dy=e.changedTouches[0].clientY-inicio.clientY;
    inicio=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.5) {
      if (e.cancelable) e.preventDefault();
      navegar(dx<0?1:-1);
    }
  },{...opciones,passive:false});
  dialogo.addEventListener("close",()=>{
    eventos.abort();
    volver();
  },{once:true});
  return (id,boton)=>abrir(historias.findIndex(h=>h.id===id),boton);
}
