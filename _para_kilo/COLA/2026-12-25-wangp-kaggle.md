<!-- piloto: gpu -->
# TAREA para Kilo — Notebook de video anime en Kaggle (WanGP + LTX-2.5)

**Por qué es tuya:** necesita **GPU** (Kaggle) para correr y verificar; Claude no tiene GPU, no puede probarlo. Meta estrella de Daniel: generar clips/tráilers tipo anime gratis. (Ver `docs/INVESTIGACION-2026-12-25.md`.)

**Depende de:** `2026-12-24-kaggle-token.md` (el `kaggle.json`). Si aún no está, hazla primero.

## Qué hacer
Crear un **notebook de Kaggle** (y guardarlo en el repo en `aria/video/wangp_kaggle.ipynb` o `.py` para referencia) que:

1. Active la **GPU gratis** de Kaggle (T4).
2. Instale **WanGP (Wan2GP)** de DeepBeepMeep: `github.com/banodoco/Wan2GP` (seguir su README; trae instalador).
3. Cargue **LTX-2.5** (video + audio en una sola pasada, quant FP8 — el más eficiente para GPU-poor). Si no entra en la T4 (16 GB), usar la variante distilled/FP8 más chica de LTX-2, o **Wan 2.2** como alternativa.
4. Exponga una función simple: `generar(prompt, segundos=5, salida="clip.mp4")` que reciba el prompt (lo mandará ARIA) y deje el `.mp4` descargable.
5. Prueba real (TÚ, con GPU): generar 1 clip corto de ejemplo (ej. "neon city night, anime style, slow pan") y confirmar que el `.mp4` se crea y se ve.

## Integración con AURA (después, si el clip sale bien)
- ARIA manda el prompt y recibe el `.mp4` (por el enlace o por Kaggle API con el token).
- El clip puede ir a reels / al sitio AnimeVerse.

## Reglas
- Todo en **capa gratis** (Kaggle). Sin pagar nada.
- Nada de modelos que pidan 60–80 GB VRAM (HunyuanVideo, Wan 720p full): no entran en Kaggle gratis.
- Si publicas algo hecho con esto, confírmalo con Daniel (regla 9).

Cuando termine y el clip se vea, mueve este archivo a `_para_kilo/hechos/`.
