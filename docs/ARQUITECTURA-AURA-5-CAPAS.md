# AURA como Sistema Operativo de IA — las 5 capas

Comparación con el video «Turn Claude Code Into Your AI Operating System (5 Layers)»
(Facundo Corengia). Mapea cada capa del video a lo que **ASAGI** (celular) y **ARIA** (PC) ya
tienen, y marca honestamente lo que falta. Un "SO de IA" no es una herramienta suelta: es un
sistema con capas que colaboran. AURA ya tiene las 5, pero varias están a medias.

## Capa 1 — Las Manos (agentes que ejecutan)
Agentes que hacen el trabajo real.
- **ASAGI:** `manos.js` (usar apps vía accesibilidad), `agente.js`, `enjambre.js` (varios roles),
  `celular.js` (acceso a todo el teléfono), `herramientas.js` + `termux-saber.js` (Termux/Nix),
  `pantalla.js` (ver la pantalla).
- **ARIA:** orquestador + bots (`bots_agenda.py`), control de escritorio/navegador, `manos_pc`.
- **Falta / a medias:** coordinar varios agentes a la vez de forma fiable; que ASAGI y ARIA se
  repartan tareas automáticamente según quién puede hacerlas.

## Capa 2 — Memoria (y sus límites)
Qué recuerda y qué olvida a propósito.
- **ASAGI:** `memoria.js`, `memoria-ia.js`, `sobre-mi.js`, `bandeja.js` (segundo cerebro),
  `buscar-mis-cosas.js`. Límite real: RAM mínima (celular 4 GB) → lo pesado lo hace ARIA.
- **ARIA:** memoria propia en la PC (sin servidores HTTP).
- **Falta / a medias:** una memoria compartida ASAGI↔ARIA que se sincronice sola por el enlace LAN;
  reglas de olvido claras.

## Capa 3 — El Agente Personal
El asistente que es "tuyo".
- ASAGI y ARIA SON los agentes personales de Daniel. Personalidad fija (`personalidad.js`),
  niveles/grados que crecen con el uso (`niveles.js` + el Mundo).
- **Falta / a medias:** que el agente elija solo el mejor cerebro (local Termux vs nube) según la
  tarea, sin que tengas que pensarlo.

## Capa 4 — El Repo sin contraseñas
Todo versionado, nada de secretos en el código.
- Regla fija de AURA: **nada de claves en el repo**; van como **GitHub Secrets**. La firma del APK,
  tokens, etc. nunca se suben. CI compila y prueba.
- **Estado:** cumplido. (Lo único pendiente histórico: la firma estable del APK, que necesita el
  secret puesto desde tu PC.)

## Capa 5 — El Agente Proactivo
Que haga cosas sin que se lo pidas.
- **ASAGI:** `iniciativa.js` (prepara algo del tema que te interesa cuando estás inactivo),
  `rutinas.js`, `vigia-web.js` (vigila páginas), `monitor.js`.
- **ARIA:** autonomía + bots programados.
- **Falta / a medias:** que la proactividad sea de verdad útil y no ruido; medir si lo que propone
  te sirve. Esta es la capa más "hasta las patas" hoy.

## Resumen honesto
AURA **ya es** un SO de IA de 5 capas sobre el papel, pero todavía le falta para ser pulido y
usable de verdad:
1. Coordinación real entre ASAGI y ARIA (repartir tareas, memoria compartida).
2. Que elija cerebro (local/nube) y agente solo.
3. Proactividad que aporte, no que moleste.
4. El avatar visual (eso lo lleva Kilo) y el Mundo como centro del sistema.

Siguiente paso sugerido: elegir UNA de esas 4 y dejarla redonda antes de seguir agregando.
