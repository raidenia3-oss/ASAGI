// Genera docs/MAPA-DEL-PROYECTO.md: una línea por archivo (su comentario inicial + nº de líneas).
// Antes se hacía a mano y quedaba viejo; esto lo rehace completo con un comando:
//   node scripts/mapa-proyecto.mjs
// ASAGI toma la lista REAL de módulos que se publican (build-web.mjs); ARIA escanea aria/**.py;
// la sección «Nativo» (Java, curada a mano) se conserva tal cual del mapa anterior.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = new URL('..', import.meta.url).pathname;

function lee(p) { try { return readFileSync(join(RAIZ, p), 'utf8'); } catch { return null; } }
function nLineas(s) { const a = s.split('\n'); if (a.length && a[a.length - 1] === '') a.pop(); return a.length; }

// Primer comentario con texto de un archivo JS.
function descJS(src) {
  for (const linRaw of src.split('\n')) {
    const lin = linRaw.trim();
    let m = lin.match(/^\/\/\s?(.+)$/) || lin.match(/^\/\*+\s?(.+?)(?:\*\/)?\s*$/) || lin.match(/^\*\s?(.+?)(?:\*\/)?\s*$/);
    if (m) { const t = m[1].trim(); if (t && !/^use strict/i.test(t) && t !== '*/') return t; }
  }
  return '';
}

// Primera línea del docstring (""" … """) o primer comentario # con texto, de un archivo Python.
function descPY(src) {
  const lineas = src.split('\n');
  for (let i = 0; i < lineas.length; i++) {
    const lin = lineas[i].trim();
    const md = lin.match(/^(?:r|u)?"""\s?(.*)$/);
    if (md) {
      let t = md[1].replace(/"""\s*$/, '').trim();
      if (t) return t;
      for (let j = i + 1; j < lineas.length; j++) { const n = lineas[j].replace(/"""\s*$/, '').trim(); if (n) return n; }
      return '';
    }
    const mc = lin.match(/^#\s?(.+)$/);
    if (mc) { const t = mc[1].trim(); if (t && !/coding[:=]|!\/|-\*-/.test(t)) return t; }
  }
  return '';
}

function fila(nombre, src, desc) { return `| \`${nombre}\` | ${nLineas(src)} | ${desc.replace(/\|/g, '/')} |`; }

// --- ASAGI: lista real de módulos .js publicados (de build-web.mjs) ---
const bw = lee('scripts/build-web.mjs') || '';
const bloque = (bw.match(/const files = \[([\s\S]*?)\];/) || [, ''])[1];
const jsFiles = [...bloque.matchAll(/'([^']+\.js)'/g)].map((m) => m[1]).filter((f, i, a) => a.indexOf(f) === i);

const filasAsagi = [];
for (const f of jsFiles) { const s = lee(f); if (s != null) filasAsagi.push(fila(f, s, descJS(s))); }

// --- ARIA: escaneo recursivo de aria/**.py ---
function pys(dir, base) {
  const out = [];
  for (const e of readdirSync(join(RAIZ, dir)).sort()) {
    if (e === '__pycache__' || e.startsWith('.')) continue;
    const rel = `${dir}/${e}`;
    const st = statSync(join(RAIZ, rel));
    if (st.isDirectory()) out.push(...pys(rel, base));
    else if (e.endsWith('.py')) out.push(rel);
  }
  return out;
}
const filasAria = [];
for (const f of pys('aria').sort()) { const s = lee(f); if (s != null) filasAria.push(fila(f, s, descPY(s))); }

// --- Nativo (Java): se conserva la sección curada del mapa anterior ---
const previo = lee('docs/MAPA-DEL-PROYECTO.md') || '';
const nativo = (previo.match(/(\*\*Nativo[\s\S]*)$/) || [, ''])[1].trim();

const hoy = new Date().toISOString().slice(0, 10);
const md = [
  `# Mapa del proyecto (generado el ${hoy})`, '',
  'Una línea por archivo, tomada de su comentario inicial. Regenerar con `node scripts/mapa-proyecto.mjs`.', '',
  '**ASAGI (raíz)**', '', '| Archivo | Líneas | Qué hace |', '|---|---|---|', ...filasAsagi, '',
  '**ARIA (`aria/`)**', '', '| Archivo | Líneas | Qué hace |', '|---|---|---|', ...filasAria, '',
  nativo, ''
].join('\n');

writeFileSync(join(RAIZ, 'docs/MAPA-DEL-PROYECTO.md'), md);
console.log(`Mapa regenerado: ${filasAsagi.length} JS (ASAGI) + ${filasAria.length} PY (ARIA) + Nativo conservado.`);
