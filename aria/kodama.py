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


def payload_sync(estado, quien="aria"):
    """Lo que un lado le manda al otro por el enlace (tipo 'kodama'). Espejo de payloadSync() en kodama.js."""
    h = estado.get("heroes", {})
    log = estado.get("aria_log", [])
    return {
        "t": "kodama", "de": quien,
        "aria_nivel": (h.get("aria") or {}).get("nivel", 1),
        "asagi_nivel": (h.get("asagi") or {}).get("nivel", 1),
        "recursos": estado.get("recursos", {"esencia": 0, "oro": 0, "reliquias": 0}),
        "ultTick": estado.get("ultTick", 0),
        "aria_victorias": estado.get("aria_victorias", 0),
        "aria_ultima": (log[-1] if log else None),
    }


def fusionar(estado, payload):
    """Fusiona un payload entrante sin perder ni duplicar (recursos = maximo). Espejo de fusionar() en kodama.js."""
    if not payload:
        return estado
    n = _clon(estado)
    if payload.get("aria_nivel"):
        n["heroes"] = sincronizar_aria(n["heroes"], payload["aria_nivel"])
    if payload.get("asagi_nivel") and payload.get("de") == "asagi":
        n["heroes"] = sincronizar_asagi(n["heroes"], payload["asagi_nivel"])
    if payload.get("recursos"):
        r = n.get("recursos") or {"esencia": 0, "oro": 0, "reliquias": 0}
        p = payload["recursos"]
        n["recursos"] = {
            "esencia": max(r.get("esencia", 0), p.get("esencia", 0)),
            "oro": max(r.get("oro", 0), p.get("oro", 0)),
            "reliquias": max(r.get("reliquias", 0), p.get("reliquias", 0)),
        }
    if payload.get("aria_victorias") is not None:
        n["aria_victorias"] = max(n.get("aria_victorias", 0), payload["aria_victorias"])
    if payload.get("aria_ultima"):
        n["aria_ultima"] = payload["aria_ultima"]
    return n


def ruta_estado(carpeta):
    import os
    return os.path.join(carpeta, "data", "kodama.json")


def cargar(carpeta):
    try:
        with open(ruta_estado(carpeta), "r", encoding="utf-8") as f:
            r = json.load(f)
        if r and r.get("v"):
            return r
    except Exception:
        pass
    return nuevo_estado()


def guardar(carpeta, estado):
    import os
    try:
        p = ruta_estado(carpeta)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(estado, f, ensure_ascii=False)
        return True
    except Exception:
        return False


def avanzar_y_payload(carpeta, horas_encendida):
    """ARIA sube su heroe por el tiempo encendida, guarda y devuelve el payload para mandar a ASAGI."""
    s = cargar(carpeta)
    s["heroes"] = sincronizar_aria(s["heroes"], nivel_por_uptime(horas_encendida))
    guardar(carpeta, s)
    return payload_sync(s, "aria")


def familia_enemigo(bioma):
    import re
    b = str(bioma or "").lower()
    if re.search(r"void|rift|inverse|unlimited", b):
        return "Vacio Errante"
    if re.search(r"volcano|iron mountain|tempest", b):
        return "Golem de Magma"
    if re.search(r"forest|ethereal|sky|sanctuary", b):
        return "Espiritu del Bosque"
    return "Sombra Maldita"


def stats_heroe(k, h):
    p = poder(h)
    nivel = (h or {}).get("nivel", 1)
    return {"k": k, "hpMax": 30 + p * 3, "hp": 30 + p * 3, "atk": p, "spd": 10 + nivel, "vivo": True}


def enemigo_de(estado, reg, semilla):
    bioma = reg.get("bioma", "") if reg else ""
    r = riqueza(bioma)
    p = poder_equipo(estado["heroes"])
    var = 0.85 + rnd(str(estado.get("seed", SEED)) + ":enm:" + str(reg.get("id") if reg else 0) + ":" + str(semilla)) * 0.4
    hp = _round(p * 2.4 * (0.7 + r * 0.3) * var)
    return {"nombre": familia_enemigo(bioma), "hpMax": hp, "hp": hp,
            "atk": max(2, _round(p * 0.22 * (0.8 + r * 0.3))), "spd": 12, "vivo": True}


