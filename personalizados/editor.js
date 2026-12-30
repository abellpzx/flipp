import { dialogoVertical } from "../js/comun/orientacion.js";
import { crear, fondos, rutaSimbolo } from "../js/comun/interfaz.js";
import { nivelEnTurno, formatoCastigo } from "../js/motor/castigos.js";
import { normalizarHumor, normalizarPicante, nivelesHumor } from "../js/motor/humor.js";
import { crearDestacador } from "../js/partida/destacados.js";
import { ajustarCarta } from "../js/partida/carta.js";
import { crearReloj } from "../js/partida/reloj.js";
import { claveLocal } from "../js/entorno.js";
import { maxJugadores } from "../js/comun/jugadores.js";
import { compilar, diccionario, frecuencias, nombreLista, nuevaCarta, oscuro, patron, tipo } from "./modelo.js";

export function boton(texto,accion,clase="") {
  const b = crear("button",clase,texto);
  b.type = "button";
  b.onclick = accion;
  return b;
}
function bloque(...hijos) {
  const fila = crear("div","mp-linea");
  fila.append(...hijos);
  return fila;
}
function campo(nombre,control) {
  const label = crear("label","mp-campo",nombre);
  label.append(control);
  return label;
}
function entrada(valor,placeholder="",max=32) {
  const input = crear("input");
  input.value = valor;
  input.placeholder = placeholder;
  input.maxLength = max;
  return input;
}
function numero(valor,max=99,min=1) {
  const input = entrada(valor);
  Object.assign(input,{type:"number",min,max,inputMode:"numeric"});
  return input;
}
function valido(input) {
  return input.value && input.checkValidity();
}
function selector(valores,indice,cambio) {
  const select = crear("select");
  for (const texto of valores) select.append(crear("option","",texto));
  select.selectedIndex = indice;
  select.onchange = ()=>cambio(select.selectedIndex);
  return select;
}
export function modal(titulo,grande=false) {
  const d = crear("dialog","mp"+(grande?" mp-grande":""));
  d.setAttribute("aria-label",titulo);
  const cerrar = ()=>d.close();
  const atras = boton("×",()=>panel.salir(),"mp-icon");
  atras.setAttribute("aria-label","Cerrar");
  const cabecera = bloque(atras,crear("h2","",titulo));
  const cuerpo = crear("div","mp-cuerpo scroll");
  const aviso = crear("small","mp-error");
  aviso.setAttribute("role","alert");
  const panel = {d,cabecera,cuerpo,cerrar,salir:cerrar,error:t=>aviso.textContent=t};
  d.append(cabecera,cuerpo,aviso);
  dialogoVertical(d);
  d.onkeydown = e=>e.stopPropagation();
  d.oncancel = e=>{e.preventDefault();panel.salir();};
  const v = window.visualViewport;
  function adaptar() {
    d.style.setProperty("--alto-mp",(v?.height??innerHeight)+"px");
    d.style.top = (v?.offsetTop??0)+"px";
    d.style.setProperty("--mp-top",d.style.top);
    d.style.bottom = "auto";
  }
  v?.addEventListener("resize",adaptar);
  v?.addEventListener("scroll",adaptar);
  adaptar();
  d.onclose = ()=>{
    v?.removeEventListener("resize",adaptar);
    v?.removeEventListener("scroll",adaptar);
    d.remove();
  };
  document.body.append(d);
  d.showModal();
  return panel;
}
export function confirmar(titulo,accion,alternativa="Cancelar") {
  return new Promise(resolve=>{
    const p = modal(titulo);
    p.salir = ()=>{p.cerrar();resolve(false);};
    p.cuerpo.append(boton(accion,()=>{p.cerrar();resolve(true);},"principal"),boton(alternativa,p.salir));
  });
}

export function ponerSimbolo(svg,k) {
  svg.querySelector("text")?.remove();
  const uso=svg.querySelector("use");
  if (!k.startsWith("emoji:")) {
    uso.setAttribute("href",rutaSimbolo(k));
    return;
  }
  uso.removeAttribute("href");
  const texto=document.createElementNS(svg.namespaceURI,"text");
  texto.setAttribute("x","50");
  texto.setAttribute("y","80");
  texto.setAttribute("font-size","82");
  texto.setAttribute("text-anchor","middle");
  texto.textContent=k.slice(6);
  svg.append(texto);
}
export function simbolo(k) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 100 100");
  const use = document.createElementNS(svg.namespaceURI,"use");
  svg.append(use);
  ponerSimbolo(svg,k);
  return svg;
}

