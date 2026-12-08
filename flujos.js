;(function () {
// ASAGI - Constructor de flujos (idea del JARVIS del video: encadenar pasos en un flujo,
// con plantillas y un interruptor por flujo: AUTÓNOMO (corre solo) o CON APROBACIÓN (pide
// «confirmo» antes de cada paso). Cada paso es un comando normal de ASAGI. Local, sin servidor.
// crear/agregarPaso/quitarPaso/mover/validar/plantilla/parsear son PUROS y testeables.
'use strict';

var CLAVE = 'asagi-flujos-v1';
function _id() { return 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36); }
function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

// Plantillas listas (pasos = comandos que ASAGI ya entiende).
var PLANTILLAS = [
  { id: 'manana', nombre: 'Buenos días', modo: 'auto', pasos: ['resumen del día', 'clima', 'mis pendientes'] },
  { id: 'dormir', nombre: 'Antes de dormir', modo: 'auto', pasos: ['mis pendientes', 'pon radio'] },
  { id: 'enfoque', nombre: 'Modo enfoque', modo: 'aprobacion', pasos: ['sube el brillo', 'pon radio', 'notifícame: a concentrarse'] },
  { id: 'salir', nombre: 'Antes de salir', modo: 'auto', pasos: ['clima', 'a qué wifi estoy', 'mi ubicación'] },
  { id: 'repaso', nombre: 'Repaso con expertos', modo: 'auto', pasos: ['mesa de expertos: lo que estudié esta semana', 'mis pendientes'] }
];

// PURO: crea un flujo vacío.
function crear(nombre, modo) {
  return { id: _id(), nombre: String(nombre || 'Flujo nuevo').slice(0, 40), modo: modo === 'aprobacion' ? 'aprobacion' : 'auto', pasos: [] };
}
// PURO: agrega un paso (comando) al final.
function agregarPaso(flujo, cmd) {
  var f = Object.assign({}, flujo); f.pasos = (flujo.pasos || []).slice();
  var c = String(cmd || '').trim(); if (c) f.pasos.push(c);
  return f;
}
// PURO: quita el paso i.
function quitarPaso(flujo, i) {
  var f = Object.assign({}, flujo); f.pasos = (flujo.pasos || []).slice();
  if (i >= 0 && i < f.pasos.length) f.pasos.splice(i, 1);
  return f;
}
// PURO: mueve el paso i hacia arriba (-1) o abajo (+1).
function mover(flujo, i, dir) {
  var f = Object.assign({}, flujo); f.pasos = (flujo.pasos || []).slice();
  var j = i + dir;
  if (i >= 0 && i < f.pasos.length && j >= 0 && j < f.pasos.length) { var t = f.pasos[i]; f.pasos[i] = f.pasos[j]; f.pasos[j] = t; }
  return f;
}
// PURO: cambia el modo.
function conModo(flujo, modo) { var f = Object.assign({}, flujo); f.modo = modo === 'aprobacion' ? 'aprobacion' : 'auto'; return f; }
// PURO: ¿es usable? (nombre + al menos un paso).
function validar(flujo) { return !!(flujo && flujo.nombre && flujo.pasos && flujo.pasos.length); }
// PURO: instancia una plantilla como flujo propio.
function plantilla(id) {
  var p = PLANTILLAS.filter(function (x) { return x.id === id; })[0];
  if (!p) return null;
  var f = crear(p.nombre, p.modo); f.pasos = p.pasos.slice(); return f;
}

// PURO: entiende el mensaje. -> {accion:'abrir'} | {accion:'crear', nombre} | {accion:'correr', cual} | null
function parsear(texto) {
  var n = _norm(texto);
  if (/^(flujos|mis flujos|constructor de flujos|abrir flujos|crea un flujo|nuevo flujo|flujo nuevo)$/.test(n)) return { accion: 'abrir' };
  var m = n.match(/^(?:crea(?:r)? (?:un )?flujo|nuevo flujo)(?: (?:que se llame |llamado ))?(.+)$/);
  if (m && m[1]) return { accion: 'crear', nombre: m[1].trim() };
  var c = n.match(/^(?:corre|ejecuta|lanza) (?:el )?flujo (.+)$/);
  if (c && c[1]) return { accion: 'correr', cual: c[1].trim() };
  return null;
}

// ---- Persistencia (impuro) ----
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { return []; } }
function guardar(lista) { try { localStorage.setItem(CLAVE, JSON.stringify(lista || [])); } catch (e) {} }

