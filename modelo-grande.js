;(function () {
// ASAGI - Modelo grande opcional (1.5B): mejor cerebro offline cuando hay espacio. Lo baja por
// Termux a ~/asagi-3b.gguf, que el detector de cerebro ya reconoce como "modelo grande (3B/1.5B)".
// Pesa ~1 GB, así que primero revisa espacio. parsear/espacioOk son PUROS.
'use strict';

var URL_GRANDE = 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf';
var MB_NECESARIOS = 1200;   // ~1 GB + margen

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').trim(); }

// PURO: ¿piden el modelo grande?
function parsear(texto) {
  var n = _norm(texto);
  if (/^(usa(r)? el modelo grande|descarga(r)? el modelo grande|modelo grande|modelo 1\.?5b|quiero (un )?mejor cerebro|mejora tu cerebro|cerebro grande)$/.test(n)) return { accion: 'bajar' };
  return null;
}

// PURO: de la salida de `df -m ~` saca los MB libres (col "Available"). -> número o null.
function mbLibres(salidaDf) {
  var lineas = String(salidaDf || '').trim().split('\n'); if (lineas.length < 2) return null;
  var cols = lineas[lineas.length - 1].trim().split(/\s+/);
  for (var i = 0; i < cols.length; i++) { if (/^\d+$/.test(cols[i]) && i >= 3) return parseInt(cols[3], 10); }
  var n = parseInt(cols[3], 10); return isNaN(n) ? null : n;
}
function espacioOk(mb) { return typeof mb === 'number' && mb >= MB_NECESARIOS; }

// Descarga el modelo grande por Termux (impuro). di = responder.
async function bajar(di) {
  var AC = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
  if (!AC || !AC.termuxRun) { di('🧠 Para el modelo grande necesito Termux instalado. Con el modelo normal ya funciono.'); return; }
  di('🧠 Reviso espacio para el modelo grande (~1 GB)…');
  var libres = null;
  try { var r = await AC.termuxRun({ cmd: 'df -m ~ | tail -1', timeoutMs: 20000 }); libres = mbLibres(r && r.stdout); } catch (e) {}
  if (libres !== null && !espacioOk(libres)) { di('🧠 No hay espacio suficiente: te quedan ~' + libres + ' MB y el modelo grande necesita ~1200 MB. Libera espacio y vuelve a pedírmelo.'); return; }
  di('⬇️ Bajando el modelo grande (1.5B, ~1 GB) en segundo plano. Puede tardar; cuando termine lo uso solo. Sigue usando ASAGI con el modelo normal mientras tanto.');
  try {
    // -C - reanuda si se corta; queda en ~/asagi-3b.gguf (el detector lo toma como "modelo grande").
    AC.termuxRun({ cmd: 'curl -L --retry 5 --retry-delay 5 -C - -o ~/asagi-3b.gguf "' + URL_GRANDE + '" && echo ASAGI_OK', timeoutMs: 3600000 })
      .then(function (r) { if (r && /ASAGI_OK/.test(r.stdout || '')) { try { if (window._asagiAviso) window._asagiAviso('Modelo grande listo: ASAGI piensa mejor sin internet', false, '🧠'); } catch (e) {} } })
      .catch(function () {});
  } catch (e) { di('🧠 No pude arrancar la descarga del modelo grande.'); }
}

var API = { parsear: parsear, mbLibres: mbLibres, espacioOk: espacioOk, bajar: bajar, URL_GRANDE: URL_GRANDE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiModeloGrande = API;

})();
