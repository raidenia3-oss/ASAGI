# -*- coding: utf-8 -*-
"""ARIA - Panel de uso (equivalente al de ASAGI; idea del dashboard del JARVIS del video):
conversaciones, mensajes, % por voz y los últimos 7 días. Todo local (data/uso.json), sin servidor.
vacio/registrar/resumen/barra son PUROS; abrir(shell) muestra el panel nativo PyQt con la paleta fija."""
from __future__ import annotations

import json
import os
import time

_DIR = os.path.dirname(os.path.abspath(__file__))
_RUTA = os.path.join(_DIR, "data", "uso.json")
_CORTE = 30 * 60  # 30 min sin hablar = nueva conversación (en segundos)


def _fecha(ts: float) -> str:
    return time.strftime("%Y-%m-%d", time.localtime(ts))


def vacio() -> dict:
    return {"conv": 0, "user": 0, "bot": 0, "voz": 0, "dias": {}, "primera": 0, "ultima": 0}


def registrar(estado: dict, evento: dict) -> dict:
    """Suma un evento {tipo:'user'|'bot', voz:bool, ts} y devuelve el estado nuevo (no muta)."""
    e = dict(vacio())
    e.update(estado or {})
    e["dias"] = dict(e.get("dias") or {})
    ts = (evento or {}).get("ts") or time.time()
    if not e["primera"]:
        e["primera"] = ts
    if evento.get("tipo") == "user":
        if not e["ultima"] or ts - e["ultima"] > _CORTE:
            e["conv"] += 1
        e["user"] += 1
        if evento.get("voz"):
            e["voz"] += 1
    elif evento.get("tipo") == "bot":
        e["bot"] += 1
    f = _fecha(ts)
    e["dias"][f] = e["dias"].get(f, 0) + 1
    e["ultima"] = ts
    return e


def resumen(estado: dict, hoy_ts: float = None) -> dict:
    e = dict(vacio())
    e.update(estado or {})
    mensajes = e["user"] + e["bot"]
    pct_voz = round((e["voz"] / e["user"]) * 100) if e["user"] else 0
    hoy = hoy_ts or time.time()
    dias = []
    for i in range(6, -1, -1):
        f = _fecha(hoy - i * 86400)
        dias.append({"fecha": f, "n": (e.get("dias") or {}).get(f, 0)})
    return {"conv": e["conv"], "mensajes": mensajes, "user": e["user"], "bot": e["bot"], "pctVoz": pct_voz, "dias": dias}


def barra(n: int, maximo: int, ancho: int = 16) -> str:
    maximo = maximo or 1
    llenos = round((max(0, n) / maximo) * ancho)
    if n > 0 and llenos == 0:
        llenos = 1
    return "█" * min(ancho, llenos) + "░" * max(0, ancho - llenos)


# ---- Persistencia ----
def _leer() -> dict:
    try:
        return json.load(open(_RUTA, encoding="utf-8")) or vacio()
    except Exception:
        return vacio()


def _guardar(estado: dict) -> None:
    try:
        os.makedirs(os.path.dirname(_RUTA), exist_ok=True)
        json.dump(estado, open(_RUTA, "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass


def anota(tipo: str, voz: bool = False) -> None:
    try:
        _guardar(registrar(_leer(), {"tipo": tipo, "voz": bool(voz), "ts": time.time()}))
    except Exception:
        pass


# ---- Panel nativo ----
def abrir(shell=None):
    from PyQt5.QtWidgets import QDialog, QVBoxLayout, QLabel, QHBoxLayout, QFrame
    from PyQt5.QtCore import Qt

    r = resumen(_leer())
    dlg = QDialog(shell)
    dlg.setWindowTitle("ARIA - Panel de uso")
    dlg.setMinimumWidth(460)
    dlg.setStyleSheet(
        "QDialog{background:#0a0409;}"
        "QLabel{color:#F0F0F8;font-family:'Rajdhani','Segoe UI',sans-serif;}"
        "QLabel#t{color:#FFD700;font-size:16px;font-weight:800;}"
        "QLabel#s{color:#DC143C;font-size:12px;font-weight:700;}"
        "QLabel#big{color:#FFD700;font-size:26px;font-weight:800;}"
        "QLabel#cap{color:#9aa0b0;font-size:11px;}"
        "QLabel#bar{color:#DC143C;font-family:'Consolas',monospace;font-size:13px;}"
        "QFrame#card{background:#120610;border:1px solid #3a1522;border-radius:6px;}"
    )
    root = QVBoxLayout(dlg)
    root.setContentsMargins(16, 16, 16, 16)
    root.setSpacing(10)
    t = QLabel("📊 PANEL DE USO"); t.setObjectName("t"); root.addWidget(t)

    fila = QHBoxLayout()
    for valor, cap in [(r["conv"], "Conversaciones"), (r["mensajes"], "Mensajes"), (str(r["pctVoz"]) + "%", "Por voz")]:
        c = QFrame(); c.setObjectName("card"); cl = QVBoxLayout(c); cl.setContentsMargins(8, 8, 8, 8)
        b = QLabel(str(valor)); b.setObjectName("big"); b.setAlignment(Qt.AlignCenter)
        cp = QLabel(cap); cp.setObjectName("cap"); cp.setAlignment(Qt.AlignCenter)
        cl.addWidget(b); cl.addWidget(cp); fila.addWidget(c)
    root.addLayout(fila)

    s = QLabel("ÚLTIMOS 7 DÍAS"); s.setObjectName("s"); root.addWidget(s)
    maxd = max([d["n"] for d in r["dias"]] + [1])
    for d in r["dias"]:
        ln = QLabel("%s  %s  %d" % (d["fecha"][5:], barra(d["n"], maxd, 16), d["n"]))
        ln.setObjectName("bar"); root.addWidget(ln)

    dlg.show(); dlg.raise_()
    try:
        shell.__dict__.setdefault("_paneles", []).append(dlg)
    except Exception:
        pass
    return dlg
