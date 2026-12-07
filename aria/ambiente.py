# -*- coding: utf-8 -*-
"""ARIA - Sonido ambiente (idea de A Soft Murmur): toca de VERDAD un fondo para concentrarte
(lluvia, viento, mar, ruido blanco/rosa/marrón). Lo GENERA ffmpeg al vuelo (lavfi), así que no
descarga nada, no usa dependencias nuevas (ffmpeg ya aprobado) y no hay temas de copyright.
Suena con el mismo reproductor de ARIA. catalogo/filtro_de/parsear son PUROS y testeables."""
from __future__ import annotations

import re
import unicodedata


def _norm(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[¿?¡!.,;:\"«»]+", " ", t)).strip()


# tipo -> (etiqueta, filtro lavfi de ffmpeg, alias)
SONIDOS = [
    {"id": "lluvia", "et": "Lluvia", "lavfi": "anoisesrc=color=brown:amplitude=0.12,highpass=f=200,lowpass=f=5000",
     "alias": ["lluvia", "rain", "lloviendo", "tormenta"]},
    {"id": "mar", "et": "Mar / olas", "lavfi": "anoisesrc=color=brown:amplitude=0.14,lowpass=f=1200,tremolo=f=0.12:d=0.8",
     "alias": ["mar", "olas", "oceano", "playa"]},
    {"id": "viento", "et": "Viento", "lavfi": "anoisesrc=color=pink:amplitude=0.1,lowpass=f=500,tremolo=f=0.2:d=0.7",
     "alias": ["viento", "wind", "ventisca"]},
    {"id": "ventilador", "et": "Ventilador", "lavfi": "anoisesrc=color=brown:amplitude=0.12,lowpass=f=800,tremolo=f=9:d=0.4",
     "alias": ["ventilador", "fan", "avion", "motor"]},
    {"id": "blanco", "et": "Ruido blanco", "lavfi": "anoisesrc=color=white:amplitude=0.07",
     "alias": ["ruido blanco", "blanco", "white noise", "estatica"]},
    {"id": "rosa", "et": "Ruido rosa", "lavfi": "anoisesrc=color=pink:amplitude=0.09",
     "alias": ["ruido rosa", "rosa", "pink noise"]},
    {"id": "marron", "et": "Ruido marrón", "lavfi": "anoisesrc=color=brown:amplitude=0.11",
     "alias": ["ruido marron", "marron", "brown noise", "grave"]},
]


def catalogo() -> list:
    return [{"id": s["id"], "et": s["et"], "alias": s["alias"]} for s in SONIDOS]


def filtro_de(tipo: str):
    """Devuelve el filtro lavfi para un tipo (por id/etiqueta/alias). PURA. -> dict o None."""
    k = _norm(tipo)
    if not k:
        return None
    for s in SONIDOS:
        if k == s["id"] or k == _norm(s["et"]) or any(k == a or a in k for a in s["alias"]):
            return s
    return None


def parsear(texto: str):
    """-> ('apagar', None) | ('poner', sonido|None) | None."""
    n = _norm(texto)
    if re.match(r"^(?:apaga|quita|para|deten|corta|silencia)(?: el)?(?: sonido| ruido| ambiente| fondo)$", n):
        return ("apagar", None)
    m = re.match(r"^(?:pon(?:me|le)?|dale|quiero|escuchar?|reproduce)? ?(?:sonido|ruido|fondo|ambiente)(?: de| ambiente)? (.+)$", n)
    if m:
        return ("poner", filtro_de(m.group(1)))
    m = re.match(r"^(?:pon(?:me|le)?|dale) (lluvia|viento|mar|olas|ruido blanco|ruido rosa|ruido marron)$", n)
    if m:
        return ("poner", filtro_de(m.group(1)))
    if re.match(r"^(?:sonido ambiente|ambiente|ruido de fondo|sonido de fondo)$", n):
        return ("poner", None)   # abre el panel / pide cuál
    return None


def poner(shell, sonido: dict):
    """Reproduce un sonido ambiente generado por ffmpeg con el reproductor de ARIA. -> etiqueta o None."""
    if not sonido:
        return None
    try:
        import radio as _radio
    except Exception:
        return None
    rep = getattr(shell, "_radio", None)
    if rep is None:
        rep = _radio.Reproductor(); shell._radio = rep
    modo = rep.poner_lavfi(sonido["lavfi"], sonido["et"])
    return sonido["et"] if modo else None
