<!-- piloto: nube -->
# TAREA: Rituales + (diario compartido y sellos)

## Objetivo
Ampliar el ritual diario (ya existe carta diaria) con un "sello" por día de racha y un diario compartido corto, como NariYume (rituales que dan ganas de volver). SIN "Study With Me" (descartado por Daniel).

## Archivos a tocar
- `aria/kodama.py` y `kodama.js` (PARIDAD obligatoria JS/Py, deterministas).

## Qué hacer
1. `sello(racha, ahora)`: devuelve un sello/emoji+etiqueta por hito, determinista por día (como cartaDiaria).
2. Opcional: una frase de "diario" corta por día.
3. Mostrarlo al reclamar la diaria (junto a la carta).

## Reglas
Paridad exacta JS/Py (misma salida mismo día). Tono de equipo.

## Criterios de aceptación
- [ ] `node scripts/pruebas.mjs` y `python3 scripts/pruebas_aria.py` pasan, con pruebas de paridad del sello.
## Cómo verificar
`node scripts/pruebas.mjs` · `python3 scripts/pruebas_aria.py`
