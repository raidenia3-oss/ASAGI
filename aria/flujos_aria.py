# -*- coding: utf-8 -*-
"""ARIA - Constructor de flujos (equivalente al de ASAGI; idea del JARVIS del video): encadena
pasos (comandos reales de ARIA), con plantillas y un interruptor por flujo: AUTÓNOMO (corre solo)
o CON APROBACIÓN (confirma cada paso). Local (data/flujos.json), sin servidor.
crear/agregar_paso/quitar_paso/validar/plantilla/parsear son PUROS; abrir(shell) muestra el panel."""
from __future__ import annotations

import json
import os
import re
import time
import unicodedata

_DIR = os.path.dirname(os.path.abspath(__file__))
_RUTA = os.path.join(_DIR, "data", "flujos.json")

# Plantillas con comandos que ARIA ya entiende.
PLANTILLAS = [
    {"id": "manana", "nombre": "Buenos dias", "modo": "auto", "pasos": ["revisa mi correo", "que hizo el celular", "pon radio"]},
    {"id": "trabajo", "nombre": "A trabajar", "modo": "aprobacion", "pasos": ["conecta claude", "activa revision de claude"]},
    {"id": "redes", "nombre": "Revisar redes", "modo": "auto", "pasos": ["revisa mi correo", "que aprendio aria"]},
    {"id": "repaso", "nombre": "Repaso con expertos", "modo": "auto", "pasos": ["mesa de expertos: lo que estudie esta semana", "preguntale a mis notas: pendientes"]},
]


