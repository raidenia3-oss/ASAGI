// «La última vez que…», sin internet (idea de yogeshpaliyal/GapWise: cuánto tiempo pasó desde que
// hiciste algo, aprende cada cuánto lo haces y te dice cuándo toca de nuevo).
//   «anota que hoy regué las plantas» · «última vez: corte de pelo» · «registra que hoy cambié el aceite»
//   «cuándo fue la última vez que regué las plantas» · «hace cuánto que no me corto el pelo»
//   «mis últimas veces» (todo, lo más atrasado primero) · «olvida la última vez de corte de pelo»
// Se guarda en el celular (localStorage 'asagi-ultima-vez'); nada sale del teléfono.
(function () {
'use strict';
var CLAVE = 'asagi-ultima-vez', DIA = 86400000, MAX_FECHAS = 12;
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(); }
// El texto original (con tildes) de la parte que coincide en el normalizado.
function orig(t, parteNorm) {
  var o = String(t || '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
function limpiar(x) { return String(x || '').replace(/[.\s,:]+$/, '').replace(/^(?:que|de)\s+/i, '').trim(); }
var VACIAS = { el: 1, la: 1, los: 1, las: 1, un: 1, una: 1, de: 1, del: 1, al: 1, a: 1, mi: 1, mis: 1, me: 1, se: 1, que: 1, no: 1, y: 1, en: 1, con: 1, por: 1, para: 1, lo: 1, le: 1 };
// Palabras con contenido, recortadas a 4 letras: «regué las plantas» y «riego las plantas» comparten «plan».
function raices(t) { return norm(t).replace(/[^a-z0-9ñ ]/g, ' ').split(' ').filter(function (w) { return w.length > 2 && !VACIAS[w]; }).map(function (w) { return w.slice(0, 4); }); }

// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t).replace(/\.$/, ''), m;
  if (!n) return null;
  if (/^(?:mis ultimas veces|ultimas veces|lista de ultimas veces|hace cuanto de todo|que me toca (?:hacer )?(?:de nuevo|otra vez))$/.test(n)) return { tipo: 'ver' };
  if ((m = n.match(/^(?:olvida|borra|quita|elimina) la ultima vez (?:de |que )?(.{2,80})$/))) return { tipo: 'quitar', texto: limpiar(orig(t, m[1])) };
  if ((m = n.match(/^(?:cuando fue )?la ultima vez (?:que|de) (.{2,80})$/)) ||
      (m = n.match(/^hace cuanto (?:tiempo )?(?:que )?(?:no )?(.{2,80})$/))) {
    // «me/mi/no …» es algo tuyo; «la última vez que Perú fue al mundial» se lo dejo al resto de ASAGI si no lo tengo anotado.
    return { tipo: 'consultar', texto: limpiar(orig(t, m[1])), mio: /\b(?:me|mi|mis|no)\b/.test(n) || /^(?:(?:cuando fue )?la ultima vez que|hace cuanto(?: tiempo)?(?: que)?) [a-z]+(?:e|i|aste|iste)\b/.test(n) };
  }
  if ((m = n.match(/^(?:anota|registra|apunta|marca) (?:que )?hoy (.{2,80})$/)) || (m = n.match(/^(?:marca (?:la )?)?ultima vez\s*[:,]\s*(.{2,80})$/)) ||
      (m = n.match(/^(?:anota|registra|marca) (?:la )?ultima vez (?:que |de )?(.{2,80})$/))) {
    // «anota que hoy tengo reunión a las 5» es un pendiente, no algo que ya hiciste.
    if (/\b(?:tengo|tendre|debo|hay que|a las|recuerdame|recuerda|voy a|vence|toca|gaste|pague|soles)\b/.test(m[1]) || /s\/\s*\d/.test(m[1])) return null;
    var tx = limpiar(orig(t, m[1]));
    return tx ? { tipo: 'marcar', texto: tx } : null;
  }
  return null;
}

// PURO: el registro que mejor coincide con el texto (o -1).
function buscar(lista, texto) {
  var q = raices(texto), mejor = -1, puntos = 0;
  if (!q.length) return -1;
  lista.forEach(function (it, i) {
    var r = raices(it.nombre), p = 0;
    q.forEach(function (w) { if (r.indexOf(w) >= 0) p++; });
    if (p > puntos || (p === puntos && p > 0 && mejor >= 0 && it.fechas[it.fechas.length - 1] > lista[mejor].fechas[lista[mejor].fechas.length - 1])) { puntos = p; mejor = i; }
  });
  return puntos > 0 ? mejor : -1;
}

function cap(x) { x = String(x || ''); return x.charAt(0).toUpperCase() + x.slice(1); }
function dias(desde, ahora) { var a = new Date(desde), b = new Date(ahora); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / DIA); }
function haceTxt(d) { return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 60 ? 'hace ' + d + ' días' : d < 730 ? 'hace ' + Math.round(d / 30) + ' meses' : 'hace ' + Math.round(d / 365) + ' años'; }
var DSEM = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
function fechaTxt(ms) { var d = new Date(ms); return DSEM[d.getDay()] + ' ' + d.getDate() + ' ' + MES[d.getMonth()]; }
// Cada cuántos días lo sueles hacer (promedio de los espacios entre veces), o null si hay una sola vez.
function ritmo(fechas) {
  if (!fechas || fechas.length < 2) return null;
  var s = 0; for (var i = 1; i < fechas.length; i++) s += dias(fechas[i - 1], fechas[i]);
  var r = Math.round(s / (fechas.length - 1));
  return r >= 1 ? r : null;
}
function cadaTxt(r) { return r === 1 ? 'cada día' : r === 7 ? 'cada semana' : 'cada ~' + r + ' días'; }
// Cuánto falta (+) o cuánto te pasaste (−) según tu ritmo.
function faltan(it, ahora) { var r = ritmo(it.fechas); return r == null ? null : r - dias(it.fechas[it.fechas.length - 1], ahora); }
function estadoTxt(it, ahora) {
  var r = ritmo(it.fechas), f = faltan(it, ahora);
  if (r == null) return '';
  return ' · sueles hacerlo ' + cadaTxt(r) + (f > 1 ? ': toca en ' + f + ' días' : f === 1 ? ': toca mañana' : f === 0 ? ': toca hoy' : ': ya te pasaste ' + (-f) + (f === -1 ? ' día' : ' días'));
}
function linea(it, ahora) { var u = it.fechas[it.fechas.length - 1]; return '• ' + cap(it.nombre) + ': ' + haceTxt(dias(u, ahora)) + estadoTxt(it, ahora); }

// PURO: aplica la orden y devuelve { lista, texto }.
function aplicar(lista, c, ahora) {
  lista = (Array.isArray(lista) ? lista : []).map(function (it) { return { nombre: it.nombre, fechas: (it.fechas || []).slice() }; });
  ahora = ahora || Date.now();
  if (!c) return { lista: lista, texto: '' };
  var i;
  if (c.tipo === 'marcar') {
    i = buscar(lista, c.texto);
    if (i < 0) { lista.push({ nombre: c.texto, fechas: [ahora] }); return { lista: lista, texto: '🕒 Anotado: ' + c.texto + ' (hoy). Cuando lo vuelvas a hacer, dímelo igual y te digo cada cuánto lo haces.' }; }
    var it = lista[i], u = it.fechas[it.fechas.length - 1];
    if (dias(u, ahora) === 0) return { lista: lista, texto: '🕒 Ya lo tenía anotado hoy: ' + it.nombre + '.' };
    var antes = haceTxt(dias(u, ahora));
    it.fechas.push(ahora); if (it.fechas.length > MAX_FECHAS) it.fechas = it.fechas.slice(-MAX_FECHAS);
    var r = ritmo(it.fechas);
    return { lista: lista, texto: '🕒 Anotado: ' + it.nombre + ' (hoy). La vez anterior fue ' + antes + '.' + (r ? ' Sueles hacerlo ' + cadaTxt(r) + '.' : '') };
  }
  if (c.tipo === 'consultar') {
    i = buscar(lista, c.texto);
    if (i < 0) return { lista: lista, texto: c.mio === false ? '' : '🕒 No tengo anotado «' + c.texto + '». Cuando lo hagas, dime «anota que hoy ' + c.texto + '».' };
    var x = lista[i], ul = x.fechas[x.fechas.length - 1];
    return { lista: lista, texto: '🕒 ' + cap(x.nombre) + ': ' + haceTxt(dias(ul, ahora)) + ' (' + fechaTxt(ul) + ')' + estadoTxt(x, ahora) + '.' };
  }
  if (c.tipo === 'quitar') {
    i = buscar(lista, c.texto);
    if (i < 0) return { lista: lista, texto: '🕒 No tengo anotado «' + c.texto + '».' };
    var q = lista.splice(i, 1)[0];
    return { lista: lista, texto: '🗑 Olvidé «' + q.nombre + '».' };
  }
  if (c.tipo === 'ver') {
    if (!lista.length) return { lista: lista, texto: '🕒 Aún no anotaste nada. Ejemplo: «anota que hoy regué las plantas» y luego «hace cuánto que no riego las plantas».' };
    // Lo más atrasado primero (según tu ritmo); lo que no tiene ritmo, por lo más antiguo.
    var orden = lista.slice().sort(function (a, b) {
      var fa = faltan(a, ahora), fb = faltan(b, ahora);
      if (fa != null && fb != null) return fa - fb;
      if (fa != null) return -1; if (fb != null) return 1;
      return a.fechas[a.fechas.length - 1] - b.fechas[b.fechas.length - 1];
    });
    return { lista: lista, texto: '🕒 Tus últimas veces (' + lista.length + '):\n' + orden.map(function (it) { return linea(it, ahora); }).join('\n') };
  }
  return { lista: lista, texto: '' };
}

function cargar() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} }
function hacer(c) { var r = aplicar(cargar(), c, Date.now()); guardar(r.lista); return r.texto; }

var API = { parsear: parsear, aplicar: aplicar, buscar: buscar, ritmo: ritmo, hacer: hacer };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiUltimaVez = API;
})();
