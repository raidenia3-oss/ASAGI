# Ideas robadas — lote 23-dic-2026 (WhatsApp, 38 fotos + 1 video)

Fuente: reels/posts que mandó Daniel (syntaix.ai "SYNTAIX AI REPOSITORY" 1→19, "Repos del futuro", Facebook, HuggingFace). Clasificado por a dónde va cada idea. Reglas ASAGI/ARIA mandan (sin HTTP/localhost en ARIA, sin Ollama, celular ligero, dep nuevas con permiso, nada de código ofensivo).

## ✅ HECHO en esta sesión
- **CRIMSON SEAL (video, @heidi.ascii)** → nuevo modo de fondo **"Sello Carmesí"** en ASAGI: ojo de arte ASCII que sigue el dedo, cambia al tap y estalla al doble-tap. Canvas puro, sin dep, paleta carmesí/oro. (`wallpaper.js` modo `sello`).

## 🎮 Para ARIA en la PC vía Kaggle GPU (ya existe `aria/kaggle_trabajos.py`) — RECETAS NUEVAS
Todas son modelos pesados de GPU: NO van en el celular ni en ARIA local; se corren como "trabajos" en Kaggle (T4 gratis) y vuelven como archivos. Candidatas a añadir como tipos de trabajo:
- **Real-ESRGAN** / **waifu2x** → subir resolución y quitar ruido de imágenes/arte anime (upscaler). Útil para KODAMA y para el editor de video.
- **RIFE** (ECCV2022) → interpolar frames = video más fluido (slow-mo / 60fps). Encaja en el editor de video de ARIA.
- **AnimateDiff** / **ComfyUI-AnimateDiff-Evolved** → convierte una imagen IA en movimiento (clip corto).
- **magic-animate** → animar una foto de persona con un movimiento de referencia.
- **ToonCrafter** → generar los frames intermedios entre 2 dibujos (in-between de caricatura).
- **Animated Drawings (Meta)** → animar un dibujo infantil (esqueleto + caminar).
- **LivePortrait** → una foto "cobra vida" (mueve la cara con un video). Para avatar de ARIA/ASAGI.
- **Hunyuan3D** → imagen → modelo 3D con textura. Para assets de KODAMA / avatar 3D.
- **WanGP** → generar video desde texto en la PC.

## 🎨 Assets / herramientas de escritorio (para hacer arte de KODAMA a mano)
- **Krita** (pintura open source), **LibreSprite** (pixel art / sprites). Herramientas, no se integran; nota para cuando retomemos KODAMA.
- **rhubarb-lip-sync** → sincronía labial desde audio (mouth shapes). Va al doc de avatares 3D para Kilo (ARIA/ASAGI que "habla").

## 💻 Librerías web ligeras (posible mejora de ASAGI — REQUIEREN TU OK por regla 5)
- **lottie-web** → animaciones ricas (After Effects) en ASAGI. Ligera, buena para iconos/KODAMA. ¿Apruebas la dep?
- **anime.js** / **Motion** → transiciones más suaves del launcher. Se puede hacer sin dep (CSS/JS propio); lo tengo pendiente.
- **pixijs** → motor WebGL 2D rápido para el juego KODAMA (mejor que canvas 2D a futuro).

## 🧠 Modelos / agentes (referencia, no runtime del celular)
- **Qwen3-45B-A3B-Fable-5 Coding Distilled (GGUF)** → modelo de código local. ARIA tiene ~15GB RAM y SIN GPU; solo cabría un GGUF chico vía **llama.cpp** (permitido; nada de Ollama). Ver `topics/hardware.md`.
- **diegodavila: 71 agentes + 314 skills para Claude Code** y **tomasnavas: 137 agentes = una empresa** → set-ups de agentes; relevante para cómo Kilo/agentes trabajan, no para ASAGI en sí.
- **FounderOS / NariYume (Yume)** → compañera IA con memoria y voz propia; mismo concepto que ASAGI. Idea: darle a ASAGI una "voz/persona" más marcada.

## 🕹️ KODAMA (pausado) — para cuando se retome
- **Sword x Staff** (Facebook) → juego anime **auto-battle idle** ("auto-batalla, total facilidad"). Es justo el género de KODAMA (idle-RPG). Referencia de loop de juego.

## 🚫 Descartado por reglas
- **Ghidra** (ingeniería inversa, NSA) y **Digital Signatures / cripto** → regla 10 (nada ofensivo/ataque). No se toca.
- **Micrófono lavalier** (hardware, catálogo Lima) → no es software; si Daniel compra un mic, solo mejora el oído de ARIA, sin cambios de código.
- **gittrend.io / githubsignals** → sitios para descubrir repos trending (así los encuentra Daniel). Meta, sin integración.
