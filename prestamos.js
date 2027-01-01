// Préstamos y deudas por voz, sin internet ni cerebro (idea de kaixhdev/lendlog y
// lciszewski27/where-is-my-money: anotar a quién le prestaste y quién te debe, todo en el celular):
//   «le presté 50 soles a Juan» · «le presté mi taladro a Pedro» · «Juan me debe 20 soles»
//   «Ana me prestó 30 soles» · «le debo 30 soles a Ana»
//   «Juan me pagó» · «Juan me pagó 20» · «Pedro me devolvió el taladro» · «le pagué a Ana» · «le devolví el libro a Ana»
//   «quién me debe» · «a quién le debo» · «mis préstamos» · «cuánto me debe Juan» · «cuánto le debo a Ana»
// Se guarda solo en el celular (localStorage 'asagi-prestamos'). No envía nada a nadie.
(function () {
'use strict';
var CLAVE = 'asagi-prestamos';
function norm(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2').replace(/[¿?¡!,;:«»"]+/g, ' ').replace(/\.\s*$/, '').replace(/\s+/g, ' ').trim();
}
var NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, diez: 10, veinte: 20, cincuenta: 50, cien: 100 };
// Palabras que no son personas («le pagué la luz a…» no; «cuánto me debe» no).
var NO_PERSONA = /^(?:que|quien|quienes|cuanto|cuantos|cuanta|nadie|alguien|todos|el banco|la tarjeta|internet|la luz|el agua|yo|tu|usted)\b/;

// «50 soles», «S/ 50», «s/.50», «$20», «20 dolares», «20.50», «cien soles» -> {monto, moneda} o null
function dinero(s) {
  s = String(s || '').trim();
  var m = s.match(/^(?:(s\/\.?|\$|us\$)\s?)?(\d{1,7}(?:\.\d{1,2})?|un|uno|dos|tres|cuatro|cinco|diez|veinte|cincuenta|cien)(?:\s?(soles?|lucas?|dolares?|dolar|lukas?|mangos?))?$/);
  if (!m || (!m[1] && !m[3] && !/^\d/.test(m[2]))) return null;
  var v = /^\d/.test(m[2]) ? parseFloat(m[2]) : NUM[m[2]];
  if (!v || v <= 0) return null;
  var usd = m[1] === '$' || m[1] === 'us$' || /^dolar/.test(m[3] || '');
  return { monto: Math.round(v * 100) / 100, moneda: usd ? 'US$' : 'S/' };
}
// «mi taladro», «el libro de cálculo», «una casaca» -> 'taladro' … o null
function cosa(s) {
  var m = String(s || '').trim().match(/^(mi|mis|el|la|los|las|un|una|unos|unas|su|sus) (.{2,40})$/);
  if (!m || /\d/.test(m[2])) return null;
  return { cosa: m[2].trim(), art: m[1] };
}
var DEF = { un: 'el', una: 'la', unos: 'los', unas: 'las' };
// Cómo nombrar la cosa. voz 'daniel' (lo que él dice) o 'asagi' (lo que le digo yo: mi→tu).
function nombreCosa(o, voz) {
  var a = DEF[o.art] || o.art || 'el';
  if (voz === 'asagi') a = { mi: 'tu', mis: 'tus' }[a] || a;
  return a + ' ' + o.cosa;
}
function persona(s) {
  s = String(s || '').replace(/\s+(?:ayer|hoy|anteayer|la semana pasada|el otro dia|hace \S+ dias?)$/, '').trim();
  if (!s || s.length > 30 || !/[a-zñ]/.test(s) || NO_PERSONA.test(s) || /\d/.test(s)) return '';
  return s;
}
// Devuelve el nombre como lo escribió Daniel («la tía Rosa»), no la versión sin tildes. PURO.
function tal(t, pn) {
  var o = String(t || ''), plano = '', idx = [];
  for (var i = 0; i < o.length; i++) { var c = o[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); for (var j = 0; j < c.length; j++) { plano += c[j]; idx.push(i); } }
  var k = plano.lastIndexOf(pn);
  return k < 0 ? pn : o.slice(idx[k], idx[k + pn.length - 1] + 1);
}
function que(s) { var d = dinero(s); if (d) return d; return cosa(s); }

// PURO: entiende la frase o devuelve null.
//   {tipo:'anotar', dir:'me'|'yo', persona, monto?, moneda?, cosa?}   dir 'me' = me deben; 'yo' = yo debo
//   {tipo:'saldar', dir, persona, monto?, moneda?, cosa?}
//   {tipo:'ver', dir?}  ·  {tipo:'uno', dir, persona}
function parsear(t) {
  var c = parsear0(t);
  if (c && c.persona) c.persona = tal(t, c.persona);
  if (c && c.cosa) c.cosa = tal(t, c.cosa);
  return c;
}
function parsear0(t) {
  var n = norm(t), m, p, q;
  if (/^(?:mis )?(?:prestamos|deudas|prestamos y deudas)$|^(?:ver|ensename) (?:mis )?(?:prestamos|deudas)$|^quien me debe y a quien le debo$/.test(n)) return { tipo: 'ver' };
  if (/^(?:quien|quienes) me deben?(?: plata| dinero| algo)?$|^que (?:cosas )?(?:he )?prestado$|^que (?:cosas )?preste$|^a quien(?:es)? (?:le |les )?(?:he )?prestado$/.test(n)) return { tipo: 'ver', dir: 'me' };
  if (/^(?:a quien(?:es)?|cuanto) (?:le |les )?debo(?: plata| dinero)?$|^(?:que|cuanto) debo$/.test(n)) return { tipo: 'ver', dir: 'yo' };
  if ((m = n.match(/^cuanto (?:dinero |plata )?me debe (.+)$/)) && (p = persona(m[1]))) return { tipo: 'uno', dir: 'me', persona: p };
  if ((m = n.match(/^cuanto (?:dinero |plata )?le debo a (.+)$/)) && (p = persona(m[1]))) return { tipo: 'uno', dir: 'yo', persona: p };

  // anotar: me deben
  if ((m = n.match(/^(?:yo )?(?:le |les )?preste (.+?) a (.+)$/)) && (q = que(m[1])) && (p = persona(m[2]))) return Object.assign({ tipo: 'anotar', dir: 'me', persona: p }, q);
  if ((m = n.match(/^(?:yo )?(?:le |les )?preste a (.+?) ((?:s\/|\$|us\$|mi |mis |el |la |los |las |un |una |\d).*)$/)) && (q = que(m[2])) && (p = persona(m[1]))) return Object.assign({ tipo: 'anotar', dir: 'me', persona: p }, q);
  if ((m = n.match(/^(.+?) me debe (.+)$/)) && (q = que(m[2])) && (p = persona(m[1]))) return Object.assign({ tipo: 'anotar', dir: 'me', persona: p }, q);
  // anotar: yo debo
  if ((m = n.match(/^(.+?) me (?:presto|fio|adelanto) (.+)$/)) && (q = que(m[2])) && (p = persona(m[1]))) return Object.assign({ tipo: 'anotar', dir: 'yo', persona: p }, q);
  if ((m = n.match(/^(?:yo )?(?:le |les )?debo (.+?) a (.+)$/)) && (q = que(m[1])) && (p = persona(m[2]))) return Object.assign({ tipo: 'anotar', dir: 'yo', persona: p }, q);

  // saldar: me pagan / me devuelven
  if ((m = n.match(/^(?:ya )?(.+?) (?:ya )?me (?:pago|devolvio|regreso|repuso)(?: (.+))?$/)) && (p = persona(m[1]))) {
    q = m[2] ? que(m[2]) : {}; if (m[2] && !q) return null;
    return Object.assign({ tipo: 'saldar', dir: 'me', persona: p }, q);
  }
  // saldar: yo pago / devuelvo
  if ((m = n.match(/^(?:ya )?(?:le |les )?(?:pague|devolvi|regrese)(?: (.+?))? a (.+)$/)) && (p = persona(m[2]))) {
    q = m[1] ? que(m[1]) : {}; if (m[1] && !q) return null;
    return Object.assign({ tipo: 'saldar', dir: 'yo', persona: p }, q);
  }
  return null;
}

function claveP(s) { return norm(s).replace(/^(?:a |mi |la |el |al )/, '').replace(/^(?:mi |la |el )/, ''); }
function bonito(s) { if (/[A-ZÁÉÍÓÚÑ]/.test(s)) return String(s); return String(s).replace(/(^|\s)([a-zñ])/g, function (x, a, b) { return a + b.toUpperCase(); }).replace(/\b(Mi|La|El|De|Del|Los|Las)\b/g, function (w) { return w.toLowerCase(); }).replace(/^./, function (c) { return c.toUpperCase(); }); }
function plata(v, mon) { return (mon || 'S/') + ' ' + (Math.round(v * 100) % 100 ? v.toFixed(2) : String(Math.round(v))); }
function hace(f, ahora) {
  var d = Math.floor(((ahora || Date.now()) - (f || 0)) / 864e5);
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días';
}
function dePersona(lista, dir, per) { var k = claveP(per); return lista.filter(function (o) { return o.dir === dir && claveP(o.persona) === k; }); }
// «Juan: S/ 50 y taladro (hace 3 días)»
function resumenDe(items, ahora) {
  var tot = Object.create(null), cosas = [], f = Infinity;
  items.forEach(function (o) { if (o.monto) tot[o.moneda] = (tot[o.moneda] || 0) + o.monto; if (o.cosa) cosas.push(o.cosa); f = Math.min(f, o.fecha || 0); });
  var partes = Object.keys(tot).map(function (mo) { return plata(tot[mo], mo); }).concat(cosas);
  return partes.join(' + ') + ' (' + hace(f, ahora) + ')';
}
function grupos(lista, dir) {
  var g = Object.create(null), orden = [];  // sin prototipo: un nombre como «constructor» no choca
  lista.filter(function (o) { return o.dir === dir; }).forEach(function (o) { var k = claveP(o.persona); if (!g[k]) { g[k] = []; orden.push(k); } g[k].push(o); });
  return orden.map(function (k) { return g[k]; });
}

// PURO: aplica la orden y devuelve { lista, texto }.
function aplicar(lista, c, ahora) {
  lista = (Array.isArray(lista) ? lista : []).map(function (o) { return Object.assign({}, o); });
  ahora = ahora || Date.now();
  var quien = c.persona ? bonito(c.persona) : '', Quien;
  // si ya está anotado, uso el nombre como lo escribió la primera vez («la tía Rosa»)
  if (c.persona) { var ya = lista.filter(function (o) { return claveP(o.persona) === claveP(c.persona); })[0]; if (ya) quien = bonito(ya.persona); }
  Quien = quien.charAt(0).toUpperCase() + quien.slice(1);
  if (c.tipo === 'ver') {
    var me = grupos(lista, 'me'), yo = grupos(lista, 'yo'), l = [];
    if (c.dir !== 'yo') l.push(me.length ? '🤝 Te deben:\n' + me.map(function (g) { return '• ' + bonito(g[0].persona) + ': ' + resumenDe(g, ahora); }).join('\n') : (c.dir === 'me' ? '🤝 Nadie te debe nada.' : ''));
    if (c.dir !== 'me') l.push(yo.length ? '💸 Tú debes:\n' + yo.map(function (g) { return '• ' + bonito(g[0].persona) + ': ' + resumenDe(g, ahora); }).join('\n') : (c.dir === 'yo' ? '💸 No le debes nada a nadie.' : ''));
    l = l.filter(Boolean);
    if (!l.length) return { lista: lista, texto: '🤝 No tienes préstamos anotados. Di «le presté 50 soles a Juan» o «le debo 30 soles a Ana».' };
    return { lista: lista, texto: l.join('\n\n') };
  }
  var suyos = dePersona(lista, c.dir, c.persona);
  if (c.tipo === 'uno') {
    if (!suyos.length) return { lista: lista, texto: c.dir === 'me' ? '🤝 ' + Quien + ' no te debe nada.' : '💸 No le debes nada a ' + quien + '.' };
    return { lista: lista, texto: (c.dir === 'me' ? '🤝 ' + Quien + ' te debe ' : '💸 Le debes a ' + quien + ' ') + resumenDe(suyos, ahora) + '.' };
  }
  if (c.tipo === 'anotar') {
    if (lista.length >= 100) return { lista: lista, texto: 'Ya tienes 100 préstamos anotados. Salda alguno con «Juan me pagó».' };
    var nuevo = { persona: c.persona, dir: c.dir, fecha: ahora };
    if (c.monto) { nuevo.monto = c.monto; nuevo.moneda = c.moneda || 'S/'; } else { nuevo.cosa = c.cosa; nuevo.art = c.art; }
    lista.push(nuevo);
    var todo = resumenDe(dePersona(lista, c.dir, c.persona), ahora).replace(/ \([^)]*\)$/, '');
    var que1 = c.monto ? plata(c.monto, nuevo.moneda) : nombreCosa(nuevo, 'asagi');
    return { lista: lista, texto: c.dir === 'me'
      ? '🤝 Anotado: ' + (c.monto ? Quien + ' te debe ' + que1 : 'le prestaste ' + que1 + ' a ' + quien) + '.' + (todo !== (c.monto ? que1 : c.cosa) ? ' En total: ' + todo + '.' : '') + (c.monto ? ' Cuando te pague, dime «' + quien + ' me pagó».' : ' Cuando vuelva a tus manos, dime «' + quien + ' me devolvió ' + nombreCosa(nuevo, 'daniel') + '».')
      : '💸 Anotado: ' + (c.monto ? 'le debes ' + que1 + ' a ' + quien : Quien + ' te prestó ' + nombreCosa(nuevo, 'daniel')) + '.' + (todo !== (c.monto ? que1 : c.cosa) ? ' En total: ' + todo + '.' : '') + (c.monto ? ' Cuando le pagues, dime «le pagué a ' + quien + '».' : ' Cuando lo regreses, dime «le devolví ' + nombreCosa(nuevo, 'daniel') + ' a ' + quien + '».') };
  }
  // saldar
  if (!suyos.length) return { lista: lista, texto: c.dir === 'me' ? 'No tenía anotado que ' + quien + ' te debiera algo.' : 'No tenía anotado que le debieras algo a ' + quien + '.' };
  var k = claveP(c.persona), es = function (o) { return o.dir === c.dir && claveP(o.persona) === k; }, quitado = '', extra = '';
  if (c.cosa) {
    // primero el nombre exacto; solo si no hay, uno parecido («taladro» no debe borrar «taladro grande» si existe «taladro»)
    var kc = norm(c.cosa), i = lista.findIndex(function (o) { return es(o) && o.cosa && norm(o.cosa) === kc; });
    if (i < 0) i = lista.findIndex(function (o) { return es(o) && o.cosa && (norm(o.cosa).indexOf(kc) >= 0 || kc.indexOf(norm(o.cosa)) >= 0); });
    if (i < 0) return { lista: lista, texto: 'No tenía anotado «' + c.cosa + '» con ' + quien + '. Lo que hay: ' + resumenDe(suyos, ahora) + '.' };
    quitado = nombreCosa(lista[i], 'asagi'); lista.splice(i, 1);
  } else if (c.monto) {
    var resto = c.monto, mon = c.moneda || 'S/';
    // si no hay deuda en esa moneda (debe en soles y pagó en dólares), no toco nada y lo digo
    if (!suyos.some(function (o) { return o.monto && o.moneda === mon; })) {
      var otras = suyos.filter(function (o) { return o.monto; }).map(function (o) { return o.moneda; });
      if (otras.length) return { lista: lista, texto: 'La deuda con ' + quien + ' está en ' + otras[0] + ', no en ' + mon + '. No cambié nada: dime el monto en ' + otras[0] + ' (ej.: «' + (c.dir === 'me' ? quien + ' me pagó 20' : 'le pagué 20 a ' + quien) + '»).' };
    }
    lista.forEach(function (o) { if (resto > 0 && es(o) && o.monto && o.moneda === mon) { var d = Math.min(resto, o.monto); o.monto = Math.round((o.monto - d) * 100) / 100; resto = Math.round((resto - d) * 100) / 100; } });
    lista = lista.filter(function (o) { return !(es(o) && o.cosa == null && !o.monto); });
    var aplicado = Math.round((c.monto - resto) * 100) / 100;
    quitado = plata(aplicado, mon);
    if (resto > 0) extra = c.dir === 'me' ? ' Te pagó ' + plata(resto, mon) + ' de más (no lo anoté).' : ' Le pagaste ' + plata(resto, mon) + ' de más (no lo anoté).';
  } else {
    // «Juan me pagó» sin monto: salda la plata; si solo había cosas, las devuelve todas.
    var hayPlata = suyos.some(function (o) { return o.monto; });
    lista = lista.filter(function (o) { return !(es(o) && (hayPlata ? o.monto : true)); });
    quitado = hayPlata ? 'la plata' : 'todo';
  }
  var queda = dePersona(lista, c.dir, c.persona);
  var fin = queda.length ? ' Aún queda: ' + resumenDe(queda, ahora).replace(/ \([^)]*\)$/, '') + '.' : ' Quedan a mano. ✅';
  var verbo = c.cosa || quitado === 'todo' ? (c.dir === 'me' ? ' te devolvió ' : 'Le devolviste ') : (c.dir === 'me' ? ' te pagó ' : 'Le pagaste ');
  if (quitado === 'la plata') quitado = c.dir === 'me' ? 'lo que te debía' : 'lo que le debías';
  return { lista: lista, texto: '✅ ' + (c.dir === 'me' ? Quien + verbo : verbo) + quitado + (c.dir === 'yo' ? ' a ' + quien : '') + '.' + extra + fin };
}

function leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); return true; } catch (e) { return false; } }
function hacer(c) {
  var r = aplicar(leer(), c);
  if ((c.tipo === 'anotar' || c.tipo === 'saldar') && !guardar(r.lista)) return '⚠ No pude guardar el cambio (¿memoria del celular llena?). No lo anoté; inténtalo de nuevo.';
  return r.texto;
}
// ¿Hay algo anotado con esa persona? (para «Juan me pagó» solo si Juan está; si no, la frase sigue su camino)
function existe(c) { return !!(c && c.persona && dePersona(leer(), c.dir, c.persona).length); }
// Para el contexto del cerebro: una línea corta.
function resumenCorto() {
  var l = leer(); if (!l.length) return '';
  var me = grupos(l, 'me').map(function (g) { return bonito(g[0].persona); }), yo = grupos(l, 'yo').map(function (g) { return bonito(g[0].persona); });
  return (me.length ? 'Le deben a Daniel: ' + me.slice(0, 6).join(', ') + '. ' : '') + (yo.length ? 'Daniel debe a: ' + yo.slice(0, 6).join(', ') + '.' : '');
}

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, leer: leer, existe: existe, resumenCorto: resumenCorto, dinero: dinero };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiPrestamos = API;
})();
