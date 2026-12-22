const raiz = document.documentElement;
const prueba = raiz.dataset.prueba;
const instalada = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
const panel = document.getElementById("panel");
const nombre = panel.getAttribute("aria-label");
const $ = id => document.getElementById(id);
if (instalada) {
  raiz.classList.add("instalada");
  if (prueba !== "C") document.querySelector('meta[name="viewport"]').content += ", maximum-scale=1, user-scalable=no";
}

panel.innerHTML = `
  <header id="cabecera"><b>flipp<span>.</span></b>
    <div><strong>Prueba ${prueba}</strong><small>${instalada ? "App instalada" : "Navegador"}</small></div>
  </header>
  <section id="datos">
    <h1>${nombre}</h1>
    <p id="estado" role="status">Abre la prueba en vertical.</p>
    <table aria-label="Medidas en píxeles CSS">
      <thead><tr><th>Píxeles CSS</th><th>Inicio</th><th>Vuelta</th><th>Ahora</th></tr></thead>
      <tbody id="filas"></tbody>
    </table>
    <p id="ayuda">${instalada ? "Mira si el logo queda bajo la hora y si se ve la línea verde inferior. Haz una captura antes de abrir el teclado." : "En Safari, pulsa Compartir y Añadir a pantalla de inicio. Abre el icono Flipp " + prueba + " en vertical."}</p>
    <input id="teclado" autocomplete="off" placeholder="Toca para abrir el teclado" aria-label="Probar el teclado" enterkeyhint="done">
    <textarea id="informe" aria-label="Informe para copiar" hidden readonly></textarea>
  </section>
  <footer id="pie">
    <button id="toque">Probar toque</button>
    <button id="copiar">Copiar informe</button>
  </footer>`;

const visual = window.visualViewport;
const horizontal = matchMedia("(orientation:landscape)");
const px = valor => Number.isFinite(valor) ? Math.round(valor) : "—";
function medir() {
  const estilo = getComputedStyle(raiz);
  return {
    "Ventana": innerWidth+"×"+innerHeight,
    "Alto visible": px(visual?.height),
    "Desfase visible": px(visual?.offsetTop),
    "Área superior": px(parseFloat(estilo.getPropertyValue("--top"))),
    "Área inferior": px(parseFloat(estilo.getPropertyValue("--bottom"))),
    "Inicio logo": px($("cabecera").getBoundingClientRect().top),
    "Fin botones": px($("pie").getBoundingClientRect().bottom),
    "Alto panel": panel.offsetHeight,
    "Desplazamiento": px(scrollY),
    "Pantalla": screen.width+"×"+screen.height,
    "Alto documento": raiz.clientHeight,
    "Margen aplicado": px(parseFloat(getComputedStyle(panel).paddingTop)),
    "Scroll interno": document.body.scrollTop,
    "Escala": visual?.scale ?? "—"
  };
}

// Las medidas no modifican el tamaño ni la posición de la página.
let inicio, vuelta, lado, antes, durante, despues;
let girado = false, vueltas = 0, toques = 0, espera;
function mostrar(actual) {
  const filas = Object.keys(actual).slice(0,9);
  $("filas").innerHTML = filas.map(k => `<tr><th>${k}</th><td>${inicio?.[k] ?? "—"}</td><td>${vuelta?.[k] ?? "—"}</td><td>${actual[k]}</td></tr>`).join("");
}

function registrar() {
  const datos = medir();
  if (document.activeElement === $("teclado")) {
    durante = datos;
    $("estado").textContent = "Cierra el teclado para copiar el informe.";
  } else if (horizontal.matches) {
    lado = datos;
    girado = !!inicio;
    $("estado").textContent = "Vuelve a vertical.";
  } else if (!inicio) {
    inicio = datos;
    $("estado").textContent = "Gira a horizontal y espera dos segundos.";
  } else if (girado) {
    vuelta = datos;
    girado = false;
    vueltas++;
    antes = durante = despues = undefined;
    $("estado").textContent = "Vuelta " + vueltas + " guardada. Prueba los botones.";
  } else if (antes) {
    despues = datos;
  }
  mostrar(datos);
}

function programar() {
  clearTimeout(espera);
  espera = setTimeout(registrar,450);
}
window.addEventListener("resize",programar);
window.addEventListener("pageshow",programar);
horizontal.addEventListener("change",programar);
visual?.addEventListener("resize",programar);
visual?.addEventListener("scroll",programar);
$("teclado").onpointerdown = () => { antes = medir(); };
$("teclado").onfocus = () => { antes ??= medir(); programar(); };
$("teclado").onkeydown = evento => { if (evento.key === "Enter") evento.target.blur(); };
$("teclado").onblur = () => {
  $("estado").textContent = "Teclado cerrado. Copia el informe.";
  programar();
};
$("toque").onclick = () => { $("toque").textContent = "Toques · " + (++toques); };
$("copiar").onclick = async () => {
  const datos = {prueba,nombre,modo:instalada ? "PWA" : "web",vueltas,toques,
    inicio,horizontal:lado,vuelta,antes,durante,despues,actual:medir()};
  const texto = JSON.stringify(datos,null,2);
  try {
    await navigator.clipboard.writeText(texto);
    $("copiar").textContent = "Copiado";
    setTimeout(()=>{ $("copiar").textContent = "Copiar informe"; },2000);
  } catch {
    const campo = $("informe");
    campo.value = texto;
    campo.hidden = false;
    campo.select();
    campo.scrollIntoView({block:"nearest"});
  }
};
programar();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("../sw.js",{scope:"./"}).catch(()=> {
    $("ayuda").textContent += " Sin caché local. Mantén la conexión.";
  });
}
