#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Corre las auto-pruebas de los módulos PUROS de aria/ (sin red, sin GUI, sin PC).

Cada módulo de la lista trae su propio bloque `if __name__ == "__main__"` con asserts.
Este runner los ejecuta aislados (`python3 -I`) y resume el resultado. Se usa en CI
(build-apk.yml) junto a pruebas.mjs: si algo falla, no se compila el APK.

Solo se listan módulos cuyo self-test es PURO y seguro en Linux. NO añadir aquí
módulos que abran ventanas (PyQt5), descarguen, o necesiten la PC/enlace en vivo.
"""
import os
import subprocess
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARIA = os.path.join(RAIZ, "aria")

# Módulos puros con self-test (orden estable).
MODULOS = ["kodama.py", "kilo_pc.py", "clave_ia.py", "nube_gateway.py", "voz_nube.py", "vinculo.py", "memoria_sync.py", "aura_mem.py", "voz_id.py", "fabrica_agentes.py", "conectores.py", "marioneta.py", "memoria_io.py", "memoria_sesion.py", "util_io.py"]


def main():
    fallos = 0
    for m in MODULOS:
        ruta = os.path.join(ARIA, m)
        if not os.path.isfile(ruta):
            print("✗ %s — no existe" % m)
            fallos += 1
            continue
        try:
            r = subprocess.run([sys.executable, "-I", ruta], cwd=ARIA, stdin=subprocess.DEVNULL,
                               capture_output=True, text=True, timeout=120)
        except subprocess.TimeoutExpired:
            print("✗ %s — se colgó (>120s): no es un self-test puro" % m)
            fallos += 1
            continue
        ultima = (r.stdout.strip().splitlines() or [""])[-1]
        if r.returncode == 0:
            print("✓ %s — %s" % (m, ultima))
        else:
            fallos += 1
            print("✗ %s (rc=%d)" % (m, r.returncode))
            if r.stdout.strip():
                print("  stdout:", r.stdout.strip()[-800:])
            if r.stderr.strip():
                print("  stderr:", r.stderr.strip()[-800:])
    total = len(MODULOS)
    print(("✗ " if fallos else "✓ ") + "%d/%d módulos aria con pruebas OK" % (total - fallos, total))
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
