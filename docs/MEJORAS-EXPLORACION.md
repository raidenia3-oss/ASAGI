# Exploración — cómo mejorar AURA con lo conectado y los videos

Síntesis viva. Cada punto → una mejora concreta. [nube] = la puede hacer Claude/el piloto gratis;
[daniel] = necesita tu cuenta/crédito; [kilo] = necesita la PC/Android Studio.

## De lo que conectaste (herramientas)
- **Modal** (GPU en la nube) → [daniel 1ª vez] video de AURA sin tu PC (`modal/aura_video.py` listo). Luego [nube] encadenar al pipeline de reels.
- **Runway** (video/avatares) → [daniel] otra vía de video; gasta créditos de Runway.
- **Vercel AI Gateway imagen** → [daniel 1ª vez: tarjeta] arte real de AIRIS, portadas de AnimeVerse.
- **Exa** (investigación web) → [nube] mejor contenido de AnimeVerse (tendencias, fichas de anime) y research para decisiones.
- **Playwright** (automatizar navegador) → [nube] AURA puede rellenar/publicar en webs y sacar datos sin API.
- **SpriteCook / Meshy** → [daniel si piden cuenta] sprites/3D de AIRIS; si no, arte por código (abajo).
- **design-skills / ui-design-review / vectorlab-ux** → [nube] pasada de diseño a ASAGI y AnimeVerse (jerarquía, espaciado, estados vacíos, accesibilidad).
- **gitlab** → [nube] espejo del repo (respaldo fuera de GitHub).
- **Cloudflare** (Workers/Pages) → [nube] host alterno del enlace/sitio, gratis.

## De los videos
- **Opus 5.6 "cosas increíbles"** → clave: **video/animación por CÓDIGO** (gratis, sin GPU). Ya hecho el `reel-demo.html`; generalizar: [nube] un reel por cada artículo de AnimeVerse, automático.
- **Contenido hablando a la PC (MCP)** → [nube/daniel] fábrica de reels (plan `reel.js` → código o Runway + ElevenLabs).
- **Open Ultron** → Voice ID ya hecho ✅. Pendiente idea: [kilo] "modo Pilot" (ARIA toma el mouse) — ARIA ya controla el escritorio; faltaría pulir.
- **Shizuku + Open Mnis** → [daniel/kilo] permisos de sistema en Android sin root para que ASAGI haga más en el celular. OJO regla 2 (nada adb/USB): hablarlo antes.
- **"Tu propio JARVIS" / Fish Audio** → confirma el enfoque; Fish Audio es otra voz (ya hay ElevenLabs).
- **Draconis Linux** → [kilo] entorno de hacking ético para el "modo abierto" de seguridad en tus equipos.
- **UniFi Remote** → acceso remoto gratis a la PC; solo si tienes equipos UniFi. Informativo.
- **Nemotron 3** → ya integrado como cerebro ✅.
- **Blot/Blood** (lenguaje nuevo) → pre-alpha; vigilar, nada aún.

## Siguiente gratis (sin tu PC ni créditos)
1. [nube] Reel automático por artículo de AnimeVerse (construir.mjs genera un reel-demo por post).
2. [nube] Pasada de diseño/UX a ASAGI con las skills de diseño.
3. [nube] Investigación de tendencias de anime con Exa → más artículos.
