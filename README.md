# Flipp

Juego de fiesta en dos PWA que comparten motor e interfaz. La carpeta de trabajo contiene también el editor de mazos, scripts de desarrollo y pruebas. Usa Node 24, sin instalar dependencias.

## Desarrollo local

    node scripts/manifest.mjs
    node scripts/dev.mjs

Abre http://127.0.0.1:8080/ o http://127.0.0.1:8080/admin/. Para cerrar el servidor pulsa Ctrl+C. Reinícialo si añades archivos. No abras index.html mediante file://.

## Antes de entregar

    node scripts/build.mjs --release

Este comando regenera índices, valida el contenido, ejecuta las pruebas de Node y prepara Flipp-publicar/. No hace commit, push ni despliegue. Para pruebas de navegador y publicación consulta la [guía de publicación](docs/publicacion.md).

## Guías

- [Arquitectura y almacenamiento](docs/arquitectura.md)
- [Edición de mazos y listas](data/README.md) y [criterios de humor](humor.md)
- [Minijuegos y recuperación de partida](docs/minijuegos.md)
- [Diseño y estilos](docs/diseno.md)
- [Idiomas y regiones](docs/internacionalizacion.md)
- [Distribución y límites de acceso](docs/monetizacion.md)
