# -*- coding: utf-8 -*-
"""ARIA - Escritorio tipo SO (idea robada de BrowOS): boot + ventanas + dock-lanzador.

BrowOS convierte el navegador en un SO: animacion de arranque, dock, apps que abren
como ventanas y una "tienda" de apps. Robamos ESO para ARIA (que ya tiene dock/shell),
hecho nativo y ligero en PyQt5:

  - Boot        : animacion de arranque ("BOOTING ARIA") que corre una vez y se va.
  - Ventana     : ventana de app arrastrable y redimensionable, con barra (min/cerrar),
                  frameless y glass.
  - Dock        : barra-lanzador con iconos; al tocar una app, abre su Ventana.
  - apps/skills : las SKILLS de ARIA se listan como "apps" lanzables (su "tienda").

La LOGICA (registro de apps, geometria: mantener en pantalla, cascada) es PURA y
testeable. La parte visual usa QPainter + QPropertyAnimation. Regla v2: UI local.
pywinstyles (blur) opcional.
"""
import math

# ======================================================================= LOGICA PURA

# Las skills de ARIA como "apps" del escritorio. id -> app. 'skill' = modulo que lanza.
APPS = [
    {"id": "chat",     "nombre": "Chat",      "icono": "chat",   "color": "#38bdf8", "skill": None},
    {"id": "noticias", "nombre": "Noticias",  "icono": "N",      "color": "#2dd4bf", "skill": "noticias"},
    {"id": "memoria",  "nombre": "Memoria",   "icono": "M",      "color": "#a78bfa", "skill": "conocimiento"},
    {"id": "web",      "nombre": "Web API",   "icono": "W",      "color": "#f0abfc", "skill": "web_api"},
    {"id": "aprender", "nombre": "Aprender",  "icono": "A",      "color": "#fbbf24", "skill": "aprendizaje"},
    {"id": "sistema",  "nombre": "Sistema",   "icono": "S",      "color": "#f87171", "skill": "autodiagnostico"},
]


def app_por_id(aid):
    for a in APPS:
        if a["id"] == aid:
            return a
    return None


def clamp_geo(x, y, w, h, sw, sh, margen=8):
    """Mantiene una ventana (x,y,w,h) dentro de la pantalla (sw,sh). PURO.
    Devuelve (x,y,w,h) ajustados; nunca mas grande que la pantalla."""
    w = max(220, min(w, sw - 2 * margen))
    h = max(160, min(h, sh - 2 * margen))
    x = max(margen, min(x, sw - w - margen))
    y = max(margen, min(y, sh - h - margen))
    return x, y, w, h


def cascada(indice, base_x=80, base_y=70, paso=34, sw=1280, sh=800, w=460, h=340):
    """Posicion en cascada para la n-esima ventana, envuelta si se sale. PURO."""
    k = indice % 6
    x = base_x + k * paso
    y = base_y + k * paso
    return clamp_geo(x, y, w, h, sw, sh)


def progreso_boot(t, dur=2.2):
    """Progreso 0..1 del arranque en el tiempo t (seg). PURO."""
    if dur <= 0:
        return 1.0
    return max(0.0, min(1.0, t / float(dur)))


# ======================================================================= PARTE VISUAL
try:
    from PyQt5.QtCore import (Qt, QTimer, QRectF, QPointF, QPropertyAnimation,
                              QEasingCurve, pyqtSignal)
    from PyQt5.QtGui import QPainter, QColor, QPen, QRadialGradient, QFont
    from PyQt5.QtWidgets import (QWidget, QApplication, QVBoxLayout, QHBoxLayout,
                                 QLabel, QSizeGrip, QPushButton)
    _QT = True
except Exception:
    _QT = False


def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


