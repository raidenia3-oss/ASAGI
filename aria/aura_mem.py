# -*- coding: utf-8 -*-
"""ARIA - Memoria compartida AURA en la PC: guarda el almacén común (data/aura_mem.json) y lo
fusiona con lo que llega de ASAGI por el enlace, usando memoria_sync (misma fusión que el celular).
Sin servidor, sin deps nuevas. La lógica de fusión/tumbas/olvido está probada en memoria_sync.py."""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # para -I (runner aislado)
try:
    import memoria_sync as _ms
except Exception:
    _ms = None


def _ruta():
    aqui = os.path.dirname(os.path.abspath(__file__))
    for d in (os.path.join(aqui, "data"), os.path.join(aqui, "..", "data"), os.path.expanduser("~/.aria")):
        if os.path.isdir(d):
            return os.path.join(d, "aura_mem.json")
    return os.path.join(aqui, "data", "aura_mem.json")


def cargar():
    try:
        with open(_ruta(), "r", encoding="utf-8") as f:
            d = json.load(f)
            return d if isinstance(d, list) else (d.get("items") or [])
    except Exception:
        return []


def guardar(items):
    try:
        os.makedirs(os.path.dirname(_ruta()), exist_ok=True)
        with open(_ruta(), "w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False)
        return True
    except Exception:
        return False


def fusionar_entrante(bundle, ahora=None):
    """Recibe el almacén de ASAGI (lista o JSON str), lo fusiona con el de ARIA, olvida lo viejo
    y guarda. Devuelve los items resultantes."""
    if _ms is None:
        return cargar()
    try:
        entr = json.loads(bundle) if isinstance(bundle, str) else (bundle or [])
    except Exception:
        entr = []
    if isinstance(entr, dict):
        entr = entr.get("items") or []
    t = ahora if ahora is not None else int(time.time() * 1000)
    fus = _ms.olvidar(_ms.fusionar(cargar(), entr), t)
    guardar(fus)
    return fus


def payload():
    """Lo que ARIA manda a ASAGI: su almacén actual (JSON)."""
    return json.dumps(cargar(), ensure_ascii=False)


def anotar(id_, texto, ahora=None):
    """ARIA agrega/actualiza una entrada propia en la memoria compartida."""
    if _ms is None:
        return cargar()
    items = _ms.upsert(cargar(), {"id": id_, "texto": texto}, ahora)
    guardar(items)
    return items


if __name__ == "__main__":
    # Autoprueba pura con archivo temporal (sin tocar data/ real).
    import tempfile
    d = tempfile.mkdtemp()
    _orig = _ruta
    globals()["_ruta"] = lambda: os.path.join(d, "aura_mem.json")
    assert cargar() == [], "arranca vacío"
    anotar("v", "nivel 2", 100)
    assert cargar()[0]["texto"] == "nivel 2", "anota"
    fusionar_entrante(json.dumps([{"id": "v", "texto": "nivel 3", "ts": 200, "borrado": False}]), 300)
    assert cargar()[0]["texto"] == "nivel 3", "fusiona: gana la más nueva de ASAGI"
    globals()["_ruta"] = _orig
    print("aura_mem.py OK — memoria compartida en archivo (fusión por memoria_sync)")
