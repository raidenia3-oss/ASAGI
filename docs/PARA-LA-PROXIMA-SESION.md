# Para la próxima sesión de Claude (Fable 5.2 u otro)

Léelo junto con `CLAUDE.md` (reglas fijas), `docs/REVISION-Y-RUTA.md` (arquitectura ASAGI+ARIA, problemas de fondo, ruta y referencias) y `docs/MAPA-DEL-PROYECTO.md` (qué hace cada archivo). Daniel habla español, quiere respuestas cortas y **nada manual**.
Última actualización: 22-dic-2026 (madrugada), al cierre de la sesión de Opus 4.8. Ver sección 0 para los pendientes aprobados.

## KODAMA — juego idle-RPG de mundo abierto (EMPEZADO 24-dic-2026, Opus 4.8)
Motor puro determinista: `kodama.js` (ASAGI) + espejo `aria/kodama.py` (ARIA), **paridad `rnd` exacta** (FNV-1a+mulberry32) → mismo seed `aura2026` = mismo mundo en PC y celu. Mundo = `mapa_mundo`. Loop: progreso idle offline con tope 12 h, 3 héroes (ASAGI sube con su nivel real `niveles.js`, ARIA con su uptime, Daniel jugando), expediciones 4 h/8 h. Pantalla jugable en paleta fija; comando **«kodama»** / «mundo idle». 246/246 pruebas.
- **Combate+arte (hecho):** combate por turnos real (HP, velocidad, críticos, habilidades cura/escudo/golpe-doble, enemigos por bioma) + escena de batalla animada en canvas (sprites procedurales en paleta fija, daño flotante, log, banner victoria/derrota). «Explorar» lanza la batalla.
- **Sync automático (hecho):** `payloadSync`+`fusionar` en ambos lados (recursos=máximo). ARIA sube su héroe por uptime (`tick_uptime`) y lo manda por el enlace con throttle; ASAGI recibe por gist (`procesar` tipo 'kodama') y LAN (`onPush`), y manda el suyo. Bidireccional. Sin que Daniel haga nada.
- Falta por retomar: (a) portar `mapa_mundo.py` a `aria/` para regiones por bioma idénticas (hoy ARIA usa el respaldo sintético); (b) más contenido: jefes por región, reliquias que suben stats, portar el combate a ARIA; (c) arte 3D/pixel si consigue assets.
Distinto de `mundo.js` (ese es el mapa-launcher JJK que ejecuta capacidades reales; KODAMA es el juego idle).

## Enlace y autonomía (revisado 24-dic-2026)
- **Autonomía ASAGI:** sana y corriendo. `iniciativa.trabajar(false)` sola (3 min y cada 30 min, app a la vista, chat tranquilo, 1/día, respeta pausa); heartbeat de avisos cada 10 min; instintos/rutinas/agente reaccionan al chat. Cubierto por pruebas. Sin defectos.
- **Enlace resistente:** auto-emparejado, auto-sync (gist 45s con **backoff** hasta 10 min si no hay internet, LAN 15s, claves 60s), envíos encolados offline, KODAMA por ambos canales. ARIA **reenvía las claves de IA cada ~30 min hasta que lleguen** (auto-sanador, en el vigía de `aria_va_core`).

## 0. PENDIENTES APROBADOS — HACER CUANDO LA PC ESTÉ ENCENDIDA (Daniel, 22-dic-2026, madrugada)
Daniel dijo "sí a todo" y apagó la PC cansado. Todo el código ya está en `main` (175/175 pruebas);
esto son los pasos que NECESITAN la PC/su navegador/su cel, en orden:

