/* config-enlace.js — se GENERA en el build del APK desde GitHub Secrets
 * (ENLACE_TOKEN / ENLACE_GIST / ENLACE_CLAVE) por .github/workflows/build-apk.yml.
 * Por defecto va VACÍO: nunca hay claves en el repo (regla: claves solo como Secrets).
 * Cuando el build lo rellena, ASAGI define window.ASAGI_ENLACE y se auto-vincula con ARIA. */
;(function () {
  'use strict';
  // vacío a propósito: sin Secrets, no hay auto-vínculo (el enlace queda como estaba).
})();
