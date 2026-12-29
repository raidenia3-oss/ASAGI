<!-- piloto: nube -->
# TAREA: Repartidor de tareas AURA (coordinación de agentes, Capa 1)

## Objetivo
Dado un objetivo en palabras, AURA decide SOLA quién lo hace: ASAGI (celular), ARIA (PC), la nube o Kilo, según quién puede y sin pisar trabajo en curso. Un cerebro de reparto, no 4 agentes sueltos.

## Archivos a tocar
- (módulo JS nuevo) `repartidor.js` → registrar en index.html, build-web.mjs, sw.js (subir CACHE_NAME). Paridad opcional en `aria/` si aplica.

## Qué hacer
1. `clasificar(objetivo)` puro: devuelve ejecutor sugerido (asagi/aria/nube/kilo) + motivo, por reglas (necesita pantalla del cel → asagi; GPU/PC en vivo → aria/kilo; razonamiento largo → nube; Android/cuenta → kilo/daniel).
2. Respeta "trabajo en curso": si hay una tarea activa del mismo ejecutor, encolar en vez de pisar.

## Criterios de aceptación
- [ ] `node scripts/pruebas.mjs` pasa con pruebas de clasificación por tipo de objetivo.
## Cómo verificar
`node scripts/pruebas.mjs`
