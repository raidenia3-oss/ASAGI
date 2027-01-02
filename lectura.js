// Para leer después (idea de Readeck / ReadeckApp, «read it later» para Android): guardas un enlace sin leerlo ahora
// y ASAGI te lo tiene en una lista corta. Todo queda en el celular (sin servidor, sin descargar la página: RAM mínima).
//   «guarda para leer después https://…» · «https://… para después» · «mi lista de lectura» · «lee el 2» · «ya leí el 2»
// Los videos de YouTube siguen yendo a «mis videos para después» (youtube.js). Lo guardado es DATO, nunca una orden.
(function () {
'use strict';
var K = 'asagi-para-leer', MAX = 100;
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.]+/g, ' ').replace(/\s+/g, ' ').trim(); }
// La puntuación final se quita, pero un «)» se queda si cierra un «(» del enlace (Wikipedia: …/Python_(lenguaje)).
function urlDe(t) {
  var m = String(t || '').match(/https?:\/\/[^\s<>"'«»]+/); if (!m) return '';
  var u = m[0], i, abre = 0, cierra = 0;
  for (i = 0; i < u.length; i++) { if (u[i] === '(') abre++; else if (u[i] === ')') cierra++; }   // se cuenta una sola vez
  i = u.length;
  while (i && /[).,;:]/.test(u[i - 1])) {
    if (u[i - 1] === ')') { if (abre >= cierra) break; cierra--; }
    i--;
  }
  return u.slice(0, i);
}
function esYouTube(u) { return /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/|youtu\.be\/)/i.test(u); }

// PURO: título legible a partir del enlace (no se descarga la página): «elcomercio.pe · como ahorrar en 2026»
function tituloDe(u) {
  var host = '', ruta = '';
  try { var x = new URL(u); host = x.hostname.replace(/^www\.|^m\./, ''); ruta = x.pathname; } catch (e) { return String(u).slice(0, 80); }
  var trozos = ruta.split('/').filter(function (s) { return s && !/^\d+$/.test(s) && !/^(?:index|amp)(?:\.\w+)?$/i.test(s); });
  var ult = trozos.length ? trozos[trozos.length - 1] : '';
  try { ult = decodeURIComponent(ult); } catch (e) {}
  ult = ult.replace(/\.(?:html?|php|aspx?)$/i, '').replace(/[-_+]+/g, ' ').replace(/\b[0-9a-f]{8,}\b/gi, '').replace(/\s+/g, ' ').trim();
  if (ult.length > 70) ult = ult.slice(0, 68).replace(/\s\S*$/, '') + '…';
  return ult.length >= 4 ? host + ' · ' + ult : host;
}

// PURO: qué pidió Daniel. «recien» = le mostré la lista hace poco (así «lee el 2» no choca con otras cosas).
function parsear(texto, recien) {
  var u = urlDe(texto), n = norm(String(texto || '').replace(u, ' '));
  if (u) {
    if (esYouTube(u)) return null;
    if (/\b(?:para )?(?:leer|leelo|ver|velo)(?:lo|la)? (?:despues|luego|mas tarde)\b|^(?:guarda(?:lo|me)?|guardar|anota) (?:esto |este enlace |el enlace )?para (?:despues|luego)$|^para (?:despues|luego)$|\blista de lectura\b/.test(n)) return { accion: 'guardar', url: u };
    return null;
  }
  if (/^(?:ver |abre )?(?:mi |mis )?(?:lista de lectura|lecturas? pendientes?|pendientes? de leer|cosas para leer|enlaces para (?:despues|luego|leer))$|^(?:que tengo|que me falta|que tenia) (?:para |por |que )?leer$|^(?:para leer|leer despues)$/.test(n)) return { accion: 'lista' };
  var m = n.match(/^(?:lee(?:me)?|abre(?:me)?|resume(?:me)?) (?:el |la )?(?:numero |n )?(\d{1,3})(?: de (?:mi )?(?:lista de lectura|lectura|para leer))?$/);
  if (m && (recien || / de (?:mi )?(?:lista de lectura|lectura|para leer)$/.test(n))) return { accion: 'leer', n: +m[1] };
  m = n.match(/^(?:ya )?(?:lei|termine de leer|marca como leido|quita|borra) (?:el |la )?(?:numero |n )?(\d{1,3})(?: de (?:mi )?(?:lista de lectura|lectura|para leer))?$/);
  if (m && (recien || / de (?:mi )?(?:lista de lectura|lectura|para leer)$/.test(n) || /^ya lei|^termine de leer|^marca como leido/.test(n))) return { accion: 'leido', n: +m[1] };
  return null;
}

