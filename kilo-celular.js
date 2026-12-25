// AsagiKilo — comando «kilo: …» desde el celular. Daniel le deja una tarea a Kilo (su
// agente en VS Code de la PC) por el enlace cifrado; ARIA la recibe (tipo 'kilo') y la
// despacha con kilo_pc.py. Así Daniel manda tareas a Kilo él mismo, sin tocar la PC.
// Núcleo PURO (parseo testeable, sin DOM ni red). Nada manual: todo por el enlace.
;(function () {
  'use strict';

  // --- parseo: ¿es un comando para Kilo? Devuelve {accion:'tarea',prompt} | {accion:'ayuda'} | null. PURO. ---
  function parsear(text) {
    var s = String(text || '').trim();
    if (!s) return null;
    var n = s.toLowerCase();
    // «kilo» o «ayuda kilo» solo -> ayuda
    if (/^(?:kilo|ayuda kilo|qu[eé] es kilo)$/.test(n)) return { accion: 'ayuda' };
    // «kilo: <tarea>», «kilo, <tarea>», «pídele a kilo <tarea>», «manda/dile a kilo <tarea>», «tarea para kilo: <tarea>»
    var m = s.match(/^(?:kilo\s*[:,]\s*|p[ií]dele a kilo\s+(?:que\s+)?|(?:manda|mandale|m[aá]ndale|dile|encarga|encárgale|encargale)\s+a kilo\s+(?:que\s+)?|tarea para kilo\s*[:,]?\s*)(.{3,})$/i);
    if (m) return { accion: 'tarea', prompt: m[1].trim() };
    return null;
  }

  // --- envía la tarea a Kilo por el enlace (cli = window._asagiLan). Devuelve texto para mostrar. ---
  async function enviar(prompt, cli) {
    prompt = String(prompt || '').trim();
    if (!prompt) return 'Dime qué tarea quieres dejarle a Kilo. Ej: «kilo: arregla el login de la app».';
    if (!cli || typeof cli.enviar !== 'function') return '📵 No hay enlace con la PC ahora. Vincula ASAGI con ARIA (misma WiFi o «enlace usb») y lo mando de una.';
    var r = null;
    try { r = await cli.enviar({ t: 'kilo', prompt: prompt.slice(0, 4000) }); } catch (e) { r = null; }
    // cli.enviar devuelve {ok, resp}: resp es la respuesta de ARIA (kilo_pc.despachar, que encola la tarea primero)
    var resp = r && r.ok ? r.resp : null;
    if (resp && resp.ok) return '🧩 Listo: se lo dejé a Kilo en la PC.\n«' + _corto(prompt) + '»\nLo hace en VS Code y mueve la tarea a hechos al terminar.';
    if (resp && resp.ok === false) return '🧩 La tarea quedó en la cola de Kilo en la PC; la toma apenas VS Code esté activo.\n«' + _corto(prompt) + '»';
    if (r && r.ok) return '🧩 Mandé la tarea a la PC para Kilo.\n«' + _corto(prompt) + '»';
    return '📵 No pude contactar a ARIA para pasarle la tarea a Kilo. ¿La PC está encendida y en la misma WiFi (o «enlace usb»)? Lo reintento cuando vuelva el enlace.';
  }

  function ayuda() {
    return '🧩 Kilo es tu agente en VS Code (en la PC). Déjale tareas desde aquí así:\n'
      + '• «kilo: arregla el bug del login»\n'
      + '• «pídele a kilo que agregue pruebas a enlace.js»\n'
      + '• «mándale a kilo documentar el módulo kodama»\n'
      + 'Yo se lo paso a ARIA por el enlace y Kilo lo hace en la PC. (Lo público, pagos o borrar siempre te lo confirmo primero.)';
  }

  // convenience para app.js: parsea, ejecuta y habla por `decir`
  async function hacer(c, decir, cli) {
    if (c.accion === 'ayuda') { decir(ayuda()); return; }
    decir('🧩 Paso la tarea a Kilo en la PC…');
    decir(await enviar(c.prompt, cli));
  }

  function _corto(s) { s = String(s || ''); return s.length > 120 ? s.slice(0, 117) + '…' : s; }

  var API = { parsear: parsear, enviar: enviar, ayuda: ayuda, hacer: hacer };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiKilo = API;
})();
