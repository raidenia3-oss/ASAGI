// AsagiAriaCerebro — cerebro de respaldo: si ASAGI se queda sin nube, le pregunta a ARIA
// por el enlace cifrado y ARIA responde con su modelo local. Correlación por id + timeout.
// Degrada solo: si ARIA no contesta a tiempo, ASAGI sigue con su fallback. Sin dependencias.
;(function () {
  'use strict';

  function nuevaId() { return 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // PURO: busca en los recibidos del enlace la respuesta con ese id. -> texto|null
  function buscarRespuesta(recibidos, id) {
    recibidos = recibidos || [];
    for (var i = recibidos.length - 1; i >= 0; i--) {
      var it = recibidos[i];
      if (it && it.tipo === 'respuesta' && it.cuerpo) {
        try { var o = JSON.parse(it.cuerpo); if (o && o.id === id && o.a) return String(o.a); } catch (e) {}
      }
    }
    return null;
  }

  // Canales en orden de preferencia: LAN (instantáneo) y luego gist (cualquier red).
  function _canales() {
    var fs = [window.AsagiEnlaceLan, window._asagiLan, window.AsagiEnlace], out = [], vistos = [];
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      if (f && typeof f.enviar === 'function' && typeof f.recibidos === 'function' && vistos.indexOf(f) < 0) { out.push(f); vistos.push(f); }
    }
    return out;
  }

  function vinculado() {
    var cs = _canales();
    for (var i = 0; i < cs.length; i++) {
      try { if (typeof cs[i].vinculado !== 'function' || cs[i].vinculado()) return true; } catch (e) {}
    }
    return false;
  }

  // Pregunta a ARIA probando cada canal (LAN→gist) hasta que uno responda. -> texto|null
  async function preguntar(prompt, opts) {
    opts = opts || {};
    var canales = opts.canal ? [opts.canal] : _canales();
    for (var k = 0; k < canales.length; k++) {
      var r = await _preguntarEn(canales[k], prompt, opts);
      if (r) return r;
    }
    return null;
  }

  async function _preguntarEn(c, prompt, opts) {
    if (!c) return null;
    var id = nuevaId();
    try {
      // El canal LAN responde en el acto (devuelve {ok,a}); el gist se sondea abajo.
      var directo = await c.enviar(JSON.stringify({ id: id, q: String(prompt) }), 'pregunta');
      if (directo && (directo.a || (directo.cuerpo))) {
        var da = directo.a || (function () { try { return JSON.parse(directo.cuerpo).a; } catch (e) { return ''; } })();
        if (da) return String(da);
      }
    } catch (e) { return null; }
    var timeout = opts.timeout || 6000, paso = opts.paso || 1500, t0 = (opts.ahora ? opts.ahora() : Date.now());
    var recibidos = opts.recibidos || function () { try { return c.recibidos() || []; } catch (e) { return []; } };
    while (((opts.ahora ? opts.ahora() : Date.now()) - t0) < timeout) {
      await new Promise(function (r) { setTimeout(r, paso); });
      var a = buscarRespuesta(recibidos(), id);
      if (a) return a;
    }
    return null;
  }

  var API = { nuevaId: nuevaId, buscarRespuesta: buscarRespuesta, preguntar: preguntar, vinculado: vinculado };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiAriaCerebro = API;
})();
