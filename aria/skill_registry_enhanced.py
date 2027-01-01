# -*- coding: utf-8 -*-
"""ARIA Skill Registry Enhanced — versionado, dependencias, auto-descubrimiento,
integración con crystallizer, Tool RAG semántico, hot-reload.
"""
import json
import os
import importlib
import importlib.util
import sys
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Callable
from dataclasses import dataclass, asdict
from datetime import datetime

_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILLS_DIR = os.path.join(_DIR, "backend", "skills")
CUSTOM_SKILLS_DIR = os.path.join(SKILLS_DIR, "custom")
REGISTRY_DB = os.path.join(_DIR, "data", "skill_registry.json")
os.makedirs(os.path.dirname(REGISTRY_DB), exist_ok=True)


@dataclass
class SkillMeta:
    name: str
    module: str
    category: str
    description: str = ""
    enabled: bool = True
    version: str = "1.0.0"
    dependencies: List[str] = None  # otras skills requeridas
    tags: List[str] = None
    author: str = "ARIA"
    created: str = ""
    updated: str = ""
    usage_count: int = 0
    last_used: str = ""
    signature: str = ""  # hash del código para detectar cambios

    def __post_init__(self):
        if self.dependencies is None:
            self.dependencies = []
        if self.tags is None:
            self.tags = []
        if not self.created:
            self.created = datetime.now().isoformat()
        if not self.updated:
            self.updated = self.created


