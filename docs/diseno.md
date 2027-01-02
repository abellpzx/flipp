# Diseño y estilos

Los símbolos ui- de index.html usan Phosphor Bold y las coronas y candados de flipp+ usan Fill. Reutiliza iconoUI para acciones dinámicas. Las banderas SVG se guardan en icons/regiones con el código regional. Mantén las licencias en icons/licencias.txt y los dibujos de mazos y minijuegos separados de los iconos de interfaz.

css/styles.css es el punto de entrada. El orden de los @import mantiene la cascada de la 1.12. modos.css precede a base.css. Los ajustes para pantallas pequeñas y orientación se aplican después de los componentes. maldita.css conserva las reglas finales del tablero.

- Menú, jugadores y carrusel en css/menu.css, css/modos.css y js/menu/. Al escribir, el lobby permanece fijo y solo se puede desplazar la lista de jugadores. Comprueba el teclado de iOS, nombres largos, duplicados, veinte jugadores y el cierre del teclado.
- El fondo del menú principal ocupa #app de forma independiente al lobby. Sus símbolos se distribuyen en los laterales según el ancho disponible y permanecen estáticos, incluidos los ajustes por el teclado. Comprueba que se oculta al salir del menú o pedir el giro.
- Personalización en css/ajustes.css. Mantén el orden del catálogo y los iconos de los mazos. Verifica las vistas de mazos propios y las extensiones.
- Ajustes generales en css/ajustes.css y js/menu/generales.js. Las preferencias se guardan por separado de la partida. En dispositivos táctiles, el lobby, los ajustes, la personalización y sus diálogos (incluido el editor) muestran el aviso de giro en horizontal sin descartar cambios. La vista ampliada de una carta usa un diálogo de partida horizontal. Al cerrarlo se recupera el editor vertical.
- Partida en css/partida.css, minijuegos.css y maldita.css. El tamaño se calcula con el área real de la carta. Prueba textos largos, botones de al menos 44 px en la carta y los dos sentidos de orientación.
- Diálogos, resultados y adaptación en dialogos.css, resultados.css y adaptacion.css. Comprueba pausa, historial, galería y regreso al menú.
- El editor y Admin conservan sus propios estilos. Ambos comparten el HTML público. Evita duplicar identificadores. En Editar mazo, las pestañas Cartas y Mazo comparten un borrador; el carrusel, la vista general y la barra de herramientas deben mantenerse accesibles sin que se desplace todo el diálogo. Comprueba la selección múltiple, el reordenamiento, el historial, la prueba horizontal y la recuperación del borrador; con el teclado abierto, el carrusel se oculta y la carta reduce su altura.

Conserva el contraste, el foco visible, los nombres accesibles y la opción de movimiento reducido. Evita añadir explicaciones que repitan información ya visible.
