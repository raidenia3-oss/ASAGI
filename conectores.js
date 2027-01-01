;(function () {
// ASAGI — catálogo de conectores (espejo del hub de ARIA aria/conectores.py).
// El celular NO llama a los servicios pesados: se los pide a ARIA por el enlace
// (regla 4: RAM del cel mínima). Aquí vive el mapa de qué capacidad cubre cada
// conector, si es gratis, y el armado del pedido al enlace. Todo PURO (probable).
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

// Capacidad -> a qué conector va y si hay opción gratis. Espejo reducido del de ARIA.
var CAP = {
  cerebro:      { conector: 'Vercel AI Gateway', gratis: true,  runtime: true  },
  imagen:       { conector: 'Vercel/Modal',      gratis: false, runtime: true  },
  video:        { conector: 'vidIQ/Runway/Wan',  gratis: false, runtime: false },
  voz:          { conector: 'ElevenLabs',         gratis: false, runtime: false },
  investigar:   { conector: 'Exa/Tavily',         gratis: true,  runtime: false },
  seo:          { conector: 'Rampify',            gratis: true,  runtime: false },
  seguridad:    { conector: 'Bitdefender',        gratis: true,  runtime: false },
  conocimiento: { conector: 'Notion/Drive',       gratis: true,  runtime: false }
};

var CAPS = Object.keys(CAP);

// PURO: ¿qué capacidad pide este texto? -> 'video' | 'imagen' | ... | null
function capacidadDe(texto) {
  var n = _norm(texto);
  if (/\b(reel|video|clip|anima(cion)?|anime)\b/.test(n)) return 'video';
  if (/\b(imagen|arte|dibujo|foto|upscale|escala|portada)\b/.test(n)) return 'imagen';
  if (/\b(voz|locuta|narra|doblaje|audio)\b/.test(n)) return 'voz';
  if (/\b(investiga|tendencia|busca info|research|que se usa)\b/.test(n)) return 'investigar';
  if (/\b(seo|posiciona|trafico|ranking)\b/.test(n)) return 'seo';
  if (/(link sospechoso|enlace sospechoso|phishing|contrasena|(revisa|revisar|chequea).*(link|enlace)|(link|enlace).*(sospechos|seguro))/.test(n)) return 'seguridad';
  if (/\b(cerebro|responde|piensa|razona|explica)\b/.test(n)) return 'cerebro';
  return null;
}

// PURO: ¿hay opción gratis para esta capacidad?
function esGratis(cap) { return !!(CAP[cap] && CAP[cap].gratis); }

// PURO: arma el pedido al enlace para que ARIA use el conector (regla 4).
function pedido(capacidad, accion, datos) {
  return { tipo: 'conector', capacidad: capacidad, accion: accion || 'hacer', datos: datos || {} };
}

// PURO: aviso si la acción gasta (para pedir OK a Daniel antes, regla 9).
function avisoCosto(cap) {
  if (esGratis(cap)) return null;
  return 'Ojo: «' + cap + '» usa ' + (CAP[cap] ? CAP[cap].conector : '?') + ' y gasta créditos/tu cuenta — te pido OK antes.';
}

// Impuro: pide a ARIA por el enlace que ejecute la capacidad. -> Promise(resp) | null
function viaEnlace(lan, capacidad, accion, datos) {
  if (!lan || typeof lan.enviar !== 'function') return null;
  return lan.enviar(pedido(capacidad, accion, datos));
}

var API = { CAP: CAP, CAPS: CAPS, capacidadDe: capacidadDe, esGratis: esGratis, pedido: pedido, avisoCosto: avisoCosto, viaEnlace: viaEnlace };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiConectores = API;

})();
