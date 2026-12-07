;(function () {
// ASAGI - Panel de uso (idea del dashboard del JARVIS del video): conversaciones, mensajes,
// % por voz y una gráfica simple de los últimos días. Todo local (localStorage), sin servidor.
// vacio/registrar/resumen/barra/parsear son PUROS y testeables; render arma el panel con la paleta.
'use strict';

var CLAVE = 'asagi-uso-v1';
var CORTE = 30 * 60 * 1000;   // 30 min sin hablar = nueva conversación

function _fecha(ts) { var d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

// PURO: estado inicial.
function vacio() { return { conv: 0, user: 0, bot: 0, voz: 0, dias: {}, primera: 0, ultima: 0 }; }

// PURO: suma un evento al estado y devuelve el estado nuevo (no muta el que entra).
// evento: {tipo:'user'|'bot', voz:bool, ts}.
function registrar(estado, evento) {
  var e = Object.assign(vacio(), estado || {});
  e.dias = Object.assign({}, e.dias);
  var ts = evento && evento.ts || Date.now();
  if (!e.primera) e.primera = ts;
  if (evento.tipo === 'user') {
    if (!e.ultima || ts - e.ultima > CORTE) e.conv++;
    e.user++;
    if (evento.voz) e.voz++;
  } else if (evento.tipo === 'bot') {
    e.bot++;
  }
  var f = _fecha(ts);
  e.dias[f] = (e.dias[f] || 0) + 1;
  e.ultima = ts;
  return e;
}

// PURO: números listos para mostrar.
function resumen(estado, hoyTs) {
  var e = Object.assign(vacio(), estado || {});
  var mensajes = e.user + e.bot;
  var pctVoz = e.user ? Math.round((e.voz / e.user) * 100) : 0;
  var hoy = hoyTs || Date.now();
  var dias = [];
  for (var i = 6; i >= 0; i--) { var f = _fecha(hoy - i * 86400000); dias.push({ fecha: f, n: (e.dias && e.dias[f]) || 0 }); }
  return { conv: e.conv, mensajes: mensajes, user: e.user, bot: e.bot, pctVoz: pctVoz, dias: dias };
}

// PURO: barra de bloques (ancho fijo) para un valor relativo a un máximo.
function barra(n, max, ancho) {
  ancho = ancho || 12; max = max || 1;
  var llenos = Math.round((Math.max(0, n) / max) * ancho);
  if (n > 0 && llenos === 0) llenos = 1;
  return '█'.repeat(Math.min(ancho, llenos)) + '░'.repeat(Math.max(0, ancho - llenos));
}

// PURO: ¿este mensaje pide el panel de uso?
function parsear(texto) {
  var n = String(texto == null ? '' : texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  return /^(panel de uso|mis? estadisticas|estadisticas|cuanto (uso|use) asagi|mi uso|panel de estadisticas|uso de asagi)$/.test(n);
}

// ---- Render (impuro: devuelve HTML) ----
function render(estado, hoyTs) {
  var r = resumen(estado, hoyTs);
  var max = Math.max.apply(null, r.dias.map(function (d) { return d.n; }).concat([1]));
  var filas = r.dias.map(function (d) {
    var dd = d.fecha.slice(8) + '/' + d.fecha.slice(5, 7);
    return '<div style="display:flex;align-items:center;gap:8px;font-family:monospace;font-size:12px;color:#F0F0F8">' +
      '<span style="width:42px;color:#9aa">' + dd + '</span>' +
      '<span style="color:#DC143C">' + barra(d.n, max, 16) + '</span>' +
      '<span style="width:28px;text-align:right;color:#FFD700">' + d.n + '</span></div>';
  }).join('');
  function tarjeta(valor, etiqueta) {
    return '<div style="flex:1;min-width:0;background:#120610;border:1px solid #3a1522;border-radius:6px;padding:10px 8px;text-align:center">' +
      '<div style="font-size:26px;font-weight:800;color:#FFD700">' + valor + '</div>' +
      '<div style="font-size:11px;color:#9aa;text-transform:uppercase;letter-spacing:.5px">' + etiqueta + '</div></div>';
  }
  return '<div style="background:#0a0409;border:1px solid #3a1522;border-radius:8px;padding:14px;max-width:460px">' +
    '<div style="color:#FFD700;font-weight:800;font-size:14px;margin-bottom:10px">📊 PANEL DE USO</div>' +
    '<div style="display:flex;gap:8px;margin-bottom:12px">' +
      tarjeta(r.conv, 'Conversaciones') + tarjeta(r.mensajes, 'Mensajes') + tarjeta(r.pctVoz + '%', 'Por voz') +
    '</div>' +
    '<div style="color:#DC143C;font-weight:700;font-size:12px;margin-bottom:6px">ÚLTIMOS 7 DÍAS</div>' +
    filas +
    '</div>';
}

// ---- Persistencia (impuro) ----
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || vacio(); } catch (e) { return vacio(); } }
function guardar(estado) { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) {} }
function anota(tipo, voz) { try { guardar(registrar(leer(), { tipo: tipo, voz: !!voz, ts: Date.now() })); } catch (e) {} }

// ---- Overlay (impuro) ----
var _capa = null;
function cerrar() { if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }
function abrir() {
  if (_capa) cerrar();
  _capa = document.createElement('div');
  _capa.style.cssText = 'position:fixed;inset:0;z-index:9997;background:rgba(8,4,8,.93);overflow-y:auto;padding:24px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;-webkit-overflow-scrolling:touch';
  _capa.innerHTML = '<button data-x="1" style="align-self:flex-end;background:#120610;color:#FFD700;border:1px solid #3a1522;border-radius:6px;padding:6px 12px;font-size:16px;cursor:pointer">✕</button>' + render(leer());
  _capa.addEventListener('click', function (e) { if (e.target === _capa || e.target.getAttribute('data-x')) cerrar(); });
  document.body.appendChild(_capa);
}

var API = { vacio: vacio, registrar: registrar, resumen: resumen, barra: barra, parsear: parsear, render: render, leer: leer, guardar: guardar, anota: anota, abrir: abrir, cerrar: cerrar, CLAVE: CLAVE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiUso = API;

})();
