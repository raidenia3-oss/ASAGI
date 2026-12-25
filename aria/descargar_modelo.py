"""ARIA — descarga automática del modelo local (GGUF) para el cerebro offline.

El cerebro local (brain_engine.py, llama.cpp) necesita un archivo .gguf. Si no hay
ninguno, ARIA lo baja sola en segundo plano desde Hugging Face (la PC tiene internet),
sin que Daniel haga nada. Modelo por defecto: Qwen2.5-1.5B-Instruct Q4 (~1.1 GB), que
corre bien en CPU sin GPU. Con descarga reanudable (.part) y sin dependencias nuevas
(solo urllib). Respeta las reglas: nada de servidores, nada manual.
"""
import os
import sys
import urllib.request

# Modelos candidatos en orden de preferencia (mejor calidad en CPU primero). ARIA baja el PRIMERO
# que descargue bien; el último es el respaldo conocido (siempre funciona), así el cerebro nunca queda vacío.
# Todos corren en CPU sin GPU y los auto-descubre aria_va_core (busca cualquier *.gguf).
MODELOS = [
    # Qwen3-4B: gran salto de calidad, ~2.4 GB, buen tok/s en CPU moderna.
    ("qwen3-4b-instruct-q4_k_m.gguf",
     "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf?download=true"),
    # Phi-4-mini (3.8B): el "punto dulce" de CPU (15–25 tok/s), ~2.5 GB.
    ("phi-4-mini-instruct-q4_k_m.gguf",
     "https://huggingface.co/unsloth/Phi-4-mini-instruct-GGUF/resolve/main/Phi-4-mini-instruct-Q4_K_M.gguf?download=true"),
    # Respaldo conocido (lo que ya usaba): Qwen2.5-1.5B, ~1.1 GB. Garantiza cerebro.
    ("qwen2.5-1.5b-instruct-q4.gguf",
     "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf?download=true"),
]
# Compatibilidad: algunos módulos antiguos importan NOMBRE/URL.
NOMBRE, URL = MODELOS[0]
_UA = "ARIA-ASAGI/1.0 (+local-brain)"


def _dirs(here):
    return [
        os.path.join(here, "models"),
        os.path.join(here, "..", "..", "ARIA_APP", "models"),
        os.path.join(os.path.expanduser("~"), ".aria", "models"),
    ]


def hay_modelo(here):
    """True si ya existe cualquier *.gguf en las carpetas de modelos."""
    import glob
    for d in _dirs(here):
        if glob.glob(os.path.join(d, "*.gguf")):
            return True
    return False


def _carpeta_destino(here):
    # Prefiere ARIA_APP/models (donde ARIA se instala); si no, ~/.aria/models.
    for d in (_dirs(here)[1], os.path.join(os.path.expanduser("~"), ".aria", "models"), _dirs(here)[0]):
        try:
            os.makedirs(d, exist_ok=True)
            return d
        except Exception:
            continue
    return _dirs(here)[0]


def descargar(dest, url=URL, log=print):
    """Descarga el GGUF a `dest` con reanudación. Devuelve la ruta final o None."""
    parcial = dest + ".part"
    ya = os.path.getsize(parcial) if os.path.isfile(parcial) else 0
    req = urllib.request.Request(url, headers={"User-Agent": _UA})
    if ya:
        req.add_header("Range", "bytes=%d-" % ya)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            total = ya + int(r.headers.get("Content-Length", 0) or 0)
            modo = "ab" if (ya and r.status == 206) else "wb"
            if modo == "wb":
                ya = 0
            bajado = ya
            ultimo = -10
            with open(parcial, modo) as f:
                while True:
                    trozo = r.read(1 << 20)  # 1 MB
                    if not trozo:
                        break
                    f.write(trozo)
                    bajado += len(trozo)
                    if total:
                        pct = int(bajado * 100 / total)
                        if pct >= ultimo + 10:
                            ultimo = pct
                            log("[modelo] %d%% (%d/%d MB)" % (pct, bajado >> 20, total >> 20))
        os.replace(parcial, dest)
        log("[modelo] listo: %s" % dest)
        return dest
    except Exception as e:
        log("[modelo] fallo la descarga: %s" % e)
        return None


def asegurar(here, log=print):
    """Si no hay modelo local, baja el mejor candidato que descargue bien. Devuelve ruta o None."""
    if hay_modelo(here):
        return None
    carpeta = _carpeta_destino(here)
    for nombre, url in MODELOS:
        dest = os.path.join(carpeta, nombre)
        log("[modelo] no hay cerebro local; probando %s (una sola vez)…" % nombre)
        r = descargar(dest, url=url, log=log)
        if r:
            return r
        log("[modelo] no se pudo con %s; intento el siguiente candidato…" % nombre)
    log("[modelo] ningún candidato se pudo descargar; reintentaré en el próximo arranque.")
    return None


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    r = asegurar(here)
    sys.exit(0 if (r or hay_modelo(here)) else 1)
