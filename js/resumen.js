// Las primeras frases son aptas para humor Básica. Cada nivel amplía la selección.
const frases = {
  apariciones:["Hasta las cartas te piden un autógrafo.","El reparto entero y tú en todos los papeles.","Has salido más que el anuncio de Spotify Premium.","Tu representante ya pide un camerino.","¿A quién has sobornado para salir tanto?"],
  ausencias:["Te hemos visto más en las fotos.","La próxima vez trae un cartel con tu nombre.","Has venido a aprovechar el wifi.","Hasta el vecino de arriba ha participado más.","Para pasar así de incógnito, cambia de grupo y ni avises."],
  virus:["Te ha tocado el abono de temporada.","Has coleccionado síntomas como cromos.","Sanidad recomienda mantener las distancias.","El grupo ya te saluda con el codo.","Tu historial clínico necesita un segundo tomo."],
  logros:["El grupo sigue sin sospechar nada.","Tu cara de inocencia merece un premio aparte.","El CNI te ha dejado dos llamadas perdidas.","Ni tu madre sabe a qué te dedicas.","Has mentido tan bien que ahora dudamos de tu nombre."],
  traiciones:["Lo del pacto era orientativo.","Ya nadie te deja las llaves de casa.","Tu palabra tiene un periodo de prueba muy corto.","Por treinta monedas vendías hasta el sofá.","El puñal venía incluido en el apretón de manos."],
  policia:["Has venido con el silbato de casa.","Se te ha quedado pequeña la placa.","Ya has pedido un radar para el pasillo.","Te han dado autoridad y te has venido arriba.","Menos mal que no podías poner multas."],
  sacrificios:["Tus vecinos te deben una.","Has salvado a ambos lados del sofá.","El grupo te quiere de vecino para siempre.","Tú poniendo el pecho y el resto mirando.","Deja de hacer favores, que se acostumbran."],
  rechazos:["Primero tú y luego ya veremos.","Tus vecinos están buscando otro sitio.","La solidaridad libraba hoy.","Te han borrado del grupo de la comunidad.","A tu lado ya solo se sienta el abrigo."],
  pactos:["Tu palabra sigue en pie.","Contigo sí se puede compartir un secreto.","Todavía crees en las promesas de una previa.","Te fiarías hasta de un contrato sin leer.","Demasiada decencia para esta panda."],
  traicionado:["Tú sí leíste el pacto.","Alguien te debe una explicación.","El próximo pacto, ante notario.","Te la han colado con contacto visual.","Te han puesto los cuernos en un contrato verbal."],
  encargos:["Otra misión para tu expediente.","Tu móvil se autodestruirá en cinco segundos.","El CNI te tiene en favoritos.","Tanta misión y sigues sin cobrar dietas.","Si cuentas a qué te dedicas, se acaba la fiesta."],
  fallos:["El disfraz no ha colado.","Lo de disimular lo dejamos para mañana.","Tu cara de póquer venía sin instrucciones.","Te han pillado antes de abrir la boca.","Con ese camuflaje te encuentran hasta en la niebla."],
  casino:["La mesa ya lleva tu nombre.","Tienes asiento reservado junto al crupier.","El casino te manda felicitaciones por Navidad.","Has venido a la previa por los dados.","Hasta la moneda conoce tus huellas."],
  derrotas:["Hoy la suerte se ha quedado en casa.","La próxima vez elige lo contrario.","Hasta la moneda te tiene manía.","El casino te debe una cesta de Navidad.","Apuesta por el lunes, a ver si desaparece."],
  inmune:["Ni un estornudo en toda la partida.","Has esquivado todos los virus.","Tu sistema inmune pide un aumento.","El gel de manos era para compartir.","Ni los virus han conseguido acercarse a ti."],
  elecciones:["El grupo te tiene en marcación rápida.","Siempre saben a quién señalar.","Para bien o para mal, se acuerdan de ti.","Lo tuyo ya parece nepotismo.","En la próxima votación exige abogado."],
  completo:["Desde la primera carta hasta los créditos.","Has visto toda la temporada del tirón.","Llegaste antes que los hielos.","Conoces demasiadas historias para irte ahora.","A estas alturas ya pagas alquiler."],
  hardcore:["Las cartas rojas saben tu nombre.","La dificultad máxima te ha elegido.","Te ha tocado la zona de turbulencias.","Has desbloqueado la letra pequeña del juego.","¿A quién has cabreado en Flipp?"]
};

