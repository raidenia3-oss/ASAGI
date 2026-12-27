// ASAGI - "Lo que ASAGI sabe de ti": ver, editar y borrar la memoria. Control total y nada
// oculto (la bandera de privacidad de las apps compañeras tipo Rin/NariYume). Todo local,
// nada sale del celular. Lee de los almacenes que YA existen; no duplica datos.
;(function () {
  'use strict';
  var CLAVE = 'asagi-bandeja';

  function _B() { return (typeof window !== 'undefined' && window.AsagiBandeja) || (typeof require !== 'undefined' && require('./bandeja.js')); }
  function _V() { return (typeof window !== 'undefined' && window.AsagiVinculo) || (typeof require !== 'undefined' && require('./vinculo.js')); }

  function _leer() {
    var B = _B();
    try { return B.deserializar(localStorage.getItem(CLAVE)); } catch (e) { return B ? B.vacio() : { items: [] }; }
  }
  function _guardar(estado) {
    var B = _B();
    try { localStorage.setItem(CLAVE, B.serializar(estado)); return true; } catch (e) { return false; }
  }

  // Lista lo que ASAGI sabe: entradas de la bandeja + el nivel de vínculo (resumen).
  function listar() {
    var estado = _leer();
    var items = (estado.items || []).map(function (it) {
      return { id: it.id, texto: it.texto, cubo: it.cubo, hecho: !!it.hecho };
    });
    var V = _V(); var niv = null;
    try { var vp = JSON.parse(localStorage.getItem('asagi-vinculo') || '{}'); if (V) niv = V.nivel(vp.puntos || 0).nombre; } catch (e) {}
    return { items: items, total: items.length, vinculo: niv };
  }

  function borrar(id) {
    var estado = _leer(); var B = _B();
    var ok = B.quitar(estado, id);
    if (ok) _guardar(estado);
    return ok;
  }

  function editar(id, texto) {
    var estado = _leer(); var B = _B();
    var ok = B.editar(estado, id, texto);
    if (ok) _guardar(estado);
    return ok;
  }

  // Borra TODO lo que ASAGI sabe de ti: segundo cerebro + reinicia el vínculo.
  function borrarTodo() {
    var B = _B(); var V = _V();
    _guardar(B.borrarTodo());
    try { if (V) localStorage.setItem('asagi-vinculo', JSON.stringify(V.reset())); } catch (e) {}
    try { if (window._asagiVinculoRefrescar) window._asagiVinculoRefrescar(); } catch (e) {}
    return true;
  }

  // --- UI: panel modal (se abre desde el Centro/Ajustes). Sin alert(): confirma en la propia UI. ---
  function abrir() {
    if (typeof document === 'undefined') return;
    var prev = document.getElementById('memoria-panel'); if (prev) prev.remove();
    var data = listar();
    var ov = document.createElement('div');
    ov.id = 'memoria-panel'; ov.className = 'memoria-ov';
    var filas = data.items.length ? data.items.map(function (it) {
      return '<li data-id="' + it.id + '"><span class="mp-cubo">' + (it.cubo || '') + '</span>' +
        '<span class="mp-txt" contenteditable="true">' + _esc(it.texto) + '</span>' +
        '<button class="mp-del" aria-label="Borrar">✕</button></li>';
    }).join('') : '<li class="mp-vacio">ASAGI aún no guarda nada de ti.</li>';
    ov.innerHTML =
      '<div class="memoria-caja" role="dialog" aria-label="Lo que ASAGI sabe de ti">' +
      '<header><b>Lo que ASAGI sabe de ti</b><button class="mp-x" aria-label="Cerrar">✕</button></header>' +
      (data.vinculo ? '<p class="mp-vinc">Vínculo: ' + _esc(data.vinculo) + '</p>' : '') +
      '<ul class="mp-lista">' + filas + '</ul>' +
      '<footer><button class="mp-todo">Borrar todo lo que sabes de mí</button>' +
      '<span class="mp-nota">Todo es local. Nada sale de tu celular.</span></footer>' +
      '<div class="mp-confirm" hidden><p>¿Borrar TODO lo que ASAGI sabe de ti?</p>' +
      '<button class="mp-si">Sí, borrar todo</button><button class="mp-no">No</button></div></div>';
    document.body.appendChild(ov);

    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.classList.contains('mp-x')) { ov.remove(); return; }
      if (e.target.classList.contains('mp-del')) {
        var li = e.target.closest('li'); if (li) { borrar(li.getAttribute('data-id')); li.remove(); }
      }
      if (e.target.classList.contains('mp-todo')) { ov.querySelector('.mp-confirm').hidden = false; }
      if (e.target.classList.contains('mp-no')) { ov.querySelector('.mp-confirm').hidden = true; }
      if (e.target.classList.contains('mp-si')) { borrarTodo(); ov.remove(); }
    });
    // Guardar ediciones al salir del campo.
    ov.addEventListener('focusout', function (e) {
      if (e.target.classList && e.target.classList.contains('mp-txt')) {
        var li = e.target.closest('li'); if (li) editar(li.getAttribute('data-id'), e.target.textContent);
      }
    });
  }

  function _esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var API = { listar: listar, borrar: borrar, editar: editar, borrarTodo: borrarTodo, abrir: abrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') { window.AsagiMemoriaPanel = API; window._asagiMemoria = abrir; }
})();
