// AsagiPanelEnlace — «estado del enlace» / «cola de kilo»: muestra si hay enlace con ARIA,
// por qué canal, y cómo va la cola de Kilo (pendientes / hechas). Todo por el enlace cifrado;
// nada manual. Núcleo PURO (parseo + formato testeables); la consulta usa window._asagiLan.
;(function () {
  'use strict';

  function parsear(text) {
    var n = String(text || '').trim().toLowerCase().replace(/[¿?¡!.]/g, '').trim();
    if (!n) return null;
    if (/^(?:estado|panel|como va|cómo va|que tal)\s+(?:de\s+|del\s+)?enlace$/.test(n)) return { accion: 'panel' };
    if (/^(?:panel|estado)\s+del?\s+enlace$/.test(n)) return { accion: 'panel' };
    if (/^enlace\s+(?:estado|como va|cómo va)$/.test(n)) return { accion: 'panel' };
    if (/^(?:cola|estado)\s+de\s+kilo$/.test(n)) return { accion: 'panel' };
    if (/^(?:que|qué)\s+tiene\s+kilo$/.test(n)) return { accion: 'panel' };
    return null;
  }

  // Arma el texto del panel a partir de datos ya reunidos. PURO.
  function formato(d) {
    d = d || {};
    var L = ['🔗 Enlace con ARIA'];
    if (d.conectado) L.push('• Canal: ' + (d.canal || 'activo') + ' ✅');
    else L.push('• Sin enlace ahora. Pon la PC en la misma WiFi (o usa «enlace usb») y ARIA se vincula sola.');
    if (d.kilo && d.kilo.ok) {
      var p = d.kilo.pend || 0, h = d.kilo.hechos || 0;
      L.push('• Cola de Kilo: ' + p + ' pendiente' + (p === 1 ? '' : 's') + ' · ' + h + ' hecha' + (h === 1 ? '' : 's'));
      if (d.kilo.cola && d.kilo.cola.length) {
        L.push('   ' + d.kilo.cola.slice(0, 5).map(function (x) { return '– ' + String(x).replace(/\.md$/, ''); }).join('\n   '));
      }
    } else if (d.conectado) {
      L.push('• Cola de Kilo: no la pude leer ahora (¿VS Code/Kilo activos en la PC?).');
    }
    return L.join('\n');
  }

  // Reúne el estado (una consulta por el enlace) y devuelve el texto. opts: {lan, conectado, canal}.
  async function estado(opts) {
    opts = opts || {};
    var kilo = null;
    if (opts.conectado && opts.lan && typeof opts.lan.enviar === 'function') {
      try { var r = await opts.lan.enviar({ t: 'kilo-estado' }); if (r && r.ok && r.resp) kilo = r.resp; } catch (e) {}
    }
    return formato({ conectado: !!opts.conectado, canal: opts.canal, kilo: kilo });
  }

  async function hacer(c, decir, opts) {
    if (opts && opts.conectado) decir('🔗 Reviso el enlace y la cola de Kilo…');
    decir(await estado(opts));
  }

  var API = { parsear: parsear, formato: formato, estado: estado, hacer: hacer };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiPanelEnlace = API;
})();
