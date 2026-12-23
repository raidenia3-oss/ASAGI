;(function () {
// ASAGI - Recibe la clave de IA que ARIA manda por el enlace cifrado (tipo "clave_ia") y la guarda,
// así el cerebro nube queda siempre disponible sin gastar espacio en el cel y sin que Daniel pegue nada.
// nuevaClaveIA es PURO y testeable. revisar() aplica la más nueva no vista.
'use strict';

// PURO: de una lista de recibidos del enlace, devuelve la clave_ia más nueva aún no vista. -> {id,clave}|null
function nuevaClaveIA(recibidos, vistos) {
  recibidos = recibidos || []; vistos = vistos || {};
  for (var i = recibidos.length - 1; i >= 0; i--) {
    var it = recibidos[i];
    if (it && it.tipo === 'clave_ia' && it.cuerpo && !vistos[it.id]) {
      return { id: it.id, clave: String(it.cuerpo).trim() };
    }
  }
  return null;
}

var _vistos = {};
function _recibidos() {
  try {
    var fuentes = [window.AsagiEnlace, window._asagiLan, window.AsagiEnlaceLan];
    for (var i = 0; i < fuentes.length; i++) {
      var f = fuentes[i];
      if (f && typeof f.recibidos === 'function') {
        var r = f.recibidos();
        if (r && r.length) return r;
      }
    }
  } catch (e) {}
  return [];
}

function revisar() {
  var n = nuevaClaveIA(_recibidos(), _vistos);
  if (n) {
    _vistos[n.id] = 1;
    try { if (window._asagiGuardarKeyGemini) window._asagiGuardarKeyGemini(n.clave); } catch (e) {}
  }
}

if (typeof window !== 'undefined') {
  window.AsagiClaveRemota = { nuevaClaveIA: nuevaClaveIA, revisar: revisar };
  setTimeout(revisar, 8000);
  setInterval(revisar, 60000);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { nuevaClaveIA: nuevaClaveIA };
})();
