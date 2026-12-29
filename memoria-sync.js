// AURA - Memoria compartida ASAGI<->ARIA (Capa 2). Núcleo de sincronización: cada lado tiene
// su copia y se fusionan por el enlace cifrado, SIN servidor. Determinista y con paridad total
// con aria/memoria_sync.py (misma fusión en celular y PC).
//
// Reglas:
//  - Cada entrada: { id, texto, ts, borrado }. La de mayor ts gana (última escritura).
//  - Borrar es una "tumba" (borrado:true) con su ts: así el borrado se PROPAGA al otro lado
//    (si solo quitáramos la entrada, el otro la reviviría al sincronizar).
//  - Olvido claro: entradas viejas se purgan por antigüedad; las tumbas viejas también.
;(function () {
  'use strict';
  var DIA = 86400000;

  function _mapa(items) {
    var m = {};
    (items || []).forEach(function (it) { if (it && it.id) m[it.id] = it; });
    return m;
  }

  // Fusiona dos listas por id quedándose con la de mayor ts (empate: la que ya estaba en A).
  function fusionar(a, b) {
    var m = _mapa(a);
    (b || []).forEach(function (it) {
      if (!it || !it.id) return;
      var prev = m[it.id];
      if (!prev || (it.ts || 0) > (prev.ts || 0)) m[it.id] = it;
    });
    return Object.keys(m).map(function (k) { return m[k]; })
      .sort(function (x, y) { return (x.ts || 0) - (y.ts || 0); });
  }

  // Entradas vivas (no borradas), para mostrar.
  function vivas(items) { return (items || []).filter(function (it) { return it && !it.borrado; }); }

  // Marca una entrada como borrada (tumba con ts actual) para que el borrado se propague.
  function borrar(items, id, ahora) {
    var out = (items || []).map(function (it) {
      return (it && it.id === id) ? { id: it.id, texto: '', ts: ahora || Date.now(), borrado: true } : it;
    });
    if (!out.some(function (it) { return it.id === id; })) out.push({ id: id, texto: '', ts: ahora || Date.now(), borrado: true });
    return out;
  }

  // Olvido: quita entradas vivas más viejas que `dias`, y tumbas más viejas que `diasTumba`
  // (las tumbas se guardan un tiempo para que el borrado alcance a sincronizar; luego se purgan).
  function olvidar(items, ahora, dias, diasTumba) {
    dias = dias == null ? 180 : dias;
    diasTumba = diasTumba == null ? 30 : diasTumba;
    return (items || []).filter(function (it) {
      if (!it || !it.id) return false;
      var edad = (ahora - (it.ts || 0)) / DIA;
      return it.borrado ? (edad <= diasTumba) : (edad <= dias);
    });
  }

  function upsert(items, entrada, ahora) {
    var e = { id: entrada.id, texto: String(entrada.texto || ''), ts: ahora || Date.now(), borrado: false };
    var out = (items || []).filter(function (it) { return it.id !== e.id; });
    out.push(e);
    return out;
  }

  var API = { fusionar: fusionar, vivas: vivas, borrar: borrar, olvidar: olvidar, upsert: upsert };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AuraMemoriaSync = API;
})();
