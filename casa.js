// Tareas que se repiten (idea de Donetick: https://github.com/donetick/donetick).
// Las cosas de la casa que vuelven cada cierto tiempo, sin fecha fija: regar las plantas, cambiar las sábanas,
// limpiar el filtro. ASAGI recuerda cuándo lo hiciste por última vez y te dice cuándo vuelve a tocar.
//   «riego las plantas cada 3 días» · «recuérdame cambiar las sábanas cada semana» · «limpiar el filtro cada 3 meses»
//   «ya regué las plantas» (marca hecho y calcula la próxima) · «qué toca en la casa» · «ya no riego las plantas»
// 100% local (localStorage). Aviso del celular a las 9 a. m. del día que toca (si la app está instalada).
(function () {
'use strict';
var K = 'asagi-casa', DIA = 86400000, MAX = 40, HORA_AVISO = 9;
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:"«»]+/g, '').replace(/\s+/g, ' ').trim(); }
var NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30 };
var UNIDAD = { dia: 1, dias: 1, semana: 7, semanas: 7, quincena: 15, quincenas: 15, mes: 30, meses: 30, ano: 365, anos: 365 };
// Cosas que tienen su propio módulo (alarma, medicinas, gastos): aquí no se tocan.
var AJENO = /\b(alarma|medicina|pastilla|pastillas|tomo (?:la|el|las|los|mi|mis)|pago|pagar|yape|temporizador|hora|horas|minuto|minutos)\b/;
var VACIAS = { el: 1, la: 1, los: 1, las: 1, un: 1, una: 1, de: 1, del: 1, al: 1, mi: 1, mis: 1, que: 1, con: 1, por: 1, para: 1, y: 1, a: 1, en: 1, ya: 1, no: 1, hoy: 1, casa: 1 };

// «3 días» / «dos semanas» / «semana» / «quincena» -> días. PURO.
function dias(cant, unidad) {
  var u = UNIDAD[unidad]; if (!u) return 0;
  var n = cant ? (/^\d+$/.test(cant) ? parseInt(cant, 10) : NUM[cant]) : 1;
  if (!n || n < 1 || n > 60) return 0;
  return n * u;
}
function limpiarTexto(t) {
  return String(t || '').replace(/^\s*(?:recu[eé]rdame|tengo que|hay que|debo|toca|tarea(?: de la casa)?:?)\s+/i, '').replace(/\s+/g, ' ').trim().replace(/[.,;:!¡?¿]+$/, '');
}
// Entiende la frase. PURO. Devuelve null si no es de tareas que se repiten.
function parsear(t) {
  var crudo = String(t || '').trim(), n = norm(crudo), m;
  if (!n || n.length > 120) return null;
  if (/^(?:que toca en (?:la )?casa|que me toca en (?:la )?casa|(?:mis )?tareas (?:de (?:la )?casa|que se repiten|repetidas)|tareas del hogar|quehaceres)$/.test(n)) return { accion: 'ver' };
  // «X cada N unidad» o «cada N unidad X»
  var re = /^(.{3,70}?) cada (?:(\d{1,2}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta) )?(dias?|semanas?|quincenas?|mes|meses|anos?)$/;
  var re2 = /^cada (?:(\d{1,2}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta) )?(dias?|semanas?|quincenas?|mes|meses|anos?) (.{3,70})$/;
  var que = null, d = 0;
  if ((m = n.match(re))) { d = dias(m[2], m[3]); que = m[1]; }
  else if ((m = n.match(re2))) { d = dias(m[1], m[2]); que = m[3]; }
  if (que && d && !AJENO.test(que) && !/[?¿]/.test(crudo) && !/^(?:que|cual|como|cuanto|cuantos|cuantas|por que|donde|quien|cuando)\b/.test(que)) {
    // Recupera el texto con tildes tal como lo escribió Daniel.
    var orig = crudo.replace(/[.!¡?¿]+$/, '');
    var corte = orig.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').search(/\bcada\b/);
    var txt = corte > 0 ? orig.slice(0, corte) : orig.replace(/^\s*cada\s+\S+(?:\s+\S+)?\s+/i, '');
    txt = limpiarTexto(txt);
    if (!txt || txt.length < 3) return null;
    return { accion: 'nueva', texto: txt, cadaDias: d };
  }
  if ((m = n.match(/^ya no (?:tengo que |hay que |debo )?(.{3,70})$/))) return { accion: 'quitar', que: m[1] };
  if ((m = n.match(/^(?:borra|quita|elimina) la tarea (?:de )?(.{3,70})$/))) return { accion: 'quitar', que: m[1], seguro: true };
  if ((m = n.match(/^(?:ya|listo|hecho|acabo de|termine de) (.{3,70})$/))) return { accion: 'hecho', que: m[1] };
  return null;
}

// Raíces de las palabras con contenido («regué las plantas» -> [regu, plant]). PURO.
function raices(t) {
  return norm(t).split(' ').filter(function (w) { return w.length >= 4 && !VACIAS[w]; }).map(function (w) { return w.slice(0, 5); });
}
// La tarea que más se parece a lo que dijo (al menos una palabra en común). PURO.
function buscar(lista, que) {
  var r = raices(que), mejor = null, pm = 0;
  if (!r.length) return null;
  (lista || []).forEach(function (x) {
    // La primera palabra suele ser el verbo («limpiar el baño»): coincidir solo en el verbo no basta
    // («ya limpié mi cuarto» no es «limpiar el baño»).
    var rx = raices(x.texto), p = 0, objeto = rx.length === 1;
    rx.forEach(function (w, i) { if (r.indexOf(w) >= 0) { p++; if (i > 0) objeto = true; } });
    if (!objeto) p = 0;
    if (p > pm) { pm = p; mejor = x; }
  });
  return pm ? mejor : null;
}
function inicioDia(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
// Cuándo vuelve a tocar (inicio del día). PURO.
function proxima(x) { return inicioDia((x.ultima || x.creada) + x.cadaDias * DIA); }
// Días que faltan (negativo = vencida). PURO.
function faltan(x, ahora) { return Math.round((proxima(x) - inicioDia(ahora)) / DIA); }
function cadaTxt(d) {
  if (d === 1) return 'todos los días'; if (d === 7) return 'cada semana'; if (d === 15) return 'cada quincena';
  if (d === 30) return 'cada mes'; if (d === 365) return 'cada año';
  if (d % 365 === 0) return 'cada ' + d / 365 + ' años';
  if (d % 30 === 0) return 'cada ' + d / 30 + ' meses'; if (d % 7 === 0) return 'cada ' + d / 7 + ' semanas';
  return 'cada ' + d + ' días';
}
function fechaCorta(ts) { return new Date(ts).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); }
function estado(x, ahora) {
  var f = faltan(x, ahora);
  if (f < 0) return '🔴 ' + x.texto + ' — ya tocaba ' + (f === -1 ? 'ayer' : 'hace ' + (-f) + ' días');
  if (f === 0) return '🟡 ' + x.texto + ' — toca hoy';
  return '🟢 ' + x.texto + ' — ' + (f === 1 ? 'mañana' : 'en ' + f + ' días (' + fechaCorta(proxima(x)) + ')');
}
// Las que tocan hoy o ya se pasaron (para «mi día»). PURO.
function tocanHoy(lista, ahora) {
  return (lista || []).filter(function (x) { return faltan(x, ahora) <= 0; }).sort(function (a, b) { return faltan(a, ahora) - faltan(b, ahora); }).map(function (x) { return x.texto; });
}

// Aplica la orden sobre la lista. PURO: devuelve { lista, texto } o null si no le toca (otro módulo responde).
function aplicar(lista, c, ahora) {
  lista = (lista || []).slice(); var t = ahora instanceof Date ? ahora.getTime() : (ahora || Date.now()), x;
  if (c.accion === 'ver') {
    if (!lista.length) return { lista: lista, texto: '🧹 Aún no tienes tareas que se repiten. Dime por ejemplo «riego las plantas cada 3 días» o «cambiar las sábanas cada semana» y te digo cuándo vuelve a tocar.' };
    var orden = lista.slice().sort(function (a, b) { return faltan(a, t) - faltan(b, t); });
    return { lista: lista, texto: '🧹 Tareas de la casa (' + lista.length + '):\n' + orden.map(function (y) { return estado(y, t); }).join('\n') + '\nCuando hagas una, avísame así: «ya regué las plantas»' };
  }
  if (c.accion === 'nueva') {
    x = buscar(lista, c.texto);
    if (x && norm(x.texto) === norm(c.texto)) {
      x = Object.assign({}, x, { cadaDias: c.cadaDias }); lista = lista.map(function (y) { return y.id === x.id ? x : y; });
      return { lista: lista, texto: '🔁 Cambiado: “' + x.texto + '” ahora ' + cadaTxt(x.cadaDias) + '. Próxima vez: ' + fechaCorta(proxima(x)) + '.' };
    }
    if (lista.length >= MAX) return { lista: lista, texto: '🧹 Ya tengo ' + MAX + ' tareas que se repiten. Quita alguna antes de agregar otra (por ejemplo «ya no riego las plantas»)' };
    x = { id: 'c' + t.toString(36) + Math.random().toString(36).slice(2, 5), texto: c.texto, cadaDias: c.cadaDias, creada: t, ultima: t };
    lista.push(x);
    return { lista: lista, texto: '🧹 Anotado: “' + x.texto + '” ' + cadaTxt(x.cadaDias) + '. Cuento desde hoy: la próxima vez toca el ' + fechaCorta(proxima(x)) + '. Cuando lo hagas, dímelo empezando con “ya” y vuelvo a contar.' };
  }
  x = buscar(lista, c.que);
  if (!x) return c.seguro ? { lista: lista, texto: 'No tengo una tarea que se parezca a “' + c.que + '”. Mira las tuyas con «qué toca en la casa»' } : null;
  if (c.accion === 'quitar') {
    lista = lista.filter(function (y) { return y.id !== x.id; });
    return { lista: lista, texto: '🗑 Listo, ya no cuento “' + x.texto + '”.' };
  }
  if (c.accion === 'hecho') {
    var antes = faltan(x, t);
    x = Object.assign({}, x, { ultima: t }); lista = lista.map(function (y) { return y.id === x.id ? x : y; });
    return { lista: lista, texto: '✅ ' + (antes < 0 ? '¡Por fin! ' : '¡Bien! ') + '“' + x.texto + '” hecho. La próxima vez toca el ' + fechaCorta(proxima(x)) + ' (' + cadaTxt(x.cadaDias) + ').' };
  }
  return null;
}

// Avisos del celular: uno por tarea, a las 9 a. m. del día que toca (o dentro de 1 min si ya tocaba y no se avisó). PURO.
function idAviso(id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return 1500000000 + (Math.abs(h) % 400000000); }
function avisos(lista, ahora) {
  var t = ahora instanceof Date ? ahora.getTime() : (ahora || Date.now());
  return (lista || []).map(function (x) {
    var at = proxima(x) + HORA_AVISO * 3600000;
    if (at <= t) return null;           // ya pasó: lo recuerda «mi día», no se insiste con otra notificación
    return { id: idAviso(x.id), title: 'ASAGI · toca en la casa', body: '🧹 Hoy toca: ' + x.texto + '. Cuando lo hagas, avísame en ASAGI.', schedule: { at: new Date(at) } };
  }).filter(Boolean);
}

// ---- persistencia y efectos (solo en el celular/navegador) ----
function cargar() { try { var l = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && x.texto && x.cadaDias; }) : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(K, JSON.stringify(l)); return true; } catch (e) { return false; } }
async function sincronizar(lista) {
  var P = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  if (!P) return { ok: false };
  try {
    var prev = cargarIds(), nuevos = avisos(lista, Date.now());
    if (prev.length) { try { await P.cancel({ notifications: prev.map(function (id) { return { id: id }; }) }); } catch (e) {} }
    if (nuevos.length) {
      if (window.AsagiNotificar && !(await window.AsagiNotificar.permiso())) return { ok: false };
      await P.schedule({ notifications: nuevos });
    }
    try { localStorage.setItem(K + '-avisos', JSON.stringify(nuevos.map(function (a) { return a.id; }))); } catch (e) {}
    return { ok: true, programados: nuevos.length };
  } catch (e) { return { ok: false }; }
}
function cargarIds() { try { var l = JSON.parse(localStorage.getItem(K + '-avisos') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
// Lo que llama el chat: devuelve el texto para responder, o null si no es de aquí.
function hacer(c) {
  var r = aplicar(cargar(), c, Date.now());
  if (!r) return null;
  if (c.accion !== 'ver') {
    if (!guardar(r.lista)) return '⚠ No pude guardar la tarea en el celular (memoria llena). Inténtalo de nuevo.';
    sincronizar(r.lista);
  }
  return r.texto;
}

var API = { parsear: parsear, dias: dias, raices: raices, buscar: buscar, proxima: proxima, faltan: faltan, cadaTxt: cadaTxt, estado: estado, tocanHoy: tocanHoy, aplicar: aplicar, avisos: avisos, idAviso: idAviso, cargar: cargar, guardar: guardar, hacer: hacer, sincronizar: sincronizar, CLAVE: K };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiCasa = API;
})();
