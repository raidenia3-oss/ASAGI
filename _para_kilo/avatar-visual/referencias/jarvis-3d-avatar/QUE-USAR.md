# Referencia para el avatar / 3D — "JARVIS AI 3D Model Designer" (video de Daniel)

- Video: https://youtu.be/ENRf_GiuLOc  («Create & Deploy Your Own JARVIS AI | AI 3D Model Designer & Task Automation»)
- Contenido ya extraído (2-dic-2026, transcripción completa leída). **Ya no está bloqueado.**

## Qué muestra el video (resumen real)
Es un **diseñador de modelos 3D por voz** (un SaaS, no un avatar). El usuario le habla al
asistente y este genera y manipula modelos 3D en vivo:
- "Diséñame un turbofan de alto bypass con aspas visibles" → lo genera al momento.
- "Ábrelo" → vista despiezada (explode view) con **etiquetas** en cada parte.
- "Oculta las etiquetas" → quita labels para ver el interior limpio.
- "Enfoca esa parte amarilla" → resalta/describe un componente.
- "Haz zoom out" / "ponlo en wireframe" → cambia el modo de render.
- "Modifícalo a uno más avanzado" → regenera una variante.
- Luego publica/guarda el diseño.

## Stack del proyecto del video (por si sirve de pista, NO para copiarlo)
- Next.js + Supabase (auth + schema) + OpenAI (API key del usuario) + **Browserbase**
  (navegador embebido para que el asistente busque en la web).
- Estructura por "componentes aislados" (un componente por feature), páginas:
  admin, chat, connection, desktop, design, file, network, notification, settings, workflow.

## Qué tomar para ASAGI/ARIA (ideas de expresividad / 3D)
- Un **avatar o visor con volumen** y reacciones ligadas al estado (hablar, pensar, escuchar).
- Gestos sobre un objeto 3D por voz: girar, zoom, wireframe, explode, etiquetas on/off.
  Esto encaja mejor como "visor 3D de ARIA en la PC", no como avatar del celular.

## Aviso de peso (REGLA FIJA)
- **3D NO va en el celular de Daniel (4 GB RAM).** ASAGI se queda en **2D canvas ligero**
  (sin WebGL/Three.js ni dependencias nuevas sin aprobar). Para ASAGI esto es solo
  inspiración de expresividad, nunca meter 3D real.
- Si se quiere 3D de verdad, es solo para **ARIA en la PC** (PyQt), evaluando peso.

## Estado
- Pendiente de que Kilo lo use para el avatar anime. Claude no toca el diseño del avatar;
  solo deja aquí el contenido del video ya extraído.
