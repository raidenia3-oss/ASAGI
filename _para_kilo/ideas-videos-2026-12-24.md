# Ideas de videos — 24-dic-2026 (Daniel mandó 6 links)

Claude NO pudo ver el contenido (YouTube bloquea el fetch desde su entorno → redirige a bot-check).
Sacó los títulos por oEmbed e investigó lo que pudo. Kilo: abre los que queden y saca las ideas
concretas para ASAGI/ARIA. Marcado qué sirve y qué no.

## 1. «De Shakespeare a AO3: La Importancia Cultural del Fanfic» — Numinosa
https://youtu.be/4fafFpXBMp4
- **Sirve para:** el SITIO DE NICHO DE ANIME (monetización). Ángulo de contenido: cultura fanfic/fandom,
  rankings, por qué la gente consume fanfic. ARIA puede generar artículos con este enfoque.
- Acción Kilo: sacar 3-5 ángulos de contenido y pasarlos al plan del sitio de anime.

## 2. «7 proyectos BRUTALES de IA en GitHub (y son GRATIS)» — Migue Baena IA
https://youtu.be/8_pnoh4JBQ8
- **Sirve para:** herramientas gratis que ASAGI/ARIA puedan usar. Necesito la LISTA de los 7 repos.
- Acción Kilo: ver el video, listar los 7 repos, y marcar cuáles corren sin GPU (regla 4) y sin
  dependencias nuevas sin OK de Daniel (regla 5). Portar lo útil como módulo.

## 3. «Qwen 4 Velocidad x4: Strata vs llama.cpp» — Nichonauta
https://youtu.be/AJN80r2PpBc
- **INVESTIGADO POR CLAUDE — NO APLICA.** Strata es un motor de inferencia para UNA sola familia:
  Qwen3.8-Flash-Next (MoE de 125B). Requiere **≥12GB de VRAM (GPU) + 32GB RAM**. La PC de Daniel
  **no tiene GPU y tiene ~15GB RAM** → imposible. ARIA se queda con **llama.cpp + Qwen2.5-1.5B** (lo actual).
- Acción Kilo: ninguna. No perseguir Strata.

## 4. «Cómo Crear Animes y Videos con Kling 4.5 (Skill Gratis)» — David AI
https://youtu.be/tCemro2fjf4
- **Sirve para:** contenido del sitio de anime + editor de video de ARIA (ffmpeg ya aprobado).
  Kling 4.5 = IA de generación de video (externa, probablemente con cuenta/API y límites).
- Acción Kilo: ver si Kling tiene plan gratis real y API; si sí, ARIA genera clips para el sitio.
  Necesita cuenta de Daniel → coordinar con él. No meter dependencia nueva sin su OK.

## 5. «4 MODELOS de IA LOCAL para 8 GB de VRAM» — Ricardo Bertran
https://youtu.be/_pdcw9wutco
- **Ojo:** es para 8GB de **VRAM (GPU)**. Daniel **no tiene GPU**. Lo de VRAM no aplica.
- Acción Kilo: ver el video solo para rescatar modelos que corran en **CPU** con ≤15GB RAM (si los menciona);
  comparar contra el Qwen2.5-1.5B actual. Si ninguno es mejor en CPU, descartar.

## 6. «Monta tu propio ASISTENTE VIRTUAL con IA en un VPS (Hostinger, OpenClaw, n8n)» — Emeku
https://youtu.be/KilpitIPrcI
- **Sirve para:** AURA 24/7 en un VPS (monetización/always-on). n8n ya está en la infra de Daniel;
  el «heartbeat» de OpenClaw ya se tomó prestado en ASAGI (avisos en silencio).
- Acción Kilo: ver el stack exacto (Hostinger + OpenClaw + n8n) y evaluar si vale un VPS para correr
  ARIA/automatizaciones sin depender de la PC encendida. VPS = pago + cuentas de Daniel → coordinar con él.

## Resumen para Daniel
- Útil de verdad: #1 (contenido anime), #2 (repos gratis — falta la lista), #4 (Kling para video), #6 (VPS 24/7).
- Descartado por hardware: #3 (Strata) y la parte de VRAM de #5 — la PC no tiene GPU.
