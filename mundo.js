;(function () {
// ASAGI - El Mundo: pantalla-juego tipo Pokémon + Jujutsu Kaisen DENTRO de ASAGI.
// Grado = tu NIVEL REAL (niveles.js). Dominios en un mapa que ejecutan comandos de verdad.
// Mejoras: mapa con orbe + niebla + día/noche · racha diaria · esencia maldita + tienda
// (skins/títulos) · cofres de botín · árbol de técnicas (dominios + habilidades) · jefe semanal.
// Abrir: «mundo». Núcleo (grado/racha/semana/coincidencias) PURO y testeable.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

var GRADOS = ['Grado 4', 'Grado 3', 'Semi-Grado 2', 'Grado 2', 'Grado 1', 'Grado Especial'];
function _grado(nivel) { return GRADOS[Math.max(1, Math.min(6, nivel || 1)) - 1]; }
function _stem(cmd) { return _norm(cmd).split(/[:：]|→|\s\.\.\.|\{/)[0].trim(); }
function _coincide(texto, cmd) { var st = _stem(cmd); return st.length > 2 && _norm(texto).indexOf(st) === 0; }
function _diaAntes(iso) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
function _rachaNueva(ult, hoy, prev) { prev = prev || 0; if (!ult) return 1; if (ult === hoy) return prev || 1; if (ult === _diaAntes(hoy)) return prev + 1; return 1; }
function _semana(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 4) / 7); }

// Dominios: nivel mínimo, posición en el mapa (x/y %) y comandos REALES.
var Z = [
  { id:'dojo', cap:'Dojo Zen’in', jjk:'Entrenamiento', ic:'⛩️', min:1, x:13, y:74,
    sk:[['Ver tu grado','niveles'],['Reto del día','reto']] },
  { id:'mente', cap:'Mente de ASAGI', jjk:'Iniciativa', ic:'🧠', min:2, x:31, y:63,
    sk:[['Sorpréndeme (algo nuevo)','sorpréndeme'],['Qué preparaste sola','qué hiciste sola'],['Crea una guía','crea una guía de '],['Crea un quiz','crea un quiz de '],['Mis creaciones','mis creaciones']] },
  { id:'biblio', cap:'Biblioteca Prohibida', jjk:'Saber', ic:'📖', min:1, x:22, y:46,
    sk:[['Estudiar un tema','estudia '],['Wiki sin internet','wiki '],['Explorar','explórame '],['Ingeniería inversa','rea ']] },
  { id:'herreria', cap:'Herrería de Dominio', jjk:'Crear', ic:'⚒️', min:2, x:17, y:28,
    sk:[['Diagrama','diagrama: idea → prueba → lanzar'],['Mapa mental','mapa mental de ASAGI: cerebro; enlace']] },
  { id:'portal', cap:'Portal del Enlace', jjk:'Conexión', ic:'🔮', min:2, x:41, y:21,
    sk:[['Escanear QR de ARIA','escanear qr'],['Conectar con la PC','enlace pc']] },
  { id:'vigia', cap:'Torre del Vigía', jjk:'Ojos', ic:'👁️', min:2, x:52, y:49,
    sk:[['Noticias de hoy','noticias'],['Comparar precios','precio de ']] },
  { id:'caverna', cap:'Caverna Maldita', jjk:'Poder', ic:'🕳️', min:3, x:63, y:32,
    sk:[['Qué puedo hacer','qué puedo hacer con termux'],['Bajar un video','cómo bajo un video']] },
  { id:'voz', cap:'Santuario de Voz', jjk:'Técnica', ic:'🎙️', min:2, x:71, y:61,
    sk:[['Conversación','modo conversación'],['Radio','pon radio']] },
  { id:'boveda', cap:'Bóveda de Memoria', jjk:'Resguardo', ic:'🗃️', min:3, x:85, y:46,
    sk:[['Tus pendientes','mis pendientes'],['En qué gastas más','en qué gasto más'],['Lo que sé de ti','qué sabes de mí']] },
  { id:'aquelarre', cap:'Aquelarre', jjk:'Expansión', ic:'🤝', min:4, x:80, y:18,
    sk:[['Desplegar bots','despliega el enjambre'],['Modo manos','modo manos']] }
];
var LINKS = [['dojo','mente'],['mente','biblio'],['biblio','herreria'],['herreria','portal'],['portal','vigia'],['vigia','voz'],['vigia','caverna'],['caverna','boveda'],['boveda','aquelarre'],['portal','caverna'],['mente','vigia']];
var by = {}; Z.forEach(function (z) { by[z.id] = z; });

var MIS = [
  { t:'Entrena creando un diagrama', cmd:'diagrama: idea → prueba → lanzar', xp:25 },
  { t:'Empárejate con ARIA por QR', cmd:'escanear qr', xp:25 },
  { t:'Enséñale un tema nuevo', cmd:'estudia ', xp:25 },
  { t:'Que te sorprenda', cmd:'sorpréndeme', xp:25 }
];
var APPS = [
  ['WhatsApp','💬','abre whatsapp'], ['YouTube','▶️','abre youtube'], ['Chrome','🌐','abre chrome'],
  ['Cámara','📷','abre la cámara'], ['Spotify','🎵','abre spotify'], ['Termux','⌨️','abre termux'],
  ['Galería','🖼️','abre la galería'], ['Linterna','🔦','enciende la linterna']
];
var BOSSES = [
  { name:'El Vacío Creativo', cmd:'crea algo nuevo con ASAGI', ic:'👻' },
  { name:'El Devórame-Tiempo', cmd:'ordéname el día', ic:'⌛' },
  { name:'La Maldición del Olvido', cmd:'qué tengo pendiente', ic:'💀' },
  { name:'El Señor del Ruido', cmd:'resúmeme las noticias', ic:'🗣️' }
];
// Tienda: se paga con esencia maldita. skin cambia el orbe; titulo se muestra junto al grado.
var TIENDA = [
  { id:'dorado', nombre:'Orbe Dorado', costo:40, tipo:'skin' },
  { id:'vacio', nombre:'Orbe del Vacío', costo:90, tipo:'skin' },
  { id:'sombra', nombre:'Orbe Sombra', costo:70, tipo:'skin' },
  { id:'t_dominio', nombre:'Título: Portador de Dominio', costo:60, tipo:'titulo', texto:'Portador de Dominio' },
  { id:'t_especial', nombre:'Título: Aspirante a Especial', costo:120, tipo:'titulo', texto:'Aspirante a Especial' }
];

var S = { dia:'', mis:[], badges:[], esencia:0, racha:0, ultDia:'', comprados:[], skin:'', titulo:'', bossSem:-1, bossHecho:false, botin:0 };
function _hoy() { return new Date().toISOString().slice(0, 10); }
function cargar() {
  try { var r = JSON.parse(localStorage.getItem('asagi-mundo-v2') || '{}'); if (r && typeof r === 'object') for (var k in S) if (k in r) S[k] = r[k]; } catch (e) {}
  var hoy = _hoy();
  if (S.dia !== hoy) {                                  // nuevo día: racha, misiones y jefe
    S.racha = _rachaNueva(S.ultDia, hoy, S.racha);
    S.ultDia = hoy; S.dia = hoy; S.mis = []; S.botin = 0;
  }
  var sem = _semana();
  if (S.bossSem !== sem) { S.bossSem = sem; S.bossHecho = false; }   // jefe nuevo cada semana
}
function guardar() { try { localStorage.setItem('asagi-mundo-v2', JSON.stringify(S)); } catch (e) {} }
function bossActual() { return BOSSES[((S.bossSem % BOSSES.length) + BOSSES.length) % BOSSES.length]; }
function _loot() { return 5 + Math.floor(Math.random() * 16); }   // cofre: 5..20 esencia

function nivelActual() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual()) || { nivel:1, progreso:0, nombre:'' }; } catch (e) { return { nivel:1, progreso:0, nombre:'' }; } }
function habilidades() { try { return (window.AsagiHabilidades && window.AsagiHabilidades.listar && window.AsagiHabilidades.listar()) || []; } catch (e) { return []; } }

