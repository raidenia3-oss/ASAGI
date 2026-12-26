;(function () {
// ASAGI - Voz + Sigilo. Asagi habla por TTS, pero con DISCRECION:
//   - Habla en voz alta solo si esta habilitada Y (el sigilo esta apagado O hay
//     audifonos conectados). Asi, con "sigilo" puesto, solo te habla al oido por
//     audifono y nunca suena para que otros escuchen.
//   - Sin audifonos y con sigilo -> se queda callada (responde solo por texto).
//
// La DECISION (debeHablar) es PURA y testeable. La reproduccion usa speechSynthesis
// del WebView (o un speak inyectado). La deteccion de audifonos entra como callback
// (en Android se puede leer via un plugin nativo; si no, se asume false con sigilo).

'use strict';

// Decide si Asagi debe hablar en voz alta. PURA.
//   habilitado: el usuario activo la voz.
//   sigilo:     modo discreto (no sonar si pueden oir otros).
//   audifonos:  hay audifonos conectados (audio privado).
function debeHablar({ habilitado = false, sigilo = false, audifonos = false } = {}) {
  if (!habilitado) return false;
  if (!sigilo) return true;            // sin sigilo: habla normal
  return !!audifonos;                  // con sigilo: solo si es privado (audifonos)
}

// Motivo legible de por que (no) habla. Puro.
function motivo(estado) {
  if (!estado.habilitado) return 'voz desactivada';
  if (estado.sigilo && !estado.audifonos) return 'sigilo: sin audifonos, respondo por texto';
  return estado.sigilo ? 'sigilo: hablo solo por audifono' : 'hablo en voz alta';
}

// Trocea un texto en frases para hablarlas encoladas (suena natural, sin cortes
// a media frase). Idea de TTS conversacional (Deepgram Flux): mantener el hilo
// cortando en límites de oración en vez de soltar todo de golpe. PURA.
function trocear(texto, max) {
  max = max || 180;
  var t = String(texto == null ? '' : texto).replace(/\s+/g, ' ').trim();
  if (!t) return [];
  var partes = t.split(/(?<=[.!?…;:])\s+/);
  var out = [], buf = '';
  function empuja(s) { s = s.trim(); if (s) out.push(s); }
  partes.forEach(function (p) {
    p = p.trim(); if (!p) return;
    if (!buf) buf = p;
    else if ((buf + ' ' + p).length <= max) buf += ' ' + p;
    else { empuja(buf); buf = p; }
    while (buf.length > max) {                 // una frase sola más larga que max: cortar por coma/espacio
      var corte = buf.lastIndexOf(',', max);
      if (corte < max * 0.5) corte = buf.lastIndexOf(' ', max);
      if (corte <= 0) corte = max;
      empuja(buf.slice(0, corte));
      buf = buf.slice(corte).trim();
    }
  });
  empuja(buf);
  return out;
}

// Elige una voz en español del sistema (cacheada). Impura.
var _vozCache;
function _vozEs() {
  try {
    if (_vozCache !== undefined) return _vozCache;
    var vs = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
    if (!vs.length) return null;               // aún no cargan; se reintenta luego
    _vozCache = vs.find(function (v) { return /^es/i.test(v.lang) && /google|monica|mónica|paulina|helena|female|mujer/i.test(v.name); }) ||
                vs.find(function (v) { return /^es/i.test(v.lang); }) || null;
    return _vozCache;
  } catch (e) { return null; }
}

// Corta la voz al instante (web + nativo). Impura. La usa el "barge-in" y app.js al enviar.
function detener() {
  try { if (typeof window !== 'undefined' && window._asagiAudioNube) { window._asagiAudioNube.pause(); window._asagiAudioNube = null; } } catch (e) {}
  try { if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  try { var N = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiHablar;
    if (N) (N.detener || N.parar || N.stop || function () {}).call(N); } catch (e) {}
  try { var T = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech; if (T && T.stop) T.stop(); } catch (e) {}
  if (typeof window !== 'undefined') window._asagiHablando = false;
}

// Barge-in estilo JARVIS: mientras ASAGI habla, tocar la pantalla o escribir la calla al instante.
function _armarInterrupcion() {
  if (typeof document === 'undefined') return;
  function quitar() {
    try { document.removeEventListener('pointerdown', stop, true); } catch (e) {}
    try { var inp = document.getElementById('message-input'); if (inp) inp.removeEventListener('focus', stop); } catch (e) {}
  }
  function stop() { detener(); quitar(); }
  setTimeout(function () {
    if (!window._asagiHablando) return;                 // ya terminó de hablar
    try { document.addEventListener('pointerdown', stop, true); } catch (e) {}
    try { var inp = document.getElementById('message-input'); if (inp) inp.addEventListener('focus', stop); } catch (e) {}
  }, 350);                                              // deja pasar el toque que mandó el mensaje
}

// Habla el texto si corresponde. Impura (usa el sintetizador).
//   opts: { habilitado, sigilo, audifonos, lang, rate, pitch, speak }
//   speak(texto,opts) opcional; si no, usa window.speechSynthesis.
// Lee la clave del Vercel AI Gateway que ya guarda brain-router (misma del cerebro).
function _claveGateway() {
  try {
    var st = JSON.parse(localStorage.getItem('asagi-state-v2') || '{}');
    var lineas = ((st.brain && st.brain.clavesExtra) || '').split('\n');
    for (var i = 0; i < lineas.length; i++) {
      var m = lineas[i].trim().match(/^vercel[\s:=]+(\S+)/i);
      if (m) return m[1];
    }
  } catch (e) {}
  return '';
}

function _vozNubeCfg() { try { return JSON.parse(localStorage.getItem('asagi-voz-nube') || '{}'); } catch (e) { return {}; } }

// Voz premium por el Gateway (ElevenLabs/Gemini), misma calidad que Rin/NariYume.
// Devuelve promesa: si falla (sin red, sin audio), se cae a la voz local.
function _hablarNube(texto, opts, key) {
  return new Promise(function (resolve, reject) {
    if (typeof fetch === 'undefined' || typeof Audio === 'undefined') return reject();
    var cfg = _vozNubeCfg();
    var modelo = opts.gatewayModel || cfg.model || 'elevenlabs/eleven-multilingual-v2';
    var voz = opts.gatewayVoice || cfg.voice || 'EXAVITQu4vr4xnSDxMaL'; // Bella: cercana (ASAGI)
    fetch('https://ai-gateway.vercel.sh/v1/audio/speech', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelo, input: texto, voice: voz, response_format: 'mp3' })
    }).then(function (r) {
      var ct = (r.headers.get('Content-Type') || '').toLowerCase();
      if (!r.ok || ct.indexOf('json') >= 0) return reject();
      return r.blob();
    }).then(function (b) {
      if (!b || !b.size) return reject();
      var a = new Audio(URL.createObjectURL(b));
      window._asagiAudioNube = a;
      window._asagiHablando = true;
      a.onended = function () { window._asagiHablando = false; try { URL.revokeObjectURL(a.src); } catch (e) {} resolve(); };
      a.onerror = function () { window._asagiHablando = false; reject(); };
      try { localStorage.setItem('asagi-voz-nube', JSON.stringify({ model: modelo, voice: voz })); } catch (e) {}
      a.play().then(undefined, function () { window._asagiHablando = false; reject(); });
    }).catch(function () { window._asagiHablando = false; reject(); });
  });
}

