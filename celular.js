;(function () {
// ASAGI - Acceso a TODO el celular vía Termux:API (sin dependencias nuevas). Lee/actúa sobre el
// teléfono con comandos termux-* : batería, ubicación, contactos, mensajes, llamadas, cámara,
// linterna, vibrar, volumen, brillo, WiFi, portapapeles, sensores, hablar, notificar.
// Lo que SALE del teléfono (llamar, enviar SMS) pide confirmación («confirmo») — regla 9.
// Catálogo + sugerir son PUROS y testeables; ejecutar usa el puente de Termux (AsagiControl).
'use strict';

function _norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]/g, '').replace(/\s+/g, ' ').trim(); }

// cap: {id, que, cmd, k:[claves], sens?:true, arg?:'tel'|'texto'}. {x} en cmd = el argumento.
var CAP = [
  { id:'bateria', que:'Nivel de batería', cmd:'termux-battery-status', k:['bateria','pila','carga','cuanta bateria','cuanto tengo de bateria'] },
  { id:'ubicacion', que:'Dónde estás (GPS)', cmd:'termux-location', k:['donde estoy','mi ubicacion','ubicacion','gps','donde estamos'] },
  { id:'contactos', que:'Tus contactos', cmd:'termux-contact-list', k:['mis contactos','contactos','mi agenda','lista de contactos'] },
  { id:'leer_sms', que:'Leer mensajes recientes', cmd:'termux-sms-list -l 10', k:['mis mensajes','lee mis mensajes','mensajes recientes','ultimos sms','que mensajes tengo'] },
  { id:'llamadas', que:'Llamadas recientes', cmd:'termux-call-log -l 10', k:['llamadas recientes','registro de llamadas','quien me llamo','ultimas llamadas'] },
  { id:'equipo', que:'Info del equipo', cmd:'termux-telephony-deviceinfo', k:['info del equipo','datos del telefono','operador','mi linea'] },
  { id:'wifi', que:'A qué WiFi estás', cmd:'termux-wifi-connectioninfo', k:['a que wifi estoy','info wifi','mi wifi','red wifi'] },
  { id:'clip', que:'Qué copiaste', cmd:'termux-clipboard-get', k:['que copie','portapapeles','clipboard','que hay copiado'] },
  { id:'foto', que:'Tomar una foto', cmd:'termux-camera-photo -c 0 ~/asagi-foto.jpg && echo guardada en ~/asagi-foto.jpg', k:['toma una foto','sacame una foto','una foto','fotito'] },
  { id:'linterna_on', que:'Encender linterna', cmd:'termux-torch on', k:['enciende la linterna','prende la linterna','linterna'] },
  { id:'linterna_off', que:'Apagar linterna', cmd:'termux-torch off', k:['apaga la linterna','apagar linterna'] },
  { id:'vibrar', que:'Vibrar', cmd:'termux-vibrate -d 500', k:['vibra','vibrar','haz vibrar'] },
  { id:'subir_vol', que:'Subir volumen', cmd:'termux-volume music 14', k:['sube el volumen','mas volumen','sube volumen'] },
  { id:'bajar_vol', que:'Bajar volumen', cmd:'termux-volume music 5', k:['baja el volumen','menos volumen','baja volumen'] },
  { id:'brillo', que:'Subir brillo', cmd:'termux-brightness 220', k:['sube el brillo','mas brillo','brillo al maximo'] },
  { id:'luz', que:'Sensor de luz', cmd:'termux-sensor -s light -n 1', k:['sensor de luz','cuanta luz hay','sensor'] },
  { id:'hablar', que:'Decir algo en voz alta', cmd:'termux-tts-speak "{x}"', k:['di en voz alta','habla y di','lee en voz alta'], arg:'texto' },
  { id:'notif', que:'Mandarte una notificación', cmd:'termux-notification -t ASAGI -c "{x}"', k:['notificame','mandame una notificacion','recuerdamelo en notificacion'], arg:'texto' },
  { id:'llamar', que:'Llamar a un número', cmd:'termux-telephony-call {x}', k:['llama a','llamar a','marca a'], arg:'tel', sens:true },
  { id:'enviar_sms', que:'Enviar un SMS', cmd:'termux-sms-send -n {x}', k:['mandale un sms a','envia un sms a','manda mensaje a'], arg:'tel', sens:true }
];

// PURO: mejor capacidad para un texto en palabras, o null.
function sugerir(texto) {
  var t = _norm(texto), mejor = null, max = 0;
  CAP.forEach(function (c) {
    var p = 0;
    c.k.forEach(function (kw) { var k = _norm(kw); if (t.indexOf(k) >= 0) p += (k.indexOf(' ') >= 0 ? 3 : 1) + k.length * 0.02; });
    if (p > max) { max = p; mejor = c; }
  });
  return max > 0 ? mejor : null;
}

// PURO: saca el argumento (número de teléfono o texto) del mensaje según la capacidad.
function argDe(texto, cap) {
  if (!cap || !cap.arg) return '';
  if (cap.arg === 'tel') { var m = String(texto).match(/(\+?\d[\d\s]{5,})/); return m ? m[1].replace(/\s+/g, '') : ''; }
  var t = String(texto); var i = t.search(/[:：]/); if (i >= 0) return t.slice(i + 1).trim();
  var mm = _norm(texto).match(/(?:di|habla y di|lee en voz alta|notificame|recuerdamelo)\s+(.*)$/);
  return mm ? mm[1].trim() : '';
}

