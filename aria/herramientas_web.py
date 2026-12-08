# -*- coding: utf-8 -*-
"""ARIA - Caja de herramientas web (equivalente a la de ASAGI; del video de "15 webs útiles"):
ARIA las usa sola. Automáticas y locales: mejorar prompt (Prompt Cowboy), revisar URL/phishing
(test de Google), medir contraseña y ver si fue filtrada (Have I Been Pwned con k-anonymity, sin
clave). Las demás abren el sitio en el navegador de ARIA. Solo stdlib (sin dependencias nuevas).
catalogo/mejorar_prompt/revisar_url/fuerza_clave/hibp_prep/parsear son PUROS y testeables."""
from __future__ import annotations

import hashlib
import re
import unicodedata


def _norm(s: str) -> str:
    n = "".join(c for c in unicodedata.normalize("NFD", (s or "").lower()) if unicodedata.category(c) != "Mn")
    return re.sub(r"[¿?¡!]+", "", n).strip()


def catalogo() -> list:
    return [
        {"id": "prompt", "nombre": "Mejorar prompt", "icono": "🪄", "modo": "auto", "desc": "Convierte una idea suelta en un prompt completo.", "como": "mejora este prompt: <idea>"},
        {"id": "phishing", "nombre": "Revisar enlace", "icono": "🛡️", "modo": "auto", "desc": "Dice si un enlace huele a estafa.", "como": "revisa este enlace: <url>"},
        {"id": "clave", "nombre": "Revisar contraseña", "icono": "🔐", "modo": "auto", "desc": "Mide tu contraseña y revisa si fue filtrada (sin enviarla entera).", "como": "revisa la contraseña <clave>"},
        {"id": "radio", "nombre": "Radio del mundo", "icono": "📻", "modo": "abrir", "url": "https://radio.garden", "desc": "Emisoras de todo el planeta.", "como": "pon radio"},
        {"id": "ambiente", "nombre": "Sonido ambiente", "icono": "🌧️", "modo": "abrir", "url": "https://asoftmurmur.com", "desc": "Lluvia, fuego, viento para concentrarte.", "como": "fondo de lluvia"},
        {"id": "tempmail", "nombre": "Correo temporal", "icono": "📨", "modo": "abrir", "url": "https://temp-mail.org", "desc": "Email de un solo uso.", "como": "correo temporal"},
        {"id": "privnote", "nombre": "Nota secreta", "icono": "🕵️", "modo": "abrir", "url": "https://privnote.com", "desc": "Mensaje cifrado que se autodestruye.", "como": "nota secreta"},
        {"id": "reparar", "nombre": "Cómo reparar", "icono": "🔧", "modo": "abrir", "url": "https://es.ifixit.com", "desc": "Guías para reparar casi cualquier cosa.", "como": "como reparar ..."},
        {"id": "tabla", "nombre": "Tabla periódica", "icono": "⚗️", "modo": "abrir", "url": "https://ptable.com/?lang=es", "desc": "Tabla periódica interactiva.", "como": "tabla periodica"},
        {"id": "cuerpo", "nombre": "Cuerpo 3D", "icono": "🫀", "modo": "abrir", "url": "https://human.biodigital.com", "desc": "Cuerpo humano 3D por capas.", "como": "cuerpo humano 3d"},
        {"id": "camaras", "nombre": "Cámaras del mundo", "icono": "📹", "modo": "abrir", "url": "https://worldcam.io", "desc": "Cámaras públicas de ciudades en un globo 3D.", "como": "camaras del mundo"},
        {"id": "pdf", "nombre": "Web a PDF limpio", "icono": "🖨️", "modo": "abrir", "url": "https://www.printfriendly.com", "desc": "Quita anuncios y guarda como PDF.", "como": "guarda esta web en pdf"},
    ]


def mejorar_prompt(texto: str, tipo: str = "") -> str:
    idea = (texto or "").strip()
    if not idea:
        return ""
    t = _norm(idea)
    rol = "un asistente experto"
    if re.search(r"logo|dise|afiche|poster|banner|flyer|imagen|ilustra", t):
        rol = "un diseñador gráfico senior"
    elif re.search(r"codigo|funcion|programa|script|app|web|bug|error", t):
        rol = "un ingeniero de software senior"
    elif re.search(r"correo|email|mensaje|carta|post|publicaci", t):
        rol = "un redactor profesional"
    elif re.search(r"plan|negocio|estrategia|marketing|vender", t):
        rol = "un estratega con experiencia"
    elif re.search(r"resum|explica|ensena|estudia|aprende", t):
        rol = "un profesor claro y paciente"
    ctx = tipo or "dame lo necesario para usarlo de una vez; si falta un dato clave, pregúntalo primero en vez de inventarlo"
    return "\n".join([
        "Actúa como " + rol + ".",
        "Tarea: " + idea + ".",
        "Contexto: " + ctx + ".",
        "Formato: respuesta ordenada, con pasos o secciones y ejemplos cuando ayuden.",
        "Requisitos: sé específico y conciso, nada de relleno; en español.",
    ])


