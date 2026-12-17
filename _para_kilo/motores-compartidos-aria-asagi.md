# Motores de Kilo → compartidos por ARIA y ASAGI (revisión + plan)

Revisé los motores de Kilo en `raidenia3-oss/ARIA`, rama `feat/aria-unified`
(`ARIA_APP/backend/skills/media_extractor/`). El 3D (engine3d.py) aún no estaba subido
(el build de PyInstaller seguía corriendo). Daniel pidió **mejorarlos y que los usen ARIA Y ASAGI**.

## 1) media_extractor — evaluación
Archivos: `extractor.py` (yt-dlp + requests + bs4), `basic.py` (SOLO stdlib + PIL), `vision_enhanced.py` (numpy+PIL).

**Lo bueno (conservar):**
- `extractor.extract_transcript(url, lang, cookies_from_browser)` → soporta **cookies del navegador**
  (`'chrome'`/`'edge'`). Esto **vence el "Sign in to confirm you're not a bot"** de YouTube que hoy
  me bloqueó. Es la pieza clave.
- `basic.py` no usa dependencias pesadas: oembed + og: tags + PIL. Sirve de **respaldo** cuando
  yt-dlp falla o no está.

**Mejoras propuestas (Kilo):**
1. **Cadena de respaldo automática** en `extract_video`/`extract_transcript`:
   yt-dlp normal → si da bot-check/429, reintentar con `cookies_from_browser='chrome'` y luego
   `'edge'` → si aún falla, caer a `basic.py` (oembed). Hoy el bot-check deja el resultado vacío;
   con esta cadena casi siempre sale algo. (Yo hoy tuve que ir a oembed a mano: evitémoslo.)
2. **Caché** en `data/media_extracts/<id>.json` (ya hay carpeta): si se pidió el mismo video hace
   poco, devolver el guardado. Ahorra red y respeta la regla de "logging de red".
3. **Una sola fuente de deps**: declarar yt-dlp/requests/bs4 en el instalador automático (como
   `extras_pc.py`), no a mano. Si falta, degradar a `basic.py` sin romper.
4. **Sin puertos**: todo por función/CLI, nunca abrir un servidor (regla v2 de ARIA).

## 2) Cómo lo usan LOS DOS (contrato por el enlace ARIA↔ASAGI)
ASAGI (celular) no corre yt-dlp. Para que ASAGI use ESTE motor, **le pide a ARIA por el enlace**
(`enlace.py`/`enlace-lan.js`, WiFi, sin servidores). Contrato propuesto (mensaje del enlace):

```
Pedido  (ASAGI→ARIA):  { "tipo": "media", "accion": "video|transcripcion|web", "url": "...", "lang": "es" }
Respuesta (ARIA→ASAGI): { "ok": true, "titulo": "...", "canal": "...", "duracion": 123,
                          "transcripcion": "...", "fuente": "yt-dlp|cookies|basic" }
```
- ARIA responde llamando a `media_extractor` (con la cadena de respaldo de arriba).
- ASAGI: si hay enlace con ARIA → usa esto (motor completo en la PC). Si NO hay enlace →
  cae a su `youtube.js`/oembed local (lo que ya tiene). Así **funciona con o sin PC**.
- Quién hace el trabajo pesado: **siempre ARIA** (regla 4: RAM del cel mínima).

> Nota de reconciliación: hay DOS árboles de ARIA — `raidenia3-oss/ASAGI` → `aria/` (se auto-actualiza
> por `aria/manifest.json`) y `raidenia3-oss/ARIA` → `ARIA_APP/` (el nativo de Kilo). El motor debe
> vivir en UNO y ser llamado por el enlace, no duplicarse. Definir con Daniel cuál es el ARIA "oficial".

## 3) engine3d (avatar) — diseño para que lo usen los dos
El avatar NO puede ser PyOpenGL en ASAGI (es web). Para compartirlo, **separar datos de render**:
- **Un solo `avatar_spec.json`** (la "ficha" de AURA): geometría por partes (cabeza, cuerpo, ojos,
  boca, orejas), colores de la paleta fija (#DC143C, #FFD700, #F0F0F8, #080408) y **expresiones**
  (neutral, happy, sad, surprised) como números.
- **Dos renders que leen el MISMO spec**: ARIA → PyOpenGL (`engine3d.py` de Kilo); ASAGI → un
  canvas/WebGL ligero. Misma cara, misma animación idle, mismas expresiones.
- **Respeta el modo ligero** de ASAGI (`window._asagiLigero`): en bajo consumo, el avatar web cae a
  una imagen fija (sin loop). En ARIA, bajar FPS.
- **Boca sincronizada con la voz** que ya genera ARIA (`voz_natural.sintetizar` → .wav): el avatar
  anima la boca por volumen/visemas del wav; ASAGI puede animar por el mismo criterio.
- Sin dependencias nuevas en ASAGI; en ARIA, PyOpenGL ya lo aprobó Daniel.

## 4) Qué puede hacer Claude en el repo ASAGI (sin tocar el de Kilo)
- Implementar el **lado ASAGI del contrato** (pedir a ARIA por el enlace + respaldo oembed local).
- Implementar el **render web del avatar** leyendo `avatar_spec.json`.
Pendiente de que Daniel diga cuál ARIA es el oficial, para no duplicar el motor.
