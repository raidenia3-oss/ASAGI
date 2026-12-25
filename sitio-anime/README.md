# AnimeVerse — sitio de anime (monetización de AURA)

Sitio estático (sin frameworks, sin dependencias) para **GitHub Pages**. Lo llena ARIA solo.
Plan: afiliados-primero + Adsterra (sin barrera); AdSense después (ver `docs/PLAN-MEJORAS-2026-12-25.md`).

## Cómo lo llena ARIA (automático)
1. Escribe artículos en `contenido/*.md` con front-matter:
   `--- titulo / resumen / tag / fecha (YYYY-MM-DD) / slug ---` y el cuerpo en markdown simple.
2. Corre `node sitio-anime/construir.mjs` → genera `articulo/<slug>.html` y `articulos.json`.
3. Actualiza `rankings.json` con el ranking **real** de la temporada (hoy tiene un EJEMPLO; reemplazar antes de publicar).

## Monetización (pendiente de cuentas de Daniel → Kilo/Daniel)
- **Afiliados** (día 1): en cada artículo, el slot `.afil` lleva enlaces con intención de compra
  (figuras, dónde ver, mangas). Alta en Amazon Associates / afiliados de anime → pegar los IDs.
- **Adsterra** (aprobación ~10 min, sin tráfico mínimo): pegar el código en los slots `data-slot="adsterra-*"`.
- **AdSense**: cuando haya tráfico/contenido (tiene barrera de aprobación).
- **KODAMA**: embeber el juego (sección `#kodama`) para atraer y retener → más clics.

## Publicar en GitHub Pages (una vez)
- Opción simple: mover esta carpeta a un repo propio y activar Pages, o servir `sitio-anime/` como Pages.
- Tras publicar, enlazar el botón de KODAMA (`data-kodama` en `app.js`) a la URL del juego.

## Reglas
- Nada falso presentado como real (rankings/datos deben ser investigados por ARIA antes de publicar).
- Contenido público = con confirmación antes de publicar (regla 9).
