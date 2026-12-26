"""ARIA — cliente del Vercel AI Gateway (OpenAI-compatible). UNA clave → Gemini Flash y más.
Sin dependencias nuevas (urllib). El trabajo pesado va a la nube (arquitectura tipo ULTRON);
el cerebro local queda de respaldo cuando no hay internet o clave. La clave la lee clave_ia
de data/claves_ia.json (proveedor 'vercel'); nunca pasa por el chat ni se sube a git."""
import json
import urllib.request

URL = "https://ai-gateway.vercel.sh/v1/chat/completions"
MODELO = "google/gemini-2.5-flash-lite"   # barato, rápido, 1M de contexto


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


if __name__ == "__main__":
    # Auto-prueba PURA (sin red): arma el cuerpo OpenAI-compatible y maneja faltas.
    b = json.loads(_cuerpo("hola", None))
    assert b["model"] == MODELO and b["messages"][0]["content"] == "hola", "cuerpo OpenAI-compatible"
    assert b["messages"][0]["role"] == "user", "rol user"
    assert json.loads(_cuerpo("x", "google/gemini-3-flash"))["model"] == "google/gemini-3-flash", "respeta modelo"
    assert responder("hola", "") == "" and responder("", "k") == "", "sin clave o prompt -> vacío"
    print("nube_gateway.py OK — cliente AI Gateway (puro)")
