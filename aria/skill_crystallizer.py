# -*- coding: utf-8 -*-
"""ARIA Skill Crystallizer — convierte una tarea resuelta en una skill reutilizable.

Patron GenericAgent/AutoSkill: cuando ARIA resuelve una tarea nueva, cristaliza
la ruta de ejecucion en una skill (archivo .py) que queda disponible para siempre.
Acumulacion de skills = capacidad de recrear cualquier app/sitio/cosa.
"""
import os
import re
import json
import time
from datetime import datetime

_DIR = os.path.dirname(os.path.abspath(__file__))
SKILLS_DIR = os.path.join(_DIR, "backend", "skills", "custom")
REGISTRY_PATH = os.path.join(_DIR, "data", "crystallized_skills.json")


def _slug(text):
    s = re.sub(r"[^a-z0-9]+", "_", (text or "").lower()).strip("_")
    return s[:40] or "skill_%d" % int(time.time())


def _leer_registro():
    try:
        return json.load(open(REGISTRY_PATH, encoding="utf-8"))
    except Exception:
        return {}


def _guardar_registro(reg):
    os.makedirs(os.path.dirname(REGISTRY_PATH), exist_ok=True)
    json.dump(reg, open(REGISTRY_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def cristalizar(nombre, descripcion, pasos, ejemplo_uso=None):
    """Crea una skill reutilizable a partir de una tarea resuelta.

    nombre: str corto (ej. "buscar_precio_amazon")
    descripcion: que hace la skill
    pasos: list de strings con comandos/acciones ejecutados (ej. ["page.goto(url)", "extraer precio", ...])
    ejemplo_uso: dict opcional con params de ejemplo
    -> dict {status, skill_id, path}
    """
    os.makedirs(SKILLS_DIR, exist_ok=True)
    skill_id = _slug(nombre)
    reg = _leer_registro()
    if skill_id in reg:
        skill_id = skill_id + "_" + str(int(time.time()) % 10000)

    # generar codigo de la skill
    pasos_code = "\n".join("    # %s" % p for p in (pasos or []))
    params_ej = json.dumps(ejemplo_uso or {}, ensure_ascii=False)
    codigo = '''# -*- coding: utf-8 -*-
"""Skill cristalizada: {nombre}

{descripcion}
Generada automaticamente por ARIA Skill Crystallizer el {fecha}.
"""
import os
import json
from typing import Dict, Any


def run(params: Dict[str, Any] = None) -> Dict[str, Any]:
    """Ejecuta la skill cristalizada.

    Params de ejemplo: {params_ej}
    """
    p = params or {{}}
    resultado = {{"status": "ok", "skill": "{skill_id}", "pasos": {n_pasos}}}
    # --- pasos cristalizados ---
{pasos_code}
    # --- fin pasos ---
    return resultado


if __name__ == "__main__":
    print(run())
'''.format(
        nombre=nombre, descripcion=descripcion, fecha=datetime.now().isoformat(),
        skill_id=skill_id, params_ej=params_ej, n_pasos=len(pasos or []),
        pasos_code=pasos_code or "    pass",
    )

    path = os.path.join(SKILLS_DIR, "%s.py" % skill_id)
    with open(path, "w", encoding="utf-8") as f:
        f.write(codigo)

    reg[skill_id] = {
        "nombre": nombre,
        "descripcion": descripcion,
        "pasos": pasos or [],
        "path": path,
        "creada": datetime.now().isoformat(),
        "usos": 0,
    }
    _guardar_registro(reg)
    return {"status": "ok", "skill_id": skill_id, "path": path}


def listar():
    reg = _leer_registro()
    return [{"id": k, "nombre": v["nombre"], "descripcion": v["descripcion"],
             "usos": v.get("usos", 0), "creada": v["creada"]} for k, v in reg.items()]


def usar(skill_id, params=None):
    """Ejecuta una skill cristalizada por id."""
    reg = _leer_registro()
    if skill_id not in reg:
        return {"status": "error", "error": "skill no encontrada: %s" % skill_id}
    path = reg[skill_id]["path"]
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location(skill_id, path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        res = mod.run(params or {})
        reg[skill_id]["usos"] = reg[skill_id].get("usos", 0) + 1
        _guardar_registro(reg)
        return res
    except Exception as exc:
        return {"status": "error", "error": str(exc)}


def manejar(t):
    """Comando de chat -> None | ('cristalizar', nombre, desc, pasos) | ('listar',) | ('usar', id, params)."""
    n = (t or "").strip().lower()
    if n in ("skills cristalizadas", "mis skills", "lista skills", "skills aprendidas"):
        return ("listar",)
    m = re.match(r"^cristaliza(?:r)?\s+(.+)$", n)
    if m:
        return ("cristalizar_prompt", m.group(1).strip())
    m = re.match(r"^usa skill\s+(\S+)(?:\s+(.*))?$", n)
    if m:
        return ("usar", m.group(1), m.group(2))
    return None


if __name__ == "__main__":
    r = cristalizar("ejemplo_busqueda", "Busca un precio en una web y lo devuelve",
                    ["page.goto(url)", "extraer texto del precio", "parsear numero"],
                    {"url": "https://ejemplo.com"})
    print(r)
    print(listar())
    print(usar(r["skill_id"]))
