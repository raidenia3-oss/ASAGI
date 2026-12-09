# Informe para Kilo — sesión del 8-9 dic 2026 (Claude Opus 4.8)

> Para Kilo (y para Daniel). Explica **todo** lo hecho y conversado en esta sesión, el estado real, y **qué sigue**. Léelo junto con `CLAUDE.md`, `docs/PARA-LA-PROXIMA-SESION.md` (tiene una **sección 0** con el arranque) y `docs/MONETIZACION.md`.
> Dueño: Daniel (Lima). Español, respuestas cortas, **nada manual**, **máxima automatización**.
> Rama: `main`. HEAD al cerrar: `e090a2f`. Pruebas: **138/138** (`node scripts/pruebas.mjs`).

---

## 0. Lo más importante que Kilo debe saber ya

1. **El modelo de ASAGI YA corre sin Termux.** El motor nativo (llama.cpp v0.7.0 compilado dentro del APK por JNI, en `capacitor-asagi-brain/android/src/main/cpp/`) es el cerebro principal. La descarga también es nativa (`ModelDownloader.java`, con reanudación + verificación SHA, y un **servicio en primer plano** `BrainDownloadService.java` que arregló el "parece que no descarga" — antes un hilo que Android mataba al apagar la pantalla). **Verificado esta sesión:** ambos espejos del GGUF vivos, tamaño `397808512` = el fijado, tag `llama.cpp v0.7.0` real. **Falta probarlo de punta a punta en el emulador** (la PC estuvo apagada).
2. **Daniel quiere que ASAGI y ARIA generen DINERO.** Ver `docs/MONETIZACION.md`. Punto clave y delicado: **AdSense NO puede ir dentro de ASAGI/ARIA** (apps personales → autoclic = baneo). Los anuncios van en **propiedades públicas** que AURA crea y llena. **Decisión pendiente de Daniel:** cuál propiedad pública montar primero (recomendado: reusar **AnimeVerse** o un sitio de nicho).
3. **Solución durable para "ver videos de YouTube sin la PC"** (Daniel insistió en dejar de depender de la PC): el **contenedor de Claude SÍ llega a YouTube** (probado HTTP 200). Método: `yt-dlp` + runtime **node** (`--js-runtimes node`), bajar subtítulos (`--write-auto-subs --sub-langs es,en --sub-format vtt/best`), e ir **despacio** (YouTube throttlea en ráfagas; si pide "confirma que no eres bot", espaciar y reintentar; `srv1` a veces pasa cuando `vtt` da 429). **NO usar `--impersonate`** (el clasificador de seguridad lo bloquea por parecer evasión de anti-bots). Limpieza de VTT→texto: `/home/claude/tools-yt/limpiar_vtt.py` (en el contenedor).

---

## 1. Qué son ASAGI, ARIA y el entorno

- **ASAGI**: asistente Android (Capacitor + PWA). Código web en la raíz (`app.js` + módulos `*.js`), plugin nativo en `capacitor-asagi-brain/`. Celular de Daniel: HONOR X6d, **4 GB RAM** (por eso lo pesado va en ARIA o nativo liviano).
- **ARIA**: asistente de escritorio PyQt5 en la PC (Windows 11, Ryzen 7 5700G, ~15 GB RAM, **sin GPU dedicada**). Copia en `aria/`; se auto-actualiza desde `aria/manifest.json` (regenerar con `python3 scripts/aria_manifest.py` tras tocar `aria/`). Reglas: **sin HTTP/localhost ni servidores** (excepciones aprobadas: login OAuth ~1 min y el socket LAN de `lan.py`); **sin Ollama**.
- **Enlace ASAGI↔ARIA**: red cifrada (`enlace-lan.js` / `aria/lan.py`) por WiFi y por cable (Anclaje USB). **Nada de adb ni depuración USB.**
- **Entorno de esta sesión (Claude)**: contenedor Linux en la nube + puente a la PC de Daniel **intermitente**. En esta sesión: a ratos hubo `device_bash` (shell en la PC), a ratos nada, y al final la PC estuvo **apagada**. El contenedor llega a YouTube, GitHub, npm/pip; otras webs las bloquea el proxy (usar WebFetch para esas).

**Convención de módulo JS de ASAGI** (seguir siempre): IIFE `;(function(){ 'use strict'; ... })()`, funciones **puras** exportadas por `module.exports` (para Node/pruebas) y `window.AsagiX` (para la app). Al crear un módulo nuevo: registrarlo en **`index.html`** (`<script>`), en **`sw.js`** (lista `APP_SHELL`) y **subir `CACHE_NAME`**; `build-web.mjs` ya auto-descubre los `.js` de la raíz. Dispatch de comandos en `app.js` (bloques `if (window.AsagiX) { const q = ...parsear(text); if (q) { ... return; } }`). Para tareas largas en el chat usar `tareaDecir()`.

