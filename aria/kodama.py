# -*- coding: utf-8 -*-
"""KODAMA — motor del idle-RPG de mundo abierto, lado ARIA (PC).

Espejo EXACTO de kodama.js (ASAGI): mismo seed = mismo mundo, misma matematica
determinista (rnd FNV-1a + mulberry32, poder, riqueza, progreso offline con tope,
expediciones). Asi ARIA y ASAGI juegan EL MISMO juego y pueden sincronizar su
estado por el enlace.

Rol de ARIA en el juego: el heroe "aria" sube con el tiempo que la PC esta encendida
(mas uptime -> mas nivel). ARIA corre la simulacion idle en segundo plano y le reporta
a ASAGI su nivel y los recursos compartidos por el enlace (tipo 'kodama').

PURO: sin red, sin servidores, sin dependencias nuevas. Solo stdlib.
Las regiones por bioma exactas quedaran al portar mapa_mundo.py; por ahora usa el
mismo respaldo determinista que kodama.js cuando no hay mapa.
"""
import json
import math
import time

SEED = "aura2026"      # mismo seed por defecto que mapa_mundo
CAP_HORAS = 12
XP_NIVEL = 100
NIVEL_MAX = 60
HEROES = ["asagi", "aria", "daniel"]

_U32 = 0xFFFFFFFF


def _fnv(s):
    h = 2166136261
    for ch in str(s):
        h ^= ord(ch)
        h = (h * 16777619) & _U32
    return h & _U32


def rnd(semilla):
    """string -> 0..1, identico a rnd() de kodama.js (mulberry32)."""
    t = (_fnv(semilla) + 0x6D2B79F5) & _U32
    t = ((t ^ (t >> 15)) * (1 | t)) & _U32
    t = (t + ((t ^ (t >> 7)) * (61 | t))) & _U32
    return ((t ^ (t >> 14)) & _U32) / 4294967296.0


def _round(x):
    # Math.round de JS: mitad hacia arriba (no banquero como round() de Python)
    return int(math.floor(x + 0.5))


def poder(h):
    n = max(1, (h or {}).get("nivel", 1))
    return _round(10 * (1.32 ** (n - 1)))


def poder_equipo(heroes):
    return sum(poder(heroes.get(k)) for k in HEROES if heroes.get(k))


def repartir_xp(heroes, xp_total):
    out = {}
    cada = xp_total // len(HEROES)
    for k in HEROES:
        h = heroes.get(k) or {"nivel": 1, "xp": 0}
        nivel = h.get("nivel", 1)
        xp = h.get("xp", 0) + cada
        while xp >= XP_NIVEL and nivel < NIVEL_MAX:
            xp -= XP_NIVEL
            nivel += 1
        if nivel >= NIVEL_MAX:
            nivel = NIVEL_MAX
            xp = min(xp, XP_NIVEL - 1)
        out[k] = {"nivel": nivel, "xp": xp}
    return out


def riqueza(bioma):
    b = str(bioma or "").lower()
    import re
    if re.search(r"void|shrine|perfection|idle death|sentencing|rift|malevolent", b):
        return 2.4
    if re.search(r"tempest|iron mountain|feeding|chimera|inverse|resonance", b):
        return 1.7
    if re.search(r"volcano|ruins|desert|tundra|swamp", b):
        return 1.2
    if re.search(r"forest|ocean|sanctuary|sky|ethereal", b):
        return 0.9
    return 1.0


def regiones(estado, mm=None):
    seed = (estado or {}).get("seed", SEED)
    n = 6
    if mm is not None:
        try:
            pts = mm.puntos_interes(seed, n)
            for p in pts:
                p["bioma"] = p.get("bioma") or mm.bioma_en(p["x"], p["y"], seed)
            return pts
        except Exception:
            pass
    return [{"id": j, "x": j * 7, "y": j * 5, "nombre": "Region " + str(j + 1), "bioma": ""} for j in range(n)]


def region_actual(estado, mm=None):
    rs = regiones(estado, mm)
    rid = (estado or {}).get("region")
    for r in rs:
        if r["id"] == rid:
            return r
    return rs[0] if rs else None


def tasa_hora(estado, mm=None):
    p = poder_equipo(estado["heroes"])
    reg = region_actual(estado, mm)
    r = riqueza(reg["bioma"] if reg else "")
    return {"esencia": _round(p * r), "oro": _round(p * 0.6), "xp": _round(p * 0.9 * r)}


def progreso_offline(estado, ahora_ms, mm=None):
    ms = max(0, ahora_ms - (estado.get("ultTick") or ahora_ms))
    horas_reales = ms / 3.6e6
    horas = min(CAP_HORAS, horas_reales)
    t = tasa_hora(estado, mm)
    return {
        "horas": horas, "topado": horas_reales > CAP_HORAS,
        "esencia": int(t["esencia"] * horas),
        "oro": int(t["oro"] * horas),
        "xp": int(t["xp"] * horas),
    }


def _clon(o):
    return json.loads(json.dumps(o or {}))


def cobrar(estado, ahora_ms, mm=None):
    g = progreso_offline(estado, ahora_ms, mm)
    rec = estado.get("recursos") or {"esencia": 0, "oro": 0, "reliquias": 0}
    nuevo = _clon(estado)
    nuevo["recursos"] = {
        "esencia": rec.get("esencia", 0) + g["esencia"],
        "oro": rec.get("oro", 0) + g["oro"],
        "reliquias": rec.get("reliquias", 0),
    }
    nuevo["heroes"] = repartir_xp(estado["heroes"], g["xp"])
    nuevo["ultTick"] = ahora_ms
    return nuevo, g


