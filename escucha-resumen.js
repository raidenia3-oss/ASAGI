;(function () {
// ASAGI - Escuchar y resumir (idea de Omi, la IA de vestir que escucha y resume el día).
// Toma una charla / nota / transcripción larga y saca: RESUMEN en viñetas +
// PENDIENTES detectados (y se agregan solos) + DATOS concretos para recordar.
// Distinto de conocimiento.js (ese extrae finanzas). TODO PURO y testeable, sin cerebro.

'use strict';

function _norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

// Quita ruido de transcripciones: marcas de tiempo, [Música], espacios dobles.
function limpiar(texto) {
  return String(texto || '')
    .replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\((música|aplausos|risas)\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function oraciones(texto) {
  return limpiar(texto)
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((f) => f.trim())
    .filter((f) => f.length >= 12);
}

function _dedup(arr) {
  const vis = [], out = [];
  for (const f of arr) {
    const k = _norm(f).replace(/[^a-z0-9 ]/g, '').split(' ').slice(0, 8).join(' ');
    if (vis.indexOf(k) === -1) { vis.push(k); out.push(f); }
  }
  return out;
}

// --- Pendientes: frases con intención de acción ---
const ACC = ['hay que', 'tengo que', 'tenemos que', 'debo ', 'debemos', 'recordar', 'no olvidar',
  'no olvides', 'pendiente', 'acordarse', 'acordar ', 'agendar', 'programar', 'enviar', 'mandar',
  'llamar a', 'comprar', 'pagar', 'revisar', 'terminar', 'entregar', 'avisar', 'coordinar',
  'confirmar', 'preparar', 'reservar', 'anotar'];
const CUANDO = /\b(hoy|mañana|pasado mañana|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|esta (semana|noche|tarde)|el \d{1,2}(\s+de\s+\w+)?|a las \d{1,2})\b/i;

function esPendiente(or) {
  const t = _norm(or);
  for (const a of ACC) { if (t.indexOf(_norm(a)) !== -1) return true; }
  return false;
}

function pendientes(texto, max) {
  max = max || 8;
  const out = [], vis = [];
  for (const or of oraciones(texto)) {
    if (or.length > 170 || !esPendiente(or)) continue;
    const clave = _norm(or).replace(/[^a-z0-9 ]/g, '').split(' ').slice(0, 6).join(' ');
    if (vis.indexOf(clave) !== -1) continue;
    vis.push(clave);
    const m = or.match(CUANDO);
    out.push({ texto: or.charAt(0).toUpperCase() + or.slice(1), cuando: m ? m[0] : null });
  }
  return out.slice(0, max);
}

// --- Datos concretos para recordar (nombre propio + número/fecha, o hecho afirmado) ---
function datos(texto, max) {
  max = max || 6;
  const out = [], vis = [];
  for (const or of oraciones(texto)) {
    if (or.length < 16 || or.length > 180 || esPendiente(or)) continue;
    const num = /\d/.test(or);
    const nombre = /\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}\b/.test(or);
    const hecho = /\b(se llama|es el|es la|cuesta|vive|trabaja|nació|cumple|queda|está en|tiene|son las|será|fue el|mide|pesa)\b/i.test(or);
    if ((num && nombre) || hecho) {
      const clave = _norm(or).replace(/[^a-z0-9 ]/g, '').split(' ').slice(0, 6).join(' ');
      if (vis.indexOf(clave) !== -1) continue;
      vis.push(clave);
      out.push(or);
    }
  }
  return out.slice(0, max);
}

// --- Resumen: top N oraciones por importancia ---
const IMP = ['decidimos', 'acordamos', 'importante', 'conclusion', 'resultado', 'problema',
  'objetivo', 'meta', 'plan', 'porque', 'total', 'precio', 'fecha', 'plazo', 'acuerdo',
  'propuesta', 'riesgo', 'clave', 'en resumen', 'lo principal'];
function puntua(or) {
  const t = _norm(or);
  let p = 0;
  for (const k of IMP) { if (t.indexOf(k) !== -1) p += 3; }
  if (/\d/.test(or)) p += 1;
  if (/\d+([.,]\d+)?\s?%|[$€]|s\/|usd/i.test(or)) p += 2;
  if (or.length >= 40 && or.length <= 160) p += 1;
  if (/\b(eh|este|o sea|bueno|ya saben|suscr[ií]b|dale like|comenta)\b/.test(t)) p -= 2;
  return p;
}
function resumir(texto, max) {
  max = max || 5;
  const ors = oraciones(texto).filter((o) => o.length >= 20 && o.length <= 200);
  const pun = ors.map((o, i) => ({ o: o, p: puntua(o), i: i })).filter((x) => x.p > 0);
  pun.sort((a, b) => (b.p - a.p) || (a.i - b.i));
  const top = pun.slice(0, max);
  top.sort((a, b) => a.i - b.i);
  return _dedup(top.map((x) => x.o));
}

function procesar(texto, fuente) {
  const r = resumir(texto), p = pendientes(texto), d = datos(texto);
  return { resumen: r, pendientes: p, datos: d, fuente: (fuente || '').toString().slice(0, 80),
    vacio: !r.length && !p.length && !d.length };
}

// Comandos: «resume: X» · «resume esto: X» · «saca pendientes de: X» · «escucha y resume»
function parsear(texto) {
  const t = _norm(texto).trim();
  let m = texto.match(/^(?:res[uú]me(?:me)?|resumir|res[uú]men de)\s*(?:esto|la charla|la reuni[oó]n|la nota|el audio)?\s*[:：]\s*([\s\S]+)/i);
  if (m && m[1].trim().length >= 20) return { accion: 'resumir', texto: m[1].trim() };
  m = texto.match(/^(?:saca|extrae|dame)\s+(?:los\s+)?pendientes\s*(?:de|del)?\s*[:：]\s*([\s\S]+)/i);
  if (m && m[1].trim().length >= 10) return { accion: 'pendientes', texto: m[1].trim() };
  if (/^(escucha y resume|res[uú]me(me)? (la charla|la reuni[oó]n|la nota|esto)|modo omi)$/i.test(t)) return { accion: 'pedir' };
  return null;
}

const API = { limpiar, oraciones, esPendiente, pendientes, datos, resumir, procesar, parsear };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEscuchaResumen = API;

})();
