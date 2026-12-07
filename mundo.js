;(function () {
// ASAGI - El Mundo: pantalla-juego estilo JUEGO DE PELEA ANIME (ref: Jump Ultimate Stars / MUGEN).
// Estructura tipo SELECCIÓN DE LUCHADOR: los dominios son "personajes/escenarios" en paneles
// angulares; al elegir uno ves sus "técnicas" (comandos reales). HUD de combate con barra de súper
// (tu nivel real de niveles.js), racha, esencia + tienda (skins/títulos), cofres, árbol de técnicas
// y jefe semanal (pelea VS). Abrir: «mundo». Núcleo (grado/racha/semana/coincidencias) PURO.
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, '').replace(/\s+/g, ' ').trim(); }

var GRADOS = ['Grado 4', 'Grado 3', 'Semi-Grado 2', 'Grado 2', 'Grado 1', 'Grado Especial'];
function _grado(nivel) { return GRADOS[Math.max(1, Math.min(6, nivel || 1)) - 1]; }
function _stem(cmd) { return _norm(cmd).split(/[:：]|→|\s\.\.\.|\{/)[0].trim(); }
function _coincide(texto, cmd) { var st = _stem(cmd); return st.length > 2 && _norm(texto).indexOf(st) === 0; }
function _diaAntes(iso) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
function _rachaNueva(ult, hoy, prev) { prev = prev || 0; if (!ult) return 1; if (ult === hoy) return prev || 1; if (ult === _diaAntes(hoy)) return prev + 1; return 1; }
function _semana(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 4) / 7); }

// Dominios = "luchadores/escenarios". min = nivel para desbloquear. sk = técnicas (comandos reales).
var Z = [
  { id:'dojo', cap:'Dojo Zen’in', jjk:'Entrenamiento', ic:'⛩️', min:1,
    sk:[['Ver tu grado','niveles'],['Reto del día','reto']] },
  { id:'mente', cap:'Mente de ASAGI', jjk:'Iniciativa', ic:'🧠', min:2,
    sk:[['Sorpréndeme','sorpréndeme'],['Qué preparaste sola','qué hiciste sola'],['Crea una guía','crea una guía de '],['Crea un quiz','crea un quiz de ']] },
  { id:'biblio', cap:'Biblioteca Prohibida', jjk:'Saber', ic:'📖', min:1,
    sk:[['Estudiar un tema','estudia '],['Wiki sin internet','wiki '],['Explorar','explórame '],['Ingeniería inversa','rea ']] },
  { id:'herreria', cap:'Herrería de Dominio', jjk:'Crear', ic:'⚒️', min:2,
    sk:[['Diagrama','diagrama: idea → prueba → lanzar'],['Mapa mental','mapa mental de ASAGI: cerebro; enlace']] },
  { id:'portal', cap:'Portal del Enlace', jjk:'Conexión', ic:'🔮', min:2,
    sk:[['Escanear QR de ARIA','escanear qr'],['Conectar con la PC','enlace pc']] },
  { id:'vigia', cap:'Torre del Vigía', jjk:'Ojos', ic:'👁️', min:2,
    sk:[['Noticias de hoy','noticias'],['Comparar precios','precio de '],['Ver la pantalla','ve mi pantalla']] },
  { id:'caverna', cap:'Caverna Maldita', jjk:'Poder', ic:'🕳️', min:3,
    sk:[['Qué puedo hacer','qué puedo hacer con termux'],['Bajar un video','cómo bajo un video']] },
  { id:'voz', cap:'Santuario de Voz', jjk:'Técnica', ic:'🎙️', min:2,
    sk:[['Conversación','modo conversación'],['Radio','pon radio']] },
  { id:'boveda', cap:'Bóveda de Memoria', jjk:'Resguardo', ic:'🗃️', min:3,
    sk:[['Tus pendientes','mis pendientes'],['En qué gastas más','en qué gasto más'],['Lo que sé de ti','qué sabes de mí']] },
  { id:'aquelarre', cap:'Aquelarre', jjk:'Expansión', ic:'🤝', min:4,
    sk:[['Desplegar bots','despliega el enjambre'],['Modo manos','modo manos']] }
];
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
  if (S.dia !== hoy) { S.racha = _rachaNueva(S.ultDia, hoy, S.racha); S.ultDia = hoy; S.dia = hoy; S.mis = []; S.botin = 0; }
  var sem = _semana();
  if (S.bossSem !== sem) { S.bossSem = sem; S.bossHecho = false; }
}
function guardar() { try { localStorage.setItem('asagi-mundo-v2', JSON.stringify(S)); } catch (e) {} }
function bossActual() { return BOSSES[((S.bossSem % BOSSES.length) + BOSSES.length) % BOSSES.length]; }
function _loot() { return 5 + Math.floor(Math.random() * 16); }

