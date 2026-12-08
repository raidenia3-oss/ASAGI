;(function () {
// ASAGI - Caja de herramientas web (del video de "15 webs útiles"): ASAGI las usa SOLO.
// Unas son automáticas y locales (sin internet, sin cuentas): mejorar un prompt (idea de Prompt
// Cowboy), revisar si una URL es phishing (idea del test de Google), medir una contraseña y ver si
// fue filtrada (idea de Have I Been Pwned, con k-anonymity sin clave). Las demás se abren en el acto.
// mejorarPrompt/revisarURL/fuerzaClave/hibpPrep/catalogo/parsear son PUROS y testeables.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!]+/g, '').trim(); }
function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }

// --- Catálogo: cada web como herramienta. modo 'auto' = ASAGI la hace; 'abrir' = abre el sitio. ---
function catalogo() {
  return [
    { id:'prompt', nombre:'Mejorar prompt', icono:'🪄', modo:'auto', desc:'Convierte una idea suelta en un prompt completo.', como:'mejora este prompt: <tu idea>' },
    { id:'phishing', nombre:'Revisar enlace', icono:'🛡️', modo:'auto', desc:'Dice si un enlace huele a estafa (phishing).', como:'revisa este enlace: <url>' },
    { id:'clave', nombre:'Revisar contraseña', icono:'🔐', modo:'auto', desc:'Mide tu contraseña y revisa si fue filtrada (sin enviarla entera).', como:'revisa la contraseña <clave>' },
    { id:'radio', nombre:'Radio del mundo', icono:'📻', modo:'abrir', url:'https://radio.garden', desc:'Emisoras de todo el planeta en un mapa.', como:'pon radio' },
    { id:'ambiente', nombre:'Sonido ambiente', icono:'🌧️', modo:'abrir', url:'https://asoftmurmur.com', desc:'Lluvia, fuego, viento para concentrarte.', como:'sonido de lluvia' },
    { id:'tempmail', nombre:'Correo temporal', icono:'📨', modo:'abrir', url:'https://temp-mail.org', desc:'Email de un solo uso para registros.', como:'correo temporal' },
    { id:'privnote', nombre:'Nota secreta', icono:'🕵️', modo:'abrir', url:'https://privnote.com', desc:'Mensaje cifrado que se autodestruye al leerse.', como:'nota secreta' },
    { id:'reparar', nombre:'Cómo reparar', icono:'🔧', modo:'abrir', url:'https://es.ifixit.com', desc:'Guías para reparar casi cualquier aparato.', como:'cómo reparar ...' },
    { id:'tabla', nombre:'Tabla periódica', icono:'⚗️', modo:'abrir', url:'https://ptable.com/?lang=es', desc:'Tabla periódica interactiva para estudiar.', como:'tabla periódica' },
    { id:'cuerpo', nombre:'Cuerpo 3D', icono:'🫀', modo:'abrir', url:'https://human.biodigital.com', desc:'Cuerpo humano 3D para explorar por capas.', como:'cuerpo humano 3d' },
    { id:'camaras', nombre:'Cámaras del mundo', icono:'📹', modo:'abrir', url:'https://worldcam.io', desc:'Cámaras públicas de ciudades y lugares en un globo 3D.', como:'cámaras del mundo' },
    { id:'pdf', nombre:'Web a PDF limpio', icono:'🖨️', modo:'abrir', url:'https://www.printfriendly.com', desc:'Quita anuncios y guarda una página como PDF.', como:'guarda esta web en pdf' }
  ];
}

// --- Mejorar prompt (idea de Prompt Cowboy), local y determinista ---
function mejorarPrompt(texto, tipo) {
  var idea = String(texto == null ? '' : texto).trim();
  if (!idea) return '';
  var t = _norm(idea), rol = 'un asistente experto';
  if (/logo|dise|afiche|poster|banner|flyer|imagen|ilustra/.test(t)) rol = 'un diseñador gráfico senior';
  else if (/codigo|funcion|programa|script|app|web|bug|error/.test(t)) rol = 'un ingeniero de software senior';
  else if (/correo|email|mensaje|carta|post|publicaci/.test(t)) rol = 'un redactor profesional';
  else if (/plan|negocio|estrategia|marketing|vender/.test(t)) rol = 'un estratega con experiencia';
  else if (/resum|explica|ensena|estudia|aprende/.test(t)) rol = 'un profesor claro y paciente';
  var L = [];
  L.push('Actúa como ' + rol + '.');
  L.push('Tarea: ' + idea + '.');
  L.push('Contexto: ' + (tipo ? tipo : 'dame lo necesario para usarlo de una vez; si falta un dato clave, pregúntalo primero en vez de inventarlo') + '.');
  L.push('Formato: respuesta ordenada, con pasos o secciones y ejemplos cuando ayuden.');
  L.push('Requisitos: sé específico y conciso, nada de relleno; en español.');
  return L.join('\n');
}

// --- Revisar URL (idea del test de phishing de Google), heurística local ---
function revisarURL(url) {
  var u = String(url == null ? '' : url).trim(), s = [], riesgo = 0;
  if (!u) return { riesgo: 'bajo', nivel: 0, senales: ['No diste ningún enlace.'] };
  var sinProto = u.replace(/^[a-z]+:\/\//i, '');
  var host = sinProto.split(/[\/?#]/)[0].toLowerCase();
  if (!/^https:\/\//i.test(u)) { s.push('No usa HTTPS (conexión no segura).'); riesgo += 1; }
  if (u.indexOf('@') >= 0) { s.push('Tiene una "@" en el enlace: puede esconder el destino real.'); riesgo += 2; }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) { s.push('El sitio es un número de IP, no un nombre: muy sospechoso.'); riesgo += 2; }
  if (/xn--/.test(host)) { s.push('Usa caracteres disfrazados (punycode) para imitar otra web.'); riesgo += 2; }
  var puntos = (host.match(/\./g) || []).length;
  if (puntos >= 4) { s.push('Demasiados subdominios: a veces esconden la web real.'); riesgo += 1; }
  if (/\.(zip|mov|top|xyz|click|gq|tk|ml|cf|rest|country)$/.test(host)) { s.push('Termina en una extensión muy usada por estafas.'); riesgo += 1; }
  var marcas = ['paypal','bcp','interbank','bbva','scotiabank','banco','netflix','whatsapp','facebook','instagram','google','microsoft','apple'];
  var reg = host.split('.').slice(-2).join('.');
  marcas.forEach(function (m) { if (host.indexOf(m) >= 0 && reg.indexOf(m) !== 0) { s.push('Menciona "' + m + '" pero el dominio real no es suyo: típico engaño.'); riesgo += 2; } });
  if (sinProto.length > 90) { s.push('Enlace larguísimo: suelen ocultar algo.'); riesgo += 1; }
  if (!s.length) s.push('No veo señales típicas de estafa. Igual, nunca pongas tu contraseña si llegaste por un correo o mensaje.');
  var nivel = riesgo >= 3 ? 'alto' : (riesgo >= 1 ? 'medio' : 'bajo');
  return { riesgo: nivel, nivel: riesgo, senales: s };
}

// --- Fuerza de contraseña (local) ---
function fuerzaClave(clave) {
  var c = String(clave == null ? '' : clave), p = 0, tips = [];
  if (c.length >= 12) p += 2; else if (c.length >= 8) p += 1; else tips.push('Hazla de 12+ caracteres.');
  if (/[a-z]/.test(c)) p += 1; if (/[A-Z]/.test(c)) p += 1; else tips.push('Agrega mayúsculas.');
  if (/\d/.test(c)) p += 1; else tips.push('Agrega números.');
  if (/[^A-Za-z0-9]/.test(c)) p += 1; else tips.push('Agrega un símbolo.');
  if (/^(?:123456|password|qwerty|111111|abc123|contrasena|clave)/i.test(c) || /(.)\1{3,}/.test(c)) { p = Math.min(p, 1); tips.push('Evita patrones comunes o repetidos.'); }
  var nivel = p >= 5 ? 'fuerte' : (p >= 3 ? 'media' : 'débil');
  return { nivel: nivel, puntos: p, consejos: tips };
}

// --- Have I Been Pwned (k-anonymity): parte PURA (prefijo/sufijo del SHA-1) ---
function hibpPrep(sha1hex) {
  var h = String(sha1hex == null ? '' : sha1hex).toUpperCase().replace(/[^0-9A-F]/g, '');
  return { prefix: h.slice(0, 5), suffix: h.slice(5) };
}

// --- ¿Qué pide el mensaje? ---
function parsear(texto) {
  var raw = String(texto == null ? '' : texto).trim(), n = _norm(raw);
  if (/^(herramientas|caja de herramientas|mis herramientas|herramientas web|utiles)$/.test(n)) return { accion: 'abrir' };
  var mp = raw.match(/^mejora(?:r)?(?: este| el)? prompt:?\s*(.+)$/i); if (mp) return { accion: 'prompt', arg: mp[1].trim() };
  var mu = raw.match(/^(?:revisa|chequea|analiza)(?: este| el)? (?:enlace|url|link|web|sitio):?\s*(.+)$/i) || raw.match(/^es (?:segur[oa]|confiable) (?:esta|este|la|el)?\s*(.+)$/i); if (mu) return { accion: 'phishing', arg: mu[1].trim() };
  var mc = raw.match(/^revisa(?:r)?(?: mi| la)? (?:contrasena|contraseña|clave|password):?\s*(.+)$/i); if (mc) return { accion: 'clave', arg: mc[1].trim() };
  if (/^(me filtraron|filtraron mis datos|me hackearon)/.test(n)) return { accion: 'clave', arg: '' };
  var cat = catalogo();
  for (var i = 0; i < cat.length; i++) { var it = cat[i]; if (n === _norm(it.nombre) || (it.modo === 'abrir' && n === _norm(it.como))) return { accion: 'abrir', id: it.id }; }
  return null;
}

// --- SHA-1 + fetch a HIBP (impuro, con fallo elegante) ---
async function hibpClave(clave) {
  try {
    var buf = new TextEncoder().encode(String(clave || ''));
    var dig = await crypto.subtle.digest('SHA-1', buf);
    var hex = Array.from(new Uint8Array(dig)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var p = hibpPrep(hex);
    var r = await fetch('https://api.pwnedpasswords.com/range/' + p.prefix, { headers: { 'Add-Padding': 'true' } });
    if (!r.ok) throw new Error('http ' + r.status);
    var txt = await r.text();
    var veces = 0;
    txt.split('\n').forEach(function (ln) { var pp = ln.split(':'); if (pp[0] && pp[0].trim().toUpperCase() === p.suffix) veces = parseInt(pp[1], 10) || 0; });
    return { ok: true, filtrada: veces > 0, veces: veces };
  } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
}

// --- Panel (overlay) ---
var _capa = null;
function cerrar() { if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }
function render() {
  var cat = catalogo();
  function fila(t) {
    return '<button class="hw-it" data-id="' + t.id + '" data-modo="' + t.modo + '">' +
      '<span class="hw-ic">' + t.icono + '</span>' +
      '<span class="hw-tx"><b>' + _esc(t.nombre) + '</b><span>' + _esc(t.desc) + '</span><code>' + _esc(t.como) + '</code></span>' +
      '<span class="hw-tag">' + (t.modo === 'auto' ? 'ASAGI lo hace' : 'abre') + '</span></button>';
  }
  return '<button data-x="1" class="hw-x">✕</button>' +
    '<div class="hw-h">🧰 CAJA DE HERRAMIENTAS</div>' +
    '<div class="hw-sub">ASAGI usa estas webs por ti. Toca una.</div>' +
    cat.map(fila).join('');
}
function abrir() {
  if (_capa) cerrar();
  if (!document.getElementById('hw-css')) {
    var s = document.createElement('style'); s.id = 'hw-css';
    s.textContent = '.hw{position:fixed;inset:0;z-index:9997;background:rgba(8,4,8,.94);overflow-y:auto;padding:24px 16px;display:flex;flex-direction:column;gap:8px;align-items:center;-webkit-overflow-scrolling:touch;font-family:"Rajdhani",system-ui,sans-serif}'
      + '.hw-x{align-self:flex-end;background:#120610;color:#FFD700;border:1px solid #3a1522;border-radius:8px;padding:6px 12px;font-size:16px;cursor:pointer}'
      + '.hw-h{color:#FFD700;font-weight:800;font-size:18px;letter-spacing:1px}.hw-sub{color:#9aa0b0;font-size:12px;margin-bottom:6px}'
      + '.hw-it{width:100%;max-width:460px;display:flex;align-items:center;gap:11px;background:#140810;border:1px solid #2a1820;border-radius:12px;padding:11px;cursor:pointer;color:#F0F0F8;font:inherit;text-align:left}'
      + '.hw-it:hover{border-color:#FFD700}.hw-ic{font-size:22px;flex:none}.hw-tx{flex:1;min-width:0}.hw-tx b{display:block;color:#FFD700;font-weight:700;font-size:14px}.hw-tx span{display:block;color:#9aa0b0;font-size:11.5px}.hw-tx code{font-family:ui-monospace,monospace;font-size:11px;color:#DC143C}'
      + '.hw-tag{flex:none;font-size:10px;font-weight:700;color:#080408;background:#FFD700;border-radius:20px;padding:2px 8px}';
    document.head.appendChild(s);
  }
  _capa = document.createElement('div'); _capa.className = 'hw'; _capa.innerHTML = render();
  _capa.addEventListener('click', function (ev) {
    if (ev.target === _capa || ev.target.getAttribute('data-x')) { cerrar(); return; }
    var b = ev.target.closest('[data-id]'); if (!b) return;
    var id = b.dataset.id, it = catalogo().filter(function (x) { return x.id === id; })[0]; if (!it) return;
    cerrar();
    try {
      if (it.modo === 'abrir') { window._asagiReescribir = 'abre ' + it.url; }
      else { window._asagiReescribir = it.como; }
      var f = document.getElementById('chat-form'); if (f) { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable:true, bubbles:true })); }
    } catch (e) {}
  });
  document.body.appendChild(_capa);
}

var API = { catalogo: catalogo, mejorarPrompt: mejorarPrompt, revisarURL: revisarURL, fuerzaClave: fuerzaClave, hibpPrep: hibpPrep, hibpClave: hibpClave, parsear: parsear, abrir: abrir, cerrar: cerrar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiHerramientasWeb = API;

})();
