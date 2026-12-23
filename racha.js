// AsagiRacha — álbum de racha + estadísticas (idea robada de NariYume: scrapbook de flores
// y pantalla de stats). ASAGI muestra tu racha como un jardín que crece. Sin dependencias.
// parsear y render son PUROS/testeables; los datos vienen de localStorage (los escribe persona).
;(function () {
  'use strict';

  function _n(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.]/g, '').trim(); }

  function parsear(t) {
    var n = _n(t);
    if (/^(?:mi racha|mis estadisticas|mis stats|stats|mi jardin|album de racha|cuantos dias llevo|mi progreso)$/.test(n)) return { tipo: 'ver' };
    return null;
  }

  // PURO: arma el jardín ASCII + el resumen. d = {racha, record, total}.
  function render(d) {
    d = d || {};
    var racha = Math.max(0, d.racha | 0), record = Math.max(0, d.record | 0), total = Math.max(0, d.total | 0);
    var flores = '';
    var tope = Math.min(racha, 30);
    for (var i = 0; i < tope; i++) flores += (i % 6 === 5 ? '❀\n' : '❀ ');
    flores = flores.trim();
    if (racha > 30) flores += '  +' + (racha - 30);
    if (!racha) flores = '· (aún sin racha; vuelve mañana y plantamos la primera)';
    var cab = racha > 0 ? '🌙 Tu jardín, Daniel — ' + racha + (racha === 1 ? ' día seguido' : ' días seguidos') : '🌙 Tu jardín, Daniel';
    return cab + '\n' + flores + '\n\n' +
      'Racha actual: ' + racha + '\n' +
      'Mejor racha: ' + record + '\n' +
      'Días conmigo: ' + total +
      (racha >= 7 ? '\nUna semana o más. Buen equipo.' : '');
  }

  function datosDe(ls) {
    ls = ls || (typeof localStorage !== 'undefined' ? localStorage : null);
    var g = function (k) { try { return +(ls && ls.getItem(k) || 0); } catch (e) { return 0; } };
    return { racha: g('asagi-racha'), record: g('asagi-racha-record'), total: g('asagi-dias-total') };
  }

  function ejecutar(cmd, decir) { decir = decir || function () {}; if (cmd.tipo === 'ver') decir(render(datosDe())); }

  var API = { parsear: parsear, render: render, datosDe: datosDe, ejecutar: ejecutar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiRacha = API;
})();
