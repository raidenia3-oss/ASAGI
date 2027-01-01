# -*- coding: utf-8 -*-
"""Parsers y lectura/escritura JSONL de la memoria de ARIA — extraídos de aria_va_core.py.

Fase 2 de la reestructuración (1-ene-2027): `aria_va_core.py` era un god-file de 165K.
Estas 4 funciones son PURAS (solo json/Path, sin estado ni la clase LocalAIBrain), así que
viven aquí y `aria_va_core` las reimporta. Así el núcleo adelgaza y esto se prueba solo.
"""
import json
from pathlib import Path
from typing import Any, Dict, List, Optional


def _entrada_de(item: Any) -> Optional[Dict[str, Any]]:
    """Normaliza un item importado a {'texto', 'capa', ...}. None si no sirve."""
    if item is None:
        return None
    if isinstance(item, str):
        t = item.strip()
        return {"texto": t, "capa": "hechos"} if t else None
    if not isinstance(item, dict):
        return None
    texto = None
    for clave in ("texto", "text", "contenido", "mensaje", "message", "content", "valor"):
        if item.get(clave):
            texto = item[clave]
            break
    if not texto and (item.get("user") or item.get("aria") or item.get("assistant")):
        u = str(item.get("user") or item.get("prompt") or "").strip()
        a = str(item.get("aria") or item.get("assistant") or item.get("response") or "").strip()
        texto = f"Usuario: {u} | ARIA: {a}".strip(" |")
    if not texto:
        return None
    capa = item.get("capa") or item.get("tipo") or item.get("layer")
    if not capa:
        capa = "experiencias" if ("user" in item or "aria" in item) else "hechos"
    entrada: Dict[str, Any] = {
        "texto": str(texto),
        "capa": str(capa),
        "fuente": str(item.get("fuente") or item.get("source") or "importado"),
    }
    conf = item.get("confianza") or item.get("confidence")
    if conf:
        entrada["confianza"] = str(conf)
    return entrada


def _parsear_memoria(texto: str, sufijo: str = ".json") -> List[Dict[str, Any]]:
    """Convierte el contenido de un archivo en entradas de memoria.

    Acepta JSON (lista de dicts, o {'entries': [...]}) y JSONL (un objeto o un
    texto por linea). Nunca lanza.
    """
    entradas: List[Dict[str, Any]] = []
    texto = (texto or "").strip()
    if not texto:
        return entradas
    if sufijo == ".json" or texto[:1] in ("[", "{"):
        try:
            datos = json.loads(texto)
        except Exception:
            datos = None
        if isinstance(datos, list):
            for item in datos:
                e = _entrada_de(item)
                if e:
                    entradas.append(e)
            return entradas
        if isinstance(datos, dict):
            for clave in ("entries", "memorias", "memoria", "items", "datos"):
                if isinstance(datos.get(clave), list):
                    for item in datos[clave]:
                        e = _entrada_de(item)
                        if e:
                            entradas.append(e)
                    return entradas
            e = _entrada_de(datos)
            if e:
                entradas.append(e)
            return entradas
    # JSONL / texto plano: una entrada por linea.
    for linea in texto.splitlines():
        linea = linea.strip()
        if not linea:
            continue
        item = None
        if linea.startswith("{"):
            try:
                item = json.loads(linea)
            except Exception:
                item = None
        if item is not None:
            e = _entrada_de(item)
        else:
            e = {"texto": linea, "capa": "experiencias"}
        if e:
            entradas.append(e)
    return entradas


def _append_jsonl(path: Path, obj: Dict[str, Any]) -> None:
    try:
        with open(path, "a", encoding="utf-8") as f:
            f.write(json.dumps(obj, ensure_ascii=False) + "\n")
    except Exception:
        pass


def _read_jsonl(path: Path) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    if not Path(path).exists():
        return out
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    try:
                        out.append(json.loads(line))
                    except Exception:
                        continue
    except Exception:
        pass
    return out


if __name__ == "__main__":
    import tempfile, os
    # _entrada_de
    assert _entrada_de("hola")["capa"] == "hechos"
    assert _entrada_de("   ") is None and _entrada_de(None) is None and _entrada_de(5) is None
    assert _entrada_de({"text": "x"})["texto"] == "x"
    e = _entrada_de({"user": "hola", "aria": "qué tal"})
    assert e["capa"] == "experiencias" and "Usuario: hola" in e["texto"] and "ARIA: qué tal" in e["texto"]
    assert _entrada_de({"texto": "y", "capa": "hechos", "confidence": "0.8"})["confianza"] == "0.8"
    # _parsear_memoria: JSON lista, dict con 'entries', JSONL, texto plano
    assert len(_parsear_memoria('[{"texto":"a"},{"text":"b"}]')) == 2
    assert len(_parsear_memoria('{"entries":[{"texto":"a"}]}')) == 1
    assert _parsear_memoria('{"texto":"solo"}')[0]["texto"] == "solo"
    jl = _parsear_memoria('{"texto":"l1"}\nlinea suelta\n', ".jsonl")
    assert len(jl) == 2 and jl[1]["texto"] == "linea suelta" and jl[1]["capa"] == "experiencias"
    assert _parsear_memoria("", ".json") == []
    # un .json ilegible cae a texto plano: una entrada (no revienta, no lo pierde)
    assert _parsear_memoria("no es json texto", ".json") == [{"texto": "no es json texto", "capa": "experiencias"}]
    # JSONL round-trip
    d = tempfile.mkdtemp()
    p = Path(d) / "m.jsonl"
    _append_jsonl(p, {"a": 1}); _append_jsonl(p, {"b": 2})
    r = _read_jsonl(p)
    assert len(r) == 2 and r[0]["a"] == 1 and r[1]["b"] == 2
    assert _read_jsonl(Path(d) / "noexiste.jsonl") == []
    os.remove(p); os.rmdir(d)
    print("memoria_io.py OK — parsers puros + JSONL (extraído de aria_va_core, probado)")
