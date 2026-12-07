import { cpSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';

const files = readdirSync('.')
  .filter(f => f.endsWith('.js') || f.endsWith('.html') || f.endsWith('.css') || f.endsWith('.webmanifest'))
  .filter(f => !f.startsWith('.'))
  .sort();

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });

for (const file of files) {
  cpSync(file, `dist/${file}`);
}
if (existsSync('assets')) cpSync('assets', 'dist/assets', { recursive: true });
if (existsSync('personajes')) cpSync('personajes', 'dist/personajes', { recursive: true });

console.log('Web estática compilada en dist/');
console.log('Archivos:', files.length);
