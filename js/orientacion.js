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
  let pendiente;

  // En la PWA de iOS, al volver a vertical el documento puede quedar desplazado
  // bajo la barra de estado. Esperar al final del giro sin vigilar cada resize.
  function recuperarVista() {
    let altura, desde;
    const inicio = performance.now();
    function medir(t) {
      if (horizontal.matches || document.hidden) return;
      if (altura !== innerHeight) {
        altura = innerHeight;
        desde = t;
      }
      if (t - desde < 100 && t - inicio < 600) {
        pendiente = requestAnimationFrame(medir);
        return;
      }
      if (document.activeElement?.type === "text" && window.visualViewport?.height < altura) return;
      window.scrollTo(0,0);
      document.body.scrollTop = 0;
      const app = document.getElementById("app");
      // Forzar el recálculo y restaurar el CSS antes de pintar el fotograma.
      const original = app.style.height;
      app.style.height = "calc(100dvh - 1px)";
      void app.offsetHeight;
      app.style.height = original;
    }
    pendiente = requestAnimationFrame(medir);
  }

  function comprobar() {
    // Algunos teclados acortan la ventana sin girar el móvil.
    const teclado = document.activeElement?.type === "text" &&
      innerWidth <= Math.min(screen.width,screen.height) + 1;
    if (horizontal.matches && !teclado) {
      if (pendiente) cancelAnimationFrame(pendiente);
      if (!aviso.open) aviso.showModal();
    } else if (aviso.open) {
      aviso.close();
      if (navigator.standalone && !horizontal.matches) recuperarVista();
    }
  }

  aviso.oncancel = evento => evento.preventDefault();
  horizontal.addEventListener("change",comprobar);
  window.addEventListener("pageshow",comprobar);
  if (/Android/i.test(navigator.userAgent)) solicitarVertical(screen.orientation);
  comprobar();
  return aviso;
}
