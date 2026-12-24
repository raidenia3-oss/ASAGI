# Ideas robadas — lote 23-dic-2026 (c): 11 videos

Triage y ruteo. La mayoría son **modelo local / visión de SO-IA / referencia de agentes**, no funciones sueltas de ASAGI. Dos son ofensivos y se descartan por la regla 10 (nada de código de ataque).

## 🚫 Descartados por regla 10 (ataque/ofensivo) — NO tocar
- **V5 — "ARTEX: la IA que hackea sola"** (IHATEFW). Herramienta de hackeo autónomo.
- **V10 — "Lab de Invasión: ARTEX + DeepSeek, ataque a un servidor web"** (Rafael Freire). Ataque ofensivo paso a paso.
No se instala, no se usa, no se documenta el cómo. Si aparece en el repo, se deja como está.

## ⭐ Modelo local (lo más accionable) — cerebro offline sin GPU
El hilo que une varios videos: correr un LLM decente **local, ligero, sin GPU**. Encaja con ASAGI (celular 4GB) y ARIA (PC ~15GB, sin GPU, regla: llama.cpp sí, Ollama no).
- **V11 — "Qwen 4 en 4GB RAM con Strata (versión COMPACT)"** (Nichonauta). ⭐ Justo el caso de ASAGI: un Qwen chico corriendo en 4 GB. Plan: evaluar Qwen compact vía llama.cpp (GGUF cuantizado Q4) como cerebro offline de respaldo. **Dep nueva (llama.cpp/modelo) → requiere OK de Daniel antes de montar.**
- **V4 — "IA sin Linux: 24 KB en ensamblador que ejecuta Qwen3 54% más rápido"** (DevCLI Plus). Runner mínimo para Qwen3; idea de eficiencia extrema para ARIA sin GPU. Referencia técnica del runner.
- **V3 — "Amazon Ergo 1.0: IA open source de AWS"** (Carlos Alarcón). Otro candidato de modelo open source; evaluar tamaño/licencia para ARIA.
→ Acción: documento de "cerebro local" para ARIA/ASAGI con estos candidatos; montaje real tras OK de dep.

## 🧠 Visión AURA OS / arquitectura de agentes (referencia, no commit suelto)
- **V6 — "Claude Code como SO de IA (5 capas)"** (Facundo Corengia). Modelo de 5 capas para montar un "SO de IA" sobre Claude Code → plantilla para cómo Kilo/agentes estructuran AURA.
- **V7 — "IA que reescribe su propio código y controla tu dispositivo"** (Buildonaut). Auto-mejora + control de dispositivo. ARIA ya tiene loop de auto-mejora con **autonomía neutralizada**: mantener así (nada de auto-reescritura sin control).
- **V8 — "JARVIS que controla mi PC"** (TECH GPT). Es el concepto de ARIA; referencia de capacidades (control de PC por voz/órdenes).
- **V2 — "Así utilizo la IA: modelos, agentes y recomendaciones (para no programadores)"** (Proxy Index). Buenas prácticas de uso de modelos/agentes; referencia para el enrutado de brain-router.

## 🛠️ Referencia de stack / productividad
- **V1 — "Rust está conquistando el desarrollo web"** (Fazt Code). Refuerza la elección de **Axum/Rust** en el backend de ARIA (ya en AURA). Referencia.
- **V9 — "Vim humilla a VS Code"** (Linux Maxxing). Productividad del editor; referencia personal, no toca ASAGI/ARIA.

## Resumen de acción
- Implementable como función suelta de ASAGI **ahora**: nada limpio en este lote (a diferencia de NariYume).
- Accionable real: **cerebro local ligero** (V11/V4/V3) → documento + montaje en ARIA tras OK de dep.
- Visión: V6/V7/V8/V2 → insumo para el documento de arquitectura AURA OS.
- Descartado: V5 y V10 (ataque).
