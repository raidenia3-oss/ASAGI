<!-- piloto: gpu -->
# TAREA: Activar la GPU gratis de Kaggle para ARIA (bajar kaggle.json)

**Por qué a Kilo:** Claude generó el token en la cuenta de Kaggle de Daniel (login raidenia3@gmail.com,
usuario `raidenia`, cuota 30 h/sem de GPU), pero NO pudo capturar el archivo `kaggle.json`: el navegador
interno de Claude abre un diálogo de "Guardar" del sistema que Claude no puede responder. Tú en la PC sí puedes.

## Pasos
1. Abre en el navegador de Daniel (ya logueado): https://www.kaggle.com/settings/api
2. En **"Legacy API Credentials"** → botón **"Create Legacy API Key"** → **Continue**. Se descarga `kaggle.json`
   (formato `{"username":"raidenia","key":"..."}`). Normalmente cae en `C:\Users\User\Downloads\`.
   - Si prefieres sin navegador: no hay forma por terminal (la key solo se obtiene con esa descarga).
3. Mueve el archivo a `C:\Users\User\.kaggle\kaggle.json` (crea la carpeta `.kaggle` si no existe).
   - ARIA también lo recoge solo si lo dejas en `Downloads\` o `Downloads\AURA\` (ver `aria/kaggle_gpu.py` → `localizar()`),
     pero lo ideal es `~/.kaggle/kaggle.json`.
4. Verifica: en terminal `pip install kaggle` (si falta) y luego `kaggle kernels list -m` debe responder sin error de auth.
   O en ARIA: di «usa la gpu de kaggle» / revisa que `kaggle_gpu.py` encuentre el token.
5. NO subas `kaggle.json` al repo (es secreto). Al terminar, mueve este archivo a `_para_kilo/hechos/`.

**Contexto:** esto activa `aria/kaggle_gpu.py` y `aria/kaggle_trabajos.py` (Real-ESRGAN, RIFE, TripoSR, etc.)
para correr lo pesado en la GPU gratis de Kaggle, ya que la PC de Daniel no tiene GPU.
