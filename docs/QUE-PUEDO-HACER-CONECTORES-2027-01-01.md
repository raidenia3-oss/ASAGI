# Qué puedo hacer y sacar ahora — videos + conectores (1 ene 2027)

Daniel pidió "explorar todo lo que se puede hacer/sacar con los videos de YouTube + revisar
todo lo que añadió (conectores) para ver qué más se puede hacer".

**La idea de fondo:** casi todas las ideas del backlog (dic 16→24) quedaron paradas por lo
mismo — *"necesita GPU / cuenta / dependencia nueva"*. **Los conectores que añadiste rompen
justo ese muro.** Abajo: qué desbloquea cada cosa, qué puedo hacer YA gratis, qué cuesta
créditos y qué necesita tu OK. Reglas de CLAUDE.md intactas (lo pesado fuera del celular =
ahora puede ir a la nube; nada público/pago sin tu OK; nada de ataque).

## Conectores vivos (confirmado esta sesión)
Modal (GPU, workspace raidenia3-oss/ARIA-ASAGI) · Vercel AI Gateway (46 modelos de video +
texto/imagen/voz) · vidIQ (video+voz reales, 150 créd/mes) · Runway · ElevenLabs (voz) ·
HuggingFace (@raiden456, lectura) · Tavily + Exa (investigación) · Rampify (SEO) ·
Lovable + Floot (construir apps/webs) · Neon + Supabase + Railway + Render + Cloudflare +
Firebase + AWS (backends/hosting 24/7) · Expo (compilar/enviar la app Android) · Toffu (ads) ·
Bitdefender (seguridad) · Notion + Google Drive (conocimiento) · gitlab · Playwright · mgdb (no aplica).

## El muro que se cayó — backlog parado → ahora desbloqueado
| Idea del backlog (estaba parada por…) | Ahora se puede con |
|---|---|
| **WanGP / Kling — texto→video** (GPU) | Vercel AI Gateway (Wan 2.5–2.7, HappyWan), Runway, vidIQ |
| **LivePortrait / magic-animate — foto que habla** (GPU) | Runway, Modal (GPU), Vercel video i2v |
| **AnimateDiff / ToonCrafter / RIFE — animar arte, in-between, 60fps** (GPU) | Modal (GPU propia), Vercel video |
| **Real-ESRGAN / waifu2x — upscale de arte anime** (GPU) | Modal, Vercel image, HuggingFace Spaces |
| **Cerebro de ARIA mucho mejor** (Magnitude/Nemotron, sin GPU, dep) | Vercel AI Gateway (ya lo usa; Nemotron gratis) + Modal para lo muy grande |
| **Generar imágenes on-device** (Stable Diffusion, 4 GB) | Mejor en la nube: Vercel image / Modal; el cel solo pide |
| **Voz propia por personaje / doblaje premium** | ElevenLabs (diseño de voz, agentes) + vidIQ voz; piper sigue de respaldo |
| **AURA 24/7 sin la PC encendida** (VPS, OpenClaw/n8n) | Railway / Render / Cloudflare Workers / Neon / Supabase / Floot |
| **Compilar y publicar ASAGI (APK)** (Android Studio en tu PC) | Expo (build + submit + simulador) — submit necesita tu cuenta de Play |
| **Sitio de anime: contenido, SEO, tráfico** (monetización) | Vercel/Cloudflare (host) + Rampify (SEO) + Exa/Tavily (tendencias) + vidIQ (YouTube) + Toffu (ads) |
| **3D / avatar** (Hunyuan3D, GPU) | Modal (correr Hunyuan3D). Meshy/SpriteCook: skill sí, MCP aún no conectado |

## Qué puedo hacer YA — GRATIS (sin créditos, sin deps nuevas, sin tu cuenta)
1. **Cablear ARIA/ASAGI a la nube por el Gateway de Vercel** (ya tienes la key): que el cerebro
   pesado y la generación de imagen/voz salgan del gateway en vez de quedarse cortos en local.
   El enrutado ya existe (`brain-router.js`, `aria/nube_gateway.py`) — falta sumar rutas de
   imagen/video/voz. Sin gastar hasta que se genere de verdad.
2. **Investigación de tendencias de anime** (Exa + Tavily + vidIQ keywords) → ángulos y títulos
   para más artículos del sitio y para reels. Gratis.
3. **Auditoría SEO del sitio de anime** con Rampify (scan de páginas, issues, keywords) → lista
   priorizada de arreglos. Gratis leer/escanear.
4. **Módulos de seguridad para ASAGI** con Bitdefender (link-checker, huella digital, generador
   de contraseñas) → encaja con "qué NO darle al agente" y protege a Daniel. Gratis.
5. **Descubrir el mejor modelo/GGUF** en HuggingFace para ARIA y dejar listo el `descargar_cerebro.py`.
6. **Motor media compartido** (doc `motores-compartidos-aria-asagi.md`): cadena de respaldo
   yt-dlp→cookies→oembed para vencer el bot-check de YouTube. Código, gratis.

## Cuesta créditos (tus cuentas, por uso — te paso precio y espero OK)
- **Reel AnimeVerse con vidIQ**: 62 créd (ya cotizado, en pausa).
- **Clips/arte para el sitio**: Vercel video Wan 2.6 i2v-flash 720p ≈ **$0.05/s**; Runway; imagen por gateway.
- **Modal GPU**: por segundos de cómputo (upscale, AnimateDiff, Hunyuan3D, LivePortrait).
- **Voz premium ElevenLabs**: por caracteres.
- **Toffu**: gasto real en anuncios.

## Necesita tu cuenta / decisión / dinero
- **Publicar la app con Expo** (cuenta Google Play) · **Hosting 24/7** (Railway/Render/Neon, posible plan pago)
  · **Comprar dominio** (Vercel) · **tarjeta en Vercel** para imagen por gateway · cualquier
  **publicar/enviar/pagar** (regla 9, siempre tu OK).

## No aplica
- **mgdb** (base de proteínas/metagenómica): sin relación con AURA.
- Repos de **atacar/espiar** del backlog (Ghidra, ARTEX, RuView, etc.): regla 10, no se tocan.

## Mis 3 recomendaciones de mayor impacto (gratis o casi)
1. **Cablear el Gateway de Vercel como "cerebro grande" de ARIA** (gratis con Nemotron) → el
   upgrade de cerebro que pedía "Magnitude", sin GPU ni deps, respetando celular ligero.
2. **Pipeline de contenido para AnimeVerse**: Exa/Tavily (tendencias) → artículo → reel (vidIQ)
   → SEO (Rampify). El primer paso (tendencias + SEO) es gratis; solo el reel gasta.
3. **Seguridad de ASAGI con Bitdefender** (revisar links/contraseñas) → barato, protege y cuadra
   con la fábrica de agentes recién hecha.
