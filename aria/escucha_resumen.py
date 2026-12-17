"""ARIA - Escuchar y resumir (idea de Omi). Port del escucha-resumen.js de ASAGI.
Toma una charla/nota/transcripción y saca: resumen en viñetas + pendientes + datos.
TODO PURO y testeable, sin modelo. Lo usan escucha_continua.py y el chat de ARIA.
"""
import re
import unicodedata


def _norm(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def limpiar(texto):
    t = str(texto or "")
    t = re.sub(r"\d{1,2}:\d{2}(:\d{2})?", " ", t)
    t = re.sub(r"\[[^\]]*\]", " ", t)
    t = re.sub(r"\((?:música|aplausos|risas)\)", " ", t, flags=re.I)
    return re.sub(r"\s+", " ", t).strip()


def oraciones(texto):
    partes = re.split(r"(?<=[.!?…])\s+|\n+", limpiar(texto))
    return [p.strip() for p in partes if len(p.strip()) >= 12]


def _dedup(arr):
    vis, out = [], []
    for f in arr:
        k = " ".join(re.sub(r"[^a-z0-9 ]", "", _norm(f)).split()[:8])
        if k not in vis:
            vis.append(k); out.append(f)
    return out


ACC = ["hay que", "tengo que", "tenemos que", "debo ", "debemos", "recordar", "no olvidar",
       "no olvides", "pendiente", "acordarse", "acordar ", "agendar", "programar", "enviar",
       "mandar", "llamar a", "comprar", "pagar", "revisar", "terminar", "entregar", "avisar",
       "coordinar", "confirmar", "preparar", "reservar", "anotar"]
_CUANDO = re.compile(r"\b(hoy|mañana|pasado mañana|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|esta (semana|noche|tarde)|el \d{1,2}(\s+de\s+\w+)?|a las \d{1,2})\b", re.I)


def es_pendiente(orac):
    t = _norm(orac)
    return any(_norm(a) in t for a in ACC)


def pendientes(texto, maximo=8):
    out, vis = [], []
    for orac in oraciones(texto):
        if len(orac) > 170 or not es_pendiente(orac):
            continue
        clave = " ".join(re.sub(r"[^a-z0-9 ]", "", _norm(orac)).split()[:6])
        if clave in vis:
            continue
        vis.append(clave)
        m = _CUANDO.search(orac)
        out.append({"texto": orac[:1].upper() + orac[1:], "cuando": m.group(0) if m else None})
    return out[:maximo]


_HECHO = re.compile(r"\b(se llama|es el|es la|cuesta|vive|trabaja|nació|cumple|queda|está en|tiene|son las|será|fue el|mide|pesa)\b", re.I)


def datos(texto, maximo=6):
    out, vis = [], []
    for orac in oraciones(texto):
        if len(orac) < 16 or len(orac) > 180 or es_pendiente(orac):
            continue
        num = bool(re.search(r"\d", orac))
        nombre = bool(re.search(r"\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}\b", orac))
        if (num and nombre) or _HECHO.search(orac):
            clave = " ".join(re.sub(r"[^a-z0-9 ]", "", _norm(orac)).split()[:6])
            if clave in vis:
                continue
            vis.append(clave)
            out.append(orac)
    return out[:maximo]


_IMP = ["decidimos", "acordamos", "importante", "conclusion", "resultado", "problema", "objetivo",
        "meta", "plan", "porque", "total", "precio", "fecha", "plazo", "acuerdo", "propuesta",
        "riesgo", "clave", "en resumen", "lo principal"]


def _puntua(orac):
    t = _norm(orac)
    p = sum(3 for k in _IMP if k in t)
    if re.search(r"\d", orac):
        p += 1
    if re.search(r"\d+([.,]\d+)?\s?%|[$€]|s/|usd", orac, re.I):
        p += 2
    if 40 <= len(orac) <= 160:
        p += 1
    if re.search(r"\b(eh|este|o sea|bueno|ya saben|suscr[ií]b|dale like|comenta)\b", t):
        p -= 2
    return p


def resumir(texto, maximo=5):
    ors = [o for o in oraciones(texto) if 20 <= len(o) <= 200]
    pun = [(o, _puntua(o), i) for i, o in enumerate(ors)]
    pun = [x for x in pun if x[1] > 0]
    pun.sort(key=lambda x: (-x[1], x[2]))
    top = sorted(pun[:maximo], key=lambda x: x[2])
    return _dedup([x[0] for x in top])


def procesar(texto, fuente=""):
    r, p, d = resumir(texto), pendientes(texto), datos(texto)
    return {"resumen": r, "pendientes": p, "datos": d, "fuente": str(fuente)[:80],
            "vacio": not r and not p and not d}


def texto_para_mostrar(res, cabecera="📝 Resumen:"):
    """Arma el texto que ARIA dice en el chat. PURO."""
    partes = []
    if res["resumen"]:
        partes.append(cabecera + "\n" + "\n".join("• " + x for x in res["resumen"]))
    if res["pendientes"]:
        partes.append("✅ Pendientes:\n" + "\n".join(
            "• " + p["texto"] + (" (" + p["cuando"] + ")" if p["cuando"] else "") for p in res["pendientes"]))
    if res["datos"]:
        partes.append("💡 Datos:\n" + "\n".join("• " + x for x in res["datos"]))
    return "\n\n".join(partes) if partes else "No saqué mucho en claro de eso."
