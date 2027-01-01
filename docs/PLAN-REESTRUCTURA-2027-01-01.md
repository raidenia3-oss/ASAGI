# Plan de reestructuración y diseño de AURA (ASAGI + ARIA) — 1 ene 2027

Objetivo (pedido de Daniel): mejorar la **estructura** y el **diseño** de ASAGI y ARIA,
usando las nuevas capacidades, y captar mejor los videos. Plan por fases; cada fase se
hace con pruebas verdes y subida a GitHub. No se toca lo ofensivo (regla 10) ni se revive
otro ARIA (regla 11: el ARIA oficial es `aria/` de este repo).

## Diagnóstico (hecho — datos reales)
- **God-files** (lo más urgente): `app.js` **344K** (ASAGI); `aria/aria_va_core.py` 165K,
  `aria/ui_shell.py` 165K, `aria/desktop_ui.py` 153K (ARIA). Archivos enormes = difíciles de
  mantener y lentos de cargar.
- **Deuda de cableado:** `ads.js` (bloqueo de anuncios) y `asagi-browser.js` (navegador propio)
  existen pero **no están cableados** en la app web. Decidir: cablear o archivar.
- Conteos: 83 módulos `aria/.py`, 148 JS en raíz.

## Fase 1 — Higiene estructural ✅ HECHO (esta sesión)
- Nuevo **linter de estructura** `scripts/estructura.mjs`: verifica que todo módulo JS esté
  en `index.html` y en el `APP_SHELL` de `sw.js` (el bug que CLAUDE.md advierte), y vigila los
  god-files. Integrado en `scripts/pruebas.mjs` → corre en CI antes del APK. 353/353 verde.
- Resultado: 0 errores de registro; 6 avisos de deuda (quedan rastreados, no ocultos).

## Fase 2 — Partir los god-files (por pasos, con cuidado) ⏳ SIGUIENTE
Uno por vez, cada extracción con pruebas verdes antes de seguir:
- **ASAGI `app.js` (344K):** sacar bloques claros a módulos propios (p.ej. arranque/boot, router
  de vistas, estado). Meta: `app.js` < 150K.
- **ARIA `aria_va_core.py` (165K):** extraer los handlers del enlace (`_al_recibir`, los tipos de
  mensaje de ASAGI) a `aria/enlace_handlers.py`; y el motor de chat a su módulo. Es de bajo riesgo
  porque son bloques autocontenidos; se porta, no se reescribe (regla 11).
- **ARIA `ui_shell.py` / `desktop_ui.py`:** separar construcción de UI por paneles.
Herramienta de apoyo: `agentic-council:deepen` (halla módulos endebles y acoplamiento).

## Fase 3 — Diseñar "bien" (Subframe / Figma / Mobbin) ⏳
- **Sistema de diseño** de ASAGI con la paleta fija (#080408/#DC143C/#FFD700/#F0F0F8, relojes 12h)
  como tokens, componentes reutilizables.
- **Rediseño de pantallas** (home, habilidades, media) con **Mobbin** de referencia y **Subframe/Figma**
  para el diseño→código. Diseñar es gratis; solo se aplica lo que Daniel apruebe.
- Diagrama de arquitectura de AURA con **Lucid/Figma** para ver el todo.

## Fase 4 — Captar mejor los videos ⏳
- Flujo repetible: **watch-video / youtube-transcriber / VideoDB** → transcripción + escena por
  escena → triage (marcha/modificar/alternativa/descartar) → módulo. Ya no adivino desde un extracto.
- Aplicarlo al backlog pendiente y a cada video nuevo que mande Daniel.

## Reglas del plan
- Cada cambio: pruebas verdes (`node scripts/pruebas.mjs`, `python3 scripts/pruebas_aria.py`) + manifest + push.
- Lo que gasta créditos o publica: nivel "humano" (OK de Daniel), vía `aria/fabrica_agentes.py`.
- Nada manual para Daniel; todo en un comando o automático.
