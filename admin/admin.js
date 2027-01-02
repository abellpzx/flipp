import { region } from "../js/region.js";
import { msg, localizarDocumento } from "../locales/index.js";
import { $, abrirDialogo, animar, crear, pulso } from "../js/comun/interfaz.js";
import { guardarArchivo } from "../js/comun/archivos.js";
import { prepararBiblioteca } from "./biblioteca.js";
import { nombreMotivo, CLAVE, agrupar, crearCaptura, guardar, informe, leer, motivos } from "./revisiones.js";

// Reutilizar la interfaz de la misma versión, sin ejecutar de nuevo sus scripts.
export async function montarInterfaz() {
  const respuesta = await fetch("../index.html");
  if (!respuesta.ok) throw Error(msg.faltaLaInterfazDeFlipp);
  const base = new DOMParser().parseFromString(await respuesta.text(),"text/html");
  localizarDocumento(base);
  base.body.querySelectorAll("script").forEach(s=>s.remove());
  for (const uso of base.body.querySelectorAll('use[href^="./"]')) {
    uso.setAttribute("href",new URL(uso.getAttribute("href"),respuesta.url).href);
  }
  if (!base.getElementById("app")) throw Error(msg.interfazNoValida);
  document.body.prepend(...base.body.children);
  $("cargaAdmin").remove();
  const orden = crear("button","",msg.empezarPartidaEnOrden);
  orden.id = "btnOrden";
  orden.disabled = true;
  const biblioteca=crear("button","",msg.biblioteca);
  biblioteca.id="btnBibliotecaAdmin";
  biblioteca.type="button";
  const herramientas=crear("div","admin-lobby");
  herramientas.append(orden,biblioteca,$("abrirAdmin"));
  $("btnEmpezar").after(herramientas);
  $("versionAdmin").textContent=msg.flippAdmin+globalThis.FLIPP_VERSION;
  // Atajo exclusivo de la interfaz Admin.
  const version=crear("button");
  version.id="versionGenerales";
  version.type="button";
  $("versionGenerales").replaceWith(version);
  let toques=0, ultimo=0;
  version.onclick=()=>{
    const ahora=performance.now();
    toques=ahora-ultimo<800 ? toques+1 : 1;
    ultimo=ahora;
    if (toques===5) {
      toques=0;
      $("abrirAdmin").click();
    }
  };
  const barra = $("herramientasAdmin");
  document.querySelector("#partida header").append(barra);
  barra.prepend($("btnEfectos"));
  $("tituloBorrado").textContent = msg.borrarLosDatosDeJuegoDeAdmin;
  $("tituloBorrado").nextElementSibling.append(msg.lasRevisionesSeConservan);
  $("tituloBienvenida").textContent = msg.bienvenidoAFlippAdmin;
}

const fallo = msg.noSePudoGuardarCompruebaElEspacio2;
const comparar = (a,b)=>a.localeCompare(b,"es");

