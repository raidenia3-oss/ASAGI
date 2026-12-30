# AURA en Modal — video por GPU en la nube (sin la PC)

Reemplaza "WanGP en Kaggle". El video se genera en **Modal** (workspace `raidenia3-oss`,
entorno `ARIA-ASAGI`), que tiene GPU y crédito gratis mensual. En reposo no gasta; solo
mientras renderiza.

## Comandos (en la PC de Daniel, con el `modal` CLI ya autenticado)
```bash
pip install modal && modal setup        # una sola vez, si aún no está
modal deploy modal/aura_video.py        # publica la app
modal run modal/aura_video.py --prompt "ciudad neón de noche, estilo anime" --segundos 4
```
El primer render baja el modelo LTX-Video (unos minutos, se cachea en un Volume y no se
vuelve a bajar). Sale un `aura_clip.mp4`.

Nota: la app está lista y verificada en sintaxis; el primer render de GPU hay que correrlo
una vez para confirmar el modelo (gasta algo de crédito de GPU de Modal). Daniel decide cuándo.

Encaja con la **fábrica de contenido** (`reel.js`): ese plan da los prompts de video (para
este Modal/LTX o Runway) y las líneas de voz (para ElevenLabs).
