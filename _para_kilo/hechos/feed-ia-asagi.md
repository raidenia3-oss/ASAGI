<!-- piloto: nube -->
# TAREA: Feed de IA (muro vivo estilo Sparky/NariYume)

## Objetivo
Un muro donde ASAGI y sus personajes "publican" solos cada cierto tiempo (saludo, una idea, un logro, un recordatorio), para que la app se sienta viva aunque no la abras seguido. Enganche tipo las apps compañeras.

## Archivos a tocar
- (módulo JS nuevo) `feed.js` → registrarlo en index.html, scripts/build-web.mjs y sw.js (subir CACHE_NAME).
- Puede reusar `persona.js` (tono/saludo), `kodama.js` (racha/carta), `vinculo.js` (nivel).

## Qué hacer
1. Genera posts DETERMINISTAS por día/hora (como kodama.cartaDiaria, mismo patrón) a partir de plantillas por categoría: saludo, dato/idea, logro de racha, recordatorio suave.
2. Los posts salen del propio dispositivo (sin red): programados por la hora al abrir. Nada de inventar datos externos.
3. Guarda el muro en localStorage; límite de N posts (no crece sin fin).

## Reglas
Tono de equipo, con carácter, NO romántico ni dependiente (igual que persona.js). Paleta fija, 12 h.

## Criterios de aceptación
- [ ] `node scripts/pruebas.mjs` pasa (prueba: posts deterministas por día; tope de posts; categorías).
## Cómo verificar
`node scripts/pruebas.mjs` · `node scripts/build-web.mjs`