const finales=[
  [10,"¿Ya os vais?", "Ha durado más elegir los nombres.", "Ni se ha calentado el sofá."],
  [25,"Esto solo era el calentamiento.", "Justo cuando empezaba lo bueno.", "Os habéis dejado lo mejor para luego."],
  [50,"La previa se ha puesto interesante.", "Ya hay anécdotas para mañana.", "El grupo se va con material nuevo."],
  [75,"Mañana habrá explicaciones.", "Que alguien guarde el acta de esta reunión.", "Lo de hoy queda entre nosotros."],
  [100,"Habéis perdido la noción del tiempo.", "El reloj lleva un rato pidiendo atención.", "Se os ha hecho de noche dos veces."],
  [150,"¿No ibais a salir de fiesta?", "La previa se ha convertido en el plan.", "El taxi ya ha vuelto a casa."],
  [Infinity,"La discoteca ya ha cerrado.", "¿Quién se encarga del desayuno?", "Buenos días. Habéis vuelto a hacerlo."]
];

export function mensajeFinal(rondas) {
  const [, ...opciones]=finales.find(([tope])=>rondas<=tope);
  return opciones[Math.floor(Math.random()*opciones.length)];
}

const categorias=[
  ["virus","Paciente cero",2,"virus","virus"],
  ["logros","El infiltrado",1,"misión cumplida","misiones cumplidas"],
  ["traiciones","El Judas",2,"traición","traiciones"],
  ["policia","El guardián de la ley",2,"vez como policía","veces como policía"],
  ["sacrificios","El kamikaze",1,"sacrificio","sacrificios"],
  ["rechazos","El egoísta",1,"sacrificio rechazado","sacrificios rechazados"],
  ["pactos","El fiel",1,"pacto respetado","pactos respetados"],
  ["traicionado","El cornudo",1,"traición sufrida","traiciones sufridas"],
  ["encargos","El agente del CNI",2,"misión recibida","misiones recibidas"],
  ["fallos","El inútil encubierto",1,"misión fallida","misiones fallidas"],
  ["casino","El ludópata",2,"partida de Casino","partidas de Casino"],
  ["derrotas","El gafe",2,"derrota en Casino","derrotas en Casino"],
  ["elecciones","El enchufado",2,"elección del grupo","elecciones del grupo"],
  ["hardcore","El elegido",1,"aparición Hardcore","apariciones Hardcore"]
];

export function premios(s,humor="basica") {
  const candidatos=[];
  const grupo=s.personas;
  // Conservar los empates parciales y descartar los que abarcan a todo el grupo.
  function proponer(id,titulo,personas,puntos,descripcion,minimo,prioridad=0) {
    if (personas.length<2) return;
    const valores=personas.map(puntos);
    const mejor=Math.max(...valores);
    if (mejor<minimo) return;
    const ganadores=personas.filter((_,i)=>valores[i]===mejor);
    if (ganadores.length===personas.length) return;
    const segundo=Math.max(...valores.filter(v=>v<mejor));
    const margen=(mejor-segundo)/Math.max(1,Math.abs(mejor));
    const peso=prioridad+margen+1/ganadores.length+Math.min(1,mejor/5);
    candidatos.push({id,titulo,ganadores,peso,detalle:descripcion(ganadores)});
  }

  const habituales=grupo.filter(p=>p.rondas>=Math.max(10,s.rondas*.4));
  const tasa=p=>p.apariciones/p.rondas;
  const porcentaje=([p])=>Math.round(100*tasa(p))+" % de las rondas disputadas";
  proponer("apariciones","El protagonista",habituales,tasa,porcentaje,0,1);
  proponer("ausencias","El desaparecido",habituales,p=>1-tasa(p),porcentaje,0,1);
  for (const [id,titulo,min,singular,plural] of categorias) {
    proponer(id,titulo,grupo,p=>p[id]??0,([p])=>p[id]+" "+(p[id]===1?singular:plural),min);
  }
  proponer("inmune","El intocable",grupo,p=>Number(p.rondas>=30 && p.exposiciones>=3 && !p.virus),
    ()=>"Sin virus en 30 rondas o más",1);
  if (s.rondas>=50) proponer("completo","El superviviente",grupo,p=>Number(p.rondas===s.rondas),
    ()=>"Las "+s.rondas+" rondas de principio a fin",1);

  const lista=[],reparto=new Map();
  const total=p=>reparto.get(p)??0;
  const niveles={basica:2,gamberra:3,sin_filtro:4,cancelable:5};
  while (lista.length<6 && candidatos.length) {
    // Recalcular tras cada premio para dar preferencia a caras nuevas.
    const relevancia=c=>c.peso-2*Math.max(...c.ganadores.map(total));
    candidatos.sort((a,b)=>relevancia(b)-relevancia(a));
    const {id,titulo,ganadores,detalle}=candidatos.shift();
    if (ganadores.some(p=>total(p)>=2)) continue;
    for (const p of ganadores) reparto.set(p,total(p)+1);
    const frase=frases[id][Math.floor(Math.random()*(niveles[humor]??2))];
    lista.push({id,titulo,nombres:ganadores.map(p=>p.nombre),detalle,frase});
  }
  return lista;
}
