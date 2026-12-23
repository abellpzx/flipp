import { animar, pulso } from "./interfaz.js";

const caras = [
  ["","gafas","mareo","rubor","sueno"],
  ["","travesura","fiesta","duda","muerta"]
];

export function prepararBaraja() {
  const baraja = document.querySelector(".baraja");
  const cartas = [...baraja.querySelectorAll(".naipe")];
  const estrellas = baraja.querySelectorAll("svg > use");
  const indices = [0,0];
  let toques = [], especial = false, reloj;

  function mostrar(carta,id) {
    carta.querySelector(".original").style.display = id ? "none" : "";
    const cara = carta.querySelector(".cara");
    if (id) cara.setAttribute("href","#"+id);
    else cara.removeAttribute("href");
  }

  function reiniciar() {
    clearTimeout(reloj);
    toques = [];
    especial = false;
    indices.fill(0);
    estrellas.forEach(estrella=>estrella.getAnimations().forEach(a=>a.cancel()));
    cartas.forEach(carta=>{
      carta.getAnimations().forEach(a=>a.cancel());
      mostrar(carta,"");
    });
  }

  function destello(lado) {
    // Solo cambia la luz. Las estrellas mantienen su posición incluso al pulsar rápido.
    estrellas.forEach((estrella,i)=>{
      if (lado !== undefined && lado !== (i === 0 ? 0 : 1)) return;
      if (estrella.getAnimations().length) return;
      const luz = animar(estrella,[
        {filter:"brightness(1)"},{filter:"brightness(1.18)",offset:.4},{filter:"brightness(1)"}
      ],340);
      luz?.effect.updateTiming({easing:"ease-in-out",delay:i === 2 ? 55 : 0});
    });
  }

  function sorpresa() {
    especial = true;
    const revelar = () => {
      cartas.forEach(carta=>mostrar(carta,"mareo"));
      destello();
      reloj = setTimeout(()=>{
        cartas.forEach(carta=>carta.getAnimations().forEach(a=>a.reverse()));
        reloj = setTimeout(reiniciar,520);
      },2000);
    };
    const giros = cartas.map((carta,i)=>{
      const lado = i ? -1 : 1;
      const giro = animar(carta,[
        {transform:"translate(0,0) rotate(0deg) rotateY(0deg)"},
        {transform:"translate(0,"+(-18*lado)+"px) rotate(0deg) rotateY(360deg)"},
        {transform:"translate("+54*lado+"px,0) rotate("+32*lado+"deg) rotateY(720deg)"}
      ],500);
      if (giro) giro.effect.updateTiming({fill:"forwards"});
      return giro;
    });
    if (giros[0]) giros[0].onfinish = () => {
      giros[0].onfinish = null;
      revelar();
    };
    else revelar();
  }

  function girar(i) {
    if (especial) return;
    pulso();
    const ahora = performance.now();
    toques = toques.filter(t=>ahora-t<=3000);
    toques.push(ahora);
    const carta = cartas[i];
    // Las zonas de toque permanecen quietas incluso con las cartas de canto.
    for (const nodo of toques.length === 7 ? cartas : [carta]) {
      nodo.getAnimations().forEach(a=>a.cancel());
    }
    if (toques.length === 7) return sorpresa();
    indices[i] = (indices[i]+1)%caras[i].length;
    const canto = angulo => "perspective(550px) translateY(-5px) rotateY("+angulo+"deg) scale(1.035)";
    const salida = animar(carta,[{transform:"none"},{transform:canto(90)}],165);
    salida?.effect.updateTiming({easing:"cubic-bezier(.45,0,.8,.55)"});
    const volver = () => {
      mostrar(carta,caras[i][indices[i]]);
      const entrada = animar(carta,[{transform:canto(-90)},{transform:"none"}],215);
      entrada?.effect.updateTiming({easing:"cubic-bezier(.23,.68,.38,1)"});
      destello(i);
    };
    if (salida) salida.onfinish = volver;
    else volver();
  }

  baraja.querySelectorAll('[role="button"]').forEach((boton,i)=>{
    boton.onclick = ()=>girar(i);
    boton.onkeydown = evento=>{
      if (evento.key !== "Enter" && evento.key !== " ") return;
      evento.preventDefault();
      if (!evento.repeat) girar(i);
    };
  });
  return reiniciar;
}
