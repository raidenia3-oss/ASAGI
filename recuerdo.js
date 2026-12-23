// AsagiRecuerdo — "traer de vuelta" charlas viejas (idea robada de NariYume: la memoria
// a largo plazo que resurge recuerdos). ASAGI elige algo que hace tiempo no sale y lo
// recuerda contigo. La elección y el texto son PUROS; los datos vienen de AsagiMemoria.
;(function () {
  'use strict';

  function _n(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.]/g, '').trim(); }

  function parsear(t) {
    var n = _n(t);
    if (/^(?:que recuerdas de mi|recuerdame algo|te acuerdas de algo|traeme un recuerdo|que te conte|recuerdo)$/.test(n)) return { tipo: 'traer' };
    return null;
  }

  // PURO: "hace X" legible a partir de un ts (segundos) y ahora (ms).
  function hace(tsSeg, ahoraMs) {
    var d = Math.max(0, (ahoraMs - tsSeg * 1000) / 86400000);
    if (d < 1) return 'hoy mismo';
    if (d < 2) return 'ayer';
    if (d < 7) return 'hace ' + Math.round(d) + ' días';
    if (d < 14) return 'hace una semana';
    if (d < 60) return 'hace ' + Math.round(d / 7) + ' semanas';
    return 'hace ' + Math.round(d / 30) + ' meses';
  }

  // PURO: elige un recuerdo que valga "traer de vuelta": prioriza los más viejos y poco
  // usados (los que se están apagando), con algo de azar. rnd() opcional para pruebas.
  function elegir(nodos, ahoraMs, rnd) {
    if (!nodos || !nodos.length) return null;
    rnd = rnd || Math.random;
    var ahoraSeg = ahoraMs / 1000;
    // peso = antigüedad (días) / (1 + usos): lo viejo y poco tocado pesa más.
    var pesos = nodos.map(function (n) {
      var dias = Math.max(0.1, (ahoraSeg - (n.ts || ahoraSeg)) / 86400);
      return dias / (1 + (n.usos || 0));
    });
    var suma = pesos.reduce(function (a, b) { return a + b; }, 0);
    var r = rnd() * suma;
    for (var i = 0; i < nodos.length; i++) { r -= pesos[i]; if (r <= 0) return nodos[i]; }
    return nodos[nodos.length - 1];
  }

  // PURO: arma la frase en la voz de ASAGI.
  function frase(nodo, ahoraMs) {
    if (!nodo) return 'Todavía no tengo recuerdos guardados, Daniel. Cuéntame cosas y las guardo para traerlas de vuelta.';
    var cuando = hace(nodo.ts || (ahoraMs / 1000), ahoraMs);
    var tema = nodo.tema ? ' (' + nodo.tema + ')' : '';
    return '🌙 ¿Te acuerdas? ' + cuando.charAt(0).toUpperCase() + cuando.slice(1) + tema + ' quedó esto:\n«' + nodo.texto + '»\n¿Seguimos con eso o lo dejamos de recuerdo?';
  }

  function ejecutar(cmd, decir) {
    decir = decir || function () {};
    if (cmd.tipo !== 'traer') return;
    var M = (typeof window !== 'undefined') && window.AsagiMemoria;
    var nodos = (M && M.todos) ? M.todos() : [];
    decir(frase(elegir(nodos, Date.now()), Date.now()));
  }

  var API = { parsear: parsear, hace: hace, elegir: elegir, frase: frase, ejecutar: ejecutar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiRecuerdo = API;
})();
