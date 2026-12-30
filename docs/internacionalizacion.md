# Idioma y región

El idioma de los controles y la región de las cartas son decisiones independientes. Actualmente ambos usan es-ES. No hay detección automática ni selector de idioma.

## Contenido

Sigue [la guía de datos](../data/README.md). cargarRegion admite un código registrado o usa la región predeterminada. Se descargan solo los mazos de la región solicitada. Todas las regiones registradas deben cubrir el catálogo completo. El instalador sin conexión prepara la predeterminada.

## Interfaz

locales/index.js reexporta módulos ES de es-ES. Se usan módulos nativos para compartir los textos entre la PWA, Admin y Node sin peticiones JSON adicionales ni un compilador.

- interfaz.js contiene los nombres de grupos, las explicaciones de humor y la guía de mazos.
- modos.js contiene títulos y descripciones del carrusel.
- minijuegos.js contiene nombres, pistas privadas y reglas de ayuda.
- resultados.js contiene frases de premios y cierres.

La extracción es parcial. El HTML, el editor, Admin, las acciones dinámicas, los mensajes del motor y parte de los resultados aún contienen español. Antes de activar otro idioma, extrae esos textos, define las formas de singular y plural y comprueba la longitud de los botones. No traduzcas identificadores, claves de almacenamiento ni nombres de marcadores.
