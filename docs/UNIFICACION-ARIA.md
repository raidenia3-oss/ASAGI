# Unificación de ARIA — inventario y plan (17-dic-2026)

Decisión de Daniel: combinar todas las ARIA en una, archivar lo viejo (no borrar hasta verificar),
y que los agentes no creen más versiones (ver `ARIA-UNA-SOLA.md`).

## Lo que había (investigado)
- **ARIA canónica (ligera):** `aria/` del repo ASAGI — 66 módulos limpios, sin deps pesadas,
  un proceso, sin HTTP, se auto-actualiza. Controla el arranque de Windows. **← esta se queda.**
- **ARIA de Kilo:** `raidenia3-oss/ARIA` → `ARIA_APP/` (474 archivos) DENTRO del monorepo
  `C:\Users\User\Downloads\AURA`. La ligera se instala en esa misma carpeta → **chocan**.
  Solo `wake_word.py` usa dep pesada (vosk); el resto es Python normal (portable).
- **Versiones viejas sueltas** en el monorepo: `ARIA_v4`, `AURA_Core`, `AURA_OS`, `aria-backend-axum`,
  `aura-v5-tauri(-webgpu)`, `usb-aria`, `AME`, `fine-tuned-ame`, `aria_bridge`, `aria_snapshot`,
  `aria_marketplace`, `aria_control`, `aria_release`, `aria_autoconfig`, `aria_video_library`, etc.

## Plan por etapas
1. **Archivar lo viejo** (hecho el módulo): `unificador.py` mueve las carpetas viejas del monorepo a
   `_ARCHIVO_<fecha>` (reversible). Comando en ARIA: «unifica aria» (reporte) / «archiva las arias
   viejas» (lo hace). ⏳ Falta que Daniel lo corra en la PC y confirme que ARIA sigue bien.
2. **Portar lo útil de ARIA_APP** a `aria/` como módulos (sin deps pesadas). Candidatos revisados:
   - `media_extractor/` (yt-dlp + oembed; vence el bot-check con cookies del navegador) → ALTA prioridad.
   - `engine3d.py` (avatar PyOpenGL) → cuando Kilo lo suba; compartir vía `avatar_spec.json`.
   - `chibi*.py` / `companion.py` / `emotion_engine.py` (mascota con expresiones) → evaluar.
   - Revisar el resto de los ~122 módulos únicos y portar solo lo que sume y cumpla reglas.
3. **Consolidar ARIA_APP**: una vez portado lo útil, archivar de ARIA_APP lo que no esté en el
   manifest (dejando `data/`, `.env`, `.venv`). Entonces ARIA_APP = exactamente la ARIA canónica.
4. **Borrar el _ARCHIVO** solo cuando Daniel confirme que todo quedó unificado y funcionando.

## Estado
- ✅ Regla «ARIA es una sola» (CLAUDE.md #11 + `ARIA-UNA-SOLA.md`).
- ✅ `unificador.py` + comando + pruebas (etapa 1, listo para correr en la PC).
- ⏳ Etapa 2 (portar media_extractor y demás) — siguiente.
