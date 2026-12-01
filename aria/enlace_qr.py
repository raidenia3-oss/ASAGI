# -*- coding: utf-8 -*-
"""ARIA - Muestra el QR de enlace para que ASAGI se empareje escaneandolo.

El QR lleva el codigo del enlace (LAN1-<clave>) + la IP de ARIA + el puerto TCP,
en el MISMO formato que lee ASAGI (enlace-qr.js -> construir/parsear):
    ASAGI1|LAN1-<clave>|<host>|<tcp>
Dibuja el QR con la libreria qrcode (python puro, aprobada por Daniel 30-nov-2026),
pintando los modulos a mano en un QPixmap; sin Pillow. Si qrcode aun se esta
instalando, lo dice y no rompe nada.
"""


def payload():
    """Texto que va dentro del QR, igual que AsagiEnlaceQR.construir. -> str | None."""
    import lan
    clave = (lan.clave_guardada() or "").strip().lower()
    if not clave:
        return None
    host = ""
    try:
        for ip in lan.ips_locales():
            if ip and not ip.startswith("127."):
                host = ip
                break
    except Exception:
        host = ""
    return "ASAGI1|LAN1-%s|%s|%s" % (clave, host, lan.PUERTO_TCP)


def matriz(texto):
    """QR como lista de filas booleanas (True = modulo negro). Necesita qrcode."""
    import qrcode
    qr = qrcode.QRCode(border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(texto)
    qr.make(fit=True)
    return qr.get_matrix()


def pixmap(texto, escala=8):
    """QPixmap del QR (negro sobre blanco), nitido para escanear con la camara."""
    from PyQt5.QtGui import QImage, QPixmap, QColor
    m = matriz(texto)
    n = len(m)
    img = QImage(n * escala, n * escala, QImage.Format_RGB32)
    img.fill(QColor(255, 255, 255))
    negro = QColor(8, 4, 8).rgb()
    for y, fila in enumerate(m):
        for x, celda in enumerate(fila):
            if celda:
                for dy in range(escala):
                    row = (y * escala + dy)
                    for dx in range(escala):
                        img.setPixel(x * escala + dx, row, negro)
    return QPixmap.fromImage(img)


def mostrar(parent=None):
    """Abre una ventana con el QR. -> (ok: bool, mensaje: str)."""
    p = payload()
    if not p:
        return False, "Todavia no tengo clave de enlace. Abre ASAGI en el celular para que se empareje y reintenta."
    try:
        pm = pixmap(p)
    except ImportError:
        return False, "Estoy instalando el generador de QR (qrcode); intentalo en un minuto."
    except Exception as exc:
        return False, "No pude dibujar el QR: %s" % exc
    try:
        from PyQt5.QtWidgets import QDialog, QVBoxLayout, QLabel
        from PyQt5.QtCore import Qt
        d = QDialog(parent)
        d.setWindowTitle("ARIA - QR de enlace")
        d.setStyleSheet("background:#080408;")
        lay = QVBoxLayout(d)
        img = QLabel()
        img.setPixmap(pm)
        img.setAlignment(Qt.AlignCenter)
        txt = QLabel("En el celular abre ASAGI y escribe «escanear qr».")
        txt.setAlignment(Qt.AlignCenter)
        txt.setStyleSheet("color:#F0F0F8; padding:10px; font-size:13px;")
        lay.addWidget(img)
        lay.addWidget(txt)
        d.resize(pm.width() + 40, pm.height() + 90)
        d.show()
        globals().setdefault("_abiertos", []).append(d)   # mantener la referencia viva
        return True, "Te muestro el QR. Escanealo con ASAGI («escanear qr») y quedan enlazados."
    except Exception as exc:
        return False, "No pude abrir la ventana del QR: %s" % exc
