#!/usr/bin/env node
// Piloto en la nube: el "latido" que mantiene el trabajo de ASAGI/ARIA avanzando cuando la
// PC de Daniel está apagada. Un solo comando, sin dependencias nuevas. Lo corre el cron de
// GitHub Actions (.github/workflows/piloto-nube.yml), pero funciona en cualquier lado.
//
// Hace:
//  1) Mantenimiento de nube: pruebas.mjs + build-web.mjs + aria_manifest.py.
//  2) Lee la cola (_para_kilo/COLA) y la clasifica por etiqueta (nube/pc/android/gpu/daniel).
//  3) Escribe una entrada en la bitácora docs/PILOTO-NUBE.md.
// Sale con código !=0 si las pruebas fallan (para que el workflow NO suba nada roto).

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = join(RAIZ, 'docs', 'PILOTO-NUBE.md');
const COLA = join(RAIZ, '_para_kilo', 'COLA');
const MARCA = '<!-- BITACORA';

function correr(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: RAIZ, encoding: 'utf8' });
  const salida = ((r.stdout || '') + (r.stderr || '')).trim();
  return { ok: r.status === 0, salida, status: r.status == null ? -1 : r.status };
}

function ultimaLinea(txt) {
  const l = String(txt || '').trim().split('\n').filter(Boolean);
  return l.length ? l[l.length - 1] : '';
}

// --- 1) Mantenimiento de nube ---
const pruebas = correr('node', ['scripts/pruebas.mjs']);
const build = correr('node', ['scripts/build-web.mjs']);
const manifest = correr('python3', ['scripts/aria_manifest.py']);

// --- 2) Clasificar la cola ---
const TAGS = ['nube', 'pc', 'android', 'gpu', 'daniel'];
const conteo = { nube: [], pc: [], android: [], gpu: [], daniel: [], sin: [] };
if (existsSync(COLA)) {
  for (const f of readdirSync(COLA).filter(n => n.endsWith('.md'))) {
    let tag = 'sin';
    try {
      const cab = readFileSync(join(COLA, f), 'utf8').slice(0, 400);
      const m = cab.match(/<!--\s*piloto:\s*([a-z]+)\s*-->/i);
      if (m && TAGS.includes(m[1].toLowerCase())) tag = m[1].toLowerCase();
    } catch (_) {}
    conteo[tag].push(f);
  }
}
// 'sin etiqueta' se trata como pc (prudencia): no lo toca el piloto.
const paraNube = conteo.nube;
const paraKilo = [...conteo.pc, ...conteo.android, ...conteo.gpu, ...conteo.sin];

// --- 3) Bitácora ---
function ahora() {
  const d = new Date();
  const utc = d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const lima = new Date(d.getTime() - 5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') + ' Lima';
  return utc + ' (' + lima + ')';
}
const sha = (correr('git', ['rev-parse', '--short', 'HEAD']).salida || '?').trim();
const ok = pruebas.ok && build.ok && manifest.ok;
const entrada = [
  '',
  '### ' + ahora() + ' · ' + (ok ? '✅ sano' : '⚠️ revisar') + ' · ' + sha,
  '- Pruebas: ' + (pruebas.ok ? 'OK' : 'FALLAN') + ' — ' + ultimaLinea(pruebas.salida),
  '- Web: ' + (build.ok ? ultimaLinea(build.salida) : 'FALLÓ build-web'),
  '- Manifest ARIA: ' + (manifest.ok ? 'OK' : 'FALLÓ'),
  '- Cola → nube: ' + paraNube.length + ' · para Kilo (pc/android/gpu): ' + paraKilo.length,
  paraNube.length ? '  - Para el piloto: ' + paraNube.join(', ') : '  - Para el piloto: (ninguna)',
].join('\n');

if (existsSync(DOC)) {
  const doc = readFileSync(DOC, 'utf8');
  const i = doc.indexOf(MARCA);
  if (i >= 0) {
    const fin = doc.indexOf('-->', i);
    const corte = fin >= 0 ? fin + 3 : doc.indexOf('\n', i);
    // Mantén solo las últimas 20 entradas (no crece sin fin).
    const previas = doc.slice(corte).split(/\n(?=### )/).filter(s => s.trim());
    const nuevas = [entrada.replace(/^\n/, ''), ...previas].slice(0, 20);
    writeFileSync(DOC, doc.slice(0, corte) + '\n\n' + nuevas.join('\n\n') + '\n');
  }
}

// --- Resumen por consola / Actions ---
console.log('Piloto en la nube — ' + ahora());
console.log('  pruebas: ' + (pruebas.ok ? 'OK' : 'FALLAN') + ' | web: ' + (build.ok ? 'OK' : 'FALLA') + ' | manifest: ' + (manifest.ok ? 'OK' : 'FALLA'));
console.log('  cola nube: ' + paraNube.length + ' | para Kilo: ' + paraKilo.length);
if (paraNube.length) console.log('  tareas de nube: ' + paraNube.join(', '));

// Salida para GitHub Actions (si corre ahí).
if (process.env.GITHUB_OUTPUT) {
  try {
    writeFileSync(process.env.GITHUB_OUTPUT,
      'sano=' + (ok ? 'si' : 'no') + '\n' +
      'tareas_nube=' + paraNube.length + '\n' +
      'primera_nube=' + (paraNube[0] || '') + '\n', { flag: 'a' });
  } catch (_) {}
}

process.exit(pruebas.ok ? 0 : 1);
