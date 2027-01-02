import { msg, contar, unidades } from "../../locales/index.js";
import { nivelNombre } from "../comun/interfaz.js";

export const colores = {
  Lima:"#D0FA54", Noche:"#481494", Rosa:"#FF94CA", Naranja:"#FF996E",
  Azul:"#74D6FF", Hardcore:"#BE1025", Oro:"#FFCB69", Menta:"#63E5CB"
};

export const identidad = {
  traiciones:["Noche","daga"], traicionado:["Rosa","cuernos"], virus:["Lima","virus"],
  apariciones:["Oro","corona"], ausencias:["Azul","fantasma"], logros:["Menta","espia"],
  sacrificios:["Naranja","explosion"], hardcore:["Hardcore","calavera"], derrotas:["Rosa","dados"],
  elecciones:["Oro","rayo"], inmune:["Menta","placa"], actor:["Oro","trofeo"], romance:["Rosa","corazon"],
  discurso:["Naranja","rayo"], acusado:["Azul","espia"], autoridad:["Oro","corona"], objetivo:["Rosa","explosion"],
  hater:["Lima","daga"], tension:["Rosa","corazon"], rivales:["Naranja","rayo"],
  riesgo:["Hardcore","calavera"], alarma:["Lima","virus"], amistad:["Noche","daga"], operacion:["Menta","espia"],
  vegas:["Rosa","dados"], guerra:["Naranja","explosion"], secta:["Noche","ojos"], ong:["Menta","corazon"],
  academia:["Azul","corona"], after:["Rosa","rayo"], centenario:["Oro","trofeo"], previa:["Lima","rayo"]
};

export function logrosGrupo(s,ms) {
  const c=s.porCategoria??{};
  const cultura=Object.entries(c).reduce((n,[id,v])=>id.startsWith("cultura_")?n+v:n,0);
  const sacrificios=s.personas.reduce((n,p)=>n+(p.sacrificios??0),0);
  const logros=[];
  function sumar(id,titulo,total,minimo,unidad,frase) {
    if (!(total>=minimo)) return;
    const [color,icono]=identidad[id];
    logros.push({id,titulo,color,icono,dato:total+" "+unidad,frase,peso:total/minimo});
  }
  sumar("riesgo",msg.grupoDeRiesgo,c.castigo_maximo,10,msg.cartasHardcore,msg.mananaNegaremosTodo);
  sumar("alarma",msg.estadoDeAlarma,s.virus,8,msg.virusActivados2,msg.elProximoSaludoConElCodo);
  sumar("amistad",msg.amistadEnPeligro,s.traiciones,3,msg.traiciones2,msg.elProximoPactoAnteNotario);
  sumar("operacion",msg.operacionEncubierta,s.logros,4,msg.misionesCumplidas,msg.elActaDeHoyEsConfidencial);
  sumar("vegas",msg.lasVegas,s.casino,6,msg.juegosDeCasino2,msg.elSalonYaTieneCrupier);
  sumar("guerra",msg.zonaDeGuerra,s.bombas,5,msg.bombasExplotadas2,msg.nadieQuiereCogerElMovil);
  sumar("secta",msg.laSecta,c.regla_global,6,msg.reglasGlobales2,msg.soloOsFaltanLasTunicas);
  sumar("ong",msg.unaOng,sacrificios,3,msg.sacrificiosAceptados2,msg.elGrupoEnteroOsDebeUna);
  sumar("academia",msg.laRealAcademia,cultura,15,msg.cartasDeCultura,msg.laProximaEnLaBiblioteca);
  sumar("after",msg.afterDeMadrugada,s.hot,10,msg.cartasPicantes2,msg.elGrupoHaSubidoLaTemperatura);
  sumar("centenario",msg.elCentenario,s.rondas,100,"rondas",msg.quienDijoUnaUltima);
  sumar("previa",msg.noIbaisASalir,Math.floor(ms/60000),90,msg.minutosDeJuego,msg.laPreviaEraElPlan);
  return logros.sort((a,b)=>b.peso-a.peso).slice(0,3);
}

