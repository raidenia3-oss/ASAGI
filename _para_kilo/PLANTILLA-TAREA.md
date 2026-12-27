<!-- piloto: nube -->
# TAREA: <título corto>

<!-- Etiqueta de la primera línea (manda docs/PILOTO-NUBE.md):
     nube = la hace el piloto en la nube (código/pruebas/web/docs/deploy).
     pc / android / gpu / daniel = necesita la PC, Android Studio, GPU o una cuenta/paso de Daniel. -->

## Objetivo
<Qué queda mejor cuando esto esté hecho, en 1-2 frases. Para el usuario, no en jerga.>

## Archivos a tocar
- `<ruta>` — <qué cambia>
- (módulo JS nuevo) → registrarlo en `index.html`, `scripts/build-web.mjs` y `sw.js` (subir `CACHE_NAME`).

## Qué hacer
1. <paso>
2. <paso>

## Reglas (además de CLAUDE.md)
- Paleta fija: #080408 / #DC143C / #FFD700 / #F0F0F8 (sin cian). Relojes 12 h.
- Nada público solo (publicar/enviar/pagar/borrar es de Daniel). RAM del celular mínima.

## Criterios de aceptación (verificables)
- [ ] `node scripts/pruebas.mjs` pasa (añade pruebas de lo nuevo).
- [ ] Si tocaste `aria/`: `python3 -m py_compile` OK y manifest regenerado.
- [ ] <criterio concreto de la función>

## Cómo verificar
`node scripts/pruebas.mjs` · `node scripts/build-web.mjs` · (aria) `python3 scripts/pruebas_aria.py`

Al terminar: PR en español, corto, con qué se avanzó y qué falta. Mover este archivo a `_para_kilo/hechos/`.
