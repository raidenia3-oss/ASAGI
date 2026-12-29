# AURA — Proyecto maestro (visión avanzada)

Documento único y vivo de AURA: qué es, de qué partes se compone, qué sabe hacer hoy y hacia
dónde va. Manda `CLAUDE.md`. Esto reemplaza la dispersión: aquí está el mapa completo.

> AURA no es una app: es **un asistente personal que vive en todos tus aparatos a la vez**,
> privado y local primero, con alma de compañero (voz, avatar, vínculo) y manos de Jarvis
> (controla la PC y el celular, y avanza solo cuando no estás).

## Los 4 componentes
| Nombre | Dónde vive | Qué es |
|---|---|---|
| **ARIA** | PC (PyQt5, sin HTTP) | El cerebro pesado: controla el escritorio, piensa en la nube/local, voz premium, orb. |
| **ASAGI** | Celular (PWA Capacitor) | El compañero de bolsillo: chat, avatar vivo, memoria, feed, juego KODAMA, acceso al teléfono. |
| **AIRIS** | Celular (launcher + live wallpaper, Android Studio) | La cara siempre presente: personaje animado en el fondo de pantalla que reacciona. *(En construcción — Kilo.)* |
| **AURA** | el conjunto | El sistema unificado: los tres comparten estado (vínculo, memoria, KODAMA, cerebro) por el enlace cifrado. |

## Stack de capacidades (lo que AURA ya sabe hacer)
- **Cerebro escalonado, nunca sin respuesta:** nube premium → local. Nube por el **Vercel AI Gateway** con UNA key: **Nemotron 3.5 gratis (1M de contexto)** para tareas duras, **Gemini Flash** para lo rápido. Respaldo local (llama.cpp en PC / Termux).
- **Voz premium** (ElevenLabs/Gemini por el Gateway) con voz distinta por personaje; respaldo Piper/SAPI (ARIA) y nativo/speechSynthesis (ASAGI). La boca del avatar/orb sincroniza con el audio real.
- **Presencia viva:** orb de ARIA y avatar de ASAGI con estados (reposo/escucha/piensa/habla) + aura reactiva.
- **Vínculo** (confianza de equipo que crece lento, tono no meloso) que modula cómo habla AURA.
- **Rituales:** carta diaria + sello por hito de racha (KODAMA), paridad JS/Py.
- **Feed de IA:** muro vivo donde ASAGI publica sola durante el día.
- **Memoria editable:** "Lo que ASAGI sabe de ti" — ver/editar/borrar, privacidad primero.
- **Piloto en la nube:** cron de GitHub Actions que mantiene el repo sano y avanza tareas con la PC apagada (abre PR). Ver `docs/PILOTO-NUBE.md`.
- **Enlace ASAGI↔ARIA:** gist + LAN + USB, con cola offline, auto-sync y puente a Kilo.

## Herramientas que potencian a AURA (ya conectadas)
Se usan desde las sesiones de Claude para construir/operar AURA, no van dentro del APK:
- **Hugging Face** (modelos, Spaces, **ZeroGPU gratis**) · **ElevenLabs** (voz/STT) · **Vercel AI Gateway** (Nemotron/Gemini/TTS) · **Lovable** (apps web) · **Cloudflare** (Workers/Pages) · **Firebase** · **AWS** · **Tavily** (web) · **meta-vr** (para AIRIS/XR a futuro) · **Cognee** (grafo de memoria de sesiones).

## Las 5 capas de un "SO de IA" — estado y plan
(Base: `ARQUITECTURA-AURA-5-CAPAS.md`.) Lo que **avanzó** esta etapa va marcado ✅.

1. **Manos (agentes que ejecutan).** Hecho: agentes ASAGI/ARIA, enjambre, Kilo. ✅ **Reparto automático de tareas** empezado por el **Piloto en la nube** (la nube hace lo suyo; PC/Android/GPU/cuenta se etiquetan). → *Falta:* coordinación fiable de varios agentes a la vez.
2. **Memoria.** Hecho: bandeja, conocimiento, memoria editable. → *Falta (flagship):* **memoria compartida ASAGI↔ARIA** que se sincroniza sola por el enlace, con reglas de olvido claras.
3. **Agente personal.** ✅ **Elige cerebro solo** por dificultad (Nemotron para lo duro, rápido para lo fácil), en ASAGI y ARIA. Vínculo + personalidad por personaje.
4. **Repo sin contraseñas.** ✅ cumplido (GitHub Secrets; CI prueba y compila).
5. **Agente proactivo.** Hecho: iniciativa, rutinas, vigía, feed de IA. → *Falta:* medir si lo proactivo sirve (señal de utilidad), no ruido.

## Roadmap avanzado (prioridad)
- **P0 — Memoria compartida AURA** (Capa 2): un almacén común que ASAGI y ARIA fusionan por el enlace (última escritura gana por tiempo), con olvido por antigüedad/al borrarlo tú. *Núcleo determinista con paridad JS/Py.* → tarea de nube.
- **P0 — AIRIS v1** (la cara en el wallpaper): personaje animado que lee el estado de AURA. → Kilo (Android Studio).
- **P1 — Coordinación de agentes** (Capa 1): un repartidor que, dado un objetivo, decide quién lo hace (ASAGI/ARIA/nube/Kilo) y no pisa trabajo en curso. → tarea de nube.
- **P1 — Señal de utilidad de la proactividad** (Capa 5): registrar si lo que AURA propone te sirvió (pulgar arriba/abajo) y aprender de eso. → tarea de nube.
- **P1 — Cerebro local mejor en la PC** (ARIA): Phi-4-mini / Qwen3 4B como modelo por defecto. → Daniel aprueba el `.gguf`.
- **P2 — AURA en más aparatos:** el mismo estado (vínculo/memoria/KODAMA) en todo lo que tengas.

## Reglas que no cambian
Las de `CLAUDE.md` (nada manual, sin HTTP en ARIA, paleta fija, nada público sin Daniel, ARIA es
UNA SOLA, código ofensivo no se toca). Este documento no crea repos ni versiones nuevas: AURA es
**este** repo.
