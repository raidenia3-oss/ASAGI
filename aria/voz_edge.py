# -*- coding: utf-8 -*-
"""ARIA - Voz local/online con edge-tts (voces de Microsoft, gratuito, sin servidores).

edge-tts usa el servicio de TTS de Microsoft Edge a traves de HTTP (salida a
internet desde una skill de red, stdlib subyacente). No abre puertos, no corre
servidores, no necesita cuenta ni API key. Funciona online; si no hay red,
falla cerrado y se puede usar voz_local (pyttsx3, SAPI) como fallback.

Voces por personaje (ARIA vs ASAGI):
  ARIA (Ciel/Gran Sabio/Rafael + Echidna + Iroha Kohinata):
    - es-ES-ElviraNeural (femenina, clara, analitica) -> Ciel/Gran Sabio
    - es-ES-AbrilNeural (femenina, mas suave/curiosa)  -> Echidna
    - es-ES-AlvaroNeural (masculina, juguetona)         -> Iroha (opcional)
  ASAGI (Lieselotte Sherlock + Asagi Aiba + Levi Kazama):
    - es-ES-ElviraNeural (detective, seria, deductiva)  -> Lieselotte
    - es-ES-AbrilNeural (companera, cercana, leal)      -> Asagi Aiba
    - es-ES-AlvaroNeural (alegre, vibrante)             -> Levi Kazama
"""
import os
import asyncio
import tempfile

_EDGE_TTS_OK = False
try:
    import edge_tts  # noqa: F401
    _EDGE_TTS_OK = True
except Exception:
    pass

# Voces por personaje y rol
VOZ_ARIA_CIEL = "es-ES-ElviraNeural"      # analitica, clara, control freak
VOZ_ARIA_ECHIDNA = "es-ES-AbrilNeural"    # curiosa, perspicaz, susurrante
VOZ_ARIA_IROHA = "es-ES-AlvaroNeural"     # juguetona, picara
VOZ_ASAGI_LIESELOTTE = "es-ES-ElviraNeural"  # detective, deductiva
VOZ_ASAGI_ASAGI_AIBA = "es-ES-AbrilNeural"   # leal, companera cercana
VOZ_ASAGI_LEVI_KAZAMA = "es-ES-AlvaroNeural" # alegre, juguetona, vibrante

_VOZ_POR_PERSONAJE = {
    ("aria", "ciel"): VOZ_ARIA_CIEL,
    ("aria", "gran_sabio"): VOZ_ARIA_CIEL,
    ("aria", "raphael"): VOZ_ARIA_CIEL,
    ("aria", "echidna"): VOZ_ARIA_ECHIDNA,
    ("aria", "iroha"): VOZ_ARIA_IROHA,
    ("aria", "default"): VOZ_ARIA_CIEL,
    ("asagi", "lieselotte"): VOZ_ASAGI_LIESELOTTE,
    ("asagi", "asagi_aiba"): VOZ_ASAGI_ASAGI_AIBA,
    ("asagi", "levi_kazama"): VOZ_ASAGI_LEVI_KAZAMA,
    ("asagi", "default"): VOZ_ASAGI_ASAGI_AIBA,
}


def disponible():
    return _EDGE_TTS_OK


def voz_para(personaje, rol="default"):
    """Devuelve el ID de voz de edge-tts para el personaje/rol dado."""
    clave = (personaje.lower(), rol.lower())
    return _VOZ_POR_PERSONAJE.get(clave, _VOZ_POR_PERSONAJE.get(("aria", "default")))


async def _sintetizar(texto, voz, ruta_salida):
    communicate = edge_tts.Communicate(texto, voz)
    await communicate.save(ruta_salida)


def hablar(texto, personaje="aria", rol="default", reproducir=True):
    """Sintetiza `texto` con la voz del personaje/rol y guarda un WAV local.

    Devuelve {"ok": True, "wav": ruta} o {"error": ...}.
    """
    texto = (texto or "").strip()
    if not texto:
        return {"error": "nada que decir"}
    if not disponible():
        return {"error": "edge-tts no instalado (ya esta en el venv) o no importable"}
    voz = voz_para(personaje, rol)
    try:
        import edge_tts
    except Exception as exc:
        return {"error": "no se pudo importar edge-tts: %s" % exc}
    tmpdir = tempfile.gettempdir()
    ruta_salida = os.path.join(tmpdir, "aria_voz_edge_%d.wav" % abs(hash(texto)) % 100000)
    try:
        asyncio.run(_sintetizar(texto, voz, ruta_salida))
    except Exception as exc:
        return {"error": "sintesis edge-tts fallo: %s" % exc}
    if reproducir and os.name == "nt":
        try:
            import winsound
            winsound.PlaySound(ruta_salida, winsound.SND_FILENAME)
        except Exception:
            pass
    return {"ok": True, "wav": ruta_salida, "voz": voz, "resumen": "Dicho con edge-tts."}
