;(function () {
// ASAGI - Mis medicinas (idea de Dose, github.com/waseefakhtar/dose-android, y RxDroid):
// tomas de todos los días con aviso a la hora, «ya tomé…» y qué falta hoy. 100% local.
//   «medicina losartán a las 8 am y 8 pm» · «tomo la pastilla de la presión a las 9 am»
//   «vitamina D cada día a las 9» · «medicina amoxicilina cada 8 horas desde las 6 am»
//   «ya tomé losartán» · «ya tomé mis medicinas» · «mis medicinas» · «qué me toca tomar»
//   «ya no tomo losartán» · «borra la medicina losartán»
// Solo anota lo que Daniel dice: NUNCA sugiere dosis ni medicinas.
// Lógica PURA (parsear, agregar, tomar, estadoHoy, porAvisar, programables) + persistencia chica.
'use strict';

var CLAVE = 'asagi-medicinas';
var PALABRAS = /\b(medicina|medicinas|medicamento|medicamentos|pastilla|pastillas|pildora|pildoras|jarabe|vitamina|vitaminas|remedio|gotas|capsula|capsulas|inhalador|tableta|tabletas|ampolla|mg|ml)\b/;

function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(); }
function dos(n) { return ('0' + n).slice(-2); }
function hora12(hhmm) { var p = String(hhmm).split(':'), h = +p[0]; return ((h % 12) || 12) + ':' + p[1] + (h < 12 ? ' a. m.' : ' p. m.'); }
function diaClave(d) { d = d instanceof Date ? d : new Date(d || Date.now()); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
function punto(s) { s = String(s || ''); return /\.$/.test(s) ? s : s + '.'; }     // «8:00 p. m.» ya trae punto
function capital(s) { s = String(s || '').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }

// «8 am y 8 pm» · «8:30, 14 y 21» · «las 8 de la mañana y las 8 de la noche» -> ['08:00','20:00']. PURO.
function parsearHoras(txt) {
  var n = norm(txt).replace(/\ba\s?m\b/g, 'am').replace(/\bp\s?m\b/g, 'pm');
  var cada = n.match(/^cada (\d{1,2}) horas?(?: (?:desde|empezando|a partir de)(?: las?)? (.+))?$/);
  if (cada) {
    var paso = +cada[1]; if (paso < 2 || paso > 24 || 24 % paso) return [];
    var ini = cada[2] ? parsearHoras(cada[2])[0] : '08:00'; if (!ini) return [];
    var h0 = +ini.split(':')[0], m0 = ini.split(':')[1], out = [];
    for (var k = 0; k < 24 / paso; k++) out.push(dos((h0 + k * paso) % 24) + ':' + m0);
    return out.sort();
  }
  var partes = n.split(/\s*,\s*|\s+y\s+|\s+e\s+/), res = [];
  for (var i = 0; i < partes.length; i++) {
    var p = partes[i].replace(/^(?:a )?(?:las?|la) /, '').trim();
    var m = p.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|de la manana|de la tarde|de la noche|del mediodia)?$/);
    if (!m) { if (/^(?:mediodia|medio dia)$/.test(p)) res.push('12:00'); else if (p) return []; continue; }
    var h = +m[1], mi = m[2] ? +m[2] : 0, suf = m[3] || '';
    if (h > 23 || mi > 59) return [];
    if (/pm|tarde|noche/.test(suf) && h < 12) h += 12;
    if (/am|manana/.test(suf) && h === 12) h = 0;
    res.push(dos(h) + ':' + dos(mi));
  }
  return res.filter(function (x, j) { return res.indexOf(x) === j; }).sort();
}

