# -*- coding: utf-8 -*-
"""ARIA - Tutor de idiomas (idea de la guía "Claude Language Tutor"): ARIA te enseña cualquier
idioma hablando contigo (usa su cerebro + su voz), te corrige, arma flashcards y desglosa frases.
Local (data/tutor.json), sin dependencias. instruccion/flashcards_prompt/desglose_prompt/idioma_de/
parsear son PUROS y testeables."""
from __future__ import annotations

import json
import os
import re
import unicodedata

_DIR = os.path.dirname(os.path.abspath(__file__))
_RUTA = os.path.join(_DIR, "data", "tutor.json")
_NIVELES = {"principiante": "principiante", "basico": "principiante", "intermedio": "intermedio", "medio": "intermedio", "avanzado": "avanzado"}


def _norm(s):
    n = "".join(c for c in unicodedata.normalize("NFD", str(s or "").lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[¿?¡!.,]+", "", n).strip()


def cfg() -> dict:
    try:
        return json.load(open(_RUTA, encoding="utf-8")) or {}
    except Exception:
        return {}


def guardar(c: dict) -> None:
    try:
        os.makedirs(os.path.dirname(_RUTA), exist_ok=True)
        json.dump(c or {}, open(_RUTA, "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass


def instruccion(c: dict) -> str:
    idioma = (c or {}).get("idioma") or "el idioma que elija"
    nivel = (c or {}).get("nivel") or "principiante"
    return "\n".join([
        "A partir de ahora eres mi tutor de " + idioma + ". Mi nivel es " + nivel + ".",
        "Reglas:",
        "1) Háblame casi siempre en " + idioma + ", a mi nivel (si soy principiante, frases muy cortas y palabras comunes).",
        "2) Cada vez que escribas en " + idioma + ", añade debajo la pronunciación (en alfabeto latino) y la traducción al español.",
        "3) Si cometo un error, corrígeme con cariño: lo que escribí, la versión correcta y una línea de por qué.",
        "4) Respuestas de 1 o 2 frases y termina siempre con una pregunta.",
        "5) Puedo pedirte juegos de rol (un barista, un taxista): quédate en personaje y corrígeme.",
        "6) No me sueltes discursos de gramática; enséñame conversando, como un tutor humano y paciente.",
        "Empieza ahora con un saludo simple y una primera pregunta.",
    ])


def flashcards_prompt(tema: str, c: dict) -> str:
    idioma = (c or {}).get("idioma") or "el idioma"
    return ('Dame una lista de 10 flashcards de ' + idioma + ' sobre "' + tema + '". Cada línea: palabra/frase en '
            + idioma + ' — pronunciación — significado en español. Lista limpia, sin explicaciones extra.')


def desglose_prompt(frase: str, c: dict) -> str:
    idioma = (c or {}).get("idioma") or "el idioma"
    return ('Desglosa esta frase en ' + idioma + ' palabra por palabra: "' + frase + '". Por cada palabra: la palabra, '
            'su significado y una nota de gramática si aplica. Al final, la traducción completa al español.')


def idioma_de(texto: str):
    m = re.match(r"^(?:tutor de|ensename|aprendeme|ensename a hablar|quiero aprender|clases de)\s+(.+)$", _norm(texto))
    return m.group(1).strip() if m else None


def parsear(texto: str):
    n = _norm(texto)
    if re.match(r"^(tutor|tutor de idiomas|modo tutor|clase de idioma)$", n):
        return {"accion": "estado"}
    idi = idioma_de(texto)
    if idi:
        return {"accion": "empezar", "idioma": idi}
    mn = re.match(r"^nivel (principiante|basico|intermedio|medio|avanzado)$", n)
    if mn:
        return {"accion": "nivel", "nivel": _NIVELES[mn.group(1)]}
    mf = re.match(r"^(?:flashcards?|tarjetas)(?: de| sobre)?\s+(.+)$", (texto or "").strip(), re.I)
    if mf:
        return {"accion": "flashcards", "tema": mf.group(1).strip()}
    md = re.match(r"^(?:desglosa|palabra por palabra|analiza la frase):?\s+(.+)$", (texto or "").strip(), re.I)
    if md:
        return {"accion": "desglose", "frase": md.group(1).strip()}
    return None
