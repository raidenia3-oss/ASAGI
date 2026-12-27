# -*- coding: utf-8 -*-
"""AURA - Memoria compartida ASAGI<->ARIA (Capa 2). Núcleo de sincronización SIN servidor:
cada lado tiene su copia y se fusionan por el enlace. Determinista, paridad total con
memoria-sync.js. Entrada: {id, texto, ts, borrado}. Gana la de mayor ts; borrar es una
'tumba' que se propaga; olvido por antigüedad."""
import time

DIA = 86400000


def _mapa(items):
    m = {}
    for it in (items or []):
        if it and it.get("id"):
            m[it["id"]] = it
    return m


def fusionar(a, b):
    """Fusiona dos listas por id con la de mayor ts (empate: la de A)."""
    m = _mapa(a)
    for it in (b or []):
        if not it or not it.get("id"):
            continue
        prev = m.get(it["id"])
        if not prev or (it.get("ts", 0) > prev.get("ts", 0)):
            m[it["id"]] = it
    return sorted(m.values(), key=lambda x: x.get("ts", 0))


def vivas(items):
    return [it for it in (items or []) if it and not it.get("borrado")]


def _ahora(ahora):
    return ahora if ahora is not None else int(time.time() * 1000)


def borrar(items, id_, ahora=None):
    t = _ahora(ahora)
    out = []
    visto = False
    for it in (items or []):
        if it and it.get("id") == id_:
            out.append({"id": id_, "texto": "", "ts": t, "borrado": True}); visto = True
        else:
            out.append(it)
    if not visto:
        out.append({"id": id_, "texto": "", "ts": t, "borrado": True})
    return out


def olvidar(items, ahora, dias=180, dias_tumba=30):
    out = []
    for it in (items or []):
        if not it or not it.get("id"):
            continue
        edad = (ahora - it.get("ts", 0)) / DIA
        if (edad <= dias_tumba) if it.get("borrado") else (edad <= dias):
            out.append(it)
    return out


def upsert(items, entrada, ahora=None):
    e = {"id": entrada["id"], "texto": str(entrada.get("texto", "")), "ts": _ahora(ahora), "borrado": False}
    out = [it for it in (items or []) if it.get("id") != e["id"]]
    out.append(e)
    return out


if __name__ == "__main__":
    # Fusión: gana la de mayor ts; el borrado (tumba) se propaga.
    a = [{"id": "1", "texto": "hola", "ts": 100, "borrado": False}]
    b = [{"id": "1", "texto": "hola v2", "ts": 200, "borrado": False},
         {"id": "2", "texto": "otra", "ts": 150, "borrado": False}]
    f = fusionar(a, b)
    assert len(f) == 2 and _mapa(f)["1"]["texto"] == "hola v2", "gana la de mayor ts"
    # Borrar propaga: una tumba más nueva vence a la entrada vieja del otro lado.
    conTumba = borrar(a, "1", 300)
    f2 = fusionar(b, conTumba)
    assert _mapa(f2)["1"]["borrado"] is True, "el borrado se propaga"
    assert len(vivas(f2)) == 1 and vivas(f2)[0]["id"] == "2", "vivas excluye la tumba"
    # Olvido: entrada viva vieja se purga; tumba dentro de ventana se conserva.
    viejo = [{"id": "x", "texto": "z", "ts": 0, "borrado": False}]
    assert olvidar(viejo, 200 * DIA, 180, 30) == [], "olvida lo viejo"
    assert len(olvidar(conTumba, 300 + 10 * DIA, 180, 30)) == 1, "conserva tumba reciente"
    # upsert reemplaza por id.
    u = upsert(a, {"id": "1", "texto": "nuevo"}, 400)
    assert len(u) == 1 and u[0]["texto"] == "nuevo" and u[0]["ts"] == 400, "upsert reemplaza"
    print("memoria_sync.py OK — fusión/tumbas/olvido (paridad con JS)")