function muestra(m) {
  const caja = crear("div","mp-vista");
  const interior = crear("div","mp-interior");
  const marca = crear("span","mp-marca");
  const texto = crear("div","mp-texto");
  const detalle = crear("div","mp-detalle");
  interior.append(marca,texto,detalle);
  function actualizar() {
    caja.style.setProperty("--tema",m.color);
    caja.classList.toggle("mazo-oscuro",oscuro(m.color));
    marca.textContent = m.logo+" "+(m.nombre.trim()||"Mi mazo");
    caja.replaceChildren(...m.simbolos.map(simbolo),interior);
  }
  actualizar();
  return {caja,actualizar,texto,detalle};
}

function desplegable(titulo,...contenido) {
  const panel=crear("details","mp-seccion");
  panel.append(crear("summary","",titulo),...contenido);
  return panel;
}

function apariencia(m,p,cambio) {
  const vista = muestra(m);
  vista.caja.classList.add("mp-portada");
  const nombre = entrada(m.nombre,"Nombre del mazo");
  nombre.oninput = ()=>{m.nombre=nombre.value;refrescar();};
  const autor=entrada(m.autor??"","Nombre o @usuario");
  autor.readOnly=!!m.importado;
  if (autor.readOnly) autor.placeholder="Sin autor";
  else autor.oninput=()=>{m.autor=autor.value;refrescar();};
  const descripcion=crear("textarea");
  descripcion.rows=2;
  descripcion.maxLength=150;
  descripcion.placeholder="¿De qué va este mazo?";
  descripcion.value=m.descripcion??"";
  descripcion.oninput=()=>{m.descripcion=descripcion.value;cambio();};
  const logo = boton(m.logo,()=>{
    const menu = modal("Emoticono del mazo");
    const opciones = crear("div","mp-rejilla");
    function elegir(valor) {
      m.logo = logo.textContent = valor;
      refrescar();
      menu.cerrar();
    }
    for (const emoji of "🪩 🥳 🦄 🎓 🏠 🧃 🐸 💀 🥵 🍕 🎤 🚀 🐒 👑 🎲 🎭 🪐 🌶️ ⚽ ❤️ 🍻 🏝️ 😈 🦆".split(" ")) {
      opciones.append(boton(emoji,()=>elegir(emoji)));
    }
    const otro = entrada("","Otro emoji",24);
    menu.cuerpo.append(opciones,bloque(otro,boton("Usar",()=>{
      const valor = otro.value.trim();
      if (!valor || [...new Intl.Segmenter().segment(valor)].length!==1) return menu.error("Elige un único símbolo.");
      elegir(valor);
    })));
  },"mp-logo");
  logo.setAttribute("aria-label","Elegir emoticono");
  const paleta = crear("div","mp-paleta");
  const colores = ["#C6A7FF","#FF92BD","#FF8066","#FFD567","#D0FA54","#60E4BE","#6FBDFF"];
  const libre = entrada(m.color);
  libre.type="color";
  libre.setAttribute("aria-label","Color personalizado");
  libre.oninput=libre.onchange=()=>{
    if (m.color!==libre.value) {m.color=libre.value;refrescar();}
  };
  for (const c of colores) {
    const b = boton("",()=>{libre.value=m.color=c;refrescar();});
    b.style.background = c;
    b.setAttribute("aria-label","Color "+c);
    paleta.append(b);
  }
  const personalizado=crear("label","mp-color");
  personalizado.append(libre);
  paleta.append(personalizado);
  const signos = m.simbolos.map((s,i)=>{
    const b = boton("",()=>{
      const menu = modal("Símbolo "+(i+1));
      const rejilla = crear("div","mp-rejilla");
      for (const k of new Set([...Object.values(fondos).flat(),"#spark","emoji:"+m.logo])) {
        const opcion = boton("",()=>{
          m.simbolos[i]=k;
          refrescar();
          menu.cerrar();
        });
        opcion.setAttribute("aria-label",k);
        opcion.append(simbolo(k));
        rejilla.append(opcion);
      }
      const emoji=entrada("","Otro emoji",24);
      menu.cuerpo.append(rejilla,bloque(emoji,boton("Usar",()=>{
        const valor=emoji.value.trim();
        if (!valor || [...new Intl.Segmenter().segment(valor)].length!==1) return menu.error("Elige un único símbolo.");
        m.simbolos[i]="emoji:"+valor;
        refrescar();
        menu.cerrar();
      })));
    });
    b.setAttribute("aria-label","Cambiar símbolo "+(i+1));
    return b;
  });
  // Conservar los pesos extremos antiguos hasta que se cambie la selección.
  const frecuencia=selector(frecuencias,Math.max(0,Math.min(2,m.frecuencia-1)),i=>{m.frecuencia=i+1;cambio();});
  function portada() {
    vista.actualizar();
    const n=m.cartas.length;
    vista.texto.textContent=[m.autor?.trim(),m.editado?"Modificado":"",n+(n===1?" carta":" cartas")].filter(Boolean).join(" · ");
  }
  function refrescar() {
    signos.forEach((b,i)=>b.replaceChildren(simbolo(m.simbolos[i])));
    const personalizadoActivo=!colores.includes(m.color.toUpperCase());
    personalizado.classList.toggle("elegido",personalizadoActivo);
    personalizado.style.setProperty("--elegido",m.color);
    colores.forEach((c,i)=>paleta.children[i].setAttribute("aria-pressed",c===m.color.toUpperCase()));
    portada();
    cambio();
  }
  p.cuerpo.append(vista.caja,bloque(logo,nombre),
    desplegable("Autor y descripción",campo(m.importado?"Autor original":"Autor",autor),campo("Descripción",descripcion)),
    desplegable("Apariencia",crear("h3","","Color de fondo"),paleta,campo("Símbolos",bloque(...signos))));
  refrescar();
  return {portada,ajustes:desplegable("Ajustes avanzados",campo("Frecuencia",frecuencia))};
}

