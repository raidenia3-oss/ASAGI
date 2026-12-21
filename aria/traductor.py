"""ARIA - Traductor offline (argostranslate), aprobado por Daniel el 16-dic-2026.
Sirve para DOBLAR videos de otro idioma al español (whisper -> traducir -> voz de AURA).
Sin servidores; los paquetes de idioma se bajan una vez a la PC. Si no está instalado,
'traducir' devuelve el texto original (degradar sin romper). disponible() es seguro.
"""


def disponible():
    try:
        import argostranslate.translate  # noqa: F401
        return True
    except Exception:
        return False


def _idiomas():
    import argostranslate.translate as T
    return {l.code: l for l in T.get_installed_languages()}


def hay_par(origen, destino):
    try:
        idi = _idiomas()
        if origen not in idi or destino not in idi:
            return False
        return idi[origen].get_translation(idi[destino]) is not None
    except Exception:
        return False


def instalar_par(origen, destino):
    """Baja e instala el paquete origen->destino del índice de Argos (una vez). -> bool."""
    try:
        import argostranslate.package as P
        P.update_package_index()
        pkg = next((p for p in P.get_available_packages()
                    if p.from_code == origen and p.to_code == destino), None)
        if not pkg:
            return False
        P.install_from_path(pkg.download())
        return True
    except Exception:
        return False


def traducir(texto, origen, destino="es"):
    """-> texto traducido; si no se puede, el original (nunca rompe)."""
    if not texto or origen == destino:
        return texto
    try:
        if not hay_par(origen, destino) and not instalar_par(origen, destino):
            return texto
        import argostranslate.translate as T
        return T.translate(texto, origen, destino)
    except Exception:
        return texto
