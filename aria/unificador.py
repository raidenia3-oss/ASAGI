"""ARIA - Unificador: deja UNA sola ARIA y archiva (no borra) las versiones viejas.

Contexto (17-dic-2026): en la PC, dentro del monorepo AURA conviven la ARIA canónica
(ARIA_APP, que se auto-actualiza desde el repo ASAGI por aria/manifest.json) y MUCHAS
carpetas de versiones viejas (ARIA_v4, AURA_Core, AURA_OS, aria-backend-axum, aura-v5-tauri,
usb-aria, AME…). Este módulo detecta esas viejas y las MUEVE a _ARCHIVO_<fecha> (reversible).
Nunca borra: Daniel revisa el archivo y lo borra él cuando confirme que todo quedó unificado.

Reglas: corre en la PC donde ARIA ya tiene acceso (nada manual). La clasificación es PURA y
testeable; solo `archivar()` toca el disco. Nunca mueve la carpeta viva (ARIA_APP) ni _ARCHIVO.
"""
import os
import re
import shutil
import time

# La carpeta canónica viva (donde se instala la ARIA ligera y apunta el arranque de Windows).
VIVA = "ARIA_APP"
# Nombres que NO se tocan aunque parezcan de AURA.
PROTEGIDAS = {VIVA, ".git", ".venv", "data", "_ARCHIVO"}
# Patrón de carpeta "vieja" de ARIA/AURA (otra versión del asistente).
_VIEJA = re.compile(r"^(aria|aura|ame)([ _\-].+|\d.*|$)", re.I)


def es_vieja(nombre):
    """PURO: ¿este nombre de carpeta es una versión vieja de ARIA/AURA que se puede archivar?"""
    n = (nombre or "").strip()
    if not n or n in PROTEGIDAS or n.startswith("_ARCHIVO") or n.startswith("."):
        return False
    return bool(_VIEJA.match(n)) or n in {"usb-aria", "fine-tuned-ame"}


def plan(aura_dir, listar=None):
    """Lista las carpetas viejas a archivar dentro de aura_dir. PURO si se pasa 'listar'
    (lista de nombres); si no, lee el disco. -> [nombres]."""
    if listar is None:
        try:
            listar = [n for n in os.listdir(aura_dir) if os.path.isdir(os.path.join(aura_dir, n))]
        except Exception:
            listar = []
    return sorted(n for n in listar if es_vieja(n))


def archivar(aura_dir, dry=True):
    """Mueve las carpetas viejas a aura_dir/_ARCHIVO_<fecha>/. dry=True solo reporta.
    -> dict {plan:[...], movidas:[...], destino, dry, error?}. No borra nunca."""
    viejas = plan(aura_dir)
    if not viejas:
        return {"plan": [], "movidas": [], "destino": None, "dry": dry, "nota": "No hay versiones viejas que archivar."}
    destino = os.path.join(aura_dir, "_ARCHIVO_" + time.strftime("%Y-%m-%d"))
    if dry:
        return {"plan": viejas, "movidas": [], "destino": destino, "dry": True,
                "nota": "Simulación: %d carpetas se archivarían en %s. Di «archiva las arias viejas» para hacerlo." % (len(viejas), destino)}
    movidas, errores = [], []
    try:
        os.makedirs(destino, exist_ok=True)
    except Exception as exc:
        return {"plan": viejas, "movidas": [], "destino": destino, "dry": False, "error": str(exc)}
    for n in viejas:
        orig = os.path.join(aura_dir, n)
        dst = os.path.join(destino, n)
        try:
            if os.path.exists(dst):
                dst = dst + "_" + time.strftime("%H%M%S")
            shutil.move(orig, dst)
            movidas.append(n)
        except Exception as exc:
            errores.append("%s: %s" % (n, exc))
    r = {"plan": viejas, "movidas": movidas, "destino": destino, "dry": False}
    if errores:
        r["error"] = "; ".join(errores)
    return r


def resumen(r):
    """PURO: texto para el chat de ARIA."""
    if not r.get("plan"):
        return "✓ " + r.get("nota", "No hay nada viejo que archivar; ya está unificado.")
    if r.get("dry"):
        return ("🗂 Versiones viejas de ARIA detectadas (%d):\n%s\n\n%s"
                % (len(r["plan"]), "\n".join("• " + n for n in r["plan"]), r["nota"]))
    txt = "🗂 Archivé %d carpetas viejas en %s (no borré nada):\n%s" % (
        len(r["movidas"]), r.get("destino"), "\n".join("• " + n for n in r["movidas"]))
    if r.get("error"):
        txt += "\n⚠️ Algunas no se pudieron mover: " + r["error"]
    txt += "\n\nRevisa que ARIA siga funcionando bien; cuando confirmes, borras el _ARCHIVO tú mismo."
    return txt
