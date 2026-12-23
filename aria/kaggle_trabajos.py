"""ARIA - Trabajos listos para la GPU gratis de Kaggle (usa kaggle_gpu.py para lanzarlos).
Cada generador devuelve el CÓDIGO Python que correrá en la T4 de Kaggle. Las funciones que arman
el código son PURAS y testeables; el lanzamiento lo hace kaggle_gpu.lanzar().

Opciones (todas las que pidió Daniel):
  imagen      -> genera una imagen desde texto (SDXL-Turbo).           [listo]
  video       -> clip corto desde texto (modelo open).                 [v1]
  entrena     -> afina a AURA (LoRA) con el dataset de KODAMA.         [v1, necesita el .jsonl]
  cara        -> avatar que habla (LivePortrait): foto + voz -> video. [v1, necesita foto+audio]
  transcribe  -> Whisper grande sobre un audio/video largo.           [v1, necesita el archivo]
  forma3d     -> modelo 3D con Forma (Rust) desde una descripción.     [v1]
  escala      -> sube resolución y quita ruido (Real-ESRGAN anime).    [listo, URL de imagen]
  interpolar  -> video más fluido metiendo frames (RIFE).             [v1, URL de video]
  modelo3d    -> una foto -> modelo 3D con textura (TripoSR).          [v1, URL de foto]
"""

_SALIDA = "/kaggle/working"


def _esc(s):
    """Mete texto como literal Python seguro. PURO."""
    return repr(str(s or ""))


def imagen(prompt):
    """Genera una imagen desde texto con SDXL-Turbo (1 paso, rápido en T4). Necesita internet ON."""
    return (
        "import subprocess,sys\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','diffusers','transformers','accelerate'])\n"
        "import torch\n"
        "from diffusers import AutoPipelineForText2Image\n"
        "pipe=AutoPipelineForText2Image.from_pretrained('stabilityai/sdxl-turbo',torch_dtype=torch.float16,variant='fp16').to('cuda')\n"
        "img=pipe(prompt=" + _esc(prompt) + ",num_inference_steps=1,guidance_scale=0.0).images[0]\n"
        "img.save('" + _SALIDA + "/imagen.png')\n"
        "print('OK imagen -> imagen.png')\n"
    )


def video(prompt):
    """Clip corto desde texto (Zeroscope/AnimateDiff). v1."""
    return (
        "import subprocess,sys\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','diffusers','transformers','accelerate','imageio','imageio-ffmpeg'])\n"
        "import torch\n"
        "from diffusers import DiffusionPipeline\n"
        "from diffusers.utils import export_to_video\n"
        "p=DiffusionPipeline.from_pretrained('cerspense/zeroscope_v2_576w',torch_dtype=torch.float16).to('cuda')\n"
        "frames=p(" + _esc(prompt) + ",num_frames=24).frames[0]\n"
        "export_to_video(frames,'" + _SALIDA + "/video.mp4',fps=8)\n"
        "print('OK video -> video.mp4')\n"
    )


def entrena(dataset_jsonl, base="unsloth/Qwen2.5-0.5B-Instruct"):
    """Afina a AURA (LoRA) con el dataset de KODAMA (líneas JSONL embebidas). v1."""
    return (
        "import subprocess,sys,json,os\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','unsloth','trl','peft','datasets'])\n"
        "DATA=" + _esc(dataset_jsonl) + "\n"
        "open('d.jsonl','w',encoding='utf-8').write(DATA)\n"
        "from unsloth import FastLanguageModel\n"
        "from datasets import load_dataset\n"
        "from trl import SFTTrainer\n"
        "from transformers import TrainingArguments\n"
        "m,tok=FastLanguageModel.from_pretrained(" + _esc(base) + ",max_seq_length=1024,load_in_4bit=True)\n"
        "m=FastLanguageModel.get_peft_model(m,r=16,lora_alpha=16,target_modules=['q_proj','k_proj','v_proj','o_proj'])\n"
        "ds=load_dataset('json',data_files='d.jsonl',split='train')\n"
        "def fmt(e):\n"
        "    t=e.get('texto') or e.get('pregunta') or ''\n"
        "    r=e.get('mejor') or e.get('elegida') or ''\n"
        "    return {'text': (str(t)+'\\n'+str(r)).strip()}\n"
        "ds=ds.map(fmt)\n"
        "tr=SFTTrainer(model=m,tokenizer=tok,train_dataset=ds,dataset_text_field='text',max_seq_length=1024,args=TrainingArguments(per_device_train_batch_size=2,gradient_accumulation_steps=4,warmup_steps=5,max_steps=60,learning_rate=2e-4,fp16=True,logging_steps=5,output_dir='out'))\n"
        "tr.train()\n"
        "m.save_pretrained_gguf('" + _SALIDA + "/aura-lora',tok,quantization_method='q4_k_m')\n"
        "print('OK LoRA -> aura-lora (GGUF listo para el cel)')\n"
    )


def cara(foto_url, audio_url):
    """Avatar que habla (LivePortrait) desde una foto + un audio. v1 (requiere URLs accesibles)."""
    return (
        "import subprocess,sys,os\n"
        "subprocess.run(['git','clone','--depth','1','https://github.com/KwaiVGI/LivePortrait'])\n"
        "os.chdir('LivePortrait')\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','-r','requirements.txt'])\n"
        "subprocess.run(['wget','-q','-O','foto.png'," + _esc(foto_url) + "])\n"
        "subprocess.run(['wget','-q','-O','voz.wav'," + _esc(audio_url) + "])\n"
        "subprocess.run([sys.executable,'inference.py','-s','foto.png','-d','voz.wav'])\n"
        "subprocess.run(['bash','-c','cp -r animations/* " + _SALIDA + "/ 2>/dev/null || true'])\n"
        "print('OK avatar -> revisa el mp4 en la salida')\n"
    )


