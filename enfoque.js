// AsagiEnfoque — "Estudia conmigo" / Focus Timer (idea robada de NariYume: Study With Me).
// ASAGI te acompaña un bloque de concentración y te avisa al terminar. Sin dependencias.
// Parsear y plan son PUROS y testeables; ejecutar usa temporizadores.
;(function () {
  'use strict';

  function _n(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.]/g, '').trim(); }

  // Detecta inicio/cancelación de un bloque de enfoque. Devuelve {tipo,'mins'} o null.
  function parsear(t) {
    var n = _n(t), m;
    if (/^(?:cancela|para|deten|corta|termina)\s+(?:el\s+)?(?:enfoque|temporizador|pomodoro|estudio)$/.test(n)) return { tipo: 'cancelar' };
    if ((m = n.match(/^(?:estudia\s+conmigo|estudiemos|concentrate\s+conmigo|modo\s+enfoque|enf[oó]cate|pomodoro|enfoque|concentracion)(?:\s+(?:de\s+|por\s+)?(\d{1,3})\s*(?:min(?:utos)?|m)?)?$/))) {
      return { tipo: 'iniciar', mins: m[1] ? Math.max(1, Math.min(180, +m[1])) : 25 };
    }
    if ((m = n.match(/^(?:temporizador|cuenta\s+regresiva)\s+(?:de\s+)?(?:enfoque\s+)?(\d{1,3})\s*(?:min(?:utos)?|m)?$/))) {
      return { tipo: 'iniciar', mins: Math.max(1, Math.min(180, +m[1])) };
    }
    return null;
  }

  // PURO: arma el plan de un bloque (mensajes + ms). mins default 25.
  function plan(mins) {
    mins = Math.max(1, Math.min(180, mins || 25));
    return {
      mins: mins,
      ms: mins * 60000,
      intro: '🕯️ ' + mins + ' min de enfoque. Apago el ruido y me quedo contigo, Daniel. Tú a lo tuyo.',
      aviso: '🔔 Se acabaron los ' + mins + ' min. Buen bloque. Estira la espalda y respira; cuando quieras, otra ronda.'
    };
  }

  var _timer = null, _hasta = 0;

  function activo() { return !!_timer; }
  function restanteMin() { return _timer ? Math.max(0, Math.ceil((_hasta - Date.now()) / 60000)) : 0; }

  // ejecutar(cmd, decir): arranca o cancela el bloque. decir = (texto)=>...
  function ejecutar(cmd, decir) {
    decir = decir || function () {};
    if (cmd.tipo === 'cancelar') {
      if (_timer) { clearTimeout(_timer); _timer = null; decir('⏹ Enfoque cancelado. Aquí sigo.'); }
      else decir('No tenía ningún enfoque activo.');
      return;
    }
    if (_timer) clearTimeout(_timer);
    var p = plan(cmd.mins);
    _hasta = Date.now() + p.ms;
    decir(p.intro);
    _timer = setTimeout(function () { _timer = null; decir(p.aviso); }, p.ms);
  }

  var API = { parsear: parsear, plan: plan, ejecutar: ejecutar, activo: activo, restanteMin: restanteMin };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiEnfoque = API;
})();
