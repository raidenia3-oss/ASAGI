;(function () {
// ASAGI - Diario de ánimo (idea de los registros de ánimo privados y sin internet, p. ej.
// github.com/Antimatter543/mood-tracker: escala del 1 al 10 + «lo que más te sube o baja»).
//
//   «ánimo 7»  ·  «mi ánimo 8: dormí bien y fui al gym»  ·  «hoy estoy en 5»
//   «cómo ha estado mi ánimo»  ·  «mi ánimo de la semana»  ·  «borra el último ánimo»
//
// Todo se queda en el celular (localStorage), cero red, cero RAM extra. La lógica es PURA
// (registrar, resumen) para probarla sin DOM.
'use strict';

var CLAVE = 'asagi-animo', MAX = 400, DIA = 86400000;
var VACIAS = 'para pero porque como cuando donde todo toda todos todas mucho mucha poco poca estoy estaba hice tuve fue fuimos hoy ayer manana dia bien mal muy algo nada sigo tengo hace este esta esto esos esas unos unas sobre entre desde hasta luego'.split(' ');

function _n(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿¡]/g, '').trim(); }

// ------------------------------------------------------------------ órdenes
function parsear(texto) {
  var n = _n(texto).replace(/[.!?]+$/, ''), m;
  // anotar: «ánimo 7», «mi ánimo 8: …», «anota mi ánimo 6 …», «hoy estoy en 5», «hoy me siento 9/10»
  m = n.match(/^(?:anota(?:r)?\s+)?(?:mi\s+)?animo(?:\s+de\s+hoy)?(?:\s+(?:es|en|de))?\s+(\d{1,2})(?:\s*\/\s*10)?(?:\s*[:,\-–]\s*|\s+)?(.*)$/) ||
      n.match(/^hoy\s+(?:estoy|me siento|ando)\s+(?:en\s+(?:un\s+)?)?(\d{1,2})(?:\s*\/\s*10|\s+de\s+10)?(?:\s*[:,\-–]\s*|\s+)?(.*)$/);
  if (m) {
    var v = +m[1];
    if (v < 1 || v > 10) return { tipo: 'fuera' };
    var orig = String(texto).trim().replace(/[.!?]+$/, '');
    var nota = m[2] ? orig.slice(orig.length - m[2].length).trim() : '';
    return { tipo: 'anotar', v: v, nota: nota.slice(0, 140) };
  }
  if (/^(?:como (?:ha estado|va|esta|anda) mi animo|mi animo(?: de (?:la|esta) semana| del mes)?|resumen de(?: mi)? animo|diario de animo|ver (?:mi )?animo|mis animos)$/.test(n)) return { tipo: 'resumen' };
  if (/^(?:borra|quita|olvida|deshaz)\s+(?:el\s+)?ultimo animo$/.test(n)) return { tipo: 'deshacer' };
  return null;
}

// ------------------------------------------------------------------ lógica pura
function registrar(lista, v, nota, ahora) {
  var l = (lista || []).concat([{ t: ahora, v: v, nota: nota || '' }]);
  return l.length > MAX ? l.slice(l.length - MAX) : l;
}
function _prom(xs) { return xs.length ? xs.reduce(function (a, x) { return a + x.v; }, 0) / xs.length : null; }
function _r1(x) { return Math.round(x * 10) / 10; }
function _palabras(t) { return _n(t).split(/[^a-zñ]+/).filter(function (w) { return w.length > 3 && VACIAS.indexOf(w) < 0; }); }

// «lo que acompaña tus días altos/bajos»: palabra de las notas con ≥2 apariciones cuyo promedio se aleja ≥1 punto del general
function _pistas(lista) {
  var g = _prom(lista), por = {};
  lista.forEach(function (x) {
    var vistas = {};
    _palabras(x.nota).forEach(function (w) { if (vistas[w]) return; vistas[w] = 1; (por[w] = por[w] || []).push(x.v); });
  });
  var cand = Object.keys(por).filter(function (w) { return por[w].length >= 2; }).map(function (w) {
    return { w: w, p: por[w].reduce(function (a, b) { return a + b; }, 0) / por[w].length, c: por[w].length };
  });
  var sube = cand.filter(function (c) { return c.p >= g + 1; }).sort(function (a, b) { return b.p - a.p || b.c - a.c; })[0];
  var baja = cand.filter(function (c) { return c.p <= g - 1; }).sort(function (a, b) { return a.p - b.p || b.c - a.c; })[0];
  return { sube: sube || null, baja: baja || null };
}