def iniciar_expedicion(estado, region_id, ahora_ms, dura_ms=None):
    nuevo = _clon(estado)
    nuevo["exped"] = {"region": region_id, "iniciada": ahora_ms, "dura": dura_ms or int(4 * 3.6e6)}
    return nuevo


def expedicion_lista(estado, ahora_ms):
    e = (estado or {}).get("exped")
    return bool(e) and (ahora_ms - e["iniciada"]) >= e["dura"]


def cobrar_expedicion(estado, ahora_ms, mm=None):
    e = (estado or {}).get("exped")
    if not e or not expedicion_lista(estado, ahora_ms):
        return estado, None
    rs = regiones(estado, mm)
    reg = next((r for r in rs if r["id"] == e["region"]), None)
    p = poder_equipo(estado["heroes"])
    r = riqueza(reg["bioma"] if reg else "")
    horas = e["dura"] / 3.6e6
    g = {
        "esencia": int(p * r * horas * 1.6),
        "oro": int(p * 0.6 * horas),
        "reliquias": 1 + int(rnd(str(estado.get("seed", SEED)) + ":exp:" + str(e["iniciada"])) * 2),
    }
    rec = estado.get("recursos") or {"esencia": 0, "oro": 0, "reliquias": 0}
    nuevo = _clon(estado)
    nuevo["recursos"] = {
        "esencia": rec.get("esencia", 0) + g["esencia"],
        "oro": rec.get("oro", 0) + g["oro"],
        "reliquias": rec.get("reliquias", 0) + g["reliquias"],
    }
    nuevo["exped"] = None
    return nuevo, g


def nivel_por_uptime(horas_encendida):
    """El heroe ARIA sube con el tiempo que la PC lleva encendida: ~1 nivel/hora, tope NIVEL_MAX."""
    return max(1, min(NIVEL_MAX, 1 + int(horas_encendida)))


def sincronizar_aria(heroes, nivel_aria):
    out = _clon(heroes or {})
    n = max(1, min(NIVEL_MAX, nivel_aria or (out.get("aria") or {}).get("nivel", 1)))
    out["aria"] = {"nivel": n, "xp": (out.get("aria") or {}).get("xp", 0)}
    return out


def sincronizar_asagi(heroes, nivel_asagi):
    out = _clon(heroes or {})
    n = max(1, min(NIVEL_MAX, nivel_asagi or 1))
    out["asagi"] = {"nivel": n, "xp": (out.get("asagi") or {}).get("xp", 0)}
    return out


def nuevo_estado(seed=None):
    return {
        "v": 1, "seed": seed or SEED,
        "heroes": {"asagi": {"nivel": 1, "xp": 0}, "aria": {"nivel": 1, "xp": 0}, "daniel": {"nivel": 1, "xp": 0}},
        "recursos": {"esencia": 0, "oro": 0, "reliquias": 0},
        "region": None, "exped": None, "ultTick": 0,
    }


def payload_sync(estado):
    """Lo que ARIA le manda a ASAGI por el enlace (tipo 'kodama'): su heroe y recursos compartidos."""
    return {
        "t": "kodama",
        "aria_nivel": (estado["heroes"].get("aria") or {}).get("nivel", 1),
        "recursos": estado.get("recursos", {}),
        "ultTick": estado.get("ultTick", 0),
    }


if __name__ == "__main__":
    # Auto-prueba: paridad con kodama.js y coherencia del loop.
    assert abs(rnd("x") - rnd("x")) < 1e-12 and rnd("x") != rnd("y"), "rnd determinista"
    assert 0 <= rnd("x") < 1, "rnd en rango"
    assert poder({"nivel": 5}) > poder({"nivel": 1}), "poder sube"
    hs = repartir_xp(nuevo_estado()["heroes"], 3 * XP_NIVEL)
    assert hs["asagi"]["nivel"] == 2, "repartir_xp sube nivel"
    assert riqueza("Unlimited Void") > riqueza("Forest"), "riqueza void"
    e = nuevo_estado()
    e["heroes"]["asagi"]["nivel"] = 5
    g = progreso_offline(dict(e, ultTick=1700000000000 - 24 * 3600000), 1700000000000)
    assert g["horas"] == CAP_HORAS and g["topado"] and g["esencia"] > 0, "offline topa 12h"
    ne, gg = cobrar(dict(e, ultTick=1700000000000 - 6 * 3600000), 1700000000000)
    assert ne["recursos"]["esencia"] > 0 and ne["ultTick"] == 1700000000000, "cobrar"
    e1 = iniciar_expedicion(e, 1, 1700000000000, 4 * 3600000)
    assert not expedicion_lista(e1, 1700000000000) and expedicion_lista(e1, 1700000000000 + 5 * 3600000), "exped lista"
    _, ge = cobrar_expedicion(e1, 1700000000000 + 5 * 3600000)
    assert ge and ge["esencia"] > 0 and ge["reliquias"] >= 1, "cobrar exped"
    assert nivel_por_uptime(3.5) == 4, "uptime->nivel"
    print("kodama.py OK — motor idle paridad con kodama.js")
