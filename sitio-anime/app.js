// AnimeVerse — carga rankings y noticias (JSON que ARIA genera). Vanilla JS, sin dependencias.
(function () {
  'use strict';
  var yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  async function json(url) { try { var r = await fetch(url, { cache: 'no-store' }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } }

  // Rankings de temporada
  json('rankings.json').then(function (data) {
    var cont = document.getElementById('rank'); if (!cont) return;
    var lista = (data && data.anime) || [];
    if (!lista.length) return;  // deja el placeholder
    cont.innerHTML = lista.slice(0, 10).map(function (a, i) {
      return '<a class="card" href="' + esc(a.url || '#') + '"><div class="cv">'
        + '<span class="n">' + (i + 1) + '</span>'
        + (a.score ? '<span class="score">★ ' + esc(a.score) + '</span>' : '') + '</div>'
        + '<div class="b"><h3>' + esc(a.titulo) + '</h3><span>' + esc(a.meta || '') + '</span></div></a>';
    }).join('');
    var top = document.getElementById('hero-top'); if (top && lista[0]) top.textContent = lista[0].titulo;
  });

  // Últimas noticias
  json('articulos.json').then(function (data) {
    var cont = document.getElementById('news'); if (!cont) return;
    var lista = (data && data.articulos) || [];
    if (!lista.length) return;
    cont.innerHTML = lista.slice(0, 9).map(function (p) {
      return '<a class="post" href="' + esc(p.url) + '"><div class="cv">'
        + (p.tag ? '<span class="tag">' + esc(p.tag) + '</span>' : '') + '</div>'
        + '<div class="b"><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.resumen || '') + '</p>'
        + '<time>' + esc(p.fecha || '') + '</time></div></a>';
    }).join('');
  });

  // Botón de KODAMA: enlázalo al juego cuando esté publicado (data-kodama)
  var kb = document.querySelector('[data-kodama]');
  if (kb) kb.addEventListener('click', function (e) {
    if (kb.getAttribute('href') === '#') { e.preventDefault(); alert('KODAMA llega pronto a AnimeVerse.'); }
  });
})();
