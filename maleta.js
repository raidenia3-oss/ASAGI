// Listas para llevar (idea de «Packing lists» de Trail Sense, kylecorry31/Trail-Sense): listas con nombre que se
// reusan en cada viaje o salida. Sin internet ni cerebro; se guardan en el celular (localStorage 'asagi-maleta').
//   «lista para la playa: toalla, bloqueador y lentes»   (crea o reemplaza la lista «playa»)
//   «agrega cargador a la lista de viaje»                 (añade a una lista)
//   «qué llevo a la playa» / «lista de playa»            (la muestra con ✓ / ○)
//   «ya empaqué la toalla» / «ya tengo bloqueador»       (marca en la última lista vista)
//   «reinicia la lista de playa»                         (desmarca todo para el próximo viaje)
//   «mis listas para llevar» · «borra la lista de playa»
(function () {
'use strict';
var CLAVE = 'asagi-maleta', ULT = 'asagi-maleta-ult';
var RESERVADAS = /^(?:compras?|mercado|super|pendientes?|tareas?|deseos?|regalos?|la compra|mis compras|reproduccion|canciones|musica|contactos|apps|aplicaciones)$/;
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(); }
function separar(s) {
  return String(s || '').split(/\s*,\s*|\s*;\s*|\s+y\s+|\s+e\s+(?=[iy])/i)
    .map(function (x) { return x.replace(/^(?:un|una|unos|unas|el|la|los|las|mi|mis)\s+/i, '').trim(); })
    .filter(function (x) { return x.length > 0 && x.length <= 40; }).slice(0, 40);
}
function nombre(s) { return norm(s).replace(/^(?:el|la|los|las|mi|un|una)\s+/, '').replace(/^(?:viaje|salida|paseo) (?:a|al|a la|de) /, '').trim(); }
// texto original (con tildes) que corresponde a la parte del normalizado
function orig(t, parteNorm) {
  var o = String(t || '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
var PARA = '(?:para|pa|de) (?:el |la |los |las |mi )?';

// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t), m, nm;
  if (/^(?:mis listas(?: para llevar| de viaje)?|que listas tengo|listas para llevar)$/.test(n)) return { tipo: 'listas' };
  // crear: «lista para la playa: toalla, bloqueador» / «haz una lista para el viaje con cargador y ropa»
  if ((m = n.match(/^(?:haz |crea |arma |hazme )?(?:una )?lista (?:para|pa) (?:el |la |los |las |mi )?([a-z0-9ñ ]{2,30}?)(?::| con | de cosas:? )(.+)$/))) {
    nm = nombre(m[1]); if (RESERVADAS.test(nm)) return null;
    return { tipo: 'crear', lista: nm, cosas: separar(orig(t, m[2])) };
  }
  // agregar: «agrega cargador a la lista de viaje» / «añade bloqueador a lo de la playa»
  if ((m = n.match(/^(?:agrega|anade|suma|pon|mete|anota) (.+?) (?:a|en) (?:la |mi )?(?:lista|maleta|mochila) (?:de|para|pa) (?:el |la |mi )?([a-z0-9ñ ]{2,30})$/))) {
    nm = nombre(m[2]); if (RESERVADAS.test(nm)) return null;
    return { tipo: 'agregar', lista: nm, cosas: separar(orig(t, m[1])) };
  }
  if ((m = n.match(/^(?:reinicia|reinicia la|desmarca|vuelve a empezar|resetea) (?:la |mi )?(?:lista|maleta) (?:de|para|pa) (?:el |la |mi )?([a-z0-9ñ ]{2,30})$/))) { nm = nombre(m[1]); return RESERVADAS.test(nm) ? null : { tipo: 'reiniciar', lista: nm }; }
  if ((m = n.match(/^(?:borra|elimina) (?:la |mi )?(?:lista|maleta) (?:de|para|pa) (?:el |la |mi )?([a-z0-9ñ ]{2,30})$/))) { nm = nombre(m[1]); return RESERVADAS.test(nm) ? null : { tipo: 'borrar', lista: nm }; }
  // ver: «qué llevo a la playa» / «lista de viaje» / «muéstrame la lista para la playa»
  if ((m = n.match(/^(?:que (?:llevo|tengo que llevar|me llevo|empaco) (?:a|al|para|pa) (?:el |la |los |las |mi )?|(?:muestrame |ver |mi )?(?:la )?(?:lista|maleta|mochila) (?:de|para|pa) (?:el |la |mi )?)([a-z0-9ñ ]{2,30})$/))) {
    nm = nombre(m[1]); return RESERVADAS.test(nm) ? null : { tipo: 'ver', lista: nm };
  }
  if ((m = n.match(/^ya (?:empaque|guarde|meti|tengo|puse) (.+)$/))) return { tipo: 'marcar', cosas: separar(orig(t, m[1])) };
  return null;
}

function tiene(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
// nombre exacto; si no, una lista cuyo nombre empieza por él («playa» → «playa de arena»)
function hallar(listas, nm) {
  if (!nm) return null;
  if (tiene(listas, nm)) return nm;
  var ks = Object.keys(listas);
  for (var i = 0; i < ks.length; i++) if (ks[i].indexOf(nm) === 0 || nm.indexOf(ks[i]) === 0) return ks[i];
  return null;
}
function mostrar(nm, items) {
  var f = items.filter(function (x) { return !x.hecho; }).length;
  return '🎒 Lista para ' + nm + (items.length ? ' (' + (f ? f + ' por empacar' : 'todo listo ✓') + '):\n' : ' (vacía)') +
    items.map(function (x) { return (x.hecho ? '✓ ' : '○ ') + x.texto; }).join('\n') +
    (f ? '\nCuando lo metas, dime «ya empaqué ' + items.filter(function (x) { return !x.hecho; })[0].texto + '».' : (items.length ? '\nPara el próximo viaje: «reinicia la lista de ' + nm + '».' : ''));
}

// PURO: aplica el comando a { listas, ult } y devuelve { estado, texto }.
function aplicar(est, c) {
  var L = Object.create(null), ult = est && est.ult || '', ks;   // sin prototipo: «constructor» es un nombre más
  Object.keys((est && est.listas) || {}).forEach(function (k) { if (Array.isArray(est.listas[k])) L[k] = est.listas[k].map(function (x) { return { texto: x.texto, hecho: !!x.hecho }; }); });
  // crear y borrar solo con el nombre exacto: nunca pisar ni borrar otra lista que empiece igual
  var exacto = c.tipo === 'crear' || c.tipo === 'borrar';
  var nm = c.lista ? (exacto ? c.lista : (hallar(L, c.lista) || c.lista)) : (hallar(L, ult) || '');
  function fin(txt) { return { estado: { listas: L, ult: ult }, texto: txt }; }
  if (c.tipo === 'listas') {
    ks = Object.keys(L);
    if (!ks.length) return fin('🎒 Aún no tienes listas para llevar. Ejemplo: «lista para la playa: toalla, bloqueador y lentes».');
    return fin('🎒 Tus listas: ' + ks.map(function (k) { return k + ' (' + L[k].length + ')'; }).join(', ') + '.\nÁbrela con «qué llevo a ' + ks[0] + '».');
  }
  if (c.tipo === 'crear') {
    if (!c.cosas.length) return fin('Dime qué va en la lista. Ejemplo: «lista para la playa: toalla y bloqueador».');
    var vist = {}; L[nm] = c.cosas.filter(function (x) { var k = norm(x); if (vist[k]) return false; vist[k] = 1; return true; }).map(function (x) { return { texto: x, hecho: false }; });
    ult = nm; return fin('Guardada ✓\n' + mostrar(nm, L[nm]));
  }
  if (c.tipo === 'agregar') {
    if (!L[nm]) L[nm] = [];
    var vistos = Object.create(null); L[nm].forEach(function (o) { vistos[norm(o.texto)] = 1; });
    var nuevas = c.cosas.filter(function (x) { var k = norm(x); if (!k || vistos[k]) return false; vistos[k] = 1; return true; });
    nuevas.forEach(function (x) { L[nm].push({ texto: x, hecho: false }); });
    ult = nm; return fin(nuevas.length ? 'Añadido a la lista de ' + nm + ': ' + nuevas.join(', ') + '.\nVerla: «qué llevo a ' + nm + '».' : 'Eso ya estaba en la lista de ' + nm + '.');
  }
  if (!tiene(L, nm)) {
    if (c.tipo === 'marcar') return fin('Primero abre una lista, por ejemplo «qué llevo a la playa».');
    return fin('No tengo una lista para ' + (c.lista || 'eso') + '. Créala así: «lista para ' + (c.lista || 'la playa') + ': toalla, bloqueador».');
  }
  if (c.tipo === 'ver') { ult = nm; return fin(mostrar(nm, L[nm])); }
  if (c.tipo === 'reiniciar') { L[nm].forEach(function (x) { x.hecho = false; }); ult = nm; return fin('Listo, la lista de ' + nm + ' quedó desmarcada para el próximo viaje (' + L[nm].length + ' cosas).'); }
  if (c.tipo === 'borrar') { delete L[nm]; if (ult === nm) ult = ''; return fin('Borré la lista de ' + nm + '.'); }
  if (c.tipo === 'marcar') {
    var hechas = [], nohay = [];
    c.cosas.forEach(function (x) {
      // primero el nombre exacto; si no, un ítem que contenga lo dicho como palabra completa («bloqueador» → «bloqueador solar»).
      // Nunca al revés: «crema de manos» no marca «crema».
      var k = norm(x), pal = function (a, b) { return (' ' + a + ' ').indexOf(' ' + b + ' ') >= 0; };
      var it = k && (L[nm].find(function (o) { return norm(o.texto) === k; }) ||
        L[nm].find(function (o) { var on = norm(o.texto); return on && !o.hecho && pal(on, k); }));
      if (it) { it.hecho = true; hechas.push(it.texto); } else nohay.push(x);
    });
    var f = L[nm].filter(function (x) { return !x.hecho; });
    var t = hechas.length ? '✓ ' + hechas.join(', ') + '.' : '';
    if (nohay.length) t += (t ? ' ' : '') + 'No está en la lista de ' + nm + ': ' + nohay.join(', ') + '.';
    t += f.length ? '\nFalta: ' + f.map(function (x) { return x.texto; }).join(', ') + '.' : '\n🎉 ¡Todo empacado para ' + nm + '!';
    return fin(t);
  }
  return fin('');
}

function leer() { try { return { listas: JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}, ult: localStorage.getItem(ULT) || '' }; } catch (e) { return { listas: {}, ult: '' }; } }
function guardar(e) { try { localStorage.setItem(CLAVE, JSON.stringify(e.listas)); localStorage.setItem(ULT, e.ult || ''); } catch (x) {} }
function hacer(c) { var r = aplicar(leer(), c); guardar(r.estado); return r.texto; }

// ¿hay una lista abierta? (para que «ya tengo …» solo se tome como empacar si de verdad estás armando una maleta)
function activa() { var e = leer(); return !!(e.ult && tiene(e.listas, e.ult)); }
// La frase que de verdad atiende este módulo (o null): «ya tengo …» solo cuenta con una lista abierta.
function toma(t) { var c = parsear(t); return c && (c.tipo !== 'marcar' || activa()) ? c : null; }

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, separar: separar, activa: activa, toma: toma };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiMaleta = API;
})();
