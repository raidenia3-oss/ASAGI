# Repos de los videos (16-dic-2026) — SOLO para Kilo, no integrar en ASAGI/ARIA

Daniel pasó reels con repos de GitHub. Los de **atacar / espiar** se dejan aquí anotados y
**no se tocan ni se usan** en ASAGI/ARIA (regla #10 del CLAUDE.md). Los de **avatar/3D** son
dominio de Kilo (pesan GPU; la PC de Daniel no tiene GPU dedicada).

## Atacar / espiar (NO integrar — solo referencia de Kilo)
- **Ghidra** — ingeniería inversa de la NSA (desarmar programas/virus).
- **BBOT** — recon OSINT / pentest.
- **Sherlock** — busca un usuario en 400+ redes (OSINT de personas).
- **RuView** — detectar personas y su respiración tras una pared por WiFi.
- **Deep-Live-Cam** — face-swap en vivo con 1 foto (deepfake; riesgo de suplantación).
- **Strix** — "hackers de IA" que atacan una app.
- **MIFARE Classic Tool** — clonar tarjetas de acceso (Android).
- **geo-sleuth** — ubicar dónde se tomó una foto sin GPS (OSINT).
- **GHunt** — OSINT sobre una cuenta de Gmail.
- **OpenHaystack** — rastreo tipo AirTag con la red de iPhones.
- **Skill Router Pack** (osp.fyi/reverse-skill) — enmarcado como pentest/reverse; la idea de
  "router de skills + base de conocimiento auto-evolutiva" ARIA ya la cubre con `rea/jev`.

## Avatar / 3D (dominio de Kilo; GPU)
- **LivePortrait** — animar una foto para que hable (posible avatar de AURA).
- **Hunyuan3D** — de una imagen a un objeto 3D (Blender).

## Útiles para ASAGI/ARIA — estado (16-dic-2026, Claude)
Daniel pidió "usar todas las ideas útiles para mejorar ambas IA". Estado:

- **Omi (escuchar y resumir)** → ✅ HECHO. Nuevo `escucha-resumen.js` en ASAGI: «resume: …»,
  «saca pendientes de: …», «escucha y resume». Saca resumen en viñetas + pendientes (se
  agregan solos con `_asagiPendAgregar`) + datos. Sin cerebro, puro, 8 pruebas en pruebas.mjs.
- **pyVideoTrans (subtítulos/doblaje)** → ✅ PARCIAL. `aria/editor_video.py` ahora quema
  subtítulos: «ponle subtítulos al último video: ruta.srt» o con un texto (genera un .srt
  repartido por la duración). Solo ffmpeg (ya aprobado). ⚠️ FALTA (necesita tu OK por deps):
  **doblaje/transcripción automática** = whisper (voz→texto) + un TTS. Dímelo y lo pongo.
- **NewPipe (YouTube en Android sin claves)** → ya cubierto por `youtube.js`.
- **Open-AutoGLM (agente que maneja el celular)** → ya cubierto por `manos.js` (Accesibilidad)
  + `asagi-apps.js` + `agente.js`.
- **Project NOMAD (todo offline)** → ya cubierto por `sin-cerebro.js` y los módulos sin cerebro.
- **The Farmer Was Replaced (juego que programa)** → es KODAMA (artifact, en pausa por ahora).

Instagram no se pudo leer (pide login) — si Daniel pasa los nombres de repos o equivalentes en
YouTube, se revisan.
