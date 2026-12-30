import { rutaSimbolo } from "../comun/interfaz.js";
import { efectoCasino } from "./casino.js";

export function maldita(ctx) {
  const {azar,botones,ayuda,opciones,ajustarPanel,animar,vida,vibrar,escena,terminar,penalizacion,texto} = ctx;
  const mal = azar(6);
  let quedan = 6;
  // Los dorsos no dependen de la posición de la maldición.
  function ilustrar(carta,estado) {
    const ns="http://www.w3.org/2000/svg";
    const dibujo=document.createElementNS(ns,"svg");
    dibujo.setAttribute("viewBox","0 0 100 140");
    dibujo.setAttribute("aria-hidden","true");
    function trazo(d,clase="") {
      const path=document.createElementNS(ns,"path");
      path.setAttribute("d",d);
      path.setAttribute("class",clase);
      dibujo.append(path);
    }
    if (!estado) {
      trazo("M16 7H84Q84 16 93 16V124Q84 124 84 133H16Q16 124 7 124V16Q16 16 16 7Z","filete");
      trazo("M50 28 83 70 50 112 17 70Z","sello");
      trazo("M50 13 54 18 50 23 46 18ZM50 117 54 122 50 127 46 122Z");
      const marca=document.createElementNS(ns,"text");
      marca.setAttribute("x","48");
      marca.setAttribute("y","82");
      marca.setAttribute("text-anchor","middle");
      marca.textContent="f.";
      dibujo.append(marca);
    } else {
      const uso=document.createElementNS(ns,"use");
      uso.setAttribute("href",rutaSimbolo(estado==="maldita"?"calavera":"trebolSeguro"));
      for (const [k,v] of Object.entries({x:21,y:41,width:58,height:58})) uso.setAttribute(k,v);
      dibujo.append(uso);
      trazo("M15 10 21 18 15 26 9 18ZM85 114 91 122 85 130 79 122Z");
    }
    carta.replaceChildren(dibujo);
  }
  botones.classList.add("mazoMaldito");
  ayuda.setAttribute("aria-live","polite");
  ayuda.textContent="Elige una carta. Si te salvas, pasa el móvil a quien quieras.";
  opciones(...Array.from({length:6},(_,i)=>["",()=>revelar(i)]));
  const cartas = Array.from(botones.children);
  cartas.forEach((b,i)=>{
    ilustrar(b);
    b.setAttribute("aria-label","Elegir carta "+(i+1));
  });
  ajustarPanel();
  function revelar(i) {
    const carta = cartas[i];
    efectoCasino(ctx);
    const pose=(angulo,altura,escala)=>"perspective(650px) translateY("+altura+"%) rotateY("+angulo+"deg) scale("+escala+")";
    const reposo={transform:pose(0,0,1)};
    // Se frena de canto antes de enseñar el resultado.
    animar(carta,[reposo,
      {transform:pose(9,-6,1.05),offset:.22},
      {transform:pose(65,-6,1.05),offset:.57},
      {transform:pose(80,-6,1.05),offset:.73},
      {transform:pose(82,-6,1.05),offset:.93},
      {transform:pose(90,-6,1.05)}],
      quedan<=2 ? 1550 : 1060,()=>{
        const estadoCarta=i===mal?"maldita":"segura";
        carta.classList.add(estadoCarta);
        ilustrar(carta,estadoCarta);
        carta.setAttribute("aria-label",i===mal?"Carta maldita":"Carta segura");
        if (i===mal) efectoCasino(ctx,true);
        animar(carta,[{transform:pose(-90,-6,1.05)},
          {transform:pose(7,-3,1.04),offset:.66},reposo],420,()=>{
          if (i===mal) {
            if (!vida.reproduciendo) vibrar([140,70,200]);
            escena.classList.add("mazoMaldito");
            escena.append(...cartas);
            botones.classList.remove("mazoMaldito");
            return terminar("¡Carta maldita!","Recibes "+penalizacion+".");
          }
          quedan--;
          texto.textContent="¡Te salvas! Pasa el móvil a quien quieras.";
          ayuda.textContent=(quedan===1?"Solo queda una carta.":"Quedan "+quedan+" cartas.")+" La maldita vale "+penalizacion+".";
          for (const b of cartas) b.disabled=b.classList.contains("segura");
          ajustarPanel();
        });
      },"linear");
  }
}
