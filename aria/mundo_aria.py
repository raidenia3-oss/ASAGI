# -*- coding: utf-8 -*-
"""ARIA - El Mundo: mapa-juego de ARIA (equivalente al de ASAGI) en PyQt NATIVO.

Roster de dominios de ARIA (escritorio, navegador, taller web, editor, musa, correo, enlace,
voz, Claude, orquesta, ambiente). Al tocar un dominio ves sus "tecnicas"; al tocar una tecnica,
ARIA ejecuta el comando de verdad (entrada.setText + _enviar). Estetica de juego de pelea anime
con la paleta fija (#080408 / #DC143C / #FFD700 / #F0F0F8, sin cian). Sin dependencias nuevas y
sin motor web (ARIA usa texto Qt, no HTML completo): todo con QSS.
"""
from PyQt5.QtWidgets import (QDialog, QWidget, QGridLayout, QVBoxLayout, QHBoxLayout,
                             QPushButton, QLabel, QFrame, QScrollArea)
from PyQt5.QtCore import Qt

# (icono, nombre, "clase"/jjk, [(etiqueta, comando real), ...])
DOMINIOS = [
    ("\U0001F5A5️", "Escritorio", "Sistema",
     [("Ver mis apps", "apps"), ("Mis archivos", "mis archivos"), ("Ventanas abiertas", "ventanas"), ("Abre Spotify", "abre spotify")]),
    ("\U0001F310", "Navegador", "Web",
     [("Navega", "ve a google.com"), ("Mis sesiones", "mis sesiones"), ("Usa mis cookies", "usa mis sesiones de chrome")]),
    ("⚒️", "Taller Web", "Crear",
     [("Crea una web", "crea una web de polleria en Brena")]),
    ("\U0001F3AC", "Estudio", "Video",
     [("Edita un video", "edita un video")]),
    ("\U0001F4DA", "Musa", "Saber",
     [("Estudia sola", "estudia los agujeros negros")]),
    ("\U0001F4E7", "Correo", "Gmail",
     [("Revisa el correo", "revisa mi correo")]),
    ("\U0001F52E", "Enlace", "ASAGI",
     [("Muestra el QR", "muestra el qr"), ("Pasalo al celular", "pasalo al celular"), ("Que hizo ASAGI", "que hizo el celular")]),
    ("\U0001F399️", "Voz", "Tecnica",
     [("Modo mascota", "mascota")]),
    ("\U0001F9E0", "Claude", "Revision",
     [("Conecta Claude", "conecta claude"), ("Revision de codigo", "activa revision de claude")]),
    ("\U0001F91D", "Orquesta", "Enjambre",
     [("Orquesta los agentes", "orquesta")]),
    ("\U0001F5BC️", "Ambiente", "Fondo",
     [("Fondo de lluvia", "fondo de lluvia"), ("Radio", "pon radio")]),
]

_QSS = """
QDialog { background: #0a0409; }
QLabel { color: #F0F0F8; font-family: 'Rajdhani','Segoe UI',sans-serif; }
QLabel#nm { font-size: 24px; font-weight: 700; color: #FFD700; }
QLabel#rk { font-size: 11px; font-weight: 700; color: #DC143C; }
QLabel#orb { border-radius: 27px; color: #080408; font-size: 22px; font-weight: bold;
  background: qradialgradient(cx:0.38, cy:0.32, radius:0.9, fx:0.38, fy:0.32,
  stop:0 #ffffff, stop:0.35 #FFD700, stop:0.75 #DC143C, stop:1 #5a0817); }
QLabel#ttl { font-size: 13px; font-weight: 700; color: #FFD700; }
QFrame#sep { background: #DC143C; border: none; max-height: 2px; }
QPushButton#card { color: #F0F0F8; font-size: 13px; font-weight: 700; padding: 10px;
  border: 1px solid #3a1522; border-radius: 4px;
  background: qlineargradient(x1:0, y1:0, x2:0.6, y2:1, stop:0 #2a0f1a, stop:0.55 #120610, stop:1 #0a0409); }
QPushButton#card:hover { border: 1px solid #FFD700; }
QPushButton#card:pressed { background: #2a0c18; }
QPushButton#mv { color: #F0F0F8; font-size: 13px; text-align: left; padding: 9px 12px; border-radius: 0;
  background: #0f0610; border: 1px solid #2a1018; border-left: 3px solid #DC143C; }
QPushButton#mv:hover { color: #FFD700; border-left: 3px solid #FFD700; }
QScrollArea { border: none; background: transparent; }
QScrollBar:vertical { background: #120610; width: 10px; }
QScrollBar::handle:vertical { background: #3a1522; border-radius: 4px; }
"""


