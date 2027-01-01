# Piloto en la nube — seguir el trabajo con la PC apagada

ARIA vive en la PC de Daniel; cuando la PC está apagada, ARIA y Kilo no corren. El **Piloto
en la nube** mantiene el trabajo avanzando igual, usando lo que SÍ corre sin la PC:
GitHub Actions (gratis), el repo, Vercel y el cerebro de nube.

## Qué corre sin la PC
- **GitHub Actions** (`.github/workflows/piloto-nube.yml`): un cron que se dispara solo.
- **El runner** (`scripts/piloto-nube.mjs`): un solo comando que hace el mantenimiento y la bitácora.
- **Claude en CI** (`anthropics/claude-code-action`, con el secret `CLAUDE_CODE_OAUTH_TOKEN`):
  avanza **una** tarea de nube por corrida y abre un **PR** (nunca toca `main` con cambios de código).

## Dos niveles (por seguridad)
1. **Mantenimiento automático → directo a `main`** (sin Claude, sin riesgo): corre
   `pruebas.mjs`, `build-web.mjs` y `aria_manifest.py`; si solo cambian cosas mecánicas
   (manifest, `dist/`), las sube. Si las pruebas fallan, NO sube nada.
2. **Avance de tareas → a un PR** (con Claude, si hay token): toma una tarea marcada
   `piloto: nube` de `_para_kilo/COLA/`, la implementa en una rama y abre un PR para que
   Daniel lo revise. Nada se mergea solo.

## Reglas del piloto (manda CLAUDE.md)
- **Solo tareas de nube.** No toca lo que necesita la PC (ARIA PyQt5), Android Studio (AIRIS),
  GPU (Kaggle) ni las cuentas de Daniel.
- **Nada público solo.** No publica, envía, paga ni borra: eso queda para Daniel (regla 9).
- **No mergea.** Abre PR; Daniel decide.
- **Pruebas verdes o nada.** Si `node scripts/pruebas.mjs` falla, no sube ni abre PR.
- **Código de ataque/ofensivo:** no se toca (regla 10).
- **Sin claves en el repo:** van como GitHub Secrets.

## Etiqueta de cada tarea en `_para_kilo/COLA/`
Primera línea del archivo, un comentario HTML:
- `<!-- piloto: nube -->`   → la puede avanzar el piloto (código/pruebas/web/docs/deploy).
- `<!-- piloto: pc -->`     → necesita la PC de Daniel (ARIA en vivo). Para Kilo.
- `<!-- piloto: android -->`→ necesita Android Studio. Para Kilo.
- `<!-- piloto: gpu -->`    → necesita GPU (Kaggle). Para Kilo.
- `<!-- piloto: daniel -->` → necesita una cuenta o un paso de Daniel.
Sin etiqueta se trata como `pc` (no se toca), por prudencia.

## Cómo encenderlo (una sola vez)
- El secret `CLAUDE_CODE_OAUTH_TOKEN` ya existe (lo usa `claude-revision.yml`). Con eso basta.
- Se puede disparar a mano desde la pestaña **Actions → Piloto en la nube → Run workflow**,
  o esperar al cron.

## Probarlo en cualquier lado
`node scripts/piloto-nube.mjs` — hace el mantenimiento y escribe la bitácora de abajo.

<!-- BITACORA (lo nuevo va arriba; el runner inserta aquí) -->

### 2026-12-31 19:57 UTC (2026-12-31 14:57 Lima) · ✅ sano · cc0e6c7
- Pruebas: OK — ✓ 347/347 pruebas
- Web: Archivos: 151
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 3
  - Para el piloto: (ninguna)

### 2026-12-31 06:39 UTC (2026-12-31 01:39 Lima) · ✅ sano · a208ff9
- Pruebas: OK — ✓ 347/347 pruebas
- Web: Archivos: 151
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 3
  - Para el piloto: (ninguna)


### 2026-12-30 19:40 UTC (2026-12-30 14:40 Lima) · ✅ sano · 3dd13fb
- Pruebas: OK — ✓ 337/337 pruebas
- Web: Archivos: 149
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)



