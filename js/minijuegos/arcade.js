import { crear } from "../comun/interfaz.js";

// La posición va de 0 a 100 y vuelve al origen sin saltos.
export const agujaArcade = ms => 100-Math.abs(100-(ms/9)%200);

export function evaluarArcade(juego,ms,objetivo) {
  if (juego==="reflejos") {
    const reaccion = ms-objetivo;
    return {acierto:reaccion>=0 && reaccion<=500,
      marca:reaccion<0 ? "¡Te has adelantado!" : Math.round(reaccion)+" ms"};
  }
  if (juego==="precision") {
    const acierto=Math.abs(agujaArcade(ms)-objetivo)<=10;
    return {acierto,marca:acierto?"¡En el blanco!":"¡Fuera de la zona!"};
  }
  return {acierto:Math.abs(ms-10000)<=500,marca:(ms/1000).toFixed(2).replace(".",",")+" s"};
}

export function arcade(ctx) {
  const {juego,azar,escena,escribirDestacados,ayuda,penalizacion,vida,estado,ahora,terminar,uno,opciones,texto} = ctx;
  const reflejos=juego==="reflejos", precision=juego==="precision";
  const objetivo=reflejos ? 1500+azar(3001) : precision ? 20+azar(61) : 10000;
  const visor=crear("div",precision?"pistaArcade":"visorArcade");
  const aguja=crear("i");
  if (precision) {
    visor.style.setProperty("--centro",objetivo+"%");
    visor.append(aguja);
  } else visor.textContent=reflejos?"¿Listo?":"10,00 s";
  escena.append(visor);
  const regla=reflejos?"Tienes medio segundo. Si te adelantas, pierdes.":
    precision?"Pulsa cuando la aguja esté dentro de la franja.":"Detén la cuenta entre 9,5 y 10,5 segundos.";
  escribirDestacados(ayuda,regla+" Si fallas, recibes "+penalizacion+".");
  function pintar(ms) {
    if (precision) aguja.style.left=agujaArcade(ms)+"%";
    else if (reflejos) {
      visor.textContent=ms>=objetivo?"¡YA!":"Espera…";
      if (ms>=objetivo) clearInterval(vida.pulso);
      visor.classList.toggle("senal",ms>=objetivo);
    } else visor.textContent="• • •";
  }
  function parar() {
    clearInterval(vida.pulso);
    estado.marca ??= ahora()-estado.inicioArcade;
    const {marca,acierto}=evaluarArcade(juego,estado.marca,objetivo);
    if (precision) pintar(estado.marca);
    else visor.textContent=marca;
    terminar(precision?marca:acierto?"¡Lo has conseguido!":"¡Has fallado!",
      uno+(acierto?" reparte ":" recibe ")+penalizacion+".");
  }
  opciones(["Empezar",()=>{
    estado.inicioArcade ??= ahora();
    if (reflejos) texto.textContent="Pulsa al ver la señal.";
    const avanzar=()=>{if (!vida.pausado) pintar(ahora()-estado.inicioArcade);};
    avanzar();
    if (!estado.resuelto && juego!=="cronometro") vida.pulso=setInterval(avanzar,16);
    opciones([reflejos?"Pulsar":"Parar",parar]);
  }]);
}
