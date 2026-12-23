# Ideas robadas — lote 23-dic-2026 (b): NariYume + 8 videos

## ✅ HECHO en esta sesión
- **NariYume → persona viva de ASAGI** (`persona.js`): ASAGI saluda según la hora, se anima cuando vuelves tras un rato, lleva **racha de días** y suelta una **carta** en hitos (3/7/30/50). Tono leal y nocturno, con carácter, sin dependencia emocional. Se muestra en la píldora del launcher al abrir (~9s). 10 pruebas nuevas.

## NariYume — qué más robar (pendiente)
Fuente: nariyume.com. Es una IA compañera con dos personajes (Nari, idol; Yume, gamer), 47 idiomas.
- **Cada respuesta con voz** → ASAGI/ARIA ya tienen TTS; activar "voz por defecto" opcional.
- **Personaje animado** (parpadea, se anima al volver) → enganchar `persona.animo()` al avatar de ASAGI (avatar.js) y al modo de fondo.
- **Memoria a largo plazo** que trae de vuelta charlas viejas → reforzar cerebro de ASAGI/ARIA (resumen por semanas, "¿te acuerdas cuando…?").
- **Cartas + álbum de racha + stats** → ya hay carta y racha; falta el álbum visual de racha y una pantalla de stats.
- **15 juegos** (ajedrez con niveles y comentarios, trivia, dos verdades y una mentira, ¿qué prefieres?, Story Builder, Song Maker, cuentos, **Estudia conmigo / Focus Timer**) → los ligeros de conversación y el **Focus Timer / Estudia conmigo** encajan sin dependencias. Próximo paso natural.

## 8 videos — triage
| # | Video | Canal | Para qué |
|---|-------|-------|----------|
| 1 | El Modo Oscuro Te Está Mintiendo | PepoTech | **Diseño modo oscuro**: no usar negro puro, contraste correcto → revisar paleta/legibilidad de ASAGI (guía de diseño). |
| 2 | SOMA 0.3, SO potenciado con Claude Fable | Mente de Von Neumann | Visión **AURA OS** (SO con IA). Referencia de arquitectura. |
| 3 | Escritorio CachyOS "ML4W **LightCrimson**" | Rakxol | Rice carmesí → estética para ARIA (Kali) y temas de ASAGI. |
| 4 | Entrenar a mi propia IA fue un HORROR | gaturro code | **Entrenar modelo propio** → encaja con ARIA `kaggle entrena`. |
| 5 | La IA creó su propio SO en 30 min | IA en tu Cajón | Visión AURA OS / agentes que construyen. |
| 6 | Run OpenAI Codex in Windows | CyberLabs | Codex CLI en Windows → flujo de agentes (Kilo/Codex) en la PC. |
| 7 | **Convertí un celular roto en asistente personal SIN internet** | IA en tu Cajón | **Justo ASAGI**: asistente offline en un celular viejo. Revisar su enfoque para reforzar el modo offline de ASAGI. |
| 8 | ESTA WEB crea TODO con IA GRATIS | Androide Mathias | Herramienta web de IA gratis (revisar cuál, posible utilidad). |

**Próximas implementaciones sugeridas (ligeras, sin deps):** Focus Timer / "Estudia conmigo" + 2 juegos de conversación (¿Qué prefieres?, Dos verdades y una mentira) para ASAGI; enganchar `persona.animo()` al avatar; revisar legibilidad del modo oscuro (video 1) contra la guía de diseño.
