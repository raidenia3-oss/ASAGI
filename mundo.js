;(function () {
// ASAGI - El Mundo: pantalla-juego tipo Pokémon + Jujutsu Kaisen DENTRO de ASAGI.
// El grado sale de tu NIVEL REAL (niveles.js). Cada dominio ejecuta comandos de verdad;
// las misiones se marcan solas cuando usas el comando; las insignias se ganan usando ASAGI.
// Abrir: «mundo». Núcleo (grado/coincidencias) PURO y testeable; la pantalla es un overlay.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

// Grado de hechicero (JJK) desde el nivel 1..6 de ASAGI. PURO.
var GRADOS = ['Grado 4', 'Grado 3', 'Semi-Grado 2', 'Grado 2', 'Grado 1', 'Grado Especial'];
function _grado(nivel) { return GRADOS[Math.max(1, Math.min(6, nivel || 1)) - 1]; }

// Raíz de un comando (lo que va antes de un placeholder). PURO.
function _stem(cmd) { return _norm(cmd).split(/[:：]|→|\s\.\.\.|\{/)[0].trim(); }
// ¿El texto escrito corresponde a ese comando? PURO.
function _coincide(texto, cmd) { var st = _stem(cmd); return st.length > 2 && _norm(texto).indexOf(st) === 0; }

// Dominios: cada uno exige un nivel mínimo y trae comandos REALES.
var Z = [
  { id:'dojo', cap:'Dojo Zen’in', jjk:'Entrenamiento', ic:'⛩️', min:1,
    sk:[['Ver tu grado','niveles'],['Reto del día','reto']] },
  { id:'mente', cap:'Mente de ASAGI', jjk:'Iniciativa', ic:'🧠', min:2,
    sk:[['Sorpréndeme (algo nuevo)','sorpréndeme'],['Qué preparaste sola','qué hiciste sola'],['Crea una guía','crea una guía de '],['Crea un quiz','crea un quiz de '],['Mis creaciones','mis creaciones']] },
  { id:'biblio', cap:'Biblioteca Prohibida', jjk:'Saber', ic:'📖', min:1,
    sk:[['Estudiar un tema','estudia '],['Wiki sin internet','wiki '],['Explorar','explórame '],['Ingeniería inversa','rea ']] },
  { id:'herreria', cap:'Herrería de Dominio', jjk:'Crear', ic:'⚒️', min:2,
    sk:[['Diagrama','diagrama: idea → prueba → lanzar'],['Mapa mental','mapa mental de ASAGI: cerebro; enlace']] },
  { id:'portal', cap:'Portal del Enlace', jjk:'Conexión', ic:'🔮', min:2,
    sk:[['Escanear QR de ARIA','escanear qr'],['Conectar con la PC','enlace pc']] },
  { id:'vigia', cap:'Torre del Vigía', jjk:'Ojos', ic:'👁️', min:2,
    sk:[['Noticias de hoy','noticias'],['Comparar precios','precio de ']] },
  { id:'voz', cap:'Santuario de Voz', jjk:'Técnica', ic:'🎙️', min:2,
    sk:[['Conversación','modo conversación'],['Radio','pon radio']] },
  { id:'caverna', cap:'Caverna Maldita', jjk:'Poder', ic:'🕳️', min:3,
    sk:[['Qué puedo hacer','qué puedo hacer con termux'],['Bajar un video','cómo bajo un video']] },
  { id:'boveda', cap:'Bóveda de Memoria', jjk:'Resguardo', ic:'🗃️', min:3,
    sk:[['Tus pendientes','mis pendientes'],['En qué gastas más','en qué gasto más'],['Lo que sé de ti','qué sabes de mí']] },
  { id:'aquelarre', cap:'Aquelarre', jjk:'Expansión', ic:'🤝', min:4,
    sk:[['Desplegar bots','despliega el enjambre'],['Modo manos','modo manos']] }
];
var MIS = [
  { t:'Entrena creando un diagrama', cmd:'diagrama: idea → prueba → lanzar', xp:25 },
  { t:'Empárejate con ARIA por QR', cmd:'escanear qr', xp:25 },
  { t:'Enséñale un tema nuevo', cmd:'estudia ', xp:25 },
  { t:'Pide las noticias', cmd:'noticias', xp:25 }
];
var APPS = [
  ['WhatsApp','💬','abre whatsapp'], ['YouTube','▶️','abre youtube'], ['Chrome','🌐','abre chrome'],
  ['Cámara','📷','abre la cámara'], ['Spotify','🎵','abre spotify'], ['Termux','⌨️','abre termux'],
  ['Galería','🖼️','abre la galería'], ['Linterna','🔦','enciende la linterna']
];

// ---- Estado guardado ----
var S = { dia:'', mis:[], badges:[] };
function _hoy() { return new Date().toISOString().slice(0, 10); }
function cargar() {
  try { var r = JSON.parse(localStorage.getItem('asagi-mundo-v1') || '{}'); if (r && typeof r === 'object') { S.mis = r.mis || []; S.badges = r.badges || []; S.dia = r.dia || ''; } } catch (e) {}
  if (S.dia !== _hoy()) { S.dia = _hoy(); S.mis = []; }      // misiones del día se renuevan
}
function guardar() { try { localStorage.setItem('asagi-mundo-v1', JSON.stringify(S)); } catch (e) {} }

function nivelActual() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual()) || { nivel: 1, progreso: 0, nombre: '' }; } catch (e) { return { nivel: 1, progreso: 0, nombre: '' }; } }