if _QT:
    class Ventana(QWidget):
        """Ventana de app: barra arrastrable (titulo + min/cerrar) + contenido +
        grip de redimension. Frameless/glass, no roba foco."""
        cerrada = pyqtSignal(str)

        def __init__(self, app, contenido=None, size=(460, 340)):
            super().__init__(None)
            self.app = app
            self.setWindowFlags(Qt.FramelessWindowHint | Qt.Tool)
            self.setAttribute(Qt.WA_TranslucentBackground)
            self.resize(*size)
            self._drag = None
            col = _rgb(app.get("color", "#38bdf8"))
            root = QVBoxLayout(self); root.setContentsMargins(0, 0, 0, 0); root.setSpacing(0)
            self._panel = QWidget(); self._panel.setObjectName("win")
            self._panel.setStyleSheet(
                "#win{background:rgba(12,18,34,0.92);border:1px solid rgba(%d,%d,%d,0.45);"
                "border-radius:14px;}" % col)
            pl = QVBoxLayout(self._panel); pl.setContentsMargins(0, 0, 0, 0); pl.setSpacing(0)
            # barra
            self._barra = QWidget(); self._barra.setFixedHeight(38)
            self._barra.setStyleSheet(
                "background:qlineargradient(x1:0,y1:0,x2:0,y2:1,"
                "stop:0 rgba(%d,%d,%d,0.18),stop:1 transparent);"
                "border-top-left-radius:14px;border-top-right-radius:14px;" % col)
            bl = QHBoxLayout(self._barra); bl.setContentsMargins(12, 0, 8, 0)
            punto = QLabel("●"); punto.setStyleSheet("color:rgb(%d,%d,%d);font:12px;" % col)
            tit = QLabel(app.get("nombre", "App"))
            tit.setStyleSheet("color:#dbeeff;font:600 12px 'Consolas';letter-spacing:1px;")
            cerrar = QPushButton("×"); cerrar.setFixedSize(22, 22)
            cerrar.setStyleSheet("QPushButton{color:#9fb6cc;background:transparent;border:none;"
                                 "font:700 15px 'Consolas';}QPushButton:hover{color:#fff;}")
            cerrar.clicked.connect(self._cerrar)
            bl.addWidget(punto); bl.addSpacing(6); bl.addWidget(tit); bl.addStretch(1); bl.addWidget(cerrar)
            pl.addWidget(self._barra)
            # contenido
            self._cuerpo = contenido or self._placeholder(app)
            pl.addWidget(self._cuerpo, 1)
            # grip
            grip_row = QHBoxLayout(); grip_row.setContentsMargins(0, 0, 4, 4)
            grip_row.addStretch(1); grip_row.addWidget(QSizeGrip(self._panel))
            pl.addLayout(grip_row)
            root.addWidget(self._panel)

        def _placeholder(self, app):
            w = QLabel("  " + app.get("nombre", "App") + "\n\n  (contenido de la app)")
            w.setStyleSheet("color:#9fb6cc;font:12px 'Consolas';padding:14px;")
            w.setWordWrap(True)
            return w

        def _cerrar(self):
            self.cerrada.emit(self.app.get("id", ""))
            self.close()

        # arrastre por la barra
        def mousePressEvent(self, e):
            if e.button() == Qt.LeftButton and e.pos().y() <= 40:
                self._drag = e.globalPos() - self.pos()

        def mouseMoveEvent(self, e):
            if self._drag is not None:
                self.move(e.globalPos() - self._drag)

        def mouseReleaseEvent(self, e):
            self._drag = None

        def showEvent(self, e):
            super().showEvent(e)
            if not getattr(self, "_blur_ok", False):
                self._blur_ok = True
                try:
                    import pywinstyles
                    pywinstyles.apply_style(self, "acrylic")
                except Exception:
                    pass


    class Boot(QWidget):
        """Animacion de arranque: orbe + 'BOOTING ARIA' + barra de progreso, una vez."""
        terminado = pyqtSignal()

        def __init__(self, size=(420, 300), dur=2.2):
            super().__init__(None)
            self.setWindowFlags(Qt.FramelessWindowHint | Qt.Tool | Qt.WindowStaysOnTopHint)
            self.setAttribute(Qt.WA_TranslucentBackground)
            self.resize(*size)
            self._t = 0.0
            self._dur = dur
            self._timer = QTimer(self)
            self._timer.timeout.connect(self._tick)

        def start(self):
            scr = QApplication.primaryScreen().availableGeometry() if QApplication.instance() else None
            if scr:
                self.move(scr.center().x() - self.width() // 2, scr.center().y() - self.height() // 2)
            self.show()
            self._timer.start(33)

        def _tick(self):
            self._t += 0.033
            self.update()
            if progreso_boot(self._t, self._dur) >= 1.0:
                self._timer.stop()
                self.terminado.emit()
                self.close()

        def paintEvent(self, e):
            p = QPainter(self); p.setRenderHint(QPainter.Antialiasing)
            W, H = self.width(), self.height(); cx, cy = W / 2, H * 0.42
            prog = progreso_boot(self._t, self._dur)
            # fondo
            p.setBrush(QColor(6, 10, 20, 235)); p.setPen(Qt.NoPen)
            p.drawRoundedRect(QRectF(0, 0, W, H), 18, 18)
            # orbe girando
            p.save(); p.translate(cx, cy); p.rotate(self._t * 160)
            for i in range(3):
                r = 26 + i * 10
                a = int(200 * (0.5 + 0.5 * math.sin(self._t * 3 + i)))
                p.setPen(QPen(QColor(56, 189, 248, a), 2)); p.setBrush(Qt.NoBrush)
                p.drawEllipse(QRectF(-r, -r * 0.5, 2 * r, r))
            p.restore()
            # texto
            p.setPen(QColor(205, 232, 255, 240))
            f = QFont("Consolas", 12); f.setBold(True); f.setLetterSpacing(QFont.AbsoluteSpacing, 3)
            p.setFont(f)
            p.drawText(QRectF(0, cy + 40, W, 24), Qt.AlignCenter, "BOOTING ARIA")
            # barra de progreso
            bw = W * 0.6; bx = (W - bw) / 2; by = cy + 78
            p.setBrush(QColor(40, 56, 80, 160)); p.setPen(Qt.NoPen)
            p.drawRoundedRect(QRectF(bx, by, bw, 5), 3, 3)
            p.setBrush(QColor(56, 189, 248, 230))
            p.drawRoundedRect(QRectF(bx, by, bw * prog, 5), 3, 3)
            p.setPen(QColor(125, 147, 171, 220)); p.setFont(QFont("Consolas", 8))
            p.drawText(QRectF(0, by + 12, W, 16), Qt.AlignCenter, "%d%%" % int(prog * 100))
            p.end()


    class Escritorio(QWidget):
        """Dock-lanzador: iconos de apps; al tocar uno abre su Ventana (o reusa)."""
        def __init__(self, abrir_contenido=None):
            super().__init__(None)
            self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnBottomHint | Qt.Tool)
            self.setAttribute(Qt.WA_TranslucentBackground)
            self.setAttribute(Qt.WA_ShowWithoutActivating, True)
            self._abrir_contenido = abrir_contenido     # callback(app)->QWidget (o None)
            self._ventanas = {}
            self._n = 0
            self._build()

        def _build(self):
            lay = QHBoxLayout(self); lay.setContentsMargins(14, 10, 14, 10); lay.setSpacing(10)
            self._dock = QWidget(); self._dock.setObjectName("dock")
            self._dock.setStyleSheet(
                "#dock{background:rgba(10,16,32,0.82);border:1px solid rgba(56,189,248,0.3);"
                "border-radius:20px;}")
            dl = QHBoxLayout(self._dock); dl.setContentsMargins(12, 8, 12, 8); dl.setSpacing(8)
            for app in APPS:
                b = self._icono(app)
                dl.addWidget(b)
            lay.addWidget(self._dock)

        def _icono(self, app):
            col = _rgb(app["color"])
            b = QPushButton(app["icono"][:1].upper())
            b.setFixedSize(44, 44); b.setToolTip(app["nombre"])
            b.setCursor(Qt.PointingHandCursor)
            b.setStyleSheet(
                "QPushButton{color:#eaf6ff;background:rgba(%d,%d,%d,0.18);"
                "border:1px solid rgba(%d,%d,%d,0.5);border-radius:12px;"
                "font:700 15px 'Consolas';}"
                "QPushButton:hover{background:rgba(%d,%d,%d,0.32);}" % (col * 3))
            b.clicked.connect(lambda _=False, a=app: self.abrir(a))
            return b

        def abrir(self, app):
            aid = app["id"]
            if aid in self._ventanas and self._ventanas[aid].isVisible():
                self._ventanas[aid].raise_(); return self._ventanas[aid]
            cont = self._abrir_contenido(app) if callable(self._abrir_contenido) else None
            v = Ventana(app, contenido=cont)
            scr = QApplication.primaryScreen().availableGeometry() if QApplication.instance() else None
            sw, sh = (scr.width(), scr.height()) if scr else (1280, 800)
            x, y, w, h = cascada(self._n, sw=sw, sh=sh)
            v.setGeometry(x, y, w, h); self._n += 1
            v.cerrada.connect(lambda _id: self._ventanas.pop(_id, None))
            self._ventanas[aid] = v
            v.show()
            return v

        def dock_abajo(self, margen=14):
            scr = QApplication.primaryScreen().availableGeometry()
            self.adjustSize()
            self.move(scr.center().x() - self.width() // 2, scr.bottom() - self.height() - margen)
            self.show()

    def crear_escritorio(abrir_contenido=None):
        return Escritorio(abrir_contenido)
else:
    def crear_escritorio(abrir_contenido=None):
        return {"error": "PyQt5 no disponible"}
