// AsagiLottie — reproductor de animaciones Lottie (After Effects) en ASAGI.
// Idea robada de lottie-web; integrado PEREZOSO: la librería (~168KB) solo se carga
// en RAM la primera vez que se reproduce algo (regla 4: celular con poca RAM).
// Respeta «reducir movimiento»: si está activo, muestra un solo frame quieto.
// Paleta/estética: las animaciones .json usan la paleta fija (carmesí/oro) del proyecto.
;(function () {
  'use strict';

  var RUTA_LIB = './assets/vendor/lottie.min.js';
  var cargando = null; // Promesa de carga única de la librería

  // PURO: normaliza las opciones del reproductor (probado en Node).
  function normaliza(opts, quieto) {
    opts = opts || {};
    var loop = opts.loop !== false;      // por defecto en bucle
    var auto = opts.autoplay !== false;  // por defecto arranca solo
    if (quieto) { loop = false; auto = false; } // reduce-motion: frame quieto
    return { renderer: 'svg', loop: loop, autoplay: auto };
  }

  function reduceMovimiento() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  // Carga la librería una sola vez (inyecta el <script> vendorizado, offline).
  function asegurarLib() {
    if (typeof window !== 'undefined' && window.lottie) return Promise.resolve(window.lottie);
    if (cargando) return cargando;
    cargando = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = RUTA_LIB; s.async = true;
      s.onload = function () { window.lottie ? res(window.lottie) : rej(new Error('lottie no definido')); };
      s.onerror = function () { cargando = null; rej(new Error('no se pudo cargar lottie')); };
      document.head.appendChild(s);
    });
    return cargando;
  }

  // Reproduce una animación. `origen` = objeto JSON ya cargado, o ruta a un .json.
  // Devuelve una Promesa con la instancia (para .stop()/.play()).
  function reproducir(contenedor, origen, opts) {
    if (!contenedor) return Promise.reject(new Error('falta contenedor'));
    var cfg = normaliza(opts, reduceMovimiento());
    return asegurarLib().then(function (lottie) {
      var base = { container: contenedor, renderer: cfg.renderer, loop: cfg.loop, autoplay: cfg.autoplay };
      if (typeof origen === 'string') base.path = origen; else base.animationData = origen;
      var inst = lottie.loadAnimation(base);
      if (reduceMovimiento()) { try { inst.goToAndStop(0, true); } catch (e) {} }
      return inst;
    });
  }

  function detener(inst) { try { inst && inst.destroy && inst.destroy(); } catch (e) {} }

  var API = { reproducir: reproducir, detener: detener, normaliza: normaliza, RUTA_LIB: RUTA_LIB };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AsagiLottie = API;
})();
