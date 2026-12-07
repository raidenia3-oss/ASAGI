;(function () {
// ASAGI - Hub de conexiones (idea del dashboard del JARVIS del video: un panel con lo que está
// conectado -en color- y lo que no -en gris-). Mira los plugins y datos locales; no envía nada.
// catalogo/estado/resumen/parsear son PUROS y testeables; detectar/render usan el entorno real.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

// PURO: catálogo de lo conectable (id, nombre, icono, pista de cómo se conecta).
function catalogo() {
  return [
    { id: 'cerebro', nombre: 'Cerebro local', icono: '🧠', como: 'Importa el modelo o pon una clave en Cerebro.' },
    { id: 'celular', nombre: 'Acceso al celular', icono: '📱', como: 'Escribe «activa el acceso a mi celular» (Termux:API).' },
    { id: 'pantalla', nombre: 'Ver la pantalla', icono: '👁', como: 'Instala el último APK (plugin de captura).' },
    { id: 'aria', nombre: 'Enlace con ARIA (PC)', icono: '🔗', como: 'Empareja con «muestra el QR» en ARIA.' },
    { id: 'voz', nombre: 'Voz', icono: '🎙', como: 'Disponible en el navegador/APK.' },
    { id: 'chrome', nombre: 'Navegador', icono: '🌐', como: 'Integrado para buscar y leer.' },
    { id: 'musica', nombre: 'Música', icono: '🎵', como: 'Da permiso de archivos para ver tus canciones.' },
    { id: 'gemini', nombre: 'Cerebro Gemini (gratis)', icono: '✨', como: 'Pon tu clave con «conecta Gemini».' }
  ];
}

// PURO: combina catálogo + mapa de detección {id:bool} -> lista con conectado:bool.
function estado(cat, deteccion) {
  deteccion = deteccion || {};
  return (cat || catalogo()).map(function (c) { return Object.assign({}, c, { conectado: !!deteccion[c.id] }); });
}

// PURO: "5 de 8 conectadas".
function resumen(lista) {
  var n = (lista || []).filter(function (c) { return c.conectado; }).length;
  return n + ' de ' + (lista || []).length + ' conectadas';
}

// PURO: ¿piden el hub?
function parsear(texto) {
  var n = _norm(texto);
  return /^(conexiones|hub|hub de conexiones|que (esta|tengo) conectado|que hay conectado|mis conexiones|que tienes conectado)$/.test(n);
}

// ---- Detección (impuro: mira plugins y localStorage) ----
function detectar() {
  var P = {}; try { P = (window.Capacitor && window.Capacitor.Plugins) || {}; } catch (e) {}
  function ls(k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } }
  function bc() { try { return JSON.parse(localStorage.getItem('asagi-config-cerebro') || '{}'); } catch (e) { return {}; } }
  var cfg = bc();
  return {
    cerebro: !!(P.AsagiBrain) || !!(cfg.geminiKey || cfg.atriaKey || cfg.mistralKey || cfg.clavesExtra || cfg.url),
    celular: !!(P.AsagiControl),
    pantalla: !!(P.AsagiPantalla),
    aria: ls('asagi-lan-clave'),
    voz: (typeof window !== 'undefined') && !!(window.speechSynthesis || (window.AsagiVoz)),
    chrome: !!(window.AsagiChrome),
    musica: !!(P.AsagiControl) || ls('asagi-musica-permiso'),
    gemini: !!(cfg.geminiKey)
  };
}

function render(lista) {
  function fila(c) {
    var on = c.conectado;
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid ' + (on ? '#DC143C' : '#241019') + ';border-radius:6px;margin-bottom:6px;opacity:' + (on ? '1' : '0.5') + '">' +
      '<span style="font-size:18px;filter:' + (on ? 'none' : 'grayscale(1)') + '">' + c.icono + '</span>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="color:' + (on ? '#FFD700' : '#9aa') + ';font-weight:700;font-size:13px">' + c.nombre + '</div>' +
        '<div style="color:#9aa;font-size:11px">' + (on ? 'Conectado' : c.como) + '</div>' +
      '</div>' +
      '<span style="width:9px;height:9px;border-radius:50%;background:' + (on ? '#22c55e' : '#444') + ';flex:none"></span>' +
    '</div>';
  }
  return '<div style="background:#0a0409;border:1px solid #3a1522;border-radius:8px;padding:14px;max-width:460px">' +
    '<div style="color:#FFD700;font-weight:800;font-size:14px;margin-bottom:4px">🔌 CONEXIONES</div>' +
    '<div style="color:#9aa;font-size:12px;margin-bottom:10px">' + resumen(lista) + '</div>' +
    (lista || []).map(fila).join('') +
    '</div>';
}

// ---- Overlay (impuro) ----
var _capa = null;
function cerrar() { if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }
function abrir() {
  if (_capa) cerrar();
  var lista = estado(catalogo(), detectar());
  _capa = document.createElement('div');
  _capa.style.cssText = 'position:fixed;inset:0;z-index:9997;background:rgba(8,4,8,.93);overflow-y:auto;padding:24px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;-webkit-overflow-scrolling:touch';
  _capa.innerHTML = '<button data-x="1" style="align-self:flex-end;background:#120610;color:#FFD700;border:1px solid #3a1522;border-radius:6px;padding:6px 12px;font-size:16px;cursor:pointer">✕</button>' + render(lista);
  _capa.addEventListener('click', function (e) { if (e.target === _capa || e.target.getAttribute('data-x')) cerrar(); });
  document.body.appendChild(_capa);
}

var API = { catalogo: catalogo, estado: estado, resumen: resumen, parsear: parsear, detectar: detectar, render: render, abrir: abrir, cerrar: cerrar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiConexiones = API;

})();