function editarLista(m,ctx,lista,hecho) {
  const p = modal(lista?"Editar lista":"Nueva lista");
  const nombre = entrada(lista?.nombre??"","Ej. Excusas");
  const valores = crear("textarea");
  valores.rows=6;
  valores.placeholder = "Escribe una opción por línea";
  valores.value = lista?.valores.join("\n")??"";
  p.cuerpo.append(campo("Nombre",nombre),campo("Opciones",valores),boton("Guardar lista",()=>{
    const n = nombre.value.trim();
    const clave = lista?.clave??n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
    if (!/^[a-z]/.test(clave) || /^(j\d+|c|t|todos)$/.test(clave) || (!lista && Object.hasOwn(diccionario(m,ctx.oficiales),clave))) {
      return p.error("Elige un nombre distinto que empiece por una letra.");
    }
    const opciones = [...new Set(valores.value.split("\n").map(v=>v.trim()).filter(Boolean))];
    if (!n || !opciones.length) return p.error("Completa el nombre y al menos una opción.");
    const datos = {clave,nombre:n,valores:opciones};
    if (lista) Object.assign(lista,datos);
    else m.listas.push(datos);
    p.cerrar();
    hecho(clave);
  },"principal"));
  if (lista) p.cuerpo.append(boton("Eliminar lista",async ()=>{
    if (m.cartas.some(c=>(c.texto+c.detalle).toLowerCase().includes("<"+lista.clave+">"))) return p.error("Quita esta palabra de las cartas antes de borrar la lista.");
    if (!await confirmar("¿Eliminar esta lista?","Eliminar")) return;
    m.listas.splice(m.listas.indexOf(lista),1);
    p.cerrar();
    hecho();
  },"peligro"));
}

// El mazo y sus cartas se confirman juntos. El borrador nunca entra en el sorteo.
export async function abrirEditor(m,ctx) {
  const clave = claveLocal("borrador_"+(ctx.existe?m.id:"nuevo"));
  for (const carta of m.cartas) { carta.hot = normalizarPicante(carta.hot); carta.humor=normalizarHumor(carta.humor); }
  const inicial = JSON.stringify(m);
  let pendiente, borrador;
  try { borrador = JSON.parse(localStorage.getItem(clave)); } catch {}
  if (borrador) {
    if (await confirmar("Hay un borrador de «"+(borrador.m.nombre||"Mi mazo")+"»","Continuar","Descartar")) {
      if (m.importado) Object.assign(borrador.m,{importado:true,autor:m.autor,editado:m.editado});
      m=borrador.m;
      pendiente=borrador.carta;
      for (const carta of m.cartas) { carta.hot = normalizarPicante(carta.hot); carta.humor=normalizarHumor(carta.humor); }
      if (pendiente) { pendiente.hot = normalizarPicante(pendiente.hot); pendiente.humor=normalizarHumor(pendiente.humor); }
    } else localStorage.removeItem(clave);
  }
  const p = modal(ctx.existe?"Editar mazo":"Nuevo mazo",true);
  function cambio(carta) {
    pendiente=carta;
    if (JSON.stringify(m)===inicial && !carta) {
      try { localStorage.removeItem(clave); } catch {}
      return;
    }
    try { localStorage.setItem(clave,JSON.stringify({m,carta})); }
    catch { p.error("No se pudo guardar el borrador. Guarda el mazo antes de salir."); }
  }
  p.salir = async ()=>{
    if (JSON.stringify(m)!==inicial && !await confirmar("¿Descartar los cambios del mazo?","Descartar")) return;
    try { localStorage.removeItem(clave); } catch {}
    p.cerrar();
  };
  const guardar = boton("Guardar",async ()=>{
    if (!m.nombre.trim()) return p.error("Ponle un nombre al mazo.");
    guardar.disabled=true;
    try {
      await ctx.cambiar({...m,nombre:m.nombre.trim(),autor:m.autor?.trim()??"",descripcion:m.descripcion?.trim()??""});
      try { localStorage.removeItem(clave); } catch {}
      p.cerrar();
    } catch { p.error("No se pudo guardar. Comprueba el espacio disponible."); }
    finally { guardar.disabled=false; }
  },"principal");
  p.cabecera.append(guardar);
  const {portada,ajustes}=apariencia(m,p,()=>cambio(pendiente));
  const cartas = crear("div","mp-lista");
  const listas = crear("div","mp-lista");
  const buscar = entrada("","Buscar cartas…",100);
  buscar.type="search";
  buscar.oninput = pintar;
  const total = crear("h3");
  const alta = boton("＋ Añadir carta",()=>editar(nuevaCarta()),"principal");
  p.cuerpo.append(bloque(total,alta),buscar,cartas,
    desplegable("Listas dinámicas",boton("＋ Nueva lista",()=>editarLista(m,ctx,null,actualizar)),listas),ajustes);
  function editar(carta) {
    editarCarta(m,structuredClone(carta),ctx,cambio,actualizar);
  }
  function actualizar() {
    cambio();
    pintar();
  }
  function pintar() {
    portada();
    total.textContent = "Cartas · "+m.cartas.length;
    buscar.hidden = m.cartas.length<5 && !buscar.value;
    cartas.replaceChildren();
    listas.replaceChildren();
    const palabras=diccionario(m,ctx.oficiales);
    for (const c of m.cartas) {
      if (!(c.texto+" "+c.detalle).toLowerCase().includes(buscar.value.toLowerCase())) continue;
      const b = boton("",()=>editar(c));
      const resumen=c.texto.replace(patron,s=>nombreEtiqueta(s,palabras));
      b.append(crear("span","",resumen));
      cartas.append(b);
    }
    for (const lista of m.listas) listas.append(boton(lista.nombre+" · "+lista.valores.length,
      ()=>editarLista(m,ctx,lista,actualizar)));
  }
  pintar();
  if (pendiente) editar(pendiente);
}

