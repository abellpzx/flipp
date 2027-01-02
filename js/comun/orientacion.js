// El aviso de preparación no cambia de pantalla ni cierra los diálogos.
export function dialogoVertical(dialogo) {
  if (dialogo.hasAttribute("data-vertical")) return;
  const aviso=document.getElementById("girarMenu").cloneNode(true);
  aviso.removeAttribute("id");
  dialogo.setAttribute("data-vertical","");
  dialogo.append(aviso);
}

let preparado=false;
export function prepararOrientacion() {
  if (preparado) return;
  preparado=true;
  for (const id of ["avanceMazo","guiaCategorias","dialogoBienvenida","dialogoRegion","dialogoNovedades","dialogoSoporte","confirmarHistorial","confirmarBorrado","avisoIOS","actualizacion","recuperacion"]) {
    const dialogo=document.getElementById(id);
    if (dialogo) dialogoVertical(dialogo);
  }
  const paisaje=matchMedia("(orientation: landscape)");
  const tactil=matchMedia("(any-pointer: coarse)");
  function actualizar() {
    // El teclado puede hacer que un viewport vertical parezca horizontal.
    const campo=document.activeElement?.matches("textarea,input:not([type=checkbox]):not([type=radio]),[contenteditable=true]");
    const fisica=typeof window.orientation==="number"
      ? Math.abs(window.orientation)===90
      : screen.orientation?.type?.startsWith("landscape");
    const giro=tactil.matches && paisaje.matches && (fisica ?? !campo);
    document.documentElement.classList.toggle("giroPreparacion",giro);
  }
  paisaje.addEventListener("change",actualizar);
  tactil.addEventListener("change",actualizar);
  screen.orientation?.addEventListener("change",actualizar);
  window.addEventListener("orientationchange",actualizar);
  window.addEventListener("resize",actualizar);
  document.addEventListener("focusin",actualizar);
  document.addEventListener("focusout",()=>setTimeout(actualizar,0));
  actualizar();
}
