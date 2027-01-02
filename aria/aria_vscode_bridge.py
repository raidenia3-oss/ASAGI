#!/usr/bin/env python3
"""ARIA VS Code Bridge — OpenAI-compatible LLM server over stdio.

Este bridge permite que extensiones de VS Code (como Cline, Twinny, o una propia)
usen el modelo local de ARIA (llama.cpp + Qwen) sin necesidad de servidores HTTP,
localhost, ni puertos. Comunicación 100% via stdin/stdout (JSON-RPC).

Compatible con la REGLA FIJA DE ARIA: sin HTTP, sin servidores, solo stdio.
"""

from __future__ import annotations

import json
import os
import sys
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    from brain_engine import LlamaEngine
    _BRAIN_ENGINE_OK = True
except Exception:
    _BRAIN_ENGINE_OK = False

ARIA_APP = Path(__file__).resolve().parent
PROJECT_ROOT = ARIA_APP.parent

DEFAULT_MODEL = ARIA_APP / "models" / "qwen2.5-1.5b-instruct-q4.gguf"
MODEL_CANDIDATES = [
    DEFAULT_MODEL,
    ARIA_APP / ".." / "asagi" / "aria" / "models" / "qwen2.5-1.5b-instruct-q4.gguf",
    Path.home() / ".aria" / "models" / "qwen2.5-1.5b-instruct-q4.gguf",
    ARIA_APP / "models" / "qwen2.5-1.5b-instruct-q4.gguf",
]

_engine: Optional[LlamaEngine] = None
_engine_lock = threading.Lock()
_model_loaded = False
_load_error: Optional[str] = None


def find_model_path() -> Path:
    """Busca el modelo en ubicaciones compartidas (igual que ARIA)."""
    env_path = os.environ.get("ARIA_LLM_MODEL", "").strip()
    if env_path and Path(env_path).is_file():
        return Path(env_path)

    for c in MODEL_CANDIDATES:
        try:
            p = c.resolve()
            if p.is_file():
                return p
        except Exception:
            pass

    try:
        import usb_brain as _ub
        _root = _ub.find_usb()
        if _root:
            for m in _ub.list_models(_root):
                if Path(m).is_file():
                    return Path(m)
    except Exception:
        pass

    return DEFAULT_MODEL


def load_model() -> bool:
    """Carga el modelo llama.cpp en background."""
    global _engine, _model_loaded, _load_error

    if not _BRAIN_ENGINE_OK:
        _load_error = "brain_engine no disponible"
        return False

    with _engine_lock:
        if _model_loaded and _engine and _engine.available:
            return True

        model_path = find_model_path()
        if not model_path.is_file():
            _load_error = f"Modelo no encontrado: {model_path}"
            return False

        try:
            eng = LlamaEngine(str(model_path))
            eng.load()
            if eng.available:
                _engine = eng
                _model_loaded = True
                _load_error = None
                print(f"[ARIA Bridge] Modelo cargado: {model_path}", file=sys.stderr, flush=True)
                return True
            else:
                _load_error = f"Engine no disponible: {eng.error}"
                return False
        except Exception as exc:
            _load_error = f"Error cargando modelo: {exc}"
            return False


def generate_completion(
    messages: List[Dict[str, str]],
    max_tokens: int = 512,
    temperature: float = 0.7,
    top_p: float = 0.95,
    stream: bool = False,
) -> Dict[str, Any]:
    """Genera completion usando el modelo local."""
    if not _model_loaded or not _engine:
        if not load_model():
            return {"error": _load_error or "Modelo no cargado"}

    try:
        prompt = _messages_to_prompt(messages)
        response = _engine.generate(prompt, max_tokens=max_tokens)

        return {
            "id": f"chatcmpl-{int(time.time() * 1000)}",
            "object": "chat.completion",
            "created": int(time.time()),
            "model": "qwen2.5-1.5b-instruct-q4",
            "choices": [{
                "index": 0,
                "message": {"role": "assistant", "content": response.strip()},
                "finish_reason": "stop"
            }],
            "usage": {
                "prompt_tokens": len(prompt) // 4,
                "completion_tokens": len(response) // 4,
                "total_tokens": (len(prompt) + len(response)) // 4
            }
        }
    except Exception as exc:
        return {"error": f"Error generando: {exc}"}


def _messages_to_prompt(messages: List[Dict[str, str]]) -> str:
    """Convierte mensajes estilo OpenAI a prompt ChatML (Qwen)."""
    parts = []
    for msg in messages:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        if role == "system":
            parts.append(f"<|im_start|>system\n{content}<|im_end|>")
        elif role == "user":
            parts.append(f"<|im_start|>user\n{content}<|im_end|>")
        elif role == "assistant":
            parts.append(f"<|im_start|>assistant\n{content}<|im_end|>")
    parts.append("<|im_start|>assistant\n")
    return "\n".join(parts)


def handle_request(request: Dict[str, Any]) -> Dict[str, Any]:
    """Procesa una request JSON-RPC / OpenAI-compatible."""
    method = request.get("method", "")
    params = request.get("params", {})
    req_id = request.get("id")

    if method == "initialize" or method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"status": "ok", "model": "qwen2.5-1.5b-instruct-q4"}}

    if method == "chat/completions" or method == "v1/chat/completions":
        result = generate_completion(
            messages=params.get("messages", []),
            max_tokens=params.get("max_tokens", 512),
            temperature=params.get("temperature", 0.7),
            top_p=params.get("top_p", 0.95),
            stream=params.get("stream", False),
        )
        return {"jsonrpc": "2.0", "id": req_id, "result": result}

    if method == "models" or method == "v1/models":
        return {
            "jsonrpc": "2.0", "id": req_id,
            "result": {"object": "list", "data": [{
                "id": "qwen2.5-1.5b-instruct-q4",
                "object": "model",
                "created": int(time.time()),
                "owned_by": "aria"
            }]}
        }

    if method == "shutdown":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"status": "shutting down"}}

    return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Método no soportado: {method}"}}


def main():
    """Loop principal: lee JSON lines de stdin, responde en stdout."""
    print("[ARIA Bridge] Iniciado. Esperando requests por stdin...", file=sys.stderr, flush=True)

    if not load_model():
        print(f"[ARIA Bridge] Advertencia: {_load_error}", file=sys.stderr, flush=True)

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue

        try:
            request = json.loads(line)
        except json.JSONDecodeError as exc:
            print(f"[ARIA Bridge] JSON inválido: {exc}", file=sys.stderr, flush=True)
            continue

        response = handle_request(request)
        sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()