<!-- piloto: nube -->
# TAREA: AnimeVerse — artículo nuevo + SEO

## Objetivo
Sumar 1 artículo de contenido al sitio (sitio-anime/) y afinar su SEO, para que empiece a atraer visitas (paso hacia la monetización). Deploy automático por push (Vercel).

## Archivos a tocar
- `sitio-anime/contenido/<nuevo>.md` (artículo), que `construir.mjs` convierte a HTML + sitemap.
- Revisar meta/OG/JSON-LD si hace falta.

## Qué hacer
1. Escribir 1 artículo útil y original (no copiar de ninguna web; es contenido propio).
2. Correr el build del sitio y verificar que entra al sitemap.

## Reglas
Contenido ORIGINAL. Nada de reproducir texto con derechos. El deploy a Vercel es por push (no es "publicar" manual).

## Criterios de aceptación
- [ ] `cd sitio-anime && node construir.mjs` corre y el artículo aparece en el sitemap.
## Cómo verificar
`cd sitio-anime && node construir.mjs`
