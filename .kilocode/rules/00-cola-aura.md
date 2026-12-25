# Regla AURA — Cola de tareas de Claude/ARIA para Kilo

Claude (en la nube) y ARIA (en la PC) te dejan tareas en `_para_kilo/COLA/`. Son cosas que Claude
no pudo hacer desde su entorno (p. ej. capturar una descarga del navegador) o que necesitan tu PC.

## Qué hacer
1. **Al iniciar una tarea** (o si Daniel dice «haz la cola» / «revisa tu cola»): mira `_para_kilo/COLA/`.
2. Si hay uno o más archivos `.md`, toma el **más antiguo** y **ejecútalo como tu tarea**: sigue sus pasos al pie de la letra.
3. Al terminar, **mueve** ese archivo a `_para_kilo/hechos/` (créala si no existe) y anota en 1 línea el resultado.
4. Si quedan más en la cola, sigue con el siguiente.

## Límites (NO negociables)
- **Nada ilegal ni ofensivo** (regla 10 de `CLAUDE.md`): si una tarea pide eso, no la hagas, muévela a `_para_kilo/rechazados/` con el motivo.
- **Lo público** (publicar, enviar, pagar, borrar) necesita el OK de Daniel antes (regla 9).
- Respeta `CLAUDE.md` del repo (paleta fija, sin HTTP en ARIA, compilar y correr pruebas, trabajar en `main`).
- No subas claves ni contraseñas al repo.
