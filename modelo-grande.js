;(function () {
// ASAGI - Modelo grande opcional (1.5B): mejor cerebro offline cuando hay espacio. Lo baja por
// Termux a ~/asagi-3b.gguf, que el detector de cerebro ya reconoce como "modelo grande (3B/1.5B)".
// Pesa ~1 GB, así que primero revisa espacio. parsear/espacioOk son PUROS.
'use strict';

var URL_GRANDE = 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf';
var URL_3B = 'https://huggingface.co/mradermacher/Qwen2.5-3B-Instruct-abliterated-GGUF/resolve/main/Qwen2.5-3B-Instruct-abliterated.Q4_K_M.gguf';
var MB_NECESARIOS = 1200;   // 1.5B: ~1 GB + margen
var MB_3B = 2300;           // 3B Q4: ~1.9 GB + margen

// PURO: datos de cada modelo opcional.
function infoDe(cual) {
  return cual === '3b'
    ? { url: URL_3B, mb: MB_3B, nombre: '3B abliterado (~1.9 GB)', aviso: '⚠️ El 3B es pesado para 4 GB de RAM: va más lento y a veces no entra. Si se cierra, usa «reintenta el modelo» o quédate con el 1.5B.' }
    : { url: URL_GRANDE, mb: MB_NECESARIOS, nombre: '1.5B (~1 GB)', aviso: '' };
}

// Gatea por red: no bajar ~1-2 GB con datos móviles. -> true si se puede (WiFi o desconocido).
function enWifi() {
  try { var c = navigator.connection; if (c && (c.type === 'cellular' || c.saveData)) return false; } catch (e) {}
  return true;
}

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').trim(); }

// PURO: ¿piden el modelo grande?
function parsear(texto) {
  var n = _norm(texto);
  if (/^(modelo 3b|modelo extra grande|cerebro 3b|modelo mas grande|usa(r)? el modelo 3b)$/.test(n)) return { accion: 'bajar', cual: '3b' };
  if (/^(usa(r)? el modelo grande|descarga(r)? el modelo grande|modelo grande|modelo 1\.?5b|quiero (un )?mejor cerebro|mejora tu cerebro|cerebro grande)$/.test(n)) return { accion: 'bajar', cual: '1.5b' };
  return null;
}

// PURO: de la salida de `df -m ~` saca los MB libres (col "Available"). -> número o null.
function mbLibres(salidaDf) {
  var lineas = String(salidaDf || '').trim().split('\n'); if (lineas.length < 2) return null;
  var cols = lineas[lineas.length - 1].trim().split(/\s+/);
  for (var i = 0; i < cols.length; i++) { if (/^\d+$/.test(cols[i]) && i >= 3) return parseInt(cols[3], 10); }
  var n = parseInt(cols[3], 10); return isNaN(n) ? null : n;
}
function espacioOk(mb, min) { return typeof mb === 'number' && mb >= (min || MB_NECESARIOS); }

// Descarga el modelo grande por Termux (impuro). di = responder.
async function bajar(di, opt) {
  var info = infoDe(opt && opt.cual);
  // Solo WiFi: bajar 1-2 GB con datos móviles le costaría a Daniel. (Si no sé la red, dejo pasar.)
  if (!enWifi()) { di('📶 Conéctate a WiFi para bajar el modelo ' + info.nombre + ' (pesa mucho para datos móviles) y vuelve a pedírmelo.'); return; }
  var AC = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
  if (!AC || !AC.termuxRun) { di('🧠 Para el modelo ' + info.nombre + ' necesito Termux instalado. Con el modelo normal ya funciono.'); return; }
  di('🧠 Reviso espacio para el modelo ' + info.nombre + '…');
  var libres = null;
  try { var r = await AC.termuxRun({ cmd: 'df -m ~ | tail -1', timeoutMs: 20000 }); libres = mbLibres(r && r.stdout); } catch (e) {}
  if (libres !== null && !espacioOk(libres, info.mb)) { di('🧠 No hay espacio suficiente: te quedan ~' + libres + ' MB y el modelo ' + info.nombre + ' necesita ~' + info.mb + ' MB. Libera espacio y vuelve a pedírmelo.'); return; }
  di('⬇️ Bajando el modelo ' + info.nombre + ' en segundo plano (solo WiFi). Cuando termine lo uso solo; sigue usando ASAGI con el modelo normal mientras tanto.' + (info.aviso ? ('\n\n' + info.aviso) : ''));
  try {
    // -C - reanuda si se corta; queda en ~/asagi-3b.gguf (el detector lo toma como "modelo grande").
    AC.termuxRun({ cmd: 'curl -L --retry 5 --retry-delay 5 -C - -o ~/asagi-3b.gguf "' + info.url + '" && echo ASAGI_OK', timeoutMs: 3600000 })
      .then(function (r) { if (r && /ASAGI_OK/.test(r.stdout || '')) { try { if (window._asagiAviso) window._asagiAviso('Modelo grande listo: ASAGI piensa mejor sin internet', false, '🧠'); } catch (e) {} } })
      .catch(function () {});
  } catch (e) { di('🧠 No pude arrancar la descarga del modelo grande.'); }
}

var API = { parsear: parsear, mbLibres: mbLibres, espacioOk: espacioOk, bajar: bajar, infoDe: infoDe, enWifi: enWifi, URL_GRANDE: URL_GRANDE, URL_3B: URL_3B };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiModeloGrande = API;

})();