class SkillRegistryEnhanced:
    def __init__(self, skills_dir: str = None, custom_dir: str = None):
        self.skills_dir = Path(skills_dir) if skills_dir else Path(SKILLS_DIR)
        self.custom_dir = Path(custom_dir) if custom_dir else Path(CUSTOM_SKILLS_DIR)
        self._skills: Dict[str, SkillMeta] = {}
        self._modules: Dict[str, Any] = {}
        self._runners: Dict[str, Callable] = {}
        self._lock = threading.RLock()
        self._watchers: List[Callable] = []
        self._file_timestamps: Dict[str, float] = {}
        self._load_persisted()
        self._descubrir()

    def _load_persisted(self):
        try:
            data = json.load(open(REGISTRY_DB, encoding="utf-8"))
            for k, v in data.items():
                self._skills[k] = SkillMeta(**v)
        except Exception:
            pass

    def _guardar_persistido(self):
        try:
            data = {k: asdict(v) for k, v in self._skills.items()}
            json.dump(data, open(REGISTRY_DB, "w", encoding="utf-8"),
                      ensure_ascii=False, indent=2)
        except Exception:
            pass

    def _hash_archivo(self, path: Path) -> str:
        import hashlib
        try:
            return hashlib.md5(path.read_bytes()).hexdigest()[:16]
        except Exception:
            return ""

    def _descubrir(self):
        """Auto-descubre skills en backend/skills/**/*.py y custom/."""
        with self._lock:
            # Core skills (statically known)
            self._registrar_core()

            # Custom skills (dynamic)
            self._escanear_directorio(self.custom_dir, "custom")

            # Cargar módulos
            self._cargar_modulos()

    def _registrar_core(self):
        core_skills = [
            ("status", "backend.skills.system.status", "system", "Estado del sistema (CPU/RAM/disco)", []),
            ("time", "backend.skills.system.time", "system", "Hora y fecha actuales", []),
            ("ping", "backend.skills.system.ping", "system", "Ping a un host", []),
            ("scan", "backend.skills.system.scan", "system", "Escanear puertos (solo externo)", []),
            ("whois", "backend.skills.system.whois", "system", "Búsqueda de información de dominio", []),
            ("math", "backend.skills.system.math", "math", "Calculadora y teoría de números", []),
            ("open", "backend.skills.system.open", "system", "Abrir aplicaciones/archivos/URLs", []),
            ("volume", "backend.skills.system.volume", "system", "Control de volumen", []),
            ("screenshot", "backend.skills.system.screenshot", "system", "Capturar pantalla", []),
            ("memory", "backend.skills.system.memory", "system", "Buscar en memoria", []),
            ("lock", "backend.skills.system.lock", "system", "Bloquear pantalla", []),
            ("apps", "backend.skills.system.apps", "system", "Listar procesos/aplicaciones", []),
            ("search", "backend.skills.web.search", "web", "Búsqueda web (stdlib)", []),
            ("weather", "backend.skills.web.weather", "web", "Información del clima", []),
            ("list", "backend.skills.files.list", "files", "Listar archivos", []),
            ("write", "backend.skills.files.write", "files", "Escribir archivo", []),
            ("read", "backend.skills.files.read", "files", "Leer archivo", []),
            ("control", "backend.skills.system.control", "system", "Control mouse/keyboard", []),
            ("explorer", "backend.skills.system.explorer", "system", "Explorador de archivos", []),
            ("code_exec", "backend.skills.system.code_exec", "system", "Ejecución de código seguro", []),
            ("automation", "backend.skills.web.automation", "web", "Automatización navegador", []),
            ("osint", "backend.skills.system.osint", "security", "OSINT email/IP/username/domain", []),
            ("security_scan", "backend.skills.system.security_scan", "security", "Auditoría seguridad sistema", []),
            ("defensive", "backend.skills.system.defensive_security", "security", "Hardening y compliance", []),
        ]
        for name, module, cat, desc, deps in core_skills:
            if name not in self._skills:
                self._skills[name] = SkillMeta(
                    name=name, module=module, category=cat, description=desc,
                    dependencies=deps, version="2.0.0"
                )

    def _escanear_directorio(self, directorio: Path, categoria_base: str):
        if not directorio.exists():
            return
        for py_file in directorio.rglob("*.py"):
            if py_file.name.startswith("_"):
                continue
            rel = py_file.relative_to(self.skills_dir)
            module_path = str(rel.with_suffix("")).replace(os.sep, ".")
            name = py_file.stem
            if name in self._skills:
                # verificar si cambió
                h = self._hash_archivo(py_file)
                if h and h != self._skills[name].signature:
                    self._skills[name].signature = h
                    self._skills[name].updated = datetime.now().isoformat()
                    self._skills[name].version = self._incrementar_version(self._skills[name].version)
            else:
                self._skills[name] = SkillMeta(
                    name=name, module=module_path, category=categoria_base,
                    description=f"Skill auto-descubierta: {name}", signature=self._hash_archivo(py_file)
                )

    def _incrementar_version(self, v: str) -> str:
        try:
            parts = v.split(".")
            parts[-1] = str(int(parts[-1]) + 1)
            return ".".join(parts)
        except Exception:
            return "1.0.1"

    def _cargar_modulos(self):
        for name, meta in self._skills.items():
            if name in self._modules:
                continue
            try:
                mod = importlib.import_module(meta.module)
                self._modules[name] = mod
                runner = getattr(mod, "run", None)
                if callable(runner):
                    self._runners[name] = runner
            except Exception:
                pass

    def recargar(self, name: str = None):
        """Hot-reload: recarga una skill o todas."""
        with self._lock:
            if name:
                if name in self._modules:
                    importlib.reload(self._modules[name])
                meta = self._skills.get(name)
                if meta:
                    meta.updated = datetime.now().isoformat()
            else:
                self._modules.clear()
                self._runners.clear()
                self._descubrir()
            self._guardar_persistido()
            self._notificar("reload", name or "all")

    def registrar_watcher(self, cb: Callable[[str, str], None]):
        """Registra callback(evento, skill_name) para cambios."""
        self._watchers.append(cb)

    def _notificar(self, evento: str, skill: str):
        for cb in self._watchers:
            try:
                cb(evento, skill)
            except Exception:
                pass

    def listar(self, categoria: str = None, solo_habilitadas: bool = True) -> List[Dict[str, Any]]:
        with self._lock:
            res = []
            for name, meta in self._skills.items():
                if solo_habilitadas and not meta.enabled:
                    continue
                if categoria and meta.category != categoria:
                    continue
                d = asdict(meta)
                d["cargado"] = name in self._modules
                d["tiene_runner"] = name in self._runners
                res.append(d)
            return sorted(res, key=lambda x: (x["category"], x["name"]))

    def buscar(self, query: str, top_k: int = 10) -> List[Dict[str, Any]]:
        """Búsqueda semántica simple por tokens."""
        q_tokens = set(query.lower().split())
        scored = []
        for item in self.listar(solo_habilitadas=True):
            text = f"{item['name']} {item['description']} {item['category']} {' '.join(item['tags'])}".lower()
            score = sum(1 for t in q_tokens if t in text)
            if score > 0:
                scored.append((score, item))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [item for _, item in scored[:top_k]]

    def habilitar(self, name: str, enabled: bool = True):
        with self._lock:
            if name in self._skills:
                self._skills[name].enabled = enabled
                self._skills[name].updated = datetime.now().isoformat()
                self._guardar_persistido()
                self._notificar("enabled" if enabled else "disabled", name)

    def ejecutar(self, name: str, params: Dict[str, Any] = None,
                 contexto: Dict[str, Any] = None) -> Dict[str, Any]:
        """Ejecuta skill con resolución de dependencias."""
        with self._lock:
            if name not in self._skills:
                return {"status": "error", "error": f"Skill no existe: {name}"}
            meta = self._skills[name]
            if not meta.enabled:
                return {"status": "error", "error": f"Skill deshabilitada: {name}"}

            # Resolver dependencias
            for dep in meta.dependencies:
                if dep not in self._skills or not self._skills[dep].enabled:
                    return {"status": "error", "error": f"Dependencia faltante: {dep}"}

            runner = self._runners.get(name)
            if not runner:
                return {"status": "error", "error": f"Skill sin runner: {name}"}

            p = params or {}
            if contexto:
                p["_contexto"] = contexto

            try:
                resultado = runner(p)
                # Actualizar stats
                meta.usage_count += 1
                meta.last_used = datetime.now().isoformat()
                self._guardar_persistido()
                return {"status": "ok", "skill": name, "version": meta.version, "result": resultado}
            except Exception as exc:
                return {"status": "error", "skill": name, "error": str(exc)}

    def ejecutar_cadena(self, cadena: List[Dict[str, Any]],
                        contexto_inicial: Dict = None) -> List[Dict[str, Any]]:
        """Ejecuta varias skills en secuencia, pasando resultado como contexto."""
        ctx = contexto_inicial or {}
        resultados = []
        for paso in cadena:
            name = paso.get("skill")
            params = paso.get("params", {})
            # Merge contexto
            p = {**ctx, **params}
            res = self.ejecutar(name, p, ctx)
            resultados.append(res)
            if res.get("status") == "ok":
                ctx[f"{name}_result"] = res.get("result")
            else:
                break
        return resultados

    def stats(self) -> Dict[str, Any]:
        with self._lock:
            cats = {}
            for m in self._skills.values():
                cats[m.category] = cats.get(m.category, 0) + 1
            return {
                "total": len(self._skills),
                "cargadas": len(self._modules),
                "con_runner": len(self._runners),
                "por_categoria": cats,
                "top_usadas": sorted(
                    [(m.name, m.usage_count) for m in self._skills.values()],
                    key=lambda x: x[1], reverse=True
                )[:10],
            }

    def integrar_crystallizer(self, crystallizer_mod):
        """Conecta con skill_crystallizer: skills cristalizadas se registran automático."""
        def on_cristalizada(evento: str, skill_id: str):
            if evento == "creada":
                self.recargar(skill_id)
        # El crystallizer debería llamar a esto; aquí solo preparamos el hook
        self._crystallizer_hook = on_cristalizada


