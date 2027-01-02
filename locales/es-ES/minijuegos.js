export const subcategorias = {
  juicio:"El juicio", sincronizados:"Sincronizados", roast:"Roast", senala:"Señala al culpable", herencia:"La herencia",
  mision:"Misión secreta", traidor:"El traidor", sacrificio:"El sacrificio", bomba:"Bomba",
  reflejos:"Reflejos", precision:"Punto exacto", cronometro:"A ciegas", penaltis:"Penaltis",
  casino:"Casino", mimica:"Mímica", tabu:"Tabú"
};

export const pistasPrivadas = {
  mimica:{objeto:"pista",titulo:"Solo para quien actúa"},
  tabu:{objeto:"palabras",titulo:"Tabú · Palabra secreta y cinco prohibidas"},
  lectura_labios:{objeto:"frase",titulo:"Solo para quien vocaliza"},
  quien_soy:{objeto:"identidad",titulo:"Solo para el grupo · Ocultadla antes de empezar"}
};

export const instrucciones = {
  regla_global:[
    "Pueden coincidir hasta tres reglas. Consulta los efectos activos para verlas.",
    "Si hay conflicto, manda la carta actual, después el Virus o misión y luego la regla global. Las normas inventadas van al final.",
    "Una misma acción solo se penaliza una vez. Cumplir un castigo no provoca otro."
  ],
  mimica:[
    "Solo quienes actúan pueden ver la pista. El tiempo empieza al pulsar «Empezar».",
    "En «Solo gestos» no vale hablar. Si se permite hablar, no digáis la respuesta.",
    "Quien acierte reparte. Si nadie acierta, paga cada intérprete."
  ],
  tabu:[
    "Mira la palabra en privado. El reloj arranca al pulsar «Empezar».",
    "Da pistas sin decir la solución ni las cinco palabras prohibidas. Vale una respuesta equivalente.",
    "Quien acierte reparte. Si dices una prohibida, revelas la solución o se acaba el tiempo, te toca a ti."
  ],
  bomba:[
    "La persona indicada en la carta pulsa «Empezar».",
    "Da una respuesta válida, sin repetir, y pasa el móvil al siguiente.",
    "El tiempo es secreto. Quien tenga el móvil al explotar recibe el castigo."
  ],
  penaltis:[
    "Quien tira elige un lado en secreto y pasa el móvil.",
    "Quien para elige hacia dónde se lanza. Después mira todo el grupo.",
    "Si es gol, paga quien para. Si adivina el lado, paga quien tira, y el doble."
  ],
  mision:[
    "Solo la persona elegida debe leer la misión.",
    "Consigue tu objetivo dentro del plazo sin pedirlo directamente. Si te descubren, pierdes.",
    "Al final el grupo decide si lo lograste. Si ganas, repartes. Si pierdes, te toca a ti."
  ],
  sincronizados:[
    "Contad hasta tres y responded a la vez sin daros pistas.",
    "Si coincidís, repartís la cantidad indicada entre los dos. Si no, cada uno la recibe entera."
  ],
  juicio:[
    "La defensa tiene 15 segundos para inventar una excusa.",
    "El juez decide si absuelve o condena. Solo paga la persona acusada si hay condena."
  ],
  senala:["Señalad a otra persona a la vez. Si hay empate en cabeza, la penalización se aplica a cada persona empatada."],
  roast:[
    "Improvisa una pulla sobre la persona de la carta siguiendo el tema.",
    "El público decide si ha tenido gracia. Si no le convences, te toca a ti."
  ],
  ruleta:["La persona indicada elige por todo el grupo. Al tocar un color gira la ruleta.",
    "Hay ocho casillas rojas, ocho negras y dos verdes. Si acertáis, os salváis. Si falláis, la penalización es para cada uno."],
  moneda:["Elige cara o cruz. Si aciertas, eliges quién recibe la penalización. Si fallas, la recibes tú."],
  dados:["Pulsad una vez para lanzar los dos dados.","Pierde el número más bajo. Si empatáis, repetid la tirada."],
  dadoGrupo:["Mostrad a la vez del 1 al 6 con los dedos. No cambiéis de número.","Lanzad el dado. Pierden quienes coincidan con el resultado."],
  maldita:["Elige una de las seis cartas. Si te salvas, pasa el móvil a quien quieras.","Quien descubra la maldita recibe el máximo de la intensidad actual."],
  naipes:["Adivina si la próxima carta es mayor o menor. El as vale 1 y el rey 13.",
    "Si empatas, repites. Cada acierto suma uno al bote. Vosotros decidís quién sigue.",
    "Quien falle recibe todo el bote. El bote se detiene en el máximo de la intensidad actual."]
};