**Verificar siempre:** `node scripts/build-web.mjs && node scripts/pruebas.mjs` (debe decir ✓), `node --check` en JS tocados, `python3 -m py_compile aria/*.py`, `node scripts/mapa-proyecto.mjs` (regenera `docs/MAPA-DEL-PROYECTO.md`). CI: `build-apk.yml` compila el APK (AGP corre el CMake nativo solo), `simular.yml` lo prueba en emulador.

---

## 2. Qué se construyó ESTA sesión (todo en `main`, con pruebas)

### 2.1 Modelo sin Termux (commit `eb26b9d`)
- El motor nativo ya existía y es el cerebro principal (`localResponder` → `AsagiBrainBridge` → `plugin.stream`). El router (`brain-router.js`) **ya hace routing por dificultad** (fácil→local, medio→Gemini, difícil→nube).
- **Cambios:** en `app.js`, `autoCerebroTermux.detectar()` ahora **sale de una** si existe `window.AsagiBrainBridge` (no prueba ni instala llama.cpp en Termux). Termux queda solo para instalaciones viejas sin el `.so`.
- `AsagiBrainPlugin.java` → `importarModelo`: mensajes **sin mención a Termux** (es solo respaldo manual desde Descargas; lo normal es que ASAGI baje el modelo solo).

### 2.2 `interprete.js` + `aria/interprete_aria.py` (commit `f3d05c4`) — idea del video "Deep Agents"
Intérprete dentro del bucle del agente: corre código corto para transformar datos / cuentas sin gastar contexto del modelo.
- ASAGI: JS real por Termux (`node -e`) si está, o **sandbox** en la app si no. Comando **«ejecuta código: …»** / «calcula con código: …».
- ARIA: Python en espacio **restringido** (sin red ni archivos). Mismo comando. Registrado en `ui_shell.py` (`_cmd_interprete`) y manifest.

### 2.3 `compresor.js` (commit `7f13dfd`) — idea de **LLM Lingua**
Recorta relleno (muletillas inequívocas), palabras/oraciones repetidas y espacios/comas de más **sin cambiar el sentido** (no toca "este"/"bueno" ni adjetivos). Enganchado en `notas-rag.js` (`promptRAG` comprime + deduplica fragmentos → cabe más de las notas en el modelo chico). Comando **«comprime: …»**.