// Texto -> orden. null si no es de medicinas. PURO.
function parsear(t) {
  var n = norm(t), m;
  if (/^(?:mis medicinas|mis medicamentos|mis pastillas|mis remedios|medicinas de hoy|que me toca tomar(?: hoy)?|que medicinas tomo|que pastillas (?:tomo|me tocan)|que medicina me toca)$/.test(n)) return { accion: 'lista' };
  if (/\?/.test(String(t)) && /^(?:ya )?(?:me )?tome\b/.test(n)) return { accion: 'lista' };     // «¿ya tomé mis pastillas?» es pregunta
  if (/^(?:ya )?(?:me )?tome (?:todas )?(?:mis|las) (?:medicinas|pastillas|medicamentos|remedios)(?: de (?:hoy|ahora|la manana|la tarde|la noche))?$/.test(n)) return { accion: 'tome', que: '*' };
  if ((m = n.match(/^(?:ya )?(?:me )?tome (?:la |el |mi |mis |las |los )?(.{2,60})$/))) return { accion: 'tome', que: m[1] };
  if ((m = n.match(/^(?:ya no tomo|deje de tomar|borra la medicina|quita la medicina|elimina la medicina|borra el medicamento|quita el medicamento|borra la pastilla|quita la pastilla) (?:la |el |mi |las |los )?(.{2,60})$/))) return { accion: 'borrar', que: m[1] };
  var orig = String(t || '').trim().replace(/[.!]+$/, '');
  var re = /^(?:(?:agrega|anota|apunta|guarda)(?: la| una| el| un)? (?:medicina|medicamento|pastilla)|medicina|medicamento)\s*:?\s+(.{2,60}?)\s+(?:(?:todos los d[ií]as|cada d[ií]a|diario)\s+)?(a las?|cada \d{1,2} horas?)\s*(.*)$/i;
  var re2 = /^(?:tomo|me tomo|debo tomar|tengo que tomar)\s+(.{2,60}?)\s+(?:(?:todos los d[ií]as|cada d[ií]a|diario)\s+)?(a las?|cada \d{1,2} horas?)\s*(.*)$/i;
  var x = orig.match(re), y = !x && orig.match(re2);
  var hit = x || y;
  if (hit) {
    var nombre = hit[1].replace(/^(?:la|el|mi|mis|las|los)\s+/i, '').trim();
    if (y && !PALABRAS.test(norm(nombre))) return null;        // «tomo el bus a las 7» no es medicina
    var horasTxt = /^cada/i.test(hit[2]) ? hit[2] + ' ' + hit[3] : hit[3];
    return { accion: 'agregar', nombre: nombre, horas: parsearHoras(horasTxt.trim()) };
  }
  return null;
}

function vacio() { return { meds: [], tomas: {}, avisos: {} }; }
function limpiar(d) {
  d = d && typeof d === 'object' ? d : {};
  var hoy = diaClave(new Date()), r = vacio();
  r.meds = Array.isArray(d.meds) ? d.meds.filter(function (x) { return x && x.id && x.nombre && Array.isArray(x.horas); }) : [];
  // solo guardo 14 días de tomas y los avisos de hoy (memoria mínima)
  var dias = Object.keys(d.tomas || {}).sort().slice(-14);
  dias.forEach(function (k) { r.tomas[k] = d.tomas[k]; });
  if (d.avisos && d.avisos[hoy]) r.avisos[hoy] = d.avisos[hoy];
  return r;
}

// Busca la medicina por nombre («losartan», «la pastilla de la presión»). PURO.
function buscar(d, que) {
  var q = norm(que).replace(/^(?:la|el|mi|mis|las|los) /, ''); if (!q) return null;
  var exacta = null, parcial = null, mejor = 0;
  d.meds.forEach(function (x) {
    var nx = norm(x.nombre);
    if (nx === q) exacta = x;
    else if (nx.indexOf(q) >= 0 || q.indexOf(nx) >= 0) parcial = parcial || x;
    else {
      var a = q.split(' ').filter(function (w) { return w.length > 2; }), b = nx.split(' ');
      var comunes = a.filter(function (w) { return b.indexOf(w) >= 0; }).length;
      if (comunes > mejor) { mejor = comunes; if (!parcial) parcial = x; }
    }
  });
  return exacta || parcial;
}

function agregar(d, nombre, horas, ahora) {
  var t = ahora || Date.now(), prev = buscar(d, nombre);
  if (prev && norm(prev.nombre) === norm(nombre)) { prev.horas = horas.slice(); return prev; }
  var med = { id: 'm' + t.toString(36) + Math.floor(Math.random() * 1e4).toString(36), nombre: capital(nombre), horas: horas.slice(), creado: t };
  d.meds.push(med);
  return med;
}

// Marca la toma más cercana de hoy que falte. -> 'HH:MM' marcada, o null si ya estaban todas. PURO sobre d.
function tomar(d, med, ahora) {
  var now = ahora instanceof Date ? ahora : new Date(ahora || Date.now()), k = diaClave(now);
  var hechas = ((d.tomas[k] || {})[med.id]) || [];
  var falta = med.horas.filter(function (h) { return hechas.indexOf(h) < 0; });
  if (!falta.length) return null;
  // la última que ya tocó (o toca en las próximas 2 h); si no hay, la primera que falta
  var minAhora = now.getHours() * 60 + now.getMinutes();
  var tocan = falta.filter(function (h) { return +h.slice(0, 2) * 60 + +h.slice(3) <= minAhora + 120; }).sort();
  var elegida = tocan.length ? tocan[tocan.length - 1] : falta.slice().sort()[0];
  d.tomas[k] = d.tomas[k] || {};
  d.tomas[k][med.id] = hechas.concat([elegida]).sort();
  return elegida;
}