// Voz local: lector nativo de Android o speechSynthesis de la WebView. Devuelve true si habló.
function _hablarLocal(texto, opts) {
  var N = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiHablar;
  if (N) {
    window._asagiHablando = true;
    N.hablar({ texto: texto, velocidad: opts.rate || 1 }).then(function () { window._asagiHablando = false; }, function () { window._asagiHablando = false; });
    return true;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    const trozos = trocear(texto);
    const voz = _vozEs();
    window.speechSynthesis.cancel();
    window._asagiHablando = true;
    trozos.forEach(function (tr, i) {
      const u = new window.SpeechSynthesisUtterance(tr);
      u.lang = opts.lang || 'es-ES';
      if (voz) u.voice = voz;
      u.rate = opts.rate || 1;
      u.pitch = opts.pitch || 1;
      if (i === trozos.length - 1) u.onend = function () { window._asagiHablando = false; };
      window.speechSynthesis.speak(u);
    });
    if (!trozos.length) window._asagiHablando = false;
    return true;
  }
  return false;
}

function hablar(texto, opts = {}) {
  const estado = {
    habilitado: !!opts.habilitado,
    sigilo: !!opts.sigilo,
    audifonos: !!opts.audifonos,
  };
  if (!debeHablar(estado) || !texto) {
    return { hablado: false, motivo: motivo(estado) };
  }
  try {
    if (typeof opts.speak === 'function') {
      opts.speak(texto, opts);
    } else {
      // Escalera "nunca sin voz": nube premium -> nativo/speechSynthesis.
      var key = opts.gatewayKey || _claveGateway();
      if (key && !opts.soloLocal) {
        window._asagiHablando = true;                 // el avatar reacciona ya mientras llega el audio
        _hablarNube(texto, opts, key).catch(function () { _hablarLocal(texto, opts); });
      } else if (!_hablarLocal(texto, opts)) {
        return { hablado: false, motivo: 'sin sintetizador de voz' };
      }
    }
  } catch (e) {
    return { hablado: false, motivo: 'error de voz: ' + (e && e.message || e) };
  }
  _armarInterrupcion();                               // se puede interrumpir tocando o escribiendo
  return { hablado: true, motivo: motivo(estado) };
}

// Detecta audifonos. Usa un detector nativo si se inyecta; si no, intenta por
// enumerateDevices (limitado) y en ultimo caso devuelve false. Impura.
async function audifonosConectados(detectorNativo) {
  if (typeof detectorNativo === 'function') {
    try { return !!(await detectorNativo()); } catch (e) { return false; }
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices &&
        navigator.mediaDevices.enumerateDevices) {
      const devs = await navigator.mediaDevices.enumerateDevices();
      return devs.some((d) => d.kind === 'audiooutput' &&
        /head|ear|bluetooth|audif/i.test(d.label || ''));
    }
  } catch (e) { /* ignorar */ }
  return false;
}

const API = { debeHablar, motivo, hablar, trocear, detener, audifonosConectados };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiVoz = API;

})();
