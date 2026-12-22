// El teclado puede reducir el alto sin girar el dispositivo.
export function calcularVista({ancho,alto,escribiendo},anterior) {
  const teclado = anterior && Math.abs(anterior.ancho-ancho)<2 &&
    (escribiendo || anterior.teclado) && alto < anterior.alturaBase-2;
  return {
    ancho, vertical:teclado ? anterior.vertical : ancho<=alto,
    teclado:!!teclado, alturaBase:teclado ? anterior.alturaBase : alto
  };
}

export async function solicitarVertical(orientacion) {
  try {
    await orientacion?.lock?.("portrait-primary");
  } catch {
    // Si requiere pantalla completa o no hay permiso, se usa el diseño adaptable.
  }
}

export function iniciarOrientacion() {
  const raiz = document.documentElement;
  const visual = window.visualViewport;
  let vista, frame;

  function medir() {
    frame = 0;
    const ancho = window.innerWidth, alto = window.innerHeight;
    if (!ancho || !alto || (vista && document.hidden)) return;
    const escribiendo = document.activeElement?.type === "text";
    vista = calcularVista({ancho,alto,escribiendo},vista);
    // Fuera de la edición, ignorar offsets residuales del teclado de iOS.
    const visible = (vista.teclado || escribiendo) && visual &&
      Math.abs(visual.width-ancho)<2 && visual.height>0 && visual.scale===1;
    const altura = visible ? Math.min(alto,visual.height) : alto;
    const y = visible ? Math.max(0,Math.min(alto-altura,visual.offsetTop)) : 0;
    raiz.style.setProperty("--ventana-ancho",ancho+"px");
    raiz.style.setProperty("--ventana-alto",altura+"px");
    raiz.style.setProperty("--desplazamiento",y+"px");
    const eje = vista.vertical ? "vertical" : "horizontal";
    if (raiz.dataset.eje !== eje) raiz.dataset.eje = eje;
  }

  function revisar() {
    if (!frame) frame = requestAnimationFrame(medir);
  }

  medir();
  for (const tipo of ["resize","pageshow","focus"]) window.addEventListener(tipo,revisar);
  for (const tipo of ["focusin","focusout","visibilitychange"]) document.addEventListener(tipo,revisar);
  visual?.addEventListener("resize",revisar);
  visual?.addEventListener("scroll",revisar);
  if (/Android/i.test(navigator.userAgent)) solicitarVertical(screen.orientation);
}
