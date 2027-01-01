# Unificar las dos ARIAs — diagnóstico y plan (1 ene 2027)

Punto 2 del plan. Diagnóstico con datos reales de la PC de Daniel (vía desktop-commander).

## El problema, medido
- **Repo `aria/`** (raidenia3-oss/asagi, fuente de verdad según regla 11): **86 módulos**, `aria_va_core.py` = 162 KB.
- **PC `Downloads\AURA\ARIA_APP`** (la ARIA que REALMENTE corre, de Kilo): **~170 módulos**, `aria_va_core.py` = 201 KB, sha distinto.
- El actualizador (`aria_actualizador.py`) **no rastrea** `aria_va_core.py` en la PC y ve que difiere → lo trata como "modificado localmente" y **nunca lo pisa**. Por eso mis cambios del repo a ese archivo (refactors + copia del fix de arranque) **no llegan** a la ARIA real. El fix de arranque funciona en la PC solo porque lo escribí ahí directo.
- `aria_va_core.py` divergió en **ambos sentidos**: la PC tiene ~30 funciones de features que el repo no (`_computer_use`, `_reasoning_*`, `_planner`, `_permisos_*`, `_browser_*`, `_voice_*`, `_youtube_enhanced`, `_skill_registry`, …); el repo tiene 4 que la PC no (`_kodama_tick`, `_aura_mem_tick`, `_pensar_texto`, `_responder_pregunta_enlace`). Ninguno es superconjunto.

## Módulos que le faltan al repo (muestra confirmada)
`computer_use.py`, `reasoning_engine.py`, `planner.py`, `modos.py`, `chibi.py`,
`memory_enhanced.py`, `voice_enhanced.py`, `youtube_enhanced.py`, `skill_registry_enhanced.py`,
`defensive_security.py`, `app_generator.py`, `bandeja.py`, `skill_crystallizer.py` … (~80 en total).

## Conclusión
La regla 11 dice "el repo es la fuente", pero **hoy la PC va adelante**. Unificar = **traer lo de la PC al repo** (portar, no pisar), dejar el repo como superconjunto real, y que la PC vuelva a sincronizar sola. Es un trabajo **grande (~80 módulos)** y toca terreno de Kilo, así que se hace por fases, con aprobación de Daniel, sin pisar nada a ciegas.

## Plan (por fases, cada una con pruebas + manifest + commit)
- **U0 — Inventario exacto (gratis, seguro):** listar los ~80 módulos PC-only, clasificarlos: feature viva / duplicado / viejo-archivable / con dependencia pesada (requiere OK). No mueve nada.
- **U1 — Portar módulos "limpios" en lotes:** traer al repo `aria/` los módulos PC-only que cumplen las reglas (sin deps nuevas, sin HTTP). Son **archivos nuevos** para el repo → el actualizador los instalará en la PC sin conflicto. Compilar + manifest + commit por lote.
- **U2 — Reconciliar `aria_va_core.py` (lo delicado):** adoptar la versión **de la PC** (201K, la que corre y es más completa) como nueva base del repo, y **reaplicar encima** las extracciones estructurales (memoria_io, memoria_sesion, util_io, formato) y los 4 ticks nuevos del repo (kodama, aura_mem, enlace). Así el repo = realidad y se acaba la divergencia.
- **U3 — Destrabar el sync:** una vez el repo es superconjunto, limpiar el estado del actualizador para que vuelva a gestionar `aria_va_core.py` (con respaldo), de modo que en adelante el repo mande (regla 11) sin perder lo de Kilo.

## Riesgos / decisiones de Daniel
- **¿Kilo sigue editando el ARIA de la PC ahora mismo?** Si sí, hay que coordinar para no pisarnos (portar es seguro; reconciliar aria_va_core no).
- U2 cambia el archivo núcleo: se hace con respaldo (.bak) y verificando en la PC que ARIA sigue importando y arrancando (0.01s, como ya probamos).
- Nada de esto toca `_no_tocar_ofensivo/` (regla 10).
