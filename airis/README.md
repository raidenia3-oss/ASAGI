# AIRIS — personaje de luz en el fondo de pantalla

`wallpaper-prototipo.html` es el **prototipo funcional** del personaje de AIRIS: un núcleo de
luz original (paleta carmesí/oro) que respira, parpadea y reacciona por estado
(reposo/escucha/piensa/habla), lee el estado real de AURA y gasta poca batería (~22 fps, se
pausa con la pantalla oculta). Ábrelo en un navegador para verlo.

## Para Kilo (portar a Android, en la PC)
Esto es lo que NO se puede hacer en la nube; tú lo armas en Android Studio:
1. Crear un `WallpaperService` + `Engine` que dibuje en el `Canvas` del wallpaper.
2. Portar el dibujo de `wallpaper-prototipo.html` (núcleo + aura + ojos + boca) a `Canvas`
   de Android (mismas fórmulas; `RadialGradient` en vez de `createRadialGradient`).
3. Estado real: leer el estado de AURA por el enlace (voz hablando, nivel de vínculo) igual
   que ya hace el orb de ARIA; mapearlo a reposo/escucha/piensa/habla.
4. Bucle a 15–24 fps, pausar en `onVisibilityChanged(false)`.
5. Launcher opcional: un toque sobre el personaje abre ASAGI.

Reglas: paleta fija (sin cian), batería mínima, nada de reemplazar el launcher a la fuerza.
La lógica y el arte base ya están resueltos aquí; falta solo el empaque nativo.