export function prepararRevision(datos) {
  const biblioteca=prepararBiblioteca(datos);
  const panel=$("panelAdmin"), editor=$("editarAdmin"), bandera=$("marcarAdmin");
  const categoria=$("categoriaAdmin"), filtro=$("filtroAdmin"), orden=$("ordenAdmin");
  let lista=[], errorLectura=false, actual, ficha, motivo, marcadas, cambiarTiempo, aviso, pulsacion;
  const buscar = r=>lista.find(m=>m.marca===r?.marca);

  function refrescar() {
    try { lista=leer(); errorLectura=false; }
    catch { errorLectura=true; }
    pintar();
  }

  function pintar() {
    $("cuentaAdmin").textContent=errorLectura ? "!" : new Set(lista.map(r=>r.id)).size;
    const marcada=!!buscar(actual);
    bandera.hidden=!actual;
    bandera.setAttribute("aria-pressed",String(marcada));
    bandera.setAttribute("aria-label",marcada ? msg.editarMarca : msg.marcarCarta);
    if (panel.open) listar();
  }

  function avisar(texto) {
    clearTimeout(aviso);
    $("avisoAdmin").textContent=texto;
    aviso=setTimeout(()=>$("avisoAdmin").textContent="",2600);
  }

  function guardarMarca(registro,quitar=false) {
    try { lista=guardar(registro,quitar); }
    catch {
      if (editor.open) $("errorAdmin").textContent=fallo;
      else avisar(fallo);
      return;
    }
    errorLectura=false;
    if (editor.open) editor.close();
    pintar();
    pulso();
    if (!panel.open) animar(bandera,[{scale:1},{scale:1.2},{scale:1}],220);
  }

  function mostrar(pantalla,ajustes,jugadores) {
    cancelarPulsacion();
    actual=pantalla.revision;
    if (actual && !actual.jugadores) {
      Object.assign(actual,{jugadores,humorElegido:ajustes.humor,hotElegido:ajustes.hot});
    }
    $("avisoAdmin").textContent="";
    pintar();
  }

  function elegirMotivo(valor) {
    motivo=valor;
    for (const b of $("motivosAdmin").children) b.setAttribute("aria-pressed",String(b.value===valor));
  }

  function editar(r) {
    ficha=buscar(r) ?? r;
    marcadas=new Set(ficha.marcadas);
    $("idAdmin").textContent=ficha.id+" · "+ficha.categoria+(ficha.tipo==="cierre" ? msg.cierre : "");
    $("ejemploAdmin").textContent=[ficha.texto,ficha.detalle,panel.open && ficha.pista].filter(Boolean).join("\n");
    $("contextoAdmin").textContent="v"+ficha.version+msg.ronda2+ficha.ronda+" · "+ficha.jugadores+
      msg.jugadoresHumor+ficha.humor+msg.cartaPicante+(ficha.hot ? msg.si : msg.no);
    elegirMotivo(ficha.motivo);
    $("notaAdmin").value=ficha.comentario;
    $("errorAdmin").textContent="";
    $("quitarAdmin").hidden=!buscar(r);
    const palabras=$("palabrasAdmin");
    palabras.replaceChildren();
    // Una misión o pista secreta solo se revisa desde el panel, fuera de la partida.
    const visibles=ficha.palabras.filter(p=>panel.open ||
      ficha.original.texto.includes(p.token) || ficha.original.detalle?.includes(p.token));
    if (visibles.length) palabras.append(crear("small","",msg.senalarPalabras));
    for (const {token,valor} of visibles) {
      const b=crear("button","",valor);
      b.setAttribute("aria-pressed",String(marcadas.has(token)));
      b.onclick=()=>{
        if (marcadas.has(token)) marcadas.delete(token);
        else {
          marcadas.add(token);
          if (motivo===motivos[0]) elegirMotivo("Palabra dinámica");
        }
        b.setAttribute("aria-pressed",String(marcadas.has(token)));
      };
      palabras.append(b);
    }
    editor.classList.toggle("dePartida",!panel.open);
    abrirDialogo(editor);
    editor.querySelector(".scroll").scrollTop=0;
    cambiarTiempo();
  }

  for (const nombre of motivos) {
    const b=crear("button","",nombreMotivo(nombre));
    b.value=nombre;
    b.onclick=()=>elegirMotivo(nombre);
    $("motivosAdmin").append(b);
  }
  editor.onclose=()=>cambiarTiempo();
  $("cancelarAdmin").onclick=()=>editor.close();
  $("guardarAdmin").onclick=()=>guardarMarca({...ficha,motivo,marcadas:[...marcadas],comentario:$("notaAdmin").value.trim()});
  $("quitarAdmin").onclick=()=>guardarMarca(ficha,true);

  let larga=false;
  function cancelarPulsacion() { clearTimeout(pulsacion); }
  bandera.onpointerdown=e=>{
    if (e.button!==0 || !e.isPrimary) return;
    larga=false;
    pulsacion=setTimeout(()=>{
      if (!actual || bandera.disabled || document.querySelector("dialog[open]")) return;
      larga=true;
      pulso();
      editar(actual);
    },500);
  };
  bandera.onpointerup=bandera.onpointercancel=bandera.onpointerleave=cancelarPulsacion;
  bandera.oncontextmenu=e=>e.preventDefault();
  bandera.onclick=e=>{
    if (!actual || (larga && e.detail)) return;
    if (buscar(actual) || e.shiftKey) editar(actual);
    else guardarMarca(actual);
  };

  function listar() {
    const categorias=[...new Set(lista.map(r=>r.categoria))].sort(comparar);
    const previa=categoria.value;
    categoria.replaceChildren(new Option(msg.categorias,""),...categorias.map(c=>new Option(c,c)));
    if (categorias.includes(previa)) categoria.value=previa;
    const filtrada=lista.filter(r=>(!categoria.value || categoria.value===r.categoria) &&
      (!filtro.value || filtro.value===r.motivo));
    const grupos=agrupar(filtrada,orden.value);
    const total=new Set(lista.map(r=>r.id)).size;
    $("totalAdmin").textContent=(categoria.value || filtro.value ? grupos.length+msg.de : "")+
      total+(total===1 ? msg.carta2 : msg.cartas2)+" · "+lista.length+(lista.length===1 ? msg.marca : msg.marcas);
    const contenedor=$("listaAdmin");
    const filas=document.createDocumentFragment();
    for (const grupo of grupos) {
      const {id,categoria}=grupo[0];
      const bloque=crear("section");
      bloque.append(crear("h3","",categoria+" · "+id+(grupo.length>1 ? " × "+grupo.length : "")));
      for (const r of grupo) {
        const b=crear("button","registro");
        const meta=crear("span","fila");
        meta.append(crear("strong","",nombreMotivo(r.motivo)),crear("time","",new Date(r.fecha).toLocaleDateString(region)));
        b.append(meta,crear("span","",(r.tipo==="cierre" ? msg.cierre2 : "")+r.texto));
        const valores=r.palabras.filter(p=>r.marcadas.includes(p.token)).map(p=>p.valor);
        if (valores.length) b.append(crear("em","",valores.join(" · ")));
        if (r.comentario) b.append(crear("span","comentario",r.comentario));
        b.onclick=()=>editar(r);
        bloque.append(b);
      }
      filas.append(bloque);
    }
    if (!grupos.length) filas.append(crear("p","vacia",lista.length ? msg.noHayMarcasConEstosFiltros :
      msg.tocaLaBanderaDuranteUnaPartidaPara));
    contenedor.replaceChildren(filas);
    $("estadoAdmin").textContent=errorLectura ? msg.noSeHanPodidoLeerLasMarcas :
      msg.soloEnEsteDispositivoElInformeIncluye;
    for (const id of ["exportarAdmin","copiarAdmin","vaciarAdmin"]) $(id).disabled=errorLectura || !lista.length;
  }

  filtro.add(new Option(msg.motivos,""));
  for (const v of motivos) filtro.add(new Option(nombreMotivo(v),v));
  categoria.onchange=filtro.onchange=orden.onchange=()=>{
    listar();
    $("listaAdmin").scrollTop=0;
  };
  $("abrirAdmin").onclick=$("verMarcadasAdmin").onclick=()=>{
    $("bibliotecaAdmin").close();
    abrirDialogo(panel);
    refrescar();
    $("listaAdmin").scrollTop=0;
  };
  $("cerrarAdmin").onclick=()=>panel.close();
  const confirmar=$("confirmarAdmin");
  $("vaciarAdmin").onclick=()=>abrirDialogo(confirmar);
  $("conservarAdmin").onclick=()=>confirmar.close();
  $("borrarAdmin").onclick=()=>{
    confirmar.close();
    try { localStorage.removeItem(CLAVE); refrescar(); }
    catch { $("estadoAdmin").textContent=msg.noSePudoVaciarLaLista; }
  };
  $("exportarAdmin").onclick=async()=>{
    const fecha=new Date().toISOString();
    const datos={app:msg.flippAdmin2,formato:1,fecha,marcas:lista};
    try {
      await guardarArchivo(new Blob([JSON.stringify(datos,null,2)],{type:"application/json"}),
        "flipp-revisiones-"+fecha.slice(0,10)+".json",panel);
    } catch(e) {
      if (e.name!=="AbortError") $("estadoAdmin").textContent=e.message;
    }
  };
  $("copiarAdmin").onclick=async()=>{
    const texto=informe(lista);
    try {
      await navigator.clipboard.writeText(texto);
      $("estadoAdmin").textContent=msg.informeCompletoCopiado;
    } catch {
      const dialogo=$("textoAdmin"), campo=dialogo.querySelector("textarea");
      campo.value=texto;
      dialogo.querySelector("button").onclick=()=>dialogo.close();
      abrirDialogo(dialogo);
      campo.select();
    }
  };
  window.addEventListener("storage",e=>{ if (!e.key || e.key===CLAVE) refrescar(); });
  refrescar();
  return {botonOrden:document.querySelector('#btnOrden'),capturar:crearCaptura(datos),mostrar,bloquear:valor=>{ bandera.disabled=valor; },
    bloquearReinicio:valor=>{$("reiniciarCartaAdmin").disabled=valor},
    alElegirCarta:fn=>biblioteca.alElegir(fn),
    alReiniciar:fn=>{$("reiniciarCartaAdmin").onclick=fn},
    editando:()=>editor.open,alEditar:fn=>{ cambiarTiempo=fn; }};
}
