# Nueva ola de capacidades — 1 ene 2027 (tarde)

Daniel añadió MUCHOS conectores/skills nuevos. Aquí lo que **de verdad** desbloquean para
ASAGI / ARIA / AnimeVerse, y qué puedo hacer ya. (Regla: lo que gasta o publica = tu OK.)

## 🆕 Puesto en marcha hoy
- **`aria/marioneta.py`** — animador de marionetas 2D **por CPU**, del video de hoy: dibujas
  el personaje una vez, el módulo calcula boca (visemas), parpadeo e idle por fotograma y arma
  el MP4 con ffmpeg. **Sin GPU, sin créditos, sin límite.** Es el motor gratis de reels de AnimeVerse.

## ⭐ El cambio más grande para mí: ahora puedo VER tus videos de verdad
- **watch-video / youtube-transcriber / VideoDB** → leo el contenido real (transcripción, escena
  por escena), no solo un extracto. Cada "mira este video" lo reviso mucho mejor desde ahora.

## 🎬 Video/edición (AnimeVerse) — casi todo gratis o barato
- **ffmpeg-llm** — describo una edición y sale el comando ffmpeg. Gratis, CPU. Potencia marioneta.py y `editor_video.py`.
- **Descript** — subtítulos, cortar silencios/muletillas, reencuadre a 9:16, b-roll, transiciones, clips sociales.
- **VideoDB** — transcribir, describir, cortar los mejores momentos, vertical 9:16, subtítulos. (No genera con IA aquí por política; editar/analizar sí.)
- **Kling AI / Runway** — video por IA (texto→video, foto→video). De pago.
- **cellcog / codesign** — imágenes, video, voz, música, 3D, stickers, memes, slides. De pago por uso.

## 🎨 Diseño y UI (ASAGI + sitio)
- **Subframe** — fuente de verdad de diseño, diseño→código. Para rediseñar pantallas de ASAGI y el sitio.
- **Figma** — diseño↔código en ambos sentidos + diagramas + design systems.
- **Mobbin** — patrones/pantallas reales de apps top, como referencia para el rediseño de ASAGI.
- **Lucid** — diagramas y pizarra (flujos, ERD, mapas mentales) → mapear la arquitectura de AURA.

## 📣 Publicar y crecer (monetización)
- **TikTok for Business** — publicar reels, catálogo, identidad, anuncios y reportes.
- **social-media-skills** (enorme) — estrategia, guiones de Reels/Shorts/TikTok, hooks, captions,
  SEO social, calendario, programar, y prompting para Veo/Kling/Flux/Nano-Banana + música (Suno) + avatares (HeyGen/Synthesia).
- Con **Rampify** (SEO) + **Exa/Tavily** (tendencias) ya tienes el pipeline completo: idea → guion → reel → publicar → medir.

## 🛠 Para el propio desarrollo de AURA
- **agentic-council** (`deepen`) — revisión de arquitectura: halla módulos endebles y acoplamientos. Útil para limpiar el `ARIA_APP` gigante.
- **megapowers** — systematic-debugging, test-first, verify-and-finish, safe-effects. Mejor higiene al tocar ARIA/ASAGI.
- **CodeWords** — crear y desplegar automatizaciones Python + webs a `*.codewords.run` → otra vía de hosting 24/7.
- **Three.js viewer** — previsualizar 3D en el chat → útil para AIRIS/wallpaper.

## No aplica
- **Zoho Payroll** (nóminas), **mgdb** (proteínas): nada que ver con AURA.
- Cualquier generación/publicación de pago: cableada pero en nivel "humano" (tu OK primero).

## Qué recomiendo encadenar (gratis primero)
1. **marioneta.py + ffmpeg-llm** → primer reel de AnimeVerse 100% gratis (ya está el motor; falta un personaje PNG por capas).
2. **Rediseño de ASAGI** con Mobbin (referencia) + Subframe/Figma (gratis de diseñar).
3. **Pipeline de contenido**: tendencias (Exa/Tavily) → guion (social-skills) → reel (marioneta gratis / vidIQ de pago) → publicar (TikTok) → SEO (Rampify).
