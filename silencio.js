// Horario de silencio de ASAGI (idea de OpenCal, «scheduled quiet time»: https://github.com/BoazCohenJ/OpenCal).
// ASAGI ya guardaba sus avisos por iniciativa propia de 11 p. m. a 7 a. m.; ahora Daniel elige las horas y puede
// pedir silencio por un rato (clase, reunión, cine). Lo guardado se le da junto cuando termina el silencio.
//   «no me molestes de 10 pm a 6 am» · «horario de silencio de 11 de la noche a 7 de la mañana»
//   «silencio por 2 horas» · «no me molestes por 30 minutos» · «estoy en clase»
//   «quita el silencio» / «ya puedes avisarme» · «mi horario de silencio»
// Solo calla los avisos que ASAGI da por su cuenta. Tus recordatorios con hora y las alertas de estafas siguen llegando.
// Se guarda en el celular (localStorage 'asagi-silencio'); nada sale del teléfono.
(function () {
'use strict';
var CLAVE = 'asagi-silencio';
var DEF = { de: 23 * 60, a: 7 * 60, hasta: 0 };   // minutos del día; «hasta» = fin de la pausa (ms)
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, ' ').replace(/\s+/g, ' ').trim(); }

// «10 pm», «10:30 de la noche», «22», «22:00», «6 am», «7 de la manana», «medianoche», «mediodia» -> minutos del día (o null)
function hora(s) {
  s = norm(s).replace(/^(?:las?|el) /, '').trim();
  if (/^media ?noche$/.test(s)) return 0;
  if (/^medio ?dia$/.test(s)) return 12 * 60;
  var m = s.match(/^(\d{1,2})(?:[:h](\d{2}))?\s*(am|pm|a ?m|p ?m|de la manana|de la tarde|de la noche|de la madrugada|en punto)?$/);
  if (!m) return null;
  var h = +m[1], mi = m[2] ? +m[2] : 0, suf = (m[3] || '').replace(/\s/g, '');
  if (h > 23 || mi > 59) return null;
  if (suf === 'pm' || suf === 'delatarde' || suf === 'delanoche') { if (h > 12) return null; if (h < 12) h += 12; }
  else if (suf === 'am' || suf === 'delamanana' || suf === 'delamadrugada') { if (h > 12) return null; if (h === 12) h = 0; }
  // «de la noche» con 12 = medianoche
  if (suf === 'delanoche' && +m[1] === 12) h = 0;
  return h * 60 + mi;
}
function texto12(min) {
  var h = Math.floor(min / 60) % 24, mi = min % 60, ap = h < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.', h12 = h % 12 || 12;
  return h12 + (mi ? ':' + (mi < 10 ? '0' : '') + mi : '') + '\u00a0' + ap;   // sin espacio partible: «6 a. m.» no se corta en dos líneas
}

// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t), m;
  if (/^(?:quita|desactiva|apaga|cancela|termina) (?:el |mi |modo )?(?:silencio|no molestar)$|^ya (?:puedes|podes) (?:avisarme|hablarme|molestarme)$|^ya sali de (?:clase|la reunion|la clase)$/.test(n)) return { accion: 'quitar' };
  if (/^(?:mi |cual es mi |ver (?:mi |el )?)?(?:horario|hora) de silencio$|^cuando no me molestas$|^estoy en silencio$/.test(n)) return { accion: 'ver' };
  if ((m = n.match(/^(?:no me molestes|silencio|modo silencio|horario de silencio|no me avises(?: nada)?|silencia tus avisos)(?: (?:todos )?(?:los dias|cada noche|siempre))? (?:de|desde) (?:las? )?(.{1,25}?) (?:a|hasta) (?:las? )?(.{1,25})$/))) {
    var de = hora(m[1]), a = hora(m[2]);
    if (de === null || a === null || de === a) return { accion: 'mal' };
    return { accion: 'horario', de: de, a: a };
  }
  if ((m = n.match(/^(?:no me molestes|silencio|modo silencio|no me avises(?: nada)?|silencia tus avisos|callate) (?:por|durante|un rato de) (?:(una?|media|\d{1,3}) )?(hora|horas|minuto|minutos|min)$/))) {
    var q = m[1] === 'media' ? 0.5 : (!m[1] || m[1] === 'un' || m[1] === 'una') ? 1 : +m[1];
    var min = /^h/.test(m[2]) ? q * 60 : q;
    if (!(min >= 5 && min <= 24 * 60)) return { accion: 'mal' };
    return { accion: 'pausa', min: Math.round(min) };
  }
  if (/^(?:estoy|entro|voy a estar) en (?:clase|una reunion|reunion|el cine|un examen|examen)$/.test(n)) return { accion: 'pausa', min: 120, motivo: true };
  return null;
}

