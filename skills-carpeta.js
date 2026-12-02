;(function () {
// ASAGI - Skills desde carpeta (el "second brain" de JARVIS): ASAGI lee archivos de
// ~/asagi-skills/*.txt en el celular (vía Termux) y los registra como habilidades. El nombre
// del archivo es la skill; su contenido son los pasos (uno por línea o separados por «;»).
// «sincroniza mis skills» · luego dices el nombre de la skill y ASAGI corre los pasos.
// parsear() es PURO y testeable; importar() usa el puente de Termux.
'use strict';

// Parsea la salida del volcado de la carpeta -> [{nombre, contenido}]. PURO.
function parsear(salida) {
  var out = [], re = /<<<SKILL:([^\n]+)\n([\s\S]*?)\n?>>>END/g, m;
  while ((m = re.exec(String(salida == null ? '' : salida))) !== null) {
    var nombre = m[1].trim(), cont = m[2].trim();
    if (nombre && cont) out.push({ nombre: nombre, contenido: cont });
  }
  return out;
}

function puede(texto) {
  return /^(sincroniza|importa|lee|carga)\s+(mis\s+)?skills(\s+de(\s+la)?\s+carpeta)?$|^skills\s+de(\s+la)?\s+carpeta$|^activa\s+(mis\s+)?skills\s+de\s+carpeta$/i.test(String(texto || '').trim());
}

function _ctrl() { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl; } catch (e) { return null; } }

async function importar(di) {
  var AC = _ctrl();
  if (!AC || !AC.termuxRun) { di('No tengo el puente con Termux en esta versión. Instala el último APK.'); return; }
  var cmd = 'mkdir -p ~/asagi-skills; cd ~/asagi-skills && ' +
    'if ls *.txt >/dev/null 2>&1; then for f in *.txt; do echo "<<<SKILL:${f%.txt}"; cat "$f"; echo; echo ">>>END"; done; else echo __VACIO__; fi';
  var r;
  try { r = await AC.termuxRun({ cmd: cmd, timeoutMs: 30000 }); } catch (e) { di('No pude leer la carpeta: ' + e); return; }
  var out = ((r && r.stdout) || '') + ((r && r.stderr) || '');
  if (/__VACIO__/.test(out) || !out.trim()) {
    di('Tu carpeta de skills está vacía (o no existe). Ya la creé en «~/asagi-skills».\n\nPon ahí archivos .txt: el nombre del archivo es la skill y adentro los pasos (uno por línea). Ej.: un archivo «buenos dias.txt» con:\nclima\nmis pendientes\nnoticias\n\nLuego di «sincroniza mis skills».');
    return;
  }
  var skills = parsear(out);
  if (!skills.length) { di('Encontré la carpeta pero no pude leer skills válidas. Revisa que los .txt tengan contenido.'); return; }
  var H = window.AsagiHabilidades, hechas = [];
  skills.forEach(function (s) {
    try {
      var pasos = H && H.partirPasos ? H.partirPasos(s.contenido) : s.contenido.split(/[;\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (pasos.length && H && H.aprender && H.aprender(s.nombre, pasos).ok) hechas.push(s.nombre);
    } catch (e) {}
  });
  di(hechas.length
    ? '🗂️ Importé ' + hechas.length + ' skill' + (hechas.length > 1 ? 's' : '') + ' de tu carpeta: ' + hechas.join(', ') + '.\nDilas por su nombre y las ejecuto. «mis habilidades» para verlas.'
    : 'Leí la carpeta pero no pude registrar ninguna. Revisa el formato de los .txt.');
}

var API = { parsear: parsear, puede: puede, importar: importar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiSkillsCarpeta = API;

})();
