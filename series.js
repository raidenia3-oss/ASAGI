// Mis series y anime: en qué capítulo voy (idea de los «watchlist» offline como MovieMate / Kairo).
// Todo local (localStorage), sin internet ni cerebro, casi nada de RAM. Solo anota; no busca ni reproduce nada.
//   «anota la serie Frieren» · «empecé a ver One Piece»
//   «voy en el capítulo 12 de Frieren» · «vi otro capítulo de Frieren» (suma 1)
//   «en qué capítulo voy de Frieren» · «mis series» · «terminé Frieren» · «borra la serie Frieren»
(function () {
'use strict';
var CLAVE = 'asagi-series';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,«»"]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function limpio(t) { return String(t || '').replace(/[¿?¡!.,«»"]+/g, ' ').replace(/\s+/g, ' ').trim(); }

function mem() { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); } }; }
function almacen(s) { if (s) return s; try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) {} return mem(); }
function cargar(s) { try { var l = JSON.parse(almacen(s).getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
// devuelve false si el celular no dejó guardar (memoria llena, modo privado…): así no decimos «anotada» en falso
function guardar(l, s) { try { almacen(s).setItem(CLAVE, JSON.stringify(l)); return true; } catch (e) { return false; } }
var MAX = 80;
var LLENO = '📺 Ya tienes ' + MAX + ' series anotadas. Borra una que ya no sigas («borra la serie …») y vuelve a intentarlo.';
var NO_GUARDO = '⚠ No pude guardarlo en el celular (¿memoria llena?). Inténtalo otra vez.';
function buscar(l, nombre) {
  var n = norm(nombre); if (!n) return null;
  var exacta = l.find(function (x) { return norm(x.nombre) === n; });
  if (exacta) return exacta;
  // abreviado («Shingeki» → «Shingeki no Kyojin») solo si hay UNA sola que empiece así; nunca al revés
  // (antes «Naruto Shippuden» caía en «Naruto»)
  var pref = l.filter(function (x) { return norm(x.nombre).indexOf(n + ' ') === 0; });
  return pref.length === 1 ? pref[0] : null;
}

// Frase → orden. Devuelve null si no es de series (para no robarle frases a otros módulos).
var CAP = '(?:cap(?:itulo)?s?|episodio|ep)';
// el nombre sale del texto original (con mayúsculas y tildes): son las últimas N palabras
function original(texto, n) { var w = limpio(texto).split(' '), k = String(n).split(' ').length; return w.slice(Math.max(0, w.length - k)).join(' '); }
function parsear(texto, s) {
  var c = parsear0(texto);
  // «terminé Frieren» (sin «la serie»): solo si Frieren está anotada, para no robarle «terminé la tarea» a otros
  if (c && c.soloSiExiste) { if (!buscar(cargar(s), c.nombre)) return null; delete c.soloSiExiste; }
  if (c && c.nombre) c.nombre = original(texto, c.nombre) || c.nombre;
  return c;
}
function parsear0(texto) {
  var t = norm(texto), m;
  if (!t || t.length > 140) return null;
  if (/^(?:mis series|mis animes?|que series? (?:estoy viendo|veo)|que estoy viendo|series que (?:estoy viendo|veo))$/.test(t)) return { accion: 'lista' };
  if ((m = /^(?:anota|agrega|apunta|guarda) (?:la serie|el anime|la novela|el dorama) (.+)$/.exec(t)) || (m = /^empece a ver (?:la serie |el anime )?(.+)$/.exec(t))) return { accion: 'nueva', nombre: m[1] };
  if ((m = new RegExp('^(?:voy|estoy|me quede) (?:en|por) el ' + CAP + ' (\\d{1,4}) (?:de|en) (.+)$').exec(t))) return { accion: 'poner', cap: +m[1], nombre: m[2] };
  if ((m = new RegExp('^(?:vi|termine de ver|acabo de ver) (?:otro|el|un) ' + CAP + ' (?:mas )?(?:de|en) (.+)$').exec(t))) return { accion: 'sumar', nombre: m[1] };
  if ((m = new RegExp('^(?:en )?que ' + CAP + ' voy (?:de|en|con) (.+)$').exec(t))) return { accion: 'ver', nombre: m[1] };
  if ((m = /^(?:termine|acabe) (?:la serie |el anime |de ver la serie |de ver el anime )(.+)$/.exec(t))) return { accion: 'fin', nombre: m[1] };
  if ((m = /^(?:borra|quita|elimina) (?:la serie|el anime) (.+)$/.exec(t))) return { accion: 'borrar', nombre: m[1] };
  if ((m = /^(?:termine|acabe) (?:de ver )?(.+)$/.exec(t))) return { accion: 'fin', nombre: m[1], soloSiExiste: true };
  return null;
}

function fila(x) { return '• ' + x.nombre + (x.fin ? ' — ✔ terminada' : x.cap ? ' — cap. ' + x.cap : ' — sin empezar'); }

// Aplica la orden y devuelve el texto para el chat.
function ejecutar(c, s, ahora) {
  var l = cargar(s), x, t = ahora || Date.now();
  if (c.accion === 'lista') {
    if (!l.length) return '📺 Aún no anotas series. Di «anota la serie Frieren» o «voy en el capítulo 12 de One Piece».';
    var viendo = l.filter(function (y) { return !y.fin; }), listas = l.filter(function (y) { return y.fin; });
    return '📺 Tus series' + (viendo.length ? ' (' + viendo.length + ' viendo)' : '') + ':\n' + viendo.concat(listas).map(fila).join('\n') +
      '\n¿Viste otro? «vi otro capítulo de ' + (viendo.length ? viendo[0].nombre : '…') + '».';
  }
  x = buscar(l, c.nombre);
  if (c.accion === 'nueva') {
    if (x) return '📺 Ya tenía ' + x.nombre + ' (' + (x.fin ? 'terminada' : x.cap ? 'cap. ' + x.cap : 'sin empezar') + ').';
    if (l.length >= MAX) return LLENO;   // antes se borraba la más vieja sin avisar
    x = { nombre: limpio(c.nombre), cap: 0, fin: false, t: t };
    l.unshift(x); if (!guardar(l, s)) return NO_GUARDO;
    return '📺 Anotada: ' + x.nombre + '. Cuando veas uno, di «vi otro capítulo de ' + x.nombre + '».';
  }
  if (c.accion === 'poner' || c.accion === 'sumar') {
    if (!x) { if (l.length >= MAX) return LLENO; x = { nombre: limpio(c.nombre), cap: 0, fin: false, t: t }; l.unshift(x); }
    x.cap = c.accion === 'poner' ? Math.max(0, c.cap) : (x.cap || 0) + 1;
    var reabierta = !!x.fin;
    x.fin = false; x.t = t;
    l = [x].concat(l.filter(function (y) { return y !== x; })); if (!guardar(l, s)) return NO_GUARDO;
    return '📺 ' + x.nombre + ': vas en el capítulo ' + x.cap + '. Te toca el ' + (x.cap + 1) + '.' +
      (reabierta ? ' (La tenías terminada: la volví a poner como «viendo».)' : '');
  }
  if (!x) return '📺 No tengo ' + limpio(c.nombre) + ' anotada. Di «mis series» para ver cuáles tengo.';
  if (c.accion === 'ver') return '📺 ' + x.nombre + (x.fin ? ': ya la terminaste.' : x.cap ? ': vas en el capítulo ' + x.cap + '. Te toca el ' + (x.cap + 1) + '.' : ': aún no empiezas, te toca el 1.');
  if (c.accion === 'fin') { x.fin = true; x.t = t; if (!guardar(l, s)) return NO_GUARDO; return '🎉 ' + x.nombre + ' terminada' + (x.cap ? ' (' + x.cap + (x.cap === 1 ? ' capítulo)' : ' capítulos)') : '') + '.'; }
  if (c.accion === 'borrar') { if (!guardar(l.filter(function (y) { return y !== x; }), s)) return NO_GUARDO; return '🗑 Quité ' + x.nombre + ' de tus series.'; }
  return null;
}

var API = { parsear: parsear, ejecutar: ejecutar, cargar: cargar, _mem: mem };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiSeries = API;
})();