function nivelActual() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual()) || { nivel:1, progreso:0, nombre:'' }; } catch (e) { return { nivel:1, progreso:0, nombre:'' }; } }
function habilidades() { try { return (window.AsagiHabilidades && window.AsagiHabilidades.listar && window.AsagiHabilidades.listar()) || []; } catch (e) { return []; } }

function visto(texto) {
  if (!texto) return; var cambio = false;
  MIS.forEach(function (m, i) { if (S.mis.indexOf(i) < 0 && _coincide(texto, m.cmd)) { S.mis.push(i); var l = _loot(); S.esencia += 15 + l; S.botin = l; cambio = true; } });
  Z.forEach(function (z) { if (S.badges.indexOf(z.id) < 0 && z.sk.some(function (s) { return _coincide(texto, s[1]); })) { S.badges.push(z.id); S.esencia += 20; cambio = true; } });
  if (!S.bossHecho && _coincide(texto, bossActual().cmd)) { S.bossHecho = true; S.esencia += 50; cambio = true; }
  if (cambio) { guardar(); if (_abierto) render(); }
}

var _capa = null, _abierto = false, _sel = null, _vista = 'roster';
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

var SKINS = {
  '': 'radial-gradient(circle at 38% 32%,#fff,#FFD700 35%,#DC143C 72%,#5a0817 100%)',
  dorado: 'radial-gradient(circle at 38% 32%,#fff,#FFD700 55%,#b8860b 100%)',
  vacio: 'radial-gradient(circle at 38% 32%,#fff,#fff 28%,#FFD700 55%,#DC143C 100%)',
  sombra: 'radial-gradient(circle at 38% 32%,#DC143C,#4a0a16 60%,#0d0509 100%)'
};

