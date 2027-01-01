# -*- coding: utf-8 -*-
"""ARIA — sistema cableado: catálogo único de conectores y enrutado por capacidad.

Daniel conectó muchos servicios (Vercel AI Gateway, vidIQ, Runway, Modal, ElevenLabs,
HuggingFace, Exa, Tavily, Rampify, Toffu, Bitdefender, hosting, Expo, etc.). Este módulo
NO llama a ninguno: es el mapa que dice, para cada CAPACIDAD (cerebro, imagen, video, voz,
investigar, seo, hosting, 3d, ads, seguridad, conocimiento), qué conector la cubre, cuánto
cuesta y qué nivel de supervisión necesita (vía fabrica_agentes).

Distinción importante y honesta:
  - runtime=True  → ARIA puede llamarlo directo en la PC con la clave de Daniel (hoy: el
    Vercel AI Gateway, que ya usa nube_gateway.py). El celular NO; le pide a ARIA por el
    enlace (regla 4: RAM del cel mínima).
  - runtime=False → lo usa Claude/el piloto en la nube con las MCP de Daniel (generar el
    reel, investigar, auditar SEO). No corre dentro de la app en el teléfono.

Costo: "gratis" (sin créditos ni dinero), "creditos" (gasta créditos de su cuenta, requiere
OK de Daniel) o "cuenta" (necesita cuenta/plan/dinero de Daniel). Todo lo que gasta o es
público queda en nivel HUMANO (regla 9). Implementación stdlib pura.
"""
try:
    import fabrica_agentes as _fa
except Exception:  # pragma: no cover - respaldo si se importa fuera de aria/
    _fa = None

AUTO = "auto"
REVISAR = "revisar"
HUMANO = "humano"

# Catálogo. capacidad = para qué sirve; costo/runtime como arriba.
CATALOGO = (
    # --- Cerebro / texto ---
    {"id": "vercel_gateway", "nombre": "Vercel AI Gateway", "capacidad": "cerebro",
     "para_que": "cerebro grande de ARIA (texto); Nemotron gratis + Gemini rápido",
     "costo": "gratis", "runtime": True},
    {"id": "huggingface", "nombre": "HuggingFace", "capacidad": "cerebro",
     "para_que": "descubrir/leer modelos GGUF para el cerebro local de respaldo",
     "costo": "gratis", "runtime": False},
    {"id": "modal", "nombre": "Modal (GPU)", "capacidad": "cerebro",
     "para_que": "correr modelos muy grandes o tareas GPU puntuales en la nube",
     "costo": "creditos", "runtime": False},
    # --- Imagen ---
    {"id": "vercel_imagen", "nombre": "Vercel AI Gateway (imagen)", "capacidad": "imagen",
     "para_que": "arte de AnimeVerse/KODAMA y upscale por el mismo gateway",
     "costo": "cuenta", "runtime": True},  # imagen por gateway pide tarjeta en Vercel
    {"id": "modal_imagen", "nombre": "Modal (imagen GPU)", "capacidad": "imagen",
     "para_que": "Real-ESRGAN/Stable Diffusion/upscale anime en GPU propia",
     "costo": "creditos", "runtime": False},
    # --- Video ---
    {"id": "vercel_video", "nombre": "Vercel AI Gateway (video)", "capacidad": "video",
     "para_que": "texto→video (Wan 2.5–2.7, HappyWan) para clips del sitio/reels",
     "costo": "creditos", "runtime": True},
    {"id": "vidiq", "nombre": "vidIQ", "capacidad": "video",
     "para_que": "reels con video + voz reales, SEO de YouTube y tendencias",
     "costo": "creditos", "runtime": False},
    {"id": "runway", "nombre": "Runway", "capacidad": "video",
     "para_que": "video/animación de foto (avatar de AURA, LivePortrait-like)",
     "costo": "creditos", "runtime": False},
    # --- Voz ---
    {"id": "elevenlabs", "nombre": "ElevenLabs", "capacidad": "voz",
     "para_que": "voz premium y por personaje; diseño de voz de AURA",
     "costo": "creditos", "runtime": False},
    {"id": "vercel_voz", "nombre": "Vercel AI Gateway (voz)", "capacidad": "voz",
     "para_que": "TTS/transcripción por el gateway", "costo": "cuenta", "runtime": True},
    # --- Investigar / contenido ---
    {"id": "exa", "nombre": "Exa", "capacidad": "investigar",
     "para_que": "búsqueda y research de tendencias de anime", "costo": "gratis", "runtime": False},
    {"id": "tavily", "nombre": "Tavily", "capacidad": "investigar",
     "para_que": "leer páginas y confirmar datos para artículos", "costo": "gratis", "runtime": False},
    # --- SEO / monetización ---
    {"id": "rampify", "nombre": "Rampify", "capacidad": "seo",
     "para_que": "auditar y mejorar el SEO del sitio de anime", "costo": "gratis", "runtime": False},
    {"id": "toffu", "nombre": "Toffu", "capacidad": "ads",
     "para_que": "campañas de anuncios del sitio", "costo": "cuenta", "runtime": False},
    # --- Hosting 24/7 ---
    {"id": "railway", "nombre": "Railway", "capacidad": "hosting",
     "para_que": "AURA/automatizaciones 24/7 sin la PC encendida", "costo": "cuenta", "runtime": False},
    {"id": "render", "nombre": "Render", "capacidad": "hosting",
     "para_que": "servicios/cron 24/7", "costo": "cuenta", "runtime": False},
    {"id": "cloudflare", "nombre": "Cloudflare", "capacidad": "hosting",
     "para_que": "Workers/DNS para el sitio", "costo": "cuenta", "runtime": False},
    {"id": "neon", "nombre": "Neon", "capacidad": "hosting",
     "para_que": "base de datos Postgres para el sitio/monetización", "costo": "cuenta", "runtime": False},
    # --- Apps / build ---
    {"id": "expo", "nombre": "Expo", "capacidad": "apps",
     "para_que": "compilar y publicar la app Android sin Android Studio", "costo": "cuenta", "runtime": False},
    {"id": "lovable", "nombre": "Lovable", "capacidad": "apps",
     "para_que": "construir webs/apps del ecosistema", "costo": "cuenta", "runtime": False},
    # --- Seguridad ---
    {"id": "bitdefender", "nombre": "Bitdefender", "capacidad": "seguridad",
     "para_que": "revisar links, huella digital, contraseñas (protege a Daniel)",
     "costo": "gratis", "runtime": False},
    # --- Conocimiento ---
    {"id": "notion", "nombre": "Notion", "capacidad": "conocimiento",
     "para_que": "base de conocimiento y borradores de contenido", "costo": "gratis", "runtime": False},
    {"id": "gdrive", "nombre": "Google Drive", "capacidad": "conocimiento",
     "para_que": "leer/guardar archivos de Daniel", "costo": "gratis", "runtime": False},
)