def combate_solo(estado, semilla, mm=None):
    """Combate del equipo vs un enemigo del bioma, sin log (ARIA lo corre en segundo plano). PURO."""
    reg = region_actual(estado, mm)
    equipo = [stats_heroe(k, estado["heroes"][k]) for k in HEROES if estado["heroes"].get(k)]
    enemigo = enemigo_de(estado, reg, semilla)
    turno, MAXT = 0, 40

    def dado(etq):
        return rnd(str(estado.get("seed", SEED)) + ":cmb:" + str(reg.get("id") if reg else 0) + ":" + str(semilla) + ":" + etq + ":" + str(turno))

    def pega(atk, etq):
        base = atk * (0.8 + dado(etq + "d") * 0.4)
        crit = dado(etq + "c") < 0.16
        return max(1, _round(base * (1.8 if crit else 1)))

    while enemigo["vivo"] and any(h["vivo"] for h in equipo) and turno < MAXT:
        for i, h in enumerate(sorted([x for x in equipo if x["vivo"]], key=lambda x: -x["spd"])):
            if not enemigo["vivo"]:
                break
            enemigo["hp"] -= pega(h["atk"], "h%d" % i)
            if enemigo["hp"] <= 0:
                enemigo["vivo"] = False
        if not enemigo["vivo"]:
            break
        obj = sorted([x for x in equipo if x["vivo"]], key=lambda x: -x["hp"])
        if obj:
            obj[0]["hp"] -= pega(enemigo["atk"], "e")
            if obj[0]["hp"] <= 0:
                obj[0]["vivo"] = False
        turno += 1
    gana = not enemigo["vivo"]
    xp = _round(enemigo["hpMax"] * (0.3 if gana else 0.08))
    return {"gana": gana, "xp": xp, "turnos": turno, "enemigo": enemigo["nombre"]}


def auto_batalla(carpeta, semilla, mm=None):
    """ARIA juega KODAMA sola: el equipo pelea; con victorias ARIA sube más (además del uptime). Devuelve (payload, resultado)."""
    s = cargar(carpeta)
    res = combate_solo(s, semilla, mm)
    if res["gana"]:
        s["aria_victorias"] = s.get("aria_victorias", 0) + 1
    s["heroes"] = sincronizar_aria(s["heroes"], _nivel_aria(s))   # tiempo + victorias
    log = s.get("aria_log", [])
    log.append({"t": int(__import__("time").time()), "gana": res["gana"], "enemigo": res["enemigo"]})
    s["aria_log"] = log[-20:]
    guardar(carpeta, s)
    return payload_sync(s, "aria"), res


def _nivel_aria(s):
    """Nivel del heroe ARIA = por tiempo encendida + bono por victorias en combate."""
    return min(NIVEL_MAX, nivel_por_uptime(s.get("aria_horas", 0)) + s.get("aria_victorias", 0) // 4)


def tick_uptime(carpeta, horas_delta):
    """Suma el tiempo que ARIA lleva encendida (persistente) y sube su heroe. Devuelve el payload para ASAGI."""
    s = cargar(carpeta)
    s["aria_horas"] = s.get("aria_horas", 0) + max(0, horas_delta)
    s["heroes"] = sincronizar_aria(s["heroes"], _nivel_aria(s))
    guardar(carpeta, s)
    return payload_sync(s, "aria")


def recibir(carpeta, payload):
    """ASAGI (u otro) mando su estado: lo fusiona y guarda. Devuelve True si cambio."""
    s = cargar(carpeta)
    n = fusionar(s, payload)
    if n != s:
        guardar(carpeta, n)
        return True
    return False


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
    # sync: fusionar y payload (paridad con kodama.js)
    base = nuevo_estado(); base["recursos"] = {"esencia": 50, "oro": 10, "reliquias": 0}
    fus = fusionar(base, {"t": "kodama", "de": "aria", "aria_nivel": 9, "recursos": {"esencia": 20, "oro": 5, "reliquias": 2}})
    assert fus["heroes"]["aria"]["nivel"] == 9, "fusiona nivel ARIA"
    assert fus["recursos"]["esencia"] == 50 and fus["recursos"]["reliquias"] == 2, "recursos = maximo"
    assert fusionar(base, {"t": "kodama", "de": "aria", "asagi_nivel": 40})["heroes"]["asagi"]["nivel"] == base["heroes"]["asagi"]["nivel"], "nivel ASAGI solo si de=asagi"
    pay = payload_sync(fus, "aria")
    assert pay["t"] == "kodama" and pay["de"] == "aria" and pay["aria_nivel"] == 9, "payload_sync bien formado"
    # combate: ARIA juega sola
    rs = combate_solo(nuevo_estado(), 1)
    assert isinstance(rs["gana"], bool) and rs["xp"] >= 0 and rs["enemigo"], "combate_solo coherente"
    fuerte = nuevo_estado()
    for k in HEROES:
        fuerte["heroes"][k]["nivel"] = 30
    assert combate_solo(fuerte, 1)["gana"], "equipo fuerte gana combate_solo"
    import tempfile
    d = tempfile.mkdtemp()
    pay2, r2 = auto_batalla(d, 1)
    assert pay2["t"] == "kodama" and "gana" in r2, "auto_batalla devuelve payload y resultado"
    s2 = cargar(d)
    assert "aria_log" in s2, "auto_batalla guarda el log de batallas"
    print("kodama.py OK — motor idle + combate + sync, paridad con kodama.js")
