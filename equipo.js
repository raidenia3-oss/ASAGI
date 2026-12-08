;(function () {
// ASAGI - Mesa de expertos (enjambre con roles): varios "expertos" deliberan una tarea.
// En el celular es ligero: una sola llamada al cerebro donde los roles debaten en una respuesta,
// GROUNDED en tus propias notas (RAG) cuando hay algo. Lo pesado (varias rondas reales) lo hace ARIA.
// ROLES/plan/promptPanel/promptRol/parsear son PUROS; correr() usa el cerebro y tus notas.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').trim(); }

var ROLES = [
  { id: 'investigador', nombre: 'Investigador', mision: 'reúne los hechos y lo que ya sabes del tema' },
  { id: 'analista', nombre: 'Analista', mision: 'saca conclusiones y lo que de verdad importa' },
  { id: 'critico', nombre: 'Crítico', mision: 'busca fallos, riesgos y lo que falta' },
  { id: 'redactor', nombre: 'Redactor', mision: 'junta todo en una respuesta clara y accionable' }
];
function plan() { return ROLES.map(function (r) { return r.id; }); }

// PURO: prompt de un solo tiro donde los 4 roles deliberan (ligero para el celular).
function promptPanel(tarea, notas) {
  var base = 'Actúa como una MESA DE EXPERTOS que resuelve esto para Daniel: «' + tarea + '».\n'
    + 'Pasa por estos roles, breve en cada uno, y en español:\n'
    + ROLES.map(function (r) { return '• ' + r.nombre + ': ' + r.mision + '.'; }).join('\n')
    + '\nTermina con «✅ Conclusión:» y 3 pasos concretos.';
  if (notas && notas.trim()) base += '\n\nUsa primero esto, que son notas de Daniel (cita con [n] si las usas):\n' + notas.trim();
  return base;
}

// PURO: prompt de UN rol (para la versión por rondas de ARIA), con el contexto de las rondas previas.
function promptRol(rol, tarea, contexto) {
  var r = ROLES.filter(function (x) { return x.id === rol; })[0] || ROLES[0];
  var p = 'Eres el ' + r.nombre + ' de una mesa de expertos. Tu trabajo: ' + r.mision + '.\n'
    + 'Tarea: «' + tarea + '». Sé breve y en español.';
  if (contexto && contexto.trim()) p += '\n\nLo que dijeron los roles anteriores:\n' + contexto.trim();
  if (rol === 'redactor') p += '\n\nEntrega la respuesta final: clara, con «✅ Conclusión:» y 3 pasos.';
  return p;
}

// PURO: flashcards de estudio de un tema (para encadenar mesa→tutor).
function flashcardsEstudioPrompt(tema) {
  return 'Hazme 10 flashcards de estudio sobre «' + tema + '»: cada línea «Pregunta → Respuesta», claras y breves, en español. Solo la lista.';
}

// PURO: ruteo. -> {tarea, video?, flashcards?} | null
function parsear(texto) {
  var raw = String(texto == null ? '' : texto).trim(), m;
  if ((m = raw.match(/^(?:mesa de expertos|consulta a mi equipo|pregunta al equipo|equipo|consejo|panel de expertos):?\s*(.{2,140})$/i))) {
    var q = m[1].trim();
    var video = /\by (?:hazme|haz|arma) (?:un )?video\b/i.test(q);
    var flash = /\by (?:hazme|haz|arma|dame)? ?(?:unas |las )?flashcards?\b/i.test(q);
    q = q.replace(/\s*y (?:hazme|haz|arma|dame)? ?(?:un |unas |las )?(?:video|flashcards?)\b.*/i, '').trim();
    return { tarea: q, video: video, flashcards: flash };
  }
  return null;
}

// Corre la mesa (ligero): junta notas (RAG) + una llamada al cerebro.
async function correr(tarea, mensajes) {
  var notas = '';
  try {
    if (window.AsagiNotasRAG) {
      var frags = window.AsagiNotasRAG.recuperar(tarea, mensajes, 5);
      if (frags.length) notas = frags.map(function (f, i) { return '[' + (i + 1) + '] ' + f.texto; }).join('\n');
    }
  } catch (e) {}
  if (!window._asagiPensar) return '🧩 Para la mesa de expertos necesito un cerebro (descarga el modelo o pon una key gratis).';
  var r = '';
  try { r = String(await window._asagiPensar(promptPanel(tarea, notas)) || '').trim(); } catch (e) {}
  return r ? ('🧠 Mesa de expertos sobre «' + tarea + '»' + (notas ? ' (con tus notas)' : '') + ':\n\n' + r) : '🧩 No pude reunir a la mesa ahora.';
}

var API = { ROLES: ROLES, plan: plan, promptPanel: promptPanel, promptRol: promptRol, flashcardsEstudioPrompt: flashcardsEstudioPrompt, parsear: parsear, correr: correr };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEquipo = API;

})();