def revisar_url(url: str) -> dict:
    u = (url or "").strip()
    if not u:
        return {"riesgo": "bajo", "nivel": 0, "senales": ["No diste ningún enlace."]}
    s, riesgo = [], 0
    sin_proto = re.sub(r"^[a-z]+://", "", u, flags=re.I)
    host = re.split(r"[/?#]", sin_proto)[0].lower()
    if not re.match(r"^https://", u, re.I):
        s.append("No usa HTTPS (conexión no segura)."); riesgo += 1
    if "@" in u:
        s.append('Tiene una "@" en el enlace: puede esconder el destino real.'); riesgo += 2
    if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", host):
        s.append("El sitio es un número de IP, no un nombre: muy sospechoso."); riesgo += 2
    if "xn--" in host:
        s.append("Usa caracteres disfrazados (punycode) para imitar otra web."); riesgo += 2
    if host.count(".") >= 4:
        s.append("Demasiados subdominios: a veces esconden la web real."); riesgo += 1
    if re.search(r"\.(zip|mov|top|xyz|click|gq|tk|ml|cf|rest|country)$", host):
        s.append("Termina en una extensión muy usada por estafas."); riesgo += 1
    reg = ".".join(host.split(".")[-2:])
    for m in ["paypal", "bcp", "interbank", "bbva", "scotiabank", "banco", "netflix", "whatsapp", "facebook", "instagram", "google", "microsoft", "apple"]:
        if m in host and not reg.startswith(m):
            s.append('Menciona "' + m + '" pero el dominio real no es suyo: típico engaño.'); riesgo += 2
    if len(sin_proto) > 90:
        s.append("Enlace larguísimo: suelen ocultar algo."); riesgo += 1
    if not s:
        s.append("No veo señales típicas de estafa. Igual, nunca pongas tu contraseña si llegaste por un correo o mensaje.")
    nivel = "alto" if riesgo >= 3 else ("medio" if riesgo >= 1 else "bajo")
    return {"riesgo": nivel, "nivel": riesgo, "senales": s}


def fuerza_clave(clave: str) -> dict:
    c = clave or ""
    p, tips = 0, []
    if len(c) >= 12:
        p += 2
    elif len(c) >= 8:
        p += 1
    else:
        tips.append("Hazla de 12+ caracteres.")
    if re.search(r"[a-z]", c):
        p += 1
    if re.search(r"[A-Z]", c):
        p += 1
    else:
        tips.append("Agrega mayúsculas.")
    if re.search(r"\d", c):
        p += 1
    else:
        tips.append("Agrega números.")
    if re.search(r"[^A-Za-z0-9]", c):
        p += 1
    else:
        tips.append("Agrega un símbolo.")
    if re.match(r"(?i)^(123456|password|qwerty|111111|abc123|contrasena|clave)", c) or re.search(r"(.)\1{3,}", c):
        p = min(p, 1); tips.append("Evita patrones comunes o repetidos.")
    nivel = "fuerte" if p >= 5 else ("media" if p >= 3 else "débil")
    return {"nivel": nivel, "puntos": p, "consejos": tips}


def hibp_prep(sha1hex: str) -> dict:
    h = re.sub(r"[^0-9A-F]", "", (sha1hex or "").upper())
    return {"prefix": h[:5], "suffix": h[5:]}


def parsear(texto: str):
    raw = (texto or "").strip()
    n = _norm(raw)
    if re.match(r"^(herramientas|caja de herramientas|mis herramientas|herramientas web|utiles)$", n):
        return {"accion": "abrir"}
    mp = re.match(r"^mejora(?:r)?(?: este| el)? prompt:?\s*(.+)$", raw, re.I)
    if mp:
        return {"accion": "prompt", "arg": mp.group(1).strip()}
    mu = re.match(r"^(?:revisa|chequea|analiza)(?: este| el)? (?:enlace|url|link|web|sitio):?\s*(.+)$", raw, re.I)
    if mu:
        return {"accion": "phishing", "arg": mu.group(1).strip()}
    mc = re.match(r"^revisa(?:r)?(?: mi| la)? (?:contrasena|contraseña|clave|password):?\s*(.+)$", raw, re.I)
    if mc:
        return {"accion": "clave", "arg": mc.group(1).strip()}
    if re.match(r"^(me filtraron|filtraron mis datos|me hackearon)", n):
        return {"accion": "clave", "arg": ""}
    for it in catalogo():
        if n == _norm(it["nombre"]) or (it["modo"] == "abrir" and n == _norm(it["como"])):
            return {"accion": "abrir", "id": it["id"]}
    return None


