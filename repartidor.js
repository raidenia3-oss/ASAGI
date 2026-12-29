// AURA - Repartidor de tareas (Capa 1: coordinación de agentes). Dado un objetivo en palabras,
// decide SOLO quién lo hace: ASAGI (celular), ARIA (PC), la nube o Kilo/Daniel, según quién puede.
// Además evita pisar trabajo en curso: si el ejecutor está ocupado, encola. Lógica pura y testeable.
;(function () {
  'use strict';

  // Reglas en orden de prioridad (la primera que coincide manda). Cada una: patrón -> ejecutor+motivo.
  var REGLAS = [
    { re: /(login|inicia sesi[oó]n|contrase[nñ]a|token|pagar|comprar|publicar|subir a la tienda|cuenta de)/i, ej: 'daniel', motivo: 'necesita una cuenta o un paso de Daniel' },
    { re: /(android studio|launcher|wallpaper|fondo de pantalla|\bapk\b|airis)/i, ej: 'kilo', motivo: 'necesita Android Studio en la PC' },
    { re: /(gpu|kaggle|entrenar|fine-?tune|render de video|video pesado|wangp|difusi[oó]n)/i, ej: 'kilo', motivo: 'necesita GPU' },
    { re: /(ver la pantalla|mira la pantalla|toca(r)? la app|abrir? la app|notificaci[oó]n|whatsapp|llamada|c[aá]mara|en el celular|del celular)/i, ej: 'asagi', motivo: 'es en el celular' },
    { re: /(escritorio|ventana|archivo de la pc|en la pc|controla(r)? la pc|abrir? un programa|carpeta|excel|word|navegador de escritorio)/i, ej: 'aria', motivo: 'es en la PC' },
    { re: /(analiza|investiga|resume|razona|explica|escribe (un|una|el|la)|redacta|c[oó]digo|planifica|traduce)/i, ej: 'nube', motivo: 'es razonamiento o texto largo' },
  ];

  // Decide el ejecutor de un objetivo. Devuelve { ejecutor, motivo }.
  function clasificar(objetivo) {
    var o = String(objetivo || '');
    for (var i = 0; i < REGLAS.length; i++) {
      if (REGLAS[i].re.test(o)) return { ejecutor: REGLAS[i].ej, motivo: REGLAS[i].motivo };
    }
    return { ejecutor: 'asagi', motivo: 'por defecto lo intenta ASAGI' };
  }

  function vacio() { return { activos: {}, cola: [] }; }

  // Asigna un objetivo. Si el ejecutor ya tiene algo activo, ENCOLA (no pisa). Devuelve el plan.
  function asignar(estado, objetivo, ahora) {
    var e = estado && estado.activos ? estado : vacio();
    var c = clasificar(objetivo);
    var t = ahora || Date.now();
    var tarea = { objetivo: String(objetivo || ''), ejecutor: c.ejecutor, motivo: c.motivo, ts: t };
    if (e.activos[c.ejecutor]) {
      e.cola.push(tarea);
      return { estado: e, tarea: tarea, encolada: true, motivo: c.ejecutor + ' está ocupado; en cola' };
    }
    e.activos[c.ejecutor] = tarea;
    return { estado: e, tarea: tarea, encolada: false, motivo: c.motivo };
  }

  // Marca terminado el trabajo activo de un ejecutor y arranca el siguiente de su cola, si hay.
  function terminar(estado, ejecutor) {
    var e = estado && estado.activos ? estado : vacio();
    delete e.activos[ejecutor];
    var sig = null;
    for (var i = 0; i < e.cola.length; i++) {
      if (e.cola[i].ejecutor === ejecutor) { sig = e.cola.splice(i, 1)[0]; break; }
    }
    if (sig) e.activos[ejecutor] = sig;
    return { estado: e, siguiente: sig };
  }

  var API = { clasificar: clasificar, vacio: vacio, asignar: asignar, terminar: terminar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof window !== 'undefined') window.AuraRepartidor = API;
})();
