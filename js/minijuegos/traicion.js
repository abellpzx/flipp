import { msg } from "../../locales/index.js";
export function reglasTraidor({pacto,doble,penalizacion}) {
  return [
    msg.siAmbosCooperaisRecibis + pacto + msg.cadaUno,
    msg.siSoloUnoTraicionaSeSalvaY + penalizacion + ".",
    msg.siAmbosTraicionaisRecibis + doble + msg.cadaUno
  ];
}

export function resultadoTraidor({protagonistas:[uno,dos],pacto,doble,penalizacion},a,b) {
  if (a && b) return msg.dobleTraicionRecibis + doble + msg.cadaUno;
  if (!a && !b) return msg.habeisCooperadoRecibis + pacto + msg.cadaUno;
  return (a ? uno : dos) + msg.seSalva + (a ? dos : uno) + msg.recibe + penalizacion + ".";
}

export function egoista(ctx) {
  const {texto,ayuda,opciones,terminar,uno,penalizacion,datos,escribirDestacados} = ctx;
  function decidir(solo) {
    texto.textContent=msg.decisionTomadaEnsenaLaPantallaAlGrupo;
    ayuda.textContent="";
    opciones([msg.revelar,()=>solo
      ? terminar(uno+msg.seSalva2,msg.elRestoRecibe+penalizacion+msg.porPersona)
      : terminar(uno+msg.haElegidoCompartir,msg.todosRecibis+datos.solidario+msg.porPersona)]);
  }
  opciones([msg.verEnPrivado,()=>{
    escribirDestacados(texto,uno+msg.compartesOTeSalvas);
    escribirDestacados(ayuda,msg.siCompartesTodosRecibis+datos.solidario+msg.porPersonaSiTeSalvasLosDemas+penalizacion+msg.cadaUno);
    opciones([msg.compartir,()=>decidir(false)],[msg.salvarme,()=>decidir(true)]);
  }]);
}

export function confianza(ctx) {
  const {texto,ayuda,opciones,terminar,dos,uno,penalizacion,datos,escribirDestacados} = ctx;
  function decidir(vender) {
    texto.textContent=msg.decisionTomadaEnsenaLaPantallaAlGrupo;
    ayuda.textContent="";
    opciones([msg.revelar,()=>terminar(vender ? dos+msg.haVendidoA+uno+"." : dos+msg.haSidoLeal,
      vender ? uno+msg.recibe+penalizacion+"." : dos+msg.recibe+datos.costeLealtad+".")]);
  }
  opciones([msg.verEnPrivado,()=>{
    escribirDestacados(texto,dos+msg.cuantoValeTuLealtad);
    escribirDestacados(ayuda,msg.siEresLealRecibes+datos.costeLealtad+msg.siTraicionasA+uno+msg.recibe2+penalizacion+".");
    opciones([msg.serLeal,()=>decidir(false)],[msg.traicionar,()=>decidir(true)]);
  }]);
}

export function sacrificio(ctx) {
  const {opciones,terminar,uno,penalizacion} = ctx;
  opciones([msg.acepto,()=>terminar(uno+msg.recibe+penalizacion+".",
    msg.hasSalvadoAQuienesEstanATu,{acepta:true})],
    [msg.meNiego,()=>terminar(msg.teSalvas+uno+"!",
      msg.quienesEstanATuIzquierdaYA+penalizacion+msg.cadaUno,{acepta:false})]);
}

export function traidor(ctx) {
  const {escribirDestacados,ayuda,datos,texto,opciones,terminar,uno,dos} = ctx;
  escribirDestacados(ayuda,reglasTraidor(datos).join(" "));
  function elegir(nombre,guardar) {
    texto.textContent = nombre+msg.eligeSinQueNadieMire;
    ayuda.textContent = msg.tuDecisionSeRevelaraAlFinal;
    opciones([msg.cooperar,()=>guardar(false)],[msg.traicionar,()=>guardar(true)]);
  }
  function revelar(a,b) {
    const resultado = resultadoTraidor(datos,a,b);
    const voto = v=>v ? msg.traiciono : msg.coopero;
    terminar(resultado,uno+voto(a)+" · "+dos+voto(b),{traidores:[uno,dos].filter((_,i)=>[a,b][i])});
  }
  opciones([msg.empieza+uno,()=>elegir(uno,a=>{
    texto.textContent = msg.pasaElMovilA+dos+".";
    ayuda.textContent = "";
    opciones([msg.elegirEnPrivado,()=>elegir(dos,b=>{
      texto.textContent = msg.decisionesTomadasEnsenadLaPantallaAlGrupo;
      ayuda.textContent = "";
      opciones([msg.revelar,()=>revelar(a,b)]);
    })]);
  })]);
}
