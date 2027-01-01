# -*- coding: utf-8 -*-
"""Animador de marionetas 2D por CPU — contenido de AnimeVerse sin GPU ni créditos.

Idea del video (1-ene-2027, "Cómo hacer dibujos animados con IA GRATIS, sin gráfica
y sin límite"): el personaje se dibuja UNA sola vez (con una IA de imagen), y el
programa le pone ojos/boca y "tira de los hilos" para moverlo y hacerlo hablar,
fotograma a fotograma, con el PROCESADOR. Sin créditos, sin cupo, sin GPU.

Este módulo calcula el PLAN de animación (qué boca, ojos y desplazamiento por
fotograma) con stdlib pura — por eso se puede probar sin red ni imágenes — y arma
el comando de ffmpeg (dependencia ya aprobada) que junta los fotogramas + el audio
en un MP4. El compositor de imágenes usa Pillow si está; si no, degrada y avisa,
sin romper. Respeta reglas: lo pesado en la PC (regla 4), personajes inventados (sin
copyright), nada nuevo que instalar a la fuerza.

Un "rig" de marioneta son capas PNG con fondo transparente:
  base (cuerpo+cabeza sin boca ni ojos), ojos_abiertos, ojos_cerrados,
  y bocas por visema: cerrada, a, e, i, o, u, mmm.
"""
import math

FPS = 12                        # suficiente para estilo "dibujo animado", barato en CPU
BOCAS = ("cerrada", "a", "e", "i", "o", "u", "mmm")
OJOS = ("abiertos", "cerrados")

# Capas que el rig debe tener (PNG transparentes del mismo tamaño).
def rig_requerido():
    capas = ["base", "ojos_abiertos", "ojos_cerrados"]
    capas += ["boca_" + b for b in BOCAS]
    return capas

# Vocal/consonante -> visema de boca (aprox. en español).
_VISEMA = {
    "a": "a", "á": "a", "e": "e", "é": "e", "i": "i", "í": "i",
    "o": "o", "ó": "o", "u": "u", "ú": "u", "ü": "u",
    "m": "mmm", "b": "mmm", "p": "mmm",
}


def visema_de_letra(ch):
    """Devuelve el visema de una letra; consonantes normales -> 'e' (boca entreabierta)."""
    ch = (ch or "").lower()
    if ch in _VISEMA:
        return _VISEMA[ch]
    if ch.isalpha():
        return "e"
    return "cerrada"   # espacio/puntuación = boca cerrada (pausa)


def visemas_de(texto, duracion, fps=FPS):
    """Reparte las bocas del texto a lo largo de 'duracion' seg. -> lista de visema por fotograma.

    Una letra 'suena' repartida en los fotogramas; los espacios cierran la boca.
    """
    texto = (texto or "").strip()
    n = max(1, int(round(duracion * fps)))
    if not texto:
        return ["cerrada"] * n
    out = []
    L = len(texto)
    for f in range(n):
        idx = min(L - 1, int(f * L / n))
        out.append(visema_de_letra(texto[idx]))
    return out


def parpadeos(duracion, fps=FPS, cada=3.0, dur_parpadeo=0.12):
    """Fotogramas en los que los ojos están CERRADOS (parpadeo natural cada ~3 s)."""
    n = max(1, int(round(duracion * fps)))
    cerrados = set()
    t = cada
    while t < duracion:
        ini = int(t * fps)
        for f in range(ini, int((t + dur_parpadeo) * fps) + 1):
            if 0 <= f < n:
                cerrados.add(f)
        t += cada
    return cerrados


def bob(f, fps=FPS, amplitud=4, periodo=2.5):
    """Desplazamiento vertical (px) del personaje en el fotograma f — respiración/idle."""
    return round(amplitud * math.sin(2 * math.pi * (f / fps) / periodo))


def plan(texto, duracion, fps=FPS):
    """Plan completo: por cada fotograma -> {boca, ojos, dy}. Es lo que el compositor pinta."""
    vis = visemas_de(texto, duracion, fps)
    cerrados = parpadeos(duracion, fps)
    frames = []
    for f in range(len(vis)):
        frames.append({
            "f": f,
            "boca": vis[f],
            "ojos": "cerrados" if f in cerrados else "abiertos",
            "dy": bob(f, fps),
        })
    return {"fps": fps, "duracion": duracion, "frames": frames}


def comando_ffmpeg(dir_frames, audio, salida, fps=FPS):
    """Arma el comando ffmpeg que junta los PNG (frame_%05d.png) + audio en un MP4 9:16.

    No ejecuta nada: devuelve la lista de argumentos. ffmpeg ya está aprobado.
    -preset veryfast para no hacer esperar (encoder CPU).
    """
    cmd = ["ffmpeg", "-y", "-framerate", str(fps),
           "-i", dir_frames.rstrip("/") + "/frame_%05d.png"]
    if audio:
        cmd += ["-i", audio, "-c:a", "aac", "-shortest"]
    cmd += ["-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", salida]
    return cmd


