"""ARIA — cliente del Vercel AI Gateway (OpenAI-compatible). UNA clave → Gemini Flash y más.
Sin dependencias nuevas (urllib). El trabajo pesado va a la nube (arquitectura tipo ULTRON);
el cerebro local queda de respaldo cuando no hay internet o clave. La clave la lee clave_ia
de data/claves_ia.json (proveedor 'vercel'); nunca pasa por el chat ni se sube a git."""
import json
import urllib.request

URL = "https://ai-gateway.vercel.sh/v1/chat/completions"
URL_IMAGEN = "https://ai-gateway.vercel.sh/v1/images/generations"
MODELO = "google/gemini-2.5-flash-lite"   # barato, rápido (tareas fáciles)
NEMOTRON = "nvidia/nemotron-3.5-lightning-free"   # gratis, 1M contexto, razonamiento (tareas duras)
MODELO_IMAGEN = "google/gemini-2.5-flash-image"   # imagen por el gateway (ojo: pide tarjeta en Vercel)
_DURO = ("analiza", "codigo", "código", "code", "depura", "debug", "refactor",
         "plan ", "razona", "paso a paso", "resume este", "resume esto", "traduce todo", "explica por qué")


def modelo_para(prompt):
    """Elige el modelo por dificultad: Nemotron (gratis, 1M contexto) para prompts largos o
    de razonamiento; el rápido para lo cotidiano. Función pura, fácil de probar."""
    p = str(prompt or "")
    if len(p) > 800 or any(k in p.lower() for k in _DURO):
        return NEMOTRON
    return MODELO


def _cuerpo(prompt, modelo):
    return json.dumps({"model": modelo or MODELO,
                       "messages": [{"role": "user", "content": str(prompt)}]}).encode("utf-8")


def responder(prompt, key, modelo=None, timeout=30):
    """Pregunta al AI Gateway. -> str. Devuelve '' si no hay clave/prompt o si falla,
    para que quien llame use el cerebro local como respaldo."""
    key = (key or "").strip()
    if not key or not str(prompt).strip():
        return ""
    req = urllib.request.Request(URL, data=_cuerpo(prompt, modelo),
                                 headers={"Content-Type": "application/json",
                                          "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            j = json.loads(r.read().decode("utf-8"))
        return str(j["choices"][0]["message"]["content"] or "")
    except Exception:
        return ""


def _cuerpo_imagen(prompt, modelo=None, n=1, tam="1024x1024"):
    return json.dumps({"model": modelo or MODELO_IMAGEN, "prompt": str(prompt),
                       "n": int(n), "size": tam}).encode("utf-8")


def generar_imagen(prompt, key, modelo=None, tam="1024x1024", timeout=60):
    """Pide una imagen al gateway (arte de AnimeVerse/KODAMA). -> url/b64 o ''.
    Degrada a '' si no hay clave/prompt o falla (p.ej. falta tarjeta en Vercel)."""
    key = (key or "").strip()
    if not key or not str(prompt).strip():
        return ""
    req = urllib.request.Request(URL_IMAGEN, data=_cuerpo_imagen(prompt, modelo, 1, tam),
                                 headers={"Content-Type": "application/json",
                                          "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            j = json.loads(r.read().decode("utf-8"))
        d = (j.get("data") or [{}])[0]
        return str(d.get("url") or d.get("b64_json") or "")
    except Exception:
        return ""


if __name__ == "__main__":
    # Auto-prueba PURA (sin red): arma el cuerpo OpenAI-compatible y maneja faltas.
    b = json.loads(_cuerpo("hola", None))
    assert b["model"] == MODELO and b["messages"][0]["content"] == "hola", "cuerpo OpenAI-compatible"
    assert b["messages"][0]["role"] == "user", "rol user"
    assert json.loads(_cuerpo("x", "google/gemini-3-flash"))["model"] == "google/gemini-3-flash", "respeta modelo"
    assert responder("hola", "") == "" and responder("", "k") == "", "sin clave o prompt -> vacío"
    # Selección por dificultad: Nemotron para lo duro/largo, rápido para lo corto.
    assert modelo_para("hola, ¿qué hora es?") == MODELO, "prompt corto -> modelo rápido"
    assert modelo_para("analiza este error y depura el codigo") == NEMOTRON, "palabra dura -> Nemotron"
    assert modelo_para("x" * 900) == NEMOTRON, "prompt largo -> Nemotron"
    # Imagen: cuerpo OpenAI-compatible y degradación sin clave/prompt.
    bi = json.loads(_cuerpo_imagen("un zorro de luz"))
    assert bi["model"] == MODELO_IMAGEN and bi["prompt"] == "un zorro de luz" and bi["n"] == 1, "cuerpo imagen"
    assert bi["size"] == "1024x1024", "tamaño por defecto"
    assert generar_imagen("x", "") == "" and generar_imagen("", "k") == "", "imagen sin clave/prompt -> vacío"
    print("nube_gateway.py OK — cliente AI Gateway (puro): texto (selección por dificultad) + imagen")
