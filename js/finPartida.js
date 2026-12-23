import { premios, mensajeFinal } from "./resumen.js";
import { prepararCompartir } from "./compartir.js";
import { crearHistorias } from "./historias.js";
import { iconoPremio } from "./imagen.js";
import { $, crear, abrirDialogo, duracion, nivelNombre } from "./interfaz.js";

export function mostrarResumen(DATA,stats,humor,ms,categoriasActivas) {
  if (stats.rondas<5) return;
  const detalle=$("detalleFin");
  $("mensajeFin").textContent=mensajeFinal(stats.rondas);
  $("tiempoFin").textContent=ms<60000 ? Math.floor(ms/1000)+" s" : Math.floor(ms/60000)+" min";
  $("rondasFin").textContent=stats.rondas;
  $("personasFin").textContent=stats.personas.length;
  const lista=premios(stats,humor);
  const compartirPremio=prepararCompartir(crearHistorias(stats,lista,ms,humor,categoriasActivas));
  $("premiosFin").hidden=!lista.length;
  $("ganadoresFin").replaceChildren(...lista.map(({id,titulo,nombres,detalle,frase})=>{
    const tarjeta=crear("button","premio");
    const {svg,tono}=iconoPremio(id);
    tarjeta.style.setProperty("--tono",tono);
    const compartir=$("compartirFin").querySelector("svg").cloneNode(true);
    tarjeta.append(svg,crear("span","tituloPremio",titulo),compartir,crear("strong","",nombres.join(", ")),
      crear("small","",detalle),crear("span","frasePremio",frase));
    tarjeta.setAttribute("aria-label",[titulo,nombres.join(", "),detalle,frase,"Compartir premio"].join(". "));
    tarjeta.onclick=()=>compartirPremio(id,tarjeta);
    return tarjeta;
  }));
  $("estadisticasFin").open=!lista.length;
  const filas=$("filasFin");
  filas.replaceChildren();
  function fila(nombre,valor) {
    const item=crear("div","fila");
    item.append(crear("span","",nombre),crear("strong","",String(valor)));
    filas.append(item);
  }
  fila("Tiempo de juego",duracion(ms));
  fila("Intensidad alcanzada",nivelNombre(stats.intensidad));
  for (const [titulo,valor] of [["Virus activados",stats.virus],
    ["Misiones completadas",stats.misiones && stats.logros+" de "+stats.misiones],
      ["Bombas explotadas",stats.bombas],["Traiciones",stats.traiciones],["Juegos de casino",stats.casino]]) {
    if (valor) fila(titulo,valor);
  }
  filas.append(crear("h4","","Cartas por categoría"));
  let pendientes=stats.rondas;
  const categorias=Object.entries(stats.porCategoria ?? {}).sort((a,b)=>b[1]-a[1]);
  for (const [id,total] of categorias) {
    const categoria=DATA.categorias[id];
    if (!categoria) continue;
    const item=crear("div","fila repartoCategoria");
    item.style.setProperty("--color",categoria.colorMenu ?? categoria.color);
    item.append(crear("span","",categoria.nombre),crear("strong","",String(total)));
    filas.append(item);
    pendientes-=total;
  }
  // Las partidas guardadas antes de incluir el desglose no conservan el historial.
  if (pendientes>0) {
    fila("Rondas anteriores sin desglose",pendientes);
  }
  abrirDialogo($("finPartida"));
  detalle.scrollTop=0;
}
