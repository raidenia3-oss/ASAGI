;(function () {
// ASAGI - "Hey ASAGI": modo escucha opcional. Usa el reconocimiento de voz del navegador (el mismo
// del dictado) para oír la palabra clave y actuar sin que toques nada. Es opcional (gasta batería):
// se prende con «activa la escucha» y se apaga con «deja de escuchar». Sin dependencias nuevas.
// detectaWake/quitarWake/parsear son PUROS y testeables.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

// PURO: ¿el texto trae la palabra clave?
function detectaWake(texto) { return /\b(?:hey |oye |ok |hola )?asagi\b/.test(_norm(texto)); }

// PURO: quita la palabra clave y devuelve lo que sigue (el comando). '' si no hay nada después.
function quitarWake(texto) {
  var n = _norm(texto);
  var m = n.match(/\b(?:hey |oye |ok |hola )?asagi\b[\s,:-]*(.*)$/);
  return m ? m[1].trim() : '';
}

// PURO: ruteo. -> {on:true|false} | null
function parsear(texto) {
  var n = _norm(texto);
  if (/^(activa(r)? (la )?escucha|modo escucha|escuchame siempre|escucha continua|oye siempre|hey asagi)$/.test(n)) return { on: true };
  if (/^(desactiva(r)? (la )?escucha|deja de escuchar|apaga (la )?escucha|no escuches|basta de escuchar)$/.test(n)) return { on: false };
  return null;
}

// ---- Escucha continua (impuro) ----
var rec = null, activo = false, _ejecutar = null, _di = null;
function soportado() { return typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition); }

function iniciar(ejecutar, di) {
  _ejecutar = ejecutar; _di = di;
  if (!soportado()) { if (di) di('🎙 Este celular no deja escuchar en segundo plano. Usa «modo conversación» cuando quieras hablar.'); return false; }
  if (activo) { if (di) di('🎙 Ya estoy escuchando. Di «ASAGI, …» o «deja de escuchar».'); return true; }
  activo = true;
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  rec = new R(); rec.lang = 'es-PE'; rec.continuous = true; rec.interimResults = false;
  rec.onresult = function (ev) {
    try {
      var t = ev.results[ev.results.length - 1][0].transcript || '';
      if (!detectaWake(t)) return;
      var cmd = quitarWake(t);
      try { if (window._asagiAviso) window._asagiAviso('🎙 Te escuché', false, '🎙'); } catch (e) {}
      if (cmd && cmd.length > 1) { if (_ejecutar) _ejecutar(cmd); }
      else { // solo "ASAGI": abre conversación a manos libres
        if (window.AsagiConversacion && window.AsagiConversacion.iniciar) { detener(); window.AsagiConversacion.iniciar(_ejecutar, window.state); }
      }
    } catch (e) {}
  };
  rec.onend = function () { if (activo) { try { rec.start(); } catch (e) {} } };   // se reinicia sola
  rec.onerror = function () {};
  try { rec.start(); if (di) di('🎙 Escucha activada. Di «ASAGI, …» (p. ej. «ASAGI, pon radio») o solo «ASAGI» para hablar. Gasta batería; apágala con «deja de escuchar».'); }
  catch (e) { activo = false; if (di) di('🎙 No pude activar la escucha ahora.'); return false; }
  return true;
}
function detener(di) {
  activo = false;
  try { if (rec) { rec.onend = null; rec.stop(); } } catch (e) {}
  rec = null;
  if (di) di('🎙 Escucha apagada.');
  return true;
}
function estaActivo() { return activo; }

var API = { detectaWake: detectaWake, quitarWake: quitarWake, parsear: parsear, iniciar: iniciar, detener: detener, estaActivo: estaActivo, soportado: soportado };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEscucha = API;

})();
