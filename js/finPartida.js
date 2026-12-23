import { premios, mensajeFinal } from "./resumen.js";
import { prepararCompartir } from "./compartir.js";
import { $, crear, abrirDialogo, duracion, nivelNombre } from "./interfaz.js";

export function mostrarResumen(DATA,stats,humor,ms) {
  if (stats.rondas<5) return;
  const detalle=$("detalleFin");
  $("mensajeFin").textContent=mensajeFinal(stats.rondas);
  $("tiempoFin").textContent=ms<60000 ? Math.floor(ms/1000)+" s" : Math.floor(ms/60000)+" min";
  $("rondasFin").textContent=stats.rondas;
  $("personasFin").textContent=stats.personas.length;
  const lista=premios(stats,humor);
  $("premiosFin").hidden=!lista.length;
  $("ganadoresFin").replaceChildren(...lista.map(({titulo,nombres,detalle,frase})=>{
    const tarjeta=crear("article","premio");
    tarjeta.append(crear("h4","",titulo),crear("strong","",nombres.join(", ")),
      crear("small","",detalle),crear("p","",frase));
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
    ["Bombas explotadas",stats.bombas],["Traiciones",stats.traiciones]]) {
    if (valor) fila(titulo,valor);
  }
  filas.append(crear("h4","","Cartas por categoría"));
  let pendientes=stats.rondas;
  const categorias=Object.entries(stats.porCategoria ?? {}).sort((a,b)=>b[1]-a[1]);
  const reparto=[];
  for (const [id,total] of categorias) {
    const categoria=DATA.categorias[id];
    if (!categoria) continue;
    reparto.push({nombre:categoria.nombre,color:categoria.colorMenu ?? categoria.color,total});
    const item=crear("div","fila repartoCategoria");
    item.style.setProperty("--color",categoria.colorMenu ?? categoria.color);
    item.append(crear("span","",categoria.nombre),crear("strong","",String(total)));
    filas.append(item);
    pendientes-=total;
  }
  // Las partidas guardadas antes de incluir el desglose no conservan el historial.
  if (pendientes>0) {
    fila("Rondas anteriores sin desglose",pendientes);
    reparto.push({nombre:"Sin desglose",color:"#aaa5bf",total:pendientes});
  }
  abrirDialogo($("finPartida"));
  detalle.scrollTop=0;
  prepararCompartir({
    mensaje:$("mensajeFin").textContent, duracion:$("tiempoFin").textContent,
    rondas:stats.rondas, jugadores:stats.personas.length, intensidad:nivelNombre(stats.intensidad),
    premios:lista, categorias:reparto
  });
}
