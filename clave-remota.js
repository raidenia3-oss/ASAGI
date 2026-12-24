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

// PURO: decide a dónde va una clave recibida. "internlm: sk-…" / "groq: …" -> clave extra;
// "gemini: AIza…" o una clave suelta -> key de Gemini. -> {tipo:'extra'|'gemini', valor}
var PROVS = ['groq', 'openrouter', 'cerebras', 'mistral', 'atria', 'github', 'internlm'];
function rutaClave(clave) {
  var s = String(clave || '').trim();
  var m = s.match(/^([a-z_]+)\s*:\s*(.+)$/i);
  if (m) {
    var prov = m[1].toLowerCase();
    if (prov === 'gemini') return { tipo: 'gemini', valor: m[2].trim() };
    if (PROVS.indexOf(prov) >= 0) return { tipo: 'extra', valor: prov + ': ' + m[2].trim() };
  }
  return { tipo: 'gemini', valor: s };
}

function revisar() {
  var n = nuevaClaveIA(_recibidos(), _vistos);
  if (n) {
    _vistos[n.id] = 1;
    try {
      var r = rutaClave(n.clave);
      if (r.tipo === 'extra' && window._asagiGuardarClaveExtra) window._asagiGuardarClaveExtra(r.valor);
      else if (window._asagiGuardarKeyGemini) window._asagiGuardarKeyGemini(r.valor);
    } catch (e) {}
  }
}

if (typeof window !== 'undefined') {
  window.AsagiClaveRemota = { nuevaClaveIA: nuevaClaveIA, revisar: revisar, rutaClave: rutaClave };
  setTimeout(revisar, 8000);
  setInterval(revisar, 60000);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { nuevaClaveIA: nuevaClaveIA, rutaClave: rutaClave };
})();
