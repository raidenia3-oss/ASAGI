;(function () {
// ASAGI - Modo Diseño (idea del JARVIS de Gemini Live: pregunta UNA cosa a la vez, propone
// 2-3 enfoques y no empieza hasta que eliges uno; guarda un «spec»). Aquí es ligero y sin IA
// obligatoria: una guía de preguntas + enfoques, y al elegir arma el plan para pasárselo a
// ASAGI/ARIA o guardarlo. «diseña X» / «modo diseño» · responde normal · «elijo 1» · «cancela».
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

var PREG = [
  '¿Para quién es y qué problema resuelve?',
  '¿Qué es lo más importante que NO puede faltar?',
  '¿Qué estilo o tono quieres? (serio, divertido, minimalista, hacker…)'
];

// Enfoques propuestos a partir de lo respondido. PURO.
function enfoques(tema, r) {
  r = r || []; var estilo = r[2] || 'tu estilo';
  return [
    { n: 'Rápido y simple', d: 'Lo mínimo que resuelve «' + (r[0] || tema) + '» ya funcionando, en ' + estilo + '. Menos piezas, listo antes.' },
    { n: 'Completo', d: 'Incluye todo lo importante (' + (r[1] || 'lo esencial') + ') bien hecho. Toma más, pero queda redondo.' },
    { n: 'Con sorpresa', d: 'La versión completa + un detalle memorable de ' + estilo + ' que lo haga único.' }
  ];
}

// Spec final al elegir un enfoque. PURO.
function spec(tema, r, idx) {
  var e = enfoques(tema, r)[Math.max(0, Math.min(2, (idx || 1) - 1))];
  return ['📐 PLAN — ' + tema, '', 'Enfoque: ' + e.n + ' — ' + e.d, '',
    '• Para quién / problema: ' + (r[0] || '—'),
    '• Imprescindible: ' + (r[1] || '—'),
    '• Estilo: ' + (r[2] || '—'), '',
    'Dime «construye esto» y lo armo, o «guárdalo» para después.'].join('\n');
}

var S = { activo: false, tema: '', paso: -1, r: [] };   // paso -1 = aún falta el tema
function activo() { return S.activo; }

function iniciar(tema) {
  S = { activo: true, tema: (tema || '').trim(), paso: -1, r: [] };
  if (S.tema) { S.paso = 0; return 'Diseñemos «' + S.tema + '». Te hago 3 preguntas cortas.\n\n1) ' + PREG[0]; }
  S.paso = -1; return 'Modo diseño. ¿Qué quieres crear exactamente?';
}

// Respuesta del usuario; devuelve la siguiente pregunta o los enfoques. (impura: estado interno)
function responder(texto) {
  if (!S.activo) return null;
  if (S.paso === -1) { S.tema = String(texto || '').trim() || 'tu idea'; S.paso = 0; return '1) ' + PREG[0]; }
  S.r[S.paso] = String(texto || '').trim(); S.paso++;
  if (S.paso < PREG.length) return (S.paso + 1) + ') ' + PREG[S.paso];
  // terminó las preguntas: proponer enfoques
  var es = enfoques(S.tema, S.r), L = ['Para «' + S.tema + '» te propongo ' + es.length + ' caminos:', ''];
  es.forEach(function (e, i) { L.push((i + 1) + ') ' + e.n + ' — ' + e.d); });
  L.push('', 'Dime «elijo 1», «elijo 2» o «elijo 3».'); S.paso = 99; return L.join('\n');
}

function elegir(n) {
  if (!S.activo) return null;
  var out = spec(S.tema, S.r, n); S.activo = false; return out;
}
function terminar() { S = { activo: false, tema: '', paso: -1, r: [] }; }

// Clasifica un mensaje dentro del modo diseño. PURO.
function intencion(texto) {
  var t = _norm(texto);
  if (/^(dise[nñ](a|ar|emos)|modo dise[nñ]o|planeemos|ay[uú]dame a (planear|dise[nñ]ar))\b/.test(t)) return 'iniciar';
  if (!S.activo) return null;
  if (/^(cancela|basta|olvidalo|sal del dise[nñ]o)$/.test(t)) return 'cancelar';
  var m = t.match(/^elijo (?:el )?([123])\b/) || t.match(/^(?:opcion|enfoque) ([123])\b/);
  if (m) return 'elegir:' + m[1];
  return 'responder';
}
function temaDe(texto) { return String(texto).replace(/^\s*(?:dise[nñ]a(?:me)?|modo dise[nñ]o|planeemos|ay[uú]dame a (?:planear|dise[nñ]ar))\b[\s:]*/i, '').trim(); }

var API = { PREG: PREG, enfoques: enfoques, spec: spec, intencion: intencion, temaDe: temaDe, iniciar: iniciar, responder: responder, elegir: elegir, terminar: terminar, activo: activo };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiDiseno = API;

})();