// Marca misiones/insignias cuando de verdad usas un comando (lo llama app.js en cada envío).
function visto(texto) {
  if (!texto) return; var cambio = false;
  MIS.forEach(function (m, i) { if (S.mis.indexOf(i) < 0 && _coincide(texto, m.cmd)) { S.mis.push(i); cambio = true; } });
  Z.forEach(function (z) { if (S.badges.indexOf(z.id) < 0 && z.sk.some(function (s) { return _coincide(texto, s[1]); })) { S.badges.push(z.id); cambio = true; } });
  if (cambio) { guardar(); if (_abierto) render(); }
}

// ---- Overlay ----
var _capa = null, _abierto = false;
function _run(cmd) {
  cerrar();
  try { window._asagiReescribir = cmd; var f = document.getElementById('chat-form');
    if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  } catch (e) {}
}
function cerrar() { _abierto = false; if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }

function _css() {
  if (document.getElementById('mundo-css')) return;
  var s = document.createElement('style'); s.id = 'mundo-css';
  s.textContent =
  '.mundo{position:fixed;inset:0;z-index:9997;background:radial-gradient(1000px 500px at 20% -10%,#1a0a14,transparent 60%),#080408;color:#F0F0F8;overflow-y:auto;font-family:system-ui,sans-serif;-webkit-overflow-scrolling:touch}'
  + '.mundo .in{max-width:680px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-left,0px)) 40px max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:14px}'
  + '.mundo .top{display:flex;align-items:center;gap:10px}'
  + '.mundo .cr{font-weight:800;font-size:24px;letter-spacing:1px}.mundo .cr .k{color:#DC143C}.mundo .cr .n{color:#FFD700}'
  + '.mundo .x{margin-left:auto;background:#1c0e16;border:1px solid #2a1820;color:#F0F0F8;border-radius:10px;padding:8px 12px;font-size:15px}'
  + '.mundo .gr{font-weight:800;color:#FFD700;font-size:18px}.mundo .lv{font-size:12px;color:#6b5560}'
  + '.mundo .xp{height:9px;border-radius:5px;background:#1c0e16;border:1px solid #2a1820;overflow:hidden}'
  + '.mundo .xp>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700);box-shadow:0 0 10px rgba(220,20,60,.5)}'
  + '.mundo h3{font-size:14px;letter-spacing:.5px;margin:6px 0 0;color:#F0F0F8}.mundo h3 .k{color:#DC143C;margin-right:6px}'
  + '.mundo .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:9px}'
  + '.mundo .dom{border:1px solid #2a1820;border-radius:13px;background:#140810;padding:11px;text-align:left;color:#F0F0F8;cursor:pointer;width:100%;font:inherit}'
  + '.mundo .dom .di{font-size:22px}.mundo .dom .dc{font-weight:700;font-size:13px;margin-top:3px}.mundo .dom .dj{font-size:10px;color:#DC143C;text-transform:uppercase;letter-spacing:1px}'
  + '.mundo .dom.lock{opacity:.5}.mundo .dom.lock .dj{color:#6b5560}.mundo .dom .star{color:#FFD700;float:right}'
  + '.mundo .sk{border:1px solid #2a1820;border-radius:11px;background:#0f0610;padding:10px 12px;display:flex;align-items:center;gap:10px;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}'
  + '.mundo .sk b{flex:1;min-width:0;font-size:13.5px}.mundo .sk code{font-family:ui-monospace,monospace;font-size:11px;color:#FFD700}.mundo .sk .go{color:#FFD700}'
  + '.mundo .mi{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid #2a1820;border-radius:11px;background:#140810;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}'
  + '.mundo .mi .b{width:19px;height:19px;border-radius:6px;border:2px solid #6b5560;flex:none;display:grid;place-items:center;font-weight:800;color:#080408;font-size:12px}'
  + '.mundo .mi.ok{opacity:.6}.mundo .mi.ok .b{background:#7CFC9B;border-color:#7CFC9B}.mundo .mi .mt{flex:1;min-width:0}.mundo .mi .mt b{display:block;font-size:13px}.mundo .mi .mt code{font-size:11px;color:#FFD700;font-family:ui-monospace,monospace}'
  + '.mundo .apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px}'
  + '.mundo .ap{border:1px solid #2a1820;border-radius:12px;background:#140810;padding:9px 5px;display:grid;gap:3px;justify-items:center;color:#F0F0F8;font:inherit;cursor:pointer}.mundo .ap .i{font-size:21px}.mundo .ap .n{font-size:11px;font-weight:600}'
  + '.mundo .foot{font-size:11px;color:#6b5560;text-align:center;line-height:1.5}';
  document.head.appendChild(s);
}