### 2.4 `formulario.js` (commit `1763560`) — la función **"Forms" de Mirage, sobre texto**
Pide al cerebro un **JSON** que rellene un esquema (en vez de texto suelto). `extraerJSON` tolera ```json, texto alrededor, anidación y coma final (parser de llaves equilibradas); `validar` marca campos faltantes. Comando **«extrae fecha, hora, lugar de: …»**. Le sirve a la mesa de expertos y al intérprete para recibir datos ya estructurados.

### 2.5 `google-login.js` + `docs/MONETIZACION.md` (commit `e090a2f`) — monetización
- **Login con Google** por Google Identity Services (GIS, **sin servidor**, se carga **bajo demanda** al conectar) + **lectura de ganancias** por la **AdSense Management API** (solo lectura, scope `adsense.readonly`). Comandos: **«cliente google: TU_ID»**, **«conectar google»**, **«mis ganancias»**. `decodificarIdToken`/`parsearInforme`/`parsear` puros.
- `docs/MONETIZACION.md`: la verdad de AdSense + vías de ingreso rankeadas (afiliados primero) + qué hace Claude (código) vs qué hace Daniel 1 vez (crear ID de cliente OAuth, crear cuenta AdSense, aceptar términos, pago). **Nunca pedir contraseñas/tokens en el chat.**

> Nota: la sesión anterior (mismo hilo) ya había dejado en `main`: `interprete` no existía aún pero sí 12 módulos de ASAGI (reintento, uso, vista-previa, flujos, conexiones, herramientas-web, tutor-idiomas, notas-rag, equipo, respaldo, escucha, modelo-grande), 12 de ARIA, el `mundo.js` tipo JJK+Pokémon (diseño de Kilo), y arreglos (crash de `conversacion.js`). Ver `MAPA-DEL-PROYECTO.md`.

---

## 3. Videos revisados (13 en total esta sesión) y qué salió

**Método de extracción:** `yt-dlp --js-runtimes node` (sección 0.3). Transcripciones limpias leídas completas salvo donde se indica.

| Video | Idea | Estado |
|---|---|---|
| Deep Agents / intérprete en el agente | correr código en el bucle | ✅ hecho (`interprete.js`) |
| 10 repos GitHub — **LLM Lingua** | comprimir prompt | ✅ hecho (`compresor.js`) |
| **Mirage** (Cactus Compute, visión 22 MB/51M, Apache-2.0, local sin Termux: objetos, OCR, máscaras, **Forms**=esquema→JSON) | ojos locales a ASAGI | ⏳ **pendiente (lo grande)**: la mitad "Forms" ya está en texto (`formulario.js`); **la visión necesita integración nativa + dispositivo** |
| 10 repos — **MarkItDown** (PDF/Word/Excel→markdown) | alimentar notas/RAG | ⏳ pendiente → **ARIA** (pesado para 4 GB) |
| 10 repos — **Caveman** (respuestas cortas, −65% tokens) | menos tokens de salida | ✅ ya existía (`personalidad.js`: PERSONA_CORTA "1 a 3 frases") |
| "Cerebro agéntico / oficina de IA" | **routing multi-modelo por dificultad** | ✅ ya existía (`brain-router.js`) |
| "slop IA" (B. Cordero) — 3 repos anti-plantilla | diseño no-IA | 📌 para Kilo/Claude al generar páginas; ASAGI ya usa paleta fija |
| "Claude limpió el móvil" (TuTecnoMundo) | asistente del sistema + debloat | ℹ️ ASAGI ya es eso |
| GPT en C++ (gaturro) | entrenar desde cero | ℹ️ inspiración, no aplica (usamos Qwen) |
| IA sin Linux (**llama.asm**, x86 bare-metal) | "sin Termux" | ℹ️ **no corre en ARM**; su idea (sin Termux) ya cumplida con el motor nativo |
| Nanobot (agente Linux ligero) | ARIA ya hace casi todo | 💡 idea tomada: ARIA avise a ASAGI cuando algo falle en la PC |
| 10 repos — otros (RepoMix, self-host, reverse-eng, Awesome) | dev-tools | ℹ️ N/A o solo referencia. **Reverse-eng NO tocar** (regla #10) |
| **Anime (Yogiri / juego de anime)** | diseño de poderes/modos | 📌 **Kilo** — referencia para **Mundo** (modo historia, lobby, tienda, online) |

---

## 4. Qué sigue (para Kilo), en orden

### Apenas la PC esté encendida (Daniel pidió arrancar solo, sin preguntar)
1. **Mirage = ojos a ASAGI (lo grande).** Integrar el modelo de visión de **Cactus Compute** (repo github "cactus-compute"; 22 MB, Apache-2.0, corre local sin Termux, igual que el motor nativo actual). Es **integración nativa nueva** en `capacitor-asagi-brain` (otro runtime/`.so`). Úsalo para **boletas y cámara** (OCR + objetos + Forms→JSON, que ya tiene el lado de texto en `formulario.js`). **Probar en el emulador MuMu.** Ojo RAM (4 GB): mantener el modelo chico.
2. **Probar el modelo de punta a punta en el emulador**: que **baje + corra** (motor nativo + descarga en primer plano). Confirmar que no haya SIGABRT (había una sospecha vieja de crash del modelo local tras "cuéntame un chiste" — ver `PARA-LA-PROXIMA-SESION.md` punto 3.3).
3. **ARIA**: portar a Python el **compresor** (`compresor.js`→`aria/`), agregar **MarkItDown** (PDF/Word/Excel→markdown) para notas/RAG, y portar **intérprete** (ya está `interprete_aria.py`) y **salida estructurada**.

### Monetización (destraba el dinero; ver `docs/MONETIZACION.md`)
4. **Esperar la decisión de Daniel:** cuál propiedad pública (AnimeVerse vs sitio de nicho).
5. **Afiliados primero** (no necesita aprobación de anuncios): ARIA genera contenido **original** (nada de "slop") y publica; enlaces de afiliado.
6. **AdSense** cuando la web tenga contenido: Claude pone el `<script>` + política de privacidad en la **web pública**; Daniel crea cuenta + acepta términos + pago. Para **leer** ganancias en ASAGI ya está `google-login.js` (falta que Daniel cree el **ID de cliente OAuth** en Google Cloud y lo pegue con «cliente google: …»).
7. **Nunca** poner anuncios dentro de ASAGI/ARIA, ni autoclic, ni contenido basura (baneo).

### Lo de Kilo (dominio de Kilo)
8. **Avatar/3D** y **Mundo** (modos tipo juego de anime: historia, lobby, tienda, online). El video de anime y el del "juego" son referencia de diseño.

---

## 5. Pasos que SOLO Daniel puede hacer (1 vez, sin dar contraseñas)
- **ID de cliente OAuth** (Google Cloud Console → APIs y servicios → Credenciales → Crear ID de cliente OAuth → tipo "Web" o "Aplicación de escritorio"). Pegarlo en ASAGI con «cliente google: TU_ID». Claude puede guiar los clics exactos.
- **Cuenta de AdSense**: crearla, aceptar términos, método de pago + PIN. (18+; si fuera menor, un adulto tutor la crea y recibe pagos — regla oficial de Google.)

## 6. Preguntas abiertas para Daniel
- ¿Qué propiedad pública montamos primero para monetizar?
- ¿Quiere que ASAGI registre como asistente del sistema (botón de encendido), como en el video de TuTecnoMundo?
- ¿Encender la PC para arrancar Mirage + ARIA + prueba del modelo en el emulador?

---
_Comandos nuevos de ASAGI para probar: «ejecuta código: [1,2,3].map(x=>x*x)», «comprime: \<texto largo\>», «extrae fecha, hora, lugar de: …», «conectar google», «mis ganancias». Todos listados en la ayuda (grupos "expertos" y "más")._
