#!/usr/bin/env bash
# =============================================================================
# build-android.sh — Construye el APK de ASAGI listo para instalar
#
# Requisitos previos (instalar antes de ejecutar):
#   - Java JDK 17+  (sudo apt install openjdk-17-jdk  o  brew install openjdk@17)
#   - Android SDK   (Android Studio o command-line tools)
#   - NDK 26.3.11579264 (para compilar llama.cpp → libasagi_brain.so)
#   - Internet durante el build (CMake descarga llama.cpp v0.7.0 desde GitHub)
#   - ~2 GB de espacio libre en disco
#
# Uso:
#   chmod +x build-android.sh
#   ./build-android.sh
#
# Resultado: android/app/build/outputs/apk/debug/app-debug.apk
# =============================================================================
set -euo pipefail

echo "============================================================"
echo "  ASAGI — Build de APK para Android"
echo "============================================================"

# --- 1. Verificar herramientas ---------------------------------------------
echo ""
echo "[1/6] Verificando herramientas…"

if ! command -v node >/dev/null 2>&1; then
  echo "  ERROR: node no encontrado. Instala Node.js >= 20."
  exit 1
fi
NODE_VER=$(node -v | sed 's/v//')
echo "  Node.js: $NODE_VER ✓"

if ! command -v java >/dev/null 2>&1; then
  echo "  ERROR: java no encontrado. Instala JDK 17+ (sudo apt install openjdk-17-jdk)."
  exit 1
fi
JAVA_VER=$(java -version 2>&1 | head -1 | sed 's/.*version "\([0-9]*\).*/\1/')
echo "  Java: $JAVA_VER ✓"

if [ ! -f android/gradlew ]; then
  echo "  ERROR: android/gradlew no encontrado. ¿Estás en la raíz del repo?"
  exit 1
fi
echo "  Gradle wrapper: OK ✓"

if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "  ADVERTENCIA: ANDROID_HOME no está definido. Si el build falla, define:"
  echo "    export ANDROID_HOME=$HOME/Android/Sdk"
fi

# --- 2. Build de la capa web ------------------------------------------------
echo ""
echo "[2/6] Compilando la capa web (npm run build)…"
npm run build
echo "  Web estática compilada en dist/ ✓"

# --- 3. Sincronizar con Android --------------------------------------------
echo ""
echo "[3/6] Sincronizando con Capacitor Android (npx cap sync android)…"
if ! command -v npx >/dev/null 2>&1; then
  echo "  ERROR: npx no encontrado."
  exit 1
fi
npx cap sync android
echo "  Capacitor sync completado ✓"

# --- 4. Verificar que los assets se copiaron --------------------------------
echo ""
echo "[4/6] Verificando assets en android/app/src/main/assets/www/…"
for f in app.js index.html sw.js launcher.js wallpaper.js conexiones.js mapa_mundo.js; do
  if [ -f "android/app/src/main/assets/www/$f" ]; then
    echo "  OK: $f"
  else
    echo "  FALTANTE: $f"
    exit 1
  fi
done
echo "  Todos los assets presentes ✓"

# --- 5. Build del APK con Gradle --------------------------------------------
echo ""
echo "[5/6] Construyendo el APK con Gradle (puede tardar varios minutos)…"
echo "  Nota: la primera vez compila llama.cpp → libasagi_brain.so (necesita NDK)."
cd android
chmod +x gradlew
./gradlew assembleDebug
cd ..

echo ""
echo "============================================================"
echo "  APK construido con éxito:"
echo "    android/app/build/outputs/apk/debug/app-debug.apk"
echo ""
echo "  Para instalar en el celular/emulador:"
echo "    adb install android/app/build/outputs/apk/debug/app-debug.apk"
echo "============================================================"