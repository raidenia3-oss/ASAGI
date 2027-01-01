# Triage de videos — 1 ene 2027

7 videos que mandó Daniel (apps open source + oleada Rust + agentes de IA).
Clasificados por qué hacer con cada idea. Regla de fondo: AURA ya es ligera por
otro camino (PyQt5 nativo + PWA), así que **Rust se mira, no se adopta** (como Blood);
no rompe la regla 5 (sin deps/tech nuevas sin aprobar).

## ✅ EN MARCHA (hecho en esta sesión)
- **Fábrica de agentes + "qué no darle a un agente"** (videos *Software Factory con 5 agentes* y *Hermes Agent 1.1*).
  → Nuevo módulo `aria/fabrica_agentes.py`: clasifica cualquier tarea/acción en
  **auto / revisar / humano / jamás**, da la ruta por estaciones (entrada → trabajo →
  revisión → decisión humana → aprendizaje) y sugiere nivel de supervisión según
  resultados. Refuerza en código las reglas 9 (público = OK de Daniel) y 10 (nada de
  ataque). Probado (9/9 ARIA). Lo puede usar el piloto en la nube y Kilo para decidir
  qué sueltan solos.

## 🔧 MODIFICAR / ADAPTAR (ideas para tomar, no copiar la app)
- **Fondo animado de bajo consumo** (*Frame Rust*, de "5 apps en Rust"): no se porta la
  app; la idea de "animación viva con CPU/RAM ridícula" ya vive en
  `airis/wallpaper-prototipo.html` (modo bajo consumo). Pendiente real: afinar aún más
  el modo batería (menos partículas / fps) cuando se retome AIRIS. → candidato a tarea COLA.
- **Upscaler con IA** (de "apps fuera de la Play Store"): encaja como función de ARIA
  **en la PC** (regla 4: lo pesado en PC), nunca en el celular. Necesitaría una
  dependencia nueva → **requiere aprobación de Daniel** antes de tocarlo. Queda anotado.
- **Seguridad del agente** (*Hermes*, parte ciberseguridad): la lista "lo que jamás se
  delega" quedó fijada en `fabrica_agentes.JAMAS_AUTONOMO` (5 ítems). Ya calza con
  `permisos.py` (falla cerrado) — no se duplica.

## 🆕 ALTERNATIVA NUEVA
- El módulo `fabrica_agentes.py` ES la alternativa nueva: en vez de adoptar un agente
  de escritorio ajeno (Hermes) o reescribir en Rust (GPUI), tomamos **solo su mejor
  idea** — el sistema de estaciones + niveles de supervisión — y la metemos en ARIA,
  que ya es nuestra (regla 11: ARIA es UNA SOLA).

## 👀 SOLO MIRAR (no adoptar)
- **GPUI** (framework Rust de Zed, apps nativas sin navegador): ARIA ya es nativa
  (PyQt5), sin Electron. No aporta.
- **Gennium** (navegador Rust 19 MB, usa el motor del sistema): interesante la idea de
  "no cargar tu propio motor", pero AURA no hace navegador propio. No aplica.
- **Blood/Blot, Rustyc Files, Rustcord, RustDesk, Horizon** (oleada Rust): nicho de
  sistemas; fuera del stack Python/JS. Revisar solo si algún día hace falta un
  componente nativo muy rápido, y recién en versión estable.
- **Arch Linux "la distro definitiva"**: filosofía de control/estabilidad. Daniel está
  en Windows + Android; no cambia nada (salvo retomar la idea vieja de ARIA en VM,
  ver `/areas/aria-kali`).

## Nota
La gran lección útil fue la del video de la **fábrica de agentes**: lo que dura es el
sistema alrededor (qué entra, quién revisa, dónde decide un humano, qué se aprende).
Eso **valida tu Piloto-en-la-nube + Kilo + `_para_kilo/`** y ahora está también en código.
