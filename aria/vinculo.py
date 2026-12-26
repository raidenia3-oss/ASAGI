# -*- coding: utf-8 -*-
"""ARIA/ASAGI - Vinculo: confianza que crece con el uso (el "slow burn" de NariYume/Rin),
en tono de EQUIPO: complice y cercana, nunca melosa, romantica ni dependiente. Sube lento
(tope por dia) y es editable (reset). Paridad total con vinculo.js."""
import time

DIA = 86400000
NIVELES = [
    {"min": 0,   "id": "nueva",       "nombre": "Conociendonos"},
    {"min": 20,  "id": "enlace",      "nombre": "Enlazados"},
    {"min": 60,  "id": "confianza",   "nombre": "Con confianza"},
    {"min": 140, "id": "complicidad", "nombre": "Complices"},
    {"min": 300, "id": "nucleo",      "nombre": "Parte del nucleo"},
]
TOPE_DIA = 5

TONO = {
    "nueva": "Aun se estan conociendo: se clara y directa, ganate su confianza con hechos.",
    "enlace": "Ya hay enlace: puedes tutear con soltura y bromear un poco, sin perder el foco.",
    "confianza": "Hay confianza: habla con franqueza, anticipa lo que Daniel necesita.",
    "complicidad": "Son complices: tono cercano y con caracter, humor compartido, cero formalidad vacia.",
    "nucleo": "Daniel es parte del nucleo: complicidad total de equipo, directa y leal, nunca melosa ni dependiente.",
}


def _dia(ms):
    return time.strftime("%Y-%m-%d", time.gmtime(ms / 1000.0))


def nuevo():
    return {"puntos": 0, "ultDia": None, "ganadoHoy": 0}


def nivel(puntos):
    n = NIVELES[0]
    for it in NIVELES:
        if (puntos or 0) >= it["min"]:
            n = it
    return n


def progreso(puntos):
    p = puntos or 0
    act = nivel(p)
    sig = None
    for it in NIVELES:
        if it["min"] > p:
            sig = it
            break
    if not sig:
        return {"nivel": act, "siguiente": None, "faltan": 0, "fraccion": 1}
    base, span = act["min"], sig["min"] - act["min"]
    return {"nivel": act, "siguiente": sig, "faltan": sig["min"] - p,
            "fraccion": (p - base) / span if span else 1}


def sumar(estado, ahora, cuanto=None):
    e = estado or nuevo()
    d = _dia(ahora)
    ganado_hoy = (e.get("ganadoHoy", 0)) if e.get("ultDia") == d else 0
    margen = max(0, TOPE_DIA - ganado_hoy)
    gana = max(0, min(margen, 1 if cuanto is None else cuanto))
    antes = nivel(e.get("puntos", 0))["id"]
    n = {"puntos": e.get("puntos", 0) + gana, "ultDia": d, "ganadoHoy": ganado_hoy + gana}
    ahora_nivel = nivel(n["puntos"])["id"]
    return {"estado": n, "gano": gana, "subioNivel": ahora_nivel != antes, "nivel": nivel(n["puntos"])}


def tono(puntos):
    return TONO.get(nivel(puntos)["id"], TONO["nueva"])


def reset():
    return nuevo()


if __name__ == "__main__":
    assert nivel(0)["id"] == "nueva" and nivel(20)["id"] == "enlace" and nivel(300)["id"] == "nucleo"
    # Slow burn: no se puede pasar del tope diario en un mismo dia.
    e = nuevo()
    t0 = 1700000000000
    for _ in range(10):
        e = sumar(e, t0, 1)["estado"]
    assert e["puntos"] == TOPE_DIA, "tope diario respetado"
    # Al dia siguiente vuelve a ganar.
    e2 = sumar(e, t0 + DIA, 3)
    assert e2["estado"]["puntos"] == TOPE_DIA + 3, "al dia siguiente suma de nuevo"
    # Subida de nivel se detecta.
    r = sumar({"puntos": 19, "ultDia": None, "ganadoHoy": 0}, t0, 1)
    assert r["subioNivel"] and r["nivel"]["id"] == "enlace", "detecta subida de nivel"
    # Tono por nivel, nunca vacio; reset vuelve a cero.
    assert tono(0) and tono(300) and tono(0) != tono(300)
    assert reset()["puntos"] == 0, "reset borra el vinculo"
    pr = progreso(30)
    assert pr["siguiente"]["id"] == "confianza" and 0 < pr["fraccion"] < 1
    print("vinculo.py OK: niveles=%d, tope_dia=%d" % (len(NIVELES), TOPE_DIA))
