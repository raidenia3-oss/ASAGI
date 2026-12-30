# -*- coding: utf-8 -*-
"""ARIA - Mejor cerebro local, en UN comando. Descarga un modelo GGUF mejor a la carpeta
`models/` de ARIA; ARIA lo autodescubre al reiniciar (ya elige el mejor .gguf que encuentre).

    python3 aria/descargar_cerebro.py            # descarga el modelo recomendado
    python3 aria/descargar_cerebro.py --check    # solo muestra qué haría (no descarga)
    ARIA_CEREBRO=phi python3 aria/descargar_cerebro.py   # elige otro de la lista

Sin dependencias nuevas: descarga con urllib (red directa a Hugging Face, en la PC de Daniel).
Si el archivo ya existe, no lo vuelve a bajar. Daniel aprueba el modelo con solo correrlo.
Modelos pensados para una PC sin GPU (~15 GB RAM): CPU, cuantizados Q4."""
import os
import sys
import urllib.request

# Catálogo (nombre -> repo/archivo en Hugging Face, tamaño aprox). Todos corren en CPU.
MODELOS = {
    "qwen3b": {  # recomendado: salto claro desde el 1.5B actual, mismo formato, drop-in
        "archivo": "qwen2.5-3b-instruct-q4_k_m.gguf",
        "url": "https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/main/qwen2.5-3b-instruct-q4_k_m.gguf",
        "aprox": "~2.0 GB",
    },
    "phi": {  # alternativa: Phi-4-mini, fuerte en razonamiento
        "archivo": "phi-4-mini-instruct-q4_k_m.gguf",
        "url": "https://huggingface.co/bartowski/microsoft_Phi-4-mini-instruct-GGUF/resolve/main/microsoft_Phi-4-mini-instruct-Q4_K_M.gguf",
        "aprox": "~2.5 GB",
    },
    "abierto": {  # modo abierto: Qwen2.5-3B "abliterated" (menos rechazos), para uso adulto legal de Daniel
        "archivo": "qwen2.5-3b-instruct-abliterated.Q4_K_M.gguf",
        "url": "https://huggingface.co/mradermacher/Qwen2.5-3B-Instruct-abliterated-GGUF/resolve/main/Qwen2.5-3B-Instruct-abliterated.Q4_K_M.gguf",
        "aprox": "~2.0 GB",
    },
    "qwen7b": {  # si la PC aguanta: notablemente más capaz (más lento en CPU)
        "archivo": "qwen2.5-7b-instruct-q4_k_m.gguf",
        "url": "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/main/qwen2.5-7b-instruct-q4_k_m.gguf",
        "aprox": "~4.7 GB",
    },
}
RECOMENDADO = "qwen3b"


def _dir_models():
    aqui = os.path.dirname(os.path.abspath(__file__))
    d = os.path.join(aqui, "models")
    os.makedirs(d, exist_ok=True)
    return d


def _descargar(url, destino):
    tmp = destino + ".parcial"
    with urllib.request.urlopen(url, timeout=60) as r:
        total = int(r.headers.get("Content-Length") or 0)
        hecho = 0
        with open(tmp, "wb") as f:
            while True:
                trozo = r.read(1024 * 256)
                if not trozo:
                    break
                f.write(trozo)
                hecho += len(trozo)
                if total:
                    pct = int(hecho * 100 / total)
                    sys.stdout.write("\r  %d%% (%d/%d MB)" % (pct, hecho // 1048576, total // 1048576))
                    sys.stdout.flush()
    os.replace(tmp, destino)
    sys.stdout.write("\n")


def main():
    clave = os.environ.get("ARIA_CEREBRO", RECOMENDADO).lower()
    m = MODELOS.get(clave) or MODELOS[RECOMENDADO]
    destino = os.path.join(_dir_models(), m["archivo"])
    solo_check = "--check" in sys.argv
    print("Cerebro local de ARIA")
    print("  modelo : %s (%s)" % (m["archivo"], m["aprox"]))
    print("  destino: %s" % destino)
    if os.path.isfile(destino) and os.path.getsize(destino) > 1024 * 1024:
        print("  ya está descargado. ARIA lo usará al reiniciar.")
        return 0
    if solo_check:
        print("  (--check) no se descargó nada.")
        return 0
    print("  descargando... (una sola vez)")
    try:
        _descargar(m["url"], destino)
    except Exception as e:  # noqa: BLE001
        print("  error al descargar: %s" % e)
        print("  revisa tu conexión y vuelve a correr el comando.")
        return 1
    print("  LISTO. Reinicia ARIA y usará este cerebro (autodescubre el mejor .gguf).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
