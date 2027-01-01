// Propósitos y metas del año, sin internet ni cerebro (idea de FriesI23/mhabit: metas medibles con
// objetivo y una «puntuación» que compara tu avance con lo que va del año).
//   «mi propósito es leer 12 libros» · «propósito de año nuevo: bajar 5 kilos» · «este año quiero ir a Cusco»
//   «avancé 1 en leer» · «avancé 300 en ahorrar» · «llevo 4 en leer» · «cumplí ir a Cusco»
//   «mis propósitos» / «cómo voy con mis metas» · «borra el propósito de leer»
// Se guarda en el celular (localStorage 'asagi-propositos'); nada sale del teléfono.
(function () {
'use strict';
var CLAVE = 'asagi-propositos';
// Números antes de quitar signos: «5.000» -> «5000» (miles) y «2.5» -> «2,5» (decimal), para que el punto no los junte.
function pre(t) { return String(t || '').replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d)\.(\d)/g, '$1,$2').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(); }
function norm(t) { return pre(String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')); }
// El texto original con tildes, recortado a la parte que coincide en el normalizado.
function orig(t, parteNorm) {
  var o = pre(t), n = norm(o), i = n.indexOf(parteNorm);
  return i >= 0 && n.length === o.length ? o.substr(i, parteNorm.length) : parteNorm;
}
var NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100, mil: 1000 };
function numero(s) { s = String(s || '').replace(',', '.'); var x = parseFloat(s); if (!isNaN(x)) return x; return NUM[s] || null; }

// «leer 12 libros» -> { meta: 12, unidad: 'libros' }; «ir a Cusco» -> { meta: 0 }
function medir(texto) {
  var n = norm(texto), m = n.match(/(?:^|\s)(\d+(?:[.,]\d+)?|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien|mil)(?=[\s,;:]|$)(?:[,;:]?\s+(?:de\s+)?([a-zñ]{2,20}))?/);
  if (!m) return { meta: 0, unidad: '' };
  var v = numero(m[1]);
  // «un viaje», «una casa» sin más número no son metas medibles
  if (!v || (v === 1 && /^un/.test(m[1]))) return { meta: 0, unidad: '' };
  return { meta: v, unidad: m[2] || '' };
}

// «para 2028», «en el 2028» -> 2028 (o 0 si no dice año)
function anioDicho(s) { var m = String(s || '').match(/\b(20\d\d)\b/); return m ? +m[1] : 0; }
// PURO: entiende la frase o devuelve null.
function parsear(t) {
  var n = norm(t), m;
  var PROP = '(?:proposito|propositos|meta|metas|resolucion)';
  if (new RegExp('^(?:mis |ver mis |muestrame mis |cuales son mis )' + PROP + '(?: (?:de|del|para el|para) (?:ano nuevo|este ano|el ano|20\\d\\d))?$').test(n) ||
      new RegExp('^(?:como voy|como van|como va) (?:con )?(?:mis |el |los )?' + PROP + '$').test(n)) return { tipo: 'ver', anio: anioDicho(n) };
  if ((m = n.match(new RegExp('^(?:borra|quita|elimina|olvida) (?:el |la |mi )?' + PROP + ' (?:de |del )?(.{2,80})$')))) return { tipo: 'borrar', cual: m[1] };
  if ((m = n.match(new RegExp('^(?:ya )?cumpli (?:(?:mi |el |la )?' + PROP + ' (?:de |del )?)?(.{2,80})$'))) && !/anos$/.test(m[1])) return { tipo: 'cumplido', cual: m[1], explicito: new RegExp(PROP).test(n) };
  if ((m = n.match(/^(?:avance|avanze|sume) (?:(\d+(?:[.,]\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) )?(?:en|a|con) (?:mi (?:proposito|meta) (?:de )?)?(.{2,60})$/)))
    return { tipo: 'avance', suma: m[1] ? numero(m[1]) : 1, cual: m[2] };
  if ((m = n.match(/^(?:avance|avanze)(?: (\d+(?:[.,]\d+)?))?$/))) return { tipo: 'avance', suma: m[1] ? numero(m[1]) : 1, cual: '' };
  if ((m = n.match(/^llevo (\d+(?:[.,]\d+)?) (?:en|de) (?:mi (?:proposito|meta) (?:de )?)?(.{2,60})$/))) return { tipo: 'llevo', valor: numero(m[1]), cual: m[2] };
  if ((m = n.match(new RegExp('^(?:mi |nuevo |nueva |un |una )?' + PROP + '((?: (?:de|del|para el|para|en el|en) (?:ano nuevo|este ano|el ano|20\\d\\d)| 20\\d\\d)?)(?: es| sera)?:? (.{3,100})$'))) && !/^(?:para |en )/.test(m[2])) {
    var cuerpo = m[2].replace(/^(?:de|del) /, '');                      // «mi propósito de leer 12 libros»
    if (cuerpo.length >= 3) return { tipo: 'nuevo', texto: orig(t, cuerpo), anio: anioDicho(m[1]) };
  }
  if ((m = n.match(/^(este ano|el proximo ano|el ano que viene|en 20\d\d|para el 20\d\d|en el 20\d\d|para 20\d\d) (?:quiero|voy a|me propongo) (.{3,100})$/)))
    return { tipo: 'nuevo', texto: orig(t, m[2]), anio: anioDicho(m[1]) || (/proximo|que viene/.test(m[1]) ? -1 : 0) };
  return null;
}

// Año al que pertenece un propósito nuevo: del 26 de diciembre en adelante ya cuenta para el año que viene.
function anioPara(hoy) { return hoy.getMonth() === 11 && hoy.getDate() >= 26 ? hoy.getFullYear() + 1 : hoy.getFullYear(); }
// Fracción del año ya pasada (0 si el año aún no empieza).
function fraccionAnio(anio, hoy) {
  var ini = new Date(anio, 0, 1).getTime(), fin = new Date(anio + 1, 0, 1).getTime(), x = hoy.getTime();
  return x <= ini ? 0 : x >= fin ? 1 : (x - ini) / (fin - ini);
}
function barra(f) { var k = Math.max(0, Math.min(10, Math.round(f * 10))); return '▰'.repeat(k) + '▱'.repeat(10 - k); }
function fmt(x) { return Math.round(x * 100) / 100 === Math.round(x) ? String(Math.round(x)) : String(Math.round(x * 100) / 100).replace('.', ','); }
function mayus(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }

// Busca el propósito que más se parece (por palabras).
// Empates: gana el del año en curso, luego el que sigue abierto, luego el más nuevo.
function buscar(lista, cual, anio) {
  var q = norm(cual).split(' ').filter(function (w) { return w.length >= 3 && !/^(?:los|las|del|con|para|mis|que)$/.test(w); });
  if (!q.length) return -1;
  var mejor = -1, pts = 0;
  lista.forEach(function (p, i) {
    var t = norm(p.texto), s = 0;
    q.forEach(function (w) { if (t.indexOf(w) >= 0 || t.indexOf(w.replace(/s$/, '')) >= 0) s++; });
    if (!s) return;
    var sc = s * 100 + (anio && p.anio === anio ? 20 : anio && p.anio > anio ? 10 : 0) + (p.hecho ? 0 : 5);
    if (sc >= pts) { pts = sc; mejor = i; }
  });
  return mejor;
}

// Palabra corta para nombrar el propósito en las órdenes («leer», «cusco»).
function clave(texto) { var w = norm(texto).split(' '); return w.filter(function (x) { return x.length >= 3 && !/^\d/.test(x); })[0] || w[0]; }
function linea(p, frac) {
  if (p.hecho) return '• ' + mayus(p.texto) + ' — ✅ ¡cumplido!';
  if (!p.meta) return '• ' + mayus(p.texto) + ' — en camino (di «cumplí ' + clave(p.texto) + '» cuando lo logres)';
  var f = Math.min(1, (p.valor || 0) / p.meta), u = p.unidad ? ' ' + p.unidad : '';
  var t = '• ' + mayus(p.texto) + '\n   ' + barra(f) + ' ' + fmt(p.valor || 0) + '/' + fmt(p.meta) + u + ' (' + Math.round(f * 100) + '%)';
  if (frac > 0.02 && frac < 1) {
    var debe = p.meta * frac;
    t += (p.valor || 0) + 1e-9 >= debe * 0.9 ? ' · vas a tiempo 👍' : ' · vas atrasado: a estas alturas irías por ' + fmt(Math.ceil(debe)) + u;
  }
  return t;
}

// PURO: aplica la orden y devuelve { lista, texto }. hoy = Date.
function aplicar(lista, c, hoy) {
  hoy = hoy || new Date();
  lista = (Array.isArray(lista) ? lista : []).map(function (p) { return Object.assign({}, p); });
  var anio = anioPara(hoy);
  if (c.tipo === 'nuevo' && c.anio) anio = c.anio === -1 ? hoy.getFullYear() + 1 : c.anio;
  if (c.tipo === 'ver' && c.anio) anio = c.anio;
  var delAnio = function () { return lista.filter(function (p) { return p.anio === anio; }); };
  var cual = function () {
    if (c.cual) return buscar(lista, c.cual, anio);
    var abiertos = lista.map(function (p, i) { return p.anio === anio && !p.hecho ? i : -1; }).filter(function (i) { return i >= 0; });
    return abiertos.length === 1 ? abiertos[0] : -1;
  };
  var noHay = function () { return { lista: lista, texto: lista.length ? 'No encontré ese propósito. Di «mis propósitos» para ver cuáles tienes.' : '🎯 Aún no tienes propósitos. Di, por ejemplo, «mi propósito es leer 12 libros».' }; };

  if (c.tipo === 'nuevo') {
    var texto = String(c.texto || '').trim().replace(/^(?:es|sera)\s+/i, '');
    if (!texto) return { lista: lista, texto: '¿Cuál es el propósito? Ej.: «mi propósito es leer 12 libros».' };
    var ya = lista.findIndex(function (p) { return p.anio === anio && norm(p.texto) === norm(texto); });
    if (ya >= 0) return { lista: lista, texto: '🎯 Ese propósito ya lo tenías anotado para ' + anio + '.' };
    if (delAnio().length >= 30) return { lista: lista, texto: 'Ya tienes 30 propósitos para ' + anio + '. Borra alguno con «borra el propósito de …».' };
    var med = medir(texto);
    lista.push({ texto: texto, anio: anio, meta: med.meta, unidad: med.unidad, valor: 0, hecho: false, creado: hoy.getTime() });
    var cl = clave(texto);
    return { lista: lista, texto: '🎯 Anotado para ' + anio + ': “' + mayus(texto) + '”.' +
      (med.meta ? ' Meta: ' + fmt(med.meta) + (med.unidad ? ' ' + med.unidad : '') + '. Cuando avances di «avancé 1 en ' + cl + '».' : ' Cuando lo logres di «cumplí ' + cl + '».') +
      ' Para verlos: «mis propósitos».' };
  }
  if (c.tipo === 'avance' || c.tipo === 'llevo') {
    var i = cual();
    if (i < 0) return c.cual ? noHay() : { lista: lista, texto: '¿En cuál avanzaste? Ej.: «avancé 1 en leer».' };
    var p = lista[i];
    if (!p.meta) { p.hecho = true; return { lista: lista, texto: '✅ ¡Bien! Marqué “' + mayus(p.texto) + '” como cumplido. 🎉' }; }
    var antes = p.valor || 0;
    p.valor = c.tipo === 'llevo' ? Math.max(0, c.valor || 0) : Math.max(0, antes + (c.suma || 1));
    var r = (c.tipo === 'llevo' ? '📈 Anotado: llevas ' : '📈 +' + fmt(c.suma || 1) + '. Llevas ') + fmt(p.valor) + '/' + fmt(p.meta) + (p.unidad ? ' ' + p.unidad : '') + ' en “' + mayus(p.texto) + '”.';
    if (!p.hecho && p.valor >= p.meta) { p.hecho = true; r += ' 🎉 ¡Propósito cumplido!'; }
    else if (!p.hecho) r += ' Te faltan ' + fmt(p.meta - p.valor) + '.';
    return { lista: lista, texto: r };
  }
  if (c.tipo === 'cumplido') {
    var j = cual(); if (j < 0) return noHay();
    if (lista[j].hecho) return { lista: lista, texto: '✅ “' + mayus(lista[j].texto) + '” ya estaba cumplido. ¡Crack!' };
    lista[j].hecho = true; if (lista[j].meta) lista[j].valor = Math.max(lista[j].valor || 0, lista[j].meta);
    var quedan = lista.filter(function (p) { return p.anio === lista[j].anio && !p.hecho; }).length;
    return { lista: lista, texto: '🎉 ¡Cumpliste “' + mayus(lista[j].texto) + '”!' + (quedan ? ' Te quedan ' + quedan + ' propósito(s) de ' + lista[j].anio + '.' : ' ¡Ya cumpliste todos los de ' + lista[j].anio + '!') };
  }
  if (c.tipo === 'borrar') {
    var k = cual(); if (k < 0) return noHay();
    var fuera = lista.splice(k, 1)[0];
    return { lista: lista, texto: '🗑 Borré el propósito “' + mayus(fuera.texto) + '”.' };
  }
  // ver
  var ds = delAnio();
  if (!ds.length) {
    var viejos = lista.filter(function (p) { return p.anio < anio; });
    return { lista: lista, texto: '🎯 Aún no tienes propósitos para ' + anio + '. Di, por ejemplo, «mi propósito es leer 12 libros» o «este año quiero ir a Cusco».' +
      (viejos.length ? '\n(De años pasados cumpliste ' + viejos.filter(function (p) { return p.hecho; }).length + ' de ' + viejos.length + '.)' : '') };
  }
  var frac = fraccionAnio(anio, hoy), hechos = ds.filter(function (p) { return p.hecho; }).length;
  var cab = '🎯 Tus propósitos ' + anio + ' (' + hechos + ' de ' + ds.length + ' cumplidos' + (frac > 0 ? '; el año va al ' + Math.round(frac * 100) + '%' : '; el año aún no empieza') + '):';
  return { lista: lista, texto: cab + '\n' + ds.slice().sort(function (a, b) { return (a.hecho ? 1 : 0) - (b.hecho ? 1 : 0); }).map(function (p) { return linea(p, frac); }).join('\n') +
    (ds.some(function (p) { return !p.hecho && p.meta; }) ? '\nAvanza con «avancé 1 en …» o «cumplí …».' : '') };
}

function leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); return true; } catch (e) { return false; } }
// ¿La frase apunta a un propósito anotado? (para no robarle «ya cumplí con la tarea» a otros módulos)
function existe(c) { if (c.explicito || c.tipo === 'ver' || c.tipo === 'nuevo' || c.tipo === 'borrar') return true; var l = leer();
  if (!c.cual) return l.some(function (p) { return !p.hecho; }); return buscar(l, c.cual, anioPara(new Date())) >= 0; }
function hacer(c, hoy) {
  var r = aplicar(leer(), c, hoy);
  if (c.tipo !== 'ver' && !guardar(r.lista)) return r.texto + '\n⚠ Ojo: no pude guardarlo (memoria del celular llena).';
  return r.texto;
}

var API = { parsear: parsear, aplicar: aplicar, hacer: hacer, existe: existe, medir: medir, anioPara: anioPara, fraccionAnio: fraccionAnio };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiPropositos = API;
})();