// Marca misiones/insignias/jefe al usar un comando (lo llama app.js en cada envío). Da esencia + botín.
function visto(texto) {
  if (!texto) return; var cambio = false;
  MIS.forEach(function (m, i) { if (S.mis.indexOf(i) < 0 && _coincide(texto, m.cmd)) { S.mis.push(i); var l = _loot(); S.esencia += 15 + l; S.botin = l; cambio = true; } });
  Z.forEach(function (z) { if (S.badges.indexOf(z.id) < 0 && z.sk.some(function (s) { return _coincide(texto, s[1]); })) { S.badges.push(z.id); S.esencia += 20; cambio = true; } });
  if (!S.bossHecho && _coincide(texto, bossActual().cmd)) { S.bossHecho = true; S.esencia += 50; cambio = true; }
  if (cambio) { guardar(); if (_abierto) render(); }
}

var _capa = null, _abierto = false, _sel = null, _vista = 'mapa';
function _run(cmd) { cerrar(); try { window._asagiReescribir = cmd; var f = document.getElementById('chat-form'); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable:true, bubbles:true })); } catch (e) {} }
function cerrar() { _abierto = false; if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }
function _esc(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }

function comprar(id) {
  var it = null; TIENDA.forEach(function (t) { if (t.id === id) it = t; }); if (!it) return;
  if (S.comprados.indexOf(id) >= 0) { if (it.tipo === 'skin') S.skin = id; if (it.tipo === 'titulo') S.titulo = it.texto; guardar(); render(); return; }
  if (S.esencia < it.costo) { S.botin = -1; render(); return; }
  S.esencia -= it.costo; S.comprados.push(id);
  if (it.tipo === 'skin') S.skin = id; if (it.tipo === 'titulo') S.titulo = it.texto;
  guardar(); render();
}

