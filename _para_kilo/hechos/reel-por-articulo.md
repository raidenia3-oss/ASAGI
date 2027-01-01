<!-- piloto: nube -->
# TAREA: Reel automático por cada artículo de AnimeVerse

## Objetivo
Que cada artículo del sitio genere SOLO un reel vertical animado por código (como
`sitio-anime/reel-demo.html`), listo para grabar y publicar. Contenido en serie, gratis.

## Qué hacer
1. En `sitio-anime/construir.mjs`: por cada .md de contenido, derivar un PLAN de reel
   (reusar la lógica de `reel.js`: titulo → gancho + 3 puntos + CTA) y escribir
   `articulo/<slug>-reel.html` a partir de la plantilla de `reel-demo.html` (plan embebido).
2. Enlazar el reel desde la página del artículo ("ver reel").

## Criterios
- [ ] `cd sitio-anime && node construir.mjs` genera un *-reel.html por artículo y no rompe el build.
- [ ] `node scripts/pruebas.mjs` sigue en verde.
## Cómo verificar
`cd sitio-anime && node construir.mjs`
