# Investigación para mejorar ARIA + ASAGI — 25-dic-2026

Búsqueda web del 25-dic-2026. Resumen de lo accionable (lo que cambia qué hacemos), sin humo.

## 1. Cerebro de ASAGI (proveedores de IA gratis) — YA ESTAMOS BIEN ✅
`brain-router.js` ya trae los proveedores que las comparativas de 2026 ponen primeros:
**Groq** (el más rápido, ~14.400 req/día, sin tarjeta), **Gemini / Google AI Studio** (el free tier más generoso), **OpenRouter** (catálogo gratis más amplio), **Cerebras**, **Mistral**, y nvidia/cohere/zhipu.
→ **No hay que cambiar nada aquí.** Solo mantener las claves al día. (Nota: GitHub Models se retiró el 30-jul-2026; su proveedor `github` ya no sirve y conviene quitarlo o ignorarlo.)

## 2. Video de anime (meta estrella de Daniel) — RUTA CLARA 🎬
La forma real y gratis de generar tráilers/clips tipo anime sin GPU propia:

- **WanGP (Wan2GP)** — `github.com/banodoco/Wan2GP` (DeepBeepMeep): el front-end open source hecho para "GPU-poor". Corre **LTX-2** y **Wan 2.2** en **Google Colab y Kaggle** (GPU gratis).
- **Modelo recomendado: LTX-2.5** — único open source que genera **video + audio en una sola pasada**, con quant FP8; es el más eficiente. Alternativa: **Wan 2.2** (mejor calidad de imagen, pide más VRAM).
- **Encaje con AURA:** se corre en **Kaggle (GPU gratis)**, que es justo lo que ya estamos habilitando con el `kaggle.json` (tarea en la cola de Kilo). Flujo: token Kaggle → notebook de WanGP → prompt de ARIA → clip descargado → al sitio/reels.

**Siguiente paso (cuando baje el token Kaggle):** armar un notebook de Kaggle con WanGP + LTX-2.5 (lo prueba Daniel/Kilo porque necesita la GPU; yo no puedo verificarlo sin GPU). Dejar como tarea de Kilo.

## 3. Modelo local de ARIA (PC, ~15 GB RAM, sin GPU) — FINO, mejora opcional
- Las guías de CPU-only 2026 recomiendan 3B–4B cuantizados: **Qwen3/3.5 4B, Gemma 4 E4B, Phi-4-mini, Llama 3.2 3B**. **ARIA ya está en Qwen3-4B** → alineado. ✔
- **Mejora opcional (+10–30% tok/s):** compilar `llama.cpp` con las instrucciones del CPU (AVX2/AVX-512) en vez del binario genérico. Es un build de una vez en la PC, sin dependencias nuevas. Candidato a tarea de Kilo si Daniel quiere más velocidad.
- Lo pesado (24B+, 70B) sigue sin ser viable sin GPU: se queda en los proveedores de nube gratis del punto 1.

## Qué NO hacer (para no perder tiempo)
- Nada de modelos de video que pidan 60–80 GB de VRAM (HunyuanVideo, Wan a 720p full): fuera de Kaggle gratis.
- No volver a GitHub Models (retirado).
- No meter dependencias pesadas en el celular: lo pesado lo hace ARIA/PC o la nube.