function ayuda() {
  var L = ['📱 Lo que puedo hacer en tu celular (dímelo en palabras):', ''];
  CAP.forEach(function (c) { L.push('• ' + c.que + (c.sens ? '  (pide confirmación)' : '')); });
  L.push('', 'Si algo dice que falta «termux-api», escribe «activa el acceso a mi celular».');
  return L.join('\n');
}

// ---- Ejecución (impura: usa el puente de Termux) ----
function _ctrl() { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl; } catch (e) { return null; } }
var _pend = null;   // { cmd, desc }

function pendiente() { return _pend; }

// PREDICADO SÍNCRONO: ¿este mensaje es para el celular? (para decidir sin await en el handler).
function puede(texto) {
  var n = _norm(texto);
  if (/^(activa( el)?|instala( el)?) acceso|^acceso al celular|^que puedes hacer en (mi )?celular|^que puedes hacer con mi telefono/.test(n)) return true;
  if (_pend && /^(confirmo|si,? *(hazlo|dale|env[ií]alo|llama)|dale|hazlo|no|cancela|mejor no|olvidalo)$/.test(n)) return true;
  return !!sugerir(texto);
}

async function _correr(cmd) {
  var AC = _ctrl();
  if (!AC || !AC.termuxRun) return { error: 'sin-puente' };
  try { return await AC.termuxRun({ cmd: cmd, timeoutMs: 60000 }); } catch (e) { return { error: String(e) }; }
}

function _muestra(cap, r, di) {
  if (!r || r.error === 'sin-puente') { di('No tengo el puente con Termux en esta versión. Instala el último APK.'); return; }
  var out = ((r.stdout || '') + (r.stderr || '')).trim();
  if (/not found|no se encontr|command not found/i.test(out) || (r.exitCode && !out)) {
    di('Me falta el acceso al celular (termux-api). Escribe «activa el acceso a mi celular» una vez.'); return;
  }
  di('📱 ' + cap.que + ':\n' + (out ? out.slice(0, 1200) : 'Hecho.'));
}

// Intenta atender un pedido sobre el celular. -> true si lo tomó. di = función para responder.
async function intentar(texto, di) {
  if (/^activa( el)? acceso( a)?( mi)? celular$|^instala (el )?acceso al celular$/i.test(_norm(texto))) {
    di('Instalando el acceso al celular (termux-api)…');
    var r = await _correr('pkg install -y termux-api 2>&1 | tail -2');
    di('Listo el paquete. Para que funcione del todo, instala también la app «Termux:API» desde F-Droid (una sola vez). Luego ya puedo usar batería, ubicación, mensajes, cámara, etc.');
    return true;
  }
  if (/^(que puedes hacer en (mi )?celular|acceso al celular|que puedes hacer con mi telefono)$/i.test(_norm(texto))) { di(ayuda()); return true; }

  var cap = sugerir(texto);
  if (!cap) return false;
  var cmd = cap.cmd, arg = argDe(texto, cap);
  if (cap.arg && !arg) { di('Dime el ' + (cap.arg === 'tel' ? 'número' : 'texto') + '. Ej.: «' + cap.k[0] + (cap.arg === 'tel' ? ' 999888777»' : ': hola»')); return true; }
  if (cap.id === 'enviar_sms') cmd = 'termux-sms-send -n ' + arg + ' "' + (argDe(texto, { arg: 'texto', k: ['manda mensaje a', 'mandale un sms a', 'envia un sms a'] }) || 'Hola') + '"';
  else if (cap.arg) cmd = cmd.replace('{x}', arg);

  if (cap.sens) { _pend = { cmd: cmd, desc: cap.que + (arg ? ' (' + arg + ')' : '') }; di('⚠ Voy a ' + cap.que.toLowerCase() + (arg ? ' a ' + arg : '') + '. ¿Seguro? Responde «confirmo» para hacerlo.'); return true; }

  var r = await _correr(cmd); _muestra(cap, r, di); return true;
}

// Si hay algo pendiente y el usuario confirma, lo ejecuta. -> true si tomó el turno.
async function confirmar(texto, di) {
  if (!_pend) return false;
  if (/^(confirmo|si,? *(hazlo|dale|env[ií]alo|llama)|dale|hazlo)$/i.test(_norm(texto))) {
    var p = _pend; _pend = null;
    di('Haciendo: ' + p.desc + '…');
    var r = await _correr(p.cmd + ' 2>&1');
    var out = ((r && (r.stdout || '') + (r && r.stderr || '')) || '').trim();
    di('✅ ' + p.desc + (out ? '\n' + out.slice(0, 400) : ' — hecho.'));
    return true;
  }
  if (/^(no|cancela|mejor no|olvidalo)$/i.test(_norm(texto))) { _pend = null; di('Cancelado, no hice nada.'); return true; }
  return false;
}

var API = { CAP: CAP, sugerir: sugerir, argDe: argDe, ayuda: ayuda, puede: puede, intentar: intentar, confirmar: confirmar, pendiente: pendiente };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiCelular = API;

})();
