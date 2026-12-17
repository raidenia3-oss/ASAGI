# Para Kilo — Avatares / 3D de AURA (dominio de Kilo por GPU)

Daniel aprobó (16-dic-2026) que **los avatares 3D y la animación facial los haga Kilo**, porque
piden **GPU** y la PC de Daniel **no tiene GPU dedicada** (Ryzen 7 5700G, iGPU; ~15 GB RAM).
Claude deja ESTO como encargo claro; **no lo integra en ARIA/ASAGI** (regla de RAM/GPU).

Meta: darle una **cara/animación a AURA** (el espíritu-hechicero de KODAMA y el orbe de ARIA),
que pueda **hablar sincronizando los labios** con la voz que ya genera ARIA (piper, `voz_natural.py`).

## Contexto que Kilo debe respetar
- Paleta fija: `#080408`, `#DC143C`, `#FFD700`, `#F0F0F8` (sin cian). Relojes 12 h.
- ARIA es PyQt5, **un solo proceso, sin servidores HTTP/localhost**. Si el avatar necesita un
  proceso aparte, que sea **local, lanzado por ARIA**, y que se comunique por archivo/stdio
  (como `aria_mcp.py`), NUNCA por un puerto web abierto.
- Voz: ARIA ya produce un `.wav` con `voz_natural.sintetizar(texto, ruta)`. El avatar debe
  **leer ese .wav** y animar la boca a partir de él (visemas), no generar su propia voz.
- Nada manual para Daniel: instalación en **un solo comando** o auto-instalación en segundo
  plano, igual que `extras_pc.py`. Si falta GPU, el avatar debe **degradar a una imagen fija
  o al orbe actual**, nunca romper ARIA.

## Opción A — Hablar una foto (LivePortrait)  [recomendada para empezar]
Repo: `KwaiVGI/LivePortrait`. De **1 foto** anima cabeza/ojos/boca.
Pasos para Kilo:
1. Entorno aparte `avatar_env/` (venv o conda) con CUDA; **no** tocar el `.venv` de ARIA.
2. Modelos de LivePortrait descargados a `avatar_env/models/` (documentar tamaño y fuente).
3. Script `avatar_hablar.py` que reciba: `--foto aura.png --audio voz.wav --salida clip.mp4`
   y produzca un clip con la cara de AURA moviendo la boca con ese audio (driving by audio;
   si LivePortrait necesita video-driver, usar un audio2motion como add-on y documentarlo).
4. Prueba de humo: 1 foto + 3 s de voz → clip de 3 s. Medir **segundos por segundo de video**
   en la GPU de Kilo y anotarlo (para saber si sirve en vivo o solo pre-render).
5. Entregable: carpeta `avatar/` con el env, el script, un README de 10 líneas y 1 clip de ejemplo.

## Opción B — Cara/objeto 3D (Hunyuan3D)
Repo: `Tencent/Hunyuan3D` (imagen → malla 3D). Úsalo si Daniel quiere un **modelo 3D** de AURA
(para Blender / un visor). Entregable: `.glb`/`.obj` + texturas + README. Es más pesado; dejarlo
como fase 2, después de que A funcione.

## Cómo se conecta con AURA (para que Claude lo integre luego, sin GPU)
Diseña la frontera así y Claude lo enchufa en ARIA sin tocar tu GPU-code:
- Kilo entrega un **ejecutable/CLI** `avatar_hablar` con esa firma exacta (`--foto --audio --salida`).
- ARIA, cuando hable, ya tiene el `.wav`; si existe `avatar_hablar`, lo llama en segundo plano y
  muestra el clip en un `QLabel`/reproductor; si no existe o no hay GPU, sigue con el orbe actual.
- Nada de pesos ni CUDA dentro del repo de ASAGI: todo vive en tu carpeta `avatar/`.

## Qué NO hacer
- No meter deepfake de personas reales (riesgo de suplantación). Solo la cara **original** de AURA
  (o un retrato que Daniel apruebe explícitamente como propio).
- No abrir puertos web. No subir modelos/pesos al repo (son enormes); documenta de dónde bajarlos.