function _css() {
  if (document.getElementById('mundo-css')) return;
  var s = document.createElement('style'); s.id = 'mundo-css';
  s.textContent =
  '.mundo{position:fixed;inset:0;z-index:9997;background:radial-gradient(1000px 500px at 20% -10%,var(--msky,#1a0a14),transparent 60%),#080408;color:#F0F0F8;overflow-y:auto;font-family:system-ui,sans-serif;-webkit-overflow-scrolling:touch;transition:background .8s}'
  + '.mundo .in{max-width:680px;margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-left,0px)) 40px max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:13px}'
  + '.mundo .top{display:flex;align-items:center;gap:10px}.mundo .cr{font-weight:800;font-size:23px;letter-spacing:1px}.mundo .cr .k{color:#DC143C}.mundo .cr .n{color:#FFD700}'
  + '.mundo .x{margin-left:auto;background:#1c0e16;border:1px solid #2a1820;color:#F0F0F8;border-radius:10px;padding:8px 12px;font-size:15px}'
  + '.mundo .gr{font-weight:800;color:#FFD700;font-size:18px}.mundo .ti{font-size:11px;color:#DC143C;font-weight:700}.mundo .lv{font-size:12px;color:#6b5560}'
  + '.mundo .xp{height:9px;border-radius:5px;background:#1c0e16;border:1px solid #2a1820;overflow:hidden}.mundo .xp>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700);box-shadow:0 0 10px rgba(220,20,60,.5)}'
  + '.mundo .chips{display:flex;gap:8px;flex-wrap:wrap}.mundo .chip{font-size:12px;border:1px solid #2a1820;background:#140810;border-radius:20px;padding:5px 11px;font-weight:600}.mundo .chip b{color:#FFD700}'
  + '.mundo .tabs{display:flex;gap:7px;flex-wrap:wrap}.mundo .tab{font-size:12.5px;font-weight:700;border:1px solid #2a1820;background:#140810;color:#F0F0F8;border-radius:10px;padding:7px 12px}.mundo .tab.on{border-color:#FFD700;color:#FFD700}'
  + '.mundo .map{position:relative;width:100%;aspect-ratio:5/4;border:1px solid #2a1820;border-radius:16px;background:radial-gradient(circle at 50% 50%,rgba(220,20,60,.05),transparent 70%),#110810;overflow:hidden}'
  + '.mundo .map svg{position:absolute;inset:0;width:100%;height:100%}'
  + '.mundo .nd{position:absolute;transform:translate(-50%,-50%);width:20%;max-width:120px;aspect-ratio:1;border:none;background:none;padding:0;color:#F0F0F8;display:grid;place-items:center;cursor:pointer}'
  + '.mundo .nd .d{width:54%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-size:clamp(15px,4.4vw,22px);background:radial-gradient(circle at 35% 30%,#241019,#0d0509);border:2px solid #2a1820;box-shadow:0 5px 14px rgba(0,0,0,.6)}'
  + '.mundo .nd .c{margin-top:3px;font-weight:700;font-size:clamp(9px,2.6vw,12px);text-align:center;text-shadow:0 1px 4px #000;max-width:160%}'
  + '.mundo .nd[data-o="1"] .d{border-color:#FFD700;transform:scale(1.08);box-shadow:0 0 20px rgba(255,215,0,.45)}.mundo .nd.lk .d{filter:grayscale(.8) brightness(.45);border-style:dashed}.mundo .nd.lk .c{color:#6b5560}.mundo .nd.fog .c{visibility:hidden}'
  + '.mundo .nd .r{position:absolute;top:2px;right:8%;font-size:9px;background:#080408;border:1px solid #DC143C;color:#DC143C;border-radius:20px;padding:1px 5px;font-weight:700}.mundo .nd .s{position:absolute;top:5px;left:12%;color:#FFD700;font-size:11px}'
  + '.mundo #orb{position:absolute;width:28px;height:28px;transform:translate(-50%,-50%);pointer-events:none;z-index:5;transition:left .6s cubic-bezier(.5,.1,.3,1),top .6s}'
  + '.mundo #orb::before{content:"";position:absolute;inset:0;border-radius:50%;background:var(--orb,radial-gradient(circle at 40% 35%,#fff,#FFD700 35%,#DC143C 70%,transparent 72%));box-shadow:0 0 15px 4px rgba(220,20,60,.6),0 0 26px 8px rgba(255,215,0,.22);animation:mpul 2.4s ease-in-out infinite}'
  + '@keyframes mpul{0%,100%{transform:scale(1)}50%{transform:scale(1.16)}}'
  + '.mundo h3{font-size:14px;margin:4px 0 0}.mundo h3 .k{color:#DC143C;margin-right:6px}'
  + '.mundo .sk{border:1px solid #2a1820;border-radius:11px;background:#0f0610;padding:10px 12px;display:flex;align-items:center;gap:10px;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}.mundo .sk b{flex:1;min-width:0;font-size:13.5px}.mundo .sk code{font-family:ui-monospace,monospace;font-size:11px;color:#FFD700}.mundo .sk .go{color:#FFD700}'
  + '.mundo .mi{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid #2a1820;border-radius:11px;background:#140810;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}.mundo .mi .b{width:19px;height:19px;border-radius:6px;border:2px solid #6b5560;flex:none;display:grid;place-items:center;font-weight:800;color:#080408;font-size:12px}.mundo .mi.ok{opacity:.6}.mundo .mi.ok .b{background:#7CFC9B;border-color:#7CFC9B}.mundo .mi .mt{flex:1;min-width:0}.mundo .mi .mt b{display:block;font-size:13px}.mundo .mi .mt code{font-size:11px;color:#FFD700;font-family:ui-monospace,monospace}'
  + '.mundo .boss{border:1px solid rgba(220,20,60,.5);border-radius:14px;background:linear-gradient(180deg,#1c0610,#0f0610);padding:12px;display:flex;align-items:center;gap:12px;box-shadow:inset 0 0 26px rgba(220,20,60,.12)}.mundo .boss .bi{font-size:28px}.mundo .boss .bm{flex:1;min-width:0}.mundo .boss .bm b{display:block;font-size:14px}.mundo .boss .bm code{font-size:11px;color:#FFD700;font-family:ui-monospace,monospace}'
  + '.mundo .btn{font-weight:700;border:1px solid #FFD700;border-radius:10px;padding:8px 12px;background:linear-gradient(180deg,#DC143C,#8c0d26);color:#F0F0F8;cursor:pointer;font:inherit}.mundo .btn:disabled{opacity:.5}'
  + '.mundo .shop{display:grid;gap:8px}.mundo .it{display:flex;align-items:center;gap:10px;border:1px solid #2a1820;border-radius:11px;background:#140810;padding:9px 11px}.mundo .it b{flex:1;min-width:0;font-size:13px}.mundo .it .cost{color:#FFD700;font-weight:700;font-size:12px}.mundo .buy{border:1px solid #2a1820;background:#1c0e16;color:#FFD700;border-radius:9px;padding:6px 10px;font:inherit;font-weight:700;cursor:pointer}.mundo .buy.have{color:#7CFC9B;border-color:#7CFC9B}'
  + '.mundo .tecs{display:flex;gap:7px;flex-wrap:wrap}.mundo .tec{border:1px solid #2a1820;background:#140810;border-radius:20px;padding:5px 11px;font-size:12px}.mundo .tec.on{border-color:#FFD700}'
  + '.mundo .apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px}.mundo .ap{border:1px solid #2a1820;border-radius:12px;background:#140810;padding:9px 5px;display:grid;gap:3px;justify-items:center;color:#F0F0F8;font:inherit;cursor:pointer}.mundo .ap .i{font-size:21px}.mundo .ap .n{font-size:11px;font-weight:600}'
  + '.mundo .foot{font-size:11px;color:#6b5560;text-align:center;line-height:1.5}'
  + '@media (prefers-reduced-motion:reduce){.mundo #orb::before{animation:none}.mundo #orb{transition:none}}';
  document.head.appendChild(s);
}