function elegirVariable(clase,actual,m,ctx,carta,insertar) {
  if (clase==="Jugador" && !actual && !/<j[1-9]\d?>/i.test(carta.texto+" "+carta.detalle)) {
    return insertar("<j1>");
  }
  const p = modal(clase);
  function elegir(k) {
    p.cerrar();
    insertar("<"+k+">");
  }
  const opciones = crear("div","mp-rejilla");
  p.cuerpo.append(opciones);
  if (clase==="Jugador") {
    const usados=new Set(Array.from((carta.texto+" "+carta.detalle).matchAll(/<j(\d+)>/gi),x=>Number(x[1]))
      .filter(n=>n>0 && n<=maxJugadores));
    opciones.classList.add("mp-jugadores");
    for (const n of [...usados].sort((a,b)=>a-b)) {
      opciones.append(boton("Jugador "+n,()=>elegir("j"+n),actual==="j"+n?"principal":""));
    }
    let libre=1;
    while (usados.has(libre)) libre++;
    if (libre<=maxJugadores) p.cuerpo.append(boton("＋ Añadir otro jugador",()=>elegir("j"+libre)));
    if (usados.size) p.cuerpo.append(crear("small","","Elige el mismo número para repetir el nombre."));
  } else if (clase==="Tiempo") {
    for (const s of [5,10,15,20,30,60]) opciones.append(boton(s+" s",()=>elegir("t:"+s),actual==="t:"+s?"principal":""));
    const segundos = numero(actual?.slice(2)||15,999);
    p.cuerpo.append(bloque(campo("Segundos",segundos),boton("Aplicar",()=>{
      if (!valido(segundos)) return p.error("Elige entre 1 y 999 segundos.");
      elegir("t:"+Number(segundos.value));
    })),boton("Solo texto, sin reloj",()=>{
      if (!valido(segundos)) return p.error("Elige entre 1 y 999 segundos.");
      p.cerrar();
      insertar(Number(segundos.value)+(Number(segundos.value)===1?" segundo":" segundos"));
    }));
    if (!actual) p.cuerpo.append(boton("Poner el reloj debajo de la carta",()=>{
      if (!valido(segundos)) return p.error("Elige entre 1 y 999 segundos.");
      p.cerrar();
      insertar("<t:"+Number(segundos.value)+">",true);
    }));
  } else if (clase==="Castigo") {
    const [a,b] = actual?.slice(2).split("-")??[];
    const fijo = numero(a||3), min = numero(a||2), max = numero(b||5);
    const cantidades=desplegable("Cantidad fija o al azar",
      bloque(campo("Fijo",fijo),boton("Aplicar",()=>valido(fijo)?elegir("c:"+Number(fijo.value)):p.error("Elige entre 1 y 99."))),
      bloque(campo("Mínimo",min),campo("Máximo",max),boton("Al azar",()=>{
        if (!valido(min)||!valido(max)||+min.value>+max.value) return p.error("Revisa el intervalo de 1 a 99.");
        elegir("c:"+Number(min.value)+"-"+Number(max.value));
      })));
    cantidades.open=!!a;
    p.cuerpo.append(boton("Automático según partida",()=>elegir("c"),"principal"),cantidades);
  } else {
    const buscar = entrada("","Buscar palabra…",64);
    const lista = crear("div","mp-lista");
    p.cuerpo.append(buscar,boton("＋ Crear lista",()=>editarLista(m,ctx,null,elegir)),lista);
    const limpio = s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    function pintar() {
      lista.replaceChildren();
      for (const grupo of [m.listas,Object.entries(ctx.oficiales).map(([clave,v])=>({
        clave,nombre:nombreLista(clave),valores:Object.values(v).filter(Array.isArray).flat(),hot:v.hot
      }))]) {
        if (!grupo.length) continue;
        lista.append(crear("h3","",grupo===m.listas?"Mis listas":"Flipp"));
        for (const l of grupo) {
          if (!limpio(l.nombre).includes(limpio(buscar.value))) continue;
          const b = boton("",()=>elegir(l.clave),"mp-opcion");
          b.append(crear("span","",l.nombre+(l.hot?" · Picante":"")),crear("small","",l.valores.slice(0,3).join(" · ")));
          lista.append(b);
        }
      }
    }
    buscar.oninput=pintar;
    pintar();
  }
  if (actual) p.cabecera.append(boton("Quitar",()=>{p.cerrar();insertar("");},"peligro"));
}

