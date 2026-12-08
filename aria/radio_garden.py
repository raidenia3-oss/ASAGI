# -*- coding: utf-8 -*-
"""ARIA - Radio del mundo (Radio Garden): toca de VERDAD una emisora local de cualquier ciudad del
planeta. Usa la API pública de Radio Garden (sin clave) para encontrar la estación y la reproduce con
el mismo reproductor de ARIA (radio.Reproductor → ffplay). Solo stdlib (urllib).
ciudad_de/stream_url/extraer_canal/parsear son PUROS y testeables; buscar/poner usan la red."""
from __future__ import annotations

import json
import random
import re
import unicodedata

CIUDADES = ["Tokyo", "Paris", "New York", "London", "Lima", "Berlin", "Rio de Janeiro", "Seoul", "Madrid", "Mexico City", "Buenos Aires", "Bangkok"]


def _norm(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[¿?¡!.,;:\"«»]+", " ", t)).strip()


def stream_url(channel_id: str) -> str:
    """URL de audio continuo de un canal de Radio Garden (302 → stream real). PURA."""
    return "https://radio.garden/api/ara/content/listen/%s/channel.mp3" % channel_id


def ciudad_de(texto: str):
    """Saca el lugar del mensaje. PURA. '' = 'del mundo' (cualquier ciudad); None = no aplica."""
    n = _norm(texto)
    if re.match(r"^(?:pon(?:me|le)?|dale|escucha|quiero)? ?radio (?:del mundo|mundial|internacional|global)$", n):
        return ""
    m = re.match(r"^(?:pon(?:me|le)?|dale|escucha|quiero(?: escuchar)?)? ?radio (?:de |en |desde )(.+)$", n)
    if m:
        return m.group(1).strip()
    return None


def extraer_canal(data: dict):
    """De la respuesta de /api/search saca el primer canal. PURA. -> {id, titulo, lugar} o None."""
    try:
        hits = (((data or {}).get("hits") or {}).get("hits")) or []
    except Exception:
        return None
    for h in hits:
        src = (h or {}).get("_source") or {}
        if src.get("type") != "channel":
            continue
        cid = ""
        url = src.get("url") or ""
        m = re.search(r"/listen/([^/]+)", url)
        if m:
            cid = m.group(1)
        elif src.get("id"):
            cid = str(src.get("id"))
        if cid:
            return {"id": cid, "titulo": src.get("title") or "Radio", "lugar": src.get("subtitle") or ""}
    return None


def parsear(texto: str):
    """-> {'accion':'poner','lugar':...} | None. (El genérico 'pon radio hacker' lo maneja radio.py.)"""
    lugar = ciudad_de(texto)
    if lugar is None:
        return None
    return {"accion": "poner", "lugar": lugar}


def buscar(place: str):
    """Busca una estación por lugar en Radio Garden. Red (urllib). -> canal dict o None."""
    try:
        import urllib.parse
        import urllib.request
        q = place.strip() if place and place.strip() else random.choice(CIUDADES)
        u = "https://radio.garden/api/search?q=" + urllib.parse.quote(q)
        req = urllib.request.Request(u, headers={"User-Agent": "ARIA", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=8) as r:
            data = json.loads(r.read().decode("utf-8", "replace"))
        return extraer_canal(data)
    except Exception:
        return None


def poner(shell, place: str):
    """Encuentra y reproduce una emisora del lugar usando el reproductor de ARIA. -> canal o None."""
    try:
        import radio as _radio
    except Exception:
        return None
    canal = buscar(place)
    if not canal:
        return None
    rep = getattr(shell, "_radio", None)
    if rep is None:
        rep = _radio.Reproductor(); shell._radio = rep
    titulo = canal["titulo"] + (" · " + canal["lugar"] if canal.get("lugar") else "")
    modo = rep.poner_url(stream_url(canal["id"]), titulo)
    return canal if modo else None
