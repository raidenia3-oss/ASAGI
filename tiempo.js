// ASAGI - En qué se te va el tiempo (idea del registro de tiempo de Super Productivity, app libre y sin nube).
// Sin internet, sin cerebro, casi sin RAM: solo anota inicio y fin en el celular.
//   «empiezo a estudiar» · «me pongo a trabajar en la tesis»  -> empieza a contar
//   «terminé» · «ya acabé» · «para el tiempo»                  -> deja de contar (solo si estaba contando)
//   «qué estoy haciendo» · «cuánto llevo»                      -> lo que cuenta ahora
//   «cuánto estudié hoy» · «cuánto trabajé esta semana»        -> total de esa actividad
//   «mi tiempo esta semana» · «en qué se me fue el tiempo hoy» -> todo, por actividad
//   «borra el último tiempo»
// Lo que decide es PURO (parsear / aplicar); guardar en localStorage lo hace el envoltorio de abajo.
(function () {
'use strict';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:]+/g, '').replace(/\s+/g, ' ').trim(); }
var PERIODO = '(hoy|ayer|esta semana|la semana|este mes|el mes)';
// pasados que NO son actividades (los usan los gastos y las cuentas)
var NO_ACT = /^(gaste|pague|ahorre|cobre|gane|deposite|yapee|plinee|recibi|transferi|debi|costo|cuesta|sale|vale|mide|pesa|falta|queda)$/;

function periodoDe(p) { p = p || 'hoy'; return /semana/.test(p) ? 'semana' : /mes/.test(p) ? 'mes' : p; }

// «empiezo a estudiar» -> {accion:'empezar', que:'estudiar'}. PURO.
function parsear(texto, contando) {
  var n = norm(texto), m;
  if (!n) return null;
  if ((m = n.match(/^(?:ya )?(?:empiezo|empece|comienzo|comence|inicio|arranco|me pongo|me puse) a ([a-znñ ]{3,60})$/))) {
    var que = m[1].trim(), v = que.split(' ')[0];
    if (/(?:ar|er|ir)$/.test(v) && !/^(?:sentir|doler|llover|preocupar|aburrir|cansar)/.test(v)) return { accion: 'empezar', que: que };
  }
  if (/^(?:para|deten|pausa|corta) el (?:tiempo|cronometro de actividad)$|^deja de contar(?: el tiempo)?$/.test(n)) return { accion: 'terminar' };
  if (contando && /^(?:ya )?(?:termine|acabe|pare)(?: (?:de|con) [a-zñ ]{2,60})?$/.test(n)) return { accion: 'terminar' };
  if (/^(?:que estoy haciendo|cuanto (?:tiempo )?llevo(?: [a-zñ ]{2,40})?)$/.test(n)) return { accion: 'ahora' };
  if (/^borra (?:el )?ultimo (?:tiempo|registro de tiempo)$/.test(n)) return { accion: 'borrar' };
  if ((m = n.match(new RegExp('^(?:mi tiempo|mis tiempos|en que (?:se me fue|use|gaste) (?:el|mi) tiempo|registro de tiempo)(?: (?:de )?' + PERIODO + ')?$')))) return { accion: 'resumen', periodo: periodoDe(m[1]) };
  if ((m = n.match(new RegExp('^cuanto tiempo (?:le )?(?:dedique|invert[i]|puse) (?:a|en) (?:la |el |los |las )?([a-z0-9ñ ]{2,40}?)(?: ' + PERIODO + ')?$')))) return { accion: 'resumen', periodo: periodoDe(m[2]), filtro: m[1].trim() };
  if ((m = n.match(new RegExp('^cuanto (?:tiempo )?(?:he )?([a-zñ]{3,20}[ei])(?: ' + PERIODO + ')?$')))) {
    var w = m[1];
    if (NO_ACT.test(w)) return null;
    var raiz = /e$/.test(w) ? w.slice(0, -1).replace(/qu$/, 'c').replace(/gu$/, 'g').replace(/c$/, 'z') : w.slice(0, -1);
    return { accion: 'resumen', periodo: periodoDe(m[2]), raiz: raiz, nombre: /e$/.test(w) ? raiz + 'ar' : raiz + 'er' };
  }
  return null;
}

