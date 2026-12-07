# Simulacion ASAGI (2026-12-07 04:54:47 UTC)
Dispositivo: sdk_gphone64_x86_64 / Android 15
## Instalacion
Success
- versionName=1.0
## Arranque
- captura: capturas/01_arranque_4s.png
- captura: capturas/02_inicio.png
- PID: 2701
## Recorrido
## Recorrido como persona
- Reloj de la casa: «4:54a. m.» → 12 h ✓
- Márgenes: el reloj empieza a 88px del borde de la app; el texto de abajo termina a 21px del final (la app ya no pasa por debajo de la barra de estado ni de los botones porque Android le reserva ese espacio).
  - captura: capturas/p01_casa.png
- **Casa** (412×915 css, pantalla launcher) — sin problemas ✓
- Deslizar hacia arriba abre el chat: sí ✓
  - captura: capturas/p02_chat.png
- **Chat** (412×915 css, pantalla assistant) — sin problemas ✓
  - captura: capturas/p06_status.png
- **Estado (deslizar hacia abajo)** (412×915 css, pantalla status) — 5 detalle(s):
    · letra chica 10.6px «Linterna»
    · letra chica 10.6px «WiFi»
    · letra chica 10.6px «Bluetooth»
    · letra chica 10.6px «Datos»
    · letra chica 10.6px «Avión»
  - captura: capturas/p06_pendientes.png
- **Pendientes** (412×915 css, pantalla pendientes) — sin problemas ✓
  - captura: capturas/p06_grok.png
- **Sala de control** (412×915 css, pantalla grok) — sin problemas ✓
- Girar el celular: la app giró (no debería: es la pantalla de inicio)
  - captura: capturas/p07_horizontal.png
- **Casa con el celular girado** (915×412 css, pantalla launcher) — sin problemas ✓
- Teclado: no se abrió; la app mide 915px de alto; barra de escribir termina en 902px → a la vista ✓
  - captura: capturas/p03_teclado.png
- Escribí con el teclado y Enter: Hola, Daniel. Soy ASAGI. Pídeme lo que necesites, o toca «mi día» o «¿qué puedes hacer?».  ⏎ ☀️ Táctica del día · Jane — Lectura en frío La técnica de los "videntes" que Jane dominó e
- Hora del mensaje: «4:55 a. m.» → 12 h ✓
  - captura: capturas/p04_chat_mensajes.png
- **Chat con mensajes** (412×915 css, pantalla assistant) — sin problemas ✓
- Dos veces Atrás: estoy en «null» y la app sigue abierta ✓
  - captura: capturas/p05_atras.png
file:///home/runner/work/ASAGI/ASAGI/scripts/sim_cdp.mjs:17
  throw new Error('no hay WebView depurable');
        ^

Error: no hay WebView depurable
    at conectar (file:///home/runner/work/ASAGI/ASAGI/scripts/sim_cdp.mjs:17:9)
    at async file:///home/runner/work/ASAGI/ASAGI/scripts/sim_cdp.mjs:19:26

Node.js v24.22.3
- (DevTools fallo, ver arriba)
- captura: capturas/08_tras_chat.png
- captura: capturas/09_atras.png
- Sigue viva tras 184s: SI
## Registros
- Errores relevantes: 1 (ver errores.txt)
    12-07 04:54:50.442   552  1011 V SplashScreenExceptionList: SplashScreen checking exception for package com.asagi.app (target sdk:35) -> false
- Lineas de consola JS: 214
- Memoria:            TOTAL PSS:   124520            TOTAL RSS:   277920      TOTAL SWAP (KB):        0
