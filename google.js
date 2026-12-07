// Google login para ASAGI: abre la página de Google en el navegador del celular/PC y detecta si hace falta iniciar sesión.
// ASAGI no guarda contraseñas: el usuario entra una vez y la sesión queda en el navegador.
// Se comunica con ARIA (vía LAN) para sincronizar la sesión de Google de la PC.
(function () {
'use strict';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

var SITIOS_GOOGLE = {
  cuenta: 'https://myaccount.google.com/',
  gmail: 'https://mail.google.com/',
  drive: 'https://drive.google.com/',
  youtube: 'https://www.youtube.com/',
  rollercoin: 'https://rollercoin.com/'
};

// Detecta si la página actual pide login de Google. PURO.
function pideLoginGoogle(textos) {
  var j = norm((textos || []).slice(0, 40).join(' | '));
  return /(iniciar sesion|sign in|log in|login|ingresa a tu cuenta|accounts\.google\.com)/.test(j)
    && !/(cerrar sesion|sign out|log out)/.test(j);
}

// Detecta si ya hay sesión activa de Google. PURO.
function tieneSesionGoogle(textos) {
  var j = norm((textos || []).slice(0, 40).join(' | '));
  return /(mi cuenta|my account|gmail|drive|youtube|cerrar sesion|sign out)/.test(j)
    && !/(iniciar sesion|sign in|log in)/.test(j);
}

// Parsear comando de Google login. PURO.
function parsear(t) {
  var n = norm(t);
  if (/^(?:conecta google|conectar google|login google|google login|inicia sesion google|inicia sesi[oó]n google)$/.test(n))
    return { accion: 'conectar', servicio: 'cuenta' };
  if (/^(?:conecta gmail|login gmail|gmail google)$/.test(n))
    return { accion: 'conectar', servicio: 'gmail' };
  if (/^(?:conecta drive|login drive|drive google)$/.test(n))
    return { accion: 'conectar', servicio: 'drive' };
  if (/^(?:conecta youtube|login youtube|youtube google)$/.test(n))
    return { accion: 'conectar', servicio: 'youtube' };
  if (/^(?:google|estado google|google conectado|mi cuenta google|sesion google)$/.test(n))
    return { accion: 'estado' };
  if (/^(?:verificar google|google servicios|servicios google)$/.test(n))
    return { accion: 'verificar' };
  if (/^(?:limpiar google|reset google|reiniciar google)$/.test(n))
    return { accion: 'limpiar' };
  return null;
}

// Abrir Google login en el navegador. Usa el módulo chrome.js si está disponible.
async function conectar(servicio, decir) {
  servicio = servicio || 'cuenta';
  var url = SITIOS_GOOGLE[servicio] || SITIOS_GOOGLE.cuenta;
  var C = window.AsagiChrome;
  if (C && C.abrir) {
    decir('🌐 Abro Google para que inicies sesión. Cuando termines, cierra la ventana y avísame.');
    await C.abrir(url);
    return 'Abierto. Inicia sesión y cierra la ventana cuando termines.';
  }
  // Fallback: abrir en navegador del sistema
  window.open(url, '_blank');
  return 'Abierto en el navegador. Inicia sesión y vuelve a ASAGI.';
}

// Verificar estado de Google (a través de ARIA vía LAN o lectura local).
async function estado(decir) {
  var C = window.AsagiChrome;
  if (C && C.leer) {
    var r = await C.leer(SITIOS_GOOGLE.cuenta, { bajadas: 0 });
    if (!r.ok) return 'No pude verificar: ' + (r.error || '');
    if (pideLoginGoogle(r.textos)) return '❌ No hay sesión de Google. Di «conecta google» para iniciar.';
    if (tieneSesionGoogle(r.textos)) return '✅ Cuenta Google conectada.';
    return '⚠️ No pude determinar el estado. Intenta «conecta google».';
  }
  return '⚠️ Verificación no disponible en este dispositivo.';
}

// Verificar todos los servicios.
async function verificar(decir) {
  var resultados = [];
  for (var svc in SITIOS_GOOGLE) {
    var r = await estado();
    resultados.push(svc + ': ' + r);
  }
  return resultados.join('\n');
}

window.AsagiGoogle = {
  parsear: parsear,
  conectar: conectar,
  estado: estado,
  verificar: verificar,
  pideLoginGoogle: pideLoginGoogle,
  tieneSesionGoogle: tieneSesionGoogle,
  SITIOS: SITIOS_GOOGLE
};
})();