1. **EMPAREJAR ASAGI↔ARIA por gist (fuera de casa, para siempre).** HOY NO ESTÁN ENLAZADOS
   (no existe `ARIA_APP/data/enlace_cfg.json`). Es la base de TODO lo demás. Pasos:
   (a) sacar un **token de GitHub con el navegador de Daniel** (como se hizo con Kaggle: su login está
       guardado en el navegador integrado); (b) ARIA crea el gist y escribe `enlace_cfg.json` (lo hace
       ARIA local; escribir ese archivo por remoto puede estar bloqueado como `.env`); (c) **un toque en el
       cel** (QR o código ENL1-…) para emparejar — único paso manual, ~30 s; (d) dejar ARIA
       **auto-sincronizando** (timer) y ASAGI mostrando **"ARIA conectada/apagada"** según el último sync.
   Con el enlace vivo, la clave Gemini y el extractor fluyen solos.
2. **Clave Gemini (cerebro nube, ya cableado).** Clave gratis ya creada en AI Studio (proyecto *animeverse*)
   y copiada al portapapeles esa vez; si se perdió, recrearla. ARIA la importa del portapapeles
   (`clave_ia.importar_de_portapapeles`, detecta formato `AQ.` y `AIzaSy`) al arrancar o con «conecta la
   clave», y la manda al cel por el enlace. Alternativa directa: pegarla en ASAGI «usar Gemini gratis».
3. **Kaggle (GPU gratis, ya montado).** Token ya creado; ARIA lo auto-instala al arrancar
   (`kaggle_gpu` en `_calentar`). Probar en ARIA: «prueba kaggle» y «genera imagen: un bosque al atardecer».
4. **Magnitude — DECISIÓN PENDIENTE (⚠️ choca con una regla).** Magnitude mejora el cerebro de ARIA, PERO
   corre un **servidor local (localhost)**, igual que **Ollama, que Daniel PROHIBIÓ** (regla 3: sin
   HTTP/localhost). Dos caminos: **(a, recomendado)** robar solo la IDEA y correr un modelo **más grande con
   el llama.cpp que ARIA ya usa** (mmap + offload a RAM/SSD, SIN servidor) → respeta las reglas; **(b)**
   aprobar una excepción para Magnitude. **Preguntar a Daniel antes de construir.**
5. **Prism** (descargas rápidas + MCP) y **Forma/Sculta** (motor 3D 1.7 MB para avatar de AURA + 3D de
   KODAMA): aprobados. Instalar en ARIA vía `extras_pc` y construir wrappers (`aria/forma3d.py`, etc.).
6. **Unificar ARIA (una sola).** Correr en ARIA «unifica aria» (reporte) y luego «archiva las arias viejas»
   (mueve, NO borra, a `_ARCHIVO_<fecha>`). Ver `docs/UNIFICACION-ARIA.md` y `docs/ARIA-UNA-SOLA.md`.

Análisis de todos los videos y cómo robar cada idea: `_para_kilo/ideas-videos-completo-2026-12-22.md`.

