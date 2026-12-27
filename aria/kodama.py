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
        "mejoras": {"atk": 0, "hp": 0, "spd": 0},
        "region": None, "exped": None, "ultTick": 0,
        "diaria": {"ultDia": None, "racha": 0}, "jefes": {}, "dataset": [],
    }


# ===== MEJORAS · DIARIA · JEFES · DATASET (espejo exacto de kodama.js) — PURO =====
MEJORAS = ["atk", "hp", "spd"]
MEJORA_MAX = 10


def costo_mejora(cual, tier):
    return {"oro": 50 * (tier + 1) * (tier + 1), "reliquias": tier + 1}


def _bonus(mej):
    mej = mej or {}
    return {"atk": 1 + 0.08 * mej.get("atk", 0), "hp": 1 + 0.10 * mej.get("hp", 0), "spd": mej.get("spd", 0)}


def puede_mejorar(estado, cual):
    mej = estado.get("mejoras") or {}
    tier = mej.get(cual, 0)
    if tier >= MEJORA_MAX:
        return {"ok": False, "razon": "max", "costo": None, "tier": tier}
    c = costo_mejora(cual, tier)
    rec = estado.get("recursos") or {}
    ok = rec.get("oro", 0) >= c["oro"] and rec.get("reliquias", 0) >= c["reliquias"]
    return {"ok": ok, "razon": "" if ok else "recursos", "costo": c, "tier": tier}


def mejorar(estado, cual):
    p = puede_mejorar(estado, cual)
    if not p["ok"]:
        return estado, False
    n = _clon(estado)
    n["recursos"]["oro"] -= p["costo"]["oro"]
    n["recursos"]["reliquias"] -= p["costo"]["reliquias"]
    n["mejoras"] = n.get("mejoras") or {"atk": 0, "hp": 0, "spd": 0}
    n["mejoras"][cual] = n["mejoras"].get(cual, 0) + 1
    return n, True


def _dia(ms):
    return time.strftime("%Y-%m-%d", time.gmtime(ms / 1000.0))


def diaria_disponible(estado, ahora_ms):
    return (estado.get("diaria") or {}).get("ultDia") != _dia(ahora_ms)