class MundoARIA(QDialog):
    def __init__(self, ejecutar, parent=None):
        super().__init__(parent)
        self._ejecutar = ejecutar
        self.setWindowTitle("ARIA - El Mundo")
        self.setMinimumSize(580, 680)
        self.setStyleSheet(_QSS)

        cont = QWidget()
        root = QVBoxLayout(cont)
        root.setContentsMargins(16, 16, 16, 16)
        root.setSpacing(12)

        hd = QHBoxLayout()
        orb = QLabel("✦"); orb.setObjectName("orb"); orb.setFixedSize(54, 54); orb.setAlignment(Qt.AlignCenter)
        who = QVBoxLayout(); who.setSpacing(2)
        nm = QLabel("ARIA"); nm.setObjectName("nm")
        rk = QLabel("GRADO ESPECIAL · ESCRITORIO"); rk.setObjectName("rk")
        who.addWidget(nm); who.addWidget(rk)
        hd.addWidget(orb); hd.addLayout(who); hd.addStretch(1)
        root.addLayout(hd)

        sep = QFrame(); sep.setObjectName("sep"); sep.setFrameShape(QFrame.HLine); root.addWidget(sep)
        t1 = QLabel("SELECCIONA TU DOMINIO"); t1.setObjectName("ttl"); root.addWidget(t1)

        grid = QGridLayout(); grid.setSpacing(9)
        for i, d in enumerate(DOMINIOS):
            b = QPushButton(d[0] + "\n" + d[1]); b.setObjectName("card"); b.setMinimumHeight(92)
            b.clicked.connect(lambda _=False, dd=d: self._sel(dd))
            grid.addWidget(b, i // 3, i % 3)
        gw = QWidget(); gw.setLayout(grid); root.addWidget(gw)

        self._det_t = QLabel("Toca un dominio para ver sus tecnicas"); self._det_t.setObjectName("ttl")
        root.addWidget(self._det_t)
        self._det_w = QWidget(); self._det = QVBoxLayout(self._det_w); self._det.setSpacing(7)
        self._det.setContentsMargins(0, 0, 0, 0)
        root.addWidget(self._det_w)
        root.addStretch(1)

        scroll = QScrollArea(); scroll.setWidgetResizable(True); scroll.setWidget(cont)
        outer = QVBoxLayout(self); outer.setContentsMargins(0, 0, 0, 0); outer.addWidget(scroll)

    def _sel(self, d):
        self._det_t.setText("TÉCNICAS · " + d[1].upper())
        while self._det.count():
            it = self._det.takeAt(0)
            w = it.widget()
            if w is not None:
                w.deleteLater()
        for etiqueta, cmd in d[3]:
            b = QPushButton("▶  " + etiqueta); b.setObjectName("mv")
            b.clicked.connect(lambda _=False, c=cmd: self._run(c))
            self._det.addWidget(b)

    def _run(self, cmd):
        try:
            self._ejecutar(cmd)
        except Exception:
            pass
        self.close()


def abrir_mundo(shell):
    """Abre el Mundo de ARIA. Los comandos se ejecutan por la entrada normal de ARIA."""
    def ejecutar(cmd):
        try:
            shell.entrada.setText(cmd)
            shell._enviar()
        except Exception:
            pass
    dlg = MundoARIA(ejecutar, shell)
    try:
        shell.__dict__.setdefault("_mundo_dlgs", []).append(dlg)   # mantener referencia viva
    except Exception:
        pass
    dlg.show()
    dlg.raise_()
    return dlg
