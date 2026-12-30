// AURA - Voice ID: que AURA solo obedezca comandos de voz que empiecen con la frase de Daniel
// (idea de Open Ultron). Candado por frase-clave hablada: filtra la TV, otras personas o ruido.
// Honesto: es un candado por frase, no biometría de voz (eso necesitaría un modelo). Pure, con
// paridad en aria/voz_id.py.
;(function () {
  'use strict';
  var CLAVE_FRASE = 'asagi-voz-frase', CLAVE_ON = 'asagi-voz-id';
  var FRASE_DEF = 'aura';

  function _norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim();
  }

  function frase() {
    try { return _norm(localStorage.getItem(CLAVE_FRASE) || '') || FRASE_DEF; } catch (e) { return FRASE_DEF; }
  }
  function activo() {
    try { return localStorage.getItem(CLAVE_ON) === '1'; } catch (e) { return false; }
  }
  function configurar(f) { try { localStorage.setItem(CLAVE_FRASE, _norm(f)); } catch (e) {} }
  function encender(v) { try { localStorage.setItem(CLAVE_ON, v ? '1' : '0'); } catch (e) {} }

  // ¿El texto reconocido viene con la frase de Daniel? (al inicio o como primera palabra).
  function autorizado(texto, f) {
    var n = _norm(texto), fr = _norm(f || frase());
    if (!fr) return true;
    return n === fr || n.indexOf(fr + ' ') === 0 || n.indexOf(fr) === 0;
  }

  // Quita la frase-clave del inicio y devuelve solo el comando.
  function limpiar(texto, f) {
    var fr = _norm(f || frase());
    var n = _norm(texto);
    if (fr && n.indexOf(fr) === 0) {
      // recorta respetando el texto original lo más posible
      var i = _norm(texto).indexOf(fr) + fr.length;
      return String(texto).trim().replace(new RegExp('^\\s*' + fr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/^[\s,:-]+/, '').trim() || String(texto).trim();
    }
    return String(texto).trim();
  }

  var API = { frase: frase, activo: activo, configurar: configurar, encender: encender, autorizado: autorizado, limpiar: limpiar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiVozID = API;
})();