function nombreEtiqueta(s,listas) {
  const k=s.slice(1,-1).toLowerCase();
  switch (tipo(s,listas)) {
    case "Jugador": return k.toUpperCase();
    case "Tiempo": return (k.slice(2)||15)+" s";
    case "Castigo": return k==="c"?"Castigo":k.slice(2)+" cast.";
    case "Palabra": return listas[k].nombre??nombreLista(k);
    default: return s;
  }
}

// Las etiquetas conservan el marcador como texto. Así los índices del cursor
// coinciden con los del borrador, incluso al copiar o sustituir una selección.
function escribirCampo(nodo,valor,listas,cursor) {
  const partes = valor.split(patron);
  nodo.replaceChildren();
  let inicio=0, posicion;
  partes.forEach((s,i)=>{
    const fin=inicio+s.length;
    if (i%2) {
      const clase=tipo(s,listas);
      const etiqueta=crear("span","mp-token "+clase,s);
      etiqueta.contentEditable="false";
      etiqueta.dataset.nombre=nombreEtiqueta(s,listas);
      etiqueta.setAttribute("aria-label",etiqueta.dataset.nombre);
      nodo.append(etiqueta);
    } else {
      const t=document.createTextNode(s);
      nodo.append(t);
      if (cursor>=inicio && cursor<=fin) posicion=[t,cursor-inicio];
    }
    inicio=fin;
  });
  nodo.classList.toggle("vacio",!valor);
  if (cursor!==undefined) {
    nodo.focus({preventScroll:true});
    const sel=getSelection();
    sel.collapse(...(posicion??[nodo,nodo.childNodes.length]));
    const rect=sel.getRangeAt(0).getBoundingClientRect();
    if (rect.height && rect.bottom>nodo.getBoundingClientRect().bottom) nodo.scrollTop+=rect.height;
  }
}
function indices(nodo) {
  const sel=getSelection();
  if (!sel.rangeCount || !nodo.contains(sel.anchorNode) || !nodo.contains(sel.focusNode)) return null;
  const r=sel.getRangeAt(0);
  const antes=document.createRange();
  antes.selectNodeContents(nodo);
  antes.setEnd(r.startContainer,r.startOffset);
  const a=antes.toString().length;
  return [a,a+r.toString().length];
}

