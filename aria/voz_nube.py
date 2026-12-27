# -*- coding: utf-8 -*-
"""ARIA - Voz premium por la nube (Vercel AI Gateway), calidad tipo Rin/NariYume.

Usa la MISMA key de Vercel que ya vive en la PC (data/claves_ia.json -> "vercel"),
asi que no hace falta ninguna credencial nueva ni ningun paso manual. Habla con voces
ElevenLabs / Gemini / fish-audio a traves del endpoint OpenAI-compatible del Gateway.

Escalera "nunca sin voz": nube (premium) -> Piper (local) -> SAPI (Windows).
Si la nube falla por lo que sea (sin red, sin key, modelo caido), devuelve False y
voz_local sigue con Piper/SAPI. La voz nunca tumba ARIA.

Cero dependencias nuevas: urllib (sintesis) + winsound (reproduccion), ambos de la
biblioteca estandar. Se auto-afina: prueba varios (modelo, voz) y recuerda el primero
que funciona en data/voz_nube.json.
"""
import json
import os
import tempfile
import threading
import time
import urllib.request

try:
    import clave_ia as _clave_ia
except Exception:
    _clave_ia = None

_BASE = "https://ai-gateway.vercel.sh/v1/audio/speech"
_lock = threading.Lock()

# Candidatos de modelo, en orden de preferencia (calidad -> gratis). El primero que
# devuelve audio se recuerda. La VOZ se elige por personaje (abajo), no es fija.
_CANDIDATOS = [
    {"model": "elevenlabs/eleven-multilingual-v2"},
    {"model": "google/gemini-3.8-flash-tts"},
    {"model": "fish-audio/s3-pro-free"},
]

# Voz premium por personaje/rol (los mismos personajes de voz_local.py), por modelo.
# ElevenLabs: voice_id de voces stock. Gemini: nombres de voces prearmadas.
# fish-audio: sin seleccion fija (usa su voz por defecto).
_VOCES = {
    "elevenlabs/eleven-multilingual-v2": {
        ("aria", "ciel"): "21m00Tcm4TlvDq8ikWAM",        # Rachel - serena, estandar
        ("aria", "gran_sabio"): "AZnzlk1XvdvUeBnXmlld",  # Domi - firme, autoritaria (el Gran Sabio)
        ("aria", "raphael"): "AZnzlk1XvdvUeBnXmlld",     # Domi - firme
        ("aria", "echidna"): "EXAVITQu4vr4xnSDxMaL",     # Bella - suave, susurrante
        ("aria", "iroha"): "MF3mGyEYCl7XYWbV9V6O",       # Elli - joven, juguetona
        ("aria", "default"): "21m00Tcm4TlvDq8ikWAM",     # Rachel
        ("asagi", "lieselotte"): "AZnzlk1XvdvUeBnXmlld", # Domi - seria
        ("asagi", "asagi_aiba"): "EXAVITQu4vr4xnSDxMaL", # Bella - cercana
        ("asagi", "levi_kazama"): "MF3mGyEYCl7XYWbV9V6O",# Elli - femenina, joven y alegre (ASAGI es ella)
        ("asagi", "default"): "21m00Tcm4TlvDq8ikWAM",    # Rachel
    },
    "google/gemini-3.8-flash-tts": {
        ("aria", "ciel"): "Kore", ("aria", "gran_sabio"): "Charon",
        ("aria", "raphael"): "Charon", ("aria", "echidna"): "Aoede",
        ("aria", "iroha"): "Leda", ("aria", "default"): "Kore",
        ("asagi", "lieselotte"): "Kore", ("asagi", "asagi_aiba"): "Aoede",
        ("asagi", "levi_kazama"): "Leda", ("asagi", "default"): "Kore",
    },
}


def _voz_para(modelo, personaje, rol):
    mapa = _VOCES.get(modelo)
    if not mapa:
        return ""
    p, r = (personaje or "aria").lower(), (rol or "default").lower()
    return mapa.get((p, r)) or mapa.get((p, "default")) or mapa.get(("aria", "default")) or ""


def _dir_datos():
    aqui = os.path.dirname(os.path.abspath(__file__))
    for d in (os.path.join(aqui, "data"), os.path.join(aqui, "..", "data"),
              os.path.expanduser("~/.aria")):
        if os.path.isdir(d):
            return d
    return os.path.join(aqui, "data")


def _ruta_cfg():
    return os.path.join(_dir_datos(), "voz_nube.json")


