;(function () {
// ASAGI - Constructor: "construye cualquier cosa". Toma un objetivo en palabras, le pide al cerebro
// un código corto o un plan, y si hay código lo corre con el intérprete. Para cosas que publican,
// envían, pagan o borran NO actúa solo: lo deja listo y avisa que necesita tu confirmación
// (regla fija de Daniel: lo público/pagos siempre con su OK). parsear/prompt/esDelicado son PUROS.
'use strict';

// PURO: ¿piden construir algo? «construye X» / «créame X» / «hazme X» / «ármame X» -> {objetivo} | null
function parsear(texto) {
  var m = String(texto == null ? '' : texto).match(/^(?:constru(?:ye|ir|y[eé]me)|cr[eé]a?me|cr[eé]a|h[aá]z?me|arma(?:me)?|fabr[ií]ca?me)\s+(?:una?\s+|un\s+|el\s+|la\s+)?(.{2,})$/i);
  return m ? { objetivo: m[1].trim() } : null;
}

// PURO: ¿el objetivo toca algo público/irreversible que exige confirmación de Daniel?
var _PELIGRO = /\b(public(a|ar|o)?|sub(e|ir)|env[ií]a(r)?|mand(a|ar)|tuit|post(ea|ear)?|paga(r)?|transfer|compr(a|ar)|borra(r)?|elimina(r)?|descarga(r)?)\b/i;
function esDelicado(objetivo) { return _PELIGRO.test(String(objetivo == null ? '' : objetivo)); }

// PURO: arma el prompt para el cerebro.
function prompt(objetivo) {
  return 'Eres el constructor de ASAGI (celular de Daniel, español). Objetivo: "' + String(objetivo || '') + '".\n'
    + 'Si se resuelve con JavaScript puro (sin red ni DOM), responde SOLO el código en un bloque ```js ... ``` que haga return del resultado.\n'
    + 'Si no se puede con código solo, responde un plan corto de 2 a 5 pasos (sin código), sin relleno.';
}

// Construye: cerebro -> (código -> intérprete) o plan. -> string para mostrar
async function construir(objetivo) {
  if (typeof window === 'undefined' || !window._asagiPensar) return 'Para construir necesito a ARIA o una clave de nube enlazada.';
  var aviso = esDelicado(objetivo) ? '⚠️ Esto toca algo público/irreversible: lo preparo, pero publicar/enviar/pagar/borrar lo confirmas tú.\n\n' : '';
  var r = await window._asagiPensar(prompt(objetivo));
  var fence = String(r || '').match(/```(?:js|javascript)?\s*([\s\S]*?)```/i);
  if (fence && window.AsagiInterprete) {
    var salida = await window.AsagiInterprete.correr(fence[1]);
    return aviso + '🔧 Construido y ejecutado:\n' + salida;
  }
  return aviso + '🗂 Plan:\n' + String(r || '').trim();
}

var API = { parsear: parsear, prompt: prompt, esDelicado: esDelicado, construir: construir };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiConstructor = API;

})();