// El azar de la muestra es independiente de la memoria de partida.
function previsualizar(m,c,ctx,p) {
  const vista=muestra(m);
  const azar=new Map();
  const cfg=ctx.configuracion();
  const unidad=cfg.tipo==="personalizado" ? cfg.personalizado??"castigo" : cfg.tipo;
  const nivel=nivelEnTurno(cfg.intensidad,cfg.progresivo,1);
  const destacar=crearDestacador(cfg.personalizado);
  let nombres,reloj;
  function repartir() {
    nombres=[...ctx.jugadores];
    for (let i=nombres.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [nombres[i],nombres[j]]=[nombres[j],nombres[i]];
    }
    for (const n of ["Abel","Marta","Pablo","Lucía","Dani","Ana"]) if (!nombres.includes(n)) nombres.push(n);
    azar.clear();
  }
  repartir();
  function sorteo(k,n) {
    if (!azar.has(k)) azar.set(k,Math.random());
    return Math.floor(azar.get(k)*n);
  }
  function pintar() {
    const listas=diccionario(m,ctx.oficiales);
    function resolver(s,i) {
      if (!(i%2)) return {tipo:"texto",valor:s};
      const k=s.slice(1,-1).toLowerCase();
      switch (tipo(s,listas)) {
        case "Jugador": return k==="todos"?{tipo:"texto",valor:"Todos"}:{tipo:"jugador",valor:nombres[+k.slice(1)-1]??"J"+k.slice(1)};
        case "Tiempo": return {tipo:"timer",segundos:+k.slice(2)||15};
        case "Castigo": {
          const [a,b=a]=k==="c"?[nivel.min,nivel.max]:k.slice(2).split("-").map(Number);
          return {tipo:"texto",valor:formatoCastigo(unidad,a+sorteo(k,b-a+1))};
        }
        case "Palabra": {
          const grupos=listas[k];
          const opciones=[0,1,2,3].filter(h=>h<=cfg.humor).flatMap(h=>grupos[h]??[]);
          if (!opciones.length) opciones.push(...Object.values(grupos).filter(Array.isArray).flat());
          return {tipo:"palabra",clave:k,total:opciones.length,valor:opciones[sorteo(k,opciones.length)]??s};
        }
        default: return {tipo:"texto",valor:s};
      }
    }
    reloj?.cerrar();
    let usado=false;
    for (const destino of ["texto","detalle"]) {
      const partes=c[destino].split(patron).map(resolver);
      function temporizador(segundos) {
        if (usado) return crear("span","","⚠");
        usado=true;
        reloj=crearReloj(segundos,{ahora:()=>performance.now(),barra:crear("div"),alCambiar(){}});
        return reloj.boton;
      }
      const nodo=vista[destino];
      nodo.replaceChildren();
      for (const parte of partes) {
        const tramo=crear("span");
        destacar(tramo,"",[parte],temporizador);
        if (parte.tipo==="palabra" && parte.total>1) {
          tramo.className="mp-azar";
          tramo.title="Cambiar esta palabra";
          tramo.onclick=()=>{
            const n=parte.total;
            const siguiente=(sorteo(parte.clave,n)+1+Math.floor(Math.random()*(n-1)))%n;
            azar.set(parte.clave,(siguiente+.5)/n);
            pintar();
          };
          nodo.append(tramo);
        } else nodo.append(...tramo.childNodes);
      }
    }
    if (!c.texto) vista.texto.textContent="Tu carta aparecerá aquí";
  }
  const renovar=boton("⟳",()=>{repartir();pintar();});
  renovar.setAttribute("aria-label","Cambiar ejemplos");
  function abrir() {
    // La misma vista pasa a un diálogo de partida. El editor queda detrás, intacto.
    const grande=crear("dialog","dePartida mp-ampliada");
    grande.setAttribute("aria-label","Vista ampliada");
    const hueco=crear("div","mp-vista");
    const interior=vista.texto.parentElement;
    const posiciones=[...document.querySelectorAll("dialog.mp[open] .mp-cuerpo"),interior]
      .map(nodo=>[nodo,nodo.scrollTop]);
    document.activeElement?.blur();
    vista.caja.replaceWith(hueco);
    grande.append(vista.caja);
    document.body.append(grande);
    ampliar.textContent="×";
    ampliar.setAttribute("aria-label","Cerrar vista ampliada");
    ampliar.onclick=()=>grande.close();
    grande.onkeydown=e=>e.stopPropagation();
    const ajustar=()=>ajustarCarta(vista.caja,interior);
    const medidas=new ResizeObserver(ajustar);
    grande.onclose=()=>{
      medidas.disconnect();
      interior.style.removeProperty("--escala");
      hueco.replaceWith(vista.caja);
      grande.remove();
      ampliar.textContent="⛶";
      ampliar.setAttribute("aria-label","Ampliar vista");
      ampliar.onclick=abrir;
      for (const [nodo,y] of posiciones) nodo.scrollTop=y;
      ampliar.focus({preventScroll:true});
    };
    grande.showModal();
    interior.scrollTop=0;
    ajustar();
    medidas.observe(vista.caja);
  }
  const ampliar=boton("⛶",abrir);
  ampliar.setAttribute("aria-label","Ampliar vista");
  vista.caja.append(bloque(renovar,ampliar));
  p.d.addEventListener("close",()=>reloj?.cerrar());
  p.cabecera.after(vista.caja);
  pintar();
  return pintar;
}