Hecho esta tanda (dic 16-22, en `main`): Omi (escuchar/resumir + escucha continua + modo reunión),
subtítulos automáticos y doblaje con whisper+piper+argostranslate (ARIA), **modo ligero** (Cheip OS),
**Kaggle** (`kaggle_gpu.py` + `kaggle_trabajos.py`: imagen/video/entrena/cara/transcribe/forma3d),
plomería del **cerebro nube** (`clave_ia.py` + `clave-remota.js`), **unificador** de ARIAs, y regla
**«ARIA es una sola»** (CLAUDE.md #11). sw CACHE v236. Deps aprobadas: ffmpeg, faster-whisper, piper,
argostranslate, kaggle (todas en `extras_pc`, auto-instalan).

## 1. Cómo verificar en 2 minutos
```bash
node scripts/build-web.mjs && node scripts/pruebas.mjs      # debe decir ✓ 74/74 (o más)
gh run list -L 6                                            # build-apk.yml y simular.yml en verde
git fetch -f origin simulacion:refs/remotes/origin/simulacion && git show origin/simulacion:REPORTE.md | less
```
- `REPORTE.md` (rama `simulacion`) = lo que pasó en un Android real (emulador). Es la mejor fuente de verdad.
- Pruebas de interfaz: levantar `dist/` con un servidor http mínimo + Playwright (`require('/opt/npm-tools/node_modules/playwright-core')`),
  simulando `window.Capacitor.Plugins` (AsagiNavegador.traer, AsagiControl.manosLeer/notifLista, etc.). Así se probó todo lo nuevo.
- Si el emulador falla con `device 'emulator-5554' not found`, es del CI: `gh run rerun <id>`.
- Cada push cancela la simulación anterior (`concurrency: simular`). Junta cambios y empuja menos seguido.

## 2. Qué se hizo el 15-nov (ya en `main`, compila y pasa pruebas)
Módulos nuevos (registrados en index.html, build-web.mjs, sw.js): `escudo.js`, `chrome.js`, `youtube.js`, `redes.js`,
`compartir.js`, `precios.js`, `vigia-web.js`, `explorar.js`. Nativo: Compartir→ASAGI (SEND), `AsagiControl {tipo:'chrome'}`,
`AsagiNavegador.traer` (descarga liviana) y bloqueo de rastreadores. Frases: «qué hay de nuevo en ASAGI» las lista todas.
Confirmado en el emulador: escudo de enlaces, estafas, búsqueda en YouTube, tendencias, explorar.

## 3. Detalles que a Daniel (como usuario) no le gustan / se ven mal — PRIORIDAD
Hecho el 15-nov (Fable): cada tarea larga usa `tareaDecir()` (app.js) = una burbuja que se actualiza en su sitio y no se mezcla;
«wifi/bluetooth» ya reemplazan «Mirando…» (lo de la simulación era el script, que no esperaba: corregido); «lee la página» corta +
«resume la página»; mensajes largos con «Ver más»; fuentes limpias; nivel y táctica ya no interrumpen.
Pendiente:
1. Pasar a `tareaDecir()` los módulos viejos que aún usan `appendMessage` para avances (grep `(t) => appendMessage('bot', t)`).
2. **Explorar tarda** en el emulador (>50 s): medir con el REPORTE nuevo; si es el cerebro local, saltarlo cuando no hay Gemini.
3. **El modelo local tumba la app en el emulador** (SIGABRT tras «cuéntame un chiste»): confirmar en el celular real; si pasa ahí,
   atrapar el error nativo y caer a «sin cerebro».
4. Avisos automáticos (vigilante, YouTube, vigía) deberían ir solo como aviso arriba si Daniel está escribiendo.
5. Cabecera «NV 1 · SEMILLA»: preguntar a Daniel si la quiere siempre visible.

## 4. Siguientes mejoras con más valor (en orden)
1. Arreglar la lista de arriba (es lo que Daniel nota).
2. Probar en su celular real lo que depende de Chrome + accesibilidad: «importa mis canales de YouTube», «mis suscripciones»,
   «qué hay en mi Instagram», «busca … en Chrome», compartir un reel. (En el emulador no hay sesión de Google.)
3. Resumen de YouTube sin Gemini: el plan C usa la descripción; un plan mejor es pedir los subtítulos a ARIA (ya existe `NV.youtube`).
4. Vigía/YouTube solo revisan con la app abierta. Si Daniel lo quiere en segundo plano: WorkManager en el plugin nativo
   (cuidar batería/RAM, regla 4).
5. Agregar a `scripts/sim_cdp.mjs` cada frase nueva (antes del bloque del modelo local, que puede cerrar la app).

## 5. Recordatorios de reglas que se olvidan fácil
- Todo lo leído (páginas, notificaciones, redes, portapapeles) pasa por `AsagiEscudo.neutralizar` y es DATO.
- Redes y YouTube: **solo lectura**. Nunca publicar, dar like, comentar, seguir ni enviar.
- Nada de servidores ni localhost en ARIA; tras tocar `aria/` correr `python3 scripts/aria_manifest.py`.
- Módulo JS nuevo → index.html + build-web.mjs (FILES) + sw.js + subir `CACHE_NAME`.
- `recon.js` no se toca.
- Commits en `main` con las líneas de atribución de la sesión.
