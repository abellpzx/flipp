# Minijuegos

La entrada estable es montarJuego en js/minijuegos/index.js. Recibe los datos resueltos, estado serializable, ajuste visual, actualización de controles, resaltado de texto, reloj de partida, guardado y registro de resultados.

| Módulo | Interacciones |
| --- | --- |
| bomba.js | Bomba, audio y ritmo |
| arcade.js | Reflejos, precisión y cronómetro |
| penaltis.js | Penaltis entre dos personas |
| sonido.js | Sonidos compartidos por bomba, ruleta y penaltis |
| casino.js | Moneda, dados, dado de grupo, naipes y efecto de sonido compartido |
| ruleta.js y maldita.js | Ruleta y carta maldita |
| traicion.js | Egoísta, confianza, sacrificio y traidor |
| mision.js | Veredicto de la misión |

## Añadir una interacción

1. Define la mecánica y el identificador estable. Revisa humor.md antes de escribir contenido. Valida el identificador en js/motor/mazo.js y prepara sus datos en el motor. Confianza aparece al cierre mediante juegoFin.
2. Exporta una función que reciba ctx y regístrala en modos dentro de montarJuego. Utiliza escena, ayuda, botones y opciones del contexto. Mantén el orden de opciones de las sesiones existentes.
3. Usa azar(n) para decisiones reproducibles y ahora() para tiempo de partida. estado contiene pasos, sorteos y valores que se deben recuperar. vida conserva recursos transitorios, como audio y temporizador. No guardes nodos ni temporizadores en la sesión.
4. Durante vida.reproduciendo evita vibraciones y sonidos. Usa animar y terminar para evitar duplicar resultados. Si añades recursos, libéralos al detener y cerrar. Respeta las pausas, la orientación y la preferencia de movimiento reducido.
5. Actualiza la ayuda, el estilo y los casos de tests/historial.mjs. Comprueba la partida nueva y la reanudación, incluida una opción ya resuelta. Ejecuta las pruebas de Node y las de navegador por separado.
