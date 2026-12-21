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
