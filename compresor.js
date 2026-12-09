;(function () {
// ASAGI - Compresor de prompt (idea de LLM Lingua, del video de los 10 repos).
// Recorta relleno y repeticiones SIN cambiar el sentido, para que entren más datos en el
// modelo chico (y gastar menos tokens en la nube). Conservador a propósito: solo quita
// muletillas claras, espacios de más y frases/palabras repetidas. Todo PURO y testeable.
'use strict';

// Muletillas españolas sin carga de significado (se quitan solo como palabra suelta).
// Solo relleno inequívoco: nada que también pueda ser determinante o adjetivo con sentido
// ("este modelo", "un modelo bueno") para no cambiar nunca el significado.
var MULETILLAS = [
  'o sea', 'es decir', 'digamos', 'por así decirlo', 'la verdad es que',
  'en realidad', 'básicamente', 'basicamente', 'literalmente', 'obviamente', 'como que',
  'por cierto', 'a ver', 'pues', 'eh', 'mmm'
];

function _escapar(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
var _RE_MULET = new RegExp('(^|[\\s,;:])(' + MULETILLAS.map(_escapar).join('|') + ')(?=[\\s,;:]|$)', 'gi');

// PURO: comprime un texto. opts.muletillas=false lo desactiva. -> string
function comprimir(texto, opts) {
  opts = opts || {};
  var t = String(texto == null ? '' : texto);
  if (opts.muletillas !== false) {
    for (var i = 0; i < 3; i++) t = t.replace(_RE_MULET, '$1'); // varias pasadas por muletillas seguidas
  }
  t = t.replace(/\b(\w+)(\s+\1\b)+/gi, '$1');        // palabra repetida pegada: "muy muy" -> "muy"
  t = t.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/[ \t]{2,}/g, ' '); // espacios de más
  t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/\n{2,}/g, '\n');
  t = t.replace(/([,;:])(\s*[,;:])+/g, '$1').replace(/(^|[\n.!?]\s*)[,;:]+\s*/g, '$1'); // comas colgando
  return t.trim();
}

// PURO: quita oraciones duplicadas o casi iguales (conserva el primer uso). -> string
function dedupeOraciones(texto) {
  var partes = String(texto == null ? '' : texto).split(/(?<=[.!?\n])\s+/);
  var vistas = {}, out = [];
  partes.forEach(function (p) {
    var clave = p.toLowerCase().replace(/[^0-9a-záéíóúñ ]/gi, '').replace(/\s+/g, ' ').trim();
    if (!clave) { if (p.trim()) out.push(p.trim()); return; }
    if (vistas[clave]) return;
    vistas[clave] = 1; out.push(p.trim());
  });
  return out.join(' ');
}

// PURO: comprime + dedupe y recorta a un tope de caracteres (sin cortar a mitad de palabra).
function comprimirA(texto, maxChars, opts) {
  var t = dedupeOraciones(comprimir(texto, opts));
  if (maxChars && t.length > maxChars) {
    t = t.slice(0, maxChars);
    var corte = t.lastIndexOf(' ');
    if (corte > maxChars * 0.6) t = t.slice(0, corte);
    t += '…';
  }
  return t;
}

// PURO: estadística antes/después. -> {antes, despues, ahorro, pct}
function stats(antes, despues) {
  var a = String(antes || '').length, d = String(despues || '').length;
  return { antes: a, despues: d, ahorro: a - d, pct: a ? Math.round((1 - d / a) * 100) : 0 };
}

// PURO: comprime una lista de fragmentos (notas) y quita los repetidos. -> [{texto,...}]
function comprimirFragmentos(frags, maxCada) {
  var vistos = {}, out = [];
  (frags || []).forEach(function (f) {
    var obj = (f && typeof f === 'object') ? f : { texto: f };
    var c = comprimirA(obj.texto || '', maxCada || 300);
    var clave = c.toLowerCase().replace(/[^0-9a-z ]/gi, '').slice(0, 80);
    if (!c || vistos[clave]) return;
    vistos[clave] = 1;
    var nuevo = {}; for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) nuevo[k] = obj[k];
    nuevo.texto = c; out.push(nuevo);
  });
  return out;
}

// PURO: ¿piden comprimir? «comprime: ...» / «comprimir: ...» -> {texto} | null
function parsear(texto) {
  var m = String(texto == null ? '' : texto).match(/^comprim(?:e|ir)\s*:?\s*([\s\S]{1,8000})$/i);
  return m ? { texto: m[1].trim() } : null;
}

var API = { comprimir: comprimir, dedupeOraciones: dedupeOraciones, comprimirA: comprimirA, stats: stats, comprimirFragmentos: comprimirFragmentos, parsear: parsear, MULETILLAS: MULETILLAS };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiCompresor = API;

})();
