import { msg } from "../../locales/index.js";
import { $, crear, iconoUI, abrirDialogo } from "../comun/interfaz.js";
import { dialogoVertical } from "../comun/orientacion.js";
import { limiteNombre } from "../almacenamiento/preajustes.js";

// Reservado para una futura versión; conserva los modos guardados.
export const modosGuardadosActivos = false;

export function prepararPreajustes({tipo,almacen,actual,aplicar,describir,disponible=()=>true,valido,alCambiar=()=>{}}) {
  if (!modosGuardadosActivos) return;
  const entrada=$("misModos");
  entrada.hidden=false;
  entrada.querySelector("span").textContent=msg.misModos;
  const dialogo=crear("dialog","menuModal preajustes");
  dialogo.id="preajustes-"+tipo;
  const cabecera=crear("header","fila");
  const titulo=crear("h2","",msg.misModos);
  titulo.id="titulo-"+dialogo.id;
  dialogo.setAttribute("aria-labelledby",titulo.id);
  entrada.setAttribute("aria-controls",dialogo.id);

  function boton(texto,accion,clase="",icono) {
    const b=crear("button",clase,texto);
    b.type="button";
    if (icono) b.prepend(iconoUI(icono));
    b.onclick=accion;
    return b;
  }
  const cerrar=boton("",()=>dialogo.close(),"cerrarPreajustes","cerrar");
  cerrar.setAttribute("aria-label",msg.cerrar);
  cabecera.append(titulo,cerrar);
  const contenido=crear("div","contenidoPreajustes");
  const estado=crear("p","estadoPreajustes");
  estado.setAttribute("role","status");
  dialogo.append(cabecera,contenido,estado);
  dialogoVertical(dialogo);
  document.body.append(dialogo);

  function mostrarLista() {
    estado.textContent="";
    contenido.replaceChildren();
    const lista=crear("ul","listaPreajustes");
    for (const item of almacen.listar(tipo)) {
      const fila=crear("li","filaPreajuste");
      const detalle=crear("span");
      detalle.append(crear("strong","",item.nombre),crear("small","",describir(item)));
      const usar=boton(msg.usarPreajuste,()=>{
        if (!disponible(item)) return;
        aplicar(item);
        dialogo.close();
      },"usarPreajuste");
      usar.setAttribute("aria-label",msg.usarPreajuste+" "+item.nombre);
      usar.disabled=!disponible(item);
      if (usar.disabled) usar.title=msg.mazosNoDisponibles;
      const editar=boton("",()=>formulario(item),"editarPreajuste","editar");
      editar.setAttribute("aria-label",msg.modificar+" "+item.nombre);
      if (usar.disabled) detalle.append(crear("small","preajusteNoDisponible",msg.mazosNoDisponibles));
      fila.append(detalle,usar,editar);
      lista.append(fila);
    }
    const nuevo=boton(msg.guardarModoActual,()=>formulario(),"nuevoPreajuste","anadir");
    nuevo.disabled=!valido(actual());
    if (!lista.children.length) contenido.append(crear("p","vacioPreajustes",msg.sinModosGuardados));
    contenido.append(nuevo,lista);
    if (nuevo.disabled) contenido.append(crear("small","ayudaPreajustes",msg.seleccionaUnMazo));
  }
  function formulario(item) {
    estado.textContent="";
    contenido.replaceChildren();
    const form=crear("form","formPreajuste");
    const etiqueta=crear("label","",msg.nombre);
    const campo=crear("input");
    campo.required=true;
    campo.maxLength=limiteNombre;
    campo.value=item?.nombre ?? "";
    campo.autocomplete="off";
    etiqueta.append(campo);
    const resumen=crear("p","resumenPreajuste",describir(item ?? actual()));
    const acciones=crear("div","acciones");
    const cancelar=boton(msg.cancelar,mostrarLista);
    const guardar=crear("button","guardarPreajuste",msg.guardar);
    guardar.type="submit";
    acciones.append(cancelar,guardar);
    form.append(etiqueta,resumen);
    let reemplazar;
    if (item) {
      const label=crear("label","reemplazarPreajuste");
      reemplazar=crear("input");
      reemplazar.type="checkbox";
      reemplazar.disabled=!valido(actual());
      label.append(reemplazar,document.createTextNode(msg.actualizarConSeleccionActual));
      reemplazar.onchange=()=>{ resumen.textContent=describir(reemplazar.checked ? actual() : item); };
      form.append(label);
    }
    form.append(acciones);
    if (item) {
      const borrar=boton(msg.eliminar,()=>{
        borrar.textContent=msg.confirmarEliminarPreajuste;
        borrar.onclick=()=>{
          if (!almacen.eliminar(tipo,item)) { estado.textContent=msg.errorGuardarPreajuste; return; }
          alCambiar();
          mostrarLista();
        };
      },"eliminarPreajuste","borrar");
      form.append(borrar);
    }
    form.onsubmit=e=>{
      e.preventDefault();
      const resultado=almacen.guardar(tipo,{...(item && !reemplazar.checked ? item : actual()),nombre:campo.value},item);
      if (resultado!=="ok") {
        estado.textContent={nombre:msg.nombrePreajusteRepetido,mezcla:msg.mezclaYaGuardada,invalido:msg.nombrePreajusteInvalido,almacen:msg.errorGuardarPreajuste}[resultado];
        return;
      }
      alCambiar();
      mostrarLista();
    };
    contenido.append(form);
    campo.focus();
  }
  entrada.onclick=()=>{
    $("nombreJugador").blur();
    mostrarLista();
    abrirDialogo(dialogo);
  };
}
