import { msg } from "../../locales/index.js";
import { premios, mensajeFinal } from "./resumen.js";
import { prepararCompartir } from "./compartir.js";
import { crearHistorias, logrosGrupo } from "./historias.js";
import { iconoPremio } from "./imagen.js";
import { $, crear, abrirDialogo, rutaSimbolo, duracion, nivelNombre } from "../comun/interfaz.js";

export function mostrarResumen(DATA,stats,humor,ms,categoriasActivas) {
  if (stats.rondas<5) return;
  const detalle=$("detalleFin");
  $("mensajeFin").textContent=mensajeFinal(stats.rondas);
  $("tiempoFin").textContent=ms<60000 ? Math.floor(ms/1000)+" s" : Math.floor(ms/60000)+" min";
  $("rondasFin").textContent=stats.rondas;
  $("personasFin").textContent=stats.personas.length;
  const lista=premios(stats,humor);
  const logros=logrosGrupo(stats,ms);
  const compartirPremio=prepararCompartir(crearHistorias(stats,lista,ms,humor,categoriasActivas,logros));
  $("premiosFin").hidden=!lista.length;
  function tarjetaPremio({id,titulo,nombres,detalle,frase,dato}) {
    const tarjeta=crear("button","premio");
    const {svg,tono}=iconoPremio(id);
    tarjeta.style.setProperty("--tono",tono);
    const compartir=$("compartirFin").querySelector("svg").cloneNode(true);
    const etiqueta=nombres ? titulo : msg.logroDelGrupo;
    const nombre=nombres ? nombres.join(", ") : titulo;
    tarjeta.append(svg,crear("span","tituloPremio",etiqueta),compartir,crear("strong","",nombre),
      crear("small","",detalle??dato),crear("span","frasePremio",frase));
    tarjeta.setAttribute("aria-label",[etiqueta,nombre,detalle??dato,frase,msg.compartir].join(". "));
    tarjeta.onclick=()=>compartirPremio(id,tarjeta);
    return tarjeta;
  }
  $("ganadoresFin").replaceChildren(...lista.map(tarjetaPremio));
  $("logrosFin").hidden=!logros.length;
  $("colectivosFin").replaceChildren(...logros.map(tarjetaPremio));
  $("estadisticasFin").open=!lista.length && !logros.length;
  const filas=$("filasFin");
  filas.replaceChildren();
  function fila(nombre,valor,icono) {
    const item=crear("div","fila");
    const etiqueta=crear("span","",nombre);
    if (icono) {
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const uso=document.createElementNS(svg.namespaceURI,"use");
      uso.setAttribute("href",rutaSimbolo(icono));
      svg.setAttribute("aria-hidden","true");
      svg.classList.add("iconoBomba");
      svg.append(uso);
      etiqueta.prepend(svg);
    }
    item.append(etiqueta,crear("strong","",String(valor)));
    filas.append(item);
  }
  fila(msg.tiempoDeJuego,duracion(ms));
  fila(msg.intensidadAlcanzada,nivelNombre(stats.intensidad));
  for (const [titulo,valor,icono] of [[msg.virusActivados,stats.virus],
    [msg.misionesCompletadas,stats.misiones && stats.logros+msg.de+stats.misiones],
      [msg.cartasPicantes,stats.hot],[msg.sacrificiosAceptados,stats.personas.reduce((n,p)=>n+(p.sacrificios??0),0)],
      [msg.bombasExplotadas,stats.bombas,"bomba"],[msg.traiciones,stats.traiciones],[msg.juegosDeCasino,stats.casino]]) {
    if (valor) fila(titulo,valor,icono);
  }
  filas.append(crear("h4","",msg.cartasPorCategoria));
  let pendientes=stats.rondas;
  const categorias=Object.entries(stats.porCategoria ?? {}).sort((a,b)=>b[1]-a[1]);
  for (const [id,total] of categorias) {
    // Una partida reanudada puede tener rondas anteriores al cambio de mazo.
    const categoria=id==="basica" ? {nombre:msg.basica,color:"#D0FA54"} : DATA.categorias[id];
    if (!categoria) continue;
    const item=crear("div","fila repartoCategoria");
    item.style.setProperty("--color",categoria.colorMenu ?? categoria.color);
    item.append(crear("span","",categoria.nombre),crear("strong","",String(total)));
    filas.append(item);
    pendientes-=total;
  }
  // Las partidas guardadas antes de incluir el desglose no conservan el historial.
  if (pendientes>0) {
    fila(msg.rondasAnterioresSinDesglose,pendientes);
  }
  abrirDialogo($("finPartida"));
  detalle.scrollTop=0;
}