def render(rig, texto, duracion, dir_frames, salida, audio=None, fps=FPS):
    """Pinta los fotogramas con Pillow y llama a ffmpeg. Degrada si falta Pillow/ffmpeg.

    rig: dict {capa: ruta_png}. Devuelve {ok, motivo?, comando}.
    """
    try:
        from PIL import Image  # Pillow: ya usado por chibi.py/gen_imagen.py
    except Exception:
        return {"ok": False, "motivo": "falta Pillow en la PC (lo instala ARIA en segundo plano)",
                "comando": comando_ffmpeg(dir_frames, audio, salida, fps)}
    import os
    os.makedirs(dir_frames, exist_ok=True)
    try:
        base = Image.open(rig["base"]).convert("RGBA")
    except Exception as e:
        return {"ok": False, "motivo": "no pude abrir la capa base: %s" % e,
                "comando": comando_ffmpeg(dir_frames, audio, salida, fps)}
    p = plan(texto, duracion, fps)
    W, H = base.size
    cache = {}

    def capa(nombre):
        if nombre not in cache:
            try:
                cache[nombre] = Image.open(rig[nombre]).convert("RGBA")
            except Exception:
                cache[nombre] = None
        return cache[nombre]

    for fr in p["frames"]:
        lienzo = Image.new("RGBA", (W, H), (8, 4, 8, 255))  # fondo #080408
        cuerpo = base.copy()
        ojos = capa("ojos_" + fr["ojos"])
        boca = capa("boca_" + fr["boca"]) or capa("boca_cerrada")
        for capa_img in (ojos, boca):
            if capa_img is not None:
                cuerpo.alpha_composite(capa_img)
        lienzo.alpha_composite(cuerpo, (0, fr["dy"]))
        lienzo.convert("RGB").save("%s/frame_%05d.png" % (dir_frames.rstrip("/"), fr["f"]))
    return {"ok": True, "fotogramas": len(p["frames"]),
            "comando": comando_ffmpeg(dir_frames, audio, salida, fps)}


if __name__ == "__main__":
    # Rig: 3 capas de ojos/base + 7 bocas = 10 capas
    assert len(rig_requerido()) == 3 + len(BOCAS)
    assert "boca_mmm" in rig_requerido() and "ojos_cerrados" in rig_requerido()
    # Visemas por letra
    assert visema_de_letra("a") == "a" and visema_de_letra("m") == "mmm"
    assert visema_de_letra(" ") == "cerrada" and visema_de_letra("s") == "e"
    # Reparto de visemas a fotogramas
    v = visemas_de("hola", 1.0, fps=12)
    assert len(v) == 12, "12 fps * 1 s = 12 fotogramas"
    assert set(v) <= set(BOCAS), "solo bocas válidas"
    assert visemas_de("", 1.0, fps=10) == ["cerrada"] * 10, "sin texto -> boca cerrada"
    # Parpadeo: en 7 s hay al menos un parpadeo (cada 3 s)
    cer = parpadeos(7.0, fps=12)
    assert len(cer) >= 1 and all(isinstance(x, int) for x in cer)
    assert parpadeos(1.0, fps=12) == set() or len(parpadeos(1.0, fps=12)) == 0, "clip corto: sin parpadeo"
    # Bob oscila y vuelve
    assert bob(0) == 0
    assert any(bob(f) != 0 for f in range(12)), "el idle se mueve"
    # Plan bien formado
    pl = plan("hola mundo", 2.0, fps=12)
    assert pl["fps"] == 12 and len(pl["frames"]) == 24
    assert all(set(x) == {"f", "boca", "ojos", "dy"} for x in pl["frames"])
    assert all(x["ojos"] in OJOS and x["boca"] in BOCAS for x in pl["frames"])
    # Comando ffmpeg: con y sin audio
    c = comando_ffmpeg("/tmp/fr", "voz.mp3", "out.mp4", fps=12)
    assert c[0] == "ffmpeg" and "libx264" in c and "veryfast" in c and "voz.mp3" in c
    c2 = comando_ffmpeg("/tmp/fr", None, "out.mp4")
    assert "-i" in c2 and "voz.mp3" not in c2 and c2[-1] == "out.mp4"
    # render sin Pillow/rig degrada sin romper
    r = render({"base": "/no/existe.png"}, "hola", 1.0, "/tmp/frx", "/tmp/o.mp4")
    assert r["ok"] is False and "comando" in r
    print("marioneta.py OK — rig %d capas, %d fps, plan+ffmpeg verdes (CPU, sin GPU ni créditos)" % (len(rig_requerido()), FPS))