const titulares = [
  [10,msg.unaRapidaYNosVamos,msg.niNosDioTiempoASentarnos],
  [30,msg.estoEraElCalentamiento,msg.soloUnaMasPalabra],
  [60,msg.ibamosASalirPronto,msg.seSuponiaQueEstoEraLaPrevia],
  [100,msg.laPreviaSeNosFueDeLas,msg.laFiestaEraAqui],
  [Infinity,msg.laDiscotecaYaHaCerrado,msg.quienPideElDesayuno]
];


function personalidad(s,categorias) {
  const c=s.porCategoria ?? {};
  const misiones=s.personas.reduce((n,p)=>n+(p.encargos ?? 0),0);
  const sacrificios=s.personas.reduce((n,p)=>n+(p.sacrificios ?? 0),0);
  const cultura=Object.entries(c).reduce((n,[id,total])=>n+(id.startsWith("cultura_") ? total : 0),0);
  const traiciones=contar(s.traiciones,msg.traicion,msg.traiciones2);
  const opciones=[];
  function proponer(peso,titulo,dato,icono,color,suave,atrevida) {
    if (peso>=1) opciones.push({peso,titulo,dato,icono,color,suave,atrevida});
  }
  // Con pocas categorías elegidas, jugar muchas cartas del mismo tipo es más habitual.
  const umbral=Math.max(3,Math.ceil(s.rondas*Math.max(.2,1/Math.max(1,categorias.length))));
  if (s.traiciones && misiones) proponer((s.traiciones+misiones)/4,msg.unaRedCriminal,
    traiciones+" · "+contar(misiones,msg.mision,msg.misiones),"daga","Noche",
    msg.elActaDeHoyEsConfidencial,msg.laAmistadEstaSobrevalorada);
  proponer(s.virus/Math.max(4,s.rondas*.12),msg.unaPandemia,s.virus+msg.virusActivados3,"virus","Lima",
    msg.elProximoSaludoConElCodo,msg.sanidadYaEstaInvestigando);
  proponer((s.casino ?? 0)/Math.max(3,s.rondas*.08),msg.unCasinoClandestino,s.casino+msg.juegosDeCasino3,"dados","Hardcore",
    msg.laMesaDelSalonYaTieneCrupier,msg.laBancaGanaVosotrosVereis);
  proponer((c.regla_global ?? 0)/umbral,msg.todoPorDecreto,c.regla_global+msg.reglasGlobales3,"ojos","Noche",
    msg.todosAUnaPorDecreto,msg.soloOsFaltanLasTunicas);
  proponer((c.caos ?? 0)/umbral,msg.unDesastreOrganizado,c.caos+msg.cartasDeCaos,"explosion","Naranja",
    msg.alMenosHabiaUnPlan,msg.nadieEstabaAlMandoSeNota);
  proponer(cultura/umbral,msg.unaReunionDeIntelectuales,cultura+msg.cartasDeCultura2,"corona","Azul",
    msg.laProximaEnLaBiblioteca,msg.muchoSaberYNadieSabeDondeEstan);
  if (s.traiciones) proponer((c.dilema ?? 0)/Math.max(3,umbral/2),msg.unaFamiliaDisfuncional,
    c.dilema+msg.dilemas+traiciones,"cuernos","Rosa",msg.laSobremesaPromete,msg.enNavidadMesasSeparadas);
  proponer(sacrificios/2,msg.vecinosEjemplares,sacrificios+msg.sacrificios,"corazon","Menta",
    msg.hoyNadieSeQuedoAtras,msg.tantaBondadEmpiezaASerSospechosa);
  proponer((c.castigo_maximo ?? 0)/umbral,msg.sinMiedoAlRojo,c.castigo_maximo+msg.cartasHardcore2,
    "calavera","Hardcore",msg.lasCartasRojasSonLoVuestro,msg.mananaNegaremosTodo);
  return opciones.sort((a,b)=>b.peso-a.peso)[0] ?? {
    titulo:msg.elComiteDeFiestas,dato:s.personas.length+msg.jugadores3+s.rondas+msg.rondas,
    icono:"trofeo",color:"Noche",suave:msg.quedaAprobadaOtraPartida,atrevida:msg.nadieRecuerdaQuienConvocoLaReunion
  };
}

function momento(s) {
  const lider=[...s.personas].sort((a,b)=>(b.traiciones ?? 0)-(a.traiciones ?? 0))[0];
  if (lider?.traiciones) return {
    nombres:[lider.nombre],titulo:lider.traiciones===1 ? msg.traicionoUnaVez : msg.traiciono2+lider.traiciones+msg.veces,
    suave:msg.loDelPactoEraOrientativo,atrevida:msg.yTodaviaLeDejaisOrganizarLasVacaciones,icono:"daga",color:"Rosa"
  };
  if (s.bombas) return {titulo:contar(s.bombas,msg.bombaExploto,msg.bombasExplotaron),
    suave:msg.elMovilSigueEntero,atrevida:msg.nadieQuiereVolverACogerEseMovil,icono:"explosion",color:"Naranja"};
  if (s.virus) return {titulo:s.virus+msg.virus3+s.personas.length+msg.personas,
    suave:msg.menudoContagio,atrevida:msg.sanidadYaEstaInvestigando,icono:"virus",color:"Lima"};
  if (s.logros) return {titulo:contar(s.logros,msg.misionCumplida,msg.misionesCumplidas2),
    suave:msg.aquiHayTalentoParaElEspionaje,atrevida:msg.elCniEstaContratando,icono:"espia",color:"Menta"};
  const [primero,segundo]=[...s.personas].sort((a,b)=>b.apariciones-a.apariciones);
  if (primero?.apariciones>segundo?.apariciones) return {
    nombres:[primero.nombre],titulo:msg.aparecioEn+contar(primero.apariciones,unidades.ronda.one,unidades.ronda.other),
    suave:msg.hoySeLlevoTodosLosFocos,atrevida:msg.hastaElAlgoritmoTieneFavoritos,icono:"corona",color:"Oro"
  };
  return {titulo:msg.laUltimaCarta,dato:msg.ronda+s.rondas+" · "+s.personas.length+msg.jugadores,
    suave:msg.alguienTeniaQuePonerFinAEsto,atrevida:msg.elUnicoAcuerdoDeLaNoche,icono:"rayo",color:"Azul"};
}

// Generar el contenido una vez al finalizar. Cambiar la paleta nunca vuelve a sortear frases.
export function crearHistorias(s,premios,ms,humor,categorias=[],logros=logrosGrupo(s,ms)) {
  const minutos=Math.floor(ms/60000);
  const duracion=minutos ? minutos+" min" : Math.floor(ms/1000)+" s";
  const datos={duracion,rondas:s.rondas,jugadores:s.personas.length,intensidad:nivelNombre(s.intensidad)};
  const [,a,b]=titulares.find(([tope])=>minutos<tope);
  const remate=ficha=>humor==="sin_filtro" ||
    (humor==="gamberra" && Math.random()<.5) ? ficha.atrevida : ficha.suave;
  const evento=momento(s);
  const tarjetas=[{tipo:"resumen",nombre:msg.laPreviaEnNumeros,titulo:Math.random()<.5?a:b,
    color:"Lima",icono:"rayo",...datos}];
  if (premios.length) tarjetas.push({tipo:"premios",nombre:msg.premiosDeLaNoche,color:"Noche",
    icono:"trofeo",premios:premios.slice(0,3),...datos});
  if (logros.length) {
    for (const logro of logros) tarjetas.push({tipo:"logro",nombre:msg.logroDelGrupo,...logro});
  } else {
    const grupo=personalidad(s,categorias);
    tarjetas.push({tipo:"grupo",nombre:msg.personalidadDelGrupo,...grupo,frase:remate(grupo)});
  }
  tarjetas.push({tipo:"momento",nombre:msg.momentoDeLaNoche,...evento,frase:remate(evento)});
  for (const p of premios) {
    const [color,icono]=identidad[p.id];
    tarjetas.push({tipo:"individual",nombre:p.titulo,color,icono,...p});
  }
  return tarjetas;
}
