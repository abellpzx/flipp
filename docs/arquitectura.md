# Arquitectura de Flipp 1.15.0

## Del arranque a la primera carta

1. index.html carga js/version.js y js/app.js. Admin entra por admin/inicio.js y reutiliza el cuerpo del HTML público mediante admin/admin.js. Las rutas relativas a la página cambian en /admin/. Para recursos de módulos usa new URL con import.meta.url.
2. js/app.js registra el service worker y muestra la bienvenida. En paralelo, js/motor/mazo.js lee la región, monta las listas y valida el catálogo. Este archivo también se ejecuta mediante importScripts y en Node. Mantén su compatibilidad con los tres entornos.
3. personalizados/index.js intenta abrir IndexedDB y añade los mazos propios al catálogo. La aplicación puede continuar sin el editor. Su formato de intercambio se valida en personalizados/archivo.js.
4. js/partida/partida.js conecta el menú y las preferencias con el motor, la pausa, el historial de pantalla y los resultados. El motor recibe la configuración al empezar o restaurar. No debe depender del DOM.
5. js/motor/selector.js y equilibrado.js deciden el reparto. variables.js resuelve las listas. El motor devuelve pantallas con fragmentos y efectos. partida/carta.js ajusta la escala y dibuja enunciados, partida/efectos.js consulta los efectos activos y minijuegos/index.js monta las interacciones.
6. js/resultados/ prepara el resumen, los premios, las historias y las imágenes para compartir. La revisión de Admin usa admin/revisiones.js y exporta las marcas por separado.

## Qué archivo editar

| Cambio | Origen |
| --- | --- |
| Mazo, título regional o listas | data/<región>/<grupo>/<id>.jsonc y variables.jsonc |
| Color, peso, iconos, carpeta, posición y orden de recorrido | data/catalogo.json |
| Orden de grupos y huecos de avances | data/grupos.json |
| Combinaciones del carrusel | js/menu/modos.js |
| Mercados y extensiones | data/regiones.json y js/region.js |
| Etiquetas y explicaciones regionalizadas | locales/<interfaz>/ y locales/registro.js generado |
| Controles compartidos y nombres de jugadores | js/comun/ |
| Archivo de interfaz para el editor y menú | js/comun/catalogo.js, generado |
| Recursos cacheados | scripts/recursos.mjs, que genera recursos.js mediante scripts/manifest.mjs |

El campo orden conserva el recorrido de Admin. posicion empieza en uno dentro del grupo visual e incluye los huecos reservados a avances. El orden de claves del catálogo se conserva al reconstruir categorías. Cambiar una posición de menú no debe cambiar la secuencia de cartas.

## Compatibilidad

js/entorno.js distingue las dos instalaciones con el prefijo admin_. Mantén el origen, las rutas de entrada, los identificadores de los manifiestos y las claves existentes para conservar datos. Las preferencias se leen en almacenamiento/storage.js. El historial persistente de memoria.js guarda identificadores y contadores. La sesión de sesion.js contiene jugadores, estado y pantalla, y caduca a las doce horas. No confundas esos datos con las copias visuales usadas al pulsar Atrás.

Los mazos propios se guardan en la base flipp_mazos, con el prefijo correspondiente. El campo local importado protege el autor de los archivos recibidos desde 1.14.0. El indicador opcional editado viaja en el archivo .flipp de formato 1 y es independiente de la fecha modificado. Los registros previos sin procedencia mantienen la edición local. Los borradores del editor y las revisiones de Admin tienen sus propias claves. Antes de cambiar un formato, añade la migración en el lector y una prueba con datos de la versión anterior. Nunca borres almacenes para resolver una actualización de caché.

El espacio de edición (`personalizados/espacio.js`) mantiene todo el mazo en un borrador local con la carta seleccionada. `edicion.js` recupera también los borradores antiguos con una carta pendiente separada, controla el historial de edición y valida todas las cartas antes de guardar. La prueba visual no modifica el catálogo ni el historial de partida. El orden, las copias y los cambios de aspecto solo llegan a IndexedDB al pulsar Guardar; el formato .flipp no cambia.