function inicioDe(periodo, ahora) {
  var d = new Date(ahora); d.setHours(0, 0, 0, 0);
  if (periodo === 'ayer') return d.getTime() - 864e5;
  if (periodo === 'semana') { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  if (periodo === 'mes') { d.setDate(1); return d.getTime(); }
  return d.getTime();
}
function finDe(periodo, ahora) { if (periodo === 'ayer') { var d = new Date(ahora); d.setHours(0, 0, 0, 0); return d.getTime(); } return ahora; }
function dur(ms) {
  var min = Math.round(ms / 6e4);
  if (min < 1) return 'menos de 1 min';
  var h = Math.floor(min / 60), r = min % 60;
  return h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min';
}
function hora12(ms) {
  var d = new Date(ms), h = d.getHours(), mi = d.getMinutes();
  return ((h % 12) || 12) + ':' + (mi < 10 ? '0' : '') + mi + (h < 12 ? ' a. m.' : ' p. m.');
}
var NOMBRE_P = { hoy: 'hoy', ayer: 'ayer', semana: 'esta semana', mes: 'este mes' };
function coincide(que, c) {
  if (c.filtro) return que.indexOf(c.filtro) >= 0;
  if (c.raiz) { var v = que.split(' ')[0]; return c.raiz.length >= 3 ? v.indexOf(c.raiz) === 0 : v === c.nombre; }
  return true;
}

// Aplica la orden al estado {activa, hechos}. Devuelve {estado, texto}. PURO.
function aplicar(est, c, ahora) {
  est = { activa: est && est.activa || null, hechos: (est && est.hechos || []).slice() };
  var t;
  if (c.accion === 'empezar') {
    var antes = '';
    if (est.activa) { est.hechos.push({ que: est.activa.que, desde: est.activa.desde, hasta: ahora }); antes = 'Cerré “' + est.activa.que + '” (' + dur(ahora - est.activa.desde) + '). '; }
    est.activa = { que: c.que, desde: ahora };
    t = '⏱ ' + antes + 'Cuento tu tiempo en “' + c.que + '” desde las ' + hora12(ahora) + ' — di «terminé» cuando acabes.';
  } else if (c.accion === 'terminar') {
    if (!est.activa) t = '⏱ No estaba contando nada. Di «empiezo a estudiar» (o lo que vayas a hacer).';
    else {
      var a = est.activa; est.hechos.push({ que: a.que, desde: a.desde, hasta: ahora }); est.activa = null;
      var hoyTot = sumar(est, { accion: 'resumen', periodo: 'hoy', filtro: a.que }, ahora).total;
      t = '✅ “' + a.que + '”: ' + dur(ahora - a.desde) + '.' + (hoyTot > ahora - a.desde + 3e4 ? ' Hoy llevas ' + dur(hoyTot) + ' en eso.' : '');
    }
  } else if (c.accion === 'ahora') {
    t = est.activa ? '⏱ Estás en “' + est.activa.que + '” desde las ' + hora12(est.activa.desde) + ' (' + dur(ahora - est.activa.desde) + ').' : '⏱ No estoy contando nada ahora.';
  } else if (c.accion === 'borrar') {
    if (est.activa) { t = '🗑 Quité “' + est.activa.que + '” (lo que estaba contando).'; est.activa = null; }
    else if (est.hechos.length) { var u = est.hechos.pop(); t = '🗑 Quité “' + u.que + '” (' + dur(u.hasta - u.desde) + ').'; }
    else t = '⏱ No hay nada que borrar.';
  } else {
    var s = sumar(est, c, ahora), np = NOMBRE_P[c.periodo] || c.periodo;
    var nombre = c.filtro || c.nombre;
    if (!s.total) t = '⏱ No tengo tiempo anotado' + (nombre ? ' de “' + nombre + '”' : '') + ' ' + np + '. Di «empiezo a ' + (c.nombre || 'estudiar') + '» y luego «terminé».';
    else if (nombre) t = '⏱ ' + np.charAt(0).toUpperCase() + np.slice(1) + ': ' + dur(s.total) + ' en ' + s.lista.map(function (x) { return '“' + x[0] + '”'; }).join(', ') + '.';
    else t = '⏱ ' + np.charAt(0).toUpperCase() + np.slice(1) + ': ' + dur(s.total) + ' en total\n' + s.lista.slice(0, 8).map(function (x) { return '• ' + x[0] + ': ' + dur(x[1]); }).join('\n');
  }
  if (est.hechos.length > 400) est.hechos = est.hechos.slice(-400);
  return { estado: est, texto: t };
}
function sumar(est, c, ahora) {
  var ini = inicioDe(c.periodo, ahora), fin = finDe(c.periodo, ahora), por = {}, total = 0;
  var todos = est.hechos.concat(est.activa ? [{ que: est.activa.que, desde: est.activa.desde, hasta: ahora }] : []);
  todos.forEach(function (h) {
    if (!coincide(h.que, c)) return;
    var ms = Math.min(h.hasta, fin) - Math.max(h.desde, ini);
    if (ms <= 0) return;
    por[h.que] = (por[h.que] || 0) + ms; total += ms;
  });
  return { total: total, lista: Object.keys(por).map(function (k) { return [k, por[k]]; }).sort(function (a, b) { return b[1] - a[1]; }) };
}

// ---- envoltorio con localStorage ----
var CLAVE = 'asagi-tiempo';
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
function contando() { return !!leer().activa; }
function ejecutar(c) {
  var r = aplicar(leer(), c, Date.now());
  try { localStorage.setItem(CLAVE, JSON.stringify(r.estado)); } catch (e) {}
  return r.texto;
}

var API = { parsear: parsear, aplicar: aplicar, contando: contando, ejecutar: ejecutar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiTiempo = API;
})();
