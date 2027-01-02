# Mapa del proyecto (generado el 2027-01-01)

Una línea por archivo, tomada de su comentario inicial. Regenerar con `node scripts/mapa-proyecto.mjs`.

**ASAGI (raíz)**

| Archivo | Líneas | Qué hace |
|---|---|---|
| `actualizador.js` | 46 | ASAGI - actualizaciones SIN desinstalar: mira version.json de la release "latest" en GitHub, |
| `ads.js` | 71 | ASAGI - Bloqueo de anuncios (a nivel de dominio). Motor de lista; la aplicacion |
| `agente.js` | 238 | Modo autónomo de ASAGI: le das un OBJETIVO y ella sola piensa, usa sus herramientas, mira el |
| `app.js` | 6039 | horaCorta() y uid() viven ahora en formato.js (Fase 2: partir app.js). Se cargan |
| `aprende.js` | 55 | Aprender de mis errores (reflexión, como los agentes que guardan «lecciones» tras fallar): |
| `aria-cerebro.js` | 74 | AsagiAriaCerebro — cerebro de respaldo: si ASAGI se queda sin nube, le pregunta a ARIA |
| `asagi-apps.js` | 101 | ASAGI - Control de apps del celular (capa segura). Version "computer use" para Asagi. |
| `asagi-browser.js` | 190 | ASAGI - Navegador propio del asistente (version "BrowOS" para Asagi). |
| `avatar.js` | 289 | ASAGI - Avatar fusionado de 3 personajes: |
| `bandeja.js` | 157 | ASAGI - Bandeja: segundo cerebro local (idea vista: INGEST + "no encaja" + ATENCION). |
| `bots.js` | 281 | ASAGI - Grok bots: despliega varios bots especializados para ayudarte en cualquier |
| `brain-router.js` | 212 | Clasifica la dificultad del prompt para elegir backend. |
| `buscar-mis-cosas.js` | 75 | «Busca en mis cosas» (idea de Khoj: un asistente que busca en TUS datos, no en internet). |
| `calculos.js` | 115 | Cálculos de todos los días, sin internet ni cerebro (ideas de Dicio y Leon, asistentes libres): |
| `celular.js` | 132 | ASAGI - Acceso a TODO el celular vía Termux:API (sin dependencias nuevas). Lee/actúa sobre el |
| `centro.js` | 110 | Centro de control (idea robada del reel de iControl): arriba de Ajustes, todo a un toque. |
| `chrome.js` | 104 | Chrome como herramienta de ASAGI: abre una página en el Chrome de Daniel (con SUS sesiones: YouTube, Instagram…), |
| `citas.js` | 158 | ASAGI - Citas. Dos modos: |
| `clave-remota.js` | 66 | ASAGI - Recibe la clave de IA que ARIA manda por el enlace cifrado (tipo "clave_ia") y la guarda, |
| `compartir.js` | 106 | «Compartir con ASAGI» (como el panel de IA de los navegadores Comet/Atlas, pero desde cualquier app): |
| `compras.js` | 119 | Lista de compras sin internet ni cerebro (idea de philip211/home-assistant-AI-APK: compras por voz). |
| `compresor.js` | 90 | ASAGI - Compresor de prompt (idea de LLM Lingua, del video de los 10 repos). |
| `conectores.js` | 61 | ASAGI — catálogo de conectores (espejo del hub de ARIA aria/conectores.py). |
| `conexiones.js` | 95 | ASAGI - Hub de conexiones (idea del dashboard del JARVIS del video: un panel con lo que está |
| `config-enlace.js` | 8 | config-enlace.js — se GENERA en el build del APK desde GitHub Secrets |
| `conocimiento.js` | 103 | ASAGI - Ingestor de conocimiento: convierte lo que ASAGI "ve" (transcripciones de |
| `constructor.js` | 42 | ASAGI - Constructor: "construye cualquier cosa". Toma un objetivo en palabras, le pide al cerebro |
| `conversacion.js` | 143 | Modo conversación a manos libres (como el modo voz de ChatGPT / Open WebUI): |
| `creador.js` | 174 | Taller de ASAGI en el celular: ella CREA cosas nuevas para ti y quedan guardadas para abrirlas cuando quieras. |
| `defensa.js` | 91 | ASAGI - Defensa: auditor de seguridad de TU propio celular (defensivo y honesto). |
| `diagrama.js` | 93 | ASAGI - Diagramas estilo terminal (idea de diagram-design: dibujar diagramas propios, sin |
| `dictado.js` | 134 | ASAGI - Dictado por voz (idea del artifact: Coucou/Wispr Flow como alternativa |
| `dinero.js` | 134 | ASAGI - Dinero: conecta las automatizaciones con las apps del celular para AYUDARTE a ganar |
| `discord.js` | 202 | ASAGI - Discord: ASAGI conversa en un canal (y puede hablar con ARIA, que ya |
| `diseno.js` | 79 | ASAGI - Modo Diseño (idea del JARVIS de Gemini Live: pregunta UNA cosa a la vez, propone |
| `dispositivos.js` | 109 | ASAGI - Mapa de dispositivos de confianza (nombres de audífonos/altavoces |
| `editor.js` | 224 | Editor de imágenes propio de ASAGI (sin librerías; todo en el celular, nada se sube): |
| `efectos.js` | 129 | Efectos «sakuga» (idea de sakuga-vfx: controles que se mueven como anime), hechos a mano y sin librerías: |
| `emergencia.js` | 98 | Emergencias y primeros auxilios SIN internet ni cerebro (idea de SLM-medical: asistente de primeros auxilios offline-first). |
| `enfoque.js` | 56 | AsagiEnfoque — "Estudia conmigo" / Focus Timer (idea robada de NariYume: Study With Me). |
| `enjambre.js` | 91 | ASAGI - Enjambre: motor de coreografía de la sala de control. Hace que los bots |
| `enlace-adb.js` | 190 | ASAGI - Enlace con ARIA por cable USB (adb-carpeta). |
| `enlace-lan.js` | 189 | ASAGI <-> ARIA directo por WiFi (red local) y Bluetooth. Sin internet, sin tokens, sin servidor externo. |
| `enlace-qr.js` | 100 | ASAGI - Emparejar con ARIA por QR (respaldo del emparejamiento automático por WiFi). |
| `enlace.js` | 401 | ASAGI <-> ARIA: enlace propio, sin servidores. |
| `entrevista.js` | 122 | Capa 1 del «mapa de mi Jarvis»: que ASAGI te CONOZCA. Te entrevista como a un empleado nuevo, una pregunta a la vez, |
| `equipo.js` | 75 | ASAGI - Mesa de expertos (enjambre con roles): varios "expertos" deliberan una tarea. |
| `escucha-continua.js` | 63 | ASAGI - Escucha continua / modo reunión (idea de Omi): escucha TODO por el micrófono, |
| `escucha-resumen.js` | 128 | ASAGI - Escuchar y resumir (idea de Omi, la IA de vestir que escucha y resume el día). |
| `escucha.js` | 70 | ASAGI - "Hey ASAGI": modo escucha opcional. Usa el reconocimiento de voz del navegador (el mismo |
| `escudo.js` | 157 | Escudo de navegación de ASAGI: revisa un enlace ANTES de abrirlo y limpia lo que una página intenta ordenarle. |
| `estudia.js` | 88 | ASAGI - Aprender sobre cualquier tema, desde el celular (sin la PC): |
| `explorar.js` | 94 | Modo explorador: «explora agujeros negros» · «todo sobre la selección peruana» · «explórame inteligencia artificial» |
| `feed.js` | 127 | ASAGI - Feed de IA: un muro vivo donde ASAGI "publica" sola a lo largo del día (saludo, |
| `flujos.js` | 146 | ASAGI - Constructor de flujos (idea del JARVIS del video: encadenar pasos en un flujo, |
| `formato.js` | 31 | ASAGI — helpers de formato (extraídos de app.js, Fase 2 reestructura, 1-ene-2027). |
| `formulario.js` | 70 | ASAGI - Salida estructurada ("Forms", idea de Mirage del video de visión, pero sobre texto). |
| `foto-ia.js` | 110 | ASAGI - Criterio de foto: la "conciencia" de ASAGI sobre cómo se ve una buena foto. |
| `gemini-guia.js` | 79 | Guía «Usar Gemini gratis»: en 3 toques ASAGI queda con cerebro en la nube. |
| `gestures.js` | 59 | ASAGI - Gestos: deslizar para cambiar de pestana (y arriba en el Launcher = buscar). |
| `google-login.js` | 99 | ASAGI - Login con Google + lectura de ganancias de AdSense (solo lectura). |
| `google.js` | 97 | Google login para ASAGI: abre la página de Google en el navegador del celular/PC y detecta si hace falta iniciar sesión. |
| `habilidades.js` | 68 | Habilidades que Daniel le enseña a ASAGI (macros de comandos que ya existen). |
| `herramientas-web.js` | 165 | ASAGI - Caja de herramientas web (del video de "15 webs útiles"): ASAGI las usa SOLO. |
| `herramientas.js` | 307 | ASAGI - Herramientas del telefono: WiFi, Bluetooth, Termux y Nix. |
| `iniciativa.js` | 107 | Iniciativa propia y creatividad: |
| `instintos.js` | 174 | Instintos (robado de ECC «continuous-learning-v2» y adaptado a una asistente personal): |
| `intenciones-registro.js` | 303 | Registro central de todas las intenciones de ASAGI. |
| `intenciones.js` | 28 | Registro de intenciones para ASAGI: cada módulo registra su parsear/ejecutar y el núcleo los prueba en orden. |
| `interprete.js` | 66 | ASAGI - Intérprete (idea del video de Deep Agents/LangChain): un mini entorno donde se ejecuta |
| `juegos.js` | 100 | AsagiJuegos — juegos de conversación (idea robada de NariYume: Two Truths & a Lie, |
| `kilo-celular.js` | 56 | AsagiKilo — comando «kilo: …» desde el celular. Daniel le deja una tarea a Kilo (su |
| `kodama.js` | 797 | KODAMA — idle-RPG de mundo abierto COMPARTIDO entre ARIA y ASAGI. |
| `launcher.js` | 116 | ASAGI - Launcher (lanzadera): reloj + rejilla de apps buscable. La lista de apps y |
| `lottie-anim.js` | 59 | AsagiLottie — reproductor de animaciones Lottie (After Effects) en ASAGI. |
| `manos.js` | 238 | ASAGI - Modo manos: ASAGI usa las otras apps del celular por ti (Accesibilidad). |
| `mapa_mundo.js` | 355 | ASAGI - Mapa mundo procedimental. Espejo JS de mapa_mundo.py de ARIA. |
| `memoria-ia.js` | 71 | Memoria inteligente (idea de Mem0, "Building Production-Ready AI Agents with Scalable Long-Term Memory"): |
| `memoria-panel.js` | 99 | ASAGI - "Lo que ASAGI sabe de ti": ver, editar y borrar la memoria. Control total y nada |
| `memoria-sync.js` | 66 | AURA - Memoria compartida ASAGI<->ARIA (Capa 2). Núcleo de sincronización: cada lado tiene |
| `memoria.js` | 176 | ASAGI - Memoria local (grafo de conocimiento ligero). Port de conocimiento.py de ARIA. |
| `menu.js` | 109 | Menú de la semana sin internet ni cerebro (idea del planificador de comidas de Yuvomi, github.com/ulsklyc/yuvomi): |
| `modelo-grande.js` | 68 | ASAGI - Modelo grande opcional (1.5B): mejor cerebro offline cuando hay espacio. Lo baja por |
| `modo-ligero.js` | 66 | ASAGI - Modo ligero / ahorro (idea de Cheip OS: Linux en móviles de 1 GB). Para el HONOR X6d de |
| `monitor.js` | 74 | ASAGI - Monitor de servicios (idea de Uptime Kuma, sin servidor). Vigila si tus |
| `mundo.js` | 242 | ASAGI - El Mundo: mapa-juego estilo JUJUTSU KAISEN + POKÉMON (diseño base de Kilo), pero CABLEADO: |
| `musica.js` | 219 | Reproductor de música de ASAGI (las canciones guardadas en el celular). |
| `navegador-lector.js` | 171 | Lector de páginas para el navegador de ASAGI y ARIA (el MISMO script corre en el WebView oculto |
| `navegador.js` | 175 | Navegador de ASAGI: usa el WebView oculto nativo (plugin AsagiNavegador) + navegador-lector.js. |
| `niveles.js` | 114 | ASAGI - Niveles de aprendizaje. Mismo principio que la evolución de ARIA (modos.py): |
| `notas-rag.js` | 102 | ASAGI - «Pregúntale a mis notas» (RAG local): busca en TUS cosas (memoria, pendientes, compras, |
| `noticias.js` | 77 | ASAGI - Noticias (la "Vigia"). Port de noticias.py de ARIA: junta titulares del dia |
| `notificaciones.js` | 111 | Notificaciones y gastos (ideas de Dicio y PennyWise, hechas a la medida de Perú). |
| `notificar.js` | 93 | ASAGI - Notificaciones nativas de los pendientes con hora. Para que el aviso |
| `ojos.js` | 194 | Ojos de ASAGI (idea de «Rose, highlight the pumpkin» y de TaxHacker): le muestras algo con la cámara y ella lo entiende. |
| `openverse.js` | 87 | Openverse (api.openverse.org): imágenes y sonidos de uso libre, sin key. |
| `osint.js` | 22 | ASAGI - OSINT: investigacion de fuentes abiertas desde el celular. |
| `palette.js` | 143 | ASAGI - Command palette (estilo VengenceUI): busca apps Y comandos con fuzzy match. |
| `panel-enlace.js` | 54 | AsagiPanelEnlace — «estado del enlace» / «cola de kilo»: muestra si hay enlace con ARIA, |
| `pantalla.js` | 40 | ASAGI - "Ver la pantalla" (como JARVIS): toma una captura del celular con el plugin nativo |
| `pendientes.js` | 269 | ASAGI - Pendientes: recordatorios/tareas locales (idea del artifact: OpenProject/ |
| `persona.js` | 73 | AsagiPersona — la "persona viva" de ASAGI. Idea robada de NariYume (compañera con |
| `personajes.js` | 155 | ASAGI - Aprender de personajes (carpeta personajes/): cómo piensan, sus tácticas y cómo trabajan. |
| `personalidad.js` | 79 | ASAGI - Personalidad (quien es Asagi). ORIGINAL e inspirada en rasgos, no copia de |
| `piensa.js` | 175 | ASAGI - Razonamiento mejorado. Antes de que cualquier cerebro (Gemini, Atria, Mistral, |
| `piloto.js` | 88 | ASAGI - Piloto automático (idea del reel "Override Autopilot", pero local y tuyo). |
| `precios.js` | 79 | Comparar precios en tiendas del Perú (idea de los navegadores con IA que comparan productos entre pestañas): |
| `progreso.js` | 163 | Burbujas de progreso por tarea asíncrona con ID único. |
| `racha.js` | 44 | AsagiRacha — álbum de racha + estadísticas (idea robada de NariYume: scrapbook de flores |
| `radio.js` | 99 | --- SomaFM radio: 30+ canales sin anuncios, streams MP3 publicos sin key --- |
| `razonamiento.js` | 82 | ASAGI - Razonamiento (robado de ARIA: planificador coarse-to-fine + certeza no-inventar). |
| `rea.js` | 96 | ASAGI - REA (Reverse Engineer Anything). Port de investigacion.py de ARIA. |
| `recetas.js` | 113 | Recetas: convierte cualquier página en un «dato que puedes pedir» (idea de site2cli / browser-to-api: una web → una API), |
| `recon.js` | 57 | ASAGI - Recon pasivo de dominios (idea OSINT, defensivo). Consulta DNS por |
| `recuerdo.js` | 62 | AsagiRecuerdo — "traer de vuelta" charlas viejas (idea robada de NariYume: la memoria |
| `redes.js` | 100 | Redes sociales en ASAGI (Instagram, TikTok, Facebook, X, WhatsApp, Reddit), SOLO LECTURA y sin contraseñas: |
| `reel.js` | 51 | AURA - Fábrica de contenido: convierte un tema en un PLAN de reel (guion + tomas + voz + CTA) |
| `reintento.js` | 79 | ASAGI - Reintento inteligente (idea del JARVIS del video: si un paso falla, ve el MOTIVO |
| `repartidor.js` | 57 | AURA - Repartidor de tareas (Capa 1: coordinación de agentes). Dado un objetivo en palabras, |
| `respaldo.js` | 78 | ASAGI - Respaldo: junta TODO lo que ASAGI guarda en este celular (memoria, pendientes, notas, |
| `resumen-dia.js` | 104 | «Resumen del día» sin internet ni cerebro: lo que importa hoy en un solo mensaje. |
| `retro.js` | 99 | ASAGI - taller retro (ideas de ascii-magic.com). Motor PURO y testeable. |
| `rollercoin.js` | 43 | RollerCoin en ASAGI: solo lectura vía ARIA (que usa tu sesión de Google en la PC). |
| `rutinas.js` | 76 | Rutinas que ASAGI descubre sola (idea de Voyager: el agente arma sus propias habilidades con lo que se repite). |
| `sin-cerebro.js` | 304 | ASAGI sin cerebro: lo que resuelve SOLA, sin modelo, sin key y sin ARIA. |
| `skills-carpeta.js` | 55 | ASAGI - Skills desde carpeta (el "second brain" de JARVIS): ASAGI lee archivos de |
| `sobre-mi.js` | 93 | «Lo que sé de ti»: ASAGI recuerda datos tuyos y los usa (sin internet ni cerebro). |
| `sw.js` | 193 | Solo la propia app (mismo origen) pasa por la cache. Todo lo externo |
| `sync-memoria.js` | 143 | ASAGI - Sync de memoria selectiva (lado Asagi). Espejo JS de sync_memoria.py de ARIA. |
| `termux-saber.js` | 111 | ASAGI - "Manual" de Termux + Nix: qué puede hacer ASAGI en el celular y con qué |
| `test_mundo.js` | 36 | Pruebas del espejo Mundo de ASAGI (mundo.js): helpers PUROS, sin Android ni DOM. |
| `tipeo.js` | 103 | Juego de tipeo «Defensa» (idea de Typing Attack, con la paleta de ASAGI): caen palabras, las escribes y la torreta las |
| `traspaso.js` | 66 | Traspaso celular ↔ PC (robado de la «memoria unificada» de ECC: pasar el trabajo de un agente a otro con su contexto). |
| `tutor-idiomas.js` | 66 | ASAGI - Tutor de idiomas (idea de la guía "Claude Language Tutor"): ASAGI te enseña cualquier |
| `ui-adapt.js` | 261 | ASAGI - UI adaptativa v3: wallpaper photo -> UI style. |
| `ui-fx.js` | 75 | ASAGI - micro-interacciones "caras" (ideas de Uiverse / Animate UI / Vengeance / |
| `uso.js` | 107 | ASAGI - Panel de uso (idea del dashboard del JARVIS del video): conversaciones, mensajes, |
| `utiles.js` | 232 | Lo cotidiano que una persona le pide a su asistente y que NO necesita cerebro (antes caía en |
| `utilidad.js` | 42 | AURA - Señal de utilidad de la proactividad (Capa 5). Que AURA sepa si lo que propone sola |
| `video-memoria.js` | 73 | Memoria de videos: guarda el contenido (transcripción, título, URL) de videos que ARIA vio en la PC. |
| `vigia-web.js` | 136 | Vigía de páginas (como Visualping/Distill, pero dentro de ASAGI y sin servidores): |
| `vinculo.js` | 67 | ASAGI/ARIA - Vínculo: confianza que crece con el tiempo de uso (el "slow burn" |
| `vista-previa.js` | 70 | ASAGI - Vista previa de acciones (idea del JARVIS del video: antes de dar algo por hecho, |
| `vistas.js` | 119 | ASAGI - Vistas: buscar en tu bandeja y tu memoria con filtros, y guardar esas búsquedas. |
| `voz-id.js` | 46 | AURA - Voice ID: que AURA solo obedezca comandos de voz que empiecen con la frase de Daniel |
| `voz.js` | 221 | ASAGI - Voz + Sigilo. Asagi habla por TTS, pero con DISCRECION: |
| `wallpaper.js` | 786 | ASAGI - Wallpaper animado (v3): PERSONALIZABLE. |
| `wiki.js` | 71 | Wikipedia en español SIN internet, guardada en la tarjeta SD (la arma ARIA en la PC y ASAGI se la trae por WiFi). |
| `workmanager.js` | 49 | WorkManager nativo (Java plugin) para ASAGI: vigía/YouTube/Musa en background |
| `youtube.js` | 290 | YouTube en ASAGI (sin claves de YouTube ni contraseñas): |

**ARIA (`aria/`)**

| Archivo | Líneas | Qué hace |
|---|---|---|
| `aria/ambiente.py` | 80 | ARIA - Sonido ambiente (idea de A Soft Murmur): toca de VERDAD un fondo para concentrarte |
| `aria/app_automator.py` | 193 | Automatizacion de apps de escritorio para ARIA (Windows, ctypes). Sin servidores. |
| `aria/aria_actualizador.py` | 140 | ARIA - Se actualiza sola desde GitHub (sin que nadie copie archivos). |
| `aria/aria_browser.py` | 144 | ARIA - Navegador propio (perfil dedicado de Chromium). |
| `aria/aria_main.py` | 98 | ARIA — punto de entrada único (una sola app). |
| `aria/aria_mcp.py` | 147 | ARIA como servidor MCP por stdio (para Kilo, Claude Desktop o cualquier agente con MCP). |
| `aria/aria_va_core.py` | 3805 | ARIA Virtual Assistant — Núcleo 100% local, un solo proceso. |
| `aria/arranque_pc.py` | 174 | ARIA - Que al prender la PC (y al buscar «ARIA» en Inicio) se abra la ARIA de verdad. |
| `aria/aura_mem.py` | 87 | ARIA - Memoria compartida AURA en la PC: guarda el almacén común (data/aura_mem.json) y lo |
| `aria/bitacora.py` | 116 | Bitacora de ARIA: lo que aprendio/hizo cada dia, para que ASAGI lo lea en la manana. |
| `aria/bots_agenda.py` | 514 | ARIA - Bots que HACEN cosas (agenda + equipo). Convive con bot_factory.py (bots-proceso de Kilo). |
| `aria/brain_engine.py` | 112 | ARIA brain engine: LLM local dentro del proceso (llama.cpp). |
| `aria/claude_pc.py` | 141 | ARIA - Pedirle trabajos a Claude Code (el agente de programación) cuando algo le queda grande. |
| `aria/clave_ia.py` | 161 | ARIA - Manda la clave de IA (Gemini) al celular por el enlace cifrado, para que ASAGI tenga |
| `aria/componentes.py` | 122 | ARIA - «componentes»: todo lo que ARIA tiene cargado, a la vista (idea Linux From Scratch: |
| `aria/conectores.py` | 170 | ARIA — sistema cableado: catálogo único de conectores y enrutado por capacidad. |
| `aria/conexiones_aria.py` | 95 | ARIA - Hub de conexiones (equivalente al de ASAGI; idea del dashboard del JARVIS del video): |
| `aria/cookies_pc.py` | 222 | ARIA - Usar las sesiones de TU Chrome (Daniel, 18-nov-2026): que ARIA entre a las páginas ya conectada, |
| `aria/correo.py` | 461 | ARIA - Tu Gmail: lo revisa, resume, saca pendientes y aprende (contactos, temas, tu estilo). |
| `aria/descargar_cerebro.py` | 95 | ARIA - Mejor cerebro local, en UN comando. Descarga un modelo GGUF mejor a la carpeta |
| `aria/descargar_modelo.py` | 114 | ARIA — descarga automática del modelo local (GGUF) para el cerebro offline. |
| `aria/desktop_ui.py` | 3687 | ARIA Desktop UI - PyQt5 window with orb visual, chat, and IPC client. |
| `aria/dictado_pc.py` | 245 | ARIA - Dictado en cualquier programa (idea de OpenWhispr), sin internet. |
| `aria/editor_video.py` | 623 | ARIA - Editor de video propio (usa ffmpeg; aprobado por Daniel el 16-nov-2026). Todo en la PC, nada se sube. |
| `aria/enlace.py` | 473 | ARIA <-> ASAGI: enlace propio, sin servidores ni puertos (regla v2). |
| `aria/enlace_qr.py` | 88 | ARIA - Muestra el QR de enlace para que ASAGI se empareje escaneandolo. |
| `aria/ensenar.py` | 170 | ARIA - Modo enseñar: le muestras una tarea UNA vez y queda guardada como rutina. |
| `aria/equipo.py` | 119 | ARIA - Mesa de expertos (enjambre con roles), versión por RONDAS reales (lo pesado lo hace la PC): |
| `aria/escritorio_pc.py` | 321 | ARIA - Escritorio propio: launcher de apps + archivos + ventanas (un «sistema operativo» chico encima de Windows). |
| `aria/escucha_continua.py` | 89 | ARIA - Escucha continua / modo reunión (idea de Omi). Graba el micrófono con MCI (lo que trae |
| `aria/escucha_resumen.py` | 125 | ARIA - Escuchar y resumir (idea de Omi). Port del escucha-resumen.js de ASAGI. |
| `aria/extras_pc.py` | 134 | ARIA - Instala sola los extras de voz (sin que Daniel haga nada a mano). |
| `aria/fabrica_agentes.py` | 182 | Política de supervisión para la "fábrica de agentes" de AURA. |
| `aria/flujos_aria.py` | 208 | ARIA - Constructor de flujos (equivalente al de ASAGI; idea del JARVIS del video): encadena |
| `aria/fondo_foto.py` | 174 | ARIA - Tu fondo de pantalla, trabajado por ARIA para que se vea bien con su interfaz. |
| `aria/google_link.py` | 270 | Vinculación de cuenta Google para ASAGI (por servicio). |
| `aria/habilidades_pc.py` | 104 | ARIA - Habilidades que Daniel le enseña (cadenas de comandos), igual que en ASAGI. |
| `aria/herramientas_web.py` | 223 | ARIA - Caja de herramientas web (equivalente a la de ASAGI; del video de "15 webs útiles"): |
| `aria/informe.py` | 192 | ARIA - Informes con fuentes citadas (tarea larga en segundo plano). |
| `aria/interprete_aria.py` | 80 | ARIA - Intérprete (idea del video de Deep Agents/LangChain). |
| `aria/kaggle_gpu.py` | 160 | ARIA - GPU gratis de Kaggle (2x T4, ~30 h/semana). NO es un cerebro 24/7: es un OBRERO para |
| `aria/kaggle_trabajos.py` | 182 | ARIA - Trabajos listos para la GPU gratis de Kaggle (usa kaggle_gpu.py para lanzarlos). |
| `aria/kilo_pc.py` | 237 | ARIA -> Kilo: le deja a Kilo Code (dentro de VS Code) un prompt con lo que debe hacer. |
| `aria/kodama.py` | 665 | KODAMA — motor del idle-RPG de mundo abierto, lado ARIA (PC). |
| `aria/lan.py` | 474 | ARIA <-> ASAGI por WiFi (LAN) y Bluetooth, sin internet ni tokens. |
| `aria/limpieza_pc.py` | 84 | ARIA - Limpieza de lo viejo (Daniel, 17-nov-2026: «revisa las cosas viejas y bórralas para que no estorben»). |
| `aria/manos_pc.py` | 491 | ARIA - Manos en la PC: usa las apps de Windows leyendo su ÁRBOL DE ACCESIBILIDAD |
| `aria/mapa.py` | 140 | ARIA - Mapa de un tema: línea de tiempo + red de relaciones, en una página que se abre sola. |
| `aria/marioneta.py` | 190 | Animador de marionetas 2D por CPU — contenido de AnimeVerse sin GPU ni créditos. |
| `aria/memoria_sync.py` | 90 | AURA - Memoria compartida ASAGI<->ARIA (Capa 2). Núcleo de sincronización SIN servidor: |
| `aria/mundo_aria.py` | 141 | ARIA - El Mundo: mapa-juego de ARIA (equivalente al de ASAGI) en PyQt NATIVO. |
| `aria/musa.py` | 593 | ARIA - Musa: aprende de las redes (con TU sesión de Google) y llena un cuaderno de ideas. |
| `aria/navegador_aria.py` | 427 | ARIA - Su propio navegador (solo para ella). Chromium vía Playwright con un perfil propio |
| `aria/notas_rag.py` | 123 | ARIA - «Pregúntale a mis notas» (RAG local): busca en lo que ARIA sabe/estudió (musa, bitácora, |
| `aria/nube_gateway.py` | 87 | ARIA — cliente del Vercel AI Gateway (OpenAI-compatible). UNA clave → Gemini Flash y más. |
| `aria/openverse_pc.py` | 90 | ARIA - Openverse (api.openverse.org): imágenes y sonidos de uso libre, sin key. |
| `aria/ordenar_pc.py` | 173 | ARIA - Ordenar la carpeta AURA (Daniel, 18-nov-2026: «unificar todo en uno solo, que no esté desordenado»). |
| `aria/orquestador.py` | 116 | Orquestador de ARIA (parte BENIGNA de la idea de REA): un agente que coordina las herramientas |
| `aria/paypal_oauth.py` | 221 | OAuth 2.0 de PayPal para ASAGI. |
| `aria/permisos.py` | 207 | Motor de permisos de ASAGI. |
| `aria/personajes.py` | 266 | ARIA - Aprender de personajes (carpeta personajes/): sus tácticas y cómo trabajan. |
| `aria/publicar_web.py` | 112 | ARIA - Publicar una web del taller en internet (GitHub Pages de tu cuenta), solo si lo confirmas. |
| `aria/radio.py` | 213 | Radio de ARIA: estaciones sin anuncios de SomaFM (streams públicos, sin claves). |
| `aria/radio_garden.py` | 97 | ARIA - Radio del mundo (Radio Garden): toca de VERDAD una emisora local de cualquier ciudad del |
| `aria/recuerdos.py` | 143 | ARIA - Memoria como ciclo: después de cada mensaje decide QUÉ vale la pena recordar. |
| `aria/reintentar.py` | 96 | ARIA - Reintento inteligente (idea del JARVIS del video: si un paso falla, ve el MOTIVO y |
| `aria/rollercoin_google.py` | 223 | ARIA - RollerCoin con «Log in With Google»: ARIA nunca ve ni guarda contraseñas. |
| `aria/sesiones.py` | 125 | ARIA - Sesiones: «conecta <sitio>» una vez y ARIA entra a ese sitio ya logueada cuando navega por ti. |
| `aria/slop_guard.py` | 52 | Guard anti-slop (basado en el video "Al fin se resolucion el problema #1 de Claude (slop IA)"). |
| `aria/taller_web.py` | 347 | ARIA - Taller web: «crea una web de pollería en Breña» -> sitio de una página, listo para abrir. |
| `aria/traductor.py` | 56 | ARIA - Traductor offline (argostranslate), aprobado por Daniel el 16-dic-2026. |
| `aria/tutor_idiomas.py` | 87 | ARIA - Tutor de idiomas (idea de la guía "Claude Language Tutor"): ARIA te enseña cualquier |
| `aria/ui/escritorio_ui.py` | 301 | Pestañas del escritorio de ARIA: Apps (launcher), Archivos y Ventanas. Usa escritorio.py (la lógica). |
| `aria/ui/isla.py` | 105 | ARIA - Isla (idea de «Dynamic Island for Windows»): pastilla arriba al centro de la pantalla, siempre encima. |
| `aria/ui/mascota.py` | 194 | ARIA - Mascota de escritorio: su rostro flotando sobre el escritorio, sin ventana. |
| `aria/ui/rostro_aria.py` | 241 | ARIA - Rostro (cuerpo 'rostro'): cara original de ARIA en QPainter, sin dependencias. |
| `aria/ui_shell.py` | 3253 | ARIA - Shell cyberpunk-Linux estilo 'rice' (Hyprland-like). |
| `aria/unificador.py` | 87 | ARIA - Unificador: deja UNA sola ARIA y archiva (no borra) las versiones viejas. |
| `aria/uso_aria.py` | 133 | ARIA - Panel de uso (equivalente al de ASAGI; idea del dashboard del JARVIS del video): |
| `aria/video_explicativo.py` | 171 | ARIA - Video explicativo (idea de beatreel): de un guion de texto arma un video con rótulos |
| `aria/vinculo.py` | 96 | ARIA/ASAGI - Vinculo: confianza que crece con el uso (el "slow burn" de NariYume/Rin), |
| `aria/vista_previa_aria.py` | 45 | ARIA - Vista previa de acciones (idea del JARVIS del video: antes de dar algo por hecho, te |
| `aria/voz_id.py` | 84 | ARIA - Voice ID: ARIA solo obedece comandos de voz que empiecen con la frase de Daniel |
| `aria/voz_local.py` | 287 | ARIA - Voz local con pyttsx3 (SAPI de Windows, offline, sin deps nuevas). |
| `aria/voz_natural.py` | 73 | ARIA - Voz natural con Piper (sin internet, corre en el procesador, sin tarjeta gráfica). |
| `aria/voz_nube.py` | 230 | ARIA - Voz premium por la nube (Vercel AI Gateway), calidad tipo Rin/NariYume. |
| `aria/wiki_pc.py` | 313 | ARIA - Wikipedia en español SIN internet, en la tarjeta SD del celular. |

**Nativo (`capacitor-asagi-brain/.../brain/`)**

| Archivo | Líneas | Qué hace |
|---|---|---|
| `Almacen.java` | 131 | Guarda datos nativos persistentes (preferencias/archivos del plugin). |
| `AsagiAccessibilityService.java` | 272 | Servicio de Accesibilidad: lee la pantalla de otras apps (manosLeer) y toca/escribe (modo manos). |
| `AsagiBrainPlugin.java` | 811 | Cerebro local (modelo en el celular): carga, genera texto en streaming. |
| `AsagiControlPlugin.java` | 1505 | Control del teléfono: abrir apps, Chrome, alarmas, linterna, notificaciones, LAN/Bluetooth con ARIA, Termux. |
| `AsagiHablarPlugin.java` | 89 | Voz (TTS nativo). |
| `AsagiMusicaPlugin.java` | 190 | Música local: lista y control. |
| `AsagiMusicaService.java` | 272 | Servicio en primer plano para reproducir música. |
| `AsagiNavegadorPlugin.java` | 232 | Navegador oculto (WebView) + traer() descarga liviana + bloqueo de rastreadores. |
| `AsagiNotificaciones.java` | 97 | Lee notificaciones de otras apps (permiso de notificaciones) para redes/gastos/escudo. |
| `AsagiOirPlugin.java` | 120 | Micrófono / reconocimiento de voz nativo. |
| `BrainDownloadActivity.java` | 393 | Pantalla de descarga del modelo local. |
| `BridgeEventReceiver.java` | 15 | Recibe eventos del sistema para el puente JS. |
| `DownloadProgressReceiver.java` | 41 | Progreso de descarga del modelo. |
| `ModelDownloader.java` | 151 | Descarga el modelo local (GGUF). |
| `TermuxResultReceiver.java` | 33 | Recibe la salida que Termux devuelve por el PendingIntent de RUN_COMMAND. |
