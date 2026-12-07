;(function () {
// ASAGI - El Mundo: mapa-juego estilo JUJUTSU KAISEN + POKÉMON (diseño base de Kilo), pero CABLEADO:
// cada lugar es algo real que ASAGI sabe hacer; tocar una técnica/misión/jefe/app EJECUTA el comando
// de verdad en el chat. El grado y la energía salen del nivel real de ASAGI (niveles.js) y `visto()`
// marca insignias/misiones/jefe cuando usas ASAGI de verdad. Abrir: «mundo».
// Núcleo PURO (grado/racha/semana/coincidencias) intacto para las pruebas.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

var GRADOS = ['Grado 4', 'Grado 3', 'Semi-Grado 2', 'Grado 2', 'Grado 1', 'Grado Especial'];
function _grado(nivel) { return GRADOS[Math.max(1, Math.min(6, nivel || 1)) - 1]; }
function _stem(cmd) { return _norm(cmd).split(/[:：]|→|\s\.\.\.|\{/)[0].trim(); }
function _coincide(texto, cmd) { var st = _stem(cmd); return st.length > 2 && _norm(texto).indexOf(st) === 0; }
function _diaAntes(iso) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
function _rachaNueva(ult, hoy, prev) { prev = prev || 0; if (!ult) return 1; if (ult === hoy) return prev || 1; if (ult === _diaAntes(hoy)) return prev + 1; return 1; }
function _semana(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 4) / 7); }

// Dominios en el mapa (x,y en %). min = nivel real para desbloquear. sk = técnicas (comandos reales).
var Z = [
  { id:'dojo', cap:'Dojo Zen’in', jjk:'Entrenamiento', ic:'⛩️', x:14, y:76, min:1,
    desc:'Donde ASAGI crece. Ve tu grado, acepta retos y enséñale cosas.',
    sk:[['Ver tu grado','niveles'],['Reto del día','reto'],['Que aprenda algo','apúntale: ']] },
  { id:'mente', cap:'Mente de ASAGI', jjk:'Iniciativa', ic:'🧠', x:35, y:80, min:2,
    desc:'Lo que ASAGI hace por su cuenta: te sorprende, crea guías y quizzes.',
    sk:[['Sorpréndeme','sorpréndeme'],['Qué preparaste sola','qué hiciste sola'],['Crea una guía','crea una guía de '],['Crea un quiz','crea un quiz de ']] },
  { id:'biblio', cap:'Biblioteca Prohibida', jjk:'Saber', ic:'📖', x:31, y:57, min:1,
    desc:'Aprender = entrenar a ASAGI. Estudia, consulta la wiki sin internet, investiga.',
    sk:[['Estudiar un tema','estudia '],['Wiki sin internet','wiki '],['Explorar a fondo','explórame '],['Ingeniería inversa','rea ']] },
  { id:'herreria', cap:'Herrería de Dominio', jjk:'Crear', ic:'⚒️', x:20, y:37, min:2,
    desc:'Forja cosas al toque: diagramas, mapas mentales, webs y videos.',
    sk:[['Diagrama','diagrama: idea → prueba → lanzar'],['Mapa mental','mapa mental de ASAGI: cerebro; enlace'],['Taller web (ARIA)','crea una web de pizzas']] },
  { id:'portal', cap:'Portal del Enlace', jjk:'Conexión', ic:'🔮', x:46, y:25, min:2,
    desc:'Une ASAGI con ARIA (tu PC): por QR, WiFi o cable.',
    sk:[['Escanear QR de ARIA','escanear qr'],['Conectar con la PC','enlace pc'],['Hablar con ARIA','dile a aria que ']] },
  { id:'vigia', cap:'Torre del Vigía', jjk:'Ojos', ic:'👁️', x:53, y:52, min:2,
    desc:'Los ojos de ASAGI: noticias, precios, ver la pantalla y vigilar webs.',
    sk:[['Noticias de hoy','noticias'],['Comparar precios','precio de '],['Ver la pantalla','ve mi pantalla'],['Vigilar una web','vigila esta página']] },
  { id:'voz', cap:'Santuario de Voz', jjk:'Técnica', ic:'🎙️', x:73, y:64, min:2,
    desc:'ASAGI habla y escucha: conversación, dictado y radio.',
    sk:[['Conversación','modo conversación'],['Dictar','dicta'],['Radio','pon radio']] },
  { id:'caverna', cap:'Caverna Maldita', jjk:'Poder', ic:'🕳️', x:64, y:35, min:3,
    desc:'El poder crudo del teléfono: Termux y Nix, miles de herramientas.',
    sk:[['Qué puedo hacer','qué puedo hacer con termux'],['Bajar un video','cómo bajo un video'],['Correr algo','termux: ']] },
  { id:'boveda', cap:'Bóveda de Memoria', jjk:'Resguardo', ic:'🗃️', x:85, y:48, min:3,
    desc:'Lo que ASAGI recuerda de ti: pendientes, gastos y lo que sabe de ti.',
    sk:[['Tus pendientes','mis pendientes'],['En qué gastas más','en qué gasto más'],['Lo que sé de ti','qué sabes de mí']] },
  { id:'aquelarre', cap:'Aquelarre', jjk:'Expansión', ic:'🤝', x:82, y:20, min:4,
    desc:'El enjambre: varios bots y modo autónomo que hacen cosas por ti.',
    sk:[['Desplegar bots','despliega el enjambre'],['Modo autónomo','obj: ordéname el día'],['Modo manos','modo manos']] }
];
var LINKS = [['dojo','biblio'],['dojo','mente'],['biblio','mente'],['biblio','herreria'],['herreria','portal'],['portal','vigia'],['vigia','voz'],['vigia','caverna'],['portal','caverna'],['caverna','boveda'],['boveda','aquelarre']];
var by = {}; Z.forEach(function (z) { by[z.id] = z; });

var MIS = [
  { t:'Entrena creando un diagrama', cmd:'diagrama: idea → prueba → lanzar' },
  { t:'Empárejate con ARIA por QR', cmd:'escanear qr' },
  { t:'Enséñale un tema nuevo', cmd:'estudia ' },
  { t:'Que te sorprenda', cmd:'sorpréndeme' }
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

var S = { dia:'', mis:[], badges:[], racha:0, ultDia:'', bossSem:-1, bossHecho:false };
function _hoy() { return new Date().toISOString().slice(0, 10); }
function cargar() {
  try { var r = JSON.parse(localStorage.getItem('asagi-mundo-v2') || '{}'); if (r && typeof r === 'object') for (var k in S) if (k in r) S[k] = r[k]; } catch (e) {}
  var hoy = _hoy();
  if (S.dia !== hoy) { S.racha = _rachaNueva(S.ultDia, hoy, S.racha); S.ultDia = hoy; S.dia = hoy; S.mis = []; }
  var sem = _semana();
  if (S.bossSem !== sem) { S.bossSem = sem; S.bossHecho = false; }
}
function guardar() { try { localStorage.setItem('asagi-mundo-v2', JSON.stringify(S)); } catch (e) {} }
function bossActual() { return BOSSES[((S.bossSem % BOSSES.length) + BOSSES.length) % BOSSES.length]; }

function nivelActual() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual()) || { nivel:1, progreso:0, nombre:'' }; } catch (e) { return { nivel:1, progreso:0, nombre:'' }; } }

// Marca insignias/misiones/jefe cuando ASAGI usa un comando DE VERDAD (desde el mundo o desde el chat).
function visto(texto) {
  if (!texto) return; var cambio = false;
  MIS.forEach(function (m, i) { if (S.mis.indexOf(i) < 0 && _coincide(texto, m.cmd)) { S.mis.push(i); cambio = true; } });
  Z.forEach(function (z) { if (S.badges.indexOf(z.id) < 0 && z.sk.some(function (s) { return _coincide(texto, s[1]); })) { S.badges.push(z.id); cambio = true; } });
  if (!S.bossHecho && _coincide(texto, bossActual().cmd)) { S.bossHecho = true; cambio = true; }
  if (cambio) { guardar(); if (_abierto) render(); }
}

var _capa = null, _abierto = false, _sel = null;
function _run(cmd) { cerrar(); try { window._asagiReescribir = cmd; var f = document.getElementById('chat-form'); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable:true, bubbles:true })); } catch (e) {} }
function cerrar() { _abierto = false; if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }
function _esc(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }

function _css() {
  if (document.getElementById('mundo-css')) return;
  var s = document.createElement('style'); s.id = 'mundo-css';
  s.textContent =
  '.mundo{position:fixed;inset:0;z-index:9997;color:#F0F0F8;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"Rajdhani",system-ui,sans-serif;'
  + 'background:radial-gradient(1000px 520px at 18% -10%,var(--sky1,#1a0a14) 0,transparent 60%),radial-gradient(800px 460px at 100% 110%,var(--sky2,#170612) 0,transparent 55%),#080408}'
  + '.mundo .in{max-width:760px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-left,0px)) 42px max(14px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:13px}'
  + '.mundo .hud{display:flex;align-items:center;gap:12px;flex-wrap:wrap}'
  + '.mundo .crest{font-weight:700;font-size:clamp(21px,6vw,32px);letter-spacing:1px;line-height:1;display:flex;align-items:baseline;gap:9px}'
  + '.mundo .crest .kan{color:#DC143C;text-shadow:0 0 14px rgba(220,20,60,.6)}.mundo .crest .nm{color:#FFD700}'
  + '.mundo .dn{font-size:12px;color:#6b5560}'
  + '.mundo .grado{margin-left:auto;text-align:right}.mundo .grado .l{font-size:10px;letter-spacing:2px;color:#6b5560;text-transform:uppercase}.mundo .grado .v{font-weight:700;font-size:clamp(15px,4vw,20px);color:#FFD700}'
  + '.mundo .x{background:#1c0e16;border:1px solid #3a1522;color:#F0F0F8;border-radius:8px;padding:7px 11px;font-size:15px;cursor:pointer}'
  + '.mundo .stats{display:flex;gap:13px;align-items:flex-end}.mundo .stats .s1{flex:1;min-width:0}.mundo .stats .k{font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#6b5560;display:block;margin-bottom:4px}'
  + '.mundo .xp{height:9px;border-radius:5px;background:#1c0e16;border:1px solid #3a1522;overflow:hidden}.mundo .xp>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#DC143C,#FFD700);box-shadow:0 0 10px rgba(220,20,60,.5);transition:width .5s}'
  + '.mundo .num{text-align:center}.mundo .num b{font-weight:700;font-size:clamp(17px,4.6vw,22px);color:#FFD700;line-height:1;display:block}.mundo .num span{font-size:10px;color:#6b5560}'
  + '.mundo .badges{display:flex;gap:6px;flex-wrap:wrap}.mundo .bdg{width:22px;height:22px;border-radius:50%;border:1.5px solid #2a1820;background:#140810;display:grid;place-items:center;font-size:11px;filter:grayscale(1) brightness(.5)}.mundo .bdg.on{filter:none;border-color:#FFD700;box-shadow:0 0 8px rgba(255,215,0,.4)}'
  + '.mundo .map{position:relative;width:100%;aspect-ratio:5/4;border:1px solid #2a1820;border-radius:16px;overflow:hidden;touch-action:manipulation;'
  + 'background:radial-gradient(circle at 50% 50%,rgba(220,20,60,.05),transparent 70%),repeating-linear-gradient(0deg,transparent 0 23px,rgba(255,215,0,.03) 23px 24px),repeating-linear-gradient(90deg,transparent 0 23px,rgba(255,215,0,.03) 23px 24px),#110810}'
  + '.mundo .map svg{position:absolute;inset:0;width:100%;height:100%}'
  + '.mundo .node{position:absolute;transform:translate(-50%,-50%);width:20%;max-width:124px;aspect-ratio:1;border:none;background:none;padding:0;cursor:pointer;color:#F0F0F8;display:grid;place-items:center}'
  + '.mundo .node .disc{width:56%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-size:clamp(16px,4.4vw,23px);background:radial-gradient(circle at 35% 30%,#241019,#0d0509);border:2px solid #2a1820;box-shadow:0 6px 16px rgba(0,0,0,.6);transition:transform .2s,box-shadow .2s,border-color .2s}'
  + '.mundo .node .cap{margin-top:4px;font-weight:600;font-size:clamp(10px,2.7vw,13px);line-height:1.05;text-align:center;text-shadow:0 1px 4px #000;max-width:150%}'
  + '.mundo .node[data-o="1"] .disc{border-color:#FFD700;transform:scale(1.08);box-shadow:0 0 22px rgba(255,215,0,.45)}'
  + '.mundo .node.lk .disc{filter:grayscale(.8) brightness(.45);border-style:dashed}.mundo .node.lk .cap{color:#6b5560}'
  + '.mundo .node.fog .disc{color:#6b5560}.mundo .node.fog .cap{visibility:hidden}'
  + '.mundo .node .req{position:absolute;top:2px;right:8%;font-size:10px;background:#080408;border:1px solid #DC143C;color:#DC143C;border-radius:20px;padding:1px 6px;font-weight:700}'
  + '.mundo .node .st{position:absolute;top:4px;left:12%;font-size:12px;color:#FFD700;filter:drop-shadow(0 0 4px rgba(255,215,0,.9))}'
  + '.mundo #orb{position:absolute;width:30px;height:30px;transform:translate(-50%,-50%);pointer-events:none;z-index:5;transition:left .6s cubic-bezier(.5,.1,.3,1),top .6s cubic-bezier(.5,.1,.3,1),width .4s,height .4s}'
  + '.mundo #orb::before{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#FFD700 35%,#DC143C 70%,transparent 72%);box-shadow:0 0 16px 4px rgba(220,20,60,.6),0 0 26px 8px rgba(255,215,0,.22);animation:m-pulso 2.4s ease-in-out infinite}'
  + '.mundo #orb::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1.5px solid rgba(255,215,0,.55);animation:m-giro 6s linear infinite}'
  + '@keyframes m-pulso{0%,100%{transform:scale(1)}50%{transform:scale(1.16)}}@keyframes m-giro{to{transform:rotate(360deg)}}'
  + '.mundo .panel{border:1px solid #2a1820;border-radius:16px;background:linear-gradient(180deg,#140810,#110810);padding:15px;position:relative;overflow:hidden}'
  + '.mundo .panel .ring{position:absolute;top:50%;left:50%;width:10px;height:10px;border-radius:50%;translate:-50% -50%;border:2px solid #FFD700;opacity:0;pointer-events:none}'
  + '.mundo .panel.ex .ring{animation:m-dom .7s ease-out}@keyframes m-dom{0%{opacity:.9;width:10px;height:10px}100%{opacity:0;width:170%;height:170%}}'
  + '.mundo .pt{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.mundo .pt h2{font-weight:700;font-size:clamp(18px,5vw,25px);margin:0;color:#FFD700}.mundo .pt .sub{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#DC143C}'
  + '.mundo .pb{color:#cdbcc6;font-size:14px;margin:8px 0 11px;line-height:1.5}'
  + '.mundo .lk-msg{color:#DC143C;font-weight:600;font-size:15px}'
  + '.mundo .mv{display:flex;align-items:center;gap:9px;background:#0f0610;border:1px solid #2a1018;border-left:3px solid #DC143C;padding:9px 11px;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer;border-radius:9px;margin-bottom:7px}.mundo .mv b{flex:1;min-width:0;font-weight:600;font-size:13.5px}.mundo .mv code{font-family:ui-monospace,monospace;font-size:11px;color:#FFD700}.mundo .mv .go{color:#FFD700;font-weight:700}'
  + '.mundo .card{border:1px solid #2a1820;border-radius:16px;padding:14px}.mundo .boss{background:linear-gradient(180deg,#1c0610,#110810);border-color:rgba(220,20,60,.5)}'
  + '.mundo .ct{font-weight:700;font-size:15px;letter-spacing:.5px;margin-bottom:10px;display:flex;align-items:center;gap:7px}.mundo .ct .k2{color:#DC143C}'
  + '.mundo .brow{display:flex;align-items:center;gap:12px}.mundo .bi{font-size:30px;filter:drop-shadow(0 0 8px rgba(220,20,60,.6))}.mundo .bmid{flex:1;min-width:0}.mundo .bmid b{display:block;font-size:14.5px}.mundo .bmid code{font-family:ui-monospace,monospace;font-size:12px;color:#FFD700}'
  + '.mundo .btn{font-weight:700;letter-spacing:.5px;border:1px solid #FFD700;background:linear-gradient(180deg,#DC143C,#7a0b20);color:#F0F0F8;border-radius:10px;padding:9px 13px;cursor:pointer;font:inherit}.mundo .btn:disabled{opacity:.5;cursor:default}'
  + '.mundo .mi{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid #2a1820;border-radius:11px;background:#140810;cursor:pointer;text-align:left;color:#F0F0F8;width:100%;font:inherit;margin-bottom:7px}.mundo .mi .b{width:20px;height:20px;border-radius:6px;border:2px solid #6b5560;flex:none;display:grid;place-items:center;font-size:13px;font-weight:700;color:#080408}.mundo .mi.ok{opacity:.55}.mundo .mi.ok .b{background:#7CFC9B;border-color:#7CFC9B}.mundo .mi .mt{flex:1;min-width:0}.mundo .mi .mt b{font-size:13.5px;font-weight:600;display:block}.mundo .mi .mt code{font-family:ui-monospace,monospace;font-size:11.5px;color:#FFD700}'
  + '.mundo .apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:9px}.mundo .ap{border:1px solid #2a1820;border-radius:12px;background:#140810;padding:10px 6px;display:grid;gap:4px;justify-items:center;text-align:center;cursor:pointer;color:#F0F0F8;font:inherit}.mundo .ap .i{font-size:22px}.mundo .ap .n{font-size:11.5px;font-weight:600}'
  + '.mundo .foot{font-size:11.5px;color:#6b5560;text-align:center;line-height:1.5}';
  document.head.appendChild(s);
}

