# Plan de mejoras de AURA (ASAGI + ARIA) — 25-dic-2026

Hecho tras investigar (cerebro local CPU 2026, monetización de sitio nuevo, retención idle).
Prioridades: **P0** = ya, alto impacto / **P1** = pronto / **P2** = después.
Dueño: **[Claude]** lo hago yo · **[ARIA]** corre sola en la PC · **[Kilo]** por el puente/`_para_kilo/` (GUI o cuentas) · **[Daniel]** decisión/cuenta suya.

## 0. Top 5 (si solo se hace esto)
1. **P0 [Daniel/Kilo]** Activar GPU gratis de Kaggle (`kaggle.json`) — ya encolado para Kilo. Desbloquea todo lo pesado de ARIA.
2. **P0 [ARIA/Daniel]** Subir el cerebro local de ARIA: de Qwen2.5-1.5B → **Phi-4-mini 3.8B** o **Qwen3 4B** (Q4_K_M). Mismo llama.cpp, solo otro `.gguf`; `descargar_modelo.py` lo baja solo. Enorme salto de calidad en CPU.
3. **P0 [Claude]** Monetización afiliados-primero: armar el sitio de anime (GitHub Pages) con enlaces de afiliado + Adsterra (sin barrera). AdSense queda para cuando haya tráfico.
4. ~~KODAMA: contenido y retención~~ ✅ jefe semanal por región, árbol de mejoras (oro+reliquias), recompensa diaria con racha, y dataset de juego para AURA — paridad JS↔Py, 273/273 pruebas.
5. **P1 [Kilo]** Orb visual de ARIA (`nucleo_v2.py`) — lo único que no puedo verificar en vivo.

## 1. ASAGI (celular, 4 GB RAM)
- **P1 [Claude]** Rendimiento: medir y bajar el arranque; `dist/` ya es ligero. Revisar módulos que se cargan siempre vs bajo demanda (lazy) para gastar menos RAM.
- **P1 [Claude]** Seguir limpiando UI: Ajustes (pantalla densa), consolidar toggles (principio Niagara: menos botones). Ya se limpió launcher y chat.
- **P2 [Claude]** Accesibilidad: foco visible, `prefers-reduced-motion` (ya parcial), tamaños de toque 44px (ya en el launcher) en toda la app.
- **P2 [Daniel]** APK: CI ya compila; confirmar que el emulador (`simular.yml`) pasa con los módulos nuevos (kodama, dinero).

## 2. ARIA (PC, sin GPU)
- **P0 [ARIA/Daniel]** Cerebro: Phi-4-mini 3.8B / Qwen3 4B como modelo por defecto; Qwen3 8B como modo "calidad" opcional (más lento). Sin dependencia nueva (llama.cpp). Daniel aprueba el modelo.
- ~~Exponer en ASAGI lo que solo ARIA puede (resumen de video, informes, crear webs, Gmail)~~ ✅ ya estaban (navegador.js/correo); **añadido el comando «kilo: …» desde el celular** (kilo-celular.js) para mandarle tareas a Kilo por el enlace.
- **P1 [Kilo]** Orb visual `nucleo_v2.py` (PyQt5 puro, QPainter/animación), paleta fija, relojes 12h. Verificación en vivo = Kilo.
- ~~ARIA en CI: auto-pruebas de los módulos puros de aria/ (kodama, kilo_pc, clave_ia)~~ ✅ `scripts/pruebas_aria.py` corre en build-apk.yml tras py_compile; si falla, no hay APK.
- **P2 [ARIA]** Memoria SQLite+FTS5: verificar arranque con el flag encendido (hoy apagado).

## 3. Enlace ASAGI↔ARIA (ya robusto)
- **Hecho:** auto-emparejado, auto-sync (gist 45s con backoff, LAN 15s), envíos encolados offline, KODAMA por ambos canales, claves auto-reenviadas, puente a Kilo con auto-sanación y aviso.
- ~~Comando «kilo: …» desde el celular~~ ✅ (kilo-celular.js, 283/283 pruebas).
- ~~Panel de estado del enlace en ASAGI (canal activo, cola de Kilo)~~ ✅ comando «estado del enlace»/«cola de kilo» (panel-enlace.js) + handler `kilo-estado` en ARIA.

## 4. KODAMA (juego idle — también monetiza)
- **P1 [Claude]** Contenido: jefes por región (semanal), reliquias que suben stats (ya hay recurso 'reliquias'), árbol de mejoras con esencia/oro.
- **P1 [Claude]** Retención: recompensa diaria, "mientras no estabas" ya está; misiones que, al jugarlas, arman dataset para AURA (idea original de Daniel).
- **P2 [Claude]** Tie-in monetización: KODAMA embebido en el sitio de anime (atrae y retiene tráfico → más clics de afiliado/ads).
- **P2 [Kilo]** Portar `mapa_mundo.py` a `aria/` para regiones por bioma idénticas PC↔celu (hoy ARIA usa respaldo sintético).

