import { nivelNombre } from "./interfaz.js";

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
  sumar("riesgo","Grupo de riesgo",c.castigo_maximo,10,"cartas Hardcore","Mañana negaremos todo.");
  sumar("alarma","Estado de alarma",s.virus,8,"virus activados","El próximo saludo, con el codo.");
  sumar("amistad","Amistad en peligro",s.traiciones,3,"traiciones","El próximo pacto, ante notario.");
  sumar("operacion","Operación encubierta",s.logros,4,"misiones cumplidas","El acta de hoy es confidencial.");
  sumar("vegas","Las Vegas",s.casino,6,"juegos de Casino","El salón ya tiene crupier.");
  sumar("guerra","Zona de guerra",s.bombas,5,"bombas explotadas","Nadie quiere coger el móvil.");
  sumar("secta","La secta",c.regla_global,6,"reglas globales","Solo os faltan las túnicas.");
  sumar("ong","Una ONG",sacrificios,3,"sacrificios aceptados","El grupo entero os debe una.");
  sumar("academia","La Real Academia",cultura,15,"cartas de cultura","La próxima, en la biblioteca.");
  sumar("after","After de madrugada",s.hot,10,"cartas Hot o Muy Hot","El grupo ha subido la temperatura.");
  sumar("centenario","El centenario",s.rondas,100,"rondas","¿Quién dijo una última?");
  sumar("previa","¿No ibais a salir?",Math.floor(ms/60000),90,"minutos de juego","La previa era el plan.");
  return logros.sort((a,b)=>b.peso-a.peso).slice(0,3);
}

const titulares = [
  [10,"Una rápida y nos vamos.","Ni nos dio tiempo a sentarnos."],
  [30,"Esto era el calentamiento.","Solo una más. Palabra."],
  [60,"Íbamos a salir pronto.","Se suponía que esto era la previa."],
  [100,"La previa se nos fue de las manos.","La fiesta era aquí."],
  [Infinity,"La discoteca ya ha cerrado.","¿Quién pide el desayuno?"]
];

const contar = (n,uno,varios) => n+" "+(n===1 ? uno : varios);

function personalidad(s,categorias) {
  const c=s.porCategoria ?? {};
  const misiones=s.personas.reduce((n,p)=>n+(p.encargos ?? 0),0);
  const sacrificios=s.personas.reduce((n,p)=>n+(p.sacrificios ?? 0),0);
  const cultura=Object.entries(c).reduce((n,[id,total])=>n+(id.startsWith("cultura_") ? total : 0),0);
  const traiciones=contar(s.traiciones,"traición","traiciones");
  const opciones=[];
  function proponer(peso,titulo,dato,icono,color,suave,atrevida) {
    if (peso>=1) opciones.push({peso,titulo,dato,icono,color,suave,atrevida});
  }
  // Con pocas categorías elegidas, jugar muchas cartas del mismo tipo es más habitual.
  const umbral=Math.max(3,Math.ceil(s.rondas*Math.max(.2,1/Math.max(1,categorias.length))));
  if (s.traiciones && misiones) proponer((s.traiciones+misiones)/4,"Una red criminal.",
    traiciones+" · "+contar(misiones,"misión","misiones"),"daga","Noche",
    "El acta de hoy es confidencial.","La amistad está sobrevalorada.");
  proponer(s.virus/Math.max(4,s.rondas*.12),"Una pandemia.",s.virus+" virus activados","virus","Lima",
    "El próximo saludo, con el codo.","Sanidad ya está investigando.");
  proponer((s.casino ?? 0)/Math.max(3,s.rondas*.08),"Un casino clandestino.",s.casino+" juegos de casino","dados","Hardcore",
    "La mesa del salón ya tiene crupier.","La banca gana. Vosotros veréis.");
  proponer((c.regla_global ?? 0)/umbral,"Todo por decreto.",c.regla_global+" reglas globales","ojos","Noche",
    "Todos a una, por decreto.","Solo os faltan las túnicas.");
  proponer((c.caos ?? 0)/umbral,"Un desastre organizado.",c.caos+" cartas de Caos","explosion","Naranja",
    "Al menos había un plan.","Nadie estaba al mando. Se nota.");
  proponer(cultura/umbral,"Una reunión de intelectuales.",cultura+" cartas de cultura","corona","Azul",
    "La próxima, en la biblioteca.","Mucho saber y nadie sabe dónde están las llaves.");
  if (s.traiciones) proponer((c.dilema ?? 0)/Math.max(3,umbral/2),"Una familia disfuncional.",
    c.dilema+" dilemas · "+traiciones,"cuernos","Rosa","La sobremesa promete.","En Navidad, mesas separadas.");
  proponer(sacrificios/2,"Vecinos ejemplares.",sacrificios+" sacrificios","corazon","Menta",
    "Hoy nadie se quedó atrás.","Tanta bondad empieza a ser sospechosa.");
  proponer((c.castigo_maximo ?? 0)/umbral,"Sin miedo al rojo.",c.castigo_maximo+" cartas Hardcore",
    "calavera","Hardcore","Las cartas rojas son lo vuestro.","Mañana negaremos todo.");
  return opciones.sort((a,b)=>b.peso-a.peso)[0] ?? {
    titulo:"El comité de fiestas.",dato:s.personas.length+" jugadores · "+s.rondas+" rondas",
    icono:"trofeo",color:"Noche",suave:"Queda aprobada otra partida.",atrevida:"Nadie recuerda quién convocó la reunión."
  };
}

