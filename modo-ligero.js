;(function () {
// ASAGI - Modo ligero / ahorro (idea de Cheip OS: Linux en móviles de 1 GB). Para el HONOR X6d de
// 4 GB: apaga el wallpaper animado y las animaciones, y marca preferir el modelo chico. Un toque.
// parsear y mensaje son PUROS. El estado se guarda y se aplica solo al abrir.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

// PURO: ruteo. -> {on:true|false} | null
function parsear(texto) {
  var n = _norm(texto);
  if (/^(modo ligero|modo ahorro|ahorra bateria|ahorro de bateria|modo bajo consumo|pon(te)? liviana|modo liviano)$/.test(n)) return { on: true };
  if (/^(modo normal|quita(r)? el modo ligero|desactiva(r)? (el )?(modo )?(ligero|ahorro)|apaga(r)? el modo ligero|ya no ahorres)$/.test(n)) return { on: false };
  return null;
}

// PURO: texto de confirmación.
function mensaje(on) {
  return on
    ? '🪶 Modo ligero activado. Apagué el fondo animado y las animaciones, y preferiré el cerebro chico. Ideal cuando el cel va lento o con poca batería. Di «modo normal» para volver.'
    : '✨ Modo normal. Volví el fondo animado y los efectos.';
}

var STYLE_ID = 'asagi-ligero-style';
function _inyectarEstilo() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  var st = document.createElement('style');
  st.id = STYLE_ID;
  st.textContent =
    'body.modo-ligero #launcher-wall{opacity:0!important}' +
    'body.modo-ligero *{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.05s!important}';
  (document.head || document.documentElement).appendChild(st);
}

// Impuro: aplica el estado al DOM y lo recuerda.
function aplicar(on, persistir) {
  if (typeof window !== 'undefined') window._asagiLigero = !!on;      // lo lee el loop del wallpaper y el selector de modelo
  if (typeof document !== 'undefined' && document.body) {
    _inyectarEstilo();
    document.body.classList.toggle('modo-ligero', !!on);
  }
  if (persistir !== false) { try { localStorage.setItem('asagi-ligero', on ? '1' : '0'); } catch (e) {} }
  return on;
}

function activo() {
  if (typeof window !== 'undefined' && typeof window._asagiLigero === 'boolean') return window._asagiLigero;
  try { return localStorage.getItem('asagi-ligero') === '1'; } catch (e) { return false; }
}

// Ejecuta un comando de chat. di = responder.
function ejecutar(cmd, di) {
  aplicar(cmd.on, true);
  if (di) di(mensaje(cmd.on));
  return true;
}

// Al cargar: aplica lo guardado (sin mensaje).
function init() { try { if (localStorage.getItem('asagi-ligero') === '1') aplicar(true, false); } catch (e) {} }
if (typeof window !== 'undefined') { if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init); }

var API = { parsear: parsear, mensaje: mensaje, aplicar: aplicar, activo: activo, ejecutar: ejecutar, init: init };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiModoLigero = API;

})();
