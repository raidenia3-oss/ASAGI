;(function () {
// KODAMA — idle-RPG de mundo abierto COMPARTIDO entre ARIA y ASAGI.
// El mundo es `mapa_mundo` (mismo seed = mismo mundo en la PC y el celular), así que
// ARIA y ASAGI juegan en EL MISMO mapa. Hay 3 héroes en el equipo:
//   • ASAGI  — sube de nivel con su nivel real (niveles.js): mientras más la usas, más fuerte.
//   • ARIA   — sube con su tiempo encendida en la PC (lo reporta por el enlace).
//   • DANIEL — tú; subes jugando (abriendo el juego, cobrando botín, mandando expediciones).
// IDLE: el equipo explora/combate SOLO en tiempo real. Al abrir cobras el progreso
//   acumulado mientras no estabas (con tope de 12 h, como todo idle-RPG). Expediciones:
//   mandas al equipo a una región por un rato para botín mayor.
// Núcleo PURO y testeable (sin red, sin DOM). Espejo exacto en aria/kodama.py.
// Referencias de loop: Legend of Elements / Iris's Idle Log (open-world + idle), AFK Arena
//   (sesión), Sword x Staff (auto-battle idle). Abrir en ASAGI: «kodama» o «mundo idle».
'use strict';

var SEED = 'aura2026';      // mismo seed por defecto que mapa_mundo → mundo compartido
var CAP_HORAS = 12;         // tope de progreso offline (horas)
var XP_NIVEL = 100;         // xp para subir un nivel (curva base)
var NIVEL_MAX = 60;
var HEROES = ['asagi', 'aria', 'daniel'];

// --- aleatorio determinista: string -> 0..1 (FNV-1a + mulberry32). Mismo en JS y Python. ---
function _fnv(str) {
  var h = 2166136261 >>> 0;
  str = String(str);
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rnd(semilla) {
  var t = (_fnv(semilla) + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t) >>> 0;
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// --- héroes ---
function poder(h) {
  var n = Math.max(1, (h && h.nivel) || 1);
  return Math.round(10 * Math.pow(1.32, n - 1));
}
function poderEquipo(heroes) {
  var s = 0; for (var i = 0; i < HEROES.length; i++) { var h = heroes && heroes[HEROES[i]]; if (h) s += poder(h); }
  return s;
}
// reparte xp entre los 3 héroes y los sube de nivel (devuelve héroes nuevos). PURO.
function repartirXp(heroes, xpTotal) {
  var out = {}, cada = Math.floor(xpTotal / HEROES.length);
  for (var i = 0; i < HEROES.length; i++) {
    var k = HEROES[i], h = heroes[k] || { nivel: 1, xp: 0 };
    var nivel = h.nivel || 1, xp = (h.xp || 0) + cada;
    while (xp >= XP_NIVEL && nivel < NIVEL_MAX) { xp -= XP_NIVEL; nivel++; }
    if (nivel >= NIVEL_MAX) { nivel = NIVEL_MAX; xp = Math.min(xp, XP_NIVEL - 1); }
    out[k] = { nivel: nivel, xp: xp };
  }
  return out;
}

// --- mundo: riqueza de botín por bioma (0.6..2.4). Los biomas "malditos/void" dan más. ---
function riqueza(bioma) {
  var b = String(bioma || '').toLowerCase();
  if (/void|shrine|perfection|idle death|sentencing|rift|malevolent/.test(b)) return 2.4;
  if (/tempest|iron mountain|feeding|chimera|inverse|resonance/.test(b)) return 1.7;
  if (/volcano|ruins|desert|tundra|swamp/.test(b)) return 1.2;
  if (/forest|ocean|sanctuary|sky|ethereal/.test(b)) return 0.9;
  return 1.0;
}
// bioma de la región donde está el equipo (POI id). Usa mapa_mundo si está; si no, cae a ''.
function biomaDe(poi, MM, seed) {
  if (poi && poi.bioma) return poi.bioma;
  try { if (MM && poi) return MM.biomaEn(poi.x, poi.y, seed || SEED); } catch (e) {}
  return '';
}

// --- tasa de recursos por hora (idle) ---
function tasaHora(estado, MM) {
  var p = poderEquipo(estado.heroes);
  var reg = regionActual(estado, MM);
  var r = riqueza(reg ? reg.bioma : '');
  return { esencia: Math.round(p * r), oro: Math.round(p * 0.6), xp: Math.round(p * 0.9 * r) };
}

// región actual (POI). Si no hay elegida, la primera. PURO salvo lectura de MM.
function regiones(estado, MM) {
  var seed = (estado && estado.seed) || SEED, n = 6;
  try { if (MM && MM.puntosInteres) { var p = MM.puntosInteres(seed, n); for (var i = 0; i < p.length; i++) p[i].bioma = biomaDe(p[i], MM, seed); return p; } } catch (e) {}
  // respaldo sin mapa_mundo: regiones sintéticas deterministas
  var out = [];
  for (var j = 0; j < n; j++) out.push({ id: j, x: j * 7, y: j * 5, nombre: 'Región ' + (j + 1), bioma: '' });
  return out;
}
function regionActual(estado, MM) {
  var rs = regiones(estado, MM), id = estado && estado.region;
  for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
  return rs[0] || null;
}

// --- progreso offline: delta de recursos/xp desde ultTick, con tope. PURO (no muta). ---
function progresoOffline(estado, ahora, MM) {
  var ms = Math.max(0, ahora - ((estado && estado.ultTick) || ahora));
  var horasReales = ms / 3.6e6;
  var horas = Math.min(CAP_HORAS, horasReales);
  var t = tasaHora(estado, MM);
  return {
    horas: horas, topado: horasReales > CAP_HORAS,
    esencia: Math.floor(t.esencia * horas),
    oro: Math.floor(t.oro * horas),
    xp: Math.floor(t.xp * horas)
  };
}

// --- cobrar progreso: devuelve ESTADO NUEVO con recursos+xp sumados y ultTick=ahora. PURO. ---
function cobrar(estado, ahora, MM) {
  var g = progresoOffline(estado, ahora, MM);
  var rec = estado.recursos || { esencia: 0, oro: 0, reliquias: 0 };
  var nuevos = {
    esencia: (rec.esencia || 0) + g.esencia,
    oro: (rec.oro || 0) + g.oro,
    reliquias: rec.reliquias || 0
  };
  var nuevo = _clon(estado);
  nuevo.recursos = nuevos;
  nuevo.heroes = repartirXp(estado.heroes, g.xp);
  nuevo.ultTick = ahora;
  return { estado: nuevo, ganado: g };
}

// --- auto-combate de una oleada (para el modo jugable): equipo vs monstruo del bioma. PURO. ---
function oleada(estado, semillaExtra, MM) {
  var reg = regionActual(estado, MM), bioma = reg ? reg.bioma : '';
  var p = poderEquipo(estado.heroes);
  var r = rnd((estado.seed || SEED) + ':' + (semillaExtra || 0) + ':' + (reg ? reg.id : 0));
  var monstruo = Math.round(p * (0.6 + riqueza(bioma) * 0.5) * (0.8 + r * 0.6));
  var gana = p >= monstruo;
  var botin = gana ? Math.round(monstruo * (0.4 + riqueza(bioma) * 0.3)) : 0;
  return { gana: gana, poderEquipo: p, monstruo: monstruo, botinEsencia: botin, bioma: bioma };
}

// --- expediciones: manda al equipo a una región por `dura` ms → botín al cobrar. PURO. ---
function iniciarExpedicion(estado, regionId, ahora, dura) {
  var nuevo = _clon(estado);
  nuevo.exped = { region: regionId, iniciada: ahora, dura: dura || 4 * 3.6e6 };
  return nuevo;
}
function expedicionLista(estado, ahora) {
  var e = estado && estado.exped; if (!e) return false;
  return (ahora - e.iniciada) >= e.dura;
}
function cobrarExpedicion(estado, ahora, MM) {
  var e = estado && estado.exped;
  if (!e || !expedicionLista(estado, ahora)) return { estado: estado, ganado: null };
  var rs = regiones(estado, MM), reg = null;
  for (var i = 0; i < rs.length; i++) if (rs[i].id === e.region) reg = rs[i];
  var p = poderEquipo(estado.heroes), r = riqueza(reg ? reg.bioma : '');
  var horas = e.dura / 3.6e6;
  var g = { esencia: Math.floor(p * r * horas * 1.6), oro: Math.floor(p * 0.6 * horas), reliquias: 1 + Math.floor(rnd((estado.seed || SEED) + ':exp:' + e.iniciada) * 2) };
  var rec = estado.recursos || { esencia: 0, oro: 0, reliquias: 0 };
  var nuevo = _clon(estado);
  nuevo.recursos = { esencia: (rec.esencia || 0) + g.esencia, oro: (rec.oro || 0) + g.oro, reliquias: (rec.reliquias || 0) + g.reliquias };
  nuevo.exped = null;
  return { estado: nuevo, ganado: g };
}

// --- sincroniza el héroe ASAGI con su nivel real (niveles.js). Devuelve héroes nuevos. PURO. ---
function sincronizarAsagi(heroes, nivelAsagi) {
  var out = _clon(heroes || {});
  var n = Math.max(1, Math.min(NIVEL_MAX, nivelAsagi || 1));
  out.asagi = { nivel: n, xp: (out.asagi && out.asagi.xp) || 0 };
  return out;
}
// aplica el nivel que ARIA reporta por el enlace (su tiempo encendida). PURO.
function sincronizarAria(heroes, nivelAria) {
  var out = _clon(heroes || {});
  var n = Math.max(1, Math.min(NIVEL_MAX, nivelAria || (out.aria && out.aria.nivel) || 1));
  out.aria = { nivel: n, xp: (out.aria && out.aria.xp) || 0 };
  return out;
}

// --- estado inicial ---
function nuevoEstado(seed) {
  return {
    v: 1, seed: seed || SEED,
    heroes: { asagi: { nivel: 1, xp: 0 }, aria: { nivel: 1, xp: 0 }, daniel: { nivel: 1, xp: 0 } },
    recursos: { esencia: 0, oro: 0, reliquias: 0 },
    region: null, exped: null, ultTick: 0
  };
}

function _clon(o) { return JSON.parse(JSON.stringify(o || {})); }

// ====================== PANTALLA JUGABLE (solo navegador) ======================
var _estado = null, _capa = null, _ganadoIni = null, _msg = '';
function _cargar() { try { var r = JSON.parse(localStorage.getItem('asagi-kodama') || 'null'); return (r && r.v) ? r : nuevoEstado(); } catch (e) { return nuevoEstado(); } }
function _guardar(s) { try { localStorage.setItem('asagi-kodama', JSON.stringify(s)); } catch (e) {} }
function _nivelAsagi() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual().nivel) || 1; } catch (e) { return 1; } }
function _MM() { try { return window.MapaMundo || null; } catch (e) { return null; } }
function _esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function _n(x) { return (x || 0).toLocaleString('es-PE'); }

var ICON = { asagi: '🌸', aria: '🖥️', daniel: '🗡️' };
var NOMBRE = { asagi: 'ASAGI', aria: 'ARIA', daniel: 'Daniel' };

function _cssUI() {
  if (typeof document === 'undefined' || document.getElementById('kodama-css')) return;
  var s = document.createElement('style'); s.id = 'kodama-css';
  s.textContent =
  '.kod{position:fixed;inset:0;z-index:9997;color:#F0F0F8;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"Rajdhani",system-ui,sans-serif;background:radial-gradient(900px 480px at 15% -10%,#1a0a14 0,transparent 60%),radial-gradient(760px 420px at 100% 110%,#170612 0,transparent 55%),#080408}'
  + '.kod .in{max-width:720px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-left,0px)) 44px max(14px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:13px}'
  + '.kod .top{display:flex;align-items:center;gap:10px}'
  + '.kod .ttl{font-weight:800;font-size:clamp(20px,6vw,30px);letter-spacing:1px;display:flex;align-items:baseline;gap:8px}.kod .ttl .k{color:#DC143C;text-shadow:0 0 14px rgba(220,20,60,.55)}.kod .ttl .n{color:#FFD700}'
  + '.kod .x{margin-left:auto;background:#1c0e16;border:1px solid #3a1522;color:#F0F0F8;border-radius:8px;padding:7px 11px;font-size:15px;cursor:pointer}'
  + '.kod .msg{background:linear-gradient(90deg,rgba(255,215,0,.12),transparent);border:1px solid rgba(255,215,0,.38);border-radius:12px;padding:11px 13px;font-size:14px;color:#F0F0F8}'
  + '.kod .rec{display:flex;gap:10px;flex-wrap:wrap}.kod .r{flex:1;min-width:92px;border:1px solid #2a1820;border-radius:12px;background:#120810;padding:9px 11px;text-align:center}.kod .r b{display:block;font-size:clamp(16px,4.6vw,21px);color:#FFD700}.kod .r span{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#7b6b73}'
  + '.kod .card{border:1px solid #2a1820;border-radius:16px;background:linear-gradient(180deg,#120810,#100810);padding:14px}'
  + '.kod .ct{font-weight:700;font-size:14px;letter-spacing:.5px;margin-bottom:10px;color:#FFD700;display:flex;align-items:center;gap:7px}'
  + '.kod .party{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.kod .hero{border:1px solid #2a1820;border-radius:13px;background:#160812;padding:11px 7px;text-align:center}.kod .hero .ic{font-size:26px}.kod .hero .hn{font-weight:700;font-size:13px;margin-top:3px}.kod .hero .lv{font-size:11px;color:#FFD700;font-weight:700}.kod .hero .xp{height:5px;border-radius:3px;background:#241019;overflow:hidden;margin-top:6px}.kod .hero .xp>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700)}.kod .hero .pw{font-size:10px;color:#7b6b73;margin-top:5px}'
  + '.kod .reg{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.kod .reg .bioma{flex:1;min-width:0}.kod .reg .bioma b{color:#F0F0F8;font-size:15px;display:block}.kod .reg .bioma span{font-size:12px;color:#7b6b73}'
  + '.kod .btn{font-weight:700;letter-spacing:.4px;border:1px solid #FFD700;background:linear-gradient(180deg,#DC143C,#7a0b20);color:#F0F0F8;border-radius:11px;padding:10px 14px;cursor:pointer;font:inherit}.kod .btn.alt{border-color:#FFD700;background:linear-gradient(180deg,#8a6a10,#3a2a06)}.kod .btn.red{border-color:#DC143C;background:linear-gradient(180deg,#8a1428,#3a0810)}.kod .btn:disabled{opacity:.5;cursor:default}'
  + '.kod .row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.kod .row>.btn{flex:1;min-width:120px}'
  + '.kod .regsel{display:flex;gap:7px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.kod .regsel::-webkit-scrollbar{display:none}.kod .rb{flex:none;border:1px solid #2a1820;background:#160812;color:#F0F0F8;border-radius:10px;padding:8px 11px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.kod .rb.on{border-color:#FFD700;color:#FFD700}'
  + '.kod .foot{font-size:11.5px;color:#6b5560;text-align:center;line-height:1.5}';
  document.head.appendChild(s);
}

function _pintar() {
  if (!_capa) return;
  var MM = _MM(), s = _estado, reg = regionActual(s, MM), t = tasaHora(s, MM);
  var H = ['<div class="in">'];
  H.push('<div class="top"><div class="ttl"><span class="k">木</span><span class="n">KODAMA</span></div><button class="x" data-k="cerrar">✕</button></div>');
  if (_msg) H.push('<div class="msg">' + _esc(_msg) + '</div>');
  // recursos
  var rec = s.recursos || {};
  H.push('<div class="rec"><div class="r"><b>' + _n(rec.esencia) + '</b><span>Esencia</span></div><div class="r"><b>' + _n(rec.oro) + '</b><span>Oro</span></div><div class="r"><b>' + _n(rec.reliquias) + '</b><span>Reliquias</span></div></div>');
  // equipo
  H.push('<div class="card"><div class="ct">⚔ Tu equipo · explora solo mientras no estás</div><div class="party">');
  HEROES.forEach(function (k) {
    var h = s.heroes[k] || { nivel: 1, xp: 0 };
    H.push('<div class="hero"><div class="ic">' + ICON[k] + '</div><div class="hn">' + NOMBRE[k] + '</div><div class="lv">Nv ' + h.nivel + '</div>'
      + '<div class="xp"><i style="width:' + Math.round((h.xp / XP_NIVEL) * 100) + '%"></i></div><div class="pw">poder ' + _n(poder(h)) + '</div></div>');
  });
  H.push('</div></div>');
  // región actual + explorar
  H.push('<div class="card"><div class="ct">🗺 Región · ' + (reg ? _esc(reg.nombre) : '—') + '</div>'
    + '<div class="reg"><div class="bioma"><b>' + _esc(reg ? (reg.bioma || 'Tierra incógnita') : '—') + '</b><span>rinde ~' + _n(t.esencia) + ' esencia/h · poder equipo ' + _n(poderEquipo(s.heroes)) + '</span></div>'
    + '<button class="btn" data-k="explorar">Explorar ⚔</button></div>');
  // selector de región
  var rs = regiones(s, MM);
  H.push('<div class="regsel">' + rs.map(function (r) { return '<button class="rb' + (reg && r.id === reg.id ? ' on' : '') + '" data-k="reg" data-id="' + r.id + '">' + _esc(r.nombre) + '</button>'; }).join('') + '</div></div>');
  // expedición
  H.push('<div class="card"><div class="ct">🧭 Expedición · botín grande con el tiempo</div>');
  if (s.exped) {
    if (expedicionLista(s, Date.now())) H.push('<div class="row"><button class="btn alt" data-k="cobrar-exp">Reclamar botín de la expedición 🎁</button></div>');
    else { var falta = Math.ceil((s.exped.dura - (Date.now() - s.exped.iniciada)) / 60000); H.push('<div class="reg"><div class="bioma"><b>En curso…</b><span>vuelve en ~' + falta + ' min por un botín grande</span></div></div>'); }
  } else {
    H.push('<div class="row"><button class="btn" data-k="exp-4">Mandar al equipo 4 h</button><button class="btn alt" data-k="exp-8">Expedición larga 8 h</button></div>');
  }
  H.push('</div>');
  H.push('<div class="foot">Mundo abierto compartido con ARIA (mismo mapa en la PC). El equipo explora solo; vuelve y cobra. 木 KODAMA · progreso guardado en este teléfono.</div></div>');
  _capa.innerHTML = H.join('');
}

function cerrarUI() { if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }

function abrir() {
  if (typeof document === 'undefined') return;
  var MM = _MM();
  var s = _cargar();
  s.heroes = sincronizarAsagi(s.heroes, _nivelAsagi());
  // cobrar progreso idle acumulado
  var c = cobrar(s, Date.now(), MM); s = c.estado; _ganadoIni = c.ganado;
  _estado = s; _guardar(s);
  _msg = (c.ganado && (c.ganado.esencia > 0 || c.ganado.xp > 0))
    ? ('Mientras no estabas (' + c.ganado.horas.toFixed(1) + ' h' + (c.ganado.topado ? ', al tope' : '') + '): +' + _n(c.ganado.esencia) + ' esencia, +' + _n(c.ganado.xp) + ' xp. ¡Tu equipo siguió explorando!')
    : 'Tu equipo está listo. Explora o manda una expedición.';
  _cssUI(); cerrarUI();
  _capa = document.createElement('div'); _capa.className = 'kod'; document.body.appendChild(_capa);
  _pintar();
  _capa.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-k]'); if (!el) return;
    var k = el.getAttribute('data-k'), MM = _MM();
    if (k === 'cerrar') { cerrarUI(); return; }
    if (k === 'reg') { _estado.region = _idReg(el.getAttribute('data-id')); _guardar(_estado); _msg = ''; _pintar(); return; }
    if (k === 'explorar') {
      var ol = oleada(_estado, Date.now(), MM);
      if (ol.gana) { _estado.recursos.esencia = (_estado.recursos.esencia || 0) + ol.botinEsencia; _estado.heroes = repartirXp(_estado.heroes, Math.round(ol.botinEsencia * 0.5)); _msg = '¡Victoria! Derrotaste un enemigo de poder ' + _n(ol.monstruo) + ' y ganaste +' + _n(ol.botinEsencia) + ' esencia.'; }
      else { _msg = 'El enemigo (poder ' + _n(ol.monstruo) + ') fue más fuerte. Sube de nivel usando a ASAGI o prueba otra región.'; }
      _guardar(_estado); _pintar(); return;
    }
    if (k === 'exp-4' || k === 'exp-8') { var reg = regionActual(_estado, MM); _estado = iniciarExpedicion(_estado, reg ? reg.id : null, Date.now(), (k === 'exp-8' ? 8 : 4) * 3.6e6); _guardar(_estado); _msg = 'Expedición en marcha. Vuelve más tarde por un botín grande.'; _pintar(); return; }
    if (k === 'cobrar-exp') { var ce = cobrarExpedicion(_estado, Date.now(), MM); _estado = ce.estado; if (ce.ganado) _msg = 'Botín de expedición: +' + _n(ce.ganado.esencia) + ' esencia, +' + _n(ce.ganado.oro) + ' oro, +' + _n(ce.ganado.reliquias) + ' reliquias.'; _guardar(_estado); _pintar(); return; }
  });
}
// convierte el id del botón (string) al tipo real del POI (número o string)
function _idReg(v) { var n = Number(v); return (String(n) === String(v)) ? n : v; }

var API = {
  SEED: SEED, CAP_HORAS: CAP_HORAS, XP_NIVEL: XP_NIVEL, NIVEL_MAX: NIVEL_MAX, HEROES: HEROES,
  rnd: rnd, poder: poder, poderEquipo: poderEquipo, repartirXp: repartirXp,
  riqueza: riqueza, regiones: regiones, regionActual: regionActual, tasaHora: tasaHora,
  progresoOffline: progresoOffline, cobrar: cobrar, oleada: oleada,
  iniciarExpedicion: iniciarExpedicion, expedicionLista: expedicionLista, cobrarExpedicion: cobrarExpedicion,
  sincronizarAsagi: sincronizarAsagi, sincronizarAria: sincronizarAria, nuevoEstado: nuevoEstado,
  abrir: abrir, cerrar: cerrarUI
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiKodama = API;

})();
