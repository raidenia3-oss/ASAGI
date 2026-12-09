;(function () {
// ASAGI - Intérprete (idea del video de Deep Agents/LangChain): un mini entorno donde se ejecuta
// código corto para transformar datos o hacer cuentas de varios pasos, en vez de resolverlo "a mano"
// en texto. Si hay Termux corre JS DE VERDAD (node -e); si no, lo evalúa en la app (sandbox simple).
// extraer/evaluarLocal/parsear/_fmt son PUROS y testeables.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

// PURO: saca el código de un bloque ```...``` o devuelve el texto tal cual.
function extraer(texto) {
  var t = String(texto == null ? '' : texto);
  var m = t.match(/```(?:js|javascript|node)?\s*([\s\S]*?)```/i);
  return (m ? m[1] : t).trim();
}

// PURO: formatea un valor para mostrarlo (corto).
function _fmt(v) {
  if (v === undefined) return '(sin valor)';
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); }
}

// PURO: evalúa código JS en la app (sandbox simple). -> {ok, valor} | {ok:false, error}
function evaluarLocal(codigo) {
  var c = String(codigo || '').trim(); if (!c) return { ok: false, error: 'sin código' };
  try {
    var f;
    if (!/[;\n]|\breturn\b|\bconst\b|\blet\b|\bvar\b/.test(c)) {
      f = new Function('"use strict"; return (' + c + '\n);');   // una sola expresión
    } else {
      f = new Function('"use strict";' + c);                      // sentencias (deben hacer return)
    }
    var v = f();
    return { ok: true, valor: _fmt(v).slice(0, 2000) };
  } catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
}

// PURO: ¿piden ejecutar código? -> {codigo} | null
function parsear(texto) {
  var raw = String(texto == null ? '' : texto), n = _norm(raw), m;
  if ((m = raw.match(/^(?:ejecuta|corre|eval[uú]a)(?: este)?(?: c[oó]digo| js| javascript)?\s*:?\s*([\s\S]{1,2000})$/i)) && /[^a-záéíóúñ ]/i.test(m[1])) return { codigo: extraer(m[1]) };
  if ((m = raw.match(/^calcula con c[oó]digo\s*:?\s*([\s\S]{1,2000})$/i))) return { codigo: extraer(m[1]) };
  return null;
}

// Ejecuta de verdad: Termux (node) si está, si no en la app. -> string para mostrar.
async function correr(codigo) {
  var c = extraer(codigo);
  try {
    var AC = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
    if (AC && AC.termuxRun) {
      var r = await AC.termuxRun({ cmd: 'node -e ' + JSON.stringify('try{var __r=(function(){' + c + '\n})();if(__r!==undefined)console.log(typeof __r==="object"?JSON.stringify(__r):__r);}catch(e){console.log("ERROR: "+e.message)}'), timeoutMs: 20000 });
      var out = String((r && r.stdout) || '').trim();
      return out ? ('🖥 ' + out.slice(0, 2000)) : '🖥 (sin salida)';
    }
  } catch (e) {}
  var res = evaluarLocal(c);
  return res.ok ? ('🖥 ' + res.valor) : ('🖥 Error: ' + res.error);
}

var API = { extraer: extraer, evaluarLocal: evaluarLocal, parsear: parsear, correr: correr, _fmt: _fmt };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiInterprete = API;

})();
