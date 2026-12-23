# Guía de diseño y animación — ASAGI / ARIA

Reglas que Claude (y Kilo) siguen para que los visuales de ASAGI se vean mejores y más vivos, **sin dependencias** y respetando la paleta fija y el bajo consumo. Basado en principios de motion design (Disney 12 principios adaptados a UI, regla 100/300/500, física de resortes) y técnicas de canvas (flow fields con ruido, compositing, rendimiento móvil).

## 0. Principios rectores
1. **El movimiento comunica, no decora.** Cada animación debe "ganarse sus milisegundos": feedback, causalidad o jerarquía. Si no aporta, fuera.
2. **Sutil.** La mejor animación casi no se nota. Nada de "jello" prolongado ni rebotes eternos.
3. **Respeta al usuario.** Siempre honrar `prefers-reduced-motion: reduce` (desactivar o reducir). Ya lo hace `efectos.js`; copiarlo en todo lo nuevo.
4. **Barato.** Celular de 4GB: animar solo `transform` y `opacity` (van por GPU); evitar animar `width/height/top/left/filter`. Pausar cuando no se ve. Menos FPS/partículas con batería baja (ya está en `wallpaper.js`).

## 1. Duración — regla 100 / 300 / 500
| Duración | Para qué |
|---|---|
| **~100 ms** | micro-feedback: botón que se hunde, check, hover |
| **~300 ms** | transición estándar: abrir hoja, cambiar vista, aparecer |
| **~500 ms** | entrada grande/escena, elemento que recorre la pantalla |
Más de ~500 ms se siente lento. Menos de ~80 ms no se percibe.

## 2. Easing — NUNCA lineal (salvo progreso infinito o cruce de color)
Tokens fijos (ya en `tema-asagi.css` como variables, usarlos siempre):
```
--ease-standard: cubic-bezier(.4,0,.2,1);     /* general, dos estados */
--ease-out:      cubic-bezier(.2,.7,.2,1);     /* ENTRA: rápido y frena suave */
--ease-in:       cubic-bezier(.4,0,1,1);       /* SALE: acelera y se va */
--ease-spring:   cubic-bezier(.175,.885,.32,1.275); /* vivo: popovers, chips, dock */
--ease-bounce:   cubic-bezier(.34,1.56,.64,1); /* éxito/juguetón, con moderación */
```
- Entra algo → `--ease-out`. Se va → `--ease-in`. Cambia de estado → `--ease-standard`.
- Para dar "vida" (tap de chip, dock, tooltip) → `--ease-spring`. Éxito (✅) → `--ease-bounce`.
- Resorte en JS: rigidez ~300, amortiguación ~20–30; **debe decaer rápido**.

## 3. Coreografía
- **Escalonar** (stagger ~40–60 ms) elementos hermanos al entrar: reloj → tarjeta → rejilla → dock. Da orden y foco.
- Mantener sincronizadas las props que animan juntas; `transform-origin` correcto (un menú que crece desde su borde, no desde el centro).
- Reversible: si el usuario cancela a mitad, la animación vuelve desde donde está (resortes ayudan).

## 4. Canvas / arte generativo (wallpaper.js)
- **Bucle con delta-time** o FPS fijo con tope (ya está): no asumir 60Hz.
- **Ruido para movimiento orgánico**: `ruido()` → ángulo (`*2π`) → velocidad. Multiplicar el ruido por nº de pasos crea "bandas" (look flow field).
- **Compositing**: `globalCompositeOperation='lighter'` para brillos/glow que se suman; dibujar capas estáticas una sola vez.
- **Rendimiento**: capar nº de partículas en gama baja; wrap de bordes barato; agrupar `fill()` por color; blurs/glows a 1/4 de resolución.
- **Interacción** = vida: que reaccione al dedo/giroscopio (ya: `touch`, `tilt`; el modo `sello` sigue el dedo).

## 5. Identidad visual ASAGI (recordatorio)
- Paleta FIJA: fondo `#080408`/`#0f060b`, carmesí `#DC143C`, oro `#FFD700`, blanco `#F0F0F8`. **Sin cian.** Relojes 12 h.
- Estética: hacker/anime oscuro, misterioso, arte ASCII carmesí. Tipos display para números grandes (reloj), mono para etiquetas.
- Jerarquía por tamaño y peso, no por más color. Un acento por pantalla; el resto, quieto.

## 6. Checklist antes de dar por hecho un visual
- [ ] ¿Cada animación aporta? ¿Dura 100/300/500? ¿Easing no-lineal correcto?
- [ ] ¿Solo `transform`/`opacity`? ¿Respeta `prefers-reduced-motion`?
- [ ] ¿Paleta fija, sin cian, 12 h? ¿Se ve bien a 390px y a pantalla completa?
- [ ] ¿Pausa cuando no se ve? ¿Aguanta batería baja / gama baja?
