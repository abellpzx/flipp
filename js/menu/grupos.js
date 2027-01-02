import { msg } from "../../locales/index.js";
import { $, crear, iconoUI, abrirDialogo, pulso } from "../comun/interfaz.js";
import { dialogoVertical } from "../comun/orientacion.js";
import { coloresGrupo, limiteNombre } from "../almacenamiento/preajustes.js";

export function prepararGrupos({almacen,jugadores,aplicar}) {
  const entrada=$("misGrupos");
  const dialogo=crear("dialog","menuModal gruposSheet");
  dialogo.id="preajustes-grupos";
  const cabecera=crear("header","fila");
  const titulo=crear("h2","",msg.misGrupos);
  titulo.id="titulo-grupos";
  dialogo.setAttribute("aria-labelledby",titulo.id);
  // El fondo del diálogo recibe los toques exteriores. Solo cerrar si el gesto
  // comienza y termina fuera, nunca al arrastrar una lista hacia el exterior.
  let toqueExterior=false;
  const fuera=e=>{
    const r=dialogo.getBoundingClientRect();
    return e.target===dialogo && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom);
  };
  dialogo.addEventListener("pointerdown",e=>{toqueExterior=e.isPrimary && fuera(e);});
  dialogo.addEventListener("pointercancel",()=>{toqueExterior=false;});
  dialogo.addEventListener("click",e=>{
    if (toqueExterior && fuera(e)) dialogo.close();
    toqueExterior=false;
  });
  entrada.setAttribute("aria-controls",dialogo.id);
  const contenido=crear("div","contenidoGrupos");
  const estado=crear("p","estadoPreajustes");
  estado.setAttribute("role","status");

  function boton(texto,accion,clase="",icono) {
    const b=crear("button",clase,texto);
    b.type="button";
    if (icono) b.append(iconoUI(icono));
    b.onclick=accion;
    return b;
  }
  const cerrar=boton("",()=>dialogo.close(),"cerrarPreajustes","cerrar");
  cerrar.setAttribute("aria-label",msg.cerrar);
  cabecera.append(titulo,cerrar);
  dialogo.append(cabecera,contenido,estado);
  dialogoVertical(dialogo);
  document.body.append(dialogo);

  function actualizarSelector() {
    const grupo=almacen.grupoActivo();
    entrada.hidden=false;
    entrada.style.setProperty("--color-grupo",grupo.color);
    entrada.querySelector("span").textContent=grupo.nombre;
    entrada.setAttribute("aria-label",msg.misGrupos+": "+grupo.nombre);
    entrada.title=grupo.nombre;
  }
  function cargarGrupo() {
    actualizarSelector();
    aplicar(almacen.grupoActivo());
  }
  function cantidad(grupo) {
    const n=grupo.jugadores.length;
    return n===0 ? msg.grupoVacio : n===1 ? msg.grupoUnJugador : n+msg.jugadores;
  }
  function mostrarLista() {
    titulo.textContent=msg.misGrupos;
    estado.textContent="";
    contenido.replaceChildren();
    const lista=crear("ul","listaGrupos");
    for (const grupo of almacen.listar("grupos")) {
      const activo=grupo.id===almacen.grupoActivo().id;
      const fila=crear("li","filaGrupo");
      fila.style.setProperty("--color-grupo",grupo.color);
      fila.classList.toggle("activo",activo);
      const usar=boton("",()=>{
        if (!almacen.activarGrupo(grupo.id)) { estado.textContent=msg.errorGuardarPreajuste; return; }
        pulso();
        cargarGrupo();
        dialogo.close();
      },"usarGrupo");
      usar.setAttribute("aria-pressed",String(activo));
      usar.setAttribute("aria-label",msg.usarPreajuste+" "+grupo.nombre+", "+cantidad(grupo));
      const detalle=crear("span","detalleGrupo");
      detalle.append(crear("strong","",grupo.nombre),crear("small","",cantidad(grupo)));
      if (grupo.jugadores.length) detalle.append(crear("small","nombresGrupo",grupo.jugadores.join(", ")));
      usar.append(detalle);
      if (activo) {
        const marca=crear("span","grupoMarca");
        marca.append(iconoUI("check"));
        usar.append(marca);
      }
      const editar=boton("",()=>formulario(grupo),"editarGrupo","mas");
      editar.setAttribute("aria-label",msg.modificar+" "+grupo.nombre);
      fila.append(usar,editar);
      lista.append(fila);
    }
    const nuevo=boton(msg.nuevoGrupo,()=>formulario(),"nuevoGrupo","anadir");
    const descripcion=crear("p","descripcionGrupos",msg.gruposConPlus);
    const marca=crear("span","flippPlusModo","flipp");
    marca.append(crear("i","simboloPlus","+"));
    descripcion.append(marca);
    contenido.append(descripcion,lista,nuevo);
    contenido.scrollTop=0;
    if (dialogo.open) nuevo.focus({preventScroll:true});
  }
  function formulario(grupo) {
    titulo.textContent=grupo ? msg.editarGrupo : msg.nuevoGrupo;
    estado.textContent="";
    contenido.replaceChildren();
    const form=crear("form","formPreajuste formGrupo");
    const etiqueta=crear("label","",msg.nombre);
    const campo=crear("input");
    campo.required=true;
    campo.maxLength=limiteNombre;
    campo.value=grupo?.nombre ?? "";
    campo.autocomplete="off";
    campo.enterKeyHint="done";
    campo.autocapitalize="sentences";
    etiqueta.append(campo);
    const leyenda=crear("fieldset","coloresGrupo");
    leyenda.append(crear("legend","",msg.colorDelGrupo));
    let color=grupo?.color ?? almacen.siguienteColor();
    const nombresColor=msg.coloresGrupo.split(",");
    const muestras=coloresGrupo.map((tono,i)=>{
      const muestra=boton("",()=>{
        color=tono;
        seleccionarColor();
      },"muestraGrupo");
      muestra.style.setProperty("--color-grupo",tono);
      muestra.setAttribute("aria-label",nombresColor[i]);
      muestra.append(iconoUI("check"));
      leyenda.append(muestra);
      return muestra;
    });
    function seleccionarColor() {
      muestras.forEach((m,i)=>m.setAttribute("aria-pressed",String(color===coloresGrupo[i])));
      campo.style.setProperty("--color-grupo",color);
    }
    seleccionarColor();
    form.append(etiqueta,leyenda);
    let copiar;
    if (!grupo && jugadores.length) {
      const label=crear("label","reemplazarPreajuste");
      copiar=crear("input");
      copiar.type="checkbox";
      label.append(copiar,document.createTextNode(msg.copiarJugadoresGrupo));
      form.append(label);
    }
    const acciones=crear("div","acciones");
    acciones.append(boton(msg.cancelar,mostrarLista));
    const guardar=crear("button","guardarPreajuste",msg.guardar);
    guardar.type="submit";
    acciones.append(guardar);
    form.append(acciones);
    if (grupo && almacen.listar("grupos").length>1) {
      const borrar=boton(msg.eliminar,()=>{
        borrar.textContent=msg.confirmarEliminarPreajuste;
        borrar.onclick=()=>{
          const eraActivo=almacen.grupoActivo().id===grupo.id;
          if (!almacen.eliminarGrupo(grupo.id)) { estado.textContent=msg.errorGuardarPreajuste; return; }
          if (eraActivo) cargarGrupo();
          mostrarLista();
        };
      },"eliminarPreajuste","borrar");
      form.append(borrar);
    }
    form.onsubmit=e=>{
      e.preventDefault();
      const resultado=almacen.guardarGrupo({nombre:campo.value,color,
        jugadores:grupo?.jugadores ?? (copiar?.checked ? [...jugadores] : [])},grupo?.id);
      if (resultado!=="ok") {
        estado.textContent=resultado==="nombre" ? msg.nombrePreajusteRepetido :
          resultado==="invalido" ? msg.nombrePreajusteInvalido : msg.errorGuardarPreajuste;
        return;
      }
      if (!grupo) {
        cargarGrupo();
        dialogo.close();
      } else {
        actualizarSelector();
        mostrarLista();
      }
    };
    contenido.append(form);
    contenido.scrollTop=0;
    // Terminar la entrada del panel antes de que el teclado reajuste el viewport.
    for (const animacion of dialogo.getAnimations?.() ?? []) animacion.finish();
    campo.focus({preventScroll:true});
    ajustarAltura();
  }
  entrada.onclick=()=>{
    $("nombreJugador").blur();
    mostrarLista();
    abrirDialogo(dialogo);
  };
  // En móvil el teclado puede reducir solo la ventana visual.
  function ajustarAltura() {
    if (!dialogo.open || !window.visualViewport) return;
    const v=window.visualViewport;
    dialogo.style.setProperty("--alto-grupos",v.height+"px");
    dialogo.classList.toggle("tecladoGrupo",v.height<520 && contenido.querySelector(".formGrupo")!==null);
    dialogo.style.setProperty("--desfase-grupos",Math.max(0,window.innerHeight-v.height-v.offsetTop)+"px");
  }
  window.visualViewport?.addEventListener("resize",ajustarAltura);
  window.visualViewport?.addEventListener("scroll",ajustarAltura);
  entrada.addEventListener("click",ajustarAltura);
  dialogo.addEventListener("close",()=>{ toqueExterior=false; dialogo.classList.remove("tecladoGrupo"); });
  actualizarSelector();
  almacen.persistir();
  return {actualizarSelector};
}
