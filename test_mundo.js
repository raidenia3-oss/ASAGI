// Pruebas del espejo Mundo de ASAGI (mundo.js): helpers PUROS, sin Android ni DOM.
// Correr: node test_mundo.js
const assert = require('assert');
const MM = require('./mapa_mundo.js');
const M = require('./mundo.js');

let n = 0;
function ok(nombre, cond) { n++; assert.ok(cond, nombre); console.log('  OK  ' + nombre); }

// Casas del mundo compartido con ARIA
ok('ARIA_CASA es (0,0)', M.ARIA_CASA[0] === 0 && M.ARIA_CASA[1] === 0);
ok('ASAGI_CASA es (8,-5)', M.ASAGI_CASA[0] === 8 && M.ASAGI_CASA[1] === -5);
ok('semilla aura2026', M.SEMILLA === 'aura2026');

// celdas deterministas con el mismo MapaMundo (mismo mundo que en la PC)
const a = M.celdas(8, -5, 3, 'aura2026', MM);
const b = M.celdas(8, -5, 3, 'aura2026', MM);
ok('celdas deterministas', JSON.stringify(a) === JSON.stringify(b));
ok('celdas cantidad (2r+1)^2', a.length === 49);
ok('celda casa ASAGI coincide con biomaEn', a.some(c => c[0] === 8 && c[1] === -5 && c[2] === MM.biomaEn(8, -5, 'aura2026')));

// colorBioma estable y dentro de la paleta
ok('colorBioma estable', M.colorBioma('Swamp', MM.biomas) === M.colorBioma('Swamp', MM.biomas));
ok('colorBioma en paleta', M.PALETA.includes(M.colorBioma('Swamp', MM.biomas)));
ok('colorBioma fallback sin lista', M.PALETA.includes(M.colorBioma('Swamp', null)));

// leyenda con ambas casas, centro y enlace
const l1 = M.leyenda({ cx: 8, cy: -5, bioma: 'Swamp', recibidos: 3 });
ok('leyenda nombra ASAGI', l1.includes('ASAGI aqui'));
ok('leyenda nombra ARIA', l1.includes('ARIA aqui'));
ok('leyenda centro', l1.includes('X 8') && l1.includes('Y -5'));
ok('leyenda enlace', l1.includes('3 recibido'));
const l2 = M.leyenda({ cx: 0, cy: 0, bioma: null, recibidos: null });
ok('leyenda sin enlace no inventa', !l2.includes('recibido') && l2.includes('s/d'));

console.log('\n' + n + '/' + n + ' pruebas pasaron');
