;(function () {
// ASAGI - Login con Google + lectura de ganancias de AdSense (solo lectura).
// Usa Google Identity Services (GIS) en el navegador, SIN servidor (encaja con la regla "sin HTTP").
// Sirve para LEER cuánto llevas en AdSense (AdSense Management API), NO para servir anuncios:
// los anuncios van en la web pública, nunca dentro de ASAGI (eso sería tráfico inválido = baneo).
// Daniel crea 1 vez el ID de cliente OAuth y lo pega aquí; nunca se piden contraseñas ni tokens en el chat.
// decodificarIdToken / parsearInforme / parsear son PUROS y testeables.
'use strict';

var K_CLIENTE = 'asagi-google-cliente';   // ID de cliente OAuth (lo pega Daniel)
var K_TOKEN = 'asagi-google-token';       // access token + caducidad
var SCOPE = 'https://www.googleapis.com/auth/adsense.readonly openid email profile';

function _store() { try { return (typeof window !== 'undefined') ? window.localStorage : null; } catch (e) { return null; } }

// PURO: decodifica el payload de un id_token (JWT). -> {email, name, sub, picture, exp} | null
function _b64url(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  try { if (typeof atob === 'function') return decodeURIComponent(escape(atob(s))); } catch (e) {}
  try { return Buffer.from(s, 'base64').toString('utf8'); } catch (e) { return ''; }
}
function decodificarIdToken(jwt) {
  var p = String(jwt == null ? '' : jwt).split('.'); if (p.length < 2) return null;
  try { var o = JSON.parse(_b64url(p[1])); return { email: o.email || '', name: o.name || '', sub: o.sub || '', picture: o.picture || '', exp: o.exp || 0 }; }
  catch (e) { return null; }
}

// PURO: saca el total de ganancias de un informe de la AdSense Management API v2. -> {total, moneda}
function parsearInforme(json) {
  try {
    var h = (json.headers || []).map(function (x) { return x.name || x.type || ''; });
    var cells = (json.totals && json.totals.cells) || [];
    var i = h.indexOf('ESTIMATED_EARNINGS'); if (i < 0) i = 0;
    var moneda = (json.headers && json.headers[i] && json.headers[i].currencyCode) || json.currency || 'USD';
    var val = cells[i] && (cells[i].value != null ? cells[i].value : cells[i]);
    return { total: (val != null ? String(val) : '0'), moneda: moneda };
  } catch (e) { return { total: '0', moneda: 'USD' }; }
}

function cliente() { var s = _store(); try { return (s && s.getItem(K_CLIENTE)) || ''; } catch (e) { return ''; } }
function guardarCliente(id) { var s = _store(); try { s && s.setItem(K_CLIENTE, String(id || '').trim()); } catch (e) {} }
function token() { var s = _store(); try { var t = JSON.parse((s && s.getItem(K_TOKEN)) || 'null'); return (t && t.exp > Date.now()) ? t : null; } catch (e) { return null; } }
function _guardarToken(tok, segs) { var s = _store(); try { s && s.setItem(K_TOKEN, JSON.stringify({ tok: tok, exp: Date.now() + (segs || 3000) * 1000 })); } catch (e) {} }

// Carga Google Identity Services bajo demanda (solo al conectar, no en cada arranque). -> Promise
function _cargarGIS() {
  return new Promise(function (resolve, reject) {
    if (typeof window === 'undefined') return reject(new Error('sin ventana'));
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return resolve();
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = function () { resolve(); }; s.onerror = function () { reject(new Error('no cargó Google (¿sin internet?)')); };
    document.head.appendChild(s);
  });
}

// Inicia sesión con Google (GIS). Carga GIS sola; necesita el ID de cliente. -> Promise<token>
async function conectar() {
  var id = cliente();
  if (!id) throw new Error('Falta el ID de cliente de Google. Pégalo con «cliente google: TU_ID».');
  await _cargarGIS();
  return new Promise(function (resolve, reject) {
    var g = window.google && window.google.accounts && window.google.accounts.oauth2;
    if (!g) return reject(new Error('Google Identity Services no disponible.'));
    var tc = g.initTokenClient({
      client_id: id, scope: SCOPE,
      callback: function (resp) { if (resp && resp.access_token) { _guardarToken(resp.access_token, resp.expires_in); resolve(resp.access_token); } else reject(new Error('sin token')); }
    });
    tc.requestAccessToken();
  });
}

// Lee las ganancias estimadas del mes en curso. -> {total, moneda}
async function ganancias() {
  var t = token(); if (!t) t = { tok: await conectar() };
  var hoy = new Date(), y = hoy.getFullYear(), m = hoy.getMonth() + 1;
  var url = 'https://adsense.googleapis.com/v2/accounts/-/reports:generate'
    + '?dateRange=CUSTOM&startDate.year=' + y + '&startDate.month=' + m + '&startDate.day=1'
    + '&endDate.year=' + y + '&endDate.month=' + m + '&endDate.day=' + hoy.getDate()
    + '&metrics=ESTIMATED_EARNINGS';
  var r = await fetch(url, { headers: { Authorization: 'Bearer ' + t.tok } });
  if (!r.ok) throw new Error('adsense ' + r.status);
  return parsearInforme(await r.json());
}

// PURO: comandos. «cliente google: ID» | «conectar google» | «mis ganancias»/«cuánto gané»
function parsear(texto) {
  var raw = String(texto == null ? '' : texto).trim(), m;
  if ((m = raw.match(/^cliente\s+google\s*:?\s*(\S+)/i))) return { accion: 'cliente', id: m[1] };
  if (/^(conectar|conecta|inicia(r)?\s+sesi[oó]n|login)\s+(con\s+)?google$/i.test(raw)) return { accion: 'conectar' };
  if (/^(mis?\s+ganancias|cu[aá]nto\s+gan[eé]|adsense|ganancias)/i.test(raw)) return { accion: 'ganancias' };
  return null;
}

var API = { decodificarIdToken: decodificarIdToken, parsearInforme: parsearInforme, parsear: parsear, conectar: conectar, ganancias: ganancias, cliente: cliente, guardarCliente: guardarCliente, token: token, SCOPE: SCOPE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiGoogle = API;

})();
