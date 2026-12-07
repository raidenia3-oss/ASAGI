# Informe — 3 videos JARVIS (2-dic-2026)

Leídos completos (YouTube ya no bloquea). Estado: ASAGI 109/109 pruebas OK, web compila, ARIA 46 .py OK.

## Qué es cada video
1. **ENRf_GiuLOc** — Diseñador de modelos 3D por voz (motores, piezas; abrir, wireframe, etiquetas). → es para **Kilo** (3D/avatar). Ya le dejé la referencia llena.
2. **_NI9ugWkDaY** — "Craft Anything": clona apps por ingeniería inversa. Informativo + advertencia (cuesta plata por API, cuidado legal al vender clones).
3. **YCkVtEoWYU8** — JARVIS que conecta 150+ apps. De aquí salen las mejoras de abajo.

## Lo que ASAGI/ARIA YA tienen (no rehacer)
- Datos en vivo / vigilancia: `monitor.js`, `vigia-web.js` (ya refresca solo).
- Modo autónomo por objetivo: `agente.js` (ASAGI), `orquestador.py` (ARIA).
- Rutinas: `rutinas.js` (ASAGI las descubre solas), `ensenar.py` (ARIA aprende una tarea mostrada 1 vez).
- Registro: ARIA tiene `bitacora.py`.
- Niveles/XP: `niveles.js`.
- Voz y personalidad: `voz.js`, `personalidad.js`.
- Acceso al celular / apps: `celular.js`, `asagi-apps.js`, `dispositivos.js`.

## Mejoras que FALTAN (del video 3) — ordenadas por valor
1. **Reintento inteligente** [ambos] — Cuando un paso del agente falla, que vea el motivo y reintente/replanee solo (en el video falla la 1ra y crea bien la 2da). Hoy hay reintentos sueltos + `aprende.js`, pero no el ciclo "falló → por qué → reintenta". Medio. ALTO valor.
2. **Panel de uso** [ambos] — Conversaciones, mensajes, % por voz, gráfica simple. Hoy solo hay niveles (XP), no panel de uso. Fácil-medio.
3. **Vista previa de acciones** [ambos] — Ver el resultado (el correo/tabla que generó) antes de darlo por hecho. ARIA ya loguea; falta el preview. Fácil-medio.
4. **Constructor de flujos visual** [ambos] — Armar flujos con pasos encadenados + plantillas + interruptor por flujo: autónomo vs pedir aprobación. Hoy es por texto. Medio-grande.
5. **Hub de conexiones con estado** [ASAGI] — Un panel único: apps conectadas (color) vs no conectadas (gris), como el dashboard del video. El Mundo ya tiene pestaña "apps" para ampliar. Fácil.

## Del video 2 (Craft Anything) — notas prácticas
- **Ahorro de tokens en ARIA↔Claude**: usar modelo chico para tareas chicas (Sonnet/Haiku en vez de Opus), pedir con detalle, evitar bucles. ARIA ya pide trabajos a Claude (`claude_pc.py`) → añadir que elija modelo según el tamaño de la tarea. Fácil, ahorra plata.
- **Legal**: clonar apps de pago para vender = problema; uso propio o código libre = ok (solo nota).
- **fou.ai**: modelos 3D para juegos con Unity (~$0.65/modelo). Nota por si algún día el mundo/avatar quiere 3D.

## Estado: las 5 HECHAS (7-dic-2026)
Daniel dijo "todas". Construidas en ASAGI (JS) y ARIA (PyQt), probadas (115/115) y compilando:
1. **Reintento inteligente** — `reintento.js` / `aria/reintentar.py` (diagnóstico de motivo + reintento según red/permiso/formato).
2. **Panel de uso** — `uso.js` (overlay) / `aria/uso_aria.py` (diálogo). Comando: «panel de uso».
3. **Vista previa de acciones** — `vista-previa.js` / `aria/vista_previa_aria.py` (confirmar/descartar antes de ejecutar).
4. **Constructor de flujos** — `flujos.js` / `aria/flujos_aria.py`. Comandos: «flujos», «crea un flujo X», «agrega a X: cmd», «corre flujo X», plantillas. Modo autónomo o con aprobación por flujo.
5. **Hub de conexiones** — `conexiones.js` / `aria/conexiones_aria.py`. Comando: «conexiones».

Nota del Craft Anything (ahorro de tokens al elegir modelo según tamaño) queda como mejora futura de `aria/claude_pc.py` — no entró en esta tanda.
