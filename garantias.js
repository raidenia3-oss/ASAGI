// Garantías sin internet ni cerebro (idea de Warracker: https://github.com/sassanix/Warracker).
//   «la licuadora tiene 1 año de garantía» · «compré una laptop con garantía de 2 años»
//   «la tele tiene 6 meses de garantía, la compré el 10/11» · «garantía de la refri hasta el 15/03/2027»
//   «mis garantías» · «garantía de la licuadora» · «borra la garantía de la licuadora»
// Solo anota fechas: no guarda fotos ni boletas, no llama a la tienda. Todo queda en el celular (localStorage 'asagi-garantias').
(function () {
'use strict';
var CLAVE = 'asagi-garantias', DIA = 864e5;
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(); }
// El trozo original (con tildes y mayúsculas) que corresponde a una parte del texto normalizado.
function orig(t, parteNorm) {
  var o = String(t || '').replace(/[¿?¡!]+/g, '').replace(/\s+/g, ' ').trim(), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
var NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, dieciocho: 18, veinticuatro: 24, treinta: 30 };
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
var DUR = '(\\d{1,3}|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|dieciocho|veinticuatro|treinta|medio) (dias?|semanas?|mes|meses|anos?)';
var ART = /^(?:el|la|los|las|un|una|unos|unas|mi|mis)\s+/;

function cantidad(s) { return s === 'medio' ? 0.5 : (NUM[s] || parseInt(s, 10) || 0); }
// { n, u } -> meses o días
function duracion(n, u) {
  if (/^dia/.test(u)) return { dias: n };
  if (/^semana/.test(u)) return { dias: n * 7 };
  if (/^mes/.test(u)) return { meses: n };
  return { meses: n * 12 };
}
function sumar(desde, d) {
  var x = new Date(desde);
  if (d.dias) return x.getTime() + d.dias * DIA;
  var entero = Math.floor(d.meses), extra = d.meses - entero;
  x.setMonth(x.getMonth() + entero);
  return x.getTime() + Math.round(extra * 30) * DIA;
}
function inicioDia(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
// «10/11», «10/11/2026», «10 de noviembre (de 2026)», «ayer», «hoy», «hace 3 meses». Devuelve ms o null.
function fecha(s, ahora, futuro) {
  var n = norm(s).replace(/^(?:el|en|desde el|desde)\s+/, ''), hoy = new Date(inicioDia(ahora)), m;
  if (n === 'hoy') return hoy.getTime();
  if (n === 'ayer') return hoy.getTime() - DIA;
  if (n === 'anteayer') return hoy.getTime() - 2 * DIA;
  if ((m = n.match(/^hace (\d{1,3}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce) (dias?|semanas?|mes|meses|anos?)$/))) {
    var k = cantidad(m[1]), d = new Date(hoy);
    if (/^dia/.test(m[2])) d.setDate(d.getDate() - k); else if (/^semana/.test(m[2])) d.setDate(d.getDate() - 7 * k);
    else if (/^mes/.test(m[2])) d.setMonth(d.getMonth() - k); else d.setFullYear(d.getFullYear() - k);
    return d.getTime();
  }
  var dd, mm, aa;
  if ((m = n.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/))) { dd = +m[1]; mm = +m[2] - 1; aa = m[3] ? +m[3] : null; }
  else if ((m = n.match(/^(\d{1,2}) de ([a-z]+)(?: (?:de|del) (\d{4}))?$/))) { dd = +m[1]; mm = MESES.indexOf(m[2] === 'septiembre' ? 'setiembre' : m[2]); aa = m[3] ? +m[3] : null; }
  else return null;
  if (mm < 0 || mm > 11 || dd < 1 || dd > 31) return null;
  if (aa != null && aa < 100) aa += 2000;
  if (aa == null) {
    aa = hoy.getFullYear();
    var t = new Date(aa, mm, dd).getTime();
    // sin año: la compra es en el pasado; el fin de garantía, en el futuro
    if (!futuro && t > hoy.getTime()) aa--;
    if (futuro && t < hoy.getTime()) aa++;
  }
  var r = new Date(aa, mm, dd);
  return r.getMonth() === mm ? r.getTime() : null;
}
function limpiarCosa(t, parteNorm) {
  var c = orig(t, parteNorm).replace(/[.,;:]+$/, '').trim();
  var cn = norm(c);
  while (ART.test(cn)) { var q = cn.match(ART)[0].length; c = c.slice(q); cn = cn.slice(q); }
  return c.length >= 2 && c.length <= 60 ? c : null;
}

// PURO: entiende la frase o devuelve null. `ahora` (ms) solo para leer fechas.
function parsear(t, ahora) {
  ahora = ahora || Date.now();
  var n = norm(t).replace(/[.]+$/, ''), m;
  if (!/garantia/.test(n)) return null;
  if (/^(?:mis garantias|garantias|que garantias tengo|lista de garantias|ver (?:mis )?garantias|que garantias (?:se )?vencen|cuales garantias tengo)$/.test(n)) return { accion: 'lista' };
  if ((m = n.match(/^(?:borra|quita|elimina|saca)(?: la)? garantia (?:de |del |de la )?(.{2,60})$/))) { var cq = limpiarCosa(t, m[1]); return cq ? { accion: 'quitar', cosa: cq } : null; }
  // compra (opcional) al final: «…, la compré el 10/11» · «… desde el 10/11» · «… comprada ayer»
  var desde = null, mc = n.match(/,?\s*(?:(?:la|lo|las|los) compre|comprad[oa]s?|desde)\s+(.{2,40})$/);
  if (mc) { desde = fecha(mc[1], ahora, false); if (desde == null) return null; n = n.slice(0, mc.index).trim(); t = orig(t, n); }
  var dur = null, cosaN = null, hasta = null;
  // «garantía de la refri hasta el 15/03/2027» · «la garantía de la refri vence el 15/03/2027»
  if ((m = n.match(/^(?:la )?garantia (?:de |del |de la |de los |de las )(.{2,60}?) (?:hasta|vence|termina|acaba)(?: el)? (.{2,30})$/))) { cosaN = m[1]; hasta = fecha(m[2], ahora, true); if (hasta == null) return null; }
  // «la licuadora tiene (una) garantía de 1 año» · «la licuadora tiene 1 año de garantía»
  else if ((m = n.match(new RegExp('^(.{2,60}?) tiene (?:una )?(?:garantia de ' + DUR + '|' + DUR + ' de garantia)$')))) { cosaN = m[1]; dur = m[2] ? [m[2], m[3]] : [m[4], m[5]]; }
  // «compré una laptop con (una) garantía de 2 años» · «compré audífonos con 6 meses de garantía»
  else if ((m = n.match(new RegExp('^(?:compre|me compre|me regalaron|anota(?: que compre)?) (.{2,60}?) con (?:una )?(?:garantia de ' + DUR + '|' + DUR + ' de garantia)$')))) { cosaN = m[1]; dur = m[2] ? [m[2], m[3]] : [m[4], m[5]]; }
  // «garantía de la licuadora: 1 año» · «garantía de 1 año para la licuadora»
  else if ((m = n.match(new RegExp('^(?:anota )?(?:la )?garantia de (?:la |el |los |las |mi )?(.{2,60}?):? ' + DUR + '$')))) { cosaN = m[1]; dur = [m[2], m[3]]; }
  else if ((m = n.match(new RegExp('^(?:anota )?(?:una )?garantia de ' + DUR + ' (?:para|de) (.{2,60})$')))) { cosaN = m[3]; dur = [m[1], m[2]]; }
  if (cosaN) {
    var cosa = limpiarCosa(t, cosaN); if (!cosa) return null;
    var ini = desde != null ? desde : inicioDia(ahora);
    if (dur) { var k = cantidad(dur[0]); if (!(k > 0) || k > 120) return null; hasta = sumar(ini, duracion(k, dur[1])); }
    return { accion: 'guardar', cosa: cosa, desde: ini, hasta: hasta };
  }
  // consulta: «garantía de la licuadora» · «hasta cuándo es la garantía de la licuadora» · «la licuadora tiene garantía»
  if ((m = n.match(/^(?:hasta cuando (?:es|va|dura) |cuando (?:vence|termina|se acaba) |cuanto (?:le )?queda (?:de |a )?|como va |sigue vigente )?(?:la )?garantia (?:de |del |de la |de los |de las |de mi )(.{2,60})$/)) ||
      (m = n.match(/^(?:la |el |mi )?(.{2,60}?) (?:tiene|sigue con|aun tiene|todavia tiene) garantia$/))) { var cv = limpiarCosa(t, m[1]); return cv ? { accion: 'ver', cosa: cv } : null; }
  return null;
}

function fechaCorta(ms) { var d = new Date(ms); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); }
// «te quedan 3 meses» / «vence en 12 días» / «venció hace 5 días»
function falta(hasta, ahora) {
  var dias = Math.round((inicioDia(hasta) - inicioDia(ahora)) / DIA);
  if (dias < 0) return { dias: dias, txt: 'venció ' + (dias === -1 ? 'ayer' : 'hace ' + (-dias < 60 ? -dias + ' días' : Math.round(-dias / 30) + ' meses')) };
  if (dias === 0) return { dias: 0, txt: 'vence hoy' };
  if (dias === 1) return { dias: 1, txt: 'vence mañana' };
  if (dias < 60) return { dias: dias, txt: 'vence en ' + dias + ' días' };
  var meses = Math.round(dias / 30.4);
  return { dias: dias, txt: meses < 24 ? 'le quedan ' + meses + ' meses' : 'le quedan ' + (Math.round(meses / 12 * 10) / 10) + ' años' };
}
function icono(dias) { return dias < 0 ? '✗' : dias <= 30 ? '⚠' : '🛡️'; }
function busca(lista, cosa) {
  var k = norm(cosa).replace(ART, '');
  var i = lista.findIndex(function (g) { return norm(g.cosa) === k; });
  if (i < 0) i = lista.findIndex(function (g) { var j = norm(g.cosa); return k.length >= 3 && (j.indexOf(k) >= 0 || k.indexOf(j) >= 0); });
  return i;
}

