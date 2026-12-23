// Las primeras frases son aptas para humor Básica. Cada nivel amplía la selección.
const frases = {
  actor:["El salón se te queda pequeño.","El Goya va de camino.","Hasta el sofá ha aplaudido.","Tu representante pide comisión.","Otra escena y cobras derechos de imagen."],
  romance:["El amor estaba en las cartas.","Cupido te tiene en favoritos.","Tinder ha pedido explicaciones.","Tu ex acaba de silenciarte.","Hasta el algoritmo quiere tu número."],
  discurso:["Qué facilidad de palabra.","Lo has vendido con mucha seguridad.","Ya puedes abrir un curso online.","Te compraríamos un piso sobre plano.","Hasta tu estafa piramidal tiene lista de espera."],
  acusado:["Otra cita en el juzgado.","Tu abogado ya viene de camino.","El juez te tutea.","Tu coartada necesita una coartada.","El turno de oficio te ha bloqueado."],
  autoridad:["Te han dejado al mando.","Una placa y ya das órdenes.","Las elecciones se aplazan.","La democracia duró dos rondas.","Te han dado un dedo y has disuelto el Congreso."],
  objetivo:["Hoy todas las bromas iban por ti.","El grupo te debe una disculpa.","Te han dejado el ego en obras.","La próxima vez cobra por aguantar.","Con amigos así, ahorras en enemigos."],
  hater:["Siempre tienes algo que añadir.","Has venido con la réplica preparada.","Tu filtro está de vacaciones.","Ni una estrella en Google.","Te han quitado el wifi y sigues dejando reseñas."],
  tension:["El guion insiste.","Cupido ha vuelto a repartir.","El grupo ya tiene una teoría.","Vuestros ex han abandonado el chat.","La próxima ronda la paga la prensa del corazón."],
  rivales:["Otra vez cara a cara.","La revancha ya tiene fecha.","Lo vuestro empieza a ser personal.","Los vecinos ya venden entradas.","Habéis convertido el salón en un derbi."],
  apariciones:["Hasta las cartas te piden un autógrafo.","El reparto entero y tú en todos los papeles.","Has salido más que el anuncio de Spotify Premium.","Tu representante ya pide un camerino.","¿A quién has sobornado para salir tanto?"],
  ausencias:["Te hemos visto más en las fotos.","La próxima vez trae un cartel con tu nombre.","Has venido a aprovechar el wifi.","Hasta el vecino de arriba ha participado más.","Para pasar así de incógnito, cambia de grupo y ni avises."],
  virus:["Te ha tocado el abono de temporada.","Has coleccionado síntomas como cromos.","Sanidad recomienda mantener las distancias.","El grupo ya te saluda con el codo.","Tu historial clínico necesita un segundo tomo."],
  logros:["El grupo sigue sin sospechar nada.","Tu cara de inocencia merece un premio aparte.","El CNI te ha dejado dos llamadas perdidas.","Ni tu madre sabe a qué te dedicas.","Has mentido tan bien que ahora dudamos de tu nombre."],
  traiciones:["Lo del pacto era orientativo.","Ya nadie te deja las llaves de casa.","Tu palabra tiene un periodo de prueba muy corto.","Por treinta monedas vendías hasta el sofá.","El puñal venía incluido en el apretón de manos."],
  sacrificios:["Tus vecinos te deben una.","Has salvado a ambos lados del sofá.","El grupo te quiere de vecino para siempre.","Tú poniendo el pecho y el resto mirando.","Deja de hacer favores, que se acostumbran."],
  traicionado:["Tú sí leíste el pacto.","Alguien te debe una explicación.","El próximo pacto, ante notario.","Te la han colado con contacto visual.","Te han puesto los cuernos en un contrato verbal."],
  derrotas:["Hoy la suerte se ha quedado en casa.","La próxima vez elige lo contrario.","Hasta la moneda te tiene manía.","El casino te debe una cesta de Navidad.","Apuesta por el lunes, a ver si desaparece."],
  inmune:["Ni un estornudo en toda la partida.","Has esquivado todos los virus.","Tu sistema inmune pide un aumento.","El gel de manos era para compartir.","Ni los virus han conseguido acercarse a ti."],
  elecciones:["El grupo te tiene en marcación rápida.","Siempre saben a quién señalar.","Para bien o para mal, se acuerdan de ti.","Lo tuyo ya parece nepotismo.","En la próxima votación exige abogado."],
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


const papeles=[
  ["actor","El showman","retos de interpretación"],
  ["romance","El Casanova","situaciones de ligoteo"],
  ["discurso","El vendehúmos","retos de improvisación"],
  ["acusado","El sospechoso habitual","acusaciones ficticias"],
  ["autoridad","El dictador","papeles de autoridad"],
  ["objetivo","El saco de boxeo","bromas recibidas"],
  ["hater","El hater","pullas asignadas"]
];
const resultados=[
  ["virus","Paciente cero",2,"virus","virus"],
  ["logros","El infiltrado",1,"misión cumplida","misiones cumplidas"],
  ["traiciones","El Judas",1,"traición","traiciones"],
  ["sacrificios","El kamikaze",1,"sacrificio","sacrificios"],
  ["traicionado","El cornudo",1,"traición sufrida","traiciones sufridas"],
  ["derrotas","El gafe",2,"derrota en Casino","derrotas en Casino"],
  ["elecciones","El enchufado",3,"elección","elecciones"],
  ["hardcore","El elegido",2,"aparición Hardcore","apariciones Hardcore"]
];

export function premios(s,humor="basica") {
  const candidatos=[], grupo=s.personas;
  if (grupo.length<2 || s.rondas<5) return [];
  function proponer(id,titulo,personas,puntos,minimo,detalle,admite=()=>true,estricto=false) {
    const valores=personas.map(puntos);
    const mejor=Math.max(...valores);
    if (mejor<minimo) return;
    const lideres=personas.filter((_,i)=>valores[i]===mejor);
    if (!lideres.every(admite)) return;
    const segundo=Math.max(0,...valores.filter(v=>v<mejor));
    const margen=(mejor-segundo)/Math.max(mejor,0.001);
    if (estricto && (lideres.length!==1 || margen<.25)) return;
    if (!estricto && lideres.length===personas.length) return;
    const ganadores=lideres.flatMap(p=>p.indices ? p.indices.map(i=>grupo[i]) : [p]);
    const peso=margen+1/ganadores.length+Math.min(1,mejor/5);
    candidatos.push({id,titulo,ganadores,peso,detalle:detalle(lideres[0])});
  }
  const habituales=grupo.filter(p=>p.rondas>=Math.max(10,s.rondas*.4));
  const tasa=p=>p.apariciones/p.rondas;
  const media=habituales.reduce((n,p)=>n+tasa(p),0)/Math.max(1,habituales.length);
  const porcentaje=p=>Math.round(100*tasa(p))+" % de las rondas disputadas";
  proponer("apariciones","El protagonista",habituales,tasa,media*1.25,porcentaje,p=>p.apariciones>=10);
  proponer("ausencias","El desaparecido",habituales,p=>1-tasa(p),0,porcentaje,p=>p.rondas>=30 && tasa(p)<media*.6);
  for (const [id,titulo,min,singular,plural] of resultados) {
    proponer(id,titulo,grupo,p=>p[id]??0,min,p=>p[id]+" "+(p[id]===1?singular:plural),
      p=>id!=="derrotas" || p.derrotas>p.casino/2);
  }
  proponer("inmune","El intocable",grupo,p=>Number(p.rondas>=30 && p.exposiciones>=5 && !p.virus),1,
    ()=>"Sin virus en 30 rondas o más");
  for (const [id,titulo,unidad] of papeles) {
    proponer(id,titulo,grupo,p=>p[id]??0,3,p=>p[id]+" "+unidad,undefined,true);
  }
  const parejas=Object.values(s.parejas??{});
  proponer("tension","La tensión no resuelta",parejas,p=>p.romance??0,3,p=>p.romance+" situaciones románticas",undefined,true);
  proponer("rivales","Los eternos rivales",parejas,p=>p.rivales??0,3,p=>p.rivales+" enfrentamientos",undefined,true);

  const lista=[],reparto=new Map();
  const total=p=>reparto.get(p)??0;
  const niveles={basica:2,gamberra:3,sin_filtro:4,cancelable:5};
  const limite=[20,40,80,120].filter(n=>s.rondas>=n).length+2;
  while (lista.length<limite && candidatos.length) {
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
