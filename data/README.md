# Contenido regional

## Editar y publicar

Cada carpeta regional usa un código de idioma y territorio. La 1.13 incluye es-ES.
El catálogo global define grupo, posición visual, orden de recorrido, iconos, colores y pesos. Los nombres se editan
en el archivo de cada mazo. El campo categorias se deduce del id del mazo si se omite.
Para cartas de varias categorías, conserva la lista completa con el mazo propietario primero.

Las listas de uso exclusivo viven en variables dentro del mazo. Si se usan en varios,
muévelas a variables.jsonc de la región. Las claves deben ser únicas en toda la región.

Desde la raíz, ejecuta después de editar:

    node scripts/manifest.mjs
    node scripts/validar.mjs
    node --test tests/*.test.mjs

Sigue la [guía de publicación](../docs/publicacion.md) para incluir los índices y recursos generados.
La revisión de cada archivo aumenta al cambiar su contenido. El cambio de firma activa
la actualización de la PWA. Para verificar sin escribir usa node scripts/manifest.mjs --comprobar.

Para añadir otra región, copia es-ES, elimina el manifiesto copiado, registra el nuevo
código en regiones.json y adapta los archivos manteniendo identificadores equivalentes.
Cada región contiene todos los mazos del catálogo. La aplicación carga solo la región
predeterminada. El cargador permite indicar otra explícitamente. Consulta [idiomas y regiones](../docs/internacionalizacion.md) para los textos de interfaz.

## Cartas

Usa el nombre de la primera categoría y un número consecutivo de tres cifras desde 001.
Añade las cartas nuevas al final de su categoría con el siguiente número libre.
Campos obligatorios: id, humor, hot y texto. detalle añade una segunda línea.
La primera categoría decide el color y el mazo. Se deben activar todas las categorías indicadas.
familia agrupa variantes para evitar repeticiones. juego activa una mecánica interactiva.
minJugadores incluye los papeles distintos y el público necesario. El mínimo por defecto es 2.
maxJugadores limita el tamaño del grupo cuando la mecánica lo requiere.
Mímica con pista: actuacion admite "individual" o "pareja". soloGestos prohíbe hablar.
Con textoFin, duracion es un entero positivo o [mínimo,máximo] en rondas contando la actual.
duracion 1 produce un giro inmediato. Los cierres y giros no consumen ronda.
etiquetaFin titula el cierre y cierrePrioritario lo adelanta frente a otros cierres ordinarios.
eleccion permite que J1 elija a J2 para textoFin. Saltar cancela el giro.
Un virus afecta a J1 salvo que afectados sea 2 (J1 y J2). Las misiones son virus con
juego "mision", una pista privada y un veredicto al cierre.
Solo con reglas globales, textoSoloReglas sustituye a texto si existe y no se programan cierres.
humor: 0 neutro, 1 Básica, 2 Gamberra, 3 Sin filtro.
hot: 0 normal, 1 requiere el Modo Picante. Independiente del humor.
Clasifica también la pista y el giro. Los valores dinámicos pueden elevar el humor de una carta.
El motor reserva estos cuatro marcadores. No se declaran como listas:
{cantidad_castigo} y {tipo_castigo} mantienen la cantidad y la unidad en toda la carta.
{tipo_castigo_plural} fuerza el plural. {castigo_maximo} usa el máximo del nivel actual
salvo en la categoría Hardcore, donde se muestra «el castigo máximo».
perfilCastigo opcional en cartas y categorías. La carta tiene prioridad y el valor por defecto es "normal".
"bajo" y "alto" usan los dos valores inferiores o superiores. "acumulativo" limita cada fallo y el total por persona.
Separa los objetos con coma. Las líneas que empiezan por // son comentarios.
Escribe «en {timer:15}» para crear un botón de 15 segundos (de 1 a 999).
Usa uno por pantalla, en texto o detalle. Cada textoFin o giro admite el suyo.
Para límites por turno o silencios escribe «3 s». Tabú y Mímica con pista ya tienen reloj.
Plantilla inactiva para copiar (quita // y cambia el id):
{"id":"mas_probable_006","categorias":["mas_probable"],"humor":1,"hot":0,"texto":"¿Quién es más probable que…?","detalle":"Señalad a la de tres. Los más votados reciben {cantidad_castigo} {tipo_castigo} cada uno."},
Peso relativo en sorteos ordinarios. Si se omite, vale 1.
Configuración de categorías. Para añadir preguntas no hace falta editar esta sección.
