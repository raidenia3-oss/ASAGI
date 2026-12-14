;(function () {
// ASAGI - Salida estructurada ("Forms", idea de Mirage del video de visión, pero sobre texto).
// Le pides al cerebro que rellene un esquema y te devuelve un JSON limpio y validado, en vez de
// texto suelto que hay que adivinar. Útil para recordatorios, boletas, y para que la mesa de
// expertos / el intérprete reciban datos ya estructurados. prompt/extraerJSON/validar/parsear PUROS.
'use strict';

// PURO: normaliza un esquema a lista de {campo, nota}. Acepta ['a','b'] o {a:'nota', b:''}.
function _campos(esquema) {
  if (Array.isArray(esquema)) return esquema.map(function (c) { return { campo: String(c).trim(), nota: '' }; });
  if (esquema && typeof esquema === 'object') return Object.keys(esquema).map(function (k) { return { campo: k, nota: String(esquema[k] || '') }; });
  return [];
}

// PURO: arma el prompt que pide SOLO un JSON con esos campos.
function prompt(esquema, texto) {
  var cs = _campos(esquema);
  var lineas = cs.map(function (c) { return '  "' + c.campo + '": ' + (c.nota ? ('   // ' + c.nota) : '""'); }).join('\n');
  return 'Extrae los datos del texto y responde SOLO con un JSON válido con exactamente estos campos '
    + '(usa "" o null si un dato no aparece; nada de explicaciones fuera del JSON):\n{\n' + lineas + '\n}\n\nTexto:\n' + String(texto == null ? '' : texto);
}

// PURO: saca el primer objeto JSON válido de la respuesta del modelo (tolera ```json y texto extra).
function extraerJSON(respuesta) {
  var t = String(respuesta == null ? '' : respuesta);
  var m = t.match(/```(?:json)?\s*([\s\S]*?)```/i); if (m) t = m[1];
  var ini = t.indexOf('{'); if (ini < 0) return null;
  // busca la llave de cierre equilibrada
  var prof = 0, enStr = false, esc = false;
  for (var i = ini; i < t.length; i++) {
    var ch = t[i];
    if (enStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') enStr = false; continue; }
    if (ch === '"') enStr = true;
    else if (ch === '{') prof++;
    else if (ch === '}') { prof--; if (prof === 0) { var frag = t.slice(ini, i + 1); try { return JSON.parse(frag); } catch (e) { try { return JSON.parse(frag.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']')); } catch (e2) { return null; } } } }
  }
  return null;
}

// PURO: valida que estén los campos. -> {ok, faltan:[...]}
function validar(obj, esquema) {
  var cs = _campos(esquema), faltan = [];
  if (!obj || typeof obj !== 'object') return { ok: false, faltan: cs.map(function (c) { return c.campo; }) };
  cs.forEach(function (c) { var v = obj[c.campo]; if (v === undefined || v === null || v === '') faltan.push(c.campo); });
  return { ok: faltan.length === 0, faltan: faltan };
}

// PURO: «extrae a, b, c de: <texto>» -> {campos:[...], texto} | null
function parsear(texto) {
  var m = String(texto == null ? '' : texto).match(/^extrae\s+(.+?)\s+de\s*:?\s*([\s\S]{1,8000})$/i);
  if (!m) return null;
  var campos = m[1].split(/\s*,\s*|\s+y\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
  if (!campos.length) return null;
  return { campos: campos, texto: m[2].trim() };
}

// Pide al cerebro que rellene el esquema desde el texto. -> {datos, faltan} | null
async function rellenar(esquema, texto) {
  if (typeof window === 'undefined' || !window._asagiPensar) return null;
  var r = await window._asagiPensar(prompt(esquema, texto));
  var datos = extraerJSON(r);
  if (!datos) return null;
  return { datos: datos, faltan: validar(datos, esquema).faltan };
}

var API = { prompt: prompt, extraerJSON: extraerJSON, validar: validar, parsear: parsear, rellenar: rellenar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiFormulario = API;

})();