var SKINS = {
  '': 'radial-gradient(circle at 40% 35%,#fff,#FFD700 35%,#DC143C 70%,transparent 72%)',
  dorado: 'radial-gradient(circle at 40% 35%,#fff,#FFD700 55%,#b8860b 75%,transparent 78%)',
  vacio: 'radial-gradient(circle at 40% 35%,#fff,#fff 30%,#FFD700 55%,#DC143C 80%,transparent 82%)',
  sombra: 'radial-gradient(circle at 40% 35%,#DC143C,#4a0a16 55%,#0d0509 78%,transparent 80%)'
};

function mapaHTML() {
  var e = nivelActual(), nivel = e.nivel || 1, ab = function (z) { return nivel >= z.min; };
  var H = ['<div class="map" id="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">'];
  LINKS.forEach(function (p) { var a = by[p[0]], b = by[p[1]]; H.push('<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="rgba(255,215,0,.17)" stroke-width=".6" stroke-dasharray="1.6 1.4"/>'); });
  H.push('</svg><div id="orb"></div>');
  Z.forEach(function (z) {
    var o = ab(z), tiene = S.badges.indexOf(z.id) >= 0, niebla = !o && (z.min - nivel >= 2);
    H.push('<button class="nd' + (o?'':' lk') + (niebla?' fog':'') + '" data-dom="' + z.id + '" data-o="' + ((_sel===z.id&&o)?'1':'0') + '" style="left:'+z.x+'%;top:'+z.y+'%">'
      + '<span class="d">' + (niebla?'❓':z.ic) + '</span><span class="c">' + z.cap + '</span>'
      + (o?'':'<span class="r">N'+z.min+'</span>') + (tiene?'<span class="s">✦</span>':'') + '</button>');
  });
  H.push('</div>');
  if (_sel && ab(by[_sel])) { var z = by[_sel]; H.push('<h3>' + z.ic + ' ' + z.cap + '</h3>');
    z.sk.forEach(function (sk) { H.push('<button class="sk" data-cmd="' + _esc(sk[1]) + '"><b>' + sk[0] + '</b><code>' + _esc(sk[1]) + '</code><span class="go">▶</span></button>'); }); }
  return H.join('');
}

