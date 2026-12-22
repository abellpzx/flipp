// El ángulo solo elige el sentido del giro. En iOS puede cambiar antes
// que el tamaño de la ventana, o no cambiar si el sistema bloquea el giro.
export function calcularVista({ancho,alto,angulo,movil,escribiendo}, anterior) {
  // Algunos teclados reducen incluso el área de layout. Mantener el eje
  // hasta recuperar la altura, salvo que cambie también el ancho.
  const teclado = anterior && Math.abs(anterior.ancho-ancho) < 2 &&
    (escribiendo || anterior.teclado) && alto < anterior.alturaBase-2;
  const vertical = teclado ? anterior.vertical : ancho <= alto;
  // Al volver de horizontal, iOS puede indicar 0° con el ancho anterior.
  // Evitar que el menú se dé la vuelta durante ese intervalo.
  const inverso = angulo === -90 || angulo === 270 ||
    (angulo !== 90 && angulo !== -270 && anterior?.menu === 90);
  return {
    ancho, vertical, teclado:!!teclado, alturaBase:teclado ? anterior.alturaBase : alto,
    menu:movil && !vertical ? (inverso ? 90 : -90) : 0,
    partida:vertical ? 90 : 0
  };
}

let sincronizar = () => {};
export function actualizarOrientacion() {
  sincronizar();
}

export function iniciarOrientacion() {
  const raiz = document.documentElement;
  const app = document.getElementById("app");
  const partida = document.getElementById("partida");
  const gestion = document.getElementById("gestion");
  const dialogos = document.querySelectorAll("dialog");
  const tactil = matchMedia("(pointer:coarse)");
  const visual = window.visualViewport;
  let vista, pendiente, frame, restante;

  function girar(elemento,angulo) {
    if (elemento.dataset.giro !== String(angulo)) elemento.dataset.giro = angulo;
  }

  function aplicar() {
    // Los diálogos nativos se dibujan fuera de #app en la capa superior.
    if (!vista) return;
    const giro = partida.hidden ? vista.menu : vista.partida;
    girar(app,giro);
    for (const dialogo of dialogos) {
      const editar = dialogo.id === "dialogoSalir" && !gestion.hidden;
      girar(dialogo,editar ? vista.menu : giro);
    }
  }

  function medir() {
    frame = 0;
    const ancho = window.innerWidth, alto = window.innerHeight;
    if (!ancho || !alto || (vista && document.hidden)) return;
    const nueva = calcularVista({
      ancho,alto,angulo:window.orientation ?? screen.orientation?.angle ?? 0,
      movil:tactil.matches || !!navigator.standalone,
      escribiendo:document.activeElement?.type === "text"
    },vista);
    // Descartar medidas transitorias de un solo fotograma durante un giro.
    const cambio = vista && (vista.vertical !== nueva.vertical || vista.menu !== nueva.menu);
    if (cambio && restante > 0 && (pendiente?.menu !== nueva.menu || pendiente?.partida !== nueva.partida)) {
      pendiente = nueva;
    } else {
      vista = nueva;
      pendiente = null;
      // Ignorar el viewport antiguo durante un giro y respetar el zoom del navegador.
      const visible = (nueva.teclado || document.activeElement?.type === "text") && visual && Math.abs(visual.width-ancho)<2 && visual.height>0 && visual.scale===1;
      const altura = visible ? Math.min(alto,visual.height) : alto;
      const y = visible ? Math.max(0,Math.min(alto-altura,visual.offsetTop)) : 0;
      raiz.style.setProperty("--ventana-ancho",ancho+"px");
      raiz.style.setProperty("--ventana-alto",altura+"px");
      raiz.style.setProperty("--desplazamiento",y+"px");
      const eje = vista.vertical ? "vertical" : "horizontal";
      if (raiz.dataset.eje !== eje) raiz.dataset.eje = eje;
      aplicar();
    }
    if (restante > 0) {
      restante--;
      frame = requestAnimationFrame(medir);
    }
  }

  function revisar() {
    restante = 3;
    if (!frame) frame = requestAnimationFrame(medir);
  }

  sincronizar = () => { aplicar(); revisar(); };
  restante = 0;
  medir();
  for (const tipo of ["resize","orientationchange","pageshow","focus"]) window.addEventListener(tipo,revisar);
  for (const tipo of ["focusin","focusout","visibilitychange"]) document.addEventListener(tipo,revisar);
  screen.orientation?.addEventListener?.("change",revisar);
  tactil.addEventListener?.("change",revisar);
  visual?.addEventListener("resize",revisar);
  visual?.addEventListener("scroll",revisar);
}
