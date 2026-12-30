# Diseño y estilos

css/styles.css es el punto de entrada. El orden de los @import mantiene la cascada de la 1.12. modos.css precede a base.css. Los ajustes para pantallas pequeñas y orientación se aplican después de los componentes. maldita.css conserva las reglas finales del tablero.

- Menú, jugadores y carrusel en css/menu.css, css/modos.css y js/menu/. El desplazamiento al escribir se limita al lobby. Comprueba el teclado de iOS, nombres largos, duplicados, veinte jugadores y el cierre del teclado.
- Personalización en css/ajustes.css. Mantén el orden del catálogo y los iconos de los mazos. Verifica las vistas de mazos propios y las extensiones.
- Partida en css/partida.css, minijuegos.css y maldita.css. El tamaño se calcula con el área real de la carta. Prueba textos largos, botones de al menos 44 px en la carta y los dos sentidos de orientación.
- Diálogos, resultados y adaptación en dialogos.css, resultados.css y adaptacion.css. Comprueba pausa, historial, galería y regreso al menú.
- El editor y Admin conservan sus propios estilos. Ambos comparten el HTML público. Evita duplicar identificadores.

Conserva el contraste, el foco visible, los nombres accesibles y la opción de movimiento reducido. Evita añadir explicaciones que repitan información ya visible.
