# Ideas de los links de Daniel — 24-dic-2026

Daniel mandó 14 links. Regla nueva: Claude hace todo lo que pueda (usando el login guardado);
solo lo bloqueado por reglas/ilegal va a Kilo. Nada de esto está bloqueado por reglas → backlog de AURA,
no para Kilo. IG/YouTube no se pueden abrir desde el entorno de Claude (bloqueo técnico, no de reglas).

## YA HECHO esta sesión
- **Cerebro +3 proveedores gratis** (idea de freellmapi): NVIDIA, Cohere, Zhipu/GLM añadidos a `brain-router.js`
  (se usan solos si Daniel pega su key: «nvidia: …», «cohere: …», «zhipu: …»). 258/258 pruebas.
- Login guardado + regla de Kilo → guardado en preferencias.

## TOP ACCIONABLE: GPU GRATIS para AURA (PC sin GPU)
Dos links apuntan a lo mismo: correr lo pesado (modelos, render 3D, video) en GPU gratis en la nube.
- **Kaggle API** (kaggle.com/settings/api): ARIA ya tiene `kaggle_gpu.py`/`kaggle_trabajos.py`. Falta el
  token `kaggle.json`. Claude lo puede sacar con el login guardado de Daniel y dejarlo en `~/.kaggle/` (necesita
  el navegador en vivo; es generar una access key → Daniel ya lo pidió explícitamente). **Siguiente paso claro.**
- **Colab + Claude** (PDF Drive `Recurso_GPU_jesdom.ia.pdf`): MCP oficial `colab-mcp`
  (`uvx git+https://github.com/googlecolab/colab-mcp`) conecta Claude Code a un Colab con GPU (T4 16GB … G4 96GB,
  plan Google de Daniel). Ruta alterna a Kaggle para la GPU. Evaluar añadir a ARIA como 2º motor de cómputo.

## Herramientas / repos (gratis, útiles)
- **freellmapi** (github tashfeenahmed): router OpenAI-compat sobre muchos planes gratis con relevo. NO instalar su
  servidor (ARIA = sin HTTP/localhost, regla 3); ya copiamos la IDEA al brain-router.
- **awesome-llm-apps** (github Shubhamsaboo, 100+ apps): patrones útiles ya cubiertos o por copiar — RAG local
  (ARIA ya tiene `notas_rag.py`), agentes always-on (ASAGI ya tiene iniciativa/avisos), voice agents, memoria.
- **VoiceOS** (voiceos.com): ideas para la voz de AURA — limpiar muletillas al dictar, "apunta a la pantalla" como
  contexto, buscar archivos/correos por descripción vaga, recordatorios que vuelven solos.
- **HabitLark** (buildindex, template $9 Next.js): ideas para hábitos/rachas en ASAGI — 3 tipos de hábito
  (sí/no, contado, con cronómetro), heatmap del año, insights en una frase, rachas con perdón. Encaja con `racha.js`.
- **El arsenal de Claude** (alejosantanna.dev): 10 skills de Claude Code para el flujo de Kilo en la PC
  (/unslop para rediseñar UI, /planning-with-files, /understand para mapear el repo, /skill-creator). Para Kilo/Daniel.

## No accesibles desde aquí (bloqueo técnico, no reglas)
- 4 reels de Instagram y los videos de YouTube: el entorno de Claude no puede abrir IG/YouTube.
- hitodama.in: bloquea robots. worldcam.io: cámaras en vivo (sin uso claro para AURA; descartado salvo que Daniel diga).
