"""ARIA - Manda la clave de IA (Gemini) al celular por el enlace cifrado, para que ASAGI tenga
cerebro nube siempre disponible sin gastar espacio ni que Daniel pegue nada. Se envía una sola vez
por clave (flag con su hash). Corre al arrancar ARIA (ui_shell._calentar).
"""
import hashlib
import os
import re

_DIR = os.path.dirname(os.path.abspath(__file__))
_FLAG = os.path.join(_DIR, ".clave_ia_enviada")
_FLAG_EXTRA = os.path.join(_DIR, ".claves_extra_enviadas")
_ENV = os.path.join(_DIR, ".env")
_RE_GEMINI = re.compile(r"(?:AIzaSy[0-9A-Za-z_\-]{30,45}|AQ\.[0-9A-Za-z_\-]{30,60})")


def tiene_clave():
    try:
        import musa
        return bool((musa._key_gemini() or "").strip())
    except Exception:
        return False


def _escribir_env(key):
    lineas = []
    try:
        if os.path.isfile(_ENV):
            lineas = [l for l in open(_ENV, encoding="utf-8").read().splitlines()
                      if not l.strip().startswith("GEMINI_API_KEY=")]
    except Exception:
        pass
    lineas.append("GEMINI_API_KEY=" + key)
    with open(_ENV, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lineas) + "\n")


def importar_de_portapapeles():
    """Si el portapapeles trae una clave Gemini y no hay una guardada, la deja en .env. -> bool.
    La clave nunca pasa por el chat: la lee ARIA en la PC con Qt."""
    if tiene_clave():
        return False
    try:
        from PyQt5.QtWidgets import QApplication
        app = QApplication.instance()
        txt = (app.clipboard().text() if app else "") or ""
    except Exception:
        return False
    m = _RE_GEMINI.search(txt)
    if not m:
        return False
    try:
        _escribir_env(m.group(0))
        return True
    except Exception:
        return False


def enviar_si_hay():
    """Si hay clave en la PC y no se envió aún, la manda por el enlace. -> dict."""
    try:
        import musa
        import enlace
    except Exception as exc:
        return {"ok": False, "error": "falta musa/enlace: %s" % exc}
    try:
        key = (musa._key_gemini() or "").strip()
    except Exception:
        key = ""
    if not key:
        return {"ok": False, "error": "sin clave en la PC"}
    h = hashlib.sha256(key.encode("utf-8")).hexdigest()[:16]
    try:
        if os.path.isfile(_FLAG) and open(_FLAG, encoding="utf-8").read().strip() == h:
            return {"ok": True, "nota": "ya enviada"}
    except Exception:
        pass
    try:
        if not enlace.vinculado():
            return {"ok": False, "error": "enlace no vinculado"}
        r = enlace.enviar(key, tipo="clave_ia")
    except Exception as exc:
        return {"ok": False, "error": str(exc)}
    if isinstance(r, dict) and r.get("ok"):
        try:
            open(_FLAG, "w", encoding="utf-8").write(h)
        except Exception:
            pass
    return r if isinstance(r, dict) else {"ok": False, "error": "respuesta inesperada"}


def _leer_claves_extra():
    """Lee data/claves_ia.json -> {proveedor: key}. Fuera del repo (solo en la PC)."""
    import json
    rutas = [os.path.join(_DIR, "..", "data", "claves_ia.json"),
             os.path.join(_DIR, "data", "claves_ia.json"),
             os.path.join(os.path.expanduser("~"), ".aria", "claves_ia.json")]
    for r in rutas:
        try:
            if os.path.isfile(r):
                d = json.load(open(r, encoding="utf-8"))
                if isinstance(d, dict):
                    return {str(k).lower(): str(v).strip() for k, v in d.items() if v}
        except Exception:
            pass
    return {}


def clave_extra(proveedor):
    """Devuelve la key compartida de un proveedor (p.ej. 'internlm') para que ARIA también la use."""
    return _leer_claves_extra().get(str(proveedor).lower(), "")


def enviar_claves_extra():
    """Manda por el enlace cada clave de proveedor de claves_ia.json ('internlm: sk-…'),
    una sola vez por clave. ASAGI la aplica sola a sus claves extra. -> dict."""
    try:
        import enlace
    except Exception as exc:
        return {"ok": False, "error": "falta enlace: %s" % exc}
    claves = _leer_claves_extra()
    if not claves:
        return {"ok": False, "error": "sin claves extra"}
    try:
        if not enlace.vinculado():
            return {"ok": False, "error": "enlace no vinculado"}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}
    enviadas = set()
    try:
        if os.path.isfile(_FLAG_EXTRA):
            enviadas = set(open(_FLAG_EXTRA, encoding="utf-8").read().split())
    except Exception:
        pass
    out = {}
    for prov, key in claves.items():
        h = prov + ":" + hashlib.sha256(key.encode("utf-8")).hexdigest()[:12]
        if h in enviadas:
            out[prov] = "ya enviada"
            continue
        try:
            r = enlace.enviar(prov + ": " + key, tipo="clave_ia")
            if isinstance(r, dict) and r.get("ok"):
                enviadas.add(h)
                out[prov] = "enviada"
            else:
                out[prov] = "fallo"
        except Exception as exc:
            out[prov] = "error: %s" % exc
    try:
        open(_FLAG_EXTRA, "w", encoding="utf-8").write("\n".join(sorted(enviadas)))
    except Exception:
        pass
    return {"ok": True, "detalle": out}


if __name__ == "__main__":
    # Auto-prueba PURA (sin red, sin GUI, sin tocar nada): solo lectura de claves extra.
    assert isinstance(_leer_claves_extra(), dict), "claves extra es un dict"
    assert clave_extra("proveedor-inexistente") == "", "clave_extra vacía si no hay"
    assert clave_extra("NVIDIA") == clave_extra("nvidia"), "clave_extra ignora mayúsculas"
    print("clave_ia.py OK — lectura de claves extra (pura)")
