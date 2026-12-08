;(function () {
// ASAGI - «Pregúntale a mis notas» (RAG local): busca en TUS cosas (memoria, pendientes, compras,
// bandeja, lecturas, chat vía buscar-mis-cosas) y el cerebro responde SOLO con eso, citando. Sin
// internet. promptRAG/trocear/parsear son PUROS; responder() usa el cerebro (_asagiPensar).
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').trim(); }

// PURO: parte un texto largo en trozos de ~max caracteres (por oraciones).
function trocear(texto, max) {
  max = max || 320; var t = String(texto || '').replace(/\s+/g, ' ').trim(); if (!t) return [];
  if (t.length <= max) return [t];
  var out = [], buf = '';
  t.split(/(?<=[.!?])\s+/).forEach(function (fr) {
    if ((buf + ' ' + fr).trim().length > max) { if (buf) out.push(buf.trim()); buf = fr; }
    else buf = (buf + ' ' + fr).trim();
  });
  if (buf) out.push(buf.trim());
  return out;
}

// PURO: arma el prompt RAG (responder SOLO con los fragmentos, citando [n]).
function promptRAG(consulta, fragmentos) {
  var frs = (fragmentos || []).map(function (f, i) { return '[' + (i + 1) + '] ' + String(f.texto || f).replace(/\s+/g, ' ').slice(0, 300); }).join('\n');
  return 'Responde la pregunta de Daniel usando SOLO estos fragmentos de sus propias notas. '
    + 'Si no alcanzan para responder, dilo claramente en vez de inventar. Cita las fuentes con [n]. En español, corto.\n\n'
    + 'Pregunta: ' + consulta + '\n\nFragmentos:\n' + frs;
}

// PURO: ¿piden responder desde las notas? -> {q} | null
function parsear(texto) {
  var raw = String(texto == null ? '' : texto).trim(), n = _norm(raw), m;
  if ((m = raw.match(/^(?:preg[uú]nta(?:le)?|responde|contesta)(?: a| desde| con| usando)? mis? (?:notas|apuntes|cosas|datos):?\s*(.{2,120})$/i))) return { q: m[1].trim() };
  if ((m = raw.match(/^seg[uú]n mis? (?:notas|apuntes|cosas|datos),?\s*(.{2,120})$/i))) return { q: m[1].trim() };
  if ((m = raw.match(/^(?:mis notas|mis apuntes):\s*(.{2,120})$/i))) return { q: m[1].trim() };
  return null;
}

// Recupera fragmentos relevantes de TUS datos (reusa buscar-mis-cosas). Impuro.
function recuperar(consulta, mensajes, k) {
  try {
    var BM = window.AsagiBuscarMio; if (!BM) return [];
    var fuentes = BM.fuentes(mensajes || (window.state && window.state.messages) || []);
    var hits = BM.buscar(fuentes, consulta, k || 6);
    // trocea los textos largos para que el cerebro reciba lo justo
    var out = [];
    hits.forEach(function (h) { trocear(h.texto, 300).slice(0, 2).forEach(function (tr) { out.push({ texto: tr, tipo: h.tipo }); }); });
    return out.slice(0, k || 6);
  } catch (e) { return []; }
}

// Responde la pregunta desde tus notas. -> string.
async function responder(consulta, mensajes) {
  var frags = recuperar(consulta, mensajes, 6);
  if (!frags.length) return '🔎 No encontré nada tuyo sobre «' + consulta + '». (Busco en tu memoria, pendientes, compras, bandeja y lecturas.)';
  if (!window._asagiPensar) return '🔎 Encontré esto en tus notas:\n' + frags.map(function (f, i) { return '[' + (i + 1) + '] ' + f.texto; }).join('\n') + '\n\n(Conecta un cerebro para que te lo resuma.)';
  var r = '';
  try { r = String(await window._asagiPensar(promptRAG(consulta, frags)) || '').trim(); } catch (e) {}
  if (!r) r = frags.map(function (f, i) { return '[' + (i + 1) + '] ' + f.texto; }).join('\n');
  return '📒 Según tus notas:\n' + r;
}

var API = { trocear: trocear, promptRAG: promptRAG, parsear: parsear, recuperar: recuperar, responder: responder };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiNotasRAG = API;

})();