function render() {
  if (!_capa) return;
  var e = nivelActual(), nivel = e.nivel || 1, prog = Math.round((e.progreso || 0) * 100);
  var brain = window._asagiTermuxListo ? '🧠 cerebro local' : (window._asagiTermuxListo === false ? '☁️ nube' : '');
  var H = ['<div class="in">'];
  H.push('<div class="top"><div class="cr"><span class="k">呼</span> <span class="n">MUNDO ASAGI</span></div><button class="x" data-act="cerrar">✕</button></div>');
  H.push('<div><div class="gr">' + _grado(nivel) + (S.titulo?' <span class="ti">· '+_esc(S.titulo)+'</span>':'') + '</div><div class="lv">Nivel ' + nivel + (e.nombre?' · '+e.nombre:'') + (brain?' · '+brain:'') + '</div></div>');
  H.push('<div class="xp"><i style="width:' + prog + '%"></i></div>');
  H.push('<div class="chips"><span class="chip">🔥 racha <b>' + S.racha + '</b></span><span class="chip">✦ esencia <b>' + S.esencia + '</b></span><span class="chip">🎖️ insignias <b>' + S.badges.length + '/' + Z.length + '</b></span>'
    + (S.botin > 0 ? '<span class="chip">🎁 cofre <b>+' + S.botin + '</b></span>' : (S.botin === -1 ? '<span class="chip">sin esencia</span>' : '')) + '</div>');
  H.push('<div class="tabs">'
    + '<button class="tab' + (_vista==='mapa'?' on':'') + '" data-tab="mapa">🗺️ Mapa</button>'
    + '<button class="tab' + (_vista==='misiones'?' on':'') + '" data-tab="misiones">術 Misiones</button>'
    + '<button class="tab' + (_vista==='tienda'?' on':'') + '" data-tab="tienda">🏪 Tienda</button>'
    + '<button class="tab' + (_vista==='tecnicas'?' on':'') + '" data-tab="tecnicas">🌳 Técnicas</button>'
    + '<button class="tab' + (_vista==='apps'?' on':'') + '" data-tab="apps">🧩 Apps</button></div>');

  if (_vista === 'mapa') { H.push(mapaHTML()); }
  else if (_vista === 'misiones') {
    var b = bossActual();
    H.push('<div class="boss"><span class="bi">' + b.ic + '</span><div class="bm"><b>Jefe de la semana: ' + b.name + '</b><code>' + _esc(b.cmd) + '</code></div>'
      + (S.bossHecho ? '<span class="btn" style="opacity:.6">✓ +50</span>' : '<button class="btn" data-cmd="' + _esc(b.cmd) + '">Derrotar</button>') + '</div>');
    H.push('<h3><span class="k">術</span>Misiones del día</h3>');
    MIS.forEach(function (m, i) { var ok = S.mis.indexOf(i) >= 0; H.push('<button class="mi' + (ok?' ok':'') + '" data-cmd="' + _esc(m.cmd) + '"><span class="b">' + (ok?'✓':'') + '</span><span class="mt"><b>' + m.t + '</b><code>' + _esc(m.cmd) + '</code></span></button>'); });
  }
  else if (_vista === 'tienda') {
    H.push('<h3><span class="k">🏪</span>Tienda · paga con esencia (' + S.esencia + ')</h3><div class="shop">');
    TIENDA.forEach(function (it) { var have = S.comprados.indexOf(it.id) >= 0, uso = (S.skin===it.id || S.titulo===it.texto);
      H.push('<div class="it"><b>' + it.nombre + '</b>' + (have?'':'<span class="cost">✦ '+it.costo+'</span>') + '<button class="buy' + (have?' have':'') + '" data-buy="' + it.id + '">' + (have?(uso?'✓ en uso':'usar'):'comprar') + '</button></div>'); });
    H.push('</div>');
  }
  else if (_vista === 'tecnicas') {
    H.push('<h3><span class="k">🌳</span>Dominios conquistados</h3><div class="tecs">');
    Z.forEach(function (z) { var on = S.badges.indexOf(z.id) >= 0; H.push('<span class="tec' + (on?' on':'') + '">' + z.ic + ' ' + z.cap + (on?' ✦':'') + '</span>'); });
    H.push('</div>');
    var hs = habilidades();
    H.push('<h3><span class="k">🧩</span>Técnicas que le enseñaste</h3><div class="tecs">');
    H.push(hs.length ? hs.map(function (h) { return '<span class="tec on">✦ ' + _esc(h.nombre || h) + '</span>'; }).join('') : '<span class="tec">Aún ninguna · «aprende saludo: clima; mis pendientes»</span>');
    H.push('</div>');
  }
  else if (_vista === 'apps') {
    H.push('<h3><span class="k">🧩</span>Apps del dispositivo · ASAGI las abre</h3><div class="apps">');
    APPS.forEach(function (a) { H.push('<button class="ap" data-cmd="' + _esc(a[2]) + '"><span class="i">' + a[1] + '</span><span class="n">' + a[0] + '</span></button>'); });
    H.push('</div>');
  }

  H.push('<div class="foot">Usa ASAGI y el mundo sube solo: cada comando entrena tu grado, gana esencia e insignias.</div></div>');
  _capa.innerHTML = H.join('');
  // orbe: posición (dominio seleccionado o dojo) + skin
  var orb = _capa.querySelector('#orb');
  if (orb) { var z = by[_sel] || by.dojo; orb.style.left = z.x + '%'; orb.style.top = z.y + '%'; orb.style.setProperty('--orb', SKINS[S.skin] || SKINS['']); }
}

