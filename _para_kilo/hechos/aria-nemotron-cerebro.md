<!-- piloto: nube -->
# TAREA: ARIA usa Nemotron (1M contexto, gratis) para tareas difíciles

## Objetivo
Que ARIA (PC), igual que ya hace ASAGI, prefiera el cerebro Nemotron gratis del AI Gateway para tareas largas/difíciles, con respaldo a lo de siempre. Más capacidad sin gastar.

## Archivos a tocar
- `aria/nube_gateway.py` (ya existe): permitir elegir modelo de texto para tareas duras.
- `aria/aria_va_core.py`: en `_pensar_texto`, para prompts largos/difíciles pasar modelo `nvidia/nemotron-3.5-lightning-free`.

## Qué hacer
1. Añadir parámetro de modelo de texto con ese default para tareas duras; fácil->modelo rápido actual.
2. Mantener la escalera: nube -> cerebro local. Nunca sin cerebro.

## Reglas
Verificación solo por compilación (no hay PC aquí): `python3 -m py_compile aria/*.py` y regenerar manifest. Sin deps nuevas.

## Criterios de aceptación
- [ ] `python3 scripts/pruebas_aria.py` pasa (añade prueba pura de selección de modelo por dificultad).
- [ ] `python3 scripts/aria_manifest.py` regenerado.
## Cómo verificar
`python3 scripts/pruebas_aria.py`
