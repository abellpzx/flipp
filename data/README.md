# Contenido regional

## Editar y publicar

Cada carpeta regional usa un código de idioma y territorio. La región inicial es es-ES.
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

## Crear una variante regional

Desde la raíz, este ejemplo genera un borrador para Admin con todos los mazos principales y únicamente dos extensiones.

    node scripts/crear-region.mjs es-CO "Español (Colombia)" es-ES casino arcade

Los argumentos son el código nuevo, el nombre visible, la región de origen y los identificadores de las extensiones que quieras copiar. Omite las extensiones para empezar sin ninguna. El comando rechaza destinos existentes. Copia las listas y archivos como punto de partida. Revisa todo el contenido antes de publicarlo.

- Edita cada variante en data/<región>/<grupo>/<id>.jsonc. El nombre, las cartas y las listas son independientes. Los campos opcionales descripcion y ejemplo personalizan la guía sin cambiar la interfaz de otras regiones.
- Cada región debe tener su archivo propio para cada mazo principal. No hay que igualar las cantidades ni traducir carta por carta.
- Para activar una extensión existente, añade su id en extensiones de esa región en regiones.json y crea su archivo en data/<región>/packs/. Al retirarla de la lista queda fuera del manifiesto, el menú y la partida. Revisa las cartas que dependan de varias categorías.
- Para una extensión nueva, añade una ficha al catálogo con grupo packs, orden y posición libres. Elige dos símbolos existentes o añade los nuevos a icons/fondos.svg. Crea archivos solo en las regiones que la ofrecen. El modo flipp la incluye automáticamente. Para otros modos edita js/menu/modos.js.
- Los avances son independientes. Define su posición en grupos.json, sus textos y estilos en el objeto avances de la interfaz y añade el id a avances en cada región que deba mostrarlo. Al convertir un avance en mazo, retira primero su posición reservada.

## Compartir cartas opcionalmente

Para compartir un mazo entre mercados del mismo idioma, crea data/comun/es/clasica/yo_nunca.jsonc con id, cartas y opcionalmente variables. Sigue existiendo un archivo regional con id, nombre y cartas, que puede contener una lista vacía si la base aporta cartas. Las extensiones comunes siguen requiriendo activación por región.

1. Al cargar, se toman las cartas comunes salvo los identificadores del campo regional excluir y los que tienen variante local.
2. Se añaden las cartas propias en su orden. Para adaptar una común, escribe la carta completa con el mismo id. Para añadir otra, usa un id libre.
3. Las listas del mazo regional sustituyen a las del común por clave. Las listas globales siguen en variables.jsonc de cada mercado.
4. Si el resultado queda vacío, hay identificadores duplicados, exclusiones inválidas o categorías ausentes, la generación falla.

Ejecuta los comandos de generación y validación anteriores. Consulta [idiomas y regiones](../docs/internacionalizacion.md) antes de activar la publicación.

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
Usa {castigo} para la cantidad con su unidad, o {cantidad_castigo} y {tipo_castigo} por separado. {castigo_bajo}, {castigo_medio} y {castigo_maximo} dan el mínimo, punto medio y máximo del nivel actual, también en Hardcore. Se conservan {tipo_castigo_plural} y {tope_numerico} por compatibilidad.

El perfilCastigo de la carta tiene prioridad sobre el de su categoría. El valor predeterminado es "normal". Los perfiles "bajo" y "alto" usan los dos valores inferiores o superiores. "acumulativo" asigna el mínimo por fallo (2 en Suave, 3 en Normal y 4 en Fuerte), sin límite de acumulación.
Separa los objetos con coma. Las líneas que empiezan por // son comentarios.
Escribe «en {timer:15}» para crear un botón de 15 segundos (de 1 a 999).
Usa uno por pantalla, en texto o detalle. Cada textoFin o giro admite el suyo.
Para límites por turno o silencios escribe «3 s». Tabú y Mímica con pista ya tienen reloj.
Plantilla inactiva para copiar (quita // y cambia el id):
{"id":"mas_probable_006","categorias":["mas_probable"],"humor":1,"hot":0,"texto":"¿Quién es más probable que…?","detalle":"Señalad a la de tres. Los más votados reciben {castigo} cada uno."},
Peso relativo en sorteos ordinarios. Si se omite, vale 1.
Configuración de categorías. Para añadir preguntas no hace falta editar esta sección.
