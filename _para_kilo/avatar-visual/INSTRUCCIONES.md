# Avatar visual de ASAGI — tarea de Kilo

Daniel decidió: **el avatar anime de ASAGI y sus características las hace Kilo.**
Claude (el otro agente) NO toca el diseño del avatar; solo deja aquí los repos/proyectos
que Daniel pase, con una nota de qué usar de cada uno. Kilo los toma y mejora el avatar.

## Qué es el avatar
- Archivo: `avatar.js` en la raíz del repo. Es una **cara-visor anime/cyberpunk en canvas 2D**
  (sin librerías WebGL pesadas, pensado para el celular de 4 GB de Daniel).
- Hoy hace: respira y parpadea en reposo, entrecierra ojos y orbita puntos al pensar,
  mueve la boca con lip-sync al hablar, sigue el dedo/puntero, y ahora tiene **anillos de
  energía + partículas estilo JARVIS** detrás de la cara, reactivos al estado.
- Estados: `reposo, escuchando, pensando, hablando, feliz, presumida, guino, seria`
  (`window.AsagiAvatar.crearAvatar(canvas)` → `setEstado(...)`).
- La lógica pura (boca, parpadeo, órbita) está en `bocaApertura / parpadeo / orbita` y tiene
  pruebas en `scripts/pruebas.mjs`.

## Reglas fijas (NO romper)
1. **Paleta:** `#080408` fondo, `#DC143C` carmesí, `#FFD700` dorado, `#F0F0F8` texto. **Sin cian.**
2. **RAM mínima:** canvas 2D, nada de WebGL/Three.js ni dependencias nuevas sin que Daniel apruebe.
3. No romper pruebas: `node scripts/pruebas.mjs` debe seguir en verde.
4. Al cambiar `avatar.js`: ya está registrado en `index.html`, `scripts/build-web.mjs` (FILES) y
   `sw.js`; si agregas archivos nuevos, regístralos en los 3 y **sube `CACHE_NAME`** en `sw.js`.
5. Compilar web: `node scripts/build-web.mjs`. `node --check` en los JS tocados.

## Flujo con las referencias
- Cuando Daniel pase un repo o proyecto para el avatar, Claude lo deja en
  `_para_kilo/avatar-visual/referencias/<nombre>/` con un archivo `QUE-USAR.md` explicando
  qué parte sirve (estilo, expresiones, animación, assets) y qué adaptar a las reglas de arriba.
- Kilo usa eso para mejorar el avatar: mejores expresiones, más vida, nuevas animaciones de estado,
  mejor lip-sync, etc. — manteniéndolo ligero y en la paleta.

## Por hacer (cuando lleguen referencias)
- **Beyond Jump Ultimate Stars (MUGEN)** → `referencias/beyond-jump-ultimate-stars/QUE-USAR.md`
  (estilo anime de pelea: expresiones, auras/efectos de energía para los estados del orbe).
