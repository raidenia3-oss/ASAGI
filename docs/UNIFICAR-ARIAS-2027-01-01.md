# Unificar las ARIAs — estado y decisión (2027-01-02)

## Qué hay en la PC
- **`ARIA_APP/aria_va_core.py` (201 KB)** — la ARIA VIEJA de Kilo, monolito, es la que **corre** hoy.
- **`asagi/aria/aria_va_core.py` (166 KB)** — la ARIA CANÓNICA del repo (regla 11), modular, con mis extracciones
  (memoria_io, memoria_sesion, util_io, formato) y las integraciones nuevas (kodama, aura_mem, enlace, enlace_adb).
- El actualizador (`aria_actualizador.py`) instala los módulos del repo en la PC, pero **NO toca `aria_va_core.py`**
  (no está en su estado), para no pisar cambios locales.

## U1 — hecho
~101 módulos portados del monolito viejo al repo como `aria/<nombre>.py` (regla 11). El repo quedó modular.

## U2 — CANCELADO (el plan original era dañino)
Comparé método por método las dos `aria_va_core.py`. De los 40 métodos que la 201K tiene y el repo "no":
- ~11 son **mis extracciones** (ya viven como módulos).
- ~12 ya los **porté en U1** como módulos sueltos (planner, reasoning_engine, voice_enhanced, computer_use, etc.).
- `_defensive_security` → **regla 10, jamás**.
- `_paypal_oauth`, `_google_reply`, `_permisos_*` → **OAuth/pagos sensibles** (wrappers de `permisos.py` atado a Google/PayPal); esperan OK de Daniel.
- El repo además tiene 4 que la 201K NO tiene: `_kodama_tick`, `_aura_mem_tick`, `_pensar_texto`, `_responder_pregunta_enlace`.

**Conclusión: el repo ya es el superset canónico.** Adoptar la 201K entera desharía toda la modularización de U1,
reintroduciría código descartado (regla 10) y sensible, y botaría las integraciones nuevas. No se hace.

## U3 — la decisión real (de Daniel)
El problema de fondo no es fusionar núcleos, es que **la PC sigue corriendo el monolito viejo (ARIA_APP)** en vez del
núcleo modular del repo. Por eso los ~101 módulos nuevos no están bien cableados al núcleo que corre.
Para que el repo MANDE de verdad habría que hacer que la PC corra `aria/aria_va_core.py` del repo
(meterlo al manifiesto/actualizador y archivar ARIA_APP con `unificador.py`).

Es un cambio que toca lo que corre en tu PC y puede ir para cualquier lado:
- **A favor:** el repo pasa a mandar; se acaba la divergencia; los módulos nuevos quedan cableados.
- **Riesgo:** el núcleo del repo (166 KB) NO trae la maquinaria OAuth/permisos/PayPal/Gmail que tiene la 201K
  (son sensibles y quizá ni las usas). Al cambiar, ARIA perdería eso hasta portarlo con tu OK.

**Pendiente de tu decisión**, porque cambia la ARIA que usas a diario.