// Lo de hoy: [{med, hora, hecha, pasada}]. PURO.
function estadoHoy(d, ahora) {
  var now = ahora instanceof Date ? ahora : new Date(ahora || Date.now()), k = diaClave(now);
  var hhmm = dos(now.getHours()) + ':' + dos(now.getMinutes()), out = [];
  d.meds.forEach(function (med) {
    var hechas = ((d.tomas[k] || {})[med.id]) || [];
    med.horas.forEach(function (h) { out.push({ med: med, hora: h, hecha: hechas.indexOf(h) >= 0, pasada: h <= hhmm }); });
  });
  return out.sort(function (a, b) { return a.hora < b.hora ? -1 : a.hora > b.hora ? 1 : 0; });
}

// Lo que falta hoy, en texto corto («Losartán 8:00 p. m.»). PURO.
function faltanHoy(d, ahora) {
  return estadoHoy(d, ahora).filter(function (e) { return !e.hecha; }).map(function (e) { return e.med.nombre + ' ' + hora12(e.hora); });
}

// Tomas cuya hora llegó (hasta 90 min atrás), sin tomar y sin avisar hoy. PURO.
function porAvisar(d, ahora) {
  var now = ahora instanceof Date ? ahora : new Date(ahora || Date.now()), k = diaClave(now);
  var min = now.getHours() * 60 + now.getMinutes(), ya = d.avisos[k] || [];
  return estadoHoy(d, now).filter(function (e) {
    var m = +e.hora.slice(0, 2) * 60 + +e.hora.slice(3);
    return !e.hecha && m <= min && min - m <= 90 && ya.indexOf(e.med.id + '@' + e.hora) < 0;
  });
}
function marcarAvisado(d, lista, ahora) {
  var k = diaClave(ahora || new Date());
  d.avisos[k] = (d.avisos[k] || []).concat(lista.map(function (e) { return e.med.id + '@' + e.hora; }));
}

// Avisos nativos que se repiten cada día a la hora de cada toma. PURO.
function programables(d) {
  var N = (typeof window !== 'undefined' && window.AsagiNotificar) || null, out = [];
  d.meds.forEach(function (med) {
    med.horas.forEach(function (h) {
      var idT = 'med-' + med.id + '-' + h;
      out.push({ id: N ? N.idNumerico(idT) : idT, title: 'ASAGI · medicina', body: '💊 Te toca: ' + med.nombre + ' (' + hora12(h) + ')',
                 schedule: { on: { hour: +h.slice(0, 2), minute: +h.slice(3) }, allowWhileIdle: true }, extra: { med: med.id } });
    });
  });
  return out;
}

function lista(d, ahora) {
  if (!d.meds.length) return '💊 Aún no tienes medicinas anotadas. Dime por ejemplo «medicina losartán a las 8 am y 8 pm» y te aviso cada día a esa hora.';
  var now = ahora instanceof Date ? ahora : new Date(ahora || Date.now()), k = diaClave(now);
  var l = ['💊 Tus medicinas de hoy:'], pendientes = 0;
  d.meds.forEach(function (med) {
    var hechas = ((d.tomas[k] || {})[med.id]) || [];
    l.push('• ' + med.nombre + ': ' + med.horas.map(function (h) {
      if (hechas.indexOf(h) >= 0) return hora12(h) + ' ✓';
      pendientes++; return hora12(h) + ' (falta)';
    }).join(' · '));
  });
  var primera = estadoHoy(d, now).filter(function (e) { return !e.hecha; })[0];
  l.push(pendientes ? 'Cuando la tomes, dime «ya tomé ' + primera.med.nombre.toLowerCase() + '».' : '✅ Ya tomaste todo lo de hoy.');
  return l.join('\n');
}

