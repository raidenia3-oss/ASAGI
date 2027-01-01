# -*- coding: utf-8 -*-
"""ARIA - Hub de conexiones (equivalente al de ASAGI; idea del dashboard del JARVIS del video):
un panel con lo que esta conectado (en color) y lo que falta (en gris). Solo mira; no envia nada.
catalogo/estado/resumen son PUROS; detectar/abrir usan el entorno real (archivos locales)."""
from __future__ import annotations

import os
import shutil

_DIR = os.path.dirname(os.path.abspath(__file__))


def catalogo() -> list:
    return [
        {"id": "escritorio", "nombre": "Escritorio (apps/archivos)", "icono": "🖥", "como": "Disponible en tu PC."},
        {"id": "navegador", "nombre": "Navegador", "icono": "🌐", "como": "Integrado para buscar y leer."},
        {"id": "correo", "nombre": "Gmail", "icono": "📧", "como": "Conecta con «revisa mi correo» (login una vez)."},
        {"id": "sesiones", "nombre": "Sesiones web (tus logins)", "icono": "🔑", "como": "«conecta <sitio>» una vez."},
        {"id": "asagi", "nombre": "Enlace con ASAGI (celular)", "icono": "🔗", "como": "Empareja con «muestra el qr»."},
        {"id": "claude", "nombre": "Claude Code", "icono": "🧠", "como": "Instala Claude Code y «conecta claude»."},
        {"id": "musa", "nombre": "Musa (aprende de redes)", "icono": "📚", "como": "Dale tu sesión de Google."},
        {"id": "voz", "nombre": "Voz", "icono": "🎙", "como": "Disponible en ARIA."},
        {"id": "nube", "nombre": "Cerebro en la nube (Vercel AI Gateway)", "icono": "☁", "como": "Una clave en data/claves_ia.json (proveedor 'vercel'): cerebro grande + imagen."},
    ]


def estado(cat: list, deteccion: dict) -> list:
    deteccion = deteccion or {}
    out = []
    for c in (cat or catalogo()):
        d = dict(c); d["conectado"] = bool(deteccion.get(c["id"]))
        out.append(d)
    return out


def resumen(lista: list) -> str:
    n = len([c for c in (lista or []) if c.get("conectado")])
    return "%d de %d conectadas" % (n, len(lista or []))


def detectar() -> dict:
    def hay(*partes):
        return os.path.exists(os.path.join(_DIR, *partes))
    return {
        "escritorio": True,
        "navegador": True,
        "voz": True,
        "correo": hay("data", "gmail_token.json") or hay("data", "correo.json") or hay("token.json"),
        "sesiones": hay("data", "sesiones.json") or hay("data", "sesiones"),
        "asagi": hay("data", "lan.json") or hay("data", "enlace.json") or hay("data", "lan_clave.txt"),
        "claude": bool(shutil.which("claude")) or os.path.exists(os.path.join(os.path.expanduser("~"), ".local", "bin", "claude.exe")),
        "musa": hay("data", "musa.json") or hay("data", "cuaderno.json"),
        "nube": hay("data", "claves_ia.json") or hay("data", "vercel.json"),
    }


def abrir(shell=None):
    from PyQt5.QtWidgets import QDialog, QVBoxLayout, QHBoxLayout, QLabel, QFrame
    from PyQt5.QtCore import Qt

    lista = estado(catalogo(), detectar())
    dlg = QDialog(shell)
    dlg.setWindowTitle("ARIA - Conexiones")
    dlg.setMinimumWidth(460)
    dlg.setStyleSheet(
        "QDialog{background:#0a0409;}"
        "QLabel{color:#F0F0F8;font-family:'Rajdhani','Segoe UI',sans-serif;}"
        "QLabel#t{color:#FFD700;font-size:16px;font-weight:800;}"
        "QLabel#sub{color:#9aa0b0;font-size:12px;}"
    )
    root = QVBoxLayout(dlg); root.setContentsMargins(16, 16, 16, 16); root.setSpacing(8)
    t = QLabel("🔌 CONEXIONES"); t.setObjectName("t"); root.addWidget(t)
    sub = QLabel(resumen(lista)); sub.setObjectName("sub"); root.addWidget(sub)

    for c in lista:
        on = c["conectado"]
        fr = QFrame()
        fr.setStyleSheet("QFrame{background:#120610;border:1px solid %s;border-radius:6px;}" % ("#DC143C" if on else "#241019"))
        fl = QHBoxLayout(fr); fl.setContentsMargins(10, 8, 10, 8)
        ic = QLabel(c["icono"]); ic.setStyleSheet("font-size:18px;")
        col = "#FFD700" if on else "#9aa0b0"
        txt = QLabel("<b style='color:%s'>%s</b><br><span style='color:#9aa0b0;font-size:11px'>%s</span>" % (col, c["nombre"], "Conectado" if on else c["como"]))
        txt.setTextFormat(Qt.RichText)
        punto = QLabel("●"); punto.setStyleSheet("color:%s;font-size:14px;" % ("#22c55e" if on else "#444"))
        fl.addWidget(ic); fl.addWidget(txt, 1); fl.addWidget(punto)
        if not on:
            fr.setStyleSheet(fr.styleSheet() + "QFrame{}")
        root.addWidget(fr)

    dlg.show(); dlg.raise_()
    try:
        shell.__dict__.setdefault("_paneles", []).append(dlg)
    except Exception:
        pass
    return dlg