function momento(s) {
  const lider=[...s.personas].sort((a,b)=>(b.traiciones ?? 0)-(a.traiciones ?? 0))[0];
  if (lider?.traiciones) return {
    nombres:[lider.nombre],titulo:lider.traiciones===1 ? "traicionó una vez." : "traicionó "+lider.traiciones+" veces.",
    suave:"Lo del pacto era orientativo.",atrevida:"Y todavía le dejáis organizar las vacaciones.",icono:"daga",color:"Rosa"
  };
  if (s.bombas) return {titulo:contar(s.bombas,"bomba explotó.","bombas explotaron."),
    suave:"El móvil sigue entero.",atrevida:"Nadie quiere volver a coger ese móvil.",icono:"explosion",color:"Naranja"};
  if (s.virus) return {titulo:s.virus+" virus. "+s.personas.length+" personas.",
    suave:"Menudo contagio.",atrevida:"Sanidad ya está investigando.",icono:"virus",color:"Lima"};
  if (s.logros) return {titulo:contar(s.logros,"misión cumplida.","misiones cumplidas."),
    suave:"Aquí hay talento para el espionaje.",atrevida:"El CNI está contratando.",icono:"espia",color:"Menta"};
  const [primero,segundo]=[...s.personas].sort((a,b)=>b.apariciones-a.apariciones);
  if (primero?.apariciones>segundo?.apariciones) return {
    nombres:[primero.nombre],titulo:"apareció en "+contar(primero.apariciones,"ronda.","rondas."),
    suave:"Hoy se llevó todos los focos.",atrevida:"Hasta el algoritmo tiene favoritos.",icono:"corona",color:"Oro"
  };
  return {titulo:"La última carta.",dato:"Ronda "+s.rondas+" · "+s.personas.length+" jugadores",
    suave:"Alguien tenía que poner fin a esto.",atrevida:"El único acuerdo de la noche.",icono:"rayo",color:"Azul"};
}

// Generar el contenido una vez al finalizar. Cambiar la paleta nunca vuelve a sortear frases.
export function crearHistorias(s,premios,ms,humor,categorias=[],logros=logrosGrupo(s,ms)) {
  const minutos=Math.floor(ms/60000);
  const duracion=minutos ? minutos+" min" : Math.floor(ms/1000)+" s";
  const datos={duracion,rondas:s.rondas,jugadores:s.personas.length,intensidad:nivelNombre(s.intensidad)};
  const [,a,b]=titulares.find(([tope])=>minutos<tope);
  const remate=ficha=>["sin_filtro","cancelable"].includes(humor) ||
    (humor==="gamberra" && Math.random()<.5) ? ficha.atrevida : ficha.suave;
  const evento=momento(s);
  const tarjetas=[{tipo:"resumen",nombre:"La previa en números",titulo:Math.random()<.5?a:b,
    color:"Lima",icono:"rayo",...datos}];
  if (premios.length) tarjetas.push({tipo:"premios",nombre:"Premios de la noche",color:"Noche",
    icono:"trofeo",premios:premios.slice(0,3),...datos});
  if (logros.length) {
    for (const logro of logros) tarjetas.push({tipo:"logro",nombre:"Logro del grupo",...logro});
  } else {
    const grupo=personalidad(s,categorias);
    tarjetas.push({tipo:"grupo",nombre:"Personalidad del grupo",...grupo,frase:remate(grupo)});
  }
  tarjetas.push({tipo:"momento",nombre:"Momento de la noche",...evento,frase:remate(evento)});
  for (const p of premios) {
    const [color,icono]=identidad[p.id];
    tarjetas.push({tipo:"individual",nombre:p.titulo,color,icono,...p});
  }
  return tarjetas;
}