### 2026-12-30 06:43 UTC (2026-12-30 01:43 Lima) · ✅ sano · 8c694a7
- Pruebas: OK — ✓ 337/337 pruebas
- Web: Archivos: 149
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)




### 2026-12-29 20:05 UTC (2026-12-29 15:05 Lima) · ✅ sano · 0c77bc9
- Pruebas: OK — ✓ 337/337 pruebas
- Web: Archivos: 149
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)





### 2026-12-29 07:18 UTC (2026-12-29 02:18 Lima) · ✅ sano · da766e9
- Pruebas: OK — ✓ 337/337 pruebas
- Web: Archivos: 149
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)






### 2026-12-29 03:56 UTC (2026-12-28 22:56 Lima) · ✅ sano · 8accc7c
- Pruebas: OK — ✓ 334/334 pruebas
- Web: Archivos: 149
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)







### 2026-12-28 22:36 UTC (2026-12-28 17:36 Lima) · ✅ sano · cb1da69
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md








### 2026-12-28 06:51 UTC (2026-12-28 01:51 Lima) · ✅ sano · cdb7b84
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md









### 2026-12-27 22:25 UTC (2026-12-27 17:25 Lima) · ✅ sano · 22aa116
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md










### 2026-12-27 13:30 UTC (2026-12-27 08:30 Lima) · ✅ sano · f6a9939
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md











### 2026-12-27 05:56 UTC (2026-12-27 00:56 Lima) · ✅ sano · 20a896e
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md












### 2026-12-27 02:28 UTC (2026-12-26 21:28 Lima) · ✅ sano · 97e40b1
- Pruebas: OK — ✓ 329/329 pruebas
- Web: Archivos: 148
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: senal-utilidad.md













### 2026-12-27 02:19 UTC (2026-12-26 21:19 Lima) · ✅ sano · 1b39b3a
- Pruebas: OK — ✓ 321/321 pruebas
- Web: Archivos: 147
- Manifest ARIA: OK
- Cola → nube: 2 · para Kilo (pc/android/gpu): 4
  - Para el piloto: coordinacion-agentes.md, senal-utilidad.md














### 2026-12-27 01:50 UTC (2026-12-26 20:50 Lima) · ✅ sano · 134f229
- Pruebas: OK — ✓ 315/315 pruebas
- Web: Archivos: 146
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)















### 2026-12-27 01:49 UTC (2026-12-26 20:49 Lima) · ✅ sano · 1fcaf23
- Pruebas: OK — ✓ 315/315 pruebas
- Web: Archivos: 146
- Manifest ARIA: OK
- Cola → nube: 1 · para Kilo (pc/android/gpu): 4
  - Para el piloto: animeverse-articulo-seo.md
















### 2026-12-27 01:43 UTC (2026-12-26 20:43 Lima) · ✅ sano · bb53223
- Pruebas: OK — ✓ 305/305 pruebas
- Web: Archivos: 144
- Manifest ARIA: OK
- Cola → nube: 3 · para Kilo (pc/android/gpu): 4
  - Para el piloto: animeverse-articulo-seo.md, feed-ia-asagi.md, memoria-editable.md

















### 2026-12-27 01:41 UTC (2026-12-26 20:41 Lima) · ✅ sano · 51c1fd6
- Pruebas: OK — ✓ 302/302 pruebas
- Web: Archivos: 144
- Manifest ARIA: OK
- Cola → nube: 5 · para Kilo (pc/android/gpu): 4
  - Para el piloto: animeverse-articulo-seo.md, aria-nemotron-cerebro.md, feed-ia-asagi.md, memoria-editable.md, rituales-kodama-plus.md


















### 2026-12-26 19:04 UTC (2026-12-26 14:04 Lima) · ✅ sano · 625116b
- Pruebas: OK — ✓ 302/302 pruebas
- Web: Archivos: 144
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)



















### 2026-12-26 19:01 UTC (2026-12-26 14:01 Lima) · ✅ sano · be40fb4
- Pruebas: OK — ✓ 302/302 pruebas
- Web: Archivos: 144
- Manifest ARIA: OK
- Cola → nube: 0 · para Kilo (pc/android/gpu): 4
  - Para el piloto: (ninguna)



















