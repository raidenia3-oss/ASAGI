"""ARIA - GPU gratis de Kaggle (2x T4, ~30 h/semana). NO es un cerebro 24/7: es un OBRERO para
trabajos pesados puntuales (entrenar a AURA con el dataset de KODAMA, avatar LivePortrait, voz/video,
renders 3D). ARIA sube un "kernel" (notebook/script) por la API de Kaggle, espera y baja el resultado.

Reglas: corre en la PC (ARIA ya tiene acceso). Sin servidores propios; solo llama a la API de Kaggle.
Las credenciales (kaggle.json) las baja Daniel una vez desde su navegador; aquí se localizan e instalan
solas en ~/.kaggle. La parte PURA (metadata, localizar, parseo) es testeable; lo demás toca disco/CLI.
"""
import json
import os
import shutil
import subprocess
import time

KAGGLE_DIR = os.path.join(os.path.expanduser("~"), ".kaggle")
KAGGLE_JSON = os.path.join(KAGGLE_DIR, "kaggle.json")


# ---------- credenciales ----------
def _candidatos():
    """Lugares donde pudo caer el kaggle.json descargado. PURO (solo arma rutas)."""
    home = os.path.expanduser("~")
    return [
        KAGGLE_JSON,
        os.path.join(home, "Downloads", "kaggle.json"),
        os.path.join(home, "Descargas", "kaggle.json"),
        os.path.join(home, "Downloads", "AURA", "kaggle.json"),
    ]


def instalar_credenciales():
    """Busca kaggle.json en Descargas/etc. y lo deja en ~/.kaggle/ (chmod 600). -> ruta | None."""
    if os.path.isfile(KAGGLE_JSON):
        _chmod600(KAGGLE_JSON)
        return KAGGLE_JSON
    for c in _candidatos():
        if c != KAGGLE_JSON and os.path.isfile(c):
            os.makedirs(KAGGLE_DIR, exist_ok=True)
            try:
                shutil.copy2(c, KAGGLE_JSON)
                _chmod600(KAGGLE_JSON)
                return KAGGLE_JSON
            except Exception:
                return None
    return None


def _chmod600(p):
    try:
        os.chmod(p, 0o600)
    except Exception:
        pass


def usuario():
    """Lee el usuario de Kaggle del kaggle.json. -> str | None."""
    try:
        with open(KAGGLE_JSON, encoding="utf-8") as fh:
            return json.load(fh).get("username")
    except Exception:
        return None


def disponible():
    """¿Están el paquete kaggle y las credenciales listas?"""
    if not instalar_credenciales():
        return False
    try:
        import kaggle  # noqa: F401
        return True
    except Exception:
        return False


# ---------- metadata del kernel (PURO) ----------
def slug_nuevo(prefijo="aura-job"):
    return "%s-%s" % (prefijo, time.strftime("%Y%m%d-%H%M%S"))


def metadata(user, slug, titulo, code_file="main.py", gpu=True, internet=True):
    """kernel-metadata.json para `kaggle kernels push`. PURO y testeable."""
    return {
        "id": "%s/%s" % (user, slug),
        "title": titulo[:50],
        "code_file": code_file,
        "language": "python",
        "kernel_type": "script",
        "is_private": True,
        "enable_gpu": bool(gpu),
        "enable_internet": bool(internet),
        "dataset_sources": [],
        "competition_sources": [],
        "kernel_sources": [],
    }


# ---------- correr un trabajo (toca disco/CLI) ----------
def _kaggle(*args):
    return subprocess.run(["kaggle", *args], capture_output=True, text=True, timeout=120)


def lanzar(codigo, titulo="AURA job", gpu=True, internet=True, carpeta=None):
    """Sube un script Python a Kaggle como kernel y lo ejecuta. -> {ok, ref|error}."""
    if not disponible():
        return {"ok": False, "error": "Falta kaggle.json o el paquete kaggle. Baja el token desde tu navegador (ya lo hice) o di «instala extras»."}
    user = usuario()
    if not user:
        return {"ok": False, "error": "No pude leer tu usuario de Kaggle de kaggle.json."}
    slug = slug_nuevo()
    carpeta = carpeta or os.path.join(os.path.expanduser("~"), ".aria_kaggle", slug)
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, "main.py"), "w", encoding="utf-8") as fh:
        fh.write(codigo)
    with open(os.path.join(carpeta, "kernel-metadata.json"), "w", encoding="utf-8") as fh:
        json.dump(metadata(user, slug, titulo, "main.py", gpu, internet), fh)
    try:
        r = _kaggle("kernels", "push", "-p", carpeta)
    except Exception as exc:
        return {"ok": False, "error": "No pude subir el kernel: %s" % exc}
    if r.returncode != 0:
        return {"ok": False, "error": (r.stderr or r.stdout or "error al subir").strip()[:300]}
    return {"ok": True, "ref": "%s/%s" % (user, slug), "carpeta": carpeta}


def estado(ref):
    """Estado del kernel: queued/running/complete/error. -> str."""
    try:
        r = _kaggle("kernels", "status", ref)
        return (r.stdout or r.stderr or "").strip()[:200]
    except Exception as exc:
        return "error: %s" % exc


def esperar(ref, timeout_min=15, cada=20):
    """Sondea hasta que el kernel termine. -> estado final (str)."""
    fin = time.time() + timeout_min * 60
    ult = ""
    while time.time() < fin:
        ult = estado(ref)
        low = ult.lower()
        if "complete" in low or "error" in low or "cancel" in low:
            return ult
        time.sleep(cada)
    return ult or "tiempo agotado"


def bajar_salida(ref, destino):
    """Baja los archivos de salida del kernel a 'destino'. -> {ok, destino|error}."""
    try:
        os.makedirs(destino, exist_ok=True)
        r = _kaggle("kernels", "output", ref, "-p", destino)
        if r.returncode != 0:
            return {"ok": False, "error": (r.stderr or r.stdout or "").strip()[:200]}
        return {"ok": True, "destino": destino}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}


# Prueba de humo: corre nvidia-smi en la GPU gratis para confirmar que todo funciona.
PRUEBA = "import subprocess\nprint(subprocess.run(['nvidia-smi'],capture_output=True,text=True).stdout)\n"
