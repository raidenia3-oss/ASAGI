# Análisis de los 10 videos de YouTube (16-dic-2026)

Daniel pasó 10 links de YouTube para "sacar toda la info y ver cómo implementarlos en ARIA/ASAGI".
yt-dlp dio bot-check en varios; se obtuvieron títulos (oEmbed) de todos y transcripción de 2.
Clasificación y qué se hace con cada uno:

| # | Video | Tema | Destino / idea |
|---|---|---|---|
| 1 | *7 apps que casi nadie conoce* (Crytik) | apps Android útiles | 💡 revisar repos/equivalentes libres; candidatas para `herramientas-web.js` / `utiles.js` |
| 2 | *SOMA 0.3 + Claude Fable* (Von Neumann Mind) | SO con IA (AI-OS) | refuerza el "escritorio propio" de ARIA (`escritorio_pc.py`); nada nuevo que instalar |
| 3 | *Cheip OS: Linux en móviles de 1 GB* (Alex Hitt) | Linux ultra-ligero | ✅ idea concreta: **"modo ligero"** en ASAGI (apaga wallpaper animado/efectos y baja al modelo chico) para el HONOR X6d de 4 GB. Propuesta, pendiente de construir |
| 4 | *CachyOS + ML4W LightCrimson* (Rakxol) | dotfiles Hyprland, colores dinámicos | ya cubierto: `ui-adapt.js` (wallpaper→estilo), `wallpaper.js`, paleta fija. Posible preset "LightCrimson" (ya usamos carmesí) |
| 5 | *Entrenar mi propia IA en C++* (gaturro code) | LLM desde cero, CUDA, TTS (Fish Audio) | ⚠️ entrenamiento = **GPU** → Kilo/futuro. La idea "entrenar con TUS conversaciones" ya la cubre el dataset de KODAMA→AURA y las notas-RAG. TTS ya lo tenemos (piper) |
| 6 | *Oficinas agénticas Ep1* (Fernando) | agentes IA para empresas/flujos | ya cubierto: `bots_agenda.py`, `equipo.py`, `flujos.js`, `agente.js` |
| 7 | *Mirage: IA de visión de 22 MB* | modelo de visión diminuto | ya cubierto por Mirage en `ojos.js` (cámara) y `formulario.js` (Forms). Nota: evaluar correr Mirage local en la PC |
| 8 | *5 repos del futuro… el último lo publicó la NSA* (Adriano) | roundup; NSA = Ghidra | 🚫 atacar/ingeniería inversa → **solo Kilo** (regla 10). Ya anotado en repos-de-videos |
| 9 | *5 repos… el último parece ilegal* (Adriano) | roundup "ilegal" | 🚫 probable atacar/espiar → **solo Kilo** hasta ver repos concretos |
| 10 | *Ver personas tras una pared con WiFi* (RuView) | espionaje por WiFi | 🚫 espiar → **solo Kilo** (ya anotado) |

## Lo que se IMPLEMENTÓ esta sesión (de la tanda de ideas)
- **Omi — escuchar y resumir**: `escucha-resumen.js` (ASAGI) + `aria/escucha_resumen.py` (ARIA).
- **Omi — escucha continua / modo reunión**: `escucha-continua.js` (ASAGI, voz del navegador) +
  `aria/escucha_continua.py` (ARIA, graba con MCI + whisper) → resumen con pendientes.
- **pyVideoTrans**: en `aria/editor_video.py` → «subtítulos automáticos» (whisper→.srt→quemar) y
  «dobla el último video» (voz de AURA con piper). Reusa faster-whisper + piper (ya aprobados).

## Hecho después (aprobado por Daniel 16-dic-2026, 22:29)
- **Modo ligero de ASAGI** (idea Cheip OS) → ✅ `modo-ligero.js`: «modo ligero»/«modo normal».
  Apaga el fondo animado (guard en el loop de `wallpaper.js`) y las animaciones, marca
  `window._asagiLigero`. Se recuerda y se aplica al abrir. 3 pruebas.
- **Doblaje a OTRO idioma** → ✅ `aria/traductor.py` (argostranslate, se instala solo via
  `extras_pc.py`). `doblar()` ahora detecta el idioma del video, traduce al español y locuta con
  la voz de AURA. Degrada sin romper si falta el traductor.

## Pendiente / propuestas
- **Apps del video #1** — cuando se puedan leer (bot-check), sacar los nombres y evaluar equivalentes.
- **Avatares 3D** — Kilo ya los está haciendo en su rama `feat/aria-unified` (motor 3D PyOpenGL +
  media_extractor). Guía en `_para_kilo/avatares-3d-para-kilo.md` por si sube a GPU (LivePortrait).