// PURO: aplica la orden y devuelve { lista, texto }.
function aplicar(lista, c, ahora) {
  ahora = ahora || Date.now();
  lista = (Array.isArray(lista) ? lista : []).slice();
  if (c.accion === 'guardar') {
    var i = busca(lista, c.cosa), g = { cosa: c.cosa, desde: c.desde, hasta: c.hasta };
    if (i >= 0 && norm(lista[i].cosa) === norm(c.cosa)) lista[i] = g; else lista.push(g);
    if (lista.length > 80) lista = lista.slice(-80);
    var f = falta(c.hasta, ahora);
    return { lista: lista, texto: '🛡️ Garantía anotada · ' + c.cosa + ': hasta el ' + fechaCorta(c.hasta) + ' (' + f.txt + ').' +
      (f.dias < 0 ? '' : f.dias <= 30 ? ' Ya está por vencer: si falla, reclámala pronto.' : ' Te aviso en «mi día» cuando falte un mes.') + '\nGuarda la boleta: sin ella la tienda puede negarla.' };
  }
  if (c.accion === 'quitar') {
    var j = busca(lista, c.cosa);
    if (j < 0) return { lista: lista, texto: 'No tenía anotada esa garantía (' + c.cosa + ').' };
    var q = lista.splice(j, 1)[0];
    return { lista: lista, texto: '🗑 Quité la garantía: ' + q.cosa + '.' + (lista.length ? ' Te quedan ' + lista.length + '.' : '') };
  }
  if (c.accion === 'ver') {
    var v = busca(lista, c.cosa);
    if (v < 0) return { lista: lista, texto: 'No tengo anotada esa garantía (' + c.cosa + '). Dime, por ejemplo: «' + c.cosa + ' tiene 1 año de garantía».' };
    var gv = lista[v], fv = falta(gv.hasta, ahora);
    return { lista: lista, texto: icono(fv.dias) + ' ' + gv.cosa + ': garantía hasta el ' + fechaCorta(gv.hasta) + ' — ' + fv.txt + '.' + (gv.desde ? ' (comprado el ' + fechaCorta(gv.desde) + ')' : '') };
  }
  if (!lista.length) return { lista: lista, texto: '🛡️ No tienes garantías anotadas. Dime, por ejemplo: «la licuadora tiene 1 año de garantía».' };
  var orden = lista.slice().sort(function (a, b) { return a.hasta - b.hasta; });
  var vivas = orden.filter(function (g) { return g.hasta >= inicioDia(ahora); }), viejas = orden.length - vivas.length;
  var l = vivas.map(function (g) { var f = falta(g.hasta, ahora); return icono(f.dias) + ' ' + g.cosa + ' — ' + f.txt + ' (' + fechaCorta(g.hasta) + ')'; });
  return { lista: lista, texto: '🛡️ Tus garantías (' + vivas.length + ' vigente' + (vivas.length === 1 ? '' : 's') + '):\n' + (l.length ? l.join('\n') : 'Ninguna vigente.') +
    (viejas ? '\n(' + viejas + ' ya vencida' + (viejas === 1 ? '' : 's') + '; di «borra la garantía de …» para quitarla)' : '') };
}
// Para «mi día»: las que vencen en ≤ `dias` (y no vencieron).
function proximas(lista, ahora, dias) {
  ahora = ahora || Date.now(); dias = dias == null ? 30 : dias;
  return (Array.isArray(lista) ? lista : []).map(function (g) { return { cosa: g.cosa, f: falta(g.hasta, ahora) }; })
    .filter(function (x) { return x.f.dias >= 0 && x.f.dias <= dias; }).sort(function (a, b) { return a.f.dias - b.f.dias; })
    .map(function (x) { return x.cosa + ' (' + x.f.txt + ')'; });
}

function leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} }
function hacer(c) { var r = aplicar(leer(), c, Date.now()); if (c.accion === 'guardar' || c.accion === 'quitar') guardar(r.lista); return r.texto; }
function porVencer() { return proximas(leer(), Date.now(), 30); }

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, proximas: proximas, porVencer: porVencer, fecha: fecha };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiGarantias = API;
})();
