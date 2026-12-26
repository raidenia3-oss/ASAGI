# -*- coding: utf-8 -*-
"""ARIA -> Kilo: le deja a Kilo Code (dentro de VS Code) un prompt con lo que debe hacer.

Flujo completo (lo que pidió Daniel):
  Claude/ASAGI dejan una tarea en `_para_kilo/COLA/` y avisan a ARIA por el enlace (tipo 'kilo').
  ARIA abre VS Code y le dice a Kilo que revise su cola y la ejecute (regla `.kilocode/rules/00-cola-aura.md`
  hace que Kilo la tome solo). Así no hace falta que Daniel lance Kilo a mano.

Solo Windows, con ctypes (sin dependencias nuevas). Las partes de archivos/cola son PURAS y testeables;
la parte de GUI (abrir VS Code, paleta de comandos, pegar) corre solo en la PC en vivo.
"""
import os
import time
import glob
import json

# Prompt por defecto: que Kilo se sirva de la cola.
TRIGGER = ("Revisa la carpeta `_para_kilo/COLA/` de este repo y ejecuta la tarea pendiente más antigua "
           "siguiendo sus pasos; al terminar muévela a `_para_kilo/hechos/`. Respeta CLAUDE.md; no hagas "
           "nada ilegal/ofensivo, ni nada público (publicar/enviar/pagar/borrar) sin el OK de Daniel.")
CMD_KILO = "Kilo Code: New Task"   # comando de la paleta de VS Code que abre un chat nuevo de Kilo

# Rutas candidatas del repo ASAGI en la PC de Daniel (donde vive _para_kilo y lo abre Kilo).
REPOS_CANDIDATOS = [
    r"C:\Users\User\Downloads\AURA\asagi",
    os.path.join(os.path.expanduser("~"), "Downloads", "AURA", "asagi"),
    os.path.join(os.path.expanduser("~"), "AURA", "asagi"),
]


def repo_cola():
    """Primer repo candidato que tenga carpeta `_para_kilo`. -> ruta repo | None."""
    for r in REPOS_CANDIDATOS:
        if os.path.isdir(os.path.join(r, "_para_kilo")):
            return r
    return None


def cola_dir(repo):
    return os.path.join(repo, "_para_kilo", "COLA")


def encolar(repo, prompt, nombre=None):
    """Deja un prompt como .md en la cola de Kilo. Devuelve la ruta. PURO (solo disco)."""
    d = cola_dir(repo)
    os.makedirs(d, exist_ok=True)
    nombre = nombre or ("tarea-" + time.strftime("%Y%m%d-%H%M%S") + ".md")
    if not nombre.endswith(".md"):
        nombre += ".md"
    ruta = os.path.join(d, nombre)
    cuerpo = prompt if prompt.lstrip().startswith("#") else ("# TAREA (de ASAGI/Claude)\n\n" + prompt + "\n")
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(cuerpo)
    return ruta


def pendientes(repo):
    """Lista de .md pendientes en la cola, del más viejo al más nuevo. PURO."""
    return sorted(glob.glob(os.path.join(cola_dir(repo), "*.md")))


def hechos(repo):
    """Tareas ya completadas por Kilo (movidas a _para_kilo/hechos). PURO."""
    return sorted(glob.glob(os.path.join(repo, "_para_kilo", "hechos", "*.md")))


def firma_cola(repo):
    """Nombres de los .md pendientes (para detectar cambios en la cola). PURO."""
    return [os.path.basename(p) for p in pendientes(repo)]


def _estado_path(repo):
    return os.path.join(repo, "_para_kilo", ".kilo_estado.json")


def cargar_estado(repo):
    try:
        with open(_estado_path(repo), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"firma": [], "ts": 0, "intentos": 0}


def guardar_estado(repo, e):
    try:
        with open(_estado_path(repo), "w", encoding="utf-8") as f:
            json.dump(e, f)
    except Exception:
        pass


def decidir_despacho(estado, firma, ahora, espera_seg=480, max_intentos=3):
    """¿ARIA debe abrir Kilo y pasarle la cola ahora? Devuelve (bool, estado_nuevo). PURO y auto-sanador.
    - Cola vacía -> no (y resetea).
    - La cola cambió (tarea nueva, o una se completó y quedan otras) -> sí, intento 1.
    - Misma cola pendiente -> reintenta hasta max_intentos, esperando espera_seg entre intentos
      (por si la primera vez VS Code no tenía foco). Tras max_intentos, se detiene (no roba foco en bucle)."""
    estado = estado or {"firma": [], "ts": 0, "intentos": 0}
    if not firma:
        return False, {"firma": [], "ts": ahora, "intentos": 0}
    if firma != estado.get("firma"):
        return True, {"firma": firma, "ts": ahora, "intentos": 1}
    intentos = estado.get("intentos", 0)
    if intentos < max_intentos and (ahora - estado.get("ts", 0)) >= espera_seg:
        return True, {"firma": firma, "ts": ahora, "intentos": intentos + 1}
    return False, estado


def completadas(firma_prev, firma_actual):
    """Tareas que estaban pendientes y ya no (Kilo las terminó y movió a hechos/). PURO."""
    act = set(firma_actual or [])
    return [f for f in (firma_prev or []) if f not in act]


def log(repo, msg):
    """Deja rastro de cada despacho en `_para_kilo/_kilo_log.txt` (para que Daniel/Kilo vean qué pasó)."""
    try:
        with open(os.path.join(repo, "_para_kilo", "_kilo_log.txt"), "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M ") + str(msg) + "\n")
    except Exception:
        pass


