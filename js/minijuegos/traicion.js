export function reglasTraidor({pacto,doble,penalizacion}) {
  return [
    "Si ambos cooperáis, recibís " + pacto + " cada uno.",
    "Si solo uno traiciona, se salva y el otro recibe " + penalizacion + ".",
    "Si ambos traicionáis, recibís " + doble + " cada uno."
  ];
}

export function resultadoTraidor({protagonistas:[uno,dos],pacto,doble,penalizacion},a,b) {
  if (a && b) return "¡Doble traición! Recibís " + doble + " cada uno.";
  if (!a && !b) return "¡Habéis cooperado! Recibís " + pacto + " cada uno.";
  return (a ? uno : dos) + " se salva. " + (a ? dos : uno) + " recibe " + penalizacion + ".";
}

export function egoista(ctx) {
  const {texto,ayuda,opciones,terminar,uno,penalizacion,datos,escribirDestacados} = ctx;
  function decidir(solo) {
    texto.textContent="Decisión tomada. Enseña la pantalla al grupo.";
    ayuda.textContent="";
    opciones(["Revelar",()=>solo
      ? terminar(uno+" se salva.","El resto recibe "+penalizacion+" por persona.")
      : terminar(uno+" ha elegido compartir.","Todos recibís "+datos.solidario+" por persona.")]);
  }
  opciones(["Ver en privado",()=>{
    escribirDestacados(texto,uno+", ¿compartes o te salvas?");
    escribirDestacados(ayuda,"Si compartes, todos recibís "+datos.solidario+" por persona. Si te salvas, los demás reciben "+penalizacion+" cada uno.");
    opciones(["Compartir",()=>decidir(false)],["Salvarme",()=>decidir(true)]);
  }]);
}

export function confianza(ctx) {
  const {texto,ayuda,opciones,terminar,dos,uno,penalizacion,datos,escribirDestacados} = ctx;
  function decidir(vender) {
    texto.textContent="Decisión tomada. Enseña la pantalla al grupo.";
    ayuda.textContent="";
    opciones(["Revelar",()=>terminar(vender ? dos+" ha vendido a "+uno+"." : dos+" ha sido leal.",
      vender ? uno+" recibe "+penalizacion+"." : dos+" recibe "+datos.costeLealtad+".")]);
  }
  opciones(["Ver en privado",()=>{
    escribirDestacados(texto,dos+", ¿cuánto vale tu lealtad?");
    escribirDestacados(ayuda,"Si eres leal, recibes "+datos.costeLealtad+". Si traicionas a "+uno+", recibe "+penalizacion+".");
    opciones(["Ser leal",()=>decidir(false)],["Traicionar",()=>decidir(true)]);
  }]);
}

export function sacrificio(ctx) {
  const {opciones,terminar,uno,penalizacion} = ctx;
  opciones(["Acepto",()=>terminar(uno+" recibe "+penalizacion+".",
    "¡Has salvado a quienes están a tu izquierda y a tu derecha!",{acepta:true})],
    ["Me niego",()=>terminar("¡Te salvas, "+uno+"!",
      "Quienes están a tu izquierda y a tu derecha reciben "+penalizacion+" cada uno.",{acepta:false})]);
}

export function traidor(ctx) {
  const {escribirDestacados,ayuda,datos,texto,opciones,terminar,uno,dos} = ctx;
  escribirDestacados(ayuda,reglasTraidor(datos).join(" "));
  function elegir(nombre,guardar) {
    texto.textContent = nombre+", elige sin que nadie mire.";
    ayuda.textContent = "Tu decisión se revelará al final.";
    opciones(["Cooperar",()=>guardar(false)],["Traicionar",()=>guardar(true)]);
  }
  function revelar(a,b) {
    const resultado = resultadoTraidor(datos,a,b);
    const voto = v=>v ? " traicionó" : " cooperó";
    terminar(resultado,uno+voto(a)+" · "+dos+voto(b),{traidores:[uno,dos].filter((_,i)=>[a,b][i])});
  }
  opciones(["Empieza "+uno,()=>elegir(uno,a=>{
    texto.textContent = "Pasa el móvil a "+dos+".";
    ayuda.textContent = "";
    opciones(["Elegir en privado",()=>elegir(dos,b=>{
      texto.textContent = "¡Decisiones tomadas! Enseñad la pantalla al grupo.";
      ayuda.textContent = "";
      opciones(["Revelar",()=>revelar(a,b)]);
    })]);
  })]);
}