CAPACIDADES = ("cerebro", "imagen", "video", "voz", "investigar", "seo", "ads",
               "hosting", "apps", "seguridad", "conocimiento")


def nivel(conector):
    """Nivel de supervisión de usar un conector: gratis→auto, lo demás→humano (regla 9)."""
    if conector.get("costo") == "gratis":
        return AUTO
    return HUMANO  # créditos o cuenta: siempre OK de Daniel


def por_capacidad(cap):
    """Conectores que cubren una capacidad, los gratis y de runtime primero."""
    lista = [c for c in CATALOGO if c["capacidad"] == cap]
    return sorted(lista, key=lambda c: (c["costo"] != "gratis", not c["runtime"]))


def ruta(cap):
    """El conector principal para una capacidad (el preferido de por_capacidad), o None."""
    opc = por_capacidad(cap)
    return opc[0] if opc else None


def puede_gratis(cap):
    """True si hay una opción gratis para esa capacidad."""
    return any(c["costo"] == "gratis" for c in por_capacidad(cap))


def resumen():
    total = len(CATALOGO)
    gratis = len([c for c in CATALOGO if c["costo"] == "gratis"])
    runtime = len([c for c in CATALOGO if c["runtime"]])
    return "%d conectores, %d gratis, %d llamables por ARIA en runtime" % (total, gratis, runtime)


# Contrato del enlace: el celular (ASAGI) pide a ARIA que use un conector (regla 4).
def pedido_enlace(capacidad, accion, datos=None):
    """Arma el mensaje que ASAGI manda a ARIA por el enlace para usar un conector."""
    return {"tipo": "conector", "capacidad": capacidad, "accion": accion, "datos": datos or {}}


if __name__ == "__main__":
    # Catálogo coherente
    ids = [c["id"] for c in CATALOGO]
    assert len(ids) == len(set(ids)), "ids únicos"
    for c in CATALOGO:
        assert c["capacidad"] in CAPACIDADES, "capacidad válida: %s" % c["capacidad"]
        assert c["costo"] in ("gratis", "creditos", "cuenta"), c["costo"]
    # Cerebro: el preferido es el Vercel Gateway (gratis + runtime)
    assert ruta("cerebro")["id"] == "vercel_gateway", "cerebro -> gateway"
    assert puede_gratis("cerebro") is True
    # Investigar y seo tienen opción gratis
    assert puede_gratis("investigar") is True and puede_gratis("seo") is True
    # Video no es gratis (todo gasta créditos/cuenta) -> su ruta NO es gratis
    assert ruta("video")["costo"] in ("creditos", "cuenta")
    assert puede_gratis("video") is False
    # Niveles: gratis -> auto; con costo -> humano
    assert nivel({"costo": "gratis"}) == AUTO
    assert nivel({"costo": "creditos"}) == HUMANO
    assert nivel({"costo": "cuenta"}) == HUMANO
    # Coherencia con fabrica_agentes si está disponible
    if _fa is not None:
        assert nivel({"costo": "gratis"}) == _fa.AUTO
        assert nivel({"costo": "cuenta"}) == _fa.HUMANO
    # Pedido de enlace bien formado
    p = pedido_enlace("video", "reel", {"tema": "anime"})
    assert p["tipo"] == "conector" and p["capacidad"] == "video" and p["datos"]["tema"] == "anime"
    # Cada capacidad tiene al menos un conector
    for cap in CAPACIDADES:
        assert por_capacidad(cap), "sin conector para %s" % cap
    print("conectores.py OK — %s" % resumen())