# ---------- GUI: abrir VS Code y pasarle el prompt a Kilo (solo Windows, en vivo) ----------
def _set_clipboard(texto):
    import ctypes
    CF_UNICODETEXT, GMEM_MOVEABLE = 13, 0x0002
    k, u = ctypes.windll.kernel32, ctypes.windll.user32
    if not u.OpenClipboard(0):
        return False
    try:
        u.EmptyClipboard()
        data = texto.encode("utf-16-le") + b"\x00\x00"
        h = k.GlobalAlloc(GMEM_MOVEABLE, len(data))
        p = k.GlobalLock(h)
        ctypes.memmove(p, data, len(data))
        k.GlobalUnlock(h)
        u.SetClipboardData(CF_UNICODETEXT, h)
    finally:
        u.CloseClipboard()
    return True


_VK = {"ctrl": 0x11, "shift": 0x10, "alt": 0x12, "enter": 0x0D, "p": 0x50, "v": 0x56, "esc": 0x1B}


def _tap(vk, up=False):
    import ctypes
    ctypes.windll.user32.keybd_event(vk, 0, 0x0002 if up else 0, 0)


def _combo(mods, key):
    for m in mods:
        _tap(_VK[m])
    time.sleep(0.03)
    _tap(_VK[key]); time.sleep(0.03); _tap(_VK[key], True)
    for m in reversed(mods):
        _tap(_VK[m], True)


def _foco_vscode():
    try:
        import app_automator as A
    except Exception:
        return False
    h = A.find_window("Visual Studio Code")
    if not h:
        try:
            A.launch_app("code")
        except Exception:
            pass
        time.sleep(6)
        h = A.find_window("Visual Studio Code")
    if not h:
        return False
    import ctypes
    ctypes.windll.user32.SetForegroundWindow(h)
    time.sleep(0.6)
    return True


def despachar(prompt=None, repo=None):
    """Abre VS Code, abre un chat nuevo de Kilo y le pega el prompt (por defecto, que revise la cola).
    Si se pasa `prompt` y hay repo, primero lo encola. -> dict."""
    if os.name != "nt":
        return {"ok": False, "error": "solo Windows"}
    txt = prompt or TRIGGER
    rp = repo or repo_cola()
    if prompt and rp:
        try:
            encolar(rp, prompt)
            txt = TRIGGER  # ya está en la cola; a Kilo le decimos que la procese
        except Exception:
            pass
    if not _foco_vscode():
        return {"ok": False, "error": "no encontré VS Code abierto"}
    try:
        _combo(["ctrl", "shift"], "p"); time.sleep(0.6)          # paleta de comandos
        _set_clipboard(CMD_KILO); _combo(["ctrl"], "v"); time.sleep(0.4)
        _tap(_VK["enter"]); _tap(_VK["enter"], True); time.sleep(2.2)   # abre un chat de Kilo
        _set_clipboard(txt); _combo(["ctrl"], "v"); time.sleep(0.4)
        _tap(_VK["enter"]); _tap(_VK["enter"], True)
        r = {"ok": True, "enviado": txt[:80]}
        if rp:
            log(rp, "despacho OK -> " + r["enviado"])
        return r
    except Exception as e:  # noqa: BLE001
        if rp:
            log(rp, "despacho ERROR: " + str(e))
        return {"ok": False, "error": str(e)}


if __name__ == "__main__":
    import tempfile
    d = tempfile.mkdtemp()
    r = encolar(d, "Haz la prueba X")
    assert os.path.isfile(r) and pendientes(d) == [r], "encolar/pendientes"
    r2 = encolar(d, "# TAREA ya con título\n\npaso 1", "mi-tarea")
    assert r2.endswith("mi-tarea.md") and len(pendientes(d)) == 2, "encolar con nombre"
    assert hechos(d) == [], "sin hechos al inicio"
    assert TRIGGER and CMD_KILO and REPOS_CANDIDATOS, "constantes"
    # decidir_despacho: auto-sanación
    f = firma_cola(d)
    go, e1 = decidir_despacho({"firma": [], "ts": 0, "intentos": 0}, f, 1000)
    assert go and e1["intentos"] == 1, "cola nueva -> despacha"
    go2, e2 = decidir_despacho(e1, f, 1100)   # misma cola, pronto -> no reintenta aún
    assert not go2, "misma cola pronto -> espera"
    go3, e3 = decidir_despacho(e1, f, 1000 + 500)  # pasó la espera -> reintento 2
    assert go3 and e3["intentos"] == 2, "misma cola tras espera -> reintenta"
    e3["intentos"] = 3
    go4, _ = decidir_despacho(e3, f, 1000 + 5000)  # tope de intentos -> para
    assert not go4, "tope de intentos -> no roba foco en bucle"
    go5, e5 = decidir_despacho(e1, [], 2000)   # cola vacía -> resetea
    assert not go5 and e5["intentos"] == 0, "cola vacía -> reset"
    assert completadas(["a.md", "b.md"], ["b.md"]) == ["a.md"], "detecta tareas completadas"
    assert completadas(["a.md"], ["a.md"]) == [], "sin completadas si nada cambió"
    print("kilo_pc.py OK — cola + auto-sanación + aviso + puente a Kilo (GUI solo en Windows en vivo)")
