<!-- piloto: daniel -->
# TAREA (Daniel, 1 sola vez): correr el primer render de video en la nube

## Modal (video por GPU, sin tu PC) — ya está todo listo
En tu PC con el CLI de Modal autenticado (workspace raidenia3-oss ya conectado):
```bash
pip install modal && modal setup        # solo si aún no está
modal deploy modal/aura_video.py
modal run modal/aura_video.py --prompt "ciudad neón de noche, estilo anime, lluvia suave" --segundos 4
```
El primer render baja el modelo (unos minutos, se cachea) y gasta algo de crédito de GPU de
Modal (tienes crédito gratis mensual). Sale un `aura_clip.mp4`. En reposo no gasta.

## Runway (opcional, otra vía de video/avatares)
Runway gasta créditos de Runway. Si quieres usarlo, dime y te dejo el pipeline con `reel.js`
(el plan de reel ya genera los prompts de video y las líneas de voz).

Cuando corras el primero y veas que sale bien, avísale a Claude para enchufarlo a la fábrica
de contenido (reels de AnimeVerse automáticos).
