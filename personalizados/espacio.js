import { msg } from "../locales/index.js";
import { crear } from "../js/comun/interfaz.js";
import { claveLocal } from "../js/entorno.js";
import { normalizarHumor, normalizarPicante } from "../js/motor/humor.js";
import { nuevaCarta, diccionario, patron, oscuro } from "./modelo.js";
import { recuperarBorrador, historialEdicion, moverCarta, duplicarCartas, problemasCartas } from "./edicion.js";

// Un solo espacio de trabajo; el catálogo solo cambia al guardar el mazo completo.
export function abrirEspacio(m,ctx,ui) {
  const {boton,bloque,entrada,modal,confirmar,apariencia,desplegable,editarLista,nombreEtiqueta,editarCarta,probarMazo}=ui;
  const clave=claveLocal("borrador_"+(ctx.existe?m.id:"nuevo"));
  function normalizar(mazo) {
    for (const c of mazo.cartas) {c.hot=normalizarPicante(c.hot);c.humor=normalizarHumor(c.humor);}
  }
  normalizar(m);
  const original=structuredClone(m), inicial=JSON.stringify(m);
  let seleccion=m.cartas[0]?.id;
  try {
    const recuperado=recuperarBorrador(original,JSON.parse(localStorage.getItem(clave)));
    if (recuperado) {m=recuperado.m;normalizar(m);seleccion=recuperado.seleccion??m.cartas[0]?.id;}
  } catch {}
  const historial=historialEdicion(m,seleccion);
  const p=modal(ctx.existe?msg.editarMazo:msg.crearMazo,true);
  p.d.classList.add("mp-estudio");
  let pestana="cartas",general=false,multiple=false,guardando=false,editor,temporizador,consulta="";
  let problemas=new Map();
  const marcadas=new Set();
  const estado=crear("small","mp-estado");estado.setAttribute("role","status");
  const titulo=p.cabecera.querySelector("h2"),meta=crear("div","mp-meta");
  titulo.replaceWith(meta);meta.append(titulo,estado);
  const guardar=boton(msg.guardar,guardarMazo,"principal");p.cabecera.append(guardar);
  const tabs=crear("div","mp-tabs");
  const cartasTab=boton(msg.cartas3,()=>cambiarPestana("cartas")),mazoTab=boton(msg.mazo,()=>cambiarPestana("mazo"));
  tabs.append(cartasTab,mazoTab);
  const escena=crear("div","mp-escena"),navegacion=crear("div","mp-navegador"),acciones=crear("div","mp-acciones");
  const deshacer=icono("↶",msg.deshacer,()=>volver(false)),rehacer=icono("↷",msg.rehacer,()=>volver(true));
  const contador=crear("span","mp-contador");
  const probar=icono("▷",msg.probarMazo,()=>probarMazo(m,ctx,seleccion));
  const vistaGeneral=icono("▦",msg.vistaGeneral,()=>{general=!general;multiple=false;marcadas.clear();pintar();});
  const mas=icono("⋯",msg.accionesDeCarta,()=>menuCarta(seleccion));
  acciones.append(deshacer,rehacer,contador,probar,vistaGeneral,mas);
  const tira=crear("div","mp-tira"),gestion=crear("div","mp-gestion");
  navegacion.append(acciones,tira,gestion);p.cabecera.after(tabs,escena,navegacion);
  const herramientas=crear("div","mp-barra");p.d.append(herramientas);

  function icono(texto,nombre,fn) {
    const b=boton(texto,fn,"mp-control");b.setAttribute("aria-label",nombre);b.title=nombre;return b;
  }
  function actual() {return m.cartas.find(c=>c.id===seleccion);}
  function persistir() {
    function avisar(texto) {if (estado.textContent!==texto) estado.textContent=texto;}
    try {
      const cambiado=JSON.stringify(m)!==inicial;
      if (cambiado) localStorage.setItem(clave,JSON.stringify({m,seleccion}));
      else localStorage.removeItem(clave);
      avisar(cambiado?msg.borradorGuardado:msg.sinCambios);return true;
    } catch {avisar(msg.borradorNoGuardado);return false;}
  }
  function actualizarControles() {
    deshacer.disabled=!historial.puedeDeshacer();rehacer.disabled=!historial.puedeRehacer();
    probar.disabled=!m.cartas.some(c=>c.texto.trim());mas.disabled=!actual();
    contador.textContent=general?m.cartas.length+msg.cartas2:actual()?(m.cartas.indexOf(actual())+1)+" / "+m.cartas.length:msg.texto0Cartas;
  }
  function cambio(grupo) {
    historial.registrar(m,seleccion,grupo);persistir();actualizarControles();p.error("");
    clearTimeout(temporizador);
    temporizador=setTimeout(()=>{if (p.d.open) {validar();pintarCartas();}},120);
  }
  function validar() {problemas=problemasCartas(m,ctx.oficiales);}
  function volver(redo) {
    if (guardando) return;
    const foco=editor?.capturarFoco(),previo=redo?historial.rehacer():historial.deshacer();
    if (!previo) return;
    m=previo.m;seleccion=previo.seleccion??m.cartas[0]?.id;
    multiple=false;marcadas.clear();persistir();pintar();if (foco) editor?.enfocar(foco);
  }
  function elegirCarta(id) {
    seleccion=id;historial.seleccionar(id);persistir();
    general=false;multiple=false;marcadas.clear();pestana="cartas";pintar();
  }
  function cambiarPestana(valor) {
    if (pestana===valor) return;
    document.activeElement?.blur();pestana=valor;multiple=false;marcadas.clear();pintar();
  }
  function nueva() {
    const carta=nuevaCarta();m.cartas.push(carta);seleccion=carta.id;
    general=false;multiple=false;marcadas.clear();pestana="cartas";cambio();pintar();
  }
  function mover(id,destino) {
    if (!moverCarta(m,id,destino)) return;
    seleccion=id;cambio();pintar();
  }
  function duplicar(ids) {
    const copias=duplicarCartas(m,ids);if (!copias.length) return;
    seleccion=copias[0];multiple=false;marcadas.clear();cambio();pintar();
  }
  async function eliminar(ids) {
    const elegidas=new Set(ids);
    if (!elegidas.size || !await confirmar(elegidas.size===1?msg.eliminarCarta:msg.eliminar2+elegidas.size+msg.cartas4,msg.eliminar)) return;
    const i=m.cartas.indexOf(actual());m.cartas=m.cartas.filter(c=>!elegidas.has(c.id));
    if (!actual()) seleccion=m.cartas[Math.max(0,Math.min(i,m.cartas.length-1))]?.id;
    multiple=false;marcadas.clear();cambio();pintar();
  }
  function menuCarta(id) {
    const i=m.cartas.findIndex(c=>c.id===id);if (i<0) return;
    const menu=modal(msg.carta+(i+1));
    const accion=(nombre,fn,clase)=>boton(nombre,()=>{menu.cerrar();fn();},clase);
    const anterior=accion(msg.moverALaIzquierda,()=>mover(id,i-1));anterior.disabled=i===0;
    const siguiente=accion(msg.moverALaDerecha,()=>mover(id,i+1));siguiente.disabled=i===m.cartas.length-1;
    menu.cuerpo.append(accion(msg.duplicar,()=>duplicar([id])),anterior,siguiente,
      accion(msg.seleccionarVarias,()=>{general=multiple=true;marcadas.clear();marcadas.add(id);pintar();}),
      accion(msg.eliminar,()=>eliminar([id]),"peligro"));
  }
  function miniatura(c,i,listas) {
    const b=boton("",()=>{
      if (multiple) {if (marcadas.has(c.id)) marcadas.delete(c.id);else marcadas.add(c.id);pintarCartas();}
      else elegirCarta(c.id);
    },"mp-miniatura");
    b.dataset.carta=c.id;b.append(crear("span","mp-mini-num"),crear("span","mp-mini-texto"));
    actualizarMiniatura(b,c,i,listas);
    let espera,x,y,abierto=false;
    function parar() {clearTimeout(espera);}
    b.onpointerdown=e=>{
      if (multiple||e.button!==0) return;
      x=e.clientX;y=e.clientY;abierto=false;espera=setTimeout(()=>{if (b.isConnected) {abierto=true;menuCarta(c.id);}},500);
    };
    b.onpointermove=e=>{if (Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>10) parar();};
    b.onpointerup=b.onpointercancel=b.onpointerleave=parar;
    b.addEventListener("click",e=>{if (abierto) {abierto=false;e.stopImmediatePropagation();}},true);
    b.oncontextmenu=e=>{e.preventDefault();parar();if (!abierto&&!multiple) {abierto=true;menuCarta(c.id);}};
    return b;
  }
  function actualizarMiniatura(b,c,i,listas) {
    const problema=problemas.get(c.id),activada=multiple?marcadas.has(c.id):c.id===seleccion;
    b.style.setProperty("--tema",m.color);b.classList.toggle("mazo-oscuro",oscuro(m.color));
    b.setAttribute("aria-pressed",activada);
    const etiqueta=msg.carta+(i+1)+(problema?". "+(problema.error??problema.aviso):"");
    if (b.getAttribute("aria-label")!==etiqueta) {
      b.setAttribute("aria-label",etiqueta);const cabecera=b.firstElementChild;cabecera.textContent=String(i+1);
      if (problema) cabecera.append(crear("span",problema.error?"mp-indicador mp-invalida":"mp-indicador","!"));
    }
    const resumen=c.texto.replace(patron,s=>nombreEtiqueta(s,listas))||msg.sinTexto;
    if (b.lastElementChild.textContent!==resumen) b.lastElementChild.textContent=resumen;
  }
  function actualizarMiniaturas(contenedor,filas,listas) {
    const nodos=[...contenedor.children];
    if (nodos.length===filas.length&&filas.every(([c],i)=>nodos[i].dataset.carta===c.id)) {
      filas.forEach(([c,i],j)=>actualizarMiniatura(nodos[j],c,i,listas));
    } else contenedor.replaceChildren(...filas.map(([c,i])=>miniatura(c,i,listas)));
  }
  function pintarCartas() {
    if (pestana!=="cartas") return;
    actualizarControles();const listas=diccionario(m,ctx.oficiales);
    const texto=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    if (general) {
      const rejilla=p.cuerpo.querySelector(".mp-general");if (!rejilla) return;
      const busqueda=texto(consulta),filas=m.cartas.map((c,i)=>[c,i]).filter(([c])=>texto((c.texto+" "+c.detalle).replace(patron,s=>nombreEtiqueta(s,listas))).includes(busqueda));
      actualizarMiniaturas(rejilla,filas,listas);
      if (!rejilla.children.length) rejilla.append(crear("p","mp-sin-resultados",msg.noHayCartas));
      const resumen=gestion.querySelector(".mp-marcadas");if (resumen) resumen.textContent=marcadas.size+msg.seleccionadas;
      for (const b of gestion.querySelectorAll("[data-multiple]")) b.disabled=!marcadas.size;
    } else {
      const posicion=tira.scrollLeft;
      actualizarMiniaturas(tira,m.cartas.map((c,i)=>[c,i]),listas);tira.scrollLeft=posicion;
      const activa=tira.querySelector("[aria-pressed=true]");
      if (activa) {
        const a=activa.getBoundingClientRect(),t=tira.getBoundingClientRect();
        if (a.right>t.right) tira.scrollLeft+=a.right-t.right+8;
        else if (a.left<t.left) tira.scrollLeft-=t.left-a.left+8;
      }
    }
  }
  function prepararArrastre(asa) {
    let id,destino,puntero;
    function cancelar() {
      tira.querySelector(".mp-destino")?.classList.remove("mp-destino");
      const anterior=puntero;id=destino=puntero=undefined;
      if (anterior!==undefined && asa.hasPointerCapture(anterior)) asa.releasePointerCapture(anterior);
    }
    asa.onpointerdown=e=>{if (e.button===0&&actual()) {e.preventDefault();id=seleccion;puntero=e.pointerId;asa.setPointerCapture(puntero);}};
    asa.onpointermove=e=>{
      if (e.pointerId!==puntero) return;
      const r=tira.getBoundingClientRect();if (e.clientX>r.right-22) tira.scrollLeft+=18;if (e.clientX<r.left+22) tira.scrollLeft-=18;
      tira.querySelector(".mp-destino")?.classList.remove("mp-destino");
      const objetivo=document.elementFromPoint(e.clientX,e.clientY)?.closest(".mp-miniatura");
      destino=objetivo&&tira.contains(objetivo)?m.cartas.findIndex(c=>c.id===objetivo.dataset.carta):undefined;
      if (destino!==undefined) objetivo.classList.add("mp-destino");
    };
    asa.onpointerup=e=>{if (e.pointerId===puntero) {const a=id,b=destino;cancelar();if (b!==undefined) mover(a,b);}};
    asa.onpointercancel=asa.onlostpointercapture=cancelar;
  }
  function pintar() {
    clearTimeout(temporizador);editor?.cerrar();editor=null;
    p.cuerpo.replaceChildren();escena.replaceChildren();herramientas.replaceChildren();gestion.replaceChildren();
    p.cuerpo.scrollTop=0;p.error("");if (!actual()) seleccion=m.cartas[0]?.id;
    validar();actualizarControles();
    cartasTab.setAttribute("aria-pressed",pestana==="cartas");mazoTab.setAttribute("aria-pressed",pestana==="mazo");
    navegacion.hidden=pestana!=="cartas";escena.hidden=pestana!=="cartas"||general;
    herramientas.hidden=pestana!=="cartas"||general||!actual();
    p.d.classList.toggle("mp-en-carta",pestana==="cartas"&&!general&&!!actual());
    vistaGeneral.textContent=general?"▤":"▦";vistaGeneral.setAttribute("aria-label",general?msg.carrusel:msg.vistaGeneral);vistaGeneral.title=vistaGeneral.getAttribute("aria-label");
    tira.hidden=general||!m.cartas.length;
    if (pestana==="mazo") {
      const fila=bloque(icono("↶",msg.deshacerCambiosDelMazo,()=>volver(false)),icono("↷",msg.rehacerCambiosDelMazo,()=>volver(true)));
      function actualizarHistorial() {fila.children[0].disabled=!historial.puedeDeshacer();fila.children[1].disabled=!historial.puedeRehacer();}
      p.cuerpo.append(fila);actualizarHistorial();
      const actualizar=grupo=>{cambio(grupo);actualizarHistorial();};
      const a=apariencia(m,p,actualizar),lista=crear("div","mp-lista");
      function pintarListas() {lista.replaceChildren(...m.listas.map(l=>boton(l.nombre+" · "+l.valores.length,()=>editarLista(m,ctx,l,()=>{actualizar();pintarListas();}))));}
      p.cuerpo.append(desplegable(msg.listasDinamicas,boton(msg.nuevaLista2,()=>editarLista(m,ctx,null,()=>{actualizar();pintarListas();})),lista),a.ajustes,
        boton(msg.descartarBorrador,async()=>{
          if (!await confirmar(msg.descartarLosCambiosSinGuardar,msg.descartar)) return;
          try {localStorage.removeItem(clave);} catch {return p.error(msg.noSePudoEliminarElBorrador);}
          p.cerrar();
        },"peligro"));pintarListas();return;
    }
    if (general) {
      const buscar=entrada(consulta,msg.buscarCartas,100);buscar.type="search";buscar.setAttribute("aria-label",msg.buscarCartas2);
      buscar.oninput=()=>{consulta=buscar.value;pintarCartas();};p.cuerpo.append(buscar,crear("div","mp-general"));
      if (multiple) {
        const copiar=boton(msg.duplicar,()=>duplicar([...marcadas]));copiar.dataset.multiple="";
        const borrar=boton(msg.eliminar,()=>eliminar([...marcadas]),"peligro");borrar.dataset.multiple="";
        gestion.append(crear("span","mp-marcadas"),copiar,borrar,icono("×",msg.terminarSeleccion,()=>{multiple=false;marcadas.clear();pintar();}));
      } else gestion.append(boton(msg.seleccionar,()=>{multiple=true;pintar();}),boton(msg.anadirCarta,nueva,"principal"));
    } else if (actual()) {
      const asa=icono("⠿",msg.arrastrarParaReordenar,()=>menuCarta(seleccion));asa.classList.add("mp-arrastre");prepararArrastre(asa);gestion.append(icono("+",msg.anadirCarta2,nueva),asa);
      editor=editarCarta(m,actual(),ctx,{...p,escena,herramientas},cambio);
    } else {
      escena.hidden=true;
      const vacio=crear("div","mp-editor-vacio");vacio.append(crear("h3","",msg.tuMazoEmpiezaAqui),boton(msg.anadirCarta,nueva,"principal"));p.cuerpo.append(vacio);
    }
    pintarCartas();
  }
  async function guardarMazo() {
    if (guardando) return;document.activeElement?.blur();
    if (!m.nombre.trim()) {pestana="mazo";pintar();p.error(msg.ponleUnNombreAlMazo);return;}
    validar();const invalida=m.cartas.find(c=>problemas.get(c.id)?.error);
    if (invalida) {elegirCarta(invalida.id);p.error(problemas.get(invalida.id).error);return;}
    guardando=true;guardar.disabled=true;p.d.inert=true;
    try {
      await ctx.cambiar({...structuredClone(m),nombre:m.nombre.trim(),autor:m.autor?.trim()??"",descripcion:m.descripcion?.trim()??""});
      try {localStorage.removeItem(clave);} catch {}p.cerrar();
    } catch {p.error(msg.noSePudoGuardarCompruebaElEspacio);}
    finally {guardando=false;guardar.disabled=false;p.d.inert=false;}
  }
  p.salir=async()=>{
    if (guardando) return;
    if (!persistir()&&!await confirmar(msg.noSePudoGuardarElBorradorSalir,msg.salir)) return;
    p.cerrar();
  };
  p.d.onkeydown=e=>{
    e.stopPropagation();if ((e.ctrlKey||e.metaKey)&&["z","y"].includes(e.key.toLowerCase())) {e.preventDefault();volver(e.shiftKey||e.key.toLowerCase()==="y");}
  };
  const viewport=window.visualViewport;
  function teclado() {
    const activo=p.d.contains(document.activeElement)&&document.activeElement?.matches("input:not([type=checkbox]),textarea,[contenteditable=true]");
    p.d.classList.toggle("mp-teclado",!!activo&&(viewport?.height??innerHeight)<Math.max(500,innerHeight*.8));
  }
  viewport?.addEventListener("resize",teclado);p.d.addEventListener("focusin",teclado);
  p.d.addEventListener("focusout",()=>setTimeout(teclado,0));
  p.d.addEventListener("close",()=>{clearTimeout(temporizador);editor?.cerrar();viewport?.removeEventListener("resize",teclado);});
  pintar();persistir();
}