function render() {
  if (!_capa) return;
  var e = nivelActual(), nivel = e.nivel || 1, prog = Math.round((e.progreso || 0) * 100);
  var abierto = function (z) { return nivel >= z.min; };
  var H = [];
  H.push('<div class="in">');
  H.push('<div class="top"><div class="cr"><span class="k">呼</span> <span class="n">MUNDO ASAGI</span></div>'
    + '<button class="x" data-act="cerrar">✕</button></div>');
  var brain = window._asagiTermuxListo ? '🧠 cerebro local' : (window._asagiTermuxListo === false ? '☁️ cerebro en la nube' : '');
  H.push('<div><div class="gr">' + _grado(nivel) + '</div><div class="lv">Nivel ' + nivel + (e.nombre ? ' · ' + e.nombre : '') + ' · insignias ' + S.badges.length + '/' + Z.length + (brain ? ' · ' + brain : '') + '</div></div>');
  H.push('<div class="xp"><i style="width:' + prog + '%"></i></div>');

  H.push('<h3><span class="k">領</span>Dominios · lo que ASAGI sabe hacer</h3>');
  H.push('<div class="grid">');
  Z.forEach(function (z) {
    var ab = abierto(z), tiene = S.badges.indexOf(z.id) >= 0;
    H.push('<button class="dom' + (ab ? '' : ' lock') + '" data-dom="' + z.id + '">'
      + '<span class="di">' + z.ic + '</span>' + (tiene ? '<span class="star">✦</span>' : '')
      + '<div class="dc">' + z.cap + '</div><div class="dj">' + (ab ? z.jjk : 'Nivel ' + z.min) + '</div></button>');
  });
  H.push('</div>');

  if (_sel && abierto(_byId(_sel))) {
    var z = _byId(_sel);
    H.push('<h3>' + z.ic + ' ' + z.cap + '</h3>');
    z.sk.forEach(function (s) {
      H.push('<button class="sk" data-cmd="' + _esc(s[1]) + '"><b>' + s[0] + '</b><code>' + _esc(s[1]) + '</code><span class="go">▶</span></button>');
    });
  }

  H.push('<h3><span class="k">術</span>Misiones del día · entrena a ASAGI</h3>');
  MIS.forEach(function (m, i) {
    var ok = S.mis.indexOf(i) >= 0;
    H.push('<button class="mi' + (ok ? ' ok' : '') + '" data-cmd="' + _esc(m.cmd) + '"><span class="b">' + (ok ? '✓' : '') + '</span>'
      + '<span class="mt"><b>' + m.t + '</b><code>' + _esc(m.cmd) + '</code></span></button>');
  });

  H.push('<h3><span class="k">機</span>Apps del dispositivo · ASAGI las abre</h3>');
  H.push('<div class="apps">');
  APPS.forEach(function (a) { H.push('<button class="ap" data-cmd="' + _esc(a[2]) + '"><span class="i">' + a[1] + '</span><span class="n">' + a[0] + '</span></button>'); });
  H.push('</div>');

  H.push('<div class="foot">Usa ASAGI y el mundo sube solo: cada comando que ejecutas entrena tu grado y gana insignias.</div>');
  H.push('</div>');
  _capa.innerHTML = H.join('');
}

var _sel = null;
function _byId(id) { for (var i = 0; i < Z.length; i++) if (Z[i].id === id) return Z[i]; return null; }
function _esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

function abrir() {
  cargar(); _css();
  if (_capa) cerrar();
  _capa = document.createElement('div'); _capa.className = 'mundo';
  document.body.appendChild(_capa); _abierto = true; _sel = null; render();
  _capa.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act],[data-dom],[data-cmd]'); if (!t) return;
    if (t.dataset.act === 'cerrar') { cerrar(); return; }
    if (t.dataset.dom) { _sel = (_sel === t.dataset.dom ? null : t.dataset.dom); render(); return; }
    if (t.dataset.cmd) { _run(t.dataset.cmd); }
  });
}

var API = { abrir: abrir, cerrar: cerrar, visto: visto, _grado: _grado, _coincide: _coincide, _stem: _stem };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiMundo = API;

})();
