// Menú de la semana sin internet ni cerebro (idea del planificador de comidas de Yuvomi, github.com/ulsklyc/yuvomi):
//   «el lunes cocino lomo saltado» · «menú del martes: ají de gallina» · «menú: lunes tallarines, martes ceviche»
//   «qué cocino hoy» / «qué almuerzo mañana» · «mi menú» / «menú de la semana» · «arma mi menú de la semana»
//   «borra el menú del lunes» · «borra el menú»
// Se guarda en el celular (localStorage 'asagi-menu'); nada sale del teléfono.
(function () {
'use strict';
var CLAVE = 'asagi-menu';
var DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
var BONITO = { domingo: 'Domingo', lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado' };
var ORDEN = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
// ideas de casa (cuando no hay nada anotado)
var IDEAS = ['lomo saltado', 'ají de gallina', 'arroz con pollo', 'tallarines rojos', 'seco de res con frejoles', 'causa limeña',
  'tacu tacu', 'pollo al horno con papas', 'estofado de pollo', 'arroz chaufa', 'olluquito con charqui', 'menestrón',
  'pescado frito con arroz', 'tallarín saltado', 'carapulcra', 'sopa de quinua', 'papa a la huancaína con arroz', 'lentejas con arroz'];
var DIA_RE = '(lunes|martes|miercoles|jueves|viernes|sabado|domingo|hoy|manana)';
var MENU = '(?:el |mi )?menu';

function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(); }
// texto original (con tildes) de la parte que coincide en el normalizado
function orig(t, parteNorm) {
  var o = String(t || '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
function diaDe(palabra, hoy) {
  hoy = hoy || new Date();
  if (palabra === 'hoy') return DIAS[hoy.getDay()];
  if (palabra === 'manana') return DIAS[(hoy.getDay() + 1) % 7];
  return palabra;
}
function plato(s) { return String(s || '').replace(/^(?:un|una|el|la|los|las|unos|unas)\s+/i, '').replace(/\s+/g, ' ').trim().slice(0, 60); }

// PURO: entiende la frase o devuelve null.
function parsear(t, hoy) {
  var n = norm(t), m;
  if (!n) return null;
  if (/^(?:mi menu|menu de (?:la|esta) semana|mi menu de (?:la|esta) semana|ver (?:el |mi )?menu|que (?:hay|tengo) en (?:el |mi )?menu|que cocino (?:esta|la) semana)$/.test(n)) return { tipo: 'ver' };
  if (/^(?:arma(?:me)?|haz(?:me)?|sugiereme|propon(?:me)?|organiza(?:me)?) (?:el |mi |un )?menu(?: de (?:la|esta) semana| semanal)?$/.test(n)) return { tipo: 'armar' };
  if (new RegExp('^(?:borra|limpia|quita|vacia|elimina) ' + MENU + '(?: de (?:la|esta) semana)?$').test(n)) return { tipo: 'borrar' };
  if ((m = n.match(new RegExp('^(?:borra|quita|elimina) ' + MENU + ' del? ' + DIA_RE + '$')))) return { tipo: 'borrar', dia: diaDe(m[1], hoy) };
  if ((m = n.match(new RegExp('^que (?:cocino|almuerzo|ceno|como|hay de (?:almuerzo|comer|comida)|toca (?:cocinar|almorzar|comer))(?: (?:el )?' + DIA_RE + ')?$')))) return { tipo: 'dia', dia: diaDe(m[1] || 'hoy', hoy) };
  // «menú: lunes tallarines, martes ceviche» (varios días a la vez)
  if ((m = n.match(/^(?:mi )?menu(?: de (?:la|esta) semana)?\s*:\s*(.{4,400})$/))) {
    var trozos = orig(t, m[1]).split(/\s*[,;]\s*|\s+y\s+(?=(?:el\s+)?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b)/i), platos = {};
    trozos.forEach(function (x) {
      var k = x.match(/^(?:el\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|hoy|ma[nñ]ana)\s*:?\s+(.{2,60})$/i);
      if (k) platos[diaDe(norm(k[1]), hoy)] = plato(k[2]);
    });
    if (Object.keys(platos).length) return { tipo: 'poner', platos: platos };
  }
  // «menú del lunes: lomo saltado» · «el lunes cocino lomo saltado» · «mañana almuerzo ceviche»
  if ((m = n.match(new RegExp('^' + MENU + ' (?:del?|para el) ' + DIA_RE + '\\s*:?\\s+(?:es |sera )?(.{2,60})$')))) { var p1 = {}; p1[diaDe(m[1], hoy)] = plato(orig(t, m[2])); return { tipo: 'poner', platos: p1 }; }
  if ((m = n.match(new RegExp('^(?:el )?' + DIA_RE + ' (?:cocino|cocinare|almuerzo|almorzamos|comemos|toca) (.{2,60})$')))) { var p2 = {}; p2[diaDe(m[1], hoy)] = plato(orig(t, m[2])); return { tipo: 'poner', platos: p2 }; }
  return null;
}

function ideas(menu, cuantas, semilla) {
  var usados = Object.keys(menu || {}).map(function (k) { return norm(menu[k]); });
  var libres = IDEAS.filter(function (x) { return usados.indexOf(norm(x)) < 0; });
  if (!libres.length) libres = IDEAS.slice();
  var out = [], s = Math.abs(semilla || 0);
  for (var i = 0; i < cuantas && libres.length; i++) out.push(libres.splice((s + i * 7) % libres.length, 1)[0]);
  return out;
}
function lista(menu) {
  return ORDEN.map(function (d) { return menu[d] ? '• ' + BONITO[d] + ': ' + menu[d] : null; }).filter(Boolean).join('\n');
}

// PURO: aplica la orden al menú y devuelve { menu, texto }.
function aplicar(menu, c, hoy) {
  hoy = hoy || new Date();
  menu = Object.assign({}, menu || {});
  var semilla = Math.floor(hoy.getTime() / 86400000);
  if (c.tipo === 'poner') {
    var ks = Object.keys(c.platos);
    ks.forEach(function (d) { menu[d] = c.platos[d]; });
    return { menu: menu, texto: '🍲 Anotado: ' + ks.map(function (d) { return BONITO[d] + ' → ' + c.platos[d]; }).join(', ') + '. Di «mi menú» para verlo todo.' };
  }
  if (c.tipo === 'borrar') {
    if (c.dia) { var habia = !!menu[c.dia]; delete menu[c.dia]; return { menu: menu, texto: habia ? '🗑 Quité el menú del ' + BONITO[c.dia].toLowerCase() + '.' : 'El ' + BONITO[c.dia].toLowerCase() + ' no tenía nada anotado.' }; }
    return { menu: {}, texto: '🧹 Menú de la semana borrado.' };
  }
  if (c.tipo === 'armar') {
    var vacios = ORDEN.filter(function (d) { return !menu[d]; });
    if (!vacios.length) return { menu: menu, texto: '🍲 Tu semana ya está completa:\n' + lista(menu) + '\nCambia un día con «el martes cocino …».' };
    var ps = ideas(menu, vacios.length, semilla);
    vacios.forEach(function (d, i) { if (ps[i]) menu[d] = ps[i]; });
    return { menu: menu, texto: '🍲 Te armé la semana (los días que ya tenías no los toqué):\n' + lista(menu) + '\nCambia el que no te guste: «el jueves cocino …».' };
  }
  if (c.tipo === 'dia') {
    var cual = c.dia === DIAS[hoy.getDay()] ? 'Hoy' : c.dia === DIAS[(hoy.getDay() + 1) % 7] ? 'Mañana' : 'El ' + BONITO[c.dia].toLowerCase();
    if (menu[c.dia]) return { menu: menu, texto: '🍲 ' + cual + ' toca: ' + menu[c.dia] + '.' };
    return { menu: menu, texto: '🍲 ' + cual + ' no tiene nada anotado. Ideas: ' + ideas(menu, 3, semilla + DIAS.indexOf(c.dia)).join(', ') +
      '.\nPara guardarlo: «el ' + BONITO[c.dia].toLowerCase() + ' cocino …» (o «arma mi menú de la semana»).' };
  }
  var hay = lista(menu);
  return { menu: menu, texto: hay ? '🍲 Menú de la semana:\n' + hay : '🍲 Aún no tienes menú. Di «el lunes cocino lomo saltado» o «arma mi menú de la semana» y te propongo uno.' };
}

function leer() { try { var m = JSON.parse(localStorage.getItem(CLAVE) || '{}'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; } }
function guardar(m) { try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {} }
function hacer(c) { var r = aplicar(leer(), c, new Date()); if (c.tipo !== 'ver' && c.tipo !== 'dia') guardar(r.menu); return r.texto; }
// para el resumen del día: el plato de hoy ('' si no hay)
function hoyToca(hoy) { hoy = hoy || new Date(); return leer()[DIAS[hoy.getDay()]] || ''; }

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, hoyToca: hoyToca };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiMenu = API;
})();
