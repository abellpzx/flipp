import { $, crear } from "../comun/interfaz.js";
import { reglasTraidor } from "../minijuegos/traicion.js";
import { instrucciones, subcategorias } from "../../locales/index.js";

// Medidas locales para que el giro de la PWA no intercambie los ejes.
export function ajustarCarta() {
  const zona = $("zonaCarta"), carta = $("carta");
  if (!zona.clientHeight) return;
  // Dejar aire a ambos lados para sombras y redondeos de WebKit.
  const alto = zona.clientHeight - 12;
  const aplicar = porcentaje => carta.style.setProperty("--escala",porcentaje / 100);
  const cabe = () => Math.max(carta.offsetHeight,carta.scrollHeight) <= alto &&
    zona.scrollHeight <= zona.clientHeight && zona.scrollWidth <= zona.clientWidth &&
    carta.scrollWidth <= carta.clientWidth;

  aplicar(100);
  if (cabe()) return;
  // Buscar el mayor tamaño que cabe. CSS conserva los mínimos táctiles
  // y de lectura. Si se alcanzan, la zona central admite desplazamiento.
  let min = 40, max = 99;
  while (min < max) {
    const medio = Math.ceil((min + max) / 2);
    aplicar(medio);
    if (cabe()) min = medio;
    else max = medio - 1;
  }
  aplicar(min);
}

export function prepararAyuda(datos,jugadores) {
  const clave = datos.categoriaPrincipal==="regla_global" && datos.tipo==="normal" ? "regla_global" : datos.subcategoria;
  let pasos = instrucciones[clave === "casino" ? datos.juego : clave];
  if (clave==="regla_global") {
    if (datos.soloReglas) pasos = ["Cada nueva regla sustituye a la anterior.",pasos.at(-1)];
    if (datos.limiteRegla) pasos = [...pasos,"Cada persona puede recibir como máximo " + datos.limiteRegla + " mientras dure esta regla."];
  }
  if (clave === "roast" && jugadores.length===2) {
    pasos = ["Improvisa una pulla sobre la otra persona. Si no consigues que se ría, te toca a ti."];
  }
  if (clave === "traidor") {
    pasos = ["Decidid por separado y en privado. Revelad ambas decisiones al grupo al final.",...reglasTraidor(datos)];
  }
  if (clave === "mimica" && !datos.pista) {
    pasos = ["Interpretad la escena de la carta. En este reto no hay pista secreta.",
      "Seguid la condición indicada para decidir quién recibe la penalización."];
  }
  $("btnInfo").hidden = !pasos;
  if (!pasos) return;
  const titulo = clave==="regla_global" ? "Regla global" : subcategorias[clave];
  $("btnInfo").setAttribute("aria-label","Cómo se juega a " + titulo);
  $("tituloInfo").textContent = titulo;
  $("reglasInfo").replaceChildren(...pasos.map(p => crear("li","",p)));
}
export function escribirEnunciado(datos,montarReloj,escribirDestacados) {
  const alternativas = $("alternativasDilema");
  const pregunta = $("textoCarta");
  // Las partidas guardadas antes del cambio pueden contener el formato antiguo.
  if (datos.categoriaPrincipal!=="dilema" || !datos.familia) {
    alternativas.hidden = true;
    escribirDestacados(pregunta,datos.texto,datos.fragmentos,montarReloj);
    return;
  }
  alternativas.hidden = false;
  const campos = [pregunta,...alternativas.querySelectorAll("li > span")];
  const lineas = [[]];
  for (const parte of datos.fragmentos) {
    if (parte.tipo!=="texto") {
      lineas.at(-1).push(parte);
      continue;
    }
    parte.valor.split("\n").forEach((valor,i)=>{
      if (i) lineas.push([]);
      if (valor) lineas.at(-1).push({tipo:"texto",valor});
    });
  }
  campos.forEach((campo,i)=>escribirDestacados(campo,"",lineas[i],montarReloj));
}
