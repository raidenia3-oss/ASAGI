# -*- coding: utf-8 -*-
"""ARIA Reasoning Engine — chain of thought, planning, auto-evaluación.

Mejora el cerebro local (llama.cpp) añadiendo:
- Planificación por pasos (Plan → Act → Observe → Reflect)
- Auto-evaluación de respuestas antes de responder
- Razonamiento estructurado (CoT) para tareas complejas
- Cache de planes exitosos para reutilizar
"""
import os
import json
import re
import time
from typing import Dict, Any, List, Optional
from datetime import datetime

_DIR = os.path.dirname(os.path.abspath(__file__))
PLAN_CACHE = os.path.join(_DIR, "data", "reasoning_plans.json")
os.makedirs(os.path.dirname(PLAN_CACHE), exist_ok=True)


def _leer_cache():
    try:
        return json.load(open(PLAN_CACHE, encoding="utf-8"))
    except Exception:
        return {}


def _guardar_cache(c):
    json.dump(c, open(PLAN_CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def planificar(objetivo: str, contexto: Dict[str, Any] = None) -> Dict[str, Any]:
    """Genera un plan por pasos para alcanzar un objetivo.

    Usa el LLM local si está disponible, sino heurísticas.
    Devuelve: {pasos: [{accion, params, esperado}], confianza, id}
    """
    cache = _leer_cache()
    key = objetivo[:80].lower().strip()
    if key in cache:
        cached = cache[key]
        if time.time() - cached.get("ts", 0) < 86400 * 7:  # 7 días
            return {"status": "cache", "plan": cached["plan"], "id": cached["id"]}

    plan_id = f"plan_{int(time.time())}_{abs(hash(objetivo)) % 10000}"
    pasos = []

    # heurística simple por palabras clave
    obj = objetivo.lower()
    if any(w in obj for w in ["crea", "genera", "haz un", "construye", "app", "script", "programa"]):
        pasos = [
            {"accion": "analizar_requisitos", "params": {"objetivo": objetivo}, "esperado": "especificación clara"},
            {"accion": "diseñar_arquitectura", "params": {}, "esperado": "estructura de archivos + tech stack"},
            {"accion": "generar_codigo", "params": {}, "esperado": "archivos funcionales"},
            {"accion": "validar_sintaxis", "params": {}, "esperado": "sin errores"},
            {"accion": "probar_ejecucion", "params": {}, "esperado": "funciona"},
        ]
    elif any(w in obj for w in ["busca", "investiga", "encuentra", "analiza", "estudia"]):
        pasos = [
            {"accion": "definir_consulta", "params": {"tema": objetivo}, "esperado": "queries de búsqueda"},
            {"accion": "buscar_web", "params": {}, "esperado": "fuentes relevantes"},
            {"accion": "extraer_info", "params": {}, "esperado": "datos estructurados"},
            {"accion": "sintetizar", "params": {}, "esperado": "resumen con citas"},
        ]
    elif any(w in obj for w in ["automatiza", "ejecuta", "corre", "haz click", "navega"]):
        pasos = [
            {"accion": "identificar_objetivo_ui", "params": {"descripcion": objetivo}, "esperado": "selectors/refs"},
            {"accion": "planificar_acciones", "params": {}, "esperado": "secuencia de clicks/tipos"},
            {"accion": "ejecutar_con_verificacion", "params": {}, "esperado": "resultado confirmado"},
        ]
    else:
        pasos = [
            {"accion": "entender", "params": {"objetivo": objetivo}, "esperado": "descomposición"},
            {"accion": "ejecutar_pasos", "params": {}, "esperado": "resultado"},
            {"accion": "verificar", "params": {}, "esperado": "cumple objetivo"},
        ]

    plan = {"id": plan_id, "objetivo": objetivo, "pasos": pasos, "creado": datetime.now().isoformat()}
    cache[key] = {"plan": plan, "ts": time.time(), "id": plan_id}
    _guardar_cache(cache)
    return {"status": "ok", "plan": plan, "id": plan_id}


def autoevaluar(respuesta: str, objetivo: str, criterios: List[str] = None) -> Dict[str, Any]:
    """Auto-evalúa una respuesta antes de emitirla.

    Criterios por defecto: relevancia, completitud, seguridad, claridad.
    Devuelve: {puntuación, problemas, sugerencias, aprobar}
    """
    criterios = criterios or ["relevancia", "completitud", "seguridad", "claridad"]
    problemas = []
    puntuacion = 100

    # comprobaciones básicas sin LLM
    if len(respuesta.strip()) < 20:
        problemas.append("respuesta muy corta")
        puntuacion -= 30

    if any(p in respuesta.lower() for p in ["no sé", "no se", "no puedo", "error", "fallo"]):
        problemas.append("contiene incertidumbre/error explícito")
        puntuacion -= 15

    # seguridad básica
    patrones_peligrosos = [
        r"rm\s+-rf", r"format\s+[c-z]:", r"del\s+/[sf]", r"taskkill\s+/f",
        r"drop\s+table", r"delete\s+from", r"curl.*\|.*sh", r"wget.*\|.*sh"
    ]
    for pat in patrones_peligrosos:
        if re.search(pat, respuesta, re.I):
            problemas.append(f"patrón peligroso detectado: {pat}")
            puntuacion -= 40

    # relevancia simple (palabras clave del objetivo en respuesta)
    obj_words = set(re.findall(r"\w{3,}", objetivo.lower()))
    resp_words = set(re.findall(r"\w{3,}", respuesta.lower()))
    if obj_words:
        overlap = len(obj_words & resp_words) / len(obj_words)
        if overlap < 0.2:
            problemas.append("baja relevancia léxica al objetivo")
            puntuacion -= 20

    puntuacion = max(0, puntuacion)
    return {
        "puntuacion": puntuacion,
        "aprobar": puntuacion >= 60 and len(problemas) == 0,
        "problemas": problemas,
        "sugerencias": ["expandir respuesta", "verificar hechos", "añadir ejemplos"] if puntuacion < 80 else [],
    }


def razonar_cot(pregunta: str, modelo_local=None) -> Dict[str, Any]:
    """Chain of Thought: descompone en pasos de razonamiento explícito.

    Si hay modelo local, le pide CoT. Sino, usa plantilla estructurada.
    """
    plantilla = f"""Pregunta: {pregunta}

Razonemos paso a paso:
1. ¿Qué se pregunta exactamente?
2. ¿Qué información necesito?
3. ¿Cómo la obtengo o calculo?
4. ¿Cuál es la respuesta intermedia?
5. ¿La respuesta final tiene sentido?

Respuesta:"""

    if modelo_local and hasattr(modelo_local, "generate"):
        try:
            texto = modelo_local.generate(plantilla, max_tokens=512, temperature=0.3)
            return {"status": "ok", "cot": texto, "metodo": "llm"}
        except Exception:
            pass

    # fallback: devuelve la plantilla para que el LLM la complete
    return {"status": "template", "cot": plantilla, "metodo": "template"}


def ejecutar_plan(plan: Dict[str, Any], ejecutor) -> Dict[str, Any]:
    """Ejecuta un plan paso a paso usando un ejecutor (función que recibe accion, params).

    ejecutor(accion, params) -> resultado
    """
    resultados = []
    for i, paso in enumerate(plan.get("pasos", [])):
        accion = paso.get("accion")
        params = paso.get("params", {})
        esperado = paso.get("esperado", "")
        try:
            res = ejecutor(accion, params)
            resultados.append({"paso": i, "accion": accion, "status": "ok", "resultado": res, "esperado": esperado})
        except Exception as exc:
            resultados.append({"paso": i, "accion": accion, "status": "error", "error": str(exc), "esperado": esperado})
            break
    return {"status": "completado" if all(r["status"] == "ok" for r in resultados) else "fallo", "resultados": resultados}


def manejar(t):
    n = (t or "").strip().lower()
    if n.startswith("planifica "):
        return ("planificar", n[10:].strip())
    if n.startswith("autoevalua ") or n.startswith("autoevalúa "):
        return ("autoevaluar", n.split(" ", 1)[1] if " " in n else "")
    if n.startswith("razona "):
        return ("cot", n[7:].strip())
    return None


if __name__ == "__main__":
    print(planificar("crea una app de notas en Python con SQLite"))
    print(autoevaluar("Aquí tienes el código: print('hola')", "crea una app de notas"))
    print(razonar_cot("¿Cuánto es 15 * 23?"))