def _cfg():
    try:
        with open(_ruta_cfg(), "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _guardar_cfg(cfg):
    try:
        os.makedirs(_dir_datos(), exist_ok=True)
        with open(_ruta_cfg(), "w", encoding="utf-8") as f:
            json.dump(cfg, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def _key():
    # 1) key de Vercel distribuida por el enlace / puesta en la PC
    if _clave_ia is not None:
        try:
            k = _clave_ia.clave_extra("vercel")
            if k:
                return k
        except Exception:
            pass
    # 2) variable de entorno de respaldo
    return os.environ.get("VERCEL_AI_GATEWAY_KEY") or os.environ.get("AI_GATEWAY_API_KEY") or ""


def listo():
    """Hay voz de nube si hay key. (La config es opcional: si no, usa los candidatos.)"""
    cfg = _cfg()
    if cfg.get("desactivado"):
        return False
    return bool(_key())


def _candidatos():
    cfg = _cfg()
    # Si ya aprendimos uno que funciona, ponlo primero.
    ok = cfg.get("ultimo_ok")
    lista = list(cfg.get("candidatos") or _CANDIDATOS)
    if ok and ok in lista:
        lista.remove(ok)
        lista.insert(0, ok)
    elif ok:
        lista.insert(0, ok)
    return lista


def _pedir(modelo, voz, texto, key, timeout=20):
    cuerpo = {"model": modelo, "input": texto, "response_format": "wav"}
    if voz:
        cuerpo["voice"] = voz
    datos = json.dumps(cuerpo).encode("utf-8")
    req = urllib.request.Request(_BASE, data=datos, method="POST")
    req.add_header("Authorization", "Bearer " + key)
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        ct = (r.headers.get("Content-Type") or "").lower()
        audio = r.read()
    # Un error del gateway llega como JSON, no como audio.
    if "json" in ct or not audio or audio[:1] == b"{":
        raise ValueError("respuesta no es audio: " + ct)
    return audio


def sintetizar(texto, ruta, personaje="aria", rol="default", timeout=20):
    """Escribe un archivo de audio con la frase, con la voz del personaje. Devuelve el
    candidato usado o None."""
    key = _key()
    if not key:
        return None
    for cand in _candidatos():
        modelo = cand.get("model")
        voz = _voz_para(modelo, personaje, rol)
        try:
            audio = _pedir(modelo, voz, texto, key, timeout)
        except Exception:
            continue
        with open(ruta, "wb") as f:
            f.write(audio)
        cfg = _cfg()
        cfg["ultimo_ok"] = {"model": modelo}
        _guardar_cfg(cfg)
        return cand
    return None


def decir_frase(texto, sigue=lambda: True, velocidad=1.0, personaje="aria", rol="default"):
    """Sintetiza por la nube y reproduce. Devuelve True si sono; False para que
    voz_local caiga a Piper/SAPI. `sigue() -> False` corta la reproduccion."""
    texto = (texto or "").strip()
    if not texto or not listo():
        return False
    import winsound
    with _lock:
        fd, ruta = tempfile.mkstemp(suffix=".wav", prefix="aria_nube_")
        os.close(fd)
        try:
            if sintetizar(texto, ruta, personaje, rol) is None:
                return False
            if not sigue():
                return True
            winsound.PlaySound(ruta, winsound.SND_FILENAME | winsound.SND_ASYNC)
            # Espera aproximada por tamano del wav (no bloquea si lo cortan).
            try:
                import wave
                with wave.open(ruta, "rb") as w:
                    dur = w.getnframes() / float(w.getframerate() or 22050)
            except Exception:
                dur = max(1.0, len(texto) / 14.0)
            fin = time.time() + dur + 0.15
            while time.time() < fin:
                if not sigue():
                    winsound.PlaySound(None, 0)
                    return True
                time.sleep(0.05)
            return True
        except Exception:
            return False
        finally:
            try:
                os.remove(ruta)
            except Exception:
                pass


if __name__ == "__main__":
    # Autoprueba pura (sin red): la logica de config y seleccion funciona en seco.
    assert isinstance(_CANDIDATOS, list) and _CANDIDATOS
    cands = _candidatos()
    assert cands and all("model" in c for c in cands)
    # Voz por personaje: distinta para echidna (susurrante) vs iroha (juguetona), y fallback.
    el = "elevenlabs/eleven-multilingual-v2"
    assert _voz_para(el, "aria", "echidna") != _voz_para(el, "aria", "iroha"), "cada personaje, su voz"
    assert _voz_para(el, "asagi", "levi_kazama") != _voz_para(el, "aria", "ciel"), "ASAGI distinto de ARIA"
    assert _voz_para(el, "aria", "desconocido"), "rol desconocido cae a la voz por defecto"
    assert _voz_para("modelo/inexistente", "aria", "ciel") == "", "modelo sin mapa -> sin voz fija"
    # Sin key -> no listo, decir_frase devuelve False sin reventar.
    if not _key():
        assert listo() is False
        assert decir_frase("hola") is False
    print("voz_nube OK: candidatos=%d, listo=%s" % (len(cands), listo()))
