# -*- coding: utf-8 -*-
"""ARIA - Vista previa de acciones (idea del JARVIS del video: antes de dar algo por hecho, te
muestra el resultado -correo, tabla, publicacion- y confirmas o descartas). Sin dependencias extra.
tarjeta(accion) es PURO (texto); proponer(parent, accion, hacer) muestra el diálogo y ejecuta si confirmas."""
from __future__ import annotations


def tarjeta(accion: dict) -> str:
    """Texto de previsualización. accion: {tipo, titulo?, cuerpo?, filas?, destino?}."""
    accion = accion or {}
    icono = {"correo": "📧", "tabla": "📊", "publicacion": "📣", "imagen": "🖼", "texto": "📝"}.get(accion.get("tipo"), "📝")
    L = [icono + " VISTA PREVIA" + ((" · " + accion["titulo"]) if accion.get("titulo") else "")]
    if accion.get("destino"):
        L.append("Para: " + str(accion["destino"]))
    L.append("─" * 10)
    if accion.get("tipo") == "tabla" and isinstance(accion.get("filas"), list):
        filas = accion["filas"]
        anchos = {}
        for fila in filas:
            for j, c in enumerate(fila):
                anchos[j] = max(anchos.get(j, 0), len(str(c if c is not None else "")))
        for fila in filas:
            L.append("  ".join(str(c if c is not None else "").ljust(anchos[j]) for j, c in enumerate(fila)))
    else:
        L.append(str(accion.get("cuerpo") or ""))
    L.append("─" * 10)
    return "\n".join(L)


def proponer(parent, accion: dict, hacer) -> bool:
    """Muestra la vista previa en un diálogo nativo. Si confirma, llama hacer() y devuelve True."""
    from PyQt5.QtWidgets import QMessageBox
    box = QMessageBox(parent)
    box.setWindowTitle("Vista previa")
    box.setText(tarjeta(accion))
    box.setStandardButtons(QMessageBox.Ok | QMessageBox.Cancel)
    box.button(QMessageBox.Ok).setText("Confirmar")
    box.button(QMessageBox.Cancel).setText("Descartar")
    if box.exec_() == QMessageBox.Ok:
        try:
            hacer()
        except Exception:
            pass
        return True
    return False
