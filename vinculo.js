// ASAGI/ARIA - Vínculo: confianza que crece con el tiempo de uso (el "slow burn"
// de NariYume/Rin), PERO en tono de EQUIPO: cómplice y cercana, nunca melosa,
// romántica ni dependiente. Sube lento (tope por día) y es editable (reset).
// Paridad total con aria/vinculo.py: mismos umbrales, mismos textos.
;(function () {
  'use strict';

  var DIA = 86400000;
  // Niveles por puntos acumulados. Lento a propósito: se abre a lo largo de semanas.
  var NIVELES = [
    { min: 0,   id: 'nueva',       nombre: 'Conociéndonos' },
    { min: 20,  id: 'enlace',      nombre: 'Enlazados' },
    { min: 60,  id: 'confianza',   nombre: 'Con confianza' },
    { min: 140, id: 'complicidad', nombre: 'Cómplices' },
    { min: 300, id: 'nucleo',      nombre: 'Parte del núcleo' }
  ];
  var TOPE_DIA = 5; // máximo de puntos que se pueden ganar en un mismo día (slow burn)

  // Línea de tono para el system prompt según el nivel. Equipo, no romance.
  var TONO = {
    nueva: 'Aún se están conociendo: sé clara y directa, gánate su confianza con hechos.',
    enlace: 'Ya hay enlace: puedes tutear con soltura y bromear un poco, sin perder el foco.',
    confianza: 'Hay confianza: habla con franqueza, anticipa lo que Daniel necesita.',
    complicidad: 'Son cómplices: tono cercano y con carácter, humor compartido, cero formalidad vacía.',
    nucleo: 'Daniel es parte del núcleo: complicidad total de equipo, directa y leal, nunca melosa ni dependiente.'
  };

  function _dia(ms) { return new Date(ms).toISOString().slice(0, 10); }

  function nuevo() { return { puntos: 0, ultDia: null, ganadoHoy: 0 }; }

  function nivel(puntos) {
    var n = NIVELES[0];
    for (var i = 0; i < NIVELES.length; i++) if ((puntos || 0) >= NIVELES[i].min) n = NIVELES[i];
    return n;
  }

  function progreso(puntos) {
    var p = puntos || 0, act = nivel(p), sig = null;
    for (var i = 0; i < NIVELES.length; i++) if (NIVELES[i].min > p) { sig = NIVELES[i]; break; }
    if (!sig) return { nivel: act, siguiente: null, faltan: 0, fraccion: 1 };
    var base = act.min, span = sig.min - base;
    return { nivel: act, siguiente: sig, faltan: sig.min - p, fraccion: span ? (p - base) / span : 1 };
  }

  // Suma puntos por una interacción, respetando el tope diario. `cuanto` por defecto 1.
  function sumar(estado, ahora, cuanto) {
    var e = estado || nuevo(), d = _dia(ahora);
    var ganadoHoy = (e.ultDia === d) ? (e.ganadoHoy || 0) : 0;
    var margen = Math.max(0, TOPE_DIA - ganadoHoy);
    var gana = Math.max(0, Math.min(margen, cuanto == null ? 1 : cuanto));
    var antes = nivel(e.puntos || 0).id;
    var n = { puntos: (e.puntos || 0) + gana, ultDia: d, ganadoHoy: ganadoHoy + gana };
    var ahoraNivel = nivel(n.puntos).id;
    return { estado: n, gano: gana, subioNivel: ahoraNivel !== antes, nivel: nivel(n.puntos) };
  }

  function tono(puntos) { return TONO[nivel(puntos).id] || TONO.nueva; }

  // Editable: Daniel puede reiniciar el vínculo (privacidad/control, como Rin).
  function reset() { return nuevo(); }

  var API = { DIA: DIA, NIVELES: NIVELES, TOPE_DIA: TOPE_DIA,
    nuevo: nuevo, nivel: nivel, progreso: progreso, sumar: sumar, tono: tono, reset: reset };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiVinculo = API;
})();
