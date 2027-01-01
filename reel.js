// AURA - Fábrica de contenido: convierte un tema en un PLAN de reel (guion + tomas + voz + CTA)
// para AnimeVerse. Esto es la parte gratis y determinista; el render final lo hace Runway (video)
// + ElevenLabs (voz) con ese plan. Pensado para reels verticales cortos (~20-30 s).
;(function () {
  'use strict';

  function _norm(s) { return String(s || '').trim(); }

  // Arma el plan de un reel a partir de un tema y puntos (bullets) opcionales.
  function plan(tema, puntos) {
    tema = _norm(tema) || 'anime de la temporada';
    var ps = (puntos && puntos.length ? puntos : [
      'Por qué está dando que hablar',
      'El detalle que casi nadie nota',
      'Dónde engancha de verdad',
    ]).map(_norm).filter(Boolean).slice(0, 4);

    var gancho = '¿' + tema + '? Esto es lo que nadie te está contando.';
    var escenas = [{ texto: gancho, visual: 'plano de impacto del tema, texto grande encima, 2 s' }];
    ps.forEach(function (p, i) {
      escenas.push({ texto: p, visual: 'clip ' + (i + 1) + ': apoya "' + p + '", corte rápido, 4-5 s' });
    });
    var cta = 'Más en AnimeVerse — link en bio. Sígueme para la parte 2.';
    escenas.push({ texto: cta, visual: 'cierre con logo/handle, llamada a seguir, 2 s' });

    var voz = escenas.map(function (e) { return e.texto; });
    var hashtags = ['#anime', '#animeverse', '#otaku', '#anime' + tema.replace(/[^a-z0-9]/gi, '').slice(0, 12).toLowerCase()];

    return {
      titulo: tema,
      formato: 'vertical 9:16, ~' + (6 + ps.length * 5) + ' s',
      gancho: gancho,
      escenas: escenas,
      voz: voz,              // líneas para ElevenLabs
      prompts_video: escenas.map(function (e) { return e.visual; }),  // para Runway
      cta: cta,
      hashtags: hashtags,
    };
  }

  // Convierte un artículo del sitio (título + resumen) en plan de reel.
  function deArticulo(art) {
    art = art || {};
    var puntos = (art.puntos || (art.resumen ? [art.resumen] : []));
    return plan(art.titulo || art.tema || 'anime', puntos);
  }

  var API = { plan: plan, deArticulo: deArticulo };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AuraReel = API;
})();
