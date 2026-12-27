<!-- piloto: nube -->
# TAREA: Señal de utilidad de la proactividad (Capa 5)

## Objetivo
Que AURA sepa si lo que propone solo (feed, iniciativa, avisos) te sirvió: pulgar arriba/abajo, y que aprenda a mostrar menos lo que no sirve. Proactividad útil, no ruido.

## Archivos a tocar
- (módulo JS nuevo) `utilidad.js` → registrar en index.html, build-web.mjs, sw.js (subir CACHE_NAME).
- Enganchar un 👍/👎 en el feed (`feed.js`) y/o avisos.

## Qué hacer
1. `registrar(estado, categoria, util)` puro: guarda conteos por categoría.
2. `mostrar?(estado, categoria)` puro: baja la frecuencia de categorías con mала señal (p. ej. si 👎 domina, mostrar menos).

## Criterios de aceptación
- [ ] `node scripts/pruebas.mjs` pasa (pruebas: registrar sube conteo; una categoría con muchos 👎 se muestra menos).
## Cómo verificar
`node scripts/pruebas.mjs`