def hibp_clave(clave: str) -> dict:
    """Consulta Have I Been Pwned por k-anonymity (solo envía 5 caracteres del hash). stdlib."""
    try:
        import urllib.request
        h = hashlib.sha1((clave or "").encode("utf-8")).hexdigest().upper()
        p = hibp_prep(h)
        req = urllib.request.Request("https://api.pwnedpasswords.com/range/" + p["prefix"], headers={"Add-Padding": "true", "User-Agent": "ARIA"})
        with urllib.request.urlopen(req, timeout=8) as r:
            txt = r.read().decode("utf-8", "replace")
        veces = 0
        for ln in txt.splitlines():
            pp = ln.split(":")
            if pp and pp[0].strip().upper() == p["suffix"]:
                veces = int(pp[1]) if len(pp) > 1 and pp[1].strip().isdigit() else 0
        return {"ok": True, "filtrada": veces > 0, "veces": veces}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)}


# ---- Panel nativo ----
def abrir(shell=None):
    from PyQt5.QtWidgets import QDialog, QVBoxLayout, QHBoxLayout, QLabel, QPushButton, QFrame, QScrollArea, QWidget
    from PyQt5.QtCore import Qt

    dlg = QDialog(shell)
    dlg.setWindowTitle("ARIA - Caja de herramientas")
    dlg.setMinimumSize(470, 560)
    dlg.setStyleSheet(
        "QDialog{background:#0a0409;}"
        "QLabel{color:#F0F0F8;font-family:'Rajdhani','Segoe UI',sans-serif;}"
        "QLabel#t{color:#FFD700;font-size:16px;font-weight:800;}"
        "QLabel#nm{color:#FFD700;font-size:13px;font-weight:700;}"
        "QLabel#ds{color:#9aa0b0;font-size:11px;}"
        "QLabel#cm{color:#DC143C;font-family:'Consolas',monospace;font-size:11px;}"
        "QFrame#card{background:#120610;border:1px solid #2a1820;border-radius:10px;}"
        "QPushButton{background:#120610;color:#FFD700;border:1px solid #3a1522;border-radius:6px;padding:7px 10px;font-weight:700;}"
        "QPushButton:hover{border:1px solid #FFD700;}"
        "QScrollArea{border:none;background:transparent;}"
    )
    cont = QWidget(); root = QVBoxLayout(cont); root.setContentsMargins(16, 16, 16, 16); root.setSpacing(8)
    t = QLabel("🧰 CAJA DE HERRAMIENTAS"); t.setObjectName("t"); root.addWidget(t)

    def ejec(it):
        try:
            if it["modo"] == "abrir":
                shell.entrada.setText("ve a " + it["url"])
            else:
                shell.entrada.setText(it["como"])
            shell._enviar()
        except Exception:
            pass
        dlg.close()

    for it in catalogo():
        c = QFrame(); c.setObjectName("card"); row = QHBoxLayout(c); row.setContentsMargins(10, 8, 10, 8); row.setSpacing(10)
        ic = QLabel(it["icono"]); ic.setStyleSheet("font-size:20px;")
        mid = QVBoxLayout(); mid.setSpacing(1)
        nm = QLabel(it["nombre"]); nm.setObjectName("nm")
        ds = QLabel(it["desc"]); ds.setObjectName("ds"); ds.setWordWrap(True)
        cm = QLabel(it["como"]); cm.setObjectName("cm")
        mid.addWidget(nm); mid.addWidget(ds); mid.addWidget(cm)
        b = QPushButton("ASAGI lo hace" if it["modo"] == "auto" else "abre")
        b.clicked.connect(lambda _=False, x=it: ejec(x))
        row.addWidget(ic); row.addLayout(mid, 1); row.addWidget(b)
        root.addWidget(c)
    root.addStretch(1)

    scroll = QScrollArea(); scroll.setWidgetResizable(True); scroll.setWidget(cont)
    outer = QVBoxLayout(dlg); outer.setContentsMargins(0, 0, 0, 0); outer.addWidget(scroll)
    dlg.show(); dlg.raise_()
    try:
        shell.__dict__.setdefault("_paneles", []).append(dlg)
    except Exception:
        pass
    return dlg
