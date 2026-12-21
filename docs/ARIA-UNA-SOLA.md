# ARIA es UNA SOLA — regla para Claude, Kilo y cualquier agente

Daniel (17-dic-2026) decidió **unificar todas las ARIA en una** y que **no se creen más versiones**.
Esta es la regla obligatoria para cualquier agente que toque ARIA.

## Dónde vive la ÚNICA ARIA
- **Fuente de verdad:** la carpeta `aria/` del repo `raidenia3-oss/ASAGI`, rama `main`.
- En la PC se instala/actualiza SOLA dentro de `...\AURA\ARIA_APP` leyendo `aria/manifest.json`
  (`aria_actualizador.py`), y el arranque de Windows abre `ARIA_APP\aria_main.py` (`arranque_pc.py`).
- **No existe otra ARIA oficial.** El repo `raidenia3-oss/ARIA` y las carpetas `ARIA_v*`, `AURA_*`,
  `aria-backend-axum`, `aura-v5-tauri`, `usb-aria`, `AME`, etc. son **viejas** y se archivan con
  `unificador.py` («unifica aria» → reporte; «archiva las arias viejas» → mueve a `_ARCHIVO_<fecha>`).

## Cómo trabajar con ARIA (todos los agentes)
1. **Editar SOLO `aria/`** del repo ASAGI. Nada de crear carpetas o repos ARIA/AURA nuevos, ni ramas
   que bifurquen ARIA. Una función nueva = un módulo `aria/<nombre>.py`.
2. Tras tocar `aria/`: `python3 scripts/aria_manifest.py` (regenera el manifest) y commit a `main`.
   La ARIA de la PC se actualiza sola. No hay que copiar archivos a mano.
3. **Sin dependencias pesadas** (torch, transformers, vosk, mediapipe…). Lo aprobado y ya instalado:
   voz = **piper** (`voz_natural.py`), oído = **faster-whisper** (`dictado_pc.py`),
   traducir = **argostranslate** (`traductor.py`), video = **ffmpeg**. Todo se auto-instala
   en segundo plano (`extras_pc.py`). Nada nuevo sin que Daniel lo apruebe.
4. **Sin servidores HTTP ni localhost** (excepciones ya aprobadas: OAuth ~1 min, socket LAN de `lan.py`).
   Un solo proceso PyQt5. RAM mínima (lo pesado lo decide el PC, no el celular).
5. **Código de ataque/espía no se integra** (regla 10): se deja en `_para_kilo/`, no en ARIA.
6. Patrón de módulo: lógica **pura y testeable** + parte de sistema aparte; handler `_cmd_x` en
   `ui_shell.py`; pruebas donde apliquen. Igual que `editor_video.py`, `escucha_resumen.py`, etc.

## Si encuentras código útil en una versión vieja
No la revivas: **pórtalo como módulo `aria/<nombre>.py`** (adaptado a estas reglas, sin deps
pesadas), regenera el manifest y commitea. Luego esa carpeta vieja queda archivada.