function _css() {
  if (document.getElementById('mundo-css')) return;
  var s = document.createElement('style'); s.id = 'mundo-css';
  s.textContent =
  '.mundo{position:fixed;inset:0;z-index:9997;background:linear-gradient(135deg,#1a0510 0%,#080408 45%),repeating-linear-gradient(115deg,transparent 0 22px,rgba(220,20,60,.04) 22px 23px);color:#F0F0F8;overflow-y:auto;font-family:"Rajdhani",system-ui,sans-serif;-webkit-overflow-scrolling:touch}'
  + '.mundo .in{max-width:720px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-left,0px)) 40px max(14px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:12px}'
  // HUD de combate
  + '.mundo .hud{display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,#1c0712,#120510);border:1px solid #3a1522;border-left:4px solid #DC143C;padding:10px 12px;clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%)}'
  + '.mundo .por{width:52px;height:52px;flex:none;border-radius:50%;background:var(--orb,radial-gradient(circle at 38% 32%,#fff,#FFD700 35%,#DC143C 72%,#5a0817 100%));box-shadow:0 0 14px rgba(220,20,60,.6),inset 0 0 8px rgba(0,0,0,.4);display:grid;place-items:center;font-size:24px}'
  + '.mundo .who{flex:1;min-width:0}.mundo .who .nm{font-weight:700;font-size:20px;letter-spacing:2px;line-height:1;text-transform:uppercase}.mundo .who .nm b{color:#FFD700}'
  + '.mundo .who .rk{font-size:12px;color:#DC143C;font-weight:700;letter-spacing:1px;margin-top:2px}.mundo .who .rk .ti{color:#FFD700}'
  + '.mundo .x{background:#1c0e16;border:1px solid #3a1522;color:#F0F0F8;border-radius:8px;padding:8px 11px;font-size:15px;align-self:flex-start}'
  // super meter
  + '.mundo .sm{position:relative}.mundo .sm .lbl{display:flex;justify-content:space-between;font-size:10px;letter-spacing:2px;color:#8a6b76;text-transform:uppercase;margin-bottom:3px}'
  + '.mundo .sm .bar{height:12px;background:#15090f;border:1px solid #3a1522;transform:skewX(-20deg);overflow:hidden}.mundo .sm .bar>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700);box-shadow:0 0 12px rgba(255,215,0,.5)}'
  + '.mundo .chips{display:flex;gap:7px;flex-wrap:wrap}.mundo .chip{font-size:12px;font-weight:600;border:1px solid #3a1522;background:#160810;padding:4px 10px;letter-spacing:.5px;transform:skewX(-12deg)}.mundo .chip>span{display:inline-block;transform:skewX(12deg)}.mundo .chip b{color:#FFD700}'
  // tabs
  + '.mundo .tabs{display:flex;gap:6px;flex-wrap:wrap}.mundo .tab{font-weight:700;font-size:12.5px;letter-spacing:1.5px;text-transform:uppercase;border:1px solid #3a1522;background:#160810;color:#b79aa4;padding:8px 13px;transform:skewX(-14deg)}.mundo .tab>span{display:inline-block;transform:skewX(14deg)}.mundo .tab.on{border-color:#FFD700;color:#FFD700;background:linear-gradient(180deg,#2a0c18,#160810);box-shadow:0 0 10px rgba(255,215,0,.25)}'
  + '.mundo .ttl{font-weight:700;letter-spacing:3px;text-transform:uppercase;font-size:14px;color:#F0F0F8;border-bottom:2px solid #DC143C;padding-bottom:5px}.mundo .ttl b{color:#FFD700}'
  // roster
  + '.mundo .roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:9px}'
  + '.mundo .fg{position:relative;aspect-ratio:3/4;border:1px solid #3a1522;background:linear-gradient(165deg,#2a0f1a 0%,#120610 55%,#0a0409 100%);overflow:hidden;cursor:pointer;color:#F0F0F8;font:inherit;padding:0;clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%);transition:transform .12s}'
  + '.mundo .fg::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 36%,rgba(220,20,60,.30),transparent 62%);pointer-events:none}'
  + '.mundo .fg::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(120deg,transparent 0 9px,rgba(255,215,0,.04) 9px 10px);pointer-events:none}'
  + '.mundo .fg .pic{position:absolute;top:0;left:0;right:0;bottom:28px;display:grid;place-items:center;font-size:40px;filter:drop-shadow(0 3px 6px #000)}'
  + '.mundo .fg .fn{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(90deg,#DC143C,#7a0b20);color:#fff;font-weight:700;font-size:10.5px;letter-spacing:.5px;text-transform:uppercase;text-align:center;padding:5px 4px;line-height:1.02;clip-path:polygon(0 0,100% 0,100% 100%,11px 100%,0 calc(100% - 7px))}'
  + '.mundo .fg[data-o="1"]{border-color:#FFD700;box-shadow:0 0 20px rgba(255,215,0,.5);transform:translateY(-3px)}.mundo .fg[data-o="1"] .fn{background:linear-gradient(90deg,#FFD700,#b8860b);color:#1a0d04}'
  + '.mundo .fg.lk{filter:grayscale(.9) brightness(.42)}'
  + '.mundo .fg .nv{position:absolute;top:0;left:0;z-index:2;font-size:9px;font-weight:700;color:#fff;background:#DC143C;padding:1px 7px 2px;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%)}'
  + '.mundo .fg .st{position:absolute;top:4px;right:5px;z-index:2;color:#FFD700;font-size:12px;filter:drop-shadow(0 0 4px rgba(255,215,0,.9))}'
  + '.mundo .splash{display:flex;align-items:center;gap:14px;border:1px solid #FFD700;background:linear-gradient(100deg,#2a0c18,#120510);padding:12px 14px;clip-path:polygon(0 0,100% 0,calc(100% - 18px) 100%,0 100%);position:relative;overflow:hidden}'
  + '.mundo .splash::after{content:"";position:absolute;right:-20px;top:-40px;width:150px;height:210px;background:radial-gradient(circle,rgba(220,20,60,.4),transparent 70%);pointer-events:none}'
  + '.mundo .splash .spp{width:64px;height:64px;flex:none;display:grid;place-items:center;font-size:36px;background:radial-gradient(circle at 40% 35%,#2a0f1a,#0d0509);border:2px solid #FFD700;border-radius:50%;box-shadow:0 0 18px rgba(255,215,0,.45);z-index:1}'
  + '.mundo .splash .spi{z-index:1}.mundo .splash .spk{font-size:10px;color:#DC143C;letter-spacing:3px;font-weight:700;text-transform:uppercase}.mundo .splash h2{margin:2px 0 0;font-size:24px;font-weight:700;letter-spacing:1px;color:#FFD700;text-transform:uppercase;line-height:1}'
  // featured
  + '.mundo .feat{border:1px solid #3a1522;border-left:4px solid #FFD700;background:linear-gradient(100deg,#1c0712,#120510);padding:13px;display:flex;flex-direction:column;gap:9px}'
  + '.mundo .feat .fh{display:flex;align-items:center;gap:12px}.mundo .feat .fp{width:58px;height:58px;flex:none;display:grid;place-items:center;font-size:30px;background:radial-gradient(circle at 40% 35%,#2a0f1a,#0d0509);border:2px solid #DC143C;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}'
  + '.mundo .feat .fi{flex:1;min-width:0}.mundo .feat .fi h2{margin:0;font-weight:700;font-size:20px;letter-spacing:1px;color:#FFD700;text-transform:uppercase}.mundo .feat .fi .sb{font-size:11px;color:#DC143C;letter-spacing:3px;text-transform:uppercase}'
  + '.mundo .mv{display:flex;align-items:center;gap:9px;background:#0f0610;border:1px solid #2a1018;border-left:3px solid #DC143C;padding:9px 11px;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}.mundo .mv b{flex:1;min-width:0;font-weight:600;font-size:13.5px}.mundo .mv code{font-family:ui-monospace,monospace;font-size:11px;color:#FFD700}.mundo .mv .go{color:#FFD700;font-weight:700}'
  + '.mundo .lock{color:#DC143C;font-weight:700;letter-spacing:1px;text-transform:uppercase;font-size:14px}'
  // misiones / boss
  + '.mundo .vs{display:flex;align-items:center;gap:10px;border:1px solid #DC143C;background:linear-gradient(100deg,#260811,#120510);padding:11px;clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)}.mundo .vs .bi{font-size:30px;filter:drop-shadow(0 0 8px rgba(220,20,60,.7))}.mundo .vs .vn{flex:1;min-width:0}.mundo .vs .vn .k{font-size:10px;color:#FFD700;letter-spacing:3px;font-weight:700}.mundo .vs .vn b{display:block;font-size:15px;text-transform:uppercase;letter-spacing:.5px}.mundo .vs .vn code{font-size:11px;color:#FFD700;font-family:ui-monospace,monospace}'
  + '.mundo .btn{font-weight:700;letter-spacing:1px;text-transform:uppercase;border:1px solid #FFD700;background:linear-gradient(180deg,#DC143C,#7a0b20);color:#F0F0F8;padding:9px 13px;cursor:pointer;font:inherit;transform:skewX(-10deg)}.mundo .btn>span{display:inline-block;transform:skewX(10deg)}.mundo .btn:disabled{opacity:.5}'
  + '.mundo .mi{display:flex;align-items:center;gap:10px;border:1px solid #2a1018;background:#160810;border-left:3px solid #3a1522;padding:9px 11px;width:100%;color:#F0F0F8;font:inherit;text-align:left;cursor:pointer}.mundo .mi.ok{opacity:.55;border-left-color:#7CFC9B}.mundo .mi .b{width:19px;height:19px;border:2px solid #6b5560;flex:none;display:grid;place-items:center;font-weight:800;color:#080408;font-size:12px;transform:skewX(-10deg)}.mundo .mi.ok .b{background:#7CFC9B;border-color:#7CFC9B}.mundo .mi .mt{flex:1;min-width:0}.mundo .mi .mt b{display:block;font-size:13px}.mundo .mi .mt code{font-size:11px;color:#FFD700;font-family:ui-monospace,monospace}'
  // tienda / tecnicas / apps
  + '.mundo .it{display:flex;align-items:center;gap:10px;border:1px solid #2a1018;background:#160810;padding:9px 11px}.mundo .it b{flex:1;min-width:0;font-size:13px;font-weight:600}.mundo .it .cost{color:#FFD700;font-weight:700;font-size:12px}.mundo .buy{border:1px solid #3a1522;background:#1c0e16;color:#FFD700;padding:6px 11px;font:inherit;font-weight:700;cursor:pointer;text-transform:uppercase;letter-spacing:1px;font-size:11px;transform:skewX(-10deg)}.mundo .buy>span{display:inline-block;transform:skewX(10deg)}.mundo .buy.have{color:#7CFC9B;border-color:#7CFC9B}'
  + '.mundo .tecs{display:flex;gap:7px;flex-wrap:wrap}.mundo .tec{border:1px solid #3a1522;background:#160810;padding:5px 11px;font-size:12px;font-weight:600;transform:skewX(-10deg)}.mundo .tec>span{display:inline-block;transform:skewX(10deg)}.mundo .tec.on{border-color:#FFD700;color:#FFD700}'
  + '.mundo .apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px}.mundo .ap{border:1px solid #2a1018;background:linear-gradient(160deg,#241019,#0d0509);padding:9px 5px;display:grid;gap:3px;justify-items:center;color:#F0F0F8;font:inherit;cursor:pointer;clip-path:polygon(0 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%)}.mundo .ap .i{font-size:22px}.mundo .ap .n{font-size:11px;font-weight:600}'
  + '.m-intro{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#080408;animation:mi-out .4s ease .78s forwards}'
  + '.m-intro .mi-k{position:absolute;font-size:46vw;color:#DC143C;opacity:.12;font-weight:700;line-height:1}'
  + '.m-intro .mi-t{font-family:"Rajdhani",system-ui,sans-serif;font-weight:700;font-size:min(13vw,60px);letter-spacing:4px;color:#FFD700;text-transform:uppercase;-webkit-text-stroke:1px #DC143C;transform:skewX(-8deg) scale(0);animation:mi-slam .5s cubic-bezier(.2,1.6,.3,1) forwards;text-shadow:0 0 30px rgba(220,20,60,.7)}'
  + '@keyframes mi-slam{0%{transform:skewX(-8deg) scale(0);opacity:0}60%{transform:skewX(-8deg) scale(1.12);opacity:1}100%{transform:skewX(-8deg) scale(1)}}'
  + '@keyframes mi-out{to{opacity:0;visibility:hidden}}'
  + '.mundo .hp{position:absolute;left:5px;right:5px;bottom:29px;height:5px;background:#15090f;border:1px solid #3a1522;z-index:2;transform:skewX(-18deg);overflow:hidden}.mundo .hp>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700)}.mundo .fg.lk .hp>i{background:#3a1522}'
  + '.mundo .vsfull{display:flex;align-items:stretch;border:1px solid #DC143C;background:linear-gradient(100deg,#260811,#120510 55%,#1a0610);position:relative;overflow:hidden}'
  + '.mundo .vsf{flex:1;min-width:0;padding:11px;display:flex;flex-direction:column;gap:6px}.mundo .vsf.r{align-items:flex-end;text-align:right}'
  + '.mundo .vsf .vp{font-size:32px;filter:drop-shadow(0 0 8px rgba(220,20,60,.6))}.mundo .vsf .vnm{font-weight:700;text-transform:uppercase;letter-spacing:1px;font-size:13.5px;line-height:1}.mundo .vsf .vk{font-size:9px;color:#FFD700;letter-spacing:2px;font-weight:700}'
  + '.mundo .vsf .hpb{width:100%;height:9px;background:#15090f;border:1px solid #3a1522;transform:skewX(-18deg);overflow:hidden}.mundo .vsf .hpb>i{display:block;height:100%}'
  + '.mundo .vsmid{align-self:center;font-family:"Rajdhani",system-ui;font-weight:700;font-size:24px;color:#FFD700;-webkit-text-stroke:1px #DC143C;padding:0 2px;z-index:2;transform:skewX(-8deg)}'
  + '.mundo .vsact{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.mundo .vsact code{font-family:ui-monospace,monospace;font-size:11px;color:#FFD700}'
  + '.mundo .foot{font-size:11px;color:#6b5560;text-align:center;line-height:1.5;letter-spacing:.5px}';
  document.head.appendChild(s);
}

