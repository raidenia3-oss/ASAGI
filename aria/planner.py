# -*- coding: utf-8 -*-
"""ARIA Planner — Planifica y ejecuta tareas complejas combinando:
- reasoning_engine (planificar, autoevaluar, CoT)
- skill_registry_enhanced (ejecutar skills con dependencias)
- memory_enhanced (contexto histórico)
- voice_enhanced (feedback por voz)
- mascota_enhanced (feedback visual)

Flujo: objetivo -> plan -> ejecutar pasos -> verificar -> aprender (cristalizar)
"""
import json
import os
import time
import threading
from typing import Dict, Any, List, Optional, Callable
from datetime import datetime

_DIR = os.path.dirname(os.path.abspath(__file__))
PLANS_DIR = os.path.join(_DIR, "data", "plans")
os.makedirs(PLANS_DIR, exist_ok=True)


class Planner:
    def __init__(self):
        # Lazy imports para evitar dependencias circulares
        self._reasoning = None
        self._registry = None
        self._memory = None
        self._voice = None
        self._mascota = None
        self._llm = None

        self._ejecutando = False
        self._plan_actual = None
        self._callbacks: List[Callable] = []

    def _get_reasoning(self):
        if self._reasoning is None:
            from reasoning_engine import planificar, autoevaluar, razonar_cot, ejecutar_plan
            self._reasoning = {"planificar": planificar, "autoevaluar": autoevaluar,
                               "cot": razonar_cot, "ejecutar": ejecutar_plan}
        return self._reasoning

    def _get_registry(self):
        if self._registry is None:
            from skill_registry_enhanced import get_registry
            self._registry = get_registry()
        return self._registry

    def _get_memory(self):
        if self._memory is None:
            from memory_enhanced import get_memory
            self._memory = get_memory()
        return self._memory

    def _get_voice(self):
        if self._voice is None:
            from voice_enhanced import get_voice_engine
            self._voice = get_voice_engine()
        return self._voice

    def _get_mascota(self):
        if self._mascota is None:
            try:
                from ui.mascota_enhanced import crear_mascota
                self._mascota = crear_mascota()
            except Exception:
                self._mascota = None
        return self._mascota

    def _get_llm(self):
        if self._llm is None:
            try:
                from aria_va_core import LocalAIBrain
                brain = LocalAIBrain()
                if brain._model_loaded and brain._engine:
                    self._llm = brain._engine
            except Exception:
                pass
        return self._llm

    def registrar_callback(self, cb: Callable[[str, Dict], None]):
        self._callbacks.append(cb)

    def _notificar(self, evento: str, data: Dict):
        for cb in self._callbacks:
            try:
                cb(evento, data)
            except Exception:
                pass
        # También notificar a mascota si existe
        mascota = self._get_mascota()
        if mascota and evento in ("inicio", "paso", "fin", "error"):
            if evento == "inicio":
                mascota.decir(f"Iniciando: {data.get('objetivo', '')[:50]}", 5)
                mascota.set_estado("think")
            elif evento == "paso":
                mascota.decir(f"Paso {data.get('paso', '')}: {data.get('accion', '')}", 3)
            elif evento == "fin":
                mascota.decir("Completado.", 3)
                mascota.set_estado("react")
            elif evento == "error":
                mascota.decir(f"Error: {data.get('error', '')[:60]}", 5)
                mascota.set_estado("react")

    def planificar_y_ejecutar(self, objetivo: str, auto_ejecutar: bool = True,
                              max_pasos: int = 20) -> Dict[str, Any]:
        """Pipeline completo: planificar -> (ejecutar) -> evaluar -> cristalizar."""
        plan_res = self._get_reasoning()["planificar"](objetivo)
        if plan_res["status"] != "ok":
            return {"status": "error", "error": "fallo al planificar"}

        plan = plan_res["plan"]
        plan_id = plan["id"]

        # Guardar plan
        plan_path = os.path.join(PLANS_DIR, f"{plan_id}.json")
        with open(plan_path, "w", encoding="utf-8") as f:
            json.dump({"objetivo": objetivo, "plan": plan, "creado": datetime.now().isoformat()},
                      f, ensure_ascii=False, indent=2)

        if not auto_ejecutar:
            return {"status": "planificado", "plan_id": plan_id, "plan": plan}

        # Ejecutar
        return self.ejecutar_plan(plan_id, max_pasos)

    def ejecutar_plan(self, plan_id: str, max_pasos: int = 20) -> Dict[str, Any]:
        plan_path = os.path.join(PLANS_DIR, f"{plan_id}.json")
        if not os.path.exists(plan_path):
            return {"status": "error", "error": "plan no encontrado"}

        with open(plan_path, encoding="utf-8") as f:
            data = json.load(f)
        plan = data["plan"]
        objetivo = data["objetivo"]

        self._ejecutando = True
        self._plan_actual = plan_id
        resultados = []
        ctx = {"objetivo": objetivo, "plan_id": plan_id}

        def ejecutor(accion: str, params: Dict) -> Any:
            # Mapear acciones de plan a skills
            skill_map = {
                "analizar_requisitos": ("search", {"query": params.get("objetivo", objetivo)}),
                "diseñar_arquitectura": ("code_exec", {"code": "# diseño arquitectura\npass"}),
                "generar_codigo": ("code_exec", params),
                "validar_sintaxis": ("code_exec", {"code": f"import py_compile; py_compile.compile('{params.get('archivo','')}')"}),
                "probar_ejecucion": ("code_exec", params),
                "definir_consulta": ("search", {"query": params.get("tema", objetivo)}),
                "buscar_web": ("search", params),
                "extraer_info": ("memory", {"query": params.get("tema", objetivo)}),
                "sintetizar": ("memory", {"query": "sintetizar " + objetivo}),
                "identificar_objetivo_ui": ("automation", {"action": "snapshot", "url": params.get("url", "")}),
                "planificar_acciones": ("automation", params),
                "ejecutar_con_verificacion": ("automation", params),
                "entender": ("search", {"query": objetivo}),
                "ejecutar_pasos": ("code_exec", params),
                "verificar": ("memory", {"query": f"verificar {objetivo}"}),
            }
            skill_name, skill_params = skill_map.get(accion, ("search", {"query": accion}))
            registry = self._get_registry()
            return registry.ejecutar(skill_name, skill_params, ctx)

        self._notificar("inicio", {"objetivo": objetivo, "plan_id": plan_id, "total_pasos": len(plan["pasos"])})

        for i, paso in enumerate(plan["pasos"][:max_pasos]):
            if not self._ejecutando:
                break

            accion = paso.get("accion")
            params = paso.get("params", {})
            esperado = paso.get("esperado", "")

            self._notificar("paso", {"paso": i, "accion": accion, "esperado": esperado})

            try:
                res = ejecutor(accion, params)
                resultados.append({"paso": i, "accion": accion, "status": "ok", "resultado": res, "esperado": esperado})
                ctx[f"paso_{i}"] = res
            except Exception as exc:
                resultados.append({"paso": i, "accion": accion, "status": "error", "error": str(exc), "esperado": esperado})
                self._notificar("error", {"paso": i, "error": str(exc)})
                break

        # Evaluar resultado final
        exito = all(r["status"] == "ok" for r in resultados)
        evaluacion = self._get_reasoning()["autoevaluar"](
            json.dumps(resultados, ensure_ascii=False), objetivo
        )

        # Cristalizar si éxito
        cristalizada = None
        if exito:
            try:
                from skill_crystallizer import cristalizar
                pasos_texto = [f"{r['accion']}: {r.get('resultado',{}).get('result','ok')}" for r in resultados]
                cristalizada = cristalizar(
                    nombre=_slug(objetivo),
                    descripcion=f"Plan automatizado: {objetivo}",
                    pasos=pasos_texto,
                    ejemplo_uso={"objetivo": objetivo}
                )
            except Exception:
                pass

        resultado_final = {
            "status": "ok" if exito else "parcial",
            "plan_id": plan_id,
            "objetivo": objetivo,
            "pasos_ejecutados": len(resultados),
            "exito": exito,
            "resultados": resultados,
            "evaluacion": evaluacion,
            "cristalizada": cristalizada,
        }

        # Guardar resultado
        with open(plan_path, "w", encoding="utf-8") as f:
            json.dump({**data, "resultado": resultado_final, "finalizado": datetime.now().isoformat()},
                      f, ensure_ascii=False, indent=2)

        self._notificar("fin", resultado_final)
        self._ejecutando = False
        self._plan_actual = None
        return resultado_final

    def cancelar(self):
        self._ejecutando = False
        self._notificar("cancelado", {"plan_id": self._plan_actual})

    def razonar(self, pregunta: str) -> Dict[str, Any]:
        """Chain of Thought para pregunta compleja."""
        return self._get_reasoning()["cot"](pregunta, self._get_llm())

    def listar_plans(self) -> List[Dict]:
        planes = []
        for f in os.listdir(PLANS_DIR):
            if f.endswith(".json"):
                try:
                    with open(os.path.join(PLANS_DIR, f), encoding="utf-8") as fp:
                        d = json.load(fp)
                    planes.append({
                        "id": f[:-5],
                        "objetivo": d.get("objetivo", ""),
                        "creado": d.get("creado", ""),
                        "finalizado": d.get("finalizado", ""),
                        "exito": d.get("resultado", {}).get("exito", None),
                    })
                except Exception:
                    pass
        return sorted(planes, key=lambda x: x["creado"], reverse=True)


def _slug(s):
    import re
    return re.sub(r"[^a-z0-9]+", "_", (s or "").lower()).strip("_")


# Instancia global
_planner = None


def get_planner() -> Planner:
    global _planner
    if _planner is None:
        _planner = Planner()
    return _planner


def manejar(t):
    n = (t or "").strip().lower()
    if n.startswith("planifica "):
        return ("planificar", n[10:].strip())
    if n.startswith("ejecuta plan "):
        return ("ejecutar_plan", n[13:].strip())
    if n.startswith("razona "):
        return ("razonar", n[7:].strip())
    if n in ("planes", "lista planes", "historial planes"):
        return ("listar",)
    if n == "cancela plan":
        return ("cancelar",)
    return None


if __name__ == "__main__":
    pl = get_planner()
    print(pl.planificar_y_ejecutar("busca el precio de bitcoin en coingecko", auto_ejecutar=False))
    print(pl.razonar("¿Cómo optimizar el uso de memoria en Python?"))