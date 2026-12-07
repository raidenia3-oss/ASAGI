# -*- coding: utf-8 -*-
"""ARIA - Reintento inteligente (idea del JARVIS del video: si un paso falla, ve el MOTIVO y
reintenta/replanea solo, en vez de rendirse). Sin dependencias; lo puede usar el orquestador.
diagnostico/debe_reintentar/espera/resumen son PUROS; con_reintento envuelve una función."""
from __future__ import annotations

import re
import time


def _txt(err) -> str:
    if err is None:
        return ""
    if isinstance(err, str):
        return err
    if isinstance(err, dict):
        return str(err.get("error") or err.get("stderr") or err.get("stdout") or err)
    return str(err)


def diagnostico(err) -> dict:
    """Clasifica un fallo -> {clase, motivo, estrategia}.
    estrategia: 'esperar' (red/servidor), 'permiso' (falta acceso), 'reformular' (vacío/formato), 'parar'."""
    t = _txt(err).lower()
    if not t.strip():
        return {"clase": "vacio", "motivo": "No vino respuesta.", "estrategia": "reformular"}
    if re.search(r"sin-?puente|no bridge|sin conexion con (aria|termux)", t):
        return {"clase": "puente", "motivo": "No hay puente con el plugin/ASAGI.", "estrategia": "permiso"}
    if re.search(r"permis|denied|not allowed|errno 13|forbidden|403|401|no autoriz", t):
        return {"clase": "permiso", "motivo": "Falta un permiso o acceso.", "estrategia": "permiso"}
    if re.search(r"timeout|timed out|tiempo de espera|etimedout|deadline", t):
        return {"clase": "tiempo", "motivo": "Tardo demasiado.", "estrategia": "esperar"}
    if re.search(r"network|red|offline|dns|econn|getaddrinfo|socket|5\d\d|server error|rate.?limit|429", t):
        return {"clase": "red", "motivo": "Problema de red o servidor.", "estrategia": "esperar"}
    if re.search(r"not found|no se encontro|command not found|404|none|null|parse|json|format|vacio|empty", t):
        return {"clase": "formato", "motivo": "Resultado vacio o con formato raro.", "estrategia": "reformular"}
    return {"clase": "desconocido", "motivo": (_txt(err)[:120] or "Error desconocido."), "estrategia": "parar"}


def debe_reintentar(diag: dict, intento: int, maximo: int = 2) -> bool:
    if intento >= maximo:
        return False
    return diag.get("estrategia") in ("esperar", "reformular")


def espera(intento: int) -> float:
    """Segundos antes del próximo intento (backoff suave, tope 8 s)."""
    return min(8.0, 0.4 * (2 ** max(0, intento)))


def resumen(historia) -> str:
    if not historia:
        return "Sin intentos."
    out = []
    for i, h in enumerate(historia):
        if h.get("ok"):
            out.append("OK intento %d: salio bien." % (i + 1))
        else:
            out.append("intento %d: %s %s" % (i + 1, h.get("motivo", ""), "-> reintento." if h.get("reintenta") else "-> me detengo."))
    return "\n".join(out)


def con_reintento(fn, maximo: int = 2, es_fallo=None, dormir=None, on_intento=None) -> dict:
    """Ejecuta fn(intento) y reintenta según el motivo. -> {ok, valor, intentos, historia, diag?}.
    fn devuelve un resultado; es_fallo(r) decide si es fallo (por defecto: r vacío o con 'error')."""
    if es_fallo is None:
        def es_fallo(r):
            return (not r) or (isinstance(r, dict) and r.get("error")) or (isinstance(r, str) and not r.strip())
    if dormir is None:
        dormir = time.sleep
    historia = []
    r = None
    for intento in range(maximo + 1):
        err_capt = None
        try:
            r = fn(intento)
        except Exception as exc:  # noqa: BLE001
            err_capt = exc
            r = {"error": _txt(exc)}
        fallo = err_capt or es_fallo(r)
        if not fallo:
            historia.append({"ok": True})
            return {"ok": True, "valor": r, "intentos": intento + 1, "historia": historia}
        diag = diagnostico(err_capt or r)
        va = debe_reintentar(diag, intento, maximo)
        historia.append({"ok": False, "clase": diag["clase"], "motivo": diag["motivo"], "reintenta": va})
        if on_intento:
            try:
                on_intento(intento + 1, diag, va)
            except Exception:  # noqa: BLE001
                pass
        if not va:
            return {"ok": False, "valor": r, "intentos": intento + 1, "historia": historia, "diag": diag}
        if diag["estrategia"] == "esperar":
            dormir(espera(intento))
    return {"ok": False, "valor": r, "intentos": maximo + 1, "historia": historia}
