// AURA - Señal de utilidad de la proactividad (Capa 5). Que AURA sepa si lo que propone sola
// (feed, avisos, iniciativa) te sirvió: 👍/👎 por categoría, y que muestre MENOS lo que no sirve.
// Proactividad útil, no ruido. Lógica pura y determinista (el azar se inyecta para probar).
;(function () {
  'use strict';

  function vacio() { return { cats: {} }; }

  // Registra una señal: util=true (👍) o false (👎) para una categoría.
  function registrar(estado, categoria, util) {
    var e = estado && estado.cats ? estado : vacio();
    var c = e.cats[categoria] || { up: 0, down: 0 };
    if (util) c.up++; else c.down++;
    e.cats[categoria] = c;
    return e;
  }

  function stats(estado, categoria) {
    var c = (estado && estado.cats && estado.cats[categoria]) || { up: 0, down: 0 };
    var total = c.up + c.down;
    return { up: c.up, down: c.down, total: total, ratioUtil: total ? c.up / total : 1 };
  }

  // Peso de frecuencia [0.2..1]: 1 con pocos datos o buena señal; baja si el 👎 domina.
  // Con menos de 3 señales no castiga (no hay evidencia suficiente).
  function peso(estado, categoria) {
    var s = stats(estado, categoria);
    if (s.total < 3) return 1;
    // ratioUtil 1 -> 1 ; 0 -> 0.2 ; interpola en medio.
    var p = 0.2 + 0.8 * s.ratioUtil;
    return Math.max(0.2, Math.min(1, p));
  }

  // ¿Mostrar algo de esta categoría ahora? r es un azar [0,1) inyectado (para probar).
  function deberiaMostrar(estado, categoria, r) {
    return (typeof r === 'number' ? r : Math.random()) < peso(estado, categoria);
  }

  var API = { vacio: vacio, registrar: registrar, stats: stats, peso: peso, deberiaMostrar: deberiaMostrar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiUtilidad = API;
})();