function rosterHTML() {
  var e = nivelActual(), nivel = e.nivel || 1, ab = function (z) { return nivel >= z.min; };
  var sel = (_sel && ab(by[_sel])) ? by[_sel] : null;
  var H = ['<div class="ttl"><b>SELECCIONA</b> TU DOMINIO</div>'];
  if (sel) H.push('<div class="splash"><div class="spp">' + sel.ic + '</div><div class="spi"><div class="spk">領域 · ' + sel.jjk + '</div><h2>' + sel.cap + '</h2></div></div>');
  H.push('<div class="roster">');
  Z.forEach(function (z) {
    var o = ab(z), tiene = S.badges.indexOf(z.id) >= 0;
    var hp = tiene ? 100 : (o ? Math.max(35, Math.min(85, Math.round((nivel / (z.min + 2)) * 100))) : 0);
    H.push('<button class="fg' + (o ? '' : ' lk') + '" data-dom="' + z.id + '" data-o="' + ((sel && sel.id === z.id) ? '1' : '0') + '">'
      + '<span class="pic">' + z.ic + '</span><span class="hp"><i style="width:' + hp + '%"></i></span><span class="fn">' + z.cap + '</span>'
      + (o ? '' : '<span class="nv">Nv' + z.min + '</span>') + (tiene ? '<span class="st">✦</span>' : '') + '</button>');
  });
  H.push('</div>');
  if (sel) {
    H.push('<div class="ttl">Técnicas de <b>' + sel.cap + '</b></div>');
    sel.sk.forEach(function (sk) { H.push('<button class="mv" data-cmd="' + _esc(sk[1]) + '"><b>' + sk[0] + '</b><code>' + _esc(sk[1]) + '</code><span class="go">▶</span></button>'); });
  }
  return H.join('');
}