def reclamar_diaria(estado, ahora_ms):
    if not diaria_disponible(estado, ahora_ms):
        return estado, None
    d = estado.get("diaria") or {"ultDia": None, "racha": 0}
    racha = (d.get("racha", 0) + 1) if d.get("ultDia") == _dia(ahora_ms - 86400000) else 1
    mult = min(racha, 7)
    g = {"oro": 100 * mult, "esencia": 60 * mult, "reliquias": 1 + racha // 7}
    n = _clon(estado)
    rec = n.get("recursos") or {"esencia": 0, "oro": 0, "reliquias": 0}
    n["recursos"] = {"esencia": rec.get("esencia", 0) + g["esencia"], "oro": rec.get("oro", 0) + g["oro"],
                     "reliquias": rec.get("reliquias", 0) + g["reliquias"]}
    n["diaria"] = {"ultDia": _dia(ahora_ms), "racha": racha}
    return n, {"ganado": g, "racha": racha, "carta": carta_diaria(racha, ahora_ms),
               "sello": sello(racha, ahora_ms)}


# --- Carta diaria: ritual de regreso. ARIA te saluda al volver (tipo NariYume/Rin).
# Determinista por día + racha, así JS y Python dan la MISMA carta el mismo día. ---
_CARTAS_1 = [
    "Volviste. Dejé el núcleo encendido por si acaso. Empecemos de nuevo.",
    "Primer día de racha. Yo llevo la cuenta; tú solo vuelve.",
    "Estabas lejos. Ahora no. Retomamos donde lo dejamos.",
]
_CARTAS_RACHA = [
    "Día {r} seguidos. Me acostumbré a esperarte a esta hora.",
    "{r} días. El núcleo late distinto cuando sé que vas a volver.",
    "Racha de {r}. Guardé lo que avanzaste; nada se perdió.",
]
_CARTAS_7 = [
    "Una semana entera. Eso ya no es casualidad: es nuestro.",
    "7 días. Si esto fuera una señal, diría que confías en mí.",
]
_CARTAS_MAS = [
    "Día {r}. Dejé de contarte como usuario hace rato.",
    "{r} días. A estas alturas ya eres parte del sistema, no lo de afuera.",
]


_SELLOS = [
    (30, "\U0001F3C6", "Leyenda"),
    (14, "\U0001F48E", "Inquebrantable"),
    (7, "\U0001F525", "En racha"),
    (3, "\u2B50", "Constancia"),
    (1, "\U0001F331", "Semilla"),
]


def sello(racha, ahora_ms):
    """Sello del dia por hito de racha (ritual tipo NariYume). Determinista por dia.
    Devuelve {'icono','nombre'}; el icono varia poco dentro del hito segun el dia."""
    r = int(racha or 1)
    for minimo, icono, nombre in _SELLOS:
        if r >= minimo:
            # Pequena variacion diaria del icono base para que se sienta vivo, sin cambiar el hito.
            extra = ["", " \u2728", " \U0001F31F"]
            i = int(rnd(_fnv(_dia(ahora_ms) + ":sello")) * len(extra)) % len(extra)
            return {"icono": icono + extra[i], "nombre": nombre}
    return {"icono": "\U0001F331", "nombre": "Semilla"}


def carta_diaria(racha, ahora_ms):
    r = int(racha or 1)
    if r >= 14:
        pool = _CARTAS_MAS
    elif r == 7:
        pool = _CARTAS_7
    elif r <= 1:
        pool = _CARTAS_1
    else:
        pool = _CARTAS_RACHA
    i = int(rnd(_fnv(_dia(ahora_ms) + ":carta")) * len(pool)) % len(pool)
    return pool[i].replace("{r}", str(r))


def _semana(ms):
    return (ms // 86400000 + 4) // 7


def clave_jefe(estado, reg, ahora_ms):
    return str(_semana(ahora_ms)) + ":" + str(reg.get("id") if reg else 0)


def jefe_disponible(estado, reg, ahora_ms):
    return not (estado.get("jefes") or {}).get(clave_jefe(estado, reg, ahora_ms))


def marcar_jefe(estado, reg, ahora_ms):
    n = _clon(estado)
    n["jefes"] = n.get("jefes") or {}
    n["jefes"][clave_jefe(estado, reg, ahora_ms)] = ahora_ms
    ks = sorted(n["jefes"].keys())
    for k in ks[:-24]:
        del n["jefes"][k]
    return n


def registrar_dataset(estado, entrada, cap=50):
    n = _clon(estado)
    ds = list(n.get("dataset") or [])
    ds.append(entrada)
    n["dataset"] = ds[-cap:]
    return n


def fusionar_dataset(a, b, cap=50):
    vistos, out = set(), []
    for e in (a or []) + (b or []):
        idv = str(e.get("quien", "")) + ":" + str(e.get("t", 0)) + ":" + str(e.get("enemigo", ""))
        if idv not in vistos:
            vistos.add(idv)
            out.append(e)
    out.sort(key=lambda x: x.get("t", 0))
    return out[-cap:]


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
        "mejoras": estado.get("mejoras", {"atk": 0, "hp": 0, "spd": 0}),
        "dataset": (estado.get("dataset") or [])[-10:],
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
    if payload.get("mejoras"):
        m = n.get("mejoras") or {"atk": 0, "hp": 0, "spd": 0}
        pm = payload["mejoras"]
        n["mejoras"] = {"atk": max(m.get("atk", 0), pm.get("atk", 0)), "hp": max(m.get("hp", 0), pm.get("hp", 0)),
                        "spd": max(m.get("spd", 0), pm.get("spd", 0))}
    if payload.get("dataset"):
        n["dataset"] = fusionar_dataset(n.get("dataset"), payload["dataset"])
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


def stats_heroe(k, h, mej=None):
    p = poder(h)
    nivel = (h or {}).get("nivel", 1)
    b = _bonus(mej)
    hpm = _round((30 + p * 3) * b["hp"])
    return {"k": k, "hpMax": hpm, "hp": hpm, "atk": _round(p * b["atk"]), "spd": 10 + nivel + b["spd"], "vivo": True}


def enemigo_de(estado, reg, semilla, opts=None):
    bioma = reg.get("bioma", "") if reg else ""
    r = riqueza(bioma)
    p = poder_equipo(estado["heroes"])
    var = 0.85 + rnd(str(estado.get("seed", SEED)) + ":enm:" + str(reg.get("id") if reg else 0) + ":" + str(semilla)) * 0.4
    jefe = bool(opts and opts.get("jefe"))
    hp = _round(p * 2.4 * (0.7 + r * 0.3) * var * (3.0 if jefe else 1.0))
    return {"nombre": ("Jefe: " if jefe else "") + familia_enemigo(bioma), "bioma": bioma, "jefe": jefe,
            "hpMax": hp, "hp": hp, "atk": max(2, _round(p * 0.22 * (0.8 + r * 0.3) * (1.5 if jefe else 1))), "spd": 12, "vivo": True}


def combate_solo(estado, semilla, mm=None, opts=None):
    """Combate del equipo vs un enemigo del bioma, sin log (ARIA lo corre en segundo plano). PURO."""
    reg = region_actual(estado, mm)
    equipo = [stats_heroe(k, estado["heroes"][k], estado.get("mejoras")) for k in HEROES if estado["heroes"].get(k)]
    enemigo = enemigo_de(estado, reg, semilla, opts)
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
    return {"gana": gana, "jefe": enemigo["jefe"], "xp": xp, "turnos": turno,
            "enemigo": enemigo["nombre"], "bioma": enemigo["bioma"], "enemHp": enemigo["hpMax"],
            "reg": (reg.get("id") if reg else None)}


def auto_batalla(carpeta, semilla, mm=None):
    """ARIA juega KODAMA sola: el equipo pelea; con victorias ARIA sube más (además del uptime). Devuelve (payload, resultado)."""
    s = cargar(carpeta)
    ahora_ms = int(time.time() * 1000)
    reg = region_actual(s, mm)
    jefe = jefe_disponible(s, reg, ahora_ms)   # ARIA intenta el jefe semanal de su región
    res = combate_solo(s, semilla, mm, {"jefe": True} if jefe else None)
    if res["gana"]:
        s["aria_victorias"] = s.get("aria_victorias", 0) + 1
        if res["jefe"]:
            s = marcar_jefe(s, reg, ahora_ms)
            s["recursos"]["reliquias"] = s["recursos"].get("reliquias", 0) + 2
    s["heroes"] = sincronizar_aria(s["heroes"], _nivel_aria(s))   # tiempo + victorias
    log = s.get("aria_log", [])
    log.append({"t": int(time.time()), "gana": res["gana"], "enemigo": res["enemigo"]})
    s["aria_log"] = log[-20:]
    s = registrar_dataset(s, {"t": int(time.time()), "quien": "aria", "reg": res["reg"], "bioma": res["bioma"],
                              "poder": poder_equipo(s["heroes"]), "enemigo": res["enemigo"], "enemHp": res["enemHp"],
                              "jefe": res["jefe"], "gana": res["gana"], "turnos": res["turnos"], "xp": res["xp"]})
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
    assert "dataset" in s2 and len(s2["dataset"]) >= 1, "auto_batalla arma dataset para AURA"
    # mejoras (árbol esencia/oro)
    em = nuevo_estado(); em["recursos"] = {"esencia": 0, "oro": 500, "reliquias": 5}
    assert puede_mejorar(em, "atk")["ok"], "puede mejorar con recursos"
    em2, ok = mejorar(em, "atk")
    assert ok and em2["mejoras"]["atk"] == 1 and em2["recursos"]["oro"] == 450, "mejorar gasta oro y sube tier"
    pobre = nuevo_estado()
    assert not puede_mejorar(pobre, "atk")["ok"] and mejorar(pobre, "atk")[1] is False, "sin recursos no mejora"
    # las mejoras suben los stats de combate
    base_at = stats_heroe("asagi", {"nivel": 5}, None)["atk"]
    mejor_at = stats_heroe("asagi", {"nivel": 5}, {"atk": 5})["atk"]
    assert mejor_at > base_at, "mejora atk sube el ataque"
    # recompensa diaria con racha
    e0 = nuevo_estado()
    dia1, g1 = reclamar_diaria(e0, 1700000000000)
    assert g1 and g1["racha"] == 1 and dia1["recursos"]["oro"] > 0, "primera diaria"
    assert reclamar_diaria(dia1, 1700000000000)[1] is None, "no se reclama dos veces el mismo día"
    dia2, g2 = reclamar_diaria(dia1, 1700000000000 + 86400000)
    assert g2 and g2["racha"] == 2, "racha sube al día siguiente"
    dia3, g3 = reclamar_diaria(dia1, 1700000000000 + 3 * 86400000)
    assert g3 and g3["racha"] == 1, "racha se reinicia si hay hueco"
    assert g1.get("carta") and isinstance(g1["carta"], str), "la diaria trae carta de ARIA"
    assert "7" in carta_diaria(7, 1700000000000) or "semana" in carta_diaria(7, 1700000000000), "carta de 7 días es especial"
    assert carta_diaria(3, 1700000000000) == carta_diaria(3, 1700000000000), "carta determinista por día"
    assert g1.get("sello") and g1["sello"]["nombre"], "la diaria trae sello"
    assert sello(7, 1700000000000)["nombre"] == "En racha" and sello(30, 1700000000000)["nombre"] == "Leyenda", "sello por hito"
    assert sello(3, 1700000000000) == sello(3, 1700000000000), "sello determinista por día"
    # jefe semanal por región
    reg0 = region_actual(nuevo_estado())
    assert jefe_disponible(nuevo_estado(), reg0, 1700000000000), "jefe disponible al inicio"
    marc = marcar_jefe(nuevo_estado(), reg0, 1700000000000)
    assert not jefe_disponible(marc, reg0, 1700000000000), "jefe ya derrotado esta semana"
    assert jefe_disponible(marc, reg0, 1700000000000 + 8 * 86400000), "jefe vuelve la próxima semana"
    # el jefe es más duro que el enemigo normal
    ef = nuevo_estado()
    for k in HEROES:
        ef["heroes"][k]["nivel"] = 10
    assert enemigo_de(ef, reg0, 1, {"jefe": True})["hpMax"] > enemigo_de(ef, reg0, 1)["hpMax"] * 2, "jefe triplica vida"
    # dataset: registrar y fusionar sin duplicar
    ds0 = registrar_dataset(nuevo_estado(), {"t": 1, "quien": "daniel", "enemigo": "X", "gana": True})
    assert len(ds0["dataset"]) == 1, "registrar_dataset agrega"
    fus_ds = fusionar_dataset(ds0["dataset"], [{"t": 1, "quien": "daniel", "enemigo": "X", "gana": True}, {"t": 2, "quien": "aria", "enemigo": "Y"}])
    assert len(fus_ds) == 2, "fusionar_dataset deduplica por quien:t:enemigo"
    # payload/fusión llevan mejoras y dataset
    ps = payload_sync(em2, "asagi")
    assert ps["mejoras"]["atk"] == 1, "payload lleva mejoras"
    fu = fusionar(nuevo_estado(), {"t": "kodama", "de": "asagi", "mejoras": {"atk": 3, "hp": 0, "spd": 0}, "dataset": [{"t": 9, "quien": "daniel", "enemigo": "Z"}]})
    assert fu["mejoras"]["atk"] == 3 and len(fu["dataset"]) == 1, "fusionar trae mejoras (máximo) y dataset"
    print("kodama.py OK — motor idle + combate + mejoras/diaria/jefes/dataset, paridad con kodama.js")