def transcribe(audio_url, modelo="large-v3"):
    """Whisper grande sobre un audio/video largo. v1."""
    return (
        "import subprocess,sys\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','faster-whisper'])\n"
        "subprocess.run(['wget','-q','-O','audio.bin'," + _esc(audio_url) + "])\n"
        "from faster_whisper import WhisperModel\n"
        "wm=WhisperModel(" + _esc(modelo) + ",device='cuda',compute_type='float16')\n"
        "segs,_=wm.transcribe('audio.bin')\n"
        "open('" + _SALIDA + "/texto.txt','w',encoding='utf-8').write(' '.join(s.text for s in segs))\n"
        "print('OK transcripción -> texto.txt')\n"
    )


def forma3d(descripcion):
    """Modelo 3D con Forma (Rust) desde una descripción. v1."""
    return (
        "import subprocess,sys\n"
        "subprocess.run(['bash','-c','curl -fsSL https://sh.rustup.rs | sh -s -- -y'])\n"
        "subprocess.run(['bash','-c','source $HOME/.cargo/env && cargo install forma-3d || pip install -q forma-3d'])\n"
        "DESC=" + _esc(descripcion) + "\n"
        "open('" + _SALIDA + "/descripcion.txt','w',encoding='utf-8').write(DESC)\n"
        "print('Forma instalado. Pipe de la descripción pendiente de afinar en la 1a corrida real.')\n"
    )


def escala(img_url):
    """Sube resolución y quita ruido de una imagen (Real-ESRGAN, modelo anime x4). [listo]
    Idea robada de los reels Real-ESRGAN/waifu2x. Ideal para arte de KODAMA y fotos."""
    return (
        "import subprocess,sys,os\n"
        "subprocess.run(['git','clone','--depth','1','https://github.com/xinntao/Real-ESRGAN'])\n"
        "os.chdir('Real-ESRGAN')\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','basicsr','facexlib','gfpgan'])\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','-r','requirements.txt'])\n"
        "subprocess.run([sys.executable,'setup.py','develop'])\n"
        "subprocess.run(['wget','-q','-O','in.png'," + _esc(img_url) + "])\n"
        # modelo '..._anime_6B' = pensado para arte/anime; --outscale 4 = 4x más grande
        "subprocess.run([sys.executable,'inference_realesrgan.py','-n','RealESRGAN_x4plus_anime_6B','-i','in.png','-o','" + _SALIDA + "','--outscale','4'])\n"
        "print('OK escalada -> revisa el PNG x4 en la salida')\n"
    )


def interpolar(video_url, factor="4"):
    """Hace un video más fluido metiendo frames intermedios (RIFE). Sirve para slow-mo o 60fps. [v1]
    Idea robada del reel RIFE (ECCV2022). factor '4' = 4x más frames."""
    return (
        "import subprocess,sys,os\n"
        "subprocess.run(['git','clone','--depth','1','https://github.com/hzwer/Practical-RIFE'])\n"
        "os.chdir('Practical-RIFE')\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','-r','requirements.txt'])\n"
        "subprocess.run(['wget','-q','-O','in.mp4'," + _esc(video_url) + "])\n"
        # la 1a corrida baja los pesos del modelo (train_log); si falla, se baja a mano una vez
        "subprocess.run([sys.executable,'inference_video.py','--multi'," + _esc(factor) + ",'--video','in.mp4'])\n"
        "subprocess.run(['bash','-c','cp *_*X_*.mp4 " + _SALIDA + "/ 2>/dev/null || cp *.mp4 " + _SALIDA + "/ 2>/dev/null || true'])\n"
        "print('OK video fluido -> revisa el mp4 en la salida')\n"
    )


def modelo3d(foto_url):
    """Convierte UNA foto en un modelo 3D con textura (TripoSR, rápido en T4). [v1]
    Idea robada de Hunyuan3D. Complementa forma3d (que parte de texto)."""
    return (
        "import subprocess,sys,os\n"
        "subprocess.run(['git','clone','--depth','1','https://github.com/VAST-AI-Research/TripoSR'])\n"
        "os.chdir('TripoSR')\n"
        "subprocess.run([sys.executable,'-m','pip','install','-q','-r','requirements.txt'])\n"
        "subprocess.run(['wget','-q','-O','obj.png'," + _esc(foto_url) + "])\n"
        "subprocess.run([sys.executable,'run.py','obj.png','--output-dir','" + _SALIDA + "','--model-save-format','obj'])\n"
        "print('OK 3D -> revisa el .obj con textura en la salida')\n"
    )


GENERADORES = {
    "imagen": imagen, "video": video, "entrena": entrena,
    "cara": cara, "transcribe": transcribe, "forma3d": forma3d,
    "escala": escala, "interpolar": interpolar, "modelo3d": modelo3d,
}


def generar(tipo, **kw):
    """Devuelve (codigo, titulo) para un tipo de trabajo. PURO."""
    g = GENERADORES.get(tipo)
    if not g:
        return None, None
    import inspect
    args = {k: kw[k] for k in inspect.signature(g).parameters if k in kw}
    return g(**args), "AURA " + tipo