// Ejecuta la orden sobre d (lo modifica). -> texto para el chat, o null si no aplica. PURO salvo d.
function ejecutar(d, c, ahora) {
  if (!c) return null;
  if (c.accion === 'lista') return lista(d, ahora);
  if (c.accion === 'agregar') {
    if (!c.horas || !c.horas.length) return '💊 No entendí la hora. Dime por ejemplo «medicina ' + c.nombre + ' a las 8 am y 8 pm» o «cada 8 horas desde las 6 am».';
    var med = agregar(d, c.nombre, c.horas, ahora);
    var hs = med.horas.map(hora12), hsTxt = hs.length > 1 ? hs.slice(0, -1).join(', ') + ' y ' + hs[hs.length - 1] : hs[0];
    return '💊 Anotado: ' + med.nombre + ' todos los días a las ' + punto(hsTxt) + ' Te aviso a esa hora (aunque la app esté cerrada). Solo anoto lo que me dices: la dosis la decide tu médico.';
  }
  if (c.accion === 'tome') {
    if (!d.meds.length) return null;                             // «tomé agua» sin medicinas: que siga el resto del chat
    if (c.que === '*') {
      var now = ahora instanceof Date ? ahora : new Date(ahora || Date.now());
      var hhmm = dos(now.getHours()) + ':' + dos(now.getMinutes());
      var marcadas = [];
      estadoHoy(d, now).forEach(function (e) {
        if (!e.hecha && e.hora <= hhmm) { d.tomas[diaClave(now)] = d.tomas[diaClave(now)] || {}; var t = d.tomas[diaClave(now)]; t[e.med.id] = (t[e.med.id] || []).concat([e.hora]).sort(); marcadas.push(e.med.nombre + ' ' + hora12(e.hora)); }
      });
      if (!marcadas.length) { var sig = faltanHoy(d, now)[0]; return '✅ No tenías ninguna pendiente hasta ahora.' + (sig ? ' La próxima: ' + punto(sig) : ''); }
      return '✅ Marcado: ' + punto(marcadas.join(' · '));
    }
    var m = buscar(d, c.que); if (!m) return null;
    var h = tomar(d, m, ahora);
    if (!h) return '✅ ' + m.nombre + ': ya tenías marcadas todas las de hoy.';
    var resto = faltanHoy(d, ahora);
    return '✅ ' + m.nombre + ' de las ' + hora12(h) + ' marcada.' + (resto.length ? ' Te falta hoy: ' + punto(resto.slice(0, 3).join(' · ')) : ' Ya tomaste todo lo de hoy.');
  }
  if (c.accion === 'borrar') {
    var b = buscar(d, c.que);
    if (!b) return d.meds.length ? '💊 No encontré «' + c.que + '» en tus medicinas. Di «mis medicinas» para verlas.' : null;
    d.meds = d.meds.filter(function (x) { return x.id !== b.id; });
    return '🗑 Listo, ya no te aviso de ' + b.nombre + '.';
  }
  return null;
}

// ---- persistencia y avisos (solo en el celular/navegador) ----
function cargar() { try { return limpiar(JSON.parse(localStorage.getItem(CLAVE) || 'null')); } catch (e) { return vacio(); } }
function guardar(d) { try { localStorage.setItem(CLAVE, JSON.stringify(limpiar(d))); } catch (e) {} }

async function sincronizarAvisos(d) {
  var P = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  if (!P) return { ok: false };
  try {
    var viejos = JSON.parse(localStorage.getItem(CLAVE + '-notif') || '[]');
    if (viejos.length) { try { await P.cancel({ notifications: viejos.map(function (id) { return { id: id }; }) }); } catch (e) {} }
    var prog = programables(d);
    if (prog.length && window.AsagiNotificar && !(await window.AsagiNotificar.permiso())) return { ok: false };
    if (prog.length) await P.schedule({ notifications: prog });
    localStorage.setItem(CLAVE + '-notif', JSON.stringify(prog.map(function (x) { return x.id; })));
    return { ok: true, programadas: prog.length };
  } catch (e) { return { ok: false }; }
}

// Desde el chat: devuelve el texto o null (si no es de medicinas, el chat sigue normal).
function hacer(c) {
  var d = cargar(), antes = JSON.stringify(d.meds), r = ejecutar(d, c, new Date());
  if (r) { guardar(d); if (JSON.stringify(d.meds) !== antes) sincronizarAvisos(d); }
  return r;
}

// Vigía en la app abierta: aviso discreto en pantalla a la hora de cada toma.
function vigilar() {
  if (typeof window === 'undefined' || window._asagiMedVigia) return;
  window._asagiMedVigia = true;
  var revisar = function () {
    var d = cargar(); if (!d.meds.length) return;
    var p = porAvisar(d, new Date()); if (!p.length) return;
    marcarAvisado(d, p, new Date()); guardar(d);
    var frase = 'Te toca tu medicina: ' + p.map(function (e) { return e.med.nombre; }).join(', ') + '. Dime «ya tomé…» cuando la tomes.';
    try { if (window._asagiAviso) window._asagiAviso(frase, false, '💊'); } catch (e) {}
  };
  setTimeout(revisar, 8000);
  setInterval(revisar, 60000);
}

var API = { parsear: parsear, parsearHoras: parsearHoras, vacio: vacio, agregar: agregar, buscar: buscar, tomar: tomar,
  estadoHoy: estadoHoy, faltanHoy: faltanHoy, porAvisar: porAvisar, marcarAvisado: marcarAvisado, programables: programables,
  ejecutar: ejecutar, hacer: hacer, cargar: cargar, hora12: hora12 };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') { window.AsagiMedicinas = API; if (typeof document !== 'undefined') vigilar(); }
})();
