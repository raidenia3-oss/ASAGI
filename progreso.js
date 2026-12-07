// Burbujas de progreso por tarea asíncrona con ID único.
// Cada tarea larga = UNA burbuja. Se actualiza por ID; si se repite el mismo ID, la reemplaza.
(function () {
  'use strict';

  const tareas = new Map(); // id -> { id, msg, timerStuck, ultimoMov }

  function uid() {
    return 'prog_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function obtenerMensaje(id) {
    if (!id) return null;
    const t = tareas.get(id);
    if (t) return t.msg;
    return state.messages.find((m) => m.id === id);
  }

  function actualizarBubble(id, texto, esProgreso) {
    const m = obtenerMensaje(id);
    if (!m) return false;
    m.text = texto;
    m.time = horaCorta();
    m.prog = esProgreso;
    const t = tareas.get(id);
    if (t) {
      t.ultimoMov = Date.now();
      if (!esProgreso) {
        if (t.timerStuck) clearTimeout(t.timerStuck);
        tareas.delete(id);
      }
    }
    window._asagiUltimoMsg = Date.now();
    saveState();
    renderMessages();
    return true;
  }

  function programarAvisoAtascado(id, texto) {
    const t = tareas.get(id);
    if (!t) return;
    if (t.timerStuck) clearTimeout(t.timerStuck);
    t.timerStuck = setTimeout(() => {
      const m = obtenerMensaje(id);
      if (!m || !m.prog) return;
      if (Date.now() - (t.ultimoMov || 0) < 235000) {
        programarAvisoAtascado(id, texto);
        return;
      }
      m.prog = false;
      m.text = String(m.text).replace(/…\s*$/, '') + '\n⌛ Esto se atascó. Pídemelo de nuevo (si era en la web, revisa tu internet).';
      tareas.delete(id);
      saveState();
      renderMessages();
    }, 240000);
  }

  // API pública: window.AsagiProgreso
  window.AsagiProgreso = {
    // Crea o actualiza una burbuja de progreso.
    // Si no se pasa ID, genera uno nuevo (para tarea nueva).
    // Si se pasa ID y existe, actualiza esa burbuja.
    // Devuelve el ID de la burbuja.
    decir: function (texto, id) {
      const esProgreso = /…\s*$/.test(texto);
      let tareaId = id;

      if (tareaId && tareas.has(tareaId)) {
        // Actualizar tarea existente
        actualizarBubble(tareaId, texto, esProgreso);
        if (!esProgreso) {
          try { if (window.asagiSpeak) window.asagiSpeak(paraVoz(texto)); } catch (e) {}
          if (/^(✅|🏆|🛒|🧭|📺|🔬)/.test(texto) && window.AsagiEfectos) {
            setTimeout(() => {
              const els = document.querySelectorAll('.message.bot');
              const meta = els[els.length - 1] && els[els.length - 1].querySelector('.msg-meta');
              if (meta) window.AsagiEfectos.sobre(meta, 0.6);
            }, 60);
          }
        }
        return tareaId;
      }

      if (esProgreso) {
        // Nueva tarea de progreso
        if (!tareaId) tareaId = uid();
        const msg = { id: tareaId, sender: 'bot', text: texto, time: horaCorta(), prog: true };
        tareas.set(tareaId, { id: tareaId, msg, timerStuck: null, ultimoMov: Date.now() });
        state.messages.push(msg);
        programarAvisoAtascado(tareaId, texto);
        window._asagiUltimoMsg = Date.now();
        saveState();
        renderMessages();
        return tareaId;
      }

      // Mensaje final sin progreso previo -> append normal
      appendMessage('bot', texto);
      return null;
    },

    // Actualiza una burbuja existente por ID (alias de decir con ID)
    actualizar: function (id, texto) {
      return this.decir(texto, id);
    },

    // Finaliza una tarea (marca como no-progreso)
    finalizar: function (id, textoFinal) {
      if (!id) return;
      const t = tareas.get(id);
      if (t) {
        if (t.timerStuck) clearTimeout(t.timerStuck);
        tareas.delete(id);
      }
      actualizarBubble(id, textoFinal, false);
      try { if (window.asagiSpeak) window.asagiSpeak(paraVoz(textoFinal)); } catch (e) {}
      if (/^(✅|🏆|🛒|🧭|📺|🔬)/.test(textoFinal) && window.AsagiEfectos) {
        setTimeout(() => {
          const els = document.querySelectorAll('.message.bot');
          const meta = els[els.length - 1] && els[els.length - 1].querySelector('.msg-meta');
          if (meta) window.AsagiEfectos.sobre(meta, 0.6);
        }, 60);
      }
    },

    // Obtiene el ID de una tarea por su texto inicial (útil para reconectar)
    buscarPorTexto: function (textoInicial) {
      for (const [id, t] of tareas) {
        if (t.msg.text.startsWith(textoInicial)) return id;
      }
      return null;
    },

    // Limpia todas las tareas atascadas
    limpiar: function () {
      for (const [id, t] of tareas) {
        if (t.timerStuck) clearTimeout(t.timerStuck);
      }
      tareas.clear();
    }
  };

  // Compatibilidad: window._asagiProgreso (API antigua: solo reemplaza último si es prog)
  window._asagiProgreso = function (texto) {
    const u = state.messages[state.messages.length - 1];
    if (u && u.prog && u.sender === 'bot') {
      u.text = texto;
      u.time = horaCorta();
      saveState();
      renderMessages();
      return;
    }
    state.messages.push({ id: uid(), sender: 'bot', text: texto, time: horaCorta(), prog: true });
    saveState();
    renderMessages();
  };

  // Compatibilidad: window._asagiTareaDecir (factory antigua)
  window._asagiTareaDecir = function () {
    let id = null;
    return (texto) => window.AsagiProgreso.decir(texto, id);
  };
})();