function diaNoche() {
  try { var h = new Date().getHours(), dia = h >= 6 && h < 18;
    document.documentElement.style.setProperty('--msky', dia ? '#241020' : '#100514'); } catch (e) {}
}

function abrir() {
  cargar(); _css(); diaNoche();
  if (_capa) cerrar();
  _capa = document.createElement('div'); _capa.className = 'mundo'; document.body.appendChild(_capa);
  _abierto = true; _sel = null; _vista = 'mapa'; render();
  _capa.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act],[data-tab],[data-dom],[data-cmd],[data-buy]'); if (!t) return;
    if (t.dataset.act === 'cerrar') { cerrar(); return; }
    if (t.dataset.tab) { _vista = t.dataset.tab; render(); return; }
    if (t.dataset.buy) { comprar(t.dataset.buy); return; }
    if (t.dataset.dom) { var z = by[t.dataset.dom]; if (nivelActual().nivel >= z.min) { _sel = (_sel === z.id ? null : z.id); render(); } return; }
    if (t.dataset.cmd) { _run(t.dataset.cmd); }
  });
}

var API = { abrir:abrir, cerrar:cerrar, visto:visto, _grado:_grado, _coincide:_coincide, _stem:_stem, _rachaNueva:_rachaNueva, _semana:_semana };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiMundo = API;

})();
