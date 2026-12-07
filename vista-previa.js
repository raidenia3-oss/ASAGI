;(function () {
// ASAGI - Vista previa de acciones (idea del JARVIS del video: antes de dar algo por hecho,
// te muestra el resultado -correo, tabla, publicación- y tú confirmas o descartas). Sin dependencias.
// escapar/tarjeta/parsear son PUROS y testeables; proponer/resolver guardan lo pendiente.
'use strict';

// PURO: arma la tarjeta de previsualización (TEXTO, va en el chat) de una acción antes de ejecutarla.
// accion: {tipo, titulo, cuerpo?, filas?, destino?}
//   'correo'      -> titulo = asunto, cuerpo = texto, destino = para quién
//   'tabla'       -> filas = [[a,b],[c,d]]
//   'publicacion' -> cuerpo = texto, destino = red
//   'texto'/otro  -> cuerpo
function tarjeta(accion) {
  accion = accion || {};
  var icono = { correo: '📧', tabla: '📊', publicacion: '📣', imagen: '🖼', texto: '📝' }[accion.tipo] || '📝';
  var L = [icono + ' VISTA PREVIA' + (accion.titulo ? ' · ' + accion.titulo : '')];
  if (accion.destino) L.push('Para: ' + accion.destino);
  L.push('──────────');
  if (accion.tipo === 'tabla' && Array.isArray(accion.filas)) {
    var anchos = [];
    accion.filas.forEach(function (fila) { fila.forEach(function (c, j) { anchos[j] = Math.max(anchos[j] || 0, String(c == null ? '' : c).length); }); });
    accion.filas.forEach(function (fila) {
      L.push(fila.map(function (c, j) { return String(c == null ? '' : c).padEnd(anchos[j]); }).join('  '));
    });
  } else {
    L.push(String(accion.cuerpo || ''));
  }
  L.push('──────────');
  L.push('Responde «confirmo» para hacerlo, o «descarta».');
  return L.join('\n');
}

// PURO: ¿el usuario está respondiendo a una vista previa? -> 'confirmo' | 'descarta' | null
function parsear(texto) {
  var n = String(texto == null ? '' : texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (/^(confirmo|confirmar|si,? *(hazlo|dale|env[ií]alo|publicalo)|dale|hazlo|aprobado|ok hazlo)$/.test(n)) return 'confirmo';
  if (/^(descarta|descartar|no|cancela|mejor no|olvidalo|bor+alo)$/.test(n)) return 'descarta';
  return null;
}

// ---- Pendiente (impuro) ----
var _pend = null;   // { accion, hacer }  (hacer = función async que ejecuta de verdad)
function pendiente() { return _pend; }

// Propone una acción: muestra la tarjeta y guarda qué hacer si confirma. di = responder (puede usar HTML con _asagiImg/_asagiHtml).
function proponer(accion, hacer, di) {
  _pend = { accion: accion, hacer: hacer };
  if (typeof window !== 'undefined') window._asagiMono = (window._asagiMono || 0) + 1;
  di(tarjeta(accion));
}

// Resuelve la respuesta del usuario. -> true si tomó el turno.
async function resolver(texto, di) {
  if (!_pend) return false;
  var q = parsear(texto);
  if (q === 'confirmo') {
    var p = _pend; _pend = null;
    try { var r = await p.hacer(); di('✅ Hecho' + (r && r.msg ? ': ' + r.msg : '.')); }
    catch (e) { di('No pude completarlo: ' + ((e && e.message) || e)); }
    return true;
  }
  if (q === 'descarta') { _pend = null; di('Descartado, no hice nada. 👍'); return true; }
  return false;
}

var API = { tarjeta: tarjeta, parsear: parsear, pendiente: pendiente, proponer: proponer, resolver: resolver };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiVistaPrevia = API;

})();
