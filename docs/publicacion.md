# Comprobación y publicación

Ejecuta los comandos en la raíz con Node 24. Las equivalencias npm son opcionales. No hay paquetes que instalar.

| Trabajo | Node | npm |
| --- | --- | --- |
| Servidor local | node scripts/dev.mjs | npm run dev |
| Regenerar datos e índice de caché | node scripts/manifest.mjs | npm run manifest |
| Validar todas las regiones | node scripts/validar.mjs | npm run validar |
| Pruebas automáticas | node --test tests/*.test.mjs | npm test |
| Preparar carpeta | node scripts/build.mjs | npm run build |
| Preparar y pasar las pruebas | node scripts/build.mjs --release | npm run release |

## Procedimiento

1. Revisa git status. Para una versión nueva actualiza js/version.js y reinicia la revisión. Para un parche de la misma versión incrementa la revisión.
2. Ejecuta node scripts/build.mjs --release. El script comprueba la generación determinista y valida antes de copiar. Si la carpeta anterior tiene archivos ajenos, apártala sin borrar su contenido. Guarda en Git los generados locales/registro.js, recursos.js, js/comun/catalogo.js, data/revision.js y los manifest.json regionales.
3. Ejecuta node scripts/dev.mjs --build. Abre http://127.0.0.1:8080/ y /admin/. Usa también un perfil con una versión anterior para verificar que el aviso de actualización espera a que el menú esté libre. Acepta la actualización y prueba recargar sin conexión después de la instalación.
4. Verifica los controles con la [lista de diseño](diseno.md) y ejecuta la prueba de navegador inferior. Para reproducir sorteos usa node scripts/simular.mjs 100 40 6 180.
5. Publica el contenido de Flipp-publicar en el origen y ruta habituales. Incluye Admin. No subas el repositorio completo, copias de seguridad ni archivos de pruebas. Ningún comando de esta tabla sube archivos ni modifica Git.

Para volver atrás, conserva una copia del paquete anterior y despliega todos sus recursos juntos. Comprueba en un perfil actualizado que el worker instala el paquete restaurado y respeta las sesiones.

## Prueba de interfaz en Edge

En PowerShell, con Edge instalado, ejecuta ambas líneas en la misma sesión. El título del HTML resultante debe ser OK. El informe verifica recorridos, tamaños, historial y restauración de minijuegos. No sustituye una prueba con teclado y giro reales en iOS.

    $dir = node tests/historial.mjs
    & 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' --headless=new --window-size=390,844 --blink-settings=availablePointerTypes=4,primaryPointerType=4 --disable-gpu --no-first-run "--user-data-dir=$dir/profile" --dump-dom --virtual-time-budget=30000 --mute-audio "$dir/test.html" | Select-Object -First 1

Para verificar la duración, repite el comando de Edge con `$dir = node tests/duracion-navegador.mjs`. Comprueba un minijuego y el cierre de un efecto en la última ronda, la recuperación del aviso, seguir sin límite y finalizar con el resumen exacto.

Para verificar específicamente el editor, repite el comando de Edge con `$dir = node tests/editor-navegador.mjs`. El título debe ser OK. Prueba la edición continua, el guardado, el autor protegido, la recuperación, la selección múltiple, el historial y distintas dimensiones de pantalla. El teclado real y el arrastre táctil requieren además una comprobación en dispositivo.

Para verificar el fondo del menú, repite el comando con `$dir = node tests/fondo-navegador.mjs`. Comprueba seis tamaños de ventana, la independencia del tamaño del lobby y la visibilidad al cambiar de pantalla.

## Caché

El worker combina versión, revisión, firma regional y firma de recursos. Durante la instalación reutiliza mazos cuya huella coincide y valida el catálogo completo antes de activar la versión. En localhost se prioriza la red para facilitar el desarrollo. Flipp y Admin tienen prefijos de caché separados. Los archivos de recursos se enumeran desde scripts/recursos.mjs, que también determina qué se copia y sirve.
