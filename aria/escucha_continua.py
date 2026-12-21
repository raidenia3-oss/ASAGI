"""ARIA - Escucha continua / modo reunión (idea de Omi). Graba el micrófono con MCI (lo que trae
Windows), transcribe con whisper (dictado_pc) y resume con escucha_resumen. Sin servidores ni deps
nuevas (reusa faster-whisper y el grabador que ya tiene ARIA). parsear es PURO y testeable.
"""
import os
import re
import tempfile
import unicodedata

_ALIAS = "aria_reunion"


def _norm(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[¿?¡!.,]+", "", s)).strip()


def parsear(texto):
    """PURO: -> {'on': True|False} | None."""
    n = _norm(texto)
    if re.match(r"^(graba (la )?reunion|modo reunion|escucha (y anota|la reunion|la charla)|anota (la )?reunion|empieza a (escuchar y )?resumir|oye y resume)$", n):
        return {"on": True}
    if re.match(r"^(termina (la )?reunion|ya termino|deja de grabar|corta la reunion|fin de (la )?reunion|ya resume|resume lo que oiste)$", n):
        return {"on": False}
    return None


class EscuchaContinua:
    """avisar(texto) muestra mensajes en ARIA mientras graba."""

    def __init__(self, avisar=None):
        self.avisar = avisar or (lambda t: None)
        self.grabando = False

    def iniciar(self):
        if os.name != "nt":
            self.avisar("🎙 La escucha continua por micrófono es de la PC (ARIA)."); return False
        try:
            import dictado_pc as d
        except Exception:
            self.avisar("🎙 Me falta el oído (whisper). Lo instalo solo; reintenta en unos minutos."); return False
        if not d.disponible():
            self.avisar("🎙 Aún instalo el oído (whisper). En unos minutos ya grabo la reunión."); return False
        if self.grabando:
            self.avisar("🎙 Ya estoy en la reunión. Cuando termines di «ya resume»."); return True
        try:
            d._mci("close " + _ALIAS)
        except Exception:
            pass
        d._mci("open new type waveaudio alias " + _ALIAS)
        try:
            d._mci("set %s bitspersample 16 samplespersec 16000 channels 1" % _ALIAS)
        except Exception:
            pass
        d._mci("record " + _ALIAS)
        self.grabando = True
        self.avisar("🎙 Anotando la reunión. Habla normal; cuando termines di «ya resume» y te dejo el resumen con los pendientes.")
        return True

    def detener(self):
        """Para, transcribe y resume. -> dict de escucha_resumen.procesar (con 'transcripcion'), o {'error':…} / None."""
        if not self.grabando:
            return None
        self.grabando = False
        import dictado_pc as d
        import escucha_resumen as er
        fd, wav = tempfile.mkstemp(suffix=".wav", prefix="aria_reunion_"); os.close(fd)
        try:
            d._mci("stop " + _ALIAS)
            d._mci('save %s "%s"' % (_ALIAS, wav))
            d._mci("close " + _ALIAS)
            texto = d.transcribir(wav)
        except Exception as exc:
            return {"error": str(exc)}
        finally:
            if os.path.isfile(wav):
                try:
                    os.remove(wav)
                except Exception:
                    pass
        if not texto or len(texto) < 15:
            return {"vacio": True, "transcripcion": texto or ""}
        res = er.procesar(texto, "reunión")
        res["transcripcion"] = texto
        return res

    def esta_activo(self):
        return self.grabando
