;(function () {
// ASAGI - "Ver la pantalla" (como JARVIS): toma una captura del celular con el plugin nativo
// AsagiPantalla (MediaProjection) y la muestra en el chat. Android pide permiso cada vez y sale
// una notificación mientras captura; no hay captura silenciosa. «ve mi pantalla».
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

function puede(texto) {
  var t = _norm(texto);
  return /^(ve|mira|captura|toma (una )?captura de|capturame)\s+(mi\s+)?pantalla$/.test(t)
    || /^(que hay en|que veo en|que tengo en)\s+(mi\s+)?pantalla$/.test(t)
    || /^(captura|screenshot|pantallazo)( de pantalla)?$/.test(t);
}

function _plugin() { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiPantalla; } catch (e) { return null; } }

async function ver(di) {
  var P = _plugin();
  if (!P || !P.capturar) { di('Necesitas el último APK para que ASAGI vea tu pantalla.'); return; }
  di('📸 Pídeme permiso en el aviso de Android… voy a ver tu pantalla.');
  try {
    var r = await P.capturar();
    var ruta = r && r.ruta;
    if (!ruta) { di('No pude capturar la pantalla.'); return; }
    var src;
    try { src = (window.Capacitor && window.Capacitor.convertFileSrc) ? window.Capacitor.convertFileSrc(ruta) : ('file://' + ruta); } catch (e) { src = 'file://' + ruta; }
    window._asagiImg = src;
    di('📸 Esta es tu pantalla (guardada en el celular). Dime «manda la captura» para compartirla.');
  } catch (e) {
    var m = String((e && e.message) || e);
    di(/denegad|denied|cancel/i.test(m) ? 'Cancelaste el permiso; no vi la pantalla.' : 'No pude ver la pantalla: ' + m);
  }
}

var API = { puede: puede, ver: ver };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiPantalla = API;

})();
