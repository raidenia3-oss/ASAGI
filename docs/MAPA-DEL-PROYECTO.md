# Mapa del proyecto ASAGI + ARIA (01-dic-2026)

## Qué es esto

- **ASAGI** (`asagi/`): asistente móvil (celular). `app.js` es el núcleo del chat. Modelo local: `Qwen2.5-0.5B-Instruct-abliterated.Q4_K_M.gguf` (~400 MB).
- **ARIA** (`ARIA_APP/`): asistente de escritorio (PC). Un solo proceso PyQt5. Sin HTTP, sin localhost, sin servidores.
- **Enlace ASAGI↔ARIA**: `enlace-lan.js` / `lan.py`, cifrado, WiFi y anclaje USB.

---

## Cerebro de ASAGI (el modelo local)

El modelo local ya está en el celular (descargado). Para que ASAGI lo USE como cerebro:

1. En **Ajustes › Cerebro**, pon el modo en **"Local"**.
2. Si el modelo está en disco pero no cargado, ASAGI lo carga automáticamente al primer mensaje.
3. **No uses "Remoto" / Atria**: el servidor Atria da HTTP 503 y no conecta.

Si el modelo no está descargado:
- Toca el botón de descarga en Ajustes › Cerebro (solo Wi-Fi, ~400 MB).
- Mientras tanto, ASAGI responde con lo básico (sin cerebro).

Archivos clave:
- `asagi/app.js` — `describeBrain()` (línea ~402): detecta si el modelo está listo. `startBotStreaming()` (línea ~782): carga el modelo desde disco si no está en memoria.
- `asagi/capacitor-asagi-brain/android/src/main/java/com/asagi/brain/AsagiBrainPlugin.java` — `MODEL_FILENAME`, `loadModel()`, `downloadModel()`.
- `asagi/capacitor-asagi-brain/android/src/main/java/com/asagi/brain/ModelDownloader.java` — descarga robusta con reanudación.

---

## Fondo de pantalla (wallpaper) de ASAGI

Solo una foto tuya o de ARIA, sin efectos ni colores innecesarios.

- Modo: **"imagen"** en el wallpaper.
- Toca **✶ → Imagen propia** y elige una foto de tu galería.
- Se muestra centrada, escalada para llenar la pantalla, con un velo suave para que se lea el reloj y las apps.

Archivo clave:
- `asagi/wallpaper.js` — `dibImagen()` (línea ~419): solo dibuja la foto centrada. Sin parallax, sin bokeh, sin brillo, sin sakura, sin temas de color.

---

## Archivos importantes de ASAGI

| Archivo | Qué hace |
|---|---|
| `app.js` | Núcleo del chat, router de cerebro (local → Gemini → Atria fallback) |
| `wallpaper.js` | Fondo de pantalla (modos: tinta, imagen, video, matrix, etc.) |
| `tema-asagi.css` | Estilos visuales: typing indicator, brain-alert toast, sugerencias chips |
| `index.html` | Shell principal de la app |
| `styles.css` | Estilos base |
| `brain-router.js` | Clasifica dificultad para elegir backend |
| `sin-cerebro.js` | Responde sin modelo (chistes, ayuda, cálculos, Wikipedia SD) |
| `memoria.js` | Grafo de conocimiento local |
| `pendientes.js` | Recordatorios y tareas |
| `piensa.js` | Razonamiento mejorado antes de cualquier cerebro |
| `escudo.js` | Revisa enlaces antes de abrir (estafas, inyección) |
| `manos.js` | Usa otras apps del celular (Accesibilidad) |
| `chrome.js` | Abre páginas en Chrome con sesiones de Daniel |
| `youtube.js` | YouTube sin claves |
| `enlace.js` / `enlace-lan.js` | Enlace ASAGI↔ARIA cifrado |
| `sw.js` | Service worker (subir CACHE_NAME al agregar módulos) |

---

## Archivos importantes de ARIA (PC)

| Archivo | Qué hace |
|---|---|
| `desktop_ui.py` | Ventana principal: chat, voz TTS, control de PC, orb |
| `aria_va_core.py` | Núcleo Virtual Assistant (~189 KB) |
| `ui_shell.py` | Shell cyberpunk-Linux (pestañas Chat/Apps/Archivos/Ventanas) |
| `voz_local.py` | TTS offline (pyttsx3/SAPI) |
| `manos_pc.py` | Control de PC vía UI Automation (árbol accesibilidad) |
| `app_automator.py` | Lanzar apps, listar ventanas, enviar texto/teclas |
| `conocimiento.py` | Grafo de conocimiento SQLite |
| `experiencia.py` | Lecciones locales (memoria) |
| `mapa.py` | Mapa de tema: línea de tiempo + grafo de relaciones (HTML local) |
| `mapa_mundo.py` | Mundo procedimental SHA-256 (semilla, chunks, biomas) |
| `musa.py` | Estudia YouTube/redes sola, cuaderno data/musa.json |
| `enlace.py` / `lan.py` | Enlace ASAGI↔ARIA cifrado |
| `arranque_pc.py` | Arranque automático de ARIA al iniciar Windows |
| `ordenar_pc.py` | Ordena archivos sueltos al iniciar |
| `limpieza_pc.py` | Limpia ~60 archivos a Papelera al iniciar |

---

## Reglas fijas (no negociables)

1. **Nada manual para Daniel.** Todo automático o un solo comando.
2. **ASAGI↔ARIA por enlace cifrado** (WiFi y anclaje USB). Nada de adb.
3. **ARIA sin servidores HTTP ni localhost.** Sin Ollama.
4. **Sin dependencias nuevas** sin aprobación de Daniel.
5. **Paleta fija:** #080408, #DC143C, #FFD700, #F0F0F8 (sin cian). Relojes 12 h.
6. **Nunca cerrar ventanas de Daniel** ni procesos que no sean de ARIA.
7. **Lo público (publicar, enviar, pagar, borrar) siempre con confirmación.**

---

## Pendientes conocidos

- **C901 en `ui_shell.py`**: función con complejidad 653, refactor pendiente.
- **`ARIA_APP/ui/mascota_vision.py`**: mascota que ve la pantalla (pende de la aprobación del avatar).
- **RollerCoin login real**: requiere sesión Google activa.
- **ATRIA servidor**: caído (HTTP 503), no usar como cerebro primario.

---

## Cómo verificar (2 minutos)

```bash
# ASAGI
cd asagi
node scripts/build-web.mjs && node scripts/pruebas.mjs   # debe pasar
node --check app.js                                      # sintaxis OK
node --check wallpaper.js                                # sintaxis OK

# ARIA (solo sintaxis, no ejecutar - necesita PC de Daniel)
.venv\Scripts\python.exe -c "import ast; ast.parse(open('ARIA_APP\desktop_ui.py').read())"
```