def _norm(s: str) -> str:
    n = "".join(c for c in unicodedata.normalize("NFD", (s or "").lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[¿?¡!.,]", "", n).strip()


def _id() -> str:
    return "f" + format(int(time.time() * 1000), "x")


def crear(nombre: str, modo: str = "auto") -> dict:
    return {"id": _id(), "nombre": (nombre or "Flujo nuevo")[:40], "modo": "aprobacion" if modo == "aprobacion" else "auto", "pasos": []}


def agregar_paso(flujo: dict, cmd: str) -> dict:
    f = dict(flujo); f["pasos"] = list(flujo.get("pasos") or [])
    c = (cmd or "").strip()
    if c:
        f["pasos"].append(c)
    return f


def quitar_paso(flujo: dict, i: int) -> dict:
    f = dict(flujo); f["pasos"] = list(flujo.get("pasos") or [])
    if 0 <= i < len(f["pasos"]):
        f["pasos"].pop(i)
    return f


def con_modo(flujo: dict, modo: str) -> dict:
    f = dict(flujo); f["modo"] = "aprobacion" if modo == "aprobacion" else "auto"
    return f


def validar(flujo: dict) -> bool:
    return bool(flujo and flujo.get("nombre") and flujo.get("pasos"))


def plantilla(pid: str):
    p = next((x for x in PLANTILLAS if x["id"] == pid), None)
    if not p:
        return None
    f = crear(p["nombre"], p["modo"]); f["pasos"] = list(p["pasos"])
    return f


def parsear(texto: str):
    """-> {'accion':'abrir'} | {'accion':'crear','nombre'} | {'accion':'correr','cual'} | None"""
    n = _norm(texto)
    if re.match(r"^(flujos|mis flujos|constructor de flujos|abrir flujos|crea un flujo|nuevo flujo|flujo nuevo)$", n):
        return {"accion": "abrir"}
    m = re.match(r"^(?:crea(?:r)? (?:un )?flujo|nuevo flujo)(?: (?:que se llame |llamado ))?(.+)$", n)
    if m and m.group(1):
        return {"accion": "crear", "nombre": m.group(1).strip()}
    c = re.match(r"^(?:corre|ejecuta|lanza) (?:el )?flujo (.+)$", n)
    if c and c.group(1):
        return {"accion": "correr", "cual": c.group(1).strip()}
    return None


# ---- Persistencia ----
def leer() -> list:
    try:
        return json.load(open(_RUTA, encoding="utf-8")) or []
    except Exception:
        return []


def guardar(lista: list) -> None:
    try:
        os.makedirs(os.path.dirname(_RUTA), exist_ok=True)
        json.dump(lista or [], open(_RUTA, "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass


# ---- Runner (usa la entrada normal de ARIA) ----
def correr_flujo(shell, flujo: dict):
    from PyQt5.QtCore import QTimer
    from PyQt5.QtWidgets import QMessageBox
    if not validar(flujo):
        return

    def ejecutar(cmd):
        try:
            shell.entrada.setText(cmd); shell._enviar()
        except Exception:
            pass

    if flujo["modo"] == "auto":
        pasos = list(flujo["pasos"])
        estado = {"i": 0}

        def sig():
            if estado["i"] >= len(pasos):
                return
            ejecutar(pasos[estado["i"]]); estado["i"] += 1
            QTimer.singleShot(1500, sig)
        QTimer.singleShot(0, sig)
    else:
        for paso in flujo["pasos"]:
            r = QMessageBox.question(shell, "Flujo: " + flujo["nombre"], "¿Ejecuto este paso?\n\n%s" % paso,
                                     QMessageBox.Yes | QMessageBox.No | QMessageBox.Cancel)
            if r == QMessageBox.Cancel:
                break
            if r == QMessageBox.Yes:
                ejecutar(paso)


# ---- Panel nativo ----
def abrir(shell):
    from PyQt5.QtWidgets import (QDialog, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
                                 QFrame, QScrollArea, QWidget)

    dlg = QDialog(shell)
    dlg.setWindowTitle("ARIA - Constructor de flujos")
    dlg.setMinimumSize(480, 520)
    dlg.setStyleSheet(
        "QDialog{background:#0a0409;}"
        "QLabel{color:#F0F0F8;font-family:'Rajdhani','Segoe UI',sans-serif;}"
        "QLabel#t{color:#FFD700;font-size:16px;font-weight:800;}"
        "QLabel#s{color:#DC143C;font-size:12px;font-weight:700;}"
        "QLabel#nm{color:#FFD700;font-size:13px;font-weight:700;}"
        "QLabel#ps{color:#9aa0b0;font-size:11px;}"
        "QFrame#card{background:#120610;border:1px solid #3a1522;border-radius:6px;}"
        "QPushButton{background:#120610;color:#F0F0F8;border:1px solid #3a1522;border-radius:4px;padding:6px 10px;font-weight:700;}"
        "QPushButton:hover{border:1px solid #FFD700;color:#FFD700;}"
        "QScrollArea{border:none;background:transparent;}"
    )
    cont = QWidget(); root = QVBoxLayout(cont); root.setContentsMargins(16, 16, 16, 16); root.setSpacing(9)
    t = QLabel("🧩 CONSTRUCTOR DE FLUJOS"); t.setObjectName("t"); root.addWidget(t)

    def tarjeta_flujo(f):
        c = QFrame(); c.setObjectName("card"); cl = QVBoxLayout(c); cl.setContentsMargins(10, 8, 10, 8); cl.setSpacing(3)
        modo = "autonomo" if f["modo"] == "auto" else "con aprobacion"
        nm = QLabel("▶ %s  (%s)" % (f["nombre"], modo)); nm.setObjectName("nm")
        ps = QLabel(" → ".join(f["pasos"])); ps.setObjectName("ps"); ps.setWordWrap(True)
        fila = QHBoxLayout()
        b = QPushButton("Correr")
        b.clicked.connect(lambda _=False, ff=f: correr_flujo(shell, ff))
        fila.addWidget(nm, 1); fila.addWidget(b)
        cl.addLayout(fila); cl.addWidget(ps)
        return c

    s1 = QLabel("TUS FLUJOS"); s1.setObjectName("s"); root.addWidget(s1)
    guardados = leer()
    if guardados:
        for f in guardados:
            root.addWidget(tarjeta_flujo(f))
    else:
        v = QLabel("Todavia no tienes flujos."); v.setObjectName("ps"); root.addWidget(v)

    s2 = QLabel("PLANTILLAS"); s2.setObjectName("s"); root.addWidget(s2)
    for p in PLANTILLAS:
        c = QFrame(); c.setObjectName("card"); cl = QVBoxLayout(c); cl.setContentsMargins(10, 8, 10, 8); cl.setSpacing(3)
        nm = QLabel("%s  (%s)" % (p["nombre"], "autonomo" if p["modo"] == "auto" else "con aprobacion")); nm.setObjectName("nm")
        ps = QLabel(" → ".join(p["pasos"])); ps.setObjectName("ps"); ps.setWordWrap(True)
        fila = QHBoxLayout()
        bu = QPushButton("Usar")

        def _usar(_=False, pid=p["id"]):
            f = plantilla(pid)
            if f:
                l = leer(); l.append(f); guardar(l)
                abrir(shell); dlg.close()
        bu.clicked.connect(_usar)
        bc = QPushButton("Correr")
        bc.clicked.connect(lambda _=False, pid=p["id"]: correr_flujo(shell, plantilla(pid)))
        fila.addWidget(nm, 1); fila.addWidget(bu); fila.addWidget(bc)
        cl.addLayout(fila); cl.addWidget(ps)
        root.addWidget(c)

    nota = QLabel("Crea uno desde el chat: «crea un flujo <nombre>», luego «agrega a <nombre>: <comando>»."); nota.setObjectName("ps"); nota.setWordWrap(True)
    root.addWidget(nota)
    root.addStretch(1)

    scroll = QScrollArea(); scroll.setWidgetResizable(True); scroll.setWidget(cont)
    outer = QVBoxLayout(dlg); outer.setContentsMargins(0, 0, 0, 0); outer.addWidget(scroll)
    dlg.show(); dlg.raise_()
    try:
        shell.__dict__.setdefault("_paneles", []).append(dlg)
    except Exception:
        pass
    return dlg
