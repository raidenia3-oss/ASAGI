// ASAGI — helpers de formato (extraídos de app.js, Fase 2 reestructura, 1-ene-2027).
// Script clásico (sin IIFE) a propósito: app.js los usa como globales. Se carga ANTES
// que app.js en index.html. En Node se exporta para poder probarlo. PURO (sin DOM).

// Hora en 12 h ("10:49 p. m."), igual que el reloj del celular, sin depender del idioma del sistema.
function horaCorta(d) {
  d = d || new Date();
  const h = d.getHours() % 12 || 12, m = d.getMinutes();
  return h + ':' + (m < 10 ? '0' : '') + m + (d.getHours() < 12 ? ' a. m.' : ' p. m.');
}

// Identificador estable aunque crypto.randomUUID no exista (contexto no seguro).
function uid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

// Limpia un texto para leerlo en voz alta (quita enlaces, emojis, markdown; expande unidades).
function paraVoz(t) {
  return String(t || '')
    .replace(/https?:\/\/\S+/g, 'el enlace')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .replace(/[*#_`|•]+/g, '').replace(/«|»/g, '')
    .replace(/S\/\s?(\d+(?:[.,]\d+)?)/g, '$1 soles').replace(/\s·\s/g, ', ').replace(/(\d)\s?°C?/g, '$1 grados').replace(/(\d)\s?%/g, '$1 por ciento')
    .replace(/\s+/g, ' ').trim();
}
if (typeof window !== 'undefined') window._asagiParaVoz = paraVoz;

if (typeof module !== 'undefined' && module.exports) module.exports = { horaCorta, uid, paraVoz };
