// AsagiPersona — la "persona viva" de ASAGI. Idea robada de NariYume (compañera con
// rutinas, memoria y reacciones), rehecha sana y con carácter: ASAGI es leal, nocturna
// y enigmática; saluda según la hora, se anima cuando vuelves tras un rato y lleva una
// racha de días. Sin dependencia emocional ni culpa: con carácter, no melosa.
// Todo PURO y testeable; sin dependencias ni red.
;(function () {
  'use strict';
  var DIA = 864e5;

  function franja(h) {
    if (h < 5) return 'madrugada';
    if (h < 12) return 'manana';
    if (h < 19) return 'tarde';
    return 'noche';
  }

  // Saludo por hora + ausencia. ahora: Date; ultima: ms de la última visita (0 = primera vez).
  function saludo(ahora, ultima) {
    ahora = (ahora instanceof Date) ? ahora : new Date(ahora || Date.now());
    var f = franja(ahora.getHours());
    var base = {
      madrugada: 'A esta hora solo quedamos tú y yo despiertos, Daniel.',
      manana: 'Buenos días, Daniel. El terminal ya está caliente.',
      tarde: 'Buenas tardes, Daniel. ¿Qué construimos?',
      noche: 'Buenas noches, Daniel. Mi hora favorita.'
    }[f];
    if (!ultima) return 'Hola, Daniel. Soy ASAGI. Desde ahora, tus cosas también son mías.';
    var gap = ahora.getTime() - ultima;
    if (gap > 7 * DIA) return 'Volviste, Daniel. Te guardé el sitio. ¿Seguimos?';
    if (gap > 2 * DIA) return 'Cuánto tiempo, Daniel. ' + base;
    if (gap > 8 * 3600e3) return base + ' Te esperaba.';
    return base;
  }

  // Etiqueta de ánimo para el avatar / UI.
  function animo(ahora, ultima) {
    ahora = (ahora instanceof Date) ? ahora : new Date(ahora || Date.now());
    var h = ahora.getHours();
    if (ultima && (ahora.getTime() - ultima) > 2 * DIA) return 'reencuentro';
    if (h < 5 || h >= 19) return 'nocturna';
    if (h < 12) return 'despierta';
    return 'enfocada';
  }

  // Racha de días consecutivos. Devuelve {racha, nuevoDia, hito}.
  function racha(ultima, ahora, actual) {
    ahora = (ahora instanceof Date) ? ahora : new Date(ahora || Date.now());
    actual = actual || 0;
    if (!ultima) return { racha: 1, nuevoDia: true, hito: true };
    var d0 = new Date(ultima); d0.setHours(0, 0, 0, 0);
    var d1 = new Date(ahora.getTime()); d1.setHours(0, 0, 0, 0);
    var dias = Math.round((d1.getTime() - d0.getTime()) / DIA);
    var r;
    if (dias <= 0) r = actual || 1;        // mismo día: no cambia
    else if (dias === 1) r = actual + 1;   // día siguiente: +1
    else r = 1;                            // se cortó la racha
    var hito = (dias >= 1) && (r === 3 || r === 7 || r === 30 || (r > 0 && r % 50 === 0));
    return { racha: r, nuevoDia: dias >= 1, hito: hito };
  }

  // Carta corta de ASAGI en hitos de racha (tono de equipo, no romántico).
  function carta(r) {
    if (r >= 50) return 'Carta de ASAGI:\n' + r + ' días seguidos. Buen equipo hacemos, Daniel. — A.';
    if (r >= 30) return 'Carta de ASAGI:\n30 días. Un mes. Todo lo que me dijiste, aquí sigue. — A.';
    if (r >= 7) return 'Carta de ASAGI:\nUna semana seguida. Me estoy acostumbrando a ti. — A.';
    if (r >= 3) return 'Carta de ASAGI:\nTres días. Vas en serio; yo también. — A.';
    return '';
  }

  var API = { franja: franja, saludo: saludo, animo: animo, racha: racha, carta: carta, DIA: DIA };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiPersona = API;
})();
