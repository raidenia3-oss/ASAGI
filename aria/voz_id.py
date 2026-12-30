# -*- coding: utf-8 -*-
"""ARIA - Voice ID: ARIA solo obedece comandos de voz que empiecen con la frase de Daniel
(idea de Open Ultron). Candado por frase-clave, no biometría. Paridad con voz-id.js.
Estado en data/voz_id.json: {"on": bool, "frase": str}."""
import json
import os
import re
import unicodedata

FRASE_DEF = "aria"


def _norm(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[¿?¡!.,]+", "", s)
    return re.sub(r"\s+", " ", s).strip()


def _ruta():
    aqui = os.path.dirname(os.path.abspath(__file__))
    for d in (os.path.join(aqui, "data"), os.path.join(aqui, "..", "data")):
        if os.path.isdir(d):
            return os.path.join(d, "voz_id.json")
    return os.path.join(aqui, "data", "voz_id.json")


def _cfg():
    try:
        with open(_ruta(), "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def frase():
    return _norm(_cfg().get("frase") or "") or FRASE_DEF


def activo():
    return bool(_cfg().get("on"))


def configurar(f=None, on=None):
    c = _cfg()
    if f is not None:
        c["frase"] = _norm(f)
    if on is not None:
        c["on"] = bool(on)
    try:
        os.makedirs(os.path.dirname(_ruta()), exist_ok=True)
        with open(_ruta(), "w", encoding="utf-8") as fh:
            json.dump(c, fh, ensure_ascii=False)
    except Exception:
        pass
    return c


def autorizado(texto, f=None):
    n = _norm(texto)
    fr = _norm(f if f is not None else frase())
    if not fr:
        return True
    return n == fr or n.startswith(fr + " ") or n.startswith(fr)


def limpiar(texto, f=None):
    fr = _norm(f if f is not None else frase())
    n = _norm(texto)
    if fr and n.startswith(fr):
        out = re.sub(r"^\s*" + re.escape(fr), "", str(texto).strip(), flags=re.IGNORECASE)
        out = re.sub(r"^[\s,:-]+", "", out).strip()
        return out or str(texto).strip()
    return str(texto).strip()


if __name__ == "__main__":
    assert autorizado("aria apaga la musica", "aria") is True
    assert autorizado("apaga la musica", "aria") is False, "sin la frase, no obedece"
    assert autorizado("ARIA, ¿qué hora es?", "aria") is True, "ignora may/acentos/signos"
    assert limpiar("aria apaga la musica", "aria") == "apaga la musica", "quita la frase"
    assert limpiar("hola", "aria") == "hola"
    assert frase() and FRASE_DEF == "aria"
    print("voz_id.py OK — candado de voz por frase (paridad con JS)")
