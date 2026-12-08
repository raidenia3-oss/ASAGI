# -*- coding: utf-8 -*-
"""ARIA - Video explicativo (idea de beatreel): de un guion de texto arma un video con rótulos
(paleta ASAGI) y, si hay voz local (pyttsx3), locución por escena. Todo con ffmpeg (ya aprobado),
local, sin dependencias nuevas ni servidores. Lo pesado (render) lo hace ARIA en la PC.
escenas_desde_texto/envolver/_esc_dt/filtro_escena/args_escena son PUROS y testeables."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import tempfile

_W, _H, _FPS = 1280, 720, 24
_FUENTES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
]


def _fuente():
    for f in _FUENTES:
        if os.path.exists(f):
            return f
    return None


def _ff(nombre):
    return shutil.which(nombre) or shutil.which(nombre + ".exe")


def envolver(texto: str, ancho: int = 34) -> list:
    """Parte un texto en líneas de ~ancho caracteres sin cortar palabras. PURA."""
    out, linea = [], ""
    for p in str(texto or "").split():
        if len(linea) + len(p) + 1 > ancho:
            if linea:
                out.append(linea)
            linea = p
        else:
            linea = (linea + " " + p).strip()
    if linea:
        out.append(linea)
    return out[:8]


def escenas_desde_texto(texto: str) -> list:
    """Convierte un bloque de texto en escenas. PURA.
    1ra línea no vacía = portada (título). Cada viñeta/línea siguiente = una escena."""
    lineas = [l.strip(" \t-•*") for l in str(texto or "").splitlines()]
    lineas = [l for l in lineas if l]
    if not lineas:
        return []
    escenas = [{"t": lineas[0][:70], "c": "", "seg": 3}]
    for l in lineas[1:7]:
        pal = len(l.split())
        escenas.append({"t": "", "c": l, "seg": max(3, min(9, round(pal / 2.3) + 2))})
    return escenas


def _esc_dt(s: str) -> str:
    """Escapa texto para el filtro drawtext de ffmpeg. PURA."""
    s = str(s or "")
    s = s.replace("\\", "\\\\").replace(":", "\\:").replace("'", "\u2019").replace("%", "\\%")
    return s


def filtro_escena(t: str, c: str, fuente: str) -> str:
    """Arma el/los drawtext de una escena (título arriba dorado, cuerpo centrado). PURA."""
    ff = (fuente or "").replace("\\", "/").replace(":", "\\:")
    partes = []
    if t:
        partes.append("drawtext=fontfile='%s':text='%s':fontcolor=0xFFD700:fontsize=56:x=(w-tw)/2:y=h*0.18:box=1:boxcolor=0x080408@0.0" % (ff, _esc_dt(t)))
    lineas = envolver(c, 34) if c else []
    base = 0.42 if t else 0.34
    for i, ln in enumerate(lineas):
        partes.append("drawtext=fontfile='%s':text='%s':fontcolor=0xF0F0F8:fontsize=38:x=(w-tw)/2:y=h*%.3f+%d:box=0" % (ff, _esc_dt(ln), base, i * 52))
    partes.append("drawtext=fontfile='%s':text='ASAGI':fontcolor=0xDC143C:fontsize=24:x=w-tw-40:y=h-60" % ff)
    return ",".join(partes)


def args_escena(fuente: str, t: str, c: str, seg: int, salida: str, audio: str = None) -> list:
    """Args de ffmpeg para renderizar UNA escena (con audio o silencio). PURA."""
    a = [_ff("ffmpeg") or "ffmpeg", "-y",
         "-f", "lavfi", "-i", "color=c=0x080408:s=%dx%d:r=%d:d=%d" % (_W, _H, _FPS, seg)]
    if audio:
        a += ["-i", audio]
    else:
        a += ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
    a += ["-vf", filtro_escena(t, c, fuente),
          "-t", str(seg), "-r", str(_FPS),
          "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-shortest", salida]
    return a


def _voz_wav(texto, ruta):
    """Locución de una escena a WAV con pyttsx3 (offline). Devuelve segundos o None."""
    try:
        import pyttsx3
        e = pyttsx3.init()
        e.save_to_file(texto, ruta)
        e.runAndWait()
        if not os.path.exists(ruta) or os.path.getsize(ruta) < 200:
            return None
        pr = _ff("ffprobe")
        if pr:
            out = subprocess.run([pr, "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", ruta],
                                 capture_output=True, text=True, timeout=20)
            try:
                return float(out.stdout.strip())
            except Exception:
                return None
    except Exception:
        return None
    return None


def render(escenas: list, carpeta: str = None, con_voz: bool = True) -> dict:
    """Renderiza el video. Impuro (ffmpeg). -> {ok, ruta} o {ok:False, error}."""
    if not escenas:
        return {"ok": False, "error": "guion vacío"}
    if not _ff("ffmpeg"):
        return {"ok": False, "error": "falta ffmpeg (di «instala ffmpeg»)"}
    fuente = _fuente()
    if not fuente:
        return {"ok": False, "error": "no encontré una fuente para los rótulos"}
    tmp = tempfile.mkdtemp(prefix="asagi_vid_")
    carpeta = carpeta or tmp
    try:
        os.makedirs(carpeta, exist_ok=True)
    except Exception:
        carpeta = tmp
    clips = []
    for i, e in enumerate(escenas):
        wav = None
        texto_voz = (e.get("t") or "") + ". " + (e.get("c") or "")
        if con_voz and texto_voz.strip(". "):
            w = os.path.join(tmp, "v%d.wav" % i)
            dur = _voz_wav(texto_voz, w)
            if dur:
                wav = w
                e["seg"] = max(e.get("seg", 3), int(dur) + 1)
        clip = os.path.join(tmp, "c%d.mp4" % i)
        r = subprocess.run(args_escena(fuente, e.get("t", ""), e.get("c", ""), e.get("seg", 3), clip, wav),
                           capture_output=True, text=True, timeout=120)
        if r.returncode != 0 or not os.path.exists(clip):
            return {"ok": False, "error": "ffmpeg falló: " + (r.stderr or "")[-300:]}
        clips.append(clip)
    lista = os.path.join(tmp, "lista.txt")
    with open(lista, "w", encoding="utf-8") as fh:
        for c in clips:
            fh.write("file '%s'\n" % c.replace("'", "'\\''"))
    salida = os.path.join(carpeta, "video_explicativo.mp4")
    r = subprocess.run([_ff("ffmpeg"), "-y", "-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", salida],
                       capture_output=True, text=True, timeout=120)
    if r.returncode != 0 or not os.path.exists(salida):
        return {"ok": False, "error": "no pude unir los clips: " + (r.stderr or "")[-300:]}
    return {"ok": True, "ruta": salida, "escenas": len(clips)}


def parsear(texto: str):
    """-> {'accion':'crear','tema':...} | None."""
    m = re.match(r"^(?:crea(?:me)?|hazme|arma(?:me)?) (?:un )?video(?: explicativo)?(?: de| sobre| :)?\s*(.+)$", (texto or "").strip(), re.I)
    if m and m.group(1).strip():
        return {"accion": "crear", "tema": m.group(1).strip()}
    m2 = re.match(r"^video explicativo:?\s*(.+)$", (texto or "").strip(), re.I)
    if m2:
        return {"accion": "crear", "tema": m2.group(1).strip()}
    return None