function _fecha(t) { try { return new Date(t).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return ''; } }

function resumen(lista, ahora) {
  lista = lista || [];
  if (!lista.length) return '📓 Aún no anotas tu ánimo. Prueba: «ánimo 7: dormí bien». Una vez al día basta; en una semana te digo qué te sube y qué te baja.';
  var sem = lista.filter(function (x) { return x.t > ahora - 7 * DIA; });
  var ant = lista.filter(function (x) { return x.t <= ahora - 7 * DIA && x.t > ahora - 14 * DIA; });
  var l = [];
  if (sem.length) {
    var ps = _prom(sem);
    l.push('📓 Tu ánimo esta semana: ' + _r1(ps) + '/10 (' + sem.length + (sem.length === 1 ? ' registro' : ' registros') + ').');
    if (ant.length) {
      var d = ps - _prom(ant);
      l.push(Math.abs(d) < 0.5 ? '↔ Parecido a la semana pasada.' : d > 0 ? '↗ Mejor que la semana pasada (+' + _r1(d) + ').' : '↘ Un poco más bajo que la semana pasada (' + _r1(d) + ').');
    }
    var mejor = sem.reduce(function (a, x) { return x.v > a.v ? x : a; }), peor = sem.reduce(function (a, x) { return x.v < a.v ? x : a; });
    if (mejor.v !== peor.v) {
      l.push('⭐ Mejor: ' + _fecha(mejor.t) + ' (' + mejor.v + ')' + (mejor.nota ? ' — ' + mejor.nota : ''));
      l.push('☁ Más bajo: ' + _fecha(peor.t) + ' (' + peor.v + ')' + (peor.nota ? ' — ' + peor.nota : ''));
    }
  } else {
    l.push('📓 Esta semana no anotaste tu ánimo. Tu último fue ' + lista[lista.length - 1].v + '/10 (' + _fecha(lista[lista.length - 1].t) + ').');
  }
  var p = _pistas(lista);
  if (p.sube) l.push('💡 Cuando anotas «' + p.sube.w + '» tu ánimo sube (' + _r1(p.sube.p) + ' en promedio).');
  if (p.baja) l.push('💡 Cuando anotas «' + p.baja.w + '» tu ánimo baja (' + _r1(p.baja.p) + ' en promedio).');
  if (!p.sube && !p.baja && lista.length < 6) l.push('Tip: agrega una nota corta, como «ánimo 6: poco sueño», y con unos días más te digo qué te sube y qué te baja.');
  return l.join('\n');
}

function respuestaAnotado(lista, v, ahora) {
  var sem = lista.filter(function (x) { return x.t > ahora - 7 * DIA; });
  var txt = '📓 Anotado: ' + v + '/10.' + (sem.length > 1 ? ' Promedio de la semana: ' + _r1(_prom(sem)) + '.' : '');
  if (v <= 3) txt += '\nDía pesado. Si quieres hablarlo, aquí estoy; y si se repite varios días, conversarlo con alguien de confianza ayuda.';
  else if (v >= 9) txt += '\n¡Qué buen día! 🎉';
  return txt + '\nPara ver tu semana: «cómo ha estado mi ánimo».';
}

// ------------------------------------------------------------------ con almacenamiento
function _leer() { try { var l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function _guardar(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) {} }

function ejecutar(c, decir) {
  if (!c) return undefined;
  var ahora = Date.now(), l;
  if (c.tipo === 'fuera') { decir('Usa un número del 1 al 10. Ej.: «ánimo 7: buen día en la chamba».'); return true; }
  if (c.tipo === 'anotar') { l = registrar(_leer(), c.v, c.nota, ahora); _guardar(l); decir(respuestaAnotado(l, c.v, ahora)); return true; }
  if (c.tipo === 'resumen') { decir(resumen(_leer(), ahora)); return true; }
  if (c.tipo === 'deshacer') {
    l = _leer();
    if (!l.length) { decir('No hay ánimos anotados.'); return true; }
    var x = l.pop(); _guardar(l);
    decir('Listo, quité el último (' + x.v + '/10, ' + _fecha(x.t) + ').');
    return true;
  }
  return undefined;
}

var API = { parsear: parsear, ejecutar: ejecutar, registrar: registrar, resumen: resumen, respuestaAnotado: respuestaAnotado, _pistas: _pistas };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiAnimo = API;
})();
