"""ARIA - Manda la clave de IA (Gemini) al celular por el enlace cifrado, para que ASAGI tenga
cerebro nube siempre disponible sin gastar espacio ni que Daniel pegue nada. Se envía una sola vez
por clave (flag con su hash). Corre al arrancar ARIA (ui_shell._calentar).
"""
import hashlib
import os

_DIR = os.path.dirname(os.path.abspath(__file__))
_FLAG = os.path.join(_DIR, ".clave_ia_enviada")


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
