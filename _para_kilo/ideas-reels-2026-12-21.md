# Ideas de reels (Instagram, 19-21 dic 2026) — cómo van en AURA

Cuenta: maxecomm__. 2 de 3 reels extraídos (el 3º, Dg9Mf5iRQxQ, dio 429 — Instagram pide login).
Las dos ideas resuelven JUSTO los dos bloqueos de Daniel: PC sin GPU, y 3D demasiado pesado.

## 1) Kaggle = GPU gratis para AURA  (reel Dg7dAdXtcZ0)
- Kaggle da **2× NVIDIA T4 (32 GB VRAM), ~30 h/semana, gratis**, sin tarjeta. Requiere verificar
  teléfono (una vez) y **activar "Internet: On"** en el notebook. Sesión hasta 12 h.
- **Para qué sirve:** es el "motor GPU" que faltaba. Todo lo que dejábamos para Kilo por GPU
  (entrenar con el dataset de KODAMA, avatares tipo LivePortrait, modelos pesados de voz/video)
  puede correr en Kaggle **gratis**.
- **Implementación propuesta (ARIA, `aria/kaggle_gpu.py`):** usar la **API de Kaggle**
  (`kaggle kernels push` / `status` / `output`) para: subir un notebook-plantilla con el trabajo,
  esperar, y bajar el resultado (modelo/mesh/video). ARIA orquesta; el cálculo pesado lo hace Kaggle.
  - Necesita **una vez**: el token de Kaggle (`kaggle.json`). No se pide en el chat; se coloca con
    Claude-in-Chrome o lo pega Daniel en su carpeta. (Confirmar con Daniel.)
  - Sin servidores propios; ARIA solo llama a la API. Degradar si no hay token.

## 2) Forma = 3D ligero para agentes  (reel Dgn3LxwtTgY)
- `github.com/wrong-nebula/forma`: motor de modelado 3D en **Rust, ~1.7 MB**, CLI + WASM + **MCP**,
  open source (MIT). **77–89× más rápido** que Blender headless; exporta **GLB/PNG/SVG**; hace
  booleanos CSG y mallas watertight. DSL declarativo "Forma-Pipe".
- **Para qué sirve:** el motor 3D que cumple las reglas (ligero, CPU, sin Blender ni GPU). Ideal para
  el **avatar de AURA** (en vez de Hunyuan3D con GPU) y para **assets 3D de KODAMA**.
- **Implementación propuesta (ARIA, `aria/forma3d.py`):** wrapper del binario Forma: ARIA (su cerebro)
  escribe un script Forma-Pipe a partir de «modela 3d: <descripción>», lo corre por CLI y entrega el
  GLB. Auto-instala el binario en segundo plano (como extras_pc). Como Forma trae **MCP**, también se
  puede exponer por `aria_mcp.py`. Compartible con ASAGI (ASAGI pide el modelo a ARIA por el enlace).
  - Forma es una **dependencia nueva** (binario de ~1.7 MB): confirmar con Daniel antes de instalar.

## Estado
- ✅ Extraído y verificado (web). Ideas mapeadas a módulos concretos.
- ⏳ Falta OK de Daniel: (a) token de Kaggle (una vez), (b) aprobar el binario Forma. Con eso, se
  construyen `kaggle_gpu.py` y `forma3d.py` como módulos de la ARIA única (regla «ARIA es una sola»).

## Corrección (21-dic, tras revisar el repo)
- **Cerebro de respaldo siempre disponible y sin gastar cel = YA EXISTE**: `brain-router.js` usa
  claves GRATIS encadenadas (Gemini, Groq, OpenRouter, Cerebras, Mistral) dentro de la app, sin
  servidor, y rota si una se agota (429). Solo falta **conectar una clave gratis** una vez
  («usar Gemini gratis» en el cel, 2 min). → responde al "¿no gastaría espacio en el cel?": correcto.
- **Kaggle NO es cerebro 24/7**: sesión máx ~12 h, 30 h/sem, y exponer API necesita túnel (frágil,
  contra ToS). Kaggle = **GPU gratis para JOBS pesados**, no un endpoint permanente.

## Qué más se puede hacer con la GPU gratis de Kaggle (investigación)
ARIA lanza un job a Kaggle (API), espera y baja el resultado. Usos reales:
1. **Entrenar/afinar a AURA** con el dataset de KODAMA (preferencias + datos) → LoRA de un modelo
   chico → mejor cerebro propio, sin pagar GPU.
2. **Avatar de AURA con cara** (LivePortrait/SadTalker): foto + voz de ARIA → video hablando.
3. **Voz/oído pesado por lote**: transcribir videos largos con Whisper grande, clonar/mejorar voz.
4. **Generar imágenes/video** (p. ej. para KODAMA o el sitio de nicho) con modelos open.
5. **Renders 3D** (con Forma o Blender headless) para avatar/assets.
6. **Indexar/empacar** modelos GGUF para el cerebro local del cel (cuantizar en GPU, bajar listo).
→ Todo "a pedido": no es 24/7, pero es GPU gratis cuando se necesita, orquestada por ARIA.
