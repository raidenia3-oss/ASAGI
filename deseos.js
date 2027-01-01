// Lista de deseos y regalos, sin internet (idea de cmintey/wishlist: lo que quieres comprar o regalar, con precio).
//   «quiero comprar audífonos de 150 soles» · «anota en mis deseos una mochila»
//   «regalo para mamá: perfume 80 soles» · «mis deseos» · «regalos para mamá» · «qué le regalo a mamá»
//   «ya me compré audífonos» · «ya compré el regalo de mamá» · «quita mochila de mis deseos»
// Se guarda en el celular (localStorage 'asagi-deseos'); nada sale del teléfono.
(function () {
'use strict';
var CLAVE = 'asagi-deseos';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(); }
// El texto original con tildes para la parte que coincide en el normalizado (mismo largo).
function orig(t, parteNorm) {
  var o = String(t || '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
var DESEOS = '(?:mis deseos|mi lista de deseos|la lista de deseos|lista de deseos|deseos)';

// PURO: «audífonos de 150 soles» -> { texto: 'audífonos', precio: 150 }
function precioDe(s) {
  s = String(s || '').replace(/\.$/, '').trim();
  var m = s.match(/^(.*?)[\s,]*(?:(?:de|a|por|que cuesta|cuesta|en)\s+)?(?:s\/\.?\s*|S\/\.?\s*)?(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:soles|sol|lucas|s\/)?$/i);
  if (m && m[1].trim() && (/s\//i.test(s) || /(soles|sol|lucas)$/i.test(s) || /\s(de|a|por|cuesta|en)\s+(s\/\.?\s*)?\d/i.test(s))) {
    return { texto: limpiar(m[1]), precio: parseFloat(m[2].replace(',', '.')) };
  }
  return { texto: limpiar(s), precio: null };
}
function limpiar(x) { return String(x || '').replace(/^(?:un|una|unos|unas|el|la|los|las)\s+/i, '').replace(/[\s,:]+$/, '').trim(); }
function persona(p) { return String(p || '').replace(/^(?:mi|mis|el|la)\s+/i, '').trim(); }

// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t).replace(/\.$/, ''), m;
  if (!n) return null;
  if (new RegExp('^(?:ver |muestrame |dame )?' + DESEOS + '$').test(n) || /^(?:que (?:quiero|me quiero) comprar|que me falta comprarme)$/.test(n)) return { tipo: 'ver' };
  if (/^(?:mis regalos|regalos pendientes|lista de regalos|mi lista de regalos)$/.test(n)) return { tipo: 'ver', soloRegalos: true };
  if ((m = n.match(/^(?:regalos para|que le (?:regalo|compro) a|que regalo a|que le regalo para) (?:mi |el |la )?(.{1,30})$/))) return { tipo: 'ver', para: persona(orig(t, m[1])) };
  if ((m = n.match(/^(?:idea de )?regalo para (?:mi |el |la )?([^:,]{1,30}?)\s*[:,]\s*(.{1,120})$/)) ||
      (m = n.match(/^(?:idea de )?regalo para (?:mi |el |la )?(\S{1,20}(?: \S{1,20})?) ((?:un|una|unos|unas) .{1,120})$/))) {
    var pr = precioDe(orig(t, m[2]));
    return pr.texto ? { tipo: 'agregar', texto: pr.texto, precio: pr.precio, para: persona(orig(t, m[1])) } : null;
  }
  if ((m = n.match(/^(?:quiero comprarme|quiero comprar|me quiero comprar|me gustaria comprar(?:me)?|deseo comprar(?:me)?) (.{1,120})$/)) ||
      (m = n.match(new RegExp('^(?:anota|agrega|anade|pon|apunta) en ' + DESEOS + ' (.{1,120})$'))) ||
      (m = n.match(new RegExp('^(?:anota|agrega|anade|pon|apunta) (.{1,120}?) (?:a|en) ' + DESEOS + '$')))) {
    var p = precioDe(orig(t, m[1]));
    return p.texto ? { tipo: 'agregar', texto: p.texto, precio: p.precio, para: null } : null;
  }
  if ((m = n.match(/^ya compre el regalo (?:de|para) (?:mi |el |la )?(.{1,30})$/))) return { tipo: 'cumplido', para: persona(orig(t, m[1])) };
  if ((m = n.match(/^(?:ya me compre|cumpli el deseo|cumpli mi deseo de|ya tengo mi|ya tengo mis) (.{1,120})$/))) return { tipo: 'cumplido', texto: limpiar(orig(t, m[1])) };
  if ((m = n.match(new RegExp('^(?:quita|saca|borra|elimina|tacha) (.{1,120}?) de ' + DESEOS + '$')))) return { tipo: 'quitar', texto: limpiar(orig(t, m[1])) };
  return null;
}

function soles(x) { return 'S/ ' + Number(x).toFixed(2).replace(/\.00$/, ''); }
function cap(x) { x = String(x || ''); return x.charAt(0).toUpperCase() + x.slice(1); }
function linea(it, sinPara) { return '• ' + cap(it.texto) + (it.para && !sinPara ? ' (para ' + it.para + ')' : '') + (it.precio != null ? ' — ' + soles(it.precio) : ''); }
function total(l) { var s = 0, con = 0; l.forEach(function (it) { if (it.precio != null) { s += it.precio; con++; } }); return con ? '\n💰 Total: ' + soles(s) + (con < l.length ? ' (' + (l.length - con) + ' sin precio)' : '') : ''; }

// PURO: aplica la orden a la lista y devuelve { lista, texto }.
function aplicar(lista, c, ahora) {
  lista = (Array.isArray(lista) ? lista : []).slice();
  var faltan = function () { return lista.filter(function (it) { return !it.hecho; }); };
  // Busca un deseo pendiente: primero igual; si no, por palabras enteras («funda» → «funda de celular», pero «pan» no → «pantalla»).
  // soloMios: «ya me compré …» solo mira lo tuyo, nunca un regalo para otra persona.
  var palabras = function (t) { return ' ' + norm(t).replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim() + ' '; };
  var busca = function (x, para, soloMios) {
    var k = norm(x), kp = norm(para);
    var vale = function (it) { return !it.hecho && !(soloMios && it.para); };
    if (kp && !x) return lista.findIndex(function (it) { return vale(it) && norm(it.para) === kp; });
    var i = lista.findIndex(function (it) { return vale(it) && norm(it.texto) === k; });
    if (i >= 0 || k.length < 3) return i;
    var pk = palabras(x);
    if (!pk.trim()) return -1; // sin letras ni números (solo emojis o signos): no adivinar
    return lista.findIndex(function (it) { var pj = palabras(it.texto); return vale(it) && (pj.indexOf(pk) >= 0 || pk.indexOf(pj) >= 0); });
  };
  if (c.tipo === 'agregar') {
    var i = lista.findIndex(function (it) { return !it.hecho && norm(it.texto) === norm(c.texto) && norm(it.para) === norm(c.para); });
    if (i >= 0) {
      if (c.precio != null) lista[i] = Object.assign({}, lista[i], { precio: c.precio });
      return { lista: lista, texto: '🎁 «' + lista[i].texto + '» ya estaba en tus deseos' + (c.precio != null ? '; le puse ' + soles(c.precio) + '.' : '.') };
    }
    // Tope de 100: se van primero los ya cumplidos; si todos están pendientes, no se bota nada y se avisa.
    while (lista.length >= 100) {
      var h = lista.findIndex(function (it) { return it.hecho; });
      if (h < 0) return { lista: lista, texto: '✨ Tu lista de deseos está llena (100). Quita alguno con «quita … de mis deseos» y vuelve a anotarlo.' };
      lista.splice(h, 1);
    }
    lista.push({ texto: c.texto, precio: c.precio, para: c.para || null, ts: ahora || Date.now(), hecho: false });
    var f = faltan();
    return { lista: lista, texto: (c.para ? '🎁 Anotado regalo para ' + c.para + ': ' : '✨ Anotado en tus deseos: ') + c.texto + (c.precio != null ? ' (' + soles(c.precio) + ')' : '') + '.' +
      ' Llevas ' + f.length + (f.length === 1 ? ' deseo.' : ' deseos.') + (c.precio == null ? ' Si sabes el precio, dime «' + (c.para ? 'regalo para ' + c.para + ': ' : 'quiero comprar ') + c.texto + ' de 50 soles».' : '') };
  }
  if (c.tipo === 'cumplido' || c.tipo === 'quitar') {
    var j = busca(c.texto || '', c.para || '', c.tipo === 'cumplido' && !c.para);
    if (j < 0) return { lista: lista, texto: 'No encontré «' + (c.texto || 'el regalo de ' + c.para) + '» en tus deseos. Di «mis deseos» para verlos.' };
    var it = lista[j];
    if (c.tipo === 'quitar') lista.splice(j, 1); else lista[j] = Object.assign({}, it, { hecho: true });
    var q = faltan();
    return { lista: lista, texto: (c.tipo === 'quitar' ? '🗑 Quité «' + it.texto + '» de tus deseos.' : '🎉 ¡Deseo cumplido: ' + it.texto + (it.para ? ' para ' + it.para : '') + '!') +
      (q.length ? (q.length === 1 ? ' Te queda 1.' : ' Te quedan ' + q.length + '.') : ' Ya no te queda ninguno pendiente.') };
  }
  // ver
  var l = faltan();
  if (c.para) { var kp = norm(c.para); l = l.filter(function (it) { return norm(it.para) === kp; }); }
  else if (c.soloRegalos) l = l.filter(function (it) { return it.para; });
  if (!l.length) {
    if (c.para) return { lista: lista, texto: '🎁 Aún no tienes ideas de regalo para ' + c.para + '. Di «regalo para ' + c.para + ': un libro de 40 soles».' };
    return { lista: lista, texto: '✨ Tu lista de deseos está vacía. Di «quiero comprar audífonos de 150 soles» o «regalo para mamá: perfume 80 soles».' };
  }
  var tit = c.para ? '🎁 Regalos para ' + c.para : (c.soloRegalos ? '🎁 Tus regalos pendientes' : '✨ Tu lista de deseos');
  return { lista: lista, texto: tit + ' (' + l.length + '):\n' + l.map(function (it) { return linea(it, !!c.para); }).join('\n') + total(l) + (c.para ? '\nCuando lo compres, di «ya compré el regalo de ' + c.para + '».' : '\nCuando lo tengas, di «ya me compré ' + l[0].texto + '».') };
}

function leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); return true; } catch (e) { return false; } }
// almacen opcional { leer, guardar } solo para pruebas.
function hacer(c, almacen) {
  var A = almacen || { leer: leer, guardar: guardar };
  var r = aplicar(A.leer(), c, Date.now());
  if (c.tipo !== 'ver' && !A.guardar(r.lista)) return '⚠ No pude guardar el cambio en el celular (memoria llena o bloqueada). Inténtalo de nuevo.';
  return r.texto;
}

var API = { parsear: parsear, precioDe: precioDe, aplicar: aplicar, hacer: hacer };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiDeseos = API;
})();
