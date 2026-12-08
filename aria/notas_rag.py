# -*- coding: utf-8 -*-
"""ARIA - «Pregúntale a mis notas» (RAG local): busca en lo que ARIA sabe/estudió (musa, bitácora,
y una carpeta de notas) y el cerebro responde SOLO con eso, citando. Sin internet, sin deps.
trocear/puntua/top_k/prompt_rag/parsear son PUROS; recuperar lee archivos; responder usa el cerebro."""
from __future__ import annotations

import glob
import json
import os
import re
import unicodedata

_DIR = os.path.dirname(os.path.abspath(__file__))
_VACIAS = {"de", "del", "la", "el", "los", "las", "lo", "un", "una", "que", "en", "mi", "mis", "y", "a", "al", "con", "por", "para", "sobre", "algo"}


def _norm(s):
    n = "".join(c for c in unicodedata.normalize("NFD", str(s or "").lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[¿?¡!.,;:«»\"]+", " ", n)


def _palabras(t):
    return [w[:-1] if w.endswith("s") else w for w in _norm(t).split() if len(w) > 2 and w not in _VACIAS]


def trocear(texto, maximo=320):
    t = re.sub(r"\s+", " ", str(texto or "")).strip()
    if not t:
        return []
    if len(t) <= maximo:
        return [t]
    out, buf = [], ""
    for fr in re.split(r"(?<=[.!?])\s+", t):
        if len((buf + " " + fr).strip()) > maximo:
            if buf:
                out.append(buf.strip())
            buf = fr
        else:
            buf = (buf + " " + fr).strip()
    if buf:
        out.append(buf.strip())
    return out


def puntua(texto, consulta):
    qs = _palabras(consulta)
    if not qs:
        return 0.0
    ws = set(_palabras(texto))
    s = sum(1 for x in qs if x in ws or any(len(x) >= 4 and (y.startswith(x) or x.startswith(y)) for y in ws))
    if _norm(consulta).strip() and _norm(consulta).strip() in _norm(texto):
        s += 1
    return s / len(qs)


def top_k(frags, consulta, k=6):
    puntuados = [(puntua(f.get("texto", ""), consulta), f) for f in (frags or [])]
    puntuados = [p for p in puntuados if p[0] > 0]
    puntuados.sort(key=lambda x: x[0], reverse=True)
    return [f for _, f in puntuados[:k]]


def prompt_rag(consulta, frags):
    frs = "\n".join("[%d] %s" % (i + 1, re.sub(r"\s+", " ", str(f.get("texto", f)))[:300]) for i, f in enumerate(frags or []))
    return ("Responde la pregunta de Daniel usando SOLO estos fragmentos de sus notas. Si no alcanzan, dilo en vez de "
            "inventar. Cita con [n]. En español, corto.\n\nPregunta: %s\n\nFragmentos:\n%s" % (consulta, frs))


def parsear(texto):
    raw = (texto or "").strip()
    m = re.match(r"^(?:preg[uú]nta(?:le)?|responde|contesta)(?: a| desde| con| usando)? mis? (?:notas|apuntes|cosas|datos):?\s*(.{2,120})$", raw, re.I)
    if m:
        return {"q": m.group(1).strip()}
    m = re.match(r"^seg[uú]n mis? (?:notas|apuntes|cosas|datos),?\s*(.{2,120})$", raw, re.I)
    if m:
        return {"q": m.group(1).strip()}
    return None


def _fuentes():
    out = []
    # musa (lo que ARIA estudió sola) y bitácora
    for nombre in ("musa.json", "bitacora.json", "cuaderno.json"):
        try:
            data = json.load(open(os.path.join(_DIR, "data", nombre), encoding="utf-8"))
            for it in (data if isinstance(data, list) else data.get("items", [])) or []:
                t = it if isinstance(it, str) else (it.get("texto") or it.get("resumen") or it.get("nota") or "")
                if t:
                    out.append(t)
        except Exception:
            pass
    # carpeta de notas de texto
    for patron in (os.path.join(_DIR, "data", "notas", "*.txt"), os.path.join(os.path.expanduser("~"), "Documents", "ARIA", "*.txt")):
        for ruta in glob.glob(patron)[:30]:
            try:
                out.append(open(ruta, encoding="utf-8", errors="replace").read())
            except Exception:
                pass
    return out


def recuperar(consulta, k=6):
    frags = []
    for txt in _fuentes():
        for tr in trocear(txt, 300):
            frags.append({"texto": tr})
    return top_k(frags, consulta, k)


def responder(shell, consulta):
    frags = recuperar(consulta, 6)
    if not frags:
        return "🔎 No encontré nada tuyo sobre «%s» (busco en lo que estudié, la bitácora y tu carpeta de notas)." % consulta
    pensar = getattr(shell, "responder", None)
    if not callable(pensar):
        return "🔎 Encontré en tus notas:\n" + "\n".join("[%d] %s" % (i + 1, f["texto"]) for i, f in enumerate(frags))
    try:
        r = str(pensar(prompt_rag(consulta, frags)) or "").strip()
    except Exception:
        r = ""
    if not r:
        r = "\n".join("[%d] %s" % (i + 1, f["texto"]) for i, f in enumerate(frags))
    return "📒 Según tus notas:\n" + r