## 5. Monetización (plan afiliados-primero)
- **P0 [Claude]** Sitio de nicho de anime (noticias + rankings) en GitHub Pages; ARIA genera el contenido. Empezar el esqueleto ya.
- **P0 [Claude]** Afiliados desde el día 1 (contenido con intención de compra: "mejor figura de X", "dónde ver Y"). **[Daniel]** alta en Amazon Associates / afiliados de anime → poner IDs.
- **P1 [Daniel]** Adsterra (aprobación ~10 min, sin tráfico mínimo) para display; **[Claude]** pegar los códigos cuando Daniel dé de alta.
- **P2 [Daniel]** AdSense cuando el sitio tenga tráfico/contenido (su barrera de aprobación lo hace tardío).
- **Honesto/NO:** nada de bots de recompensas (RollerCoin) — rompe reglas y banea. Ya documentado.

## 6. Infra y automatización
- **Hecho:** puente ARIA→Kilo (cola `_para_kilo/COLA`, regla `.kilocode/rules`, auto-despacho con reintento, log, aviso al terminar).
- **P0 [Kilo]** GPU gratis: Kaggle (`kaggle_gpu.py` listo, falta token) + evaluar `colab-mcp` (GPUs del plan Google de Daniel) como 2º motor.
- **P1 [Claude]** Más proveedores gratis de cerebro en `brain-router` según uso real (ya +NVIDIA/Cohere/Zhipu).
- **P2 [Claude]** CI: correr `pruebas.mjs` (ya) + auto-pruebas Python de `aria/`.

## 7. Reglas que se mantienen (no romper)
- Nada manual para Daniel; todo automático o un comando. Usar su login guardado para sus cuentas.
- ARIA sin HTTP/localhost ni Ollama; sin dependencias nuevas sin su OK. Paleta fija (#080408,#DC143C,#FFD700,#F0F0F8; sin cian). Relojes 12h.
- Lo público (publicar/enviar/pagar/borrar) con confirmación. Código ofensivo (regla 10): no se toca.
- ARIA es UNA SOLA (carpeta `aria/`). Compilar + pruebas antes de subir; trabajar en `main`.

## 8. Orden sugerido de ejecución
1. (Kilo) Kaggle token → GPU. 2. (ARIA/Daniel) Subir modelo del cerebro. 3. (Claude) Esqueleto del sitio de anime + afiliados. 4. (Claude) KODAMA contenido/retención. 5. (Kilo) Orb de ARIA. 6. (Claude) Exponer capacidades de ARIA en el celular + comando «kilo:». 7. (Claude) CI con pruebas Python + panel de enlace.

## 9. Capacidad estrella: generar video/anime (meta de Daniel) — [actualizado 25-dic]
Objetivo: que AURA cree tráilers/anime (ej. "Kakumei: Sang Azur", PoissonLabo) solo con que Daniel lo vea.
Investigado (free, 2026):
- **Open-source (sin costo por video, necesitan GPU):** WAN 2.2/2.7, LTX-Video (rápido/ligero), Open-Sora, HunyuanVideo, Mochi, CogVideoX. Como la PC no tiene GPU → se corren en la **GPU gratis de Kaggle/Colab** (P0 del plan). Camino P1 [Claude/Kilo]: receta de video en `aria/kaggle_trabajos.py` (ya tiene escala/interpolar/foto3d) usando LTX-Video (barato) para clips, WAN para calidad.
- **Hosted gratis (necesitan cuenta → [Daniel/Kilo]):** Google AI Studio (Veo 3.1) = el mejor gratis 2026; Kling (fuerte para anime, 720p sin marca de agua en free); Dreamina/Seedance, PixVerse (créditos diarios). Útil para clips sueltos sin montar GPU.
- **Flujo AURA de anime:** guion (cerebro) → imágenes base (ya hay generación de imagen) → image-to-video (LTX/WAN en Kaggle, o Kling) → montaje/sonido (ffmpeg, ya aprobado) → publicar. ARIA orquesta; KODAMA/anime-site consumen el contenido.
- Depende de: GPU gratis activa (token Kaggle, ya encolado) + subir el cerebro (hecho) para mejores guiones.

## 10. Diseño: por qué "se ve mal" y hacia dónde (comparando con otros proyectos)
Pendiente de una pasada seria [Claude]: comparar ASAGI con launchers/asistentes top (Niagara, Nothing, iOS/Pixel, apps de IA premium) y subir el nivel visual. Señales a atacar (de las referencias): jerarquía tipográfica real, menos botones/toggles, espaciado generoso, un "momento" visual por pantalla, consistencia de la paleta fija, micro-interacciones sobrias. ARIA: orb vivo (Kilo). Próximo paso concreto: rediseño por pantallas (home ya; luego Ajustes y el panel de ARIA) con capturas antes/después.
