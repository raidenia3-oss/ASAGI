// Contadores por voz, sin internet ni cerebro (idea de gentlecat/counter, contador libre para Android):
//   «+1 agua» · «agua +1» · «suma 2 a flexiones» · «cuenta un vaso de agua» · «resta uno a agua»
//   «cuánto llevo de agua» · «mis contadores» · «reinicia el contador de agua» · «borra el contador de agua»
// Cada contador guarda el total y lo de hoy. Se guarda en el celular (localStorage 'asagi-contadores').
(function () {
'use strict';
var CLAVE = 'asagi-contadores';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }
var NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
var CANT = '(\\d{1,4}|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)';
// Lo que NO es un contador («cuenta un chiste», «suma 2 a 5»).
var NO = /^(?:chiste|cuento|historia|dato|secreto|algo|poema|adivinanza)\b/;

function cantidad(s) { return /^\d+$/.test(s) ? parseInt(s, 10) : (NUM[s] || 1); }
function nombre(s) {
  s = String(s || '').replace(/^(?:el |la |los |las |mi |mis )/, '').replace(/^contador (?:de |del )?/, '').trim();
  if (!s || s.length > 30 || !/[a-zñ]/.test(s) || NO.test(s)) return '';
  return s;
}

// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t), m, x;
  if (/^(?:mis contadores|contadores|ver (?:mis )?contadores|que contadores tengo)$/.test(n)) return { tipo: 'ver' };
  if ((m = n.match(/^([+-])\s?(\d{1,4}) (.+)$/)) && (x = nombre(m[3]))) return { tipo: 'sumar', n: (m[1] === '-' ? -1 : 1) * parseInt(m[2], 10), nombre: x };
  if ((m = n.match(/^(.+?) ([+-])\s?(\d{1,4})$/)) && (x = nombre(m[1]))) return { tipo: 'sumar', n: (m[2] === '-' ? -1 : 1) * parseInt(m[3], 10), nombre: x };
  if ((m = n.match(new RegExp('^(?:suma|sumale|aumenta) ' + CANT + ' (?:a|al|en) (.+)$'))) && (x = nombre(m[2]))) return { tipo: 'sumar', n: cantidad(m[1]), nombre: x };
  if ((m = n.match(new RegExp('^(?:resta|restale|quita|quitale|baja) ' + CANT + ' (?:a|al|en) (.+)$'))) && (x = nombre(m[2]))) return { tipo: 'sumar', n: -cantidad(m[1]), nombre: x };
  if ((m = n.match(new RegExp('^cuenta ' + CANT + ' (.+)$'))) && (x = nombre(m[2]))) return { tipo: 'sumar', n: cantidad(m[1]), nombre: x };
  if ((m = n.match(/^cuant[oa]s? (?:.{1,20} )?llevo (?:de |del |en )?(.+)$/)) && (x = nombre(m[1]))) return { tipo: 'uno', nombre: x };
  if ((m = n.match(/^cuant[oa]s? (.+?) llevo(?: hoy)?$/)) && (x = nombre(m[1]))) return { tipo: 'uno', nombre: x };
  if ((m = n.match(/^(?:reinicia|reinicializa|resetea|pon en cero|pon a cero) (?:el contador (?:de |del )?)?(.+)$/)) && (x = nombre(m[1]))) return { tipo: 'cero', nombre: x };
  if ((m = n.match(/^(?:borra|elimina|quita) el contador (?:de |del )?(.+)$/)) && (x = nombre(m[1]))) return { tipo: 'borrar', nombre: x };
  return null;
}

function hoyDe(d) { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
// «vaso de agua» encuentra «agua» y al revés (y plural/singular simple).
function buscar(lista, nom) {
  var k = norm(nom).replace(/s$/, '');
  var i = lista.findIndex(function (c) { return norm(c.nombre).replace(/s$/, '') === k; });
  if (i >= 0) return i;
  return lista.findIndex(function (c) { var j = norm(c.nombre).replace(/s$/, ''); return j.length >= 3 && k.length >= 3 && (k.indexOf(j) >= 0 || j.indexOf(k) >= 0); });
}
function linea(c, hoy) { var h = c.dia === hoy ? c.hoy : 0; return '🔢 ' + c.nombre + ': ' + c.total + (h !== c.total ? ' (hoy ' + h + ')' : ''); }

// PURO: aplica la orden y devuelve { lista, texto }. `hoy` = 'AAAA-M-D'.
function aplicar(lista, c, hoy) {
  lista = (Array.isArray(lista) ? lista : []).map(function (o) { return Object.assign({}, o); });
  hoy = hoy || hoyDe();
  if (c.tipo === 'ver') {
    if (!lista.length) return { lista: lista, texto: '🔢 No tienes contadores. Di «+1 agua» o «suma 10 a flexiones» y empiezo a contar.' };
    return { lista: lista, texto: '🔢 Tus contadores:\n' + lista.map(function (o) { return '• ' + linea(o, hoy).slice(3); }).join('\n') };
  }
  var i = buscar(lista, c.nombre);
  if (c.tipo === 'sumar') {
    if (i < 0) { if (c.n < 0) return { lista: lista, texto: 'No tengo un contador de «' + c.nombre + '». Créalo con «+1 ' + c.nombre + '».' };
      if (lista.length >= 30) return { lista: lista, texto: 'Ya tienes 30 contadores. Borra uno con «borra el contador de …».' };
      lista.push({ nombre: c.nombre, total: 0, hoy: 0, dia: hoy }); i = lista.length - 1; }
    var o = lista[i]; if (o.dia !== hoy) { o.hoy = 0; o.dia = hoy; }
    var d = Math.max(-o.total, c.n); o.total += d; o.hoy = Math.max(0, o.hoy + d);
    return { lista: lista, texto: (d >= 0 ? '➕ ' : '➖ ') + linea(o, hoy).slice(3) + '.' };
  }
  if (i < 0) return { lista: lista, texto: 'No tengo un contador de «' + c.nombre + '». Di «mis contadores» para ver los que hay.' };
  if (c.tipo === 'uno') return { lista: lista, texto: linea(lista[i], hoy) + '.' };
  if (c.tipo === 'cero') { lista[i].total = 0; lista[i].hoy = 0; lista[i].dia = hoy; return { lista: lista, texto: '↺ «' + lista[i].nombre + '» volvió a 0.' }; }
  var nom = lista[i].nombre; lista.splice(i, 1);
  return { lista: lista, texto: '🗑 Borré el contador «' + nom + '».' };
}

function leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} }
function hacer(c) { var r = aplicar(leer(), c); if (c.tipo !== 'ver' && c.tipo !== 'uno') guardar(r.lista); return r.texto; }
// Para el resumen del día: los que se movieron hoy.
function deHoy() { var h = hoyDe(); return leer().filter(function (o) { return o.dia === h && o.hoy > 0; }); }

// ¿Ya hay un contador con ese nombre? (para «cuánto llevo…» / «reinicia…» solo si existe; si no, la frase sigue su camino)
function existe(nom) { return buscar(leer(), nom) >= 0; }

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, leer: leer, deHoy: deHoy, existe: existe };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiContadores = API;
})();