function editarCarta(m,c,ctx,cambio,actualizar) {
  const indice=m.cartas.findIndex(x=>x.id===c.id);
  const inicial=JSON.stringify(indice<0?{...nuevaCarta(),id:c.id}:m.cartas[indice]);
  const p=modal(indice<0?"Nueva carta":"Editar carta",true);
  p.d.classList.add("mp-editor");
  const vista=previsualizar(m,c,ctx,p);
  let activo="texto",rango=[c.texto.length,c.texto.length];
  const campos={},pasados=[],futuros=[];
  const estado=()=>({texto:c.texto,detalle:c.detalle,activo,rango});
  const deshacer=boton("↶",()=>volver(pasados,futuros),"mp-icon");
  const rehacer=boton("↷",()=>volver(futuros,pasados),"mp-icon");
  deshacer.setAttribute("aria-label","Deshacer");
  rehacer.setAttribute("aria-label","Rehacer");
  const info=crear("small");
  const detalle=boton("＋ Añadir detalle",()=>mostrarDetalle(true),"mp-enlace");
  function mostrarDetalle(foco=false) {
    detalle.hidden=true;
    campos.detalle.hidden=false;
    if (foco) campos.detalle.focus();
  }
  function volver(origen,destino) {
    if (!origen.length) return;
    destino.push(estado());
    const anterior=origen.pop();
    ({activo,rango}=anterior);
    c.texto=anterior.texto;
    c.detalle=anterior.detalle;
    if (c.detalle || activo==="detalle") mostrarDetalle();
    for (const k of Object.keys(campos)) escribirCampo(campos[k],c[k],diccionario(m,ctx.oficiales),k===activo?rango[1]:undefined);
    refrescar();
  }
  function refrescar() {
    vista();
    cambio(c);
    deshacer.disabled=!pasados.length;
    rehacer.disabled=!futuros.length;
    p.error("");
    picante.disabled=false;
    picante.checked=!!c.hot;
    try {
      // Comprobar el requisito de las palabras sin alterar la elección manual.
      const carta=compilar(m,{...c,hot:0},ctx.oficiales);
      if (carta.hot) picante.checked=picante.disabled=true;
      const cfg=ctx.configuracion();
      const notas=["Desde "+carta.minJugadores+" jugadores"];
      if (carta.humor) notas.push(nivelesHumor[carta.humor-1].nombre);
      if (carta.hot) notas.push("Una palabra dinámica requiere Modo Picante");
      else if (c.hot) notas.push(cfg.hot?"Picante":"Requiere Modo Picante");
      if (carta.humor>cfg.humor) notas.push("Supera el humor actual");
      info.textContent=notas.join(" · ");
    } catch (e) { info.textContent=c.texto?e.message:""; }
  }
  function modificar(valor,pos,redibujar=true) {
    pasados.push(estado());
    if (pasados.length>100) pasados.shift();
    futuros.length=0;
    c[activo]=valor;
    rango=[pos,pos];
    const nodo=campos[activo];
    if (redibujar) escribirCampo(nodo,valor,diccionario(m,ctx.oficiales),pos);
    nodo.classList.toggle("vacio",!valor);
    refrescar();
  }
  function insertar(s) {
    const [a,b]=rango;
    const valor=c[activo];
    modificar(valor.slice(0,a)+s+valor.slice(b),a+s.length);
  }
  function elegir(clase,token) {
    const destino=activo, seleccion=[...rango];
    elegirVariable(clase,token?.slice(1,-1).toLowerCase(),m,ctx,c,(s,debajo)=>{
      activo=destino;
      rango=seleccion;
      if (debajo) {
        mostrarDetalle();
        activo="detalle";
        rango=[c.detalle.length,c.detalle.length];
        insertar((c.detalle?"\n":"")+s);
        return;
      }
      if (s && !token) {
        const antes=c[activo].slice(0,rango[0]);
        if (/[\p{L}\d>]$/u.test(antes)) s=" "+s;
        if (/^[\p{L}\d<]/u.test(c[activo].slice(rango[1]))) s+=" ";
      }
      insertar(s);
    });
  }
  function preparar(k,placeholder) {
    const nodo=campos[k]=crear("div","mp-escribir");
    nodo.contentEditable="true";
    nodo.setAttribute("role","textbox");
    nodo.setAttribute("aria-label",placeholder);
    nodo.dataset.placeholder=placeholder;
    escribirCampo(nodo,c[k],diccionario(m,ctx.oficiales));
    function recordar() {
      const pos=indices(nodo);
      if (pos) { activo=k;rango=pos; }
    }
    nodo.onfocus=()=>{activo=k;recordar();};
    nodo.onkeyup=nodo.onpointerup=nodo.onblur=recordar;
    nodo.onclick=e=>{
      if (!e.target.classList.contains("mp-token")) return;
      const r=document.createRange();
      r.selectNodeContents(nodo);
      r.setEndBefore(e.target);
      const a=r.toString().length;
      const token=e.target.textContent;
      activo=k;
      rango=[a,a+token.length];
      const clase=tipo(token,diccionario(m,ctx.oficiales));
      if (clase==="Error") insertar("");
      else elegir(clase,token);
    };
    nodo.onpaste=e=>{e.preventDefault();recordar();insertar(e.clipboardData.getData("text/plain"));};
    nodo.ondrop=e=>e.preventDefault();
    nodo.onbeforeinput=e=>{
      recordar();
      if (e.inputType.startsWith("format")) e.preventDefault();
      if (["insertParagraph","insertLineBreak"].includes(e.inputType)) {e.preventDefault();insertar("\n");}
      if (e.inputType==="deleteContentBackward" && rango[0]===rango[1]) {
        const token=c[k].slice(0,rango[0]).match(/<[^<>\n]+>$/);
        if (token) {e.preventDefault();rango=[token.index,rango[1]];insertar("");}
      }
    };
    nodo.oninput=e=>{
      activo=k;
      const s=nodo.textContent.replaceAll("\u00a0"," ");
      const pos=indices(nodo)?.[1]??s.length;
      modificar(s,pos,!e.isComposing && (!s || s.includes(">") && e.data?.includes(">")));
    };
    return nodo;
  }
  const texto=preparar("texto","Escribe tu carta…");
  const secundario=preparar("detalle","Detalle o castigo…");
  secundario.hidden=!c.detalle;
  detalle.hidden=!!c.detalle;
  const barra=crear("div","mp-barra");
  for (const [clase,signo] of [["Jugador","👤"],["Castigo","🍺"],["Tiempo","⏱"],["Palabra","🎲"]]) {
    const b=boton(clase,()=>{
      const pos=indices(campos[activo]);
      if (pos) rango=pos;
      elegir(clase);
    },clase);
    b.prepend(crear("span","",signo));
    barra.append(b);
  }
  const opciones=crear("details");
  const max=numero(c.max,maxJugadores,2);

  max.oninput=()=>{c.max=+max.value;refrescar();};
  const picante = crear("input");
  picante.type = "checkbox";
  picante.setAttribute("role","switch");
  picante.onchange = ()=>{c.hot=Number(picante.checked);refrescar();};
  const requisito = campo("Solo en Modo Picante",picante);
  requisito.classList.add("interruptor");
  opciones.append(crear("summary","","Opciones avanzadas"),
    bloque(campo("Humor",selector(["Neutro",...nivelesHumor.map(n=>n.nombre)],c.humor,i=>{c.humor=i;refrescar();})),
      requisito),
    campo("Máximo de jugadores",max));
  // Solo las cartas antiguas pueden tener un mínimo manual.
  if (c.min>2) {
    const min=numero(c.min,maxJugadores,2);
    min.oninput=()=>{c.min=+min.value;refrescar();};
    opciones.append(campo("Mínimo personalizado",min));
  }
  function guardar(otra) {
    if (!valido(max) || !Number.isInteger(c.min) || c.min<2 || c.min>maxJugadores) return p.error("Elige entre 2 y "+maxJugadores+" jugadores.");
    try { compilar(m,c,ctx.oficiales); } catch (e) { return p.error(e.message); }
    if (indice<0) m.cartas.push(c);
    else m.cartas[indice]=c;
    actualizar();
    p.cerrar();
    if (otra) editarCarta(m,nuevaCarta(),ctx,cambio,actualizar);
  }
  p.cabecera.append(boton("Listo",()=>guardar(false),"principal"));
  p.cuerpo.append(bloque(crear("h3","","Texto principal"),deshacer,rehacer),texto,detalle,secundario,info,opciones,
    boton(indice<0?"Añadir y crear otra":"Guardar y crear otra",()=>guardar(true)));
  if (indice>=0) p.cuerpo.append(boton("Eliminar carta",async ()=>{
    if (!await confirmar("¿Eliminar esta carta?","Eliminar")) return;
    m.cartas.splice(indice,1);
    actualizar();
    p.cerrar();
  },"peligro"));
  p.d.append(barra);
  barra.onpointerdown=()=>{
    const pos=indices(campos[activo]);
    if (pos) rango=pos;
  };
  const mantenerVisible=()=>{
    const nodo=campos[activo];
    if (document.activeElement===nodo) nodo.scrollIntoView({block:"nearest"});
  };
  const medidas=new ResizeObserver(mantenerVisible);
  medidas.observe(p.cuerpo);
  p.d.addEventListener("close",()=>medidas.disconnect());
  p.salir=async ()=>{
    if (JSON.stringify(c)!==inicial && !await confirmar("¿Descartar los cambios de esta carta?","Descartar")) return;
    actualizar();
    p.cerrar();
  };
  p.d.onkeydown=e=>{
    e.stopPropagation();
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="z") {e.preventDefault();(e.shiftKey?rehacer:deshacer).click();}
  };
  refrescar();
}
