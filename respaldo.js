;(function () {
// ASAGI - Respaldo: junta TODO lo que ASAGI guarda en este celular (memoria, pendientes, notas,
// flujos, compras, gastos, config, mundo, uso, tutor…) en un solo texto para guardar/compartir, y
// lo restaura. Local, sin cuentas ni nube. clavesASAGI/exportar/json/importar/parsear son PUROS.
'use strict';

function _store(s) { if (s) return s; try { return window.localStorage; } catch (e) { return null; } }
// Claves extra que no empiezan por "asagi" pero son datos de ASAGI.
var EXTRA = ['mundo-asagi-v2', 'mundo-asagi-v1'];

// PURO: lista las claves de datos de ASAGI en un store.
function clavesASAGI(store) {
  var st = _store(store); if (!st) return [];
  var out = [];
  try {
    for (var i = 0; i < st.length; i++) { var k = st.key(i); if (k && (/^asagi/i.test(k) || EXTRA.indexOf(k) >= 0)) out.push(k); }
  } catch (e) {}
  return out.sort();
}

// PURO: arma el objeto de respaldo.
function exportar(store) {
  var st = _store(store), datos = {};
  clavesASAGI(st).forEach(function (k) { try { datos[k] = st.getItem(k); } catch (e) {} });
  return { app: 'ASAGI', version: 1, fecha: new Date().toISOString(), datos: datos };
}
function json(store) { return JSON.stringify(exportar(store)); }

// PURO: restaura un respaldo en el store. -> {ok, n, error?}
function importar(texto, store) {
  var st = _store(store), obj;
  try { obj = JSON.parse(texto); } catch (e) { return { ok: false, n: 0, error: 'no es un respaldo válido (no es JSON)' }; }
  if (!obj || obj.app !== 'ASAGI' || !obj.datos || typeof obj.datos !== 'object') return { ok: false, n: 0, error: 'ese texto no es un respaldo de ASAGI' };
  var n = 0;
  for (var k in obj.datos) { if (Object.prototype.hasOwnProperty.call(obj.datos, k)) { try { st.setItem(k, obj.datos[k]); n++; } catch (e) {} } }
  return { ok: true, n: n, fecha: obj.fecha || '' };
}

// PURO: ruteo. -> {accion:'exportar'} | {accion:'importar', texto} | null
function parsear(texto) {
  var raw = String(texto == null ? '' : texto).trim(), n = raw.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(), m;
  if (/^(respaldo|haz(me)? (un )?respaldo|copia de seguridad|haz(me)? (una )?copia de seguridad|exporta(r)? mis datos|respalda mis datos|backup)$/.test(n)) return { accion: 'exportar' };
  if ((m = raw.match(/^(?:restaura(?:r)?|importa(?:r)?)(?: mis datos)?:?\s*(\{[\s\S]+\})\s*$/i))) return { accion: 'importar', texto: m[1] };
  if (/^(restaura(r)? mis datos|importar respaldo|restaurar respaldo)$/.test(n)) return { accion: 'pide' };
  return null;
}

// Guarda/comparte el respaldo (impuro): intenta compartir nativo o descargar; siempre muestra el texto.
async function entregar(di) {
  var txt = json(), nombre = 'asagi-respaldo-' + new Date().toISOString().slice(0, 10) + '.json';
  var compartido = false;
  try {
    var AC = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
    if (AC && AC.termuxRun) {
      var ruta = '~/storage/shared/Download/' + nombre;
      await AC.termuxRun({ cmd: 'mkdir -p ~/storage/shared/Download 2>/dev/null; cat > "' + ruta + '" <<\'ASAGIEOF\'\n' + txt + '\nASAGIEOF', timeoutMs: 20000 });
      compartido = true; di('💾 Respaldo guardado en Descargas: ' + nombre + ' (' + clavesASAGI().length + ' cosas). Guárdalo en un lugar seguro.');
    }
  } catch (e) {}
  if (!compartido) {
    try { if (navigator.share) { await navigator.share({ title: nombre, text: txt }); compartido = true; } } catch (e) {}
  }
  if (!compartido) {
    try {
      var blob = new Blob([txt], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      compartido = true;
    } catch (e) {}
  }
  if (typeof window !== 'undefined') window._asagiMono = (window._asagiMono || 0) + 1;
  di('💾 Tu respaldo (' + clavesASAGI().length + ' cosas). Cópialo y guárdalo; para volver, escribe «restaura:» y pégalo:\n\n' + txt.slice(0, 4000) + (txt.length > 4000 ? '\n…(cortado en pantalla, el archivo guardado está completo)' : ''));
}

var API = { clavesASAGI: clavesASAGI, exportar: exportar, json: json, importar: importar, parsear: parsear, entregar: entregar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiRespaldo = API;

})();
