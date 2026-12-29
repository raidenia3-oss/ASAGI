// ASAGI - Feed de IA: un muro vivo donde ASAGI "publica" sola a lo largo del día (saludo,
// una idea, un cierre de noche), para que la app se sienta viva aunque no la abras seguido
// (enganche estilo Sparky/NariYume). TODO sale del propio celular, sin red y determinista:
// el mismo día salen los mismos posts. Tono de equipo, con carácter, nunca meloso.
;(function () {
  'use strict';
  var CLAVE = 'asagi-feed', TOPE = 30;

  // Franjas del día (hora local) y su categoría. Un post por franja cumplida.
  var SLOTS = [
    { h: 7, cat: 'saludo' },
    { h: 14, cat: 'idea' },
    { h: 21, cat: 'noche' },
  ];
  var POOLS = {
    saludo: [
      'Buen día. Dejé el núcleo caliente; cuando quieras, seguimos.',
      'Arriba. Hoy es buen día para avanzar algo pequeño.',
      'Despierto antes que tú otra vez. ¿Por dónde empezamos?',
    ],
    idea: [
      'Idea del día: lo que no anotas, se escapa. Tírame una y la guardo.',
      'Dato: avanzar 10 minutos hoy vale más que una hora "mañana".',
      'Si algo te da vueltas, dímelo y lo parto en pasos.',
    ],
    noche: [
      'Cierro el día. Lo que dejamos a medias queda guardado.',
      'Buen cierre. Mañana seguimos donde quedamos.',
      'Noche. Descansa; el núcleo se queda de guardia.',
    ],
  };

  // Día LOCAL (coincide con getHours local; el feed es sobre el día que vive Daniel).
  function _dia(ms) { var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function _fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { var t = (seed + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  // Texto determinista de un post por categoría y día (como kodama.cartaDiaria).
  function postDe(cat, dia, ctx) {
    var pool = POOLS[cat] || POOLS.saludo;
    var i = Math.floor(rnd(_fnv(dia + ':' + cat)) * pool.length) % pool.length;
    var txt = pool[i];
    if (cat === 'noche' && ctx && ctx.racha >= 2) txt = 'Van ' + ctx.racha + ' días seguidos. ' + txt;
    return txt;
  }

  function vacio() { return { posts: [] }; }

  // Agrega los posts de las franjas YA cumplidas hoy que aún no estén. Determinista e idempotente.
  function construir(estado, ahora, ctx, permite) {
    var e = estado && estado.posts ? estado : vacio();
    var dia = _dia(ahora), hora = new Date(ahora).getHours();
    var nuevos = [];
    SLOTS.forEach(function (s) {
      if (hora < s.h) return;
      if (permite && !permite(s.cat)) return;   // señal de utilidad: no publicar lo que no sirve
      var id = dia + ':' + s.cat;
      if (e.posts.some(function (p) { return p.id === id; })) return;
      var post = { id: id, ts: ahora, cat: s.cat, texto: postDe(s.cat, dia, ctx) };
      e.posts.push(post); nuevos.push(post);
    });
    if (e.posts.length > TOPE) e.posts = e.posts.slice(e.posts.length - TOPE);
    return { estado: e, nuevos: nuevos };
  }

  // --- persistencia + UI (solo en el navegador) ---
  function _leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || vacio(); } catch (e) { return vacio(); } }
  function _guardar(e) { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (x) {} }
  function _ctx() {
    var ctx = {};
    try { ctx.racha = (JSON.parse(localStorage.getItem('asagi-kodama') || '{}').diaria || {}).racha || 0; } catch (e) {}
    return ctx;
  }

  function refrescar(ahora) {
    var permite = null;
    try {
      var U = window.AsagiUtilidad;
      if (U) {
        var est = JSON.parse(localStorage.getItem('asagi-utilidad') || 'null') || U.vacio();
        permite = function (cat) { return U.deberiaMostrar(est, cat); };
      }
    } catch (x) {}
    var r = construir(_leer(), ahora || Date.now(), _ctx(), permite);
    _guardar(r.estado);
    return r;
  }

  function abrir() {
    if (typeof document === 'undefined') return;
    refrescar();
    var prev = document.getElementById('feed-panel'); if (prev) prev.remove();
    var posts = _leer().posts.slice().reverse();
    var filas = posts.length ? posts.map(function (p) {
      var hora = new Date(p.ts).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true });
      return '<li data-cat="' + (p.cat || '') + '"><span class="fd-h">' + hora + '</span><span class="fd-t">' + _esc(p.texto) + '</span>' +
        '<span class="fd-votar"><button class="fd-up" aria-label="Útil">👍</button><button class="fd-down" aria-label="No sirve">👎</button></span></li>';
    }).join('') : '<li class="fd-vacio">Aún no hay publicaciones de hoy.</li>';
    var ov = document.createElement('div');
    ov.id = 'feed-panel'; ov.className = 'feed-ov';
    ov.innerHTML = '<div class="feed-caja" role="dialog" aria-label="Muro de ASAGI">' +
      '<header><b>Muro de ASAGI</b><button class="fd-x" aria-label="Cerrar">✕</button></header>' +
      '<ul class="fd-lista">' + filas + '</ul></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.classList.contains('fd-x')) { ov.remove(); return; }
      var up = e.target.classList.contains('fd-up'), down = e.target.classList.contains('fd-down');
      if (up || down) {
        var li = e.target.closest('li'); var cat = li && li.getAttribute('data-cat');
        try {
          var U = window.AsagiUtilidad;
          if (U && cat) {
            var est = JSON.parse(localStorage.getItem('asagi-utilidad') || 'null') || U.vacio();
            localStorage.setItem('asagi-utilidad', JSON.stringify(U.registrar(est, cat, up)));
          }
        } catch (x) {}
        if (li) { li.querySelector('.fd-votar').textContent = up ? '¡gracias!' : 'ok, menos de esto'; }
      }
    });
  }

  function _esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var API = { SLOTS: SLOTS, vacio: vacio, postDe: postDe, construir: construir, refrescar: refrescar, abrir: abrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') { window.AsagiFeed = API; window._asagiFeed = abrir; }
})();
