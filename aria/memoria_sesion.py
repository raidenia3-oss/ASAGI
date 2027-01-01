# -*- coding: utf-8 -*-
"""Recuerdos de sesión de ARIA (volátiles, solo en este proceso) — extraído de aria_va_core.py.

Fase 2 de la reestructuración (1-ene-2027). Viven en RAM y desaparecen cuando ARIA se
cierra. No dependen del flag ARIA_MEMORY_SQLITE: se pueden usar con la memoria persistente
apagada. Bloque autocontenido (globals + 5 funciones, solo threading/time), así que vive
aquí y aria_va_core lo reimporta. Se prueba solo.
"""
import threading
import time
from typing import Any, Dict, List, Optional

_session_memory: List[Dict[str, Any]] = []
_session_lock = threading.RLock()
_session_next_id = 1

#: Tope de recuerdos de sesion: lo mas viejo se va falling out.
SESSION_MEMORY_MAX = 200


def memory_session_add(texto: str, capa: str = "observaciones",
                       fuente: str = "usuario") -> Optional[int]:
    """Guarda un recuerdo de esta sesion. Devuelve su id, o None si no se guardo."""
    global _session_next_id
    if texto is None:
        return None
    t = str(texto).strip()
    if not t:
        return None
    if len(t) > 4096:
        t = t[:4096]
    capas_validas = ("reglas", "hechos", "experiencias", "observaciones", "modelos")
    with _session_lock:
        rid = _session_next_id
        _session_next_id += 1
        _session_memory.append({
            "id": rid,
            "capa": "sesion",
            "subcapa": capa if capa in capas_validas else "observaciones",
            "texto": t,
            "fuente": fuente,
            "confianza": "usuario",
            "created_at": time.time(),
        })
        # La sesion no crece sin limite.
        if len(_session_memory) > SESSION_MEMORY_MAX:
            del _session_memory[: len(_session_memory) - SESSION_MEMORY_MAX]
    return rid


def memory_session_list() -> List[Dict[str, Any]]:
    """Los recuerdos de esta sesion, del mas nuevo al mas viejo."""
    with _session_lock:
        return list(reversed(_session_memory))


def memory_session_clear() -> int:
    """Vacia los recuerdos de la sesion. Devuelve cuantos habia."""
    global _session_next_id
    with _session_lock:
        n = len(_session_memory)
        _session_memory.clear()
        _session_next_id = 1
        return n


def memory_session_borrar(id_: int) -> bool:
    """Borra un recuerdo concreto de la sesion."""
    with _session_lock:
        for i, e in enumerate(_session_memory):
            if int(e.get("id", -1)) == int(id_):
                del _session_memory[i]
                return True
    return False


def memory_session_recall(consulta: str, k: int = 5) -> List[Dict[str, Any]]:
    """Busca en los recuerdos de la sesion por palabras.

    No usa FTS: la lista es corta, y asi funciona aunque la memoria
    persistente este apagada.
    """
    palabras = [p for p in str(consulta or "").lower().split() if len(p) > 2]
    if not palabras:
        return []
    with _session_lock:
        candidatos = list(reversed(_session_memory))
    hits: List[Dict[str, Any]] = []
    for e in candidatos:
        texto = str(e.get("texto", "")).lower()
        puntos = sum(1 for p in palabras if p in texto)
        if puntos:
            copia = dict(e)
            copia["bm25"] = -float(puntos)
            copia["sesion"] = True
            hits.append(copia)
    return hits[: max(1, int(k))]


if __name__ == "__main__":
    assert memory_session_clear() == 0
    a = memory_session_add("Daniel programa en Termux")
    b = memory_session_add("  ")  # vacío -> None
    assert isinstance(a, int) and b is None
    assert memory_session_add(None) is None
    lst = memory_session_list()
    assert len(lst) == 1 and lst[0]["id"] == a and lst[0]["capa"] == "sesion"
    assert memory_session_add("x", capa="inventada")  # subcapa inválida -> observaciones
    assert memory_session_list()[0]["subcapa"] == "observaciones"
    # recall por palabra
    memory_session_add("el gato de ARIA duerme")
    hits = memory_session_recall("gato", k=5)
    assert len(hits) == 1 and hits[0]["sesion"] is True and hits[0]["bm25"] < 0
    assert memory_session_recall("", k=5) == [] and memory_session_recall("a", k=5) == []
    # borrar
    assert memory_session_borrar(a) is True and memory_session_borrar(99999) is False
    # tope: no crece sin límite
    memory_session_clear()
    for i in range(SESSION_MEMORY_MAX + 50):
        memory_session_add("r%d" % i)
    assert len(memory_session_list()) == SESSION_MEMORY_MAX
    memory_session_clear()
    print("memoria_sesion.py OK — recuerdos de sesión (extraído de aria_va_core, probado)")
