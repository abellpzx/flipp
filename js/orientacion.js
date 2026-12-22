export async function solicitarVertical(orientacion) {
  try {
    await orientacion?.lock?.("portrait-primary");
  } catch {
    // Si requiere pantalla completa o no hay permiso, el aviso guía al jugador.
  }
}

export function iniciarOrientacion() {
  const aviso = document.getElementById("avisoRotacion");
  if (!navigator.standalone && !matchMedia("(pointer:coarse)").matches) return aviso;

  const horizontal = matchMedia("(orientation:landscape)");
  function comprobar() {
    // Algunos teclados acortan la ventana sin girar el móvil.
    const teclado = document.activeElement?.type === "text" &&
      innerWidth <= Math.min(screen.width,screen.height) + 1;
    if (horizontal.matches && !teclado) {
      if (!aviso.open) aviso.showModal();
    } else if (aviso.open) aviso.close();
  }

  aviso.oncancel = evento => evento.preventDefault();
  horizontal.addEventListener("change",comprobar);
  window.addEventListener("pageshow",comprobar);
  if (/Android/i.test(navigator.userAgent)) solicitarVertical(screen.orientation);
  comprobar();
  return aviso;
}
