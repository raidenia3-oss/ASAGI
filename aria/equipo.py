# -*- coding: utf-8 -*-
"""ARIA - Mesa de expertos (enjambre con roles), versión por RONDAS reales (lo pesado lo hace la PC):
Investigador → Analista → Crítico → Redactor, cada uno una llamada al cerebro, pasándose el contexto.
El Investigador se apoya en TUS notas (notas_rag). Y combina: puede convertir la conclusión en un
VIDEO explicativo. ROLES/plan/prompt_panel/prompt_rol/parsear son PUROS; correr usa el cerebro."""
from __future__ import annotations

import re
import unicodedata

ROLES = [
    {"id": "investigador", "nombre": "Investigador", "mision": "reúne los hechos y lo que ya se sabe del tema"},
    {"id": "analista", "nombre": "Analista", "mision": "saca conclusiones y lo que de verdad importa"},
    {"id": "critico", "nombre": "Crítico", "mision": "busca fallos, riesgos y lo que falta"},
    {"id": "redactor", "nombre": "Redactor", "mision": "junta todo en una respuesta clara y accionable"},
]


def _norm(s):
    n = "".join(c for c in unicodedata.normalize("NFD", str(s or "").lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[¿?¡!.,]+", "", n).strip()


def plan():
    return [r["id"] for r in ROLES]


def prompt_panel(tarea, notas=""):
    base = ("Actúa como una MESA DE EXPERTOS que resuelve esto para Daniel: «%s».\n"
            "Pasa por estos roles, breve en cada uno, en español:\n%s\n"
            "Termina con «✅ Conclusión:» y 3 pasos concretos."
            % (tarea, "\n".join("• %s: %s." % (r["nombre"], r["mision"]) for r in ROLES)))
    if notas and notas.strip():
        base += "\n\nUsa primero esto, que son notas de Daniel (cita con [n]):\n" + notas.strip()
    return base


def prompt_rol(rol, tarea, contexto=""):
    r = next((x for x in ROLES if x["id"] == rol), ROLES[0])
    p = ("Eres el %s de una mesa de expertos. Tu trabajo: %s.\nTarea: «%s». Sé breve y en español."
         % (r["nombre"], r["mision"], tarea))
    if contexto and contexto.strip():
        p += "\n\nLo que dijeron los roles anteriores:\n" + contexto.strip()
    if rol == "redactor":
        p += "\n\nEntrega la respuesta final: clara, con «✅ Conclusión:» y 3 pasos."
    return p


def flashcards_estudio_prompt(tema):
    return ("Hazme 10 flashcards de estudio sobre «%s»: cada línea «Pregunta → Respuesta», claras y breves, "
            "en español. Solo la lista." % tema)


def parsear(texto):
    raw = (texto or "").strip()
    m = re.match(r"^(?:mesa de expertos|consulta a mi equipo|pregunta al equipo|equipo|consejo|panel de expertos):?\s*(.{2,140})$", raw, re.I)
    if not m:
        return None
    q = m.group(1).strip()
    video = bool(re.search(r"\by (?:hazme|haz|arma) (?:un )?video\b", q, re.I))
    flash = bool(re.search(r"\by (?:hazme|haz|arma|dame)? ?(?:unas |las )?flashcards?\b", q, re.I))
    q = re.sub(r"\s*y (?:hazme|haz|arma|dame)? ?(?:un |unas |las )?(?:video|flashcards?)\b.*", "", q, flags=re.I).strip()
    return {"tarea": q, "video": video, "flashcards": flash}


def correr(shell, tarea, con_video=False, con_flashcards=False, log=None):
    """Corre la mesa por rondas con el cerebro de ARIA. -> {ok, final, video?, flashcards?}."""
    pensar = getattr(shell, "responder", None)
    if not callable(pensar):
        return {"ok": False, "final": "No tengo cerebro conectado para la mesa."}

    def _say(x):
        if log:
            try:
                log(x)
            except Exception:
                pass

    # 1) notas (RAG) para fundamentar al Investigador
    notas = ""
    try:
        import notas_rag as _NR
        frags = _NR.recuperar(tarea, 5)
        if frags:
            notas = "\n".join("[%d] %s" % (i + 1, f["texto"]) for i, f in enumerate(frags))
    except Exception:
        pass

    contexto = ""
    for rid in plan():
        nombre = next(x["nombre"] for x in ROLES if x["id"] == rid)
        _say("… " + nombre)
        p = prompt_rol(rid, tarea, contexto)
        if rid == "investigador" and notas:
            p += "\n\nApóyate en estas notas de Daniel (cita con [n]):\n" + notas
        try:
            r = str(pensar(p) or "").strip()
        except Exception as exc:
            r = "(falló: %s)" % exc
        contexto += "\n\n[%s]\n%s" % (nombre, r)
        final = r  # el último (redactor) es la respuesta

    salida = {"ok": True, "final": final}
    if con_flashcards:
        try:
            salida["flashcards"] = str(pensar(flashcards_estudio_prompt(tarea)) or "").strip()
        except Exception:
            pass
    if con_video:
        try:
            import video_explicativo as _VE
            escenas = _VE.escenas_desde_texto(final)
            if escenas:
                res = _VE.render(escenas, con_voz=True)
                if res.get("ok"):
                    salida["video"] = res["ruta"]
        except Exception:
            pass
    return salida
