# -*- coding: utf-8 -*-
"""Utilidades puras de ARIA: tokenizar texto y leer/escribir JSON — extraídas de aria_va_core.py.

Fase 2 de la reestructuración (1-ene-2027). Sin estado ni clase (solo re/json/Path), así que
viven aquí y aria_va_core las reimporta. Se prueban solas.
"""
import json
from pathlib import Path
from typing import Any, List


def _words(text: str) -> List[str]:
    """Palabras de un texto (minusculas, sin signos), en orden."""
    import re as _re

    return _re.findall(r"\w+", str(text or "").lower(), flags=_re.UNICODE)


def _load_json(path: Path, default: Any) -> Any:
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def _save_json(path: Path, obj: Any) -> None:
    try:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(obj, f, indent=2, ensure_ascii=False)
    except Exception:
        pass


if __name__ == "__main__":
    import tempfile, os
    # _words
    assert _words("Hola, MUNDO!  árbol") == ["hola", "mundo", "árbol"]
    assert _words("") == [] and _words(None) == []
    # _load_json / _save_json round-trip + degradación
    d = tempfile.mkdtemp()
    p = Path(d) / "x.json"
    _save_json(p, {"a": [1, 2], "ñ": "é"})
    assert _load_json(p, None) == {"a": [1, 2], "ñ": "é"}
    assert _load_json(Path(d) / "noexiste.json", "DEF") == "DEF"
    # archivo ilegible -> default, no revienta
    bad = Path(d) / "bad.json"; bad.write_text("{no json", encoding="utf-8")
    assert _load_json(bad, []) == []
    os.remove(p); os.remove(bad); os.rmdir(d)
    print("util_io.py OK — _words + JSON load/save (extraído de aria_va_core, probado)")
