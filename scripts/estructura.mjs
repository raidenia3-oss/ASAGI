// Linter de estructura de ASAGI — Fase 1 del plan de reestructuración (1-ene-2027).
// Evita los bugs que CLAUDE.md advierte: un módulo JS nuevo debe registrarse en
// index.html y en el APP_SHELL de sw.js. Además vigila los "god-files" (archivos
// enormes) para ir partiéndolos. PURO: solo lee archivos, no ejecuta la app.
// Se corre solo dentro de scripts/pruebas.mjs (y por tanto en CI antes del APK).
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// Módulos JS de raíz que NO tienen que estar en index.html/sw.js:
//  - sw.js: es el propio service worker.
//  - test_*.js: pruebas, se corren con node directamente.
//  - ads.js / asagi-browser.js: features hechas pero NO cableadas en la app web
//    (deuda conocida; Daniel decide si se cablean o se archivan). Documentadas aquí
//    para que el check quede verde sin ocultarlas: salen como AVISO, no como error.
const EXCEPCIONES = new Set(['sw.js']);
const PENDIENTES = new Set(['ads.js', 'asagi-browser.js']);   // deuda: decidir cablear/archivar
const esPrueba = (f) => /^test[_-]|[._-]test\.js$|^pruebas/.test(f);

const UMBRAL_JS = 150 * 1024;   // god-file JS
const UMBRAL_PY = 150 * 1024;   // god-file Python

export function revisarEstructura(raiz = RAIZ) {
  const errores = [];
  const avisos = [];
  const sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
  const idx = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');

  const js = fs.readdirSync(raiz).filter((f) => f.endsWith('.js'));
  for (const f of js) {
    if (EXCEPCIONES.has(f) || esPrueba(f)) continue;
    if (PENDIENTES.has(f)) { avisos.push(`pendiente de cablear o archivar: ${f}`); continue; }
    const enSw = sw.includes(`'./${f}'`) || sw.includes(`"./${f}"`) || sw.includes(`/${f}`);
    const enIdx = idx.includes(`src="${f}"`) || idx.includes(`src='${f}'`) || idx.includes(`/${f}"`);
    if (!enSw) errores.push(`${f} no está en el APP_SHELL de sw.js`);
    if (!enIdx) errores.push(`${f} no está en index.html`);
  }

  // God-files (aviso, no error): los vamos partiendo por fases.
  for (const f of js) {
    try { if (fs.statSync(path.join(raiz, f)).size > UMBRAL_JS) avisos.push(`god-file JS: ${f} (${Math.round(fs.statSync(path.join(raiz, f)).size / 1024)}K) — partir`); } catch {}
  }
  const ariaDir = path.join(raiz, 'aria');
  if (fs.existsSync(ariaDir)) {
    for (const f of fs.readdirSync(ariaDir).filter((x) => x.endsWith('.py'))) {
      try { if (fs.statSync(path.join(ariaDir, f)).size > UMBRAL_PY) avisos.push(`god-file Py: aria/${f} (${Math.round(fs.statSync(path.join(ariaDir, f)).size / 1024)}K) — partir`); } catch {}
    }
  }
  return { errores, avisos };
}

// Ejecutable directo: `node scripts/estructura.mjs`
if (import.meta.url === `file://${process.argv[1]}`) {
  const { errores, avisos } = revisarEstructura();
  for (const a of avisos) console.log('  · ' + a);
  if (errores.length) { for (const e of errores) console.log('  ✗ ' + e); process.exit(1); }
  console.log(`✓ estructura OK (${avisos.length} avisos de deuda)`);
}