# Instancia global
_registry_enhanced = None


def get_registry() -> SkillRegistryEnhanced:
    global _registry_enhanced
    if _registry_enhanced is None:
        _registry_enhanced = SkillRegistryEnhanced()
    return _registry_enhanced


def manejar(t):
    n = (t or "").strip().lower()
    if n in ("skills", "lista skills", "habilidades"):
        return ("listar",)
    if n.startswith("busca skill "):
        return ("buscar", n[12:].strip())
    if n.startswith("ejecuta skill "):
        partes = n[14:].split(" ", 1)
        name = partes[0]
        params = {}
        if len(partes) > 1:
            try:
                params = json.loads(partes[1])
            except Exception:
                pass
        return ("ejecutar", name, params)
    if n.startswith("recarga skill "):
        return ("recargar", n[14:].strip())
    if n.startswith("habilita skill "):
        return ("habilitar", n[15:].strip(), True)
    if n.startswith("deshabilita skill "):
        return ("habilitar", n[18:].strip(), False)
    if n in ("stats skills", "skills stats"):
        return ("stats",)
    return None


if __name__ == "__main__":
    reg = get_registry()
    print("Skills:", len(reg.listar()))
    print(reg.buscar("memoria"))
    print(reg.ejecutar("time", {}))
    print(reg.stats())