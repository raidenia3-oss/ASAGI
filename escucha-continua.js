;(function () {
// ASAGI - Escucha continua / modo reunión (idea de Omi): escucha TODO por el micrófono,
// junta lo dicho y, al parar, lo resume con pendientes y datos (usa escucha-resumen.js).
// Sin dependencias nuevas (reconocimiento de voz del navegador). parsear/acumular/texto son PUROS.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

// PURO: ruteo prender/apagar. -> {on:true|false} | null
function parsear(texto) {
  var n = _norm(texto);
  if (/^(graba (la )?reunion|modo reunion|escucha (y anota|la reunion|la charla)|anota (la )?reunion|empieza a (escuchar y )?resumir|oye y resume)$/.test(n)) return { on: true };
  if (/^(termina (la )?reunion|ya termino|deja de grabar|corta la reunion|fin de (la )?reunion|ya resume|resume lo que oiste)$/.test(n)) return { on: false };
  return null;
}

// PURO: agrega una frase nueva al buffer, sin repetir la última.
function acumular(buffer, frase) {
  frase = (frase || '').trim();
  var b = buffer || [];
  if (!frase) return b;
  var ult = b.length ? b[b.length - 1] : '';
  if (_norm(frase) === _norm(ult)) return b;
  return b.concat([frase]);
}

// PURO: une el buffer en un texto para resumir.
function texto(buffer) { return (buffer || []).join('. '); }

// ---- parte impura (micrófono) ----
var rec = null, activo = false, buffer = [], _di = null;
function soportado() { return typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition); }

function iniciar(di) {
  _di = di;
  if (!soportado()) { if (di) di('🎙 Este celular no deja escuchar en segundo plano. Pégame la charla con «resume: …» y la resumo igual.'); return false; }
  if (activo) { if (di) di('🎙 Ya estoy anotando. Cuando termines di «ya resume».'); return true; }
  activo = true; buffer = [];
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  rec = new R(); rec.lang = 'es-PE'; rec.continuous = true; rec.interimResults = false;
  rec.onresult = function (ev) { try { var t = ev.results[ev.results.length - 1][0].transcript || ''; buffer = acumular(buffer, t); } catch (e) {} };
  rec.onend = function () { if (activo) { try { rec.start(); } catch (e) {} } };   // se reinicia sola
  rec.onerror = function () {};
  try { rec.start(); if (di) di('🎙 Anotando la reunión. Habla normal; cuando termines di «ya resume» y te dejo el resumen con los pendientes.'); }
  catch (e) { activo = false; if (di) di('🎙 No pude activar la escucha ahora.'); return false; }
  return true;
}

// Apaga y devuelve TODO lo oído (para pasarlo a escucha-resumen).
function detener() {
  activo = false;
  try { if (rec) { rec.onend = null; rec.stop(); } } catch (e) {}
  rec = null;
  var b = buffer; buffer = [];
  return texto(b);
}
function estaActivo() { return activo; }

var API = { parsear: parsear, acumular: acumular, texto: texto, iniciar: iniciar, detener: detener, estaActivo: estaActivo, soportado: soportado };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEscuchaContinua = API;

})();