// PURO: ¿estamos en silencio ahora? (horario de cada día o pausa activa)
function enSilencio(cfg, ahora) {
  cfg = cfg || DEF; var d = ahora instanceof Date ? ahora : new Date(ahora || Date.now());
  if (cfg.hasta && d.getTime() < cfg.hasta) return true;
  var m = d.getHours() * 60 + d.getMinutes(), de = cfg.de, a = cfg.a;
  if (de == null || a == null || de === a) return false;
  return de < a ? (m >= de && m < a) : (m >= de || m < a);   // cruza la medianoche
}

// PURO: aplica el comando sobre la config; devuelve { cfg, texto }
function aplicar(cfg, c, ahora) {
  cfg = Object.assign({}, DEF, cfg || {}); var t = ahora instanceof Date ? ahora.getTime() : (ahora || Date.now());
  var nota = '\nTus recordatorios con hora y las alertas de estafas siguen llegando.';
  c = c || { accion: 'mal' };   // frase no entendida (parsear devolvió null): respuesta de ayuda, no un error
  if (c.accion === 'horario') {
    cfg.de = c.de; cfg.a = c.a;
    return { cfg: cfg, texto: '🔕 Listo: de ' + texto12(c.de) + ' a ' + texto12(c.a) + ' no te interrumpo con avisos míos. Lo que surja te lo doy junto después.' + nota };
  }
  if (c.accion === 'pausa') {
    cfg.hasta = t + c.min * 60000;
    var dur = c.min % 60 === 0 ? (c.min / 60 === 1 ? '1 hora' : c.min / 60 + ' horas') : c.min === 30 ? 'media hora' : c.min + ' minutos';
    return { cfg: cfg, texto: '🔕 Silencio por ' + dur + ' (hasta las ' + texto12(new Date(cfg.hasta).getHours() * 60 + new Date(cfg.hasta).getMinutes()) + ').' + (c.motivo ? ' Suerte.' : '') + ' Te guardo lo que surja. «quita el silencio» para volver antes.' + nota };
  }
  if (c.accion === 'quitar') {
    var habia = cfg.hasta && t < cfg.hasta; cfg.hasta = 0;
    return { cfg: cfg, texto: habia ? (enSilencio(cfg, t) ? '🔔 Pausa terminada. Igual es tu horario de silencio (hasta las ' + texto12(cfg.a) + '); ahí sigo callada.' : '🔔 Pausa terminada: vuelvo a avisarte.') : '🔔 No estabas en una pausa. Tu horario de silencio de cada día sigue de ' + texto12(cfg.de) + ' a ' + texto12(cfg.a) + ' (cámbialo con «no me molestes de 10 pm a 6 am»).' };
  }
  if (c.accion === 'ver') {
    var p = cfg.hasta && t < cfg.hasta ? '\nAhora estás en pausa hasta las ' + texto12(new Date(cfg.hasta).getHours() * 60 + new Date(cfg.hasta).getMinutes()) : '';
    return { cfg: cfg, texto: '🔕 Cada día no te interrumpo de ' + texto12(cfg.de) + ' a ' + texto12(cfg.a) + p + '\nCámbialo: «no me molestes de 10 pm a 6 am» · Un rato: «silencio por 2 horas».' };
  }
  return { cfg: cfg, texto: 'No entendí las horas. Prueba: «no me molestes de 10 pm a 6 am» o «silencio por 2 horas».' };
}

function leer() { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch (e) { return Object.assign({}, DEF); } }
function guardar(cfg) { try { localStorage.setItem(CLAVE, JSON.stringify(cfg)); } catch (e) {} }
function hacer(c, ahora) { var r = aplicar(leer(), c, ahora); guardar(r.cfg); return r.texto; }
function ahoraEnSilencio(ahora) { return enSilencio(leer(), ahora); }

var API = { parsear: parsear, hora: hora, texto12: texto12, enSilencio: enSilencio, aplicar: aplicar, hacer: hacer, ahoraEnSilencio: ahoraEnSilencio, DEF: DEF };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiSilencio = API;
})();
