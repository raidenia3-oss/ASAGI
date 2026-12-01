;(function () {
// ASAGI - Diagramas estilo terminal (idea de diagram-design: dibujar diagramas propios, sin
// librerías ni Mermaid, en la paleta de uno). Adaptado al celular: en vez de SVG pesado, texto
// monoespaciado (cajas y flechas con caracteres de dibujo), cero RAM, cero dependencias y encaja
// con la estética hacker. Dos tipos que sirven de verdad en el móvil:
//   · FLUJO:  idea → prototipo → pruebas → lanzar   (cajas verticales con flechas)
//   · MAPA MENTAL:  centro: rama; rama: sub, sub    (árbol con ├─ └─)
// Todo PURO y testeable; ASAGI lo muestra como mensaje monoespaciado.
'use strict';

function _rep(c, n) { return n > 0 ? new Array(n + 1).join(c) : ''; }
function _limpia(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

// Flujo vertical: lista de pasos -> texto con cajas alineadas. PURO.
function flujo(pasos) {
  pasos = (pasos || []).map(_limpia).filter(Boolean).slice(0, 12);
  if (!pasos.length) return '';
  var w = Math.min(28, Math.max.apply(null, pasos.map(function (s) { return s.length; })));
  var centro = _rep(' ', Math.floor((w + 4) / 2));
  var out = [];
  pasos.forEach(function (s, i) {
    if (i) { out.push(centro + '│'); out.push(centro + '▼'); }
    var t = s.length > w ? s.slice(0, w - 1) + '…' : s;
    var libre = w - t.length, izq = Math.floor(libre / 2), der = libre - izq;
    out.push('┌' + _rep('─', w + 2) + '┐');
    out.push('│ ' + _rep(' ', izq) + t + _rep(' ', der) + ' │');
    out.push('└' + _rep('─', w + 2) + '┘');
  });
  return out.join('\n');
}

// Mapa mental: centro + ramas (cada una con hijos) -> árbol de texto. PURO.
function mapa(centro, ramas) {
  centro = _limpia(centro);
  ramas = (ramas || []).slice(0, 10);
  var out = ['◆ ' + centro];
  ramas.forEach(function (r, i) {
    var ult = i === ramas.length - 1;
    out.push((ult ? '└─ ' : '├─ ') + _limpia(r && r.t));
    var hijos = ((r && r.hijos) || []).map(_limpia).filter(Boolean).slice(0, 8);
    hijos.forEach(function (h, j) {
      var hu = j === hijos.length - 1;
      out.push((ult ? '   ' : '│  ') + (hu ? '└─ ' : '├─ ') + h);
    });
  });
  return out.join('\n');
}

// Frase -> {tipo:'flujo', pasos} | {tipo:'mapa', centro, ramas} | null. PURO.
function parsear(texto) {
  var t = String(texto || '').trim();
  t = t.replace(/^(?:diagrama|diagram|esquema|flujo|mapa\s*mental|haz(?:me)?\s+un\s+diagrama|dibuja(?:me)?\s+un\s+diagrama)\b(?:\s+de)?[\s:：．.\-–—]*/i, '').trim();
  if (!t) return null;
  // flujo por flechas: A -> B -> C
  if (/(->|→|=>|➜|⇒|›|»)/.test(t)) {
    var pasos = t.split(/\s*(?:->|→|=>|➜|⇒|›|»)\s*/).map(_limpia).filter(Boolean);
    return pasos.length >= 2 ? { tipo: 'flujo', pasos: pasos } : null;
  }
  // mapa mental: "centro: rama; rama: sub, sub"
  var m = t.match(/^(.+?)\s*[:：]\s*(.+)$/);
  if (m && /;/.test(m[2])) {
    var ramas = m[2].split(';').map(function (r) {
      r = _limpia(r); if (!r) return null;
      var mm = r.match(/^(.+?)\s*[:：]\s*(.+)$/);
      if (mm) return { t: _limpia(mm[1]), hijos: mm[2].split(',').map(_limpia).filter(Boolean) };
      return { t: r, hijos: [] };
    }).filter(Boolean);
    return ramas.length ? { tipo: 'mapa', centro: _limpia(m[1]), ramas: ramas } : null;
  }
  // pasos separados por ; o salto de línea, sin flechas
  if (/[;\n]/.test(t)) {
    var ps = t.split(/[;\n]/).map(_limpia).filter(Boolean);
    if (ps.length >= 2) return { tipo: 'flujo', pasos: ps };
  }
  return null;
}

// Texto -> diagrama (string) o null si no se pudo interpretar. PURO.
function diagrama(texto) {
  var o = parsear(texto);
  if (!o) return null;
  return o.tipo === 'flujo' ? flujo(o.pasos) : mapa(o.centro, o.ramas);
}

var AYUDA = ('Te dibujo diagramas en el chat (sin internet). Dímelo así:\n' +
  '• Flujo: «diagrama: idea → prototipo → pruebas → lanzar»\n' +
  '• Mapa mental: «mapa mental de ASAGI: cerebro: local, nube; enlace: wifi, usb; niveles»');

var API = { flujo: flujo, mapa: mapa, parsear: parsear, diagrama: diagrama, AYUDA: AYUDA };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiDiagrama = API;

})();
