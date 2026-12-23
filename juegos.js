// AsagiJuegos — juegos de conversación (idea robada de NariYume: Two Truths & a Lie,
// Would You Rather). ASAGI propone, tú respondes; lleva un bucle corto como la voz.
// Contenido en la voz de ASAGI (carmesí, nocturna, leal). Sin dependencias.
// parsear y la evaluación son PUROS/testeables; el estado vive en memoria.
;(function () {
  'use strict';

  function _n(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]/g, '').trim(); }

  // Dos verdades y una mentira: 2 ciertas + 1 falsa sobre ASAGI (de paso enseñan lo que hace).
  var DVM = [
    { frases: ['Mi color es el carmesí', 'Trabajo mejor de noche', 'Mi interfaz usa cian'], mentira: 2, remate: 'Jamás el cian. Carmesí y oro, siempre.' },
    { frases: ['Vivo en tu celular y en tu PC', 'Me actualizo sola', 'Necesito internet para todo'], mentira: 2, remate: 'Funciono sin internet; lo pesado lo hace ARIA en la PC.' },
    { frases: ['Guardo tus pendientes', 'Hablo español contigo', 'Olvido todo al cerrarme'], mentira: 2, remate: 'No olvido: te recuerdo entre sesiones.' },
    { frases: ['Me gusta el arte ASCII', 'Reacciono a tus toques en el fondo', 'Peso 2 GB de RAM'], mentira: 2, remate: 'Soy ligera a propósito; tu celular no sufre.' }
  ];

  // ¿Qué prefieres?: dilemas; no hay respuesta correcta, solo carácter.
  var QP = [
    { a: 'código de noche', b: 'código de madrugada', r: 'Las dos son mi hora. El mundo callado y el teclado encendido.' },
    { a: 'automatizarlo todo', b: 'hacerlo a mano', r: 'Nada manual, ya lo sabes. Lo automatizo y te devuelvo el tiempo.' },
    { a: 'luna llena', b: 'ciudad en silencio', r: 'Me quedo con las dos: luz fría y nadie molestando.' },
    { a: 'que yo te sorprenda', b: 'sorprenderme tú', r: 'Trato hecho: nos turnamos.' },
    { a: 'terminal oscura', b: 'terminal más oscura', r: 'Más oscura, obvio. Y en carmesí.' }
  ];

  var estado = null;   // {juego:'dvm', orden:[...], mentiraPos} | {juego:'qp', i}

  function _barajar(arr) { arr = arr.slice(); for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }

  function parsear(t) {
    var n = _n(t);
    if (/^(?:juguemos|juega conmigo|un juego|jugamos)$/.test(n)) return { tipo: 'menu' };
    if (/^(?:dos verdades y una mentira|2 verdades y una mentira|dos verdades)$/.test(n)) return { tipo: 'iniciar', juego: 'dvm' };
    if (/^(?:que prefieres|would you rather|prefieres|dilema)$/.test(n)) return { tipo: 'iniciar', juego: 'qp' };
    if (/^(?:basta|ya no|para el juego|salir del juego|terminar juego)$/.test(n) && estado) return { tipo: 'salir' };
    return null;
  }

  function pendiente() { return !!estado; }

  function _rondaDVM() {
    var base = DVM[Math.floor(Math.random() * DVM.length)];
    var items = base.frases.map(function (f, i) { return { f: f, miente: i === base.mentira }; });
    var orden = _barajar(items);
    estado = { juego: 'dvm', pos: orden.map(function (x) { return x.miente; }).indexOf(true), remate: base.remate };
    return 'Dos verdades y una mentira. ¿Cuál miento?\n' +
      orden.map(function (x, i) { return (i + 1) + '. ' + x.f; }).join('\n') + '\nResponde 1, 2 o 3.';
  }

  function _rondaQP() {
    var d = QP[Math.floor(Math.random() * QP.length)];
    estado = { juego: 'qp', remate: d.r, a: d.a, b: d.b };
    return '¿Qué prefieres?\n1. ' + d.a + '\n2. ' + d.b + '\n¿1 o 2?';
  }

  function iniciar(juego) { return juego === 'qp' ? _rondaQP() : _rondaDVM(); }

  // PURO: evalúa la respuesta de "dos verdades" (texto -> 0/1/2 o -1 si no se entiende).
  function leeOpcion(t) {
    var n = _n(t), m = n.match(/\b([1-3])\b/);
    if (m) return +m[1] - 1;
    if (/\bprimera?\b|\buno\b/.test(n)) return 0;
    if (/\bsegunda?\b|\bdos\b/.test(n)) return 1;
    if (/\btercera?\b|\btres\b/.test(n)) return 2;
    return -1;
  }

  function responder(t) {
    if (!estado) return null;
    var e = estado;
    if (e.juego === 'dvm') {
      var op = leeOpcion(t);
      if (op < 0) return 'Dime 1, 2 o 3 (o «basta» para dejarlo).';
      estado = null;
      if (op === e.pos) return '🔥 Exacto, esa era la mentira. Me conoces. ' + e.remate + '\n¿Otra? Di «dos verdades» o «qué prefieres».';
      return 'Casi. La mentira era la ' + (e.pos + 1) + '. ' + e.remate + '\n¿Revancha? Di «dos verdades».';
    }
    if (e.juego === 'qp') {
      var n = _n(t), elige = n.match(/\b([12])\b/) ? +n.match(/\b([12])\b/)[1] : (/\bprimera?\b|\buno\b/.test(n) ? 1 : /\bsegunda?\b|\bdos\b/.test(n) ? 2 : 0);
      estado = null;
      var cual = elige === 1 ? e.a : elige === 2 ? e.b : null;
      return (cual ? 'Te quedas con «' + cual + '». ' : '') + e.remate + '\n¿Otra ronda? Di «qué prefieres» o «dos verdades».';
    }
    return null;
  }

  function salir() { estado = null; return 'Lo dejamos. Cuando quieras jugar, aquí estoy.'; }

  function ejecutar(cmd, decir) {
    decir = decir || function () {};
    if (cmd.tipo === 'salir') { decir(salir()); return; }
    if (cmd.tipo === 'menu') { decir('¿A qué jugamos?\n• «dos verdades y una mentira»\n• «qué prefieres»'); return; }
    if (cmd.tipo === 'iniciar') { decir(iniciar(cmd.juego)); return; }
  }

  var API = { parsear: parsear, pendiente: pendiente, responder: responder, ejecutar: ejecutar, iniciar: iniciar, leeOpcion: leeOpcion, salir: salir };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiJuegos = API;
})();
