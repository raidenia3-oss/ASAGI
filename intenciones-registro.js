// Registro central de todas las intenciones de ASAGI.
// Este archivo va AL FINAL del build (después de todos los módulos) para que todos estén disponibles.
(function () {
  'use strict';

  if (!window.AsagiIntenciones) return;

  // Helper para registrar solo si el módulo existe
  function reg(nombre, parsear, ejecutar, prioridad, extra) {
    const mod = window['Asagi' + nombre];
    if (!mod || !mod[parsear]) return;
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : mod[parsear](t); },
      function (c, decir, estado, texto, extras) { return mod[ejecutar](c, decir, ...(extra || [])); },
      prioridad
    );
  }

  // ===== Prioridad ALTA (bloquean flujo normal) =====
  reg('Entrevista', 'parsear', 'ejecutar', 100);
  reg('Entrevista', 'responder', 'responder', 99); // durante entrevista activa

  reg('Traspaso', 'parsear', 'ejecutar', 90, [function(e) { return e.mensajes || []; }]);

  // ===== Prioridad MEDIA-ALTA (comandos explícitos) =====
  reg('Instintos', 'parsear', 'ejecutar', 80);
  reg('Agente', 'parsear', 'ejecutar', 75); // modo autónomo
  reg('GeminiGuia', 'parsear', 'abrir', 70); // "conecta gemini"
  reg('Conversacion', 'parsear', 'iniciar', 65); // "hablemos"
  // (SinCerebro NO va aquí: su responder() quiere el TEXTO y devuelve una promesa que nadie mostraba, así que
  //  «hola», «gracias», «cuéntame un chiste», «traduce…» se quedaban sin respuesta. Lo cotidiano y la ayuda los
  //  atiende app.js antes; lo demás pasa por startBotStreaming, que usa el cerebro o, sin él, AsagiSinCerebro.)
  reg('Escudo', 'parsear', 'ejecutar', 55); // análisis de enlaces
  reg('Aprende', 'parsear', 'ejecutar', 50); // correcciones
  reg('Iniciativa', 'parsear', 'ejecutar', 50);
  reg('Animo', 'parsear', 'ejecutar', 49); // diario de ánimo («ánimo 7: …», «cómo ha estado mi ánimo»)
  reg('Recetas', 'parsear', 'ejecutar', 48, [function(m) { return m.nombres ? m.nombres() : []; }]);
  reg('Ojos', 'parsear', 'ejecutar', 45);
  reg('Tipeo', 'parsear', 'abrir', 40);
  reg('Editor', 'parsear', 'abrir', 40);
  reg('Creador', 'parsear', 'ejecutar', 40);
  reg('Launcher', 'ordenPc', 'ejecutarPc', 35);
  reg('Launcher', 'ordenMusa', 'ejecutarMusa', 35);
  reg('Vigia', 'parsear', 'ejecutar', 30);
  reg('Explorar', 'parsear', 'explorar', 28);
  reg('Precios', 'parsear', 'comparar', 25);
  reg('Compartir', 'parsear', 'recibir', 20);
  reg('YouTube', 'parsear', 'ejecutar', 20);
  reg('Redes', 'parsear', 'ejecutar', 20);
  reg('Chrome', 'parsear', 'ejecutar', 20);
  reg('Calculos', 'parsear', 'resolver', 15);
  reg('Habilidades', 'parsear', 'ejecutar', 15); // macros
  reg('Navegador', 'parsear', 'ejecutar', 10); // navegador propio

  // ===== Prioridad BAJA (fallback genérico) =====

  // ===== Observadores (se ejecutan siempre, prioridad muy baja) =====
  if (window.AsagiInstintos && window.AsagiInstintos.observar) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : { accion: 'observar', texto: t }; },
      function (c, decir) { if (c.accion === 'observar') { var d = window.AsagiInstintos.observar(c.texto); if (d) appendMessage('bot', d); } return undefined; },
      10
    );
  }
  if (window.AsagiRutinas && window.AsagiRutinas.observar) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : { accion: 'observar', texto: t }; },
      function (c, decir) { if (c.accion === 'observar') window.AsagiRutinas.observar(c.texto, decir); return undefined; },
      10
    );
  }
  if (window.AsagiNiveles && window.AsagiNiveles.registrar) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : { accion: 'nivel', texto: t }; },
      function (c, decir) { if (c.accion === 'nivel') window.AsagiNiveles.registrar('charla'); return undefined; },
      10
    );
  }

  // Enlace directo a ARIA ("dile a ARIA que...")
  if (window.AsagiEnlace && window.AsagiEnlace.esParaAria) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : window.AsagiEnlace.esParaAria(t); },
      function (c, decir) {
        if (c && window._asagiLanEnviar) { window._asagiLanEnviar(c); return true; }
        if (c && window._asagiEnlaceEnviar) { window._asagiEnlaceEnviar(c); return true; }
        return undefined;
      },
      95
    );
  }

  // "actualiza te" / "busca actualización"
  window.AsagiIntenciones.registrar(
    function (t, reesc) { return reesc ? null : /^\s*(actualiza(?:te)?|actualizar|busca actualizaci[oó]n|versi[oó]n)\s*$/i.test(t) ? { accion: 'actualizar' } : null; },
    function (c, decir) { if (c.accion === 'actualizar' && window._asagiActualizar) { window._asagiActualizar(true); return true; } return undefined; },
    5
  );

  // "enlace usb" / "enlace pc"
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      var n = t.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (/^(?:enlace usb|conecta(?:te)? por (?:usb|cable)|usa el (?:usb|cable)|enlace por cable)$/.test(n)) return { accion: 'enlace-usb' };
      if (/^(?:enlace pc|conecta(?:te)? (?:con|a) (?:la )?pc|conecta(?:te)? (?:con|a) aria)$/.test(n)) return { accion: 'enlace-pc' };
      return null;
    },
    function (c, decir) {
      if (c.accion === 'enlace-usb') {
        var C = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
        decir('🔌 Enlace por cable (sirve sin WiFi y de paso carga el celular):\n1. Conecta el cable USB a la PC con ARIA abierta.\n2. Activa «Anclaje USB» en la pantalla que te abro.\n3. Vuelve aquí: busco a ARIA sola.' + (C ? '' : '\n(Funciona en la app instalada.)'));
        if (C && C.accion) {
          setTimeout(() => { C.accion({ tipo: 'anclaje' }).catch(() => {}); }, 2500);
          var alVolver = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', alVolver); setTimeout(() => { if (window._asagiLanEstado) window._asagiLanEstado(); if (window._asagiLatido) window._asagiLatido(); }, 2500); };
          setTimeout(() => document.addEventListener('visibilitychange', alVolver), 4000);
        }
        return true;
      }
      if (c.accion === 'enlace-pc' && window._asagiLanEstado) { window._asagiLanEstado(); return true; }
      return undefined;
    },
    5
  );

  // "manos: ..." / "para" (accesibilidad)
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      if (/^\s*(para|detente|stop)\s*(manos)?\s*!?\s*$/i.test(t) && window._asagiManosActivo) return { accion: 'parar-manos' };
      var m = t.match(/^\s*(?:manos|hazlo t[uú]|usa el cel(?:ular)?)\s*[:,]\s*(.{3,})$/i);
      if (m && window._asagiManos) return { accion: 'manos', texto: m[1] };
      return null;
    },
    function (c, decir) {
      if (c.accion === 'parar-manos') { window._asagiManosParar = true; appendMessage('bot', '🖐 Me detengo.'); return true; }
      if (c.accion === 'manos') { window._asagiManos(c.texto); return true; }
      return undefined;
    },
    5
  );

  // "variantes: ..."
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      var m = t.match(/^\s*(?:variantes|opciones|candidatos|([2-4])\s+opciones)\s*[:,]\s*(.{4,})$/i);
      if (m && window._asagiVariantes) return { accion: 'variantes', texto: m[2], n: m[1] ? +m[1] : 3 };
      return null;
    },
    function (c, decir) { if (c.accion === 'variantes') { window._asagiVariantes(c.texto, c.n); return true; } return undefined; },
    5
  );

  // "qué agentes tengo activos"
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      if (/^\s*[¿]?\s*(qu[eé] (?:agentes|bots) (?:tengo |hay |est[aá]n )?(?:activos|trabajando|corriendo)|estado de (?:los )?(?:agentes|bots)|mis agentes)\s*\??\s*$/i.test(t) && window._asagiEstadoAgentes) return { accion: 'estado-agentes' };
      return null;
    },
    function (c, decir) { if (c.accion === 'estado-agentes') { window._asagiEstadoAgentes(); return true; } return undefined; },
    5
  );

  // "equipo: ..."
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      var m = t.match(/^\s*(?:equipo|enjambre|bots)\s*[:,]\s*(.{4,})$/i);
      if (m && window._asagiDesplegar) return { accion: 'equipo', texto: m[1] };
      return null;
    },
    function (c, decir) { if (c.accion === 'equipo') { decir('🤖 Despliego al equipo… (míralo en vivo en la Sala de control)'); window._asagiDesplegar(c.texto, { alChat: true }); return true; } return undefined; },
    5
  );

  // Herramientas del celular (wifi, bluetooth, termux, nix)
  if (window.AsagiHerr && window.AsagiHerr.parsear) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : window.AsagiHerr.parsear(t); },
      function (c, decir) { if (c) { window.AsagiHerr.ejecutar(c, decir); return true; } return undefined; },
      5
    );
  }

  // Consulta de nivel ("nivel", "mi nivel", etc.)
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      if (/^\s*(nivel|mi nivel|tu nivel|niveles|cu[aá]nto has aprendido|qu[eé] nivel tienes)\s*\??\s*$/i.test(t) && window.AsagiNiveles) return { accion: 'nivel' };
      return null;
    },
    function (c, decir) { if (c.accion === 'nivel' && window._asagiNivelTexto) { appendMessage('bot', window._asagiNivelTexto()); return true; } return undefined; },
    5
  );

  // Bitácora de ARIA ("qué hizo aria", "bitácora de aria")
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      var n = t.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (/^(?:que (?:hizo|aprendio|estuvo haciendo)|bitacora de) aria(?: anoche| hoy| ayer)?$|^que hizo aria mientras no estaba$/.test(n)) return { accion: 'bitacora-aria' };
      return null;
    },
    function (c, decir) {
      if (c.accion === 'bitacora-aria') {
        if (!window._asagiBitacoraAria) { decir('🌙 Aún no tengo la bitácora de ARIA.'); return true; }
        decir('🌙 Le pregunto a ARIA qué estuvo haciendo…');
        window._asagiBitacoraAria(true).then(function (b) {
          decir(b && b.paq ? window._asagiBitacoraTexto(b.paq, '🌙 ARIA') + (b.fresco ? '' : '\n(Esto es lo último que me guardó; ahora no la alcanzo por el enlace.)')
            : '🌙 ARIA no me dejó nada nuevo (o no está enlazada). En la PC ábrela y di «enlace pc».');
        }).catch(function (e) { decir('🌙 No pude hablar con ARIA (' + ((e && e.message) || e) + ').'); });
        return true;
      }
      return undefined;
    },
    20
  );

  // "resume este enlace" / copia en portapapeles
  if (window.AsagiCompartir) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) {
        if (reesc) return null;
        var c = window.AsagiCompartir.parsear(t);
        if (c) return { accion: 'compartir', url: c.url };
        if (window.AsagiCompartir.parsearCopia && window.AsagiCompartir.parsearCopia(t)) return { accion: 'compartir-copia' };
        return null;
      },
      function (c, decir) {
        if (c.accion === 'compartir') { window.AsagiCompartir.recibir(c.url, '', decir); return true; }
        if (c.accion === 'compartir-copia') { window.AsagiCompartir.revisarCopia(decir); return true; }
        return undefined;
      },
      20
    );
  }

  // Editor de video -> delega a ARIA
  window.AsagiIntenciones.registrar(
    function (t, reesc) {
      if (reesc) return null;
      if (/^(?:editor de videos?|edita(?:r)? (?:un |mi |este |el )?video|quiero editar un video)$/i.test(t.trim().replace(/[.!]+$/, ''))) return { accion: 'editor-video' };
      return null;
    },
    function (c, decir) { if (c.accion === 'editor-video') { decir('🎬 Los videos los edita ARIA en tu PC (así no gasto la RAM del celular). En ARIA di: «edita el último video: recorta de 0:05 a 0:20, vertical, estilo noir, texto \"HOLA\"». Para fotos: «editor».'); return true; } return undefined; },
    5
  );

  // Google: «conecta google», «estado google», «verificar google», «limpiar google»
  if (window.AsagiGoogle) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : window.AsagiGoogle.parsear(t); },
      function (c, decir) {
        if (c.accion === 'conectar') { window.AsagiGoogle.conectar(c.servicio, decir); return true; }
        if (c.accion === 'estado') { window.AsagiGoogle.estado(decir); return true; }
        if (c.accion === 'verificar') { window.AsagiGoogle.verificar(decir); return true; }
        if (c.accion === 'limpiar') { decir('🧹 Sesión de Google borrada (local).'); return true; }
        return undefined;
      },
      30
    );
  }

  // OSINT: «email: x@y.com», «ip: 1.2.3.4», «usuario: nombre»
  if (window.asagiOsint) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) {
        if (reesc) return null;
        var n = t.trim().toLowerCase();
        var m = n.match(/^\s*(?:email|correo)\s*[:]\s*(\S+@\S+)\s*$/i);
        if (m) return { accion: 'osint-email', valor: m[1] };
        m = n.match(/^\s*ip\s*[:]\s*([\d.]+)\s*$/i);
        if (m && m[1] !== '127.0.0.1' && m[1] !== 'localhost') return { accion: 'osint-ip', valor: m[1] };
        m = n.match(/^\s*(?:usuario|user|username)\s*[:]\s*(\S+)\s*$/i);
        if (m) return { accion: 'osint-user', valor: m[1] };
        return null;
      },
      function (c, decir) {
        if (c.accion === 'osint-email') { decir(JSON.stringify(window.asagiOsint.email(c.valor))); return true; }
        if (c.accion === 'osint-ip') { window.asagiOsint.ip(c.valor).then(function(r){ decir(JSON.stringify(r)); }); return true; }
        if (c.accion === 'osint-user') { decir(JSON.stringify(window.asagiOsint.username(c.valor))); return true; }
        return undefined;
      },
      25
    );
  }

  // RollerCoin: «rollercoin», «cómo va rollercoin», «mi poder en rollercoin», «conecta rollercoin»
  if (window.AsagiRollerCoin) {
    window.AsagiIntenciones.registrar(
      function (t, reesc) { return reesc ? null : window.AsagiRollerCoin.parsear(t); },
      function (c, decir) {
        if (c.accion === 'tablero') { window.AsagiRollerCoin.ejecutar(c, decir).catch((e) => decir('🪙 No pude: ' + ((e && e.message) || e))); return true; }
        if (c.accion === 'estado') { window.AsagiRollerCoin.ejecutar(c, decir).catch((e) => decir('🪙 No pude: ' + ((e && e.message) || e))); return true; }
        if (c.accion === 'conectar') { window.AsagiRollerCoin.ejecutar(c, decir).catch((e) => decir('🪙 No pude: ' + ((e && e.message) || e))); return true; }
        return undefined;
      },
      20
    );
  }

})();