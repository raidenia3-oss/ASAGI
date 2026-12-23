# Ideas de TODOS los videos → cómo mejorar ARIA y ASAGI (22-dic-2026)

Consolidado de los reels que Daniel pasó (dic 16/21/22), ya vistos con su login. Para cada uno:
qué es + cómo robar/usar la idea respetando las reglas (ligero, sin deps pesadas sin OK, RAM del cel
mínima, lo pesado lo hace ARIA/Kaggle, nada de atacar/espiar en ARIA).

## 🧠 Cerebro (lo más potente)
- **Magnitude** (github.com/magnitudedev/magnitude, Rust, Apache-2.0) — motor de inferencia local que
  **mide tu hardware y corre modelos más grandes que tu memoria** repartiendo entre GPU/RAM/SSD
  (streaming de expertos MoE); funciona **solo con CPU**; sirve un **endpoint compatible OpenAI/Anthropic**
  (`magnitude serve`); ~+92% vs llama.cpp. → **EL MAYOR UPGRADE para ARIA**: hoy corre Qwen 1.5B; con
  Magnitude podría correr un modelo mucho más listo en tu PC (15 GB RAM + SSD), sin GPU, gratis y local.
  ARIA lo llamaría como API local (sin servidores propios: lo levanta Magnitude). **Dep nueva → pedir OK.**
- **Nemotron Bolt** (NVIDIA, base Gemma 4, en LM Studio, ~6 GB, offline, español, licencia comercial) →
  candidato de modelo para que corra ARIA (por Magnitude o llama.cpp). Opción, no urgente.
- **"IA de 30 GB en gráfica de 8 GB"** (pietrodrame) — misma idea de offloading que Magnitude. Confirma el camino.

## 🎨 3D / Avatar (ligero, sin GPU)
- **Forma** y **Sculta** — motores 3D para agentes IA, **~1.7 MB**, Rust, CLI + **MCP**, 77× más rápido que
  Blender, exportan GLB. Casi gemelos. → **avatar de AURA + assets de KODAMA** sin Blender ni GPU.
  Elegir UNO (Forma ya documentado). **Dep nueva (binario chico) → pedir OK.**
- **LivePortrait** (tanda previa) — foto + voz → video hablando. GPU → va por **Kaggle** (ya montado).

## 📥 Infra / descargas
- **Prism** (open-source MIT, 4.7K⭐) — gestor de descargas: 32 conexiones, reanuda, baja de 1800+ sitios
  con yt-dlp, **trae MCP** → ARIA bajaría **modelos/archivos rapidísimo** (justo lo que Magnitude/Nemotron
  necesitan). **Dep nueva → pedir OK.** Encaja con "nada manual".

## 📱 En el celular (ASAGI)
- **PrivateLM** (APK open-source, MIT) — corre Gemma/Qwen/Llama/DeepSeek **offline en el cel**, se
  auto-configura al teléfono, y versiones con **visión** e **imágenes** (Stable Diffusion). ASAGI ya tiene
  su cerebro llama.cpp nativo; la idea a **robar**: **auto-detectar qué aguanta el teléfono** y elegir el
  modelo (ya lo hacemos en parte) + **generar imágenes on-device** con `stable-diffusion.cpp`. Pesado para
  4 GB → mejor que esa parte la haga ARIA/Kaggle y ASAGI solo pida. 
- **Box / On-Device AI** (mismos del rubro) — confirman: GGUF + `stable-diffusion.cpp` + `whisper.cpp`
  on-device. Técnicas a mirar, no apps a integrar.

## ❌ No aplican
- **Soulshale** (server Minecraft en Rust), app de "skydiving", "webs útiles (parte 772)" (listicle).

## 🚫 Solo carpeta de Kilo (atacar/espiar) — de tandas previas
RuView (ver tras paredes con WiFi), repos "NSA/ilegal" de Adriano. No se integran (regla 10).

## Prioridad sugerida para robar ideas (impacto/esfuerzo)
1. **Magnitude** → cerebro de ARIA mucho mejor (gratis, local, sin GPU). ← el más grande.
2. **Prism** → descargas rápidas de modelos (habilita lo anterior) + MCP.
3. **Forma/Sculta** → avatar de AURA + 3D de KODAMA.
4. **Kaggle** (ya montado) → entrenar, LivePortrait, imagen/video pesado.
Todas las "dep nueva" quedan a tu OK; nada se instala sin que lo apruebes.
