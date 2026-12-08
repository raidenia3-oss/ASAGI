;(function () {
// ASAGI - Tutor de idiomas (idea de la guía "Claude Language Tutor"): ASAGI te enseña cualquier
// idioma hablando contigo, te corrige, te arma flashcards y desglosa frases palabra por palabra.
// Usa el cerebro + la voz que ya tiene (conversación hablada = practicar). Local, sin deps.
// parsear/instruccion/flashcardsPrompt/desglosePrompt/idiomaDe son PUROS y testeables.
'use strict';

var CLAVE = 'asagi-tutor-v1';
function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').trim(); }

function cfg() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
function guardar(c) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch (e) {} }

var NIVELES = { principiante: 'principiante', basico: 'principiante', intermedio: 'intermedio', medio: 'intermedio', avanzado: 'avanzado' };

// PURO: la instrucción del tutor para el cerebro (arranca la clase y fija cómo enseña).
function instruccion(c) {
  var idioma = (c && c.idioma) || 'el idioma que elija', nivel = (c && c.nivel) || 'principiante';
  return [
    'A partir de ahora eres mi tutor de ' + idioma + '. Mi nivel es ' + nivel + '.',
    'Reglas:',
    '1) Háblame casi siempre en ' + idioma + ', a mi nivel (si soy principiante, frases muy cortas y palabras comunes).',
    '2) Cada vez que escribas en ' + idioma + ', añade debajo la pronunciación (en alfabeto latino) y la traducción al español.',
    '3) Si cometo un error, corrígeme con cariño: muestra lo que escribí, la versión correcta y una línea de por qué.',
    '4) Respuestas de 1 o 2 frases y termina siempre con una pregunta para seguir la conversación.',
    '5) Puedo pedirte juegos de rol (un barista, un taxista): quédate en personaje y sigue corrigiéndome.',
    '6) No me sueltes discursos de gramática; enséñame conversando, como un tutor humano y paciente.',
    'Empieza ahora con un saludo simple y una primera pregunta.'
  ].join('\n');
}

// PURO: pide 10 flashcards de un tema.
function flashcardsPrompt(tema, c) {
  var idioma = (c && c.idioma) || 'el idioma';
  return 'Dame una lista de 10 flashcards de ' + idioma + ' sobre "' + tema + '". Cada línea: palabra/frase en ' + idioma + ' — pronunciación — significado en español. Lista limpia, sin explicaciones extra.';
}

// PURO: desglosa una frase palabra por palabra.
function desglosePrompt(frase, c) {
  var idioma = (c && c.idioma) || 'el idioma';
  return 'Desglosa esta frase en ' + idioma + ' palabra por palabra: "' + frase + '". Por cada palabra: la palabra, su significado y una nota de gramática (tiempo, género, caso) si aplica. Al final, la traducción completa al español.';
}

// PURO: saca el idioma de "tutor de ruso" / "enséñame japonés".
function idiomaDe(texto) {
  var m = _norm(texto).match(/^(?:tutor de|ensename|apreme|aprendeme|ensename a hablar|quiero aprender|clases de)\s+(.+)$/);
  return m ? m[1].trim() : null;
}

// PURO: ruteo. -> {accion, ...} | null
function parsear(texto) {
  var n = _norm(texto);
  if (/^(tutor|tutor de idiomas|modo tutor|clase de idioma)$/.test(n)) return { accion: 'estado' };
  var idi = idiomaDe(texto);
  if (idi) return { accion: 'empezar', idioma: idi };
  var mn = n.match(/^nivel (principiante|basico|intermedio|medio|avanzado)$/); if (mn) return { accion: 'nivel', nivel: NIVELES[mn[1]] };
  var mf = String(texto).match(/^(?:flashcards?|tarjetas)(?: de| sobre)?\s+(.+)$/i); if (mf) return { accion: 'flashcards', tema: mf[1].trim() };
  var md = String(texto).match(/^(?:desglosa|palabra por palabra|analiza la frase):?\s+(.+)$/i); if (md) return { accion: 'desglose', frase: md[1].trim() };
  return null;
}

var API = { cfg: cfg, guardar: guardar, instruccion: instruccion, flashcardsPrompt: flashcardsPrompt, desglosePrompt: desglosePrompt, idiomaDe: idiomaDe, parsear: parsear, CLAVE: CLAVE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiTutor = API;

})();
