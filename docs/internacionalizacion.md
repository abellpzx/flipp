# Idioma y región

Ajustes ofrece un selector gratuito compartido por la aplicación y Admin. La elección manual tiene prioridad sobre los idiomas del dispositivo. Se busca la variante exacta, por ejemplo es-MX o es-AR, y después una interfaz del mismo idioma. Si no hay coincidencia se usa la región predeterminada.

## Registro y disponibilidad

México (es-MX) y Argentina (es-AR) tienen banderas locales y catálogos independientes. Sus borradores iniciales comparten la interfaz española y parten de copias de los mazos principales de España, sin extensiones.

Edita data/regiones.json. Cada región define nombre, idioma, interfaz, publicada, extensiones y avances. La predeterminada debe ser pública. La [guía de contenido](../data/README.md) explica cómo crear una región, adaptar un mazo y compartir cartas.

Con publicada en false la región solo aparece en Admin. La distribución conjunta incluye los archivos de prueba para poder instalarlos en Admin. Esta opción controla la visibilidad y no protege información privada. La PWA pública prepara todas las regiones públicas sin conexión y Admin también prepara los borradores. Revisa el tamaño de la instalación antes de ampliar el número de mercados.

El selector valida la región de destino antes de guardar y recargar. Los mazos personalizados, jugadores y preferencias se comparten entre regiones de la misma instalación. Las partidas, historiales y revisiones se guardan por separado. Una partida pendiente puede recuperarse al volver a su región dentro del plazo habitual. España mantiene las claves anteriores. Admin conserva su almacenamiento separado.

## Interfaz

Varias regiones pueden compartir la misma carpeta locales/<interfaz> si pertenecen al mismo idioma. Para diferenciar sus textos copia la carpeta y cambia interfaz en el registro. Añade el recurso opcional icons/regiones/<código>.svg. El selector siempre muestra el nombre escrito.

- interfaz.js contiene grupos, guía, avances, humor, etiquetas de ajustes y la función contarCartas.
- modos.js contiene títulos y descripciones del carrusel.
- minijuegos.js contiene nombres, pistas privadas y reglas de ayuda.
- resultados.js contiene frases de premios y cierres.
- mensajes.js contiene textos dinámicos del juego, el editor y Admin.
- plantilla.js contiene los textos y atributos accesibles de los dos documentos HTML. Usa data-i18n para enlazarlos.

El generador crea locales/registro.js con módulos ES estáticos para la PWA, Admin y Node. locales/index.js expone el paquete de la región activa. No edites registro.js a mano. Regenera con node scripts/manifest.mjs.

Antes de publicar un idioma nuevo prueba la partida, el editor, los resultados y Admin. Revisa los plurales y el espacio disponible. Conserva los identificadores, las claves de almacenamiento y los marcadores.