// ---- Render + runner (impuro) ----
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function render(lista) {
  lista = lista && lista.length ? lista : [];
  var guardados = lista.map(function (f) {
    return '<div style="border:1px solid #3a1522;border-radius:6px;padding:8px 10px;margin-bottom:6px">' +
      '<div style="color:#FFD700;font-weight:700;font-size:13px">▶ ' + _esc(f.nombre) +
      ' <span style="color:' + (f.modo === 'auto' ? '#DC143C' : '#9aa') + ';font-size:11px;font-weight:400">(' + (f.modo === 'auto' ? 'autónomo' : 'con aprobación') + ')</span></div>' +
      '<div style="color:#9aa;font-size:11px">' + f.pasos.map(_esc).join(' → ') + '</div>' +
      '<div style="color:#F0F0F8;font-size:11px;margin-top:4px">Para correrlo escribe: <b style="color:#FFD700">corre flujo ' + _esc(f.nombre) + '</b></div></div>';
  }).join('') || '<div style="color:#9aa;font-size:12px">Todavía no tienes flujos.</div>';
  var plant = PLANTILLAS.map(function (p) {
    return '<div style="color:#F0F0F8;font-size:12px;margin:2px 0">• <b style="color:#FFD700">' + _esc(p.nombre) + '</b>: ' + p.pasos.map(_esc).join(' → ') +
      ' — <b style="color:#DC143C">usa plantilla ' + _esc(p.nombre) + '</b></div>';
  }).join('');
  return '<div style="background:#0a0409;border:1px solid #3a1522;border-radius:8px;padding:14px;max-width:460px">' +
    '<div style="color:#FFD700;font-weight:800;font-size:14px;margin-bottom:10px">🧩 CONSTRUCTOR DE FLUJOS</div>' +
    '<div style="color:#DC143C;font-weight:700;font-size:12px;margin-bottom:6px">TUS FLUJOS</div>' + guardados +
    '<div style="color:#DC143C;font-weight:700;font-size:12px;margin:10px 0 6px">PLANTILLAS</div>' + plant +
    '<div style="color:#9aa;font-size:11px;margin-top:10px">Crea uno con: <b style="color:#FFD700">crea un flujo &lt;nombre&gt;</b>, luego agrégale pasos.</div>' +
    '</div>';
}

// Runner: corre los pasos de un flujo. correr(cmd) ejecuta un comando (p.ej. requestSubmit); di responde.
// En modo 'aprobacion' muestra cada paso y espera «confirmo» (deja el flujo en _activo).
var _activo = null;   // { flujo, i, correr, di }
function flujoActivo() { return _activo; }

function correrFlujo(flujo, correr, di) {
  if (!validar(flujo)) { di('Ese flujo no tiene pasos.'); return; }
  if (flujo.modo === 'auto') {
    di('▶ Corriendo «' + flujo.nombre + '» (autónomo, ' + flujo.pasos.length + ' pasos)…');
    var k = 0;
    (function sig() {
      if (k >= flujo.pasos.length) { di('✅ Flujo «' + flujo.nombre + '» terminado.'); return; }
      var paso = flujo.pasos[k++];
      try { correr(paso); } catch (e) {}
      setTimeout(sig, 1200);
    })();
  } else {
    _activo = { flujo: flujo, i: 0, correr: correr, di: di };
    di('▶ Flujo «' + flujo.nombre + '» (con aprobación). Paso 1: «' + flujo.pasos[0] + '». Responde «confirmo» para hacerlo o «salta».');
  }
}
// Responde a confirmo/salta/cancela cuando hay un flujo con aprobación en curso. -> true si tomó el turno.
function responder(texto, di) {
  if (!_activo) return false;
  var n = _norm(texto), a = _activo;
  if (/^(cancela|para|detente|basta)$/.test(n)) { _activo = null; di('Flujo cancelado.'); return true; }
  if (/^(confirmo|si|dale|hazlo|ok)$/.test(n) || /^salta$/.test(n)) {
    if (!/^salta$/.test(n)) { try { a.correr(a.flujo.pasos[a.i]); } catch (e) {} }
    a.i++;
    if (a.i >= a.flujo.pasos.length) { _activo = null; (a.di || di)('✅ Flujo «' + a.flujo.nombre + '» terminado.'); return true; }
    (a.di || di)('Paso ' + (a.i + 1) + ': «' + a.flujo.pasos[a.i] + '». «confirmo» o «salta».');
    return true;
  }
  return false;
}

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

var API = { crear: crear, agregarPaso: agregarPaso, quitarPaso: quitarPaso, mover: mover, conModo: conModo, validar: validar, plantilla: plantilla, parsear: parsear, PLANTILLAS: PLANTILLAS, leer: leer, guardar: guardar, render: render, correrFlujo: correrFlujo, responder: responder, flujoActivo: flujoActivo, abrir: abrir, cerrar: cerrar, CLAVE: CLAVE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiFlujos = API;

})();
