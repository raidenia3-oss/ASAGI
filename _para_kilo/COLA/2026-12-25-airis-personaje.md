<!-- piloto: android -->
# TAREA: AIRIS — personaje animado en el fondo de pantalla (live wallpaper + launcher)

**Por qué a Kilo:** AIRIS vive en Android Studio en la PC de Daniel (proyecto launcher+wallpaper, ver
`/areas/airis-mobile.md`). Claude no puede compilar ni probar un APK de Android Studio desde la nube;
tú en la PC sí. Claude ya dejó listo el lado lógico (estados de ánimo, carta diaria, enlace con ARIA).

## Qué construir (referencias verificadas: NariYume, Kyndred Rin, E-Claw, Hero Forge)
El patrón que funciona en apps de asistente/compañera móvil: **un personaje animado SIEMPRE presente en
la pantalla de inicio, que reacciona y al que se le habla con un toque**. Eso es AIRIS.

1. **Live wallpaper** (`WallpaperService`): el personaje (orb/figura, misma identidad que el orb de ARIA)
   animado en bucle corto y ligero. Estados visibles: reposo, escuchando, pensando, hablando, alerta.
   - Debe LEER el estado real desde ASAGI/ARIA por el enlace LAN (`enlace-lan.js` / `aria/lan.py`), igual
     que el orb de ARIA ahora pulsa con `voz_local.hablando()`. Un solo estado compartido ARIA↔ASAGI↔AIRIS.
   - "Se ilumina cuando vuelves" (como Rin/Nari): animación especial al desbloquear si hay racha o carta diaria
     pendiente (`kodama.cartaDiaria`, ya existe en `kodama.js`/`aria/kodama.py`).
2. **Launcher mínimo**: toque en el personaje → abre ASAGI (o escucha por voz). Nada de reemplazar el launcher
   del sistema a la fuerza; que Daniel pueda elegirlo.
3. **Batería mínima** (regla 4 + lo que recalcan esas apps): bucle a ~15–24 fps, pausar animación con pantalla
   apagada, nada de red en el wallpaper salvo leer el estado del enlace local.
4. **Paleta fija** (regla 6): #080408 fondo, #DC143C, #FFD700, #F0F0F8. Sin cian. Reloj 12 h si muestra hora.

## Arte del personaje
- Usa el flujo ya pensado en `_para_kilo/avatares-3d-para-kilo.md` / `_para_kilo/avatar-visual/`.
- Se puede generar arte base con Hugging Face (cuenta `raiden456`) o lo que ya tengas; animación 2D por capas
  (parpadeo, respiración) es suficiente para el nivel Nari — no hace falta 3D para la v1.

## Enlace con lo que Claude ya dejó hecho (no rehacer)
- Estado de voz real: `aria/voz_local.hablando()`; orb de ARIA ya sincronizado (`desktop_ui.py` `responder_hablando`, `ui_shell.py` `_OrbMini._tick`).
- Carta/racha diaria: `kodama.cartaDiaria(racha, ahora)` (paridad JS/Py, determinista por día).
- Voz premium de nube: `aria/voz_nube.py` (ARIA ya puede hablar con voz ElevenLabs/Gemini por el Gateway).

Al terminar, mueve este archivo a `_para_kilo/hechos/`.

## ACTUALIZACIÓN (28-dic): arte + lógica ya resueltos en la nube
Claude dejó el prototipo funcional en `airis/wallpaper-prototipo.html` + guía en `airis/README.md`.
El personaje (dibujo, estados, lectura del estado de AURA, bajo consumo) YA está hecho y probado.
A Kilo solo le queda el empaque nativo: WallpaperService + portar el Canvas (ver README).