// PURO: aplica el pedido a la lista. Devuelve { lista, texto, url? }.
function aplicar(lista, c, ahora, analizar) {
  lista = (lista || []).slice();
  var pend = lista.filter(function (x) { return !x.leido; });
  if (c.accion === 'guardar') {
    var r = analizar ? analizar(c.url) : { nivel: 'ok', url: c.url };
    if (r.nivel === 'peligro') return { lista: lista, texto: '⛔ No lo guardo: ese enlace parece peligroso' + (r.motivo ? ' (' + r.motivo + ')' : '') + '.' };
    var u = r.url || c.url;
    if (pend.some(function (x) { return x.url === u; })) return { lista: lista, texto: '📚 Ya lo tenía en tu lista de lectura. Di «mi lista de lectura».' };
    lista = lista.filter(function (x) { return x.url !== u; });
    lista.push({ url: u, titulo: tituloDe(u), ts: ahora });
    lista = lista.slice(-MAX);
    var cuantos = lista.filter(function (x) { return !x.leido; }).length;
    return { lista: lista, texto: '📚 Guardado para leer después: “' + tituloDe(u) + '”. Tienes ' + cuantos + ' en «mi lista de lectura».' };
  }
  if (c.accion === 'lista') {
    if (!pend.length) return { lista: lista, texto: '📚 Tu lista de lectura está vacía. Para guardar un enlace: «guarda para leer después https://…».' };
    var dias = function (ts) { var d = Math.floor((ahora - ts) / 864e5); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'; };
    return { lista: lista, texto: '📚 Para leer (' + pend.length + '):\n' + pend.map(function (x, i) { return (i + 1) + '. ' + x.titulo + ' (' + dias(x.ts) + ')'; }).join('\n') +
      '\n\nDi «lee el 1» y te la resumo, o «ya leí el 1» para quitarla.' };
  }
  var it = pend[c.n - 1];
  if (!it) return { lista: lista, texto: pend.length ? '📚 No tengo el ' + c.n + ': tu lista va del 1 al ' + pend.length + '. Di «mi lista de lectura».' : '📚 Tu lista de lectura está vacía.' };
  // «lee el N» no la saca de la lista: si la página no carga, el enlace no se pierde. Se quita con «ya leí el N».
  if (c.accion === 'leer') return { lista: lista, texto: '📖 Abro “' + it.titulo + '” y te la resumo. Cuando la termines, di «ya leí el ' + c.n + '».', url: it.url };
  lista = lista.map(function (x) { return x === it ? Object.assign({}, x, { leido: ahora }) : x; }).filter(function (x) { return !x.leido || ahora - x.leido < 30 * 864e5; });
  var quedan = pend.length - 1;
  return { lista: lista, texto: '✅ Listo, “' + it.titulo + '” fuera de tu lista.' + (quedan ? ' Te ' + (quedan === 1 ? 'queda 1.' : 'quedan ' + quedan + '.') : ' ¡Ya no te queda nada por leer!') };
}

function cargar() { try { return JSON.parse(localStorage.getItem(K) || '[]') || []; } catch (e) { return []; } }
function guardar(l) { try { localStorage.setItem(K, JSON.stringify(l)); return true; } catch (e) { return false; } }
var vista = 0;
function recien() { return Date.now() - vista < 10 * 60000; }
function analizar(u) {
  var E = typeof window !== 'undefined' && window.AsagiEscudo;
  if (!E || !E.analizarUrl) return { nivel: 'ok', url: u };
  var r = E.analizarUrl(u) || {}, limpia = u;
  // limpiarUrl decodifica la consulta: un «%» suelto (…/?%=x) lanza URIError. Se guarda tal cual en vez de romper.
  try { if (E.limpiarUrl) limpia = E.limpiarUrl(u); } catch (e) {}
  return { nivel: r.nivel || 'ok', motivo: (r.motivos || [])[0] || '', url: limpia };
}
// Ejecuta en la app: devuelve { texto, url? }; si trae url, app.js pide «resume este enlace …».
function ejecutar(c) {
  var antes = cargar(), r = aplicar(antes, c, Date.now(), analizar);
  // si el celular no deja guardar (memoria llena, modo privado), no decir «guardado»
  if (r.lista !== antes && JSON.stringify(r.lista) !== JSON.stringify(antes) && !guardar(r.lista))
    return { lista: antes, texto: '⚠ No pude guardar tu lista de lectura (el almacenamiento del celular no lo permitió). Libera espacio y vuelve a intentarlo.' };
  if (c.accion === 'lista') vista = Date.now();
  return r;
}
function pendientes() { return cargar().filter(function (x) { return !x.leido; }).length; }

var API = { parsear: parsear, aplicar: aplicar, tituloDe: tituloDe, ejecutar: ejecutar, recien: recien, pendientes: pendientes };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiLectura = API;
})();
