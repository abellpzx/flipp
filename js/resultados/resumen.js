import { msg, unidades, contar } from "../../locales/index.js";
import { frases, finales } from "../../locales/index.js";

export function mensajeFinal(rondas) {
  const [, ...opciones]=finales.find(([tope])=>rondas<=tope);
  return opciones[Math.floor(Math.random()*opciones.length)];
}


const papeles=[
  ["actor",msg.elShowman,msg.retosDeInterpretacion],
  ["romance",msg.elCasanova,msg.situacionesDeLigoteo],
  ["discurso",msg.elVendehumos,msg.retosDeImprovisacion],
  ["acusado",msg.elSospechosoHabitual,msg.acusacionesFicticias],
  ["autoridad",msg.elDictador,msg.papelesDeAutoridad],
  ["objetivo",msg.elSacoDeBoxeo,msg.bromasRecibidas],
  ["hater",msg.elHater,msg.pullasAsignadas]
];
const resultados=[
  ["virus",msg.pacienteCero,2,unidades.virus.one,unidades.virus.other],
  ["logros",msg.elInfiltrado,1,msg.misionCumplida2,msg.misionesCumplidas],
  ["traiciones",msg.elJudas,1,msg.traicion,msg.traiciones2],
  ["sacrificios",msg.elKamikaze,1,unidades.sacrificio.one,unidades.sacrificio.other],
  ["traicionado",msg.elCornudo,1,msg.traicionSufrida,msg.traicionesSufridas],
  ["derrotas",msg.elGafe,2,msg.derrotaEnCasino,msg.derrotasEnCasino],
  ["elecciones",msg.elEnchufado,3,msg.eleccion,msg.elecciones],
  ["hardcore",msg.elElegido,2,msg.aparicionHardcore,msg.aparicionesHardcore]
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
  const porcentaje=p=>Math.round(100*tasa(p))+msg.deLasRondasDisputadas;
  proponer("apariciones",msg.elProtagonista,habituales,tasa,media*1.25,porcentaje,p=>p.apariciones>=10);
  proponer("ausencias",msg.elDesaparecido,habituales,p=>1-tasa(p),0,porcentaje,p=>p.rondas>=30 && tasa(p)<media*.6);
  for (const [id,titulo,min,singular,plural] of resultados) {
    proponer(id,titulo,grupo,p=>p[id]??0,min,p=>contar(p[id],singular,plural),
      p=>id!=="derrotas" || p.derrotas>p.casino/2);
  }
  proponer("inmune",msg.elIntocable,grupo,p=>Number(p.rondas>=30 && p.exposiciones>=5 && !p.virus),1,
    ()=>msg.sinVirusEn30RondasOMas);
  for (const [id,titulo,unidad] of papeles) {
    proponer(id,titulo,grupo,p=>p[id]??0,3,p=>p[id]+" "+unidad,undefined,true);
  }
  const parejas=Object.values(s.parejas??{});
  proponer("tension",msg.laTensionNoResuelta,parejas,p=>p.romance??0,3,p=>p.romance+msg.situacionesRomanticas,undefined,true);
  proponer("rivales",msg.losEternosRivales,parejas,p=>p.rivales??0,3,p=>p.rivales+msg.enfrentamientos,undefined,true);

  const lista=[],reparto=new Map();
  const total=p=>reparto.get(p)??0;
  const niveles={basica:2,gamberra:3,sin_filtro:5};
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
