# -*- coding: utf-8 -*-
"""AURA - Generación de video por GPU en la nube (Modal), SIN la PC de Daniel.
Reemplaza a "WanGP en Kaggle": aquí el video se hace en Modal (workspace raidenia3-oss,
entorno ARIA-ASAGI), que tiene GPU y crédito gratis mensual.

Modelo: LTX-Video (texto -> video, ligero y rápido, open-weights) vía diffusers.

Desplegar (un comando, en la PC de Daniel o donde sea con el modal CLI autenticado):
    modal deploy modal/aura_video.py

Generar un clip (después de desplegar):
    modal run modal/aura_video.py --prompt "una ciudad neón de noche, estilo anime" --segundos 4

El primer uso baja el modelo (unos minutos, una sola vez; queda cacheado en un Volume).
Gasta crédito de GPU de Modal mientras renderiza; en reposo no gasta.
"""
import modal

app = modal.App("aura-video")

# Imagen con torch + diffusers para LTX-Video.
imagen = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install(
        "torch==2.5.1",
        "diffusers==0.32.2",
        "transformers==4.48.0",
        "accelerate==1.2.1",
        "imageio==2.36.1",
        "imageio-ffmpeg==0.5.1",
        "sentencepiece==0.2.0",
    )
)

# Volume para cachear los pesos del modelo entre ejecuciones (no re-descargar).
cache = modal.Volume.from_name("aura-video-cache", create_if_missing=True)
MODELO = "Lightricks/LTX-Video"


@app.function(image=imagen, gpu="A10G", timeout=60 * 20, volumes={"/cache": cache})
def generar(prompt: str, segundos: int = 4, fps: int = 24, semilla: int = 0) -> bytes:
    """Genera un video corto desde texto y devuelve los bytes del .mp4."""
    import os
    os.environ["HF_HOME"] = "/cache/hf"
    import torch
    from diffusers import LTXPipeline
    from diffusers.utils import export_to_video

    pipe = LTXPipeline.from_pretrained(MODELO, torch_dtype=torch.bfloat16)
    pipe.to("cuda")
    n_frames = max(16, min(int(segundos * fps), 257))
    g = torch.Generator(device="cuda").manual_seed(int(semilla))
    out = pipe(
        prompt=prompt,
        negative_prompt="worst quality, blurry, distorted, watermark, text",
        width=704, height=480, num_frames=n_frames, num_inference_steps=40, generator=g,
    )
    ruta = "/tmp/aura_clip.mp4"
    export_to_video(out.frames[0], ruta, fps=fps)
    with open(ruta, "rb") as f:
        return f.read()


@app.local_entrypoint()
def main(prompt: str = "una ciudad neón de noche, estilo anime, lluvia suave", segundos: int = 4):
    datos = generar.remote(prompt, segundos)
    salida = "aura_clip.mp4"
    with open(salida, "wb") as f:
        f.write(datos)
    print("Listo:", salida, "(%d KB)" % (len(datos) // 1024))
