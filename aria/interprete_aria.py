# -*- coding: utf-8 -*-
"""ARIA - Intérprete (idea del video de Deep Agents/LangChain).

Corre un fragmento de código corto para transformar datos o hacer cuentas de
varios pasos en vez de resolverlo "a mano" en texto. Es el mismo truco que ASAGI,
pero aquí en Python, que es lo natural en la PC. Lo que corre es código que el
propio usuario o la mesa de expertos piden; no toca red ni archivos (espacio
restringido). parsear/extraer/evaluar son puros y testeables.
"""
import re
import json

_PAT = re.compile(r'^(?:ejecuta|corre|eval[uú]a)(?: este)?(?: c[oó]digo| py| python)?\s*:?\s*(.+)$', re.I | re.S)
_PAT2 = re.compile(r'^calcula con c[oó]digo\s*:?\s*(.+)$', re.I | re.S)


def extraer(texto):
    """Saca el código de un bloque ```...``` o devuelve el texto tal cual."""
    t = str(texto or '')
    m = re.search(r'```(?:py|python)?\s*(.*?)```', t, re.S)
    return (m.group(1) if m else t).strip()


def parsear(texto):
    """¿Piden ejecutar código? -> {'codigo': ...} | None."""
    raw = str(texto or '').strip()
    m = _PAT.match(raw)
    if m and re.search(r'[^a-záéíóúñ ]', m.group(1), re.I):
        return {'codigo': extraer(m.group(1))}
    m = _PAT2.match(raw)
    if m:
        return {'codigo': extraer(m.group(1))}
    return None


def _fmt(v):
    if v is None:
        return '(sin valor)'
    if isinstance(v, str):
        return v
    try:
        return json.dumps(v, ensure_ascii=False, indent=2, default=str)
    except Exception:
        return str(v)


def evaluar(codigo):
    """Corre el código en un espacio restringido (sin red ni archivos).

    Si el código deja una variable 'resultado', se muestra eso; si es una sola
    expresión, se evalúa; si no, se ejecuta y se avisa que terminó.
    -> {'ok': bool, 'valor'|'error': str}
    """
    c = extraer(codigo)
    if not c:
        return {'ok': False, 'error': 'sin código'}
    permitido = {
        'abs': abs, 'min': min, 'max': max, 'sum': sum, 'len': len, 'round': round,
        'range': range, 'sorted': sorted, 'map': map, 'filter': filter, 'list': list,
        'dict': dict, 'set': set, 'tuple': tuple, 'str': str, 'int': int, 'float': float,
        'bool': bool, 'enumerate': enumerate, 'zip': zip, 'any': any, 'all': all,
        'json': json, 're': re,
    }
    entorno = {'__builtins__': permitido}
    try:
        try:
            v = eval(c, entorno, entorno)  # expresión o comprensión
            return {'ok': True, 'valor': _fmt(v)[:2000]}
        except SyntaxError:
            exec(c, entorno, entorno)  # sentencias
            v = entorno.get('resultado')
            return {'ok': True, 'valor': _fmt(v)[:2000] if v is not None else '(ejecutado)'}
    except Exception as e:
        return {'ok': False, 'error': str(e)}


def correr(codigo):
    """-> texto listo para mostrar en ARIA."""
    r = evaluar(codigo)
    return ('🖥 ' + r['valor']) if r['ok'] else ('🖥 Error: ' + r['error'])