function render() {
  if (!_capa) return;
  var e = nivelActual(), nivel = e.nivel || 1, prog = Math.round((e.progreso || 0) * 100);
  var brain = window._asagiTermuxListo ? '🧠' : '';
  var H = ['<div class="in">'];
  // HUD
  H.push('<div class="hud"><div class="por"></div><div class="who"><div class="nm"><b>ASAGI</b></div>'
    + '<div class="rk">' + _grado(nivel).toUpperCase() + (S.titulo ? ' <span class="ti">· ' + _esc(S.titulo) + '</span>' : '') + (brain ? ' ' + brain : '') + '</div></div>'
    + '<button class="x" data-act="cerrar">✕</button></div>');
  H.push('<div class="sm"><div class="lbl"><span>Súper · Nivel ' + nivel + (e.nombre ? ' · ' + e.nombre : '') + '</span><span>' + prog + '%</span></div><div class="bar"><i style="width:' + prog + '%"></i></div></div>');
  H.push('<div class="chips"><span class="chip"><span>🔥 racha <b>' + S.racha + '</b></span></span><span class="chip"><span>✦ esencia <b>' + S.esencia + '</b></span></span><span class="chip"><span>🎖️ insignias <b>' + S.badges.length + '/' + Z.length + '</b></span></span>'
    + (S.botin > 0 ? '<span class="chip"><span>🎁 cofre <b>+' + S.botin + '</b></span></span>' : (S.botin === -1 ? '<span class="chip"><span>sin esencia</span></span>' : '')) + '</div>');
  // tabs
  var tabs = [['roster','戦 Roster'], ['misiones','術 Misiones'], ['tienda','🏪 Tienda'], ['tecnicas','🌳 Técnicas'], ['apps','🧩 Apps']];
  H.push('<div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (_vista === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>');

  if (_vista === 'roster') { H.push(rosterHTML()); }
  else if (_vista === 'misiones') {
    var b = bossActual(), asHP = prog, boHP = S.bossHecho ? 0 : 100;
    H.push('<div class="ttl">Jefe de la <b>semana</b></div>');
    H.push('<div class="vsfull">'
      + '<div class="vsf"><span class="vk">' + _grado(nivel).toUpperCase() + '</span><span class="vp">🗡️</span><span class="vnm">ASAGI</span><div class="hpb"><i style="width:' + asHP + '%;background:linear-gradient(90deg,#DC143C,#FFD700)"></i></div></div>'
      + '<div class="vsmid">VS</div>'
      + '<div class="vsf r"><span class="vk">JEFE</span><span class="vp">' + b.ic + '</span><span class="vnm">' + b.name + '</span><div class="hpb"><i style="width:' + boHP + '%;background:linear-gradient(90deg,#7a0b20,#DC143C)"></i></div></div>'
      + '</div>');
    H.push('<div class="vsact">' + (S.bossHecho ? '<span class="btn" style="opacity:.6"><span>✓ Derrotado +50</span></span>' : '<button class="btn" data-cmd="' + _esc(b.cmd) + '"><span>⚔ Derrotar</span></button>') + '<code>' + _esc(b.cmd) + '</code></div>');
    H.push('<div class="ttl">Misiones del día</div>');
    MIS.forEach(function (m, i) { var ok = S.mis.indexOf(i) >= 0; H.push('<button class="mi' + (ok ? ' ok' : '') + '" data-cmd="' + _esc(m.cmd) + '"><span class="b">' + (ok ? '✓' : '') + '</span><span class="mt"><b>' + m.t + '</b><code>' + _esc(m.cmd) + '</code></span></button>'); });
  }
  else if (_vista === 'tienda') {
    H.push('<div class="ttl">Tienda · <b>✦ ' + S.esencia + '</b></div>');
    TIENDA.forEach(function (it) { var have = S.comprados.indexOf(it.id) >= 0, uso = (S.skin === it.id || S.titulo === it.texto);
      H.push('<div class="it"><b>' + it.nombre + '</b>' + (have ? '' : '<span class="cost">✦ ' + it.costo + '</span>') + '<button class="buy' + (have ? ' have' : '') + '" data-buy="' + it.id + '"><span>' + (have ? (uso ? '✓ en uso' : 'usar') : 'comprar') + '</span></button></div>'); });
  }
  else if (_vista === 'tecnicas') {
    H.push('<div class="ttl">Dominios conquistados</div><div class="tecs">');
    Z.forEach(function (z) { var on = S.badges.indexOf(z.id) >= 0; H.push('<span class="tec' + (on ? ' on' : '') + '"><span>' + z.ic + ' ' + z.cap + (on ? ' ✦' : '') + '</span></span>'); });
    H.push('</div><div class="ttl">Técnicas que le enseñaste</div><div class="tecs">');
    var hs = habilidades();
    H.push(hs.length ? hs.map(function (h) { return '<span class="tec on"><span>✦ ' + _esc(h.nombre || h) + '</span></span>'; }).join('') : '<span class="tec"><span>Aún ninguna · «aprende saludo: clima; mis pendientes»</span></span>');
    H.push('</div>');
  }
  else if (_vista === 'apps') {
    H.push('<div class="ttl">Apps del dispositivo</div><div class="apps">');
    APPS.forEach(function (a) { H.push('<button class="ap" data-cmd="' + _esc(a[2]) + '"><span class="i">' + a[1] + '</span><span class="n">' + a[0] + '</span></button>'); });
    H.push('</div>');
  }
  H.push('<div class="foot">Usa ASAGI y el mundo sube solo: cada comando entrena tu grado, gana esencia e insignias.</div></div>');
  _capa.innerHTML = H.join('');
  var por = _capa.querySelector('.por'); if (por) por.style.setProperty('--orb', SKINS[S.skin] || SKINS['']);
}

function _intro() {
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  if (!_capa) return;
  var d = document.createElement('div'); d.className = 'm-intro';
  d.innerHTML = '<div class="mi-k">呼</div><div class="mi-t">MUNDO ASAGI</div>';
  _capa.appendChild(d);
  setTimeout(function () { if (d.parentNode) d.remove(); }, 1200);
}

function abrir() {
  cargar(); _css();
  if (_capa) cerrar();
  _capa = document.createElement('div'); _capa.className = 'mundo'; document.body.appendChild(_capa);
  _abierto = true; _sel = null; _vista = 'roster'; render(); _intro();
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