function render() {
  if (!_capa) return;
  var e = nivelActual(), nivel = e.nivel || 1, prog = Math.round((e.progreso || 0) * 100);
  var ab = function (z) { return nivel >= z.min; };
  var brain = window._asagiTermuxListo ? ' 🧠' : '';
  var H = ['<div class="in">'];
  // HUD
  H.push('<div class="hud"><div class="crest"><span class="kan">呪</span><span class="nm">MUNDO ASAGI</span></div>'
    + '<span class="dn" id="m-dn"></span>'
    + '<div class="grado"><div class="l">Grado de hechicero</div><div class="v">' + _grado(nivel) + brain + '</div></div>'
    + '<button class="x" data-act="cerrar">✕</button></div>');
  // stats
  H.push('<div class="stats"><div class="s1"><span class="k">Energía maldita · usa ASAGI para subir</span><div class="xp"><i style="width:' + prog + '%"></i></div></div>'
    + '<div class="num"><b>' + S.badges.length + '</b><span>insignias</span></div>'
    + '<div class="num"><b>' + S.racha + '</b><span>racha</span></div></div>');
  H.push('<div class="badges">' + Z.map(function (z) { var on = S.badges.indexOf(z.id) >= 0; return '<span class="bdg' + (on ? ' on' : '') + '" title="' + _esc(z.cap) + '">' + (on ? z.ic : '·') + '</span>'; }).join('') + '</div>');
  // mapa
  var paths = LINKS.map(function (p) { var a = by[p[0]], b = by[p[1]]; return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="rgba(255,215,0,.18)" stroke-width=".6" stroke-dasharray="1.6 1.4"/>'; }).join('');
  var nodos = Z.map(function (z) {
    var o = ab(z), tiene = S.badges.indexOf(z.id) >= 0, niebla = !o && (z.min - nivel >= 2);
    return '<button class="node' + (o ? '' : ' lk') + (niebla ? ' fog' : '') + '" data-dom="' + z.id + '" data-o="' + (_sel === z.id && o ? '1' : '0') + '" style="left:' + z.x + '%;top:' + z.y + '%">'
      + '<span class="disc">' + (niebla ? '❓' : z.ic) + '</span><span class="cap">' + _esc(z.cap) + '</span>'
      + (o ? '' : '<span class="req">Nv' + z.min + '</span>') + (tiene ? '<span class="st">✦</span>' : '') + '</button>';
  }).join('');
  H.push('<div class="map" id="m-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + paths + '</svg>' + nodos + '<div id="orb"></div></div>');
  // panel del dominio seleccionado
  var sel = (_sel && by[_sel]) ? by[_sel] : null;
  H.push('<div class="panel" id="m-panel"><span class="ring"></span>');
  if (!sel) {
    H.push('<div class="pt"><h2>Elige un dominio</h2><span class="sub">領域 · toca un lugar</span></div>'
      + '<div class="pb">Cada lugar es algo real que ASAGI sabe hacer. Toca una técnica y ASAGI la ejecuta; al usarla ganas su <b>insignia</b> y tu energía sube. Usa ASAGI y el mundo sube solo.</div>');
  } else if (!ab(sel)) {
    H.push('<div class="pt"><h2>' + _esc(sel.cap) + '</h2><span class="sub">領域 · ' + _esc(sel.jjk) + '</span></div>'
      + '<div class="pb"><span class="lk-msg">🔒 Dominio sellado.</span> Necesitas <b>nivel ' + sel.min + '</b> (' + _grado(sel.min) + '). Usa ASAGI para subir de grado.</div>');
  } else {
    H.push('<div class="pt"><h2>' + _esc(sel.cap) + '</h2><span class="sub">領域 · ' + _esc(sel.jjk) + '</span></div><div class="pb">' + _esc(sel.desc) + '</div>');
    sel.sk.forEach(function (sk) { H.push('<button class="mv" data-cmd="' + _esc(sk[1]) + '"><b>' + _esc(sk[0]) + '</b><code>' + _esc(sk[1]) + '</code><span class="go">▶</span></button>'); });
  }
  H.push('</div>');
  // jefe de la semana
  var b = bossActual();
  H.push('<div class="card boss"><div class="ct"><span class="k2">討</span>Jefe de la semana</div><div class="brow"><span class="bi">' + b.ic + '</span>'
    + '<div class="bmid"><b>' + _esc(b.name) + '</b><code>' + _esc(b.cmd) + '</code></div>'
    + (S.bossHecho ? '<button class="btn" disabled>✓ Derrotado</button>' : '<button class="btn" data-cmd="' + _esc(b.cmd) + '">⚔ Derrotar</button>') + '</div></div>');
  // misiones del día
  H.push('<div class="card"><div class="ct"><span class="k2">術</span>Misiones del día · entrena a ASAGI</div>');
  MIS.forEach(function (m, i) { var ok = S.mis.indexOf(i) >= 0; H.push('<button class="mi' + (ok ? ' ok' : '') + '" data-cmd="' + _esc(m.cmd) + '"><span class="b">' + (ok ? '✓' : '') + '</span><span class="mt"><b>' + _esc(m.t) + '</b><code>' + _esc(m.cmd) + '</code></span></button>'); });
  H.push('</div>');
  // apps
  H.push('<div class="card"><div class="ct"><span class="k2">機</span>Apps del dispositivo · ASAGI las abre</div><div class="apps">');
  APPS.forEach(function (a) { H.push('<button class="ap" data-cmd="' + _esc(a[2]) + '"><span class="i">' + a[1] + '</span><span class="n">' + _esc(a[0]) + '</span></button>'); });
  H.push('</div></div>');
  H.push('<div class="foot">Jujutsu Kaisen + Pokémon · paleta ASAGI · diseño base de Kilo. Tu progreso se guarda en este teléfono y los comandos son reales.</div></div>');
  _capa.innerHTML = H.join('');
  _diaNoche(); _colocarOrbe(nivel);
}

function _diaNoche() {
  try {
    var h = new Date().getHours(), dia = h >= 6 && h < 18, st = _capa.style;
    st.setProperty('--sky1', dia ? '#241020' : '#120616'); st.setProperty('--sky2', dia ? '#1d0a18' : '#0d0410');
    var dn = _capa.querySelector('#m-dn'); if (dn) dn.textContent = (dia ? '☀️ día' : '☾ noche') + ' en Lima';
  } catch (e) {}
}
function _colocarOrbe(nivel) {
  var orb = _capa && _capa.querySelector('#orb'); if (!orb) return;
  var z = (_sel && by[_sel]) ? by[_sel] : by.dojo;
  orb.style.left = z.x + '%'; orb.style.top = z.y + '%';
  var sz = 26 + Math.min(5, (nivel || 1)) * 3; orb.style.width = sz + 'px'; orb.style.height = sz + 'px';
}

function abrir() {
  cargar(); _css();
  if (_capa) cerrar();
  _capa = document.createElement('div'); _capa.className = 'mundo'; document.body.appendChild(_capa);
  _abierto = true; _sel = null; render();
  _capa.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act],[data-dom],[data-cmd]'); if (!t) return;
    if (t.dataset.act === 'cerrar') { cerrar(); return; }
    if (t.dataset.dom) {
      var z = by[t.dataset.dom]; _sel = (_sel === z.id ? null : z.id);
      var p = _capa.querySelector('#m-panel'); if (p) { p.classList.remove('ex'); void p.offsetWidth; p.classList.add('ex'); }
      render(); return;
    }
    if (t.dataset.cmd) { _run(t.dataset.cmd); }
  });
}

var API = { abrir:abrir, cerrar:cerrar, visto:visto, _grado:_grado, _coincide:_coincide, _stem:_stem, _rachaNueva:_rachaNueva, _semana:_semana };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiMundo = API;

})();
