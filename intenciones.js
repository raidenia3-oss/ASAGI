// Registro de intenciones para ASAGI: cada módulo registra su parsear/ejecutar y el núcleo los prueba en orden.
(function () {
  'use strict';

  const intenciones = [];

  // Orden de prioridad: más específico primero, genérico al final
  function registrar(fnParsear, fnEjecutar, prioridad = 0) {
    intenciones.push({ fnParsear, fnEjecutar, prioridad });
    intenciones.sort((a, b) => b.prioridad - a.prioridad);
  }

  async function procesar(texto, reesc, decir, estado, extras = {}) {
    for (const { fnParsear, fnEjecutar } of intenciones) {
      const comando = fnParsear(texto, reesc);
      if (comando) {
        const resultado = fnEjecutar(comando, decir, estado, texto, extras);
        if (resultado === undefined || resultado === false) continue; // no manejado, probar siguiente
        return resultado; // consumido con resultado
      }
    }
    return false; // ninguna intención coincidió
  }

  window.AsagiIntenciones = { registrar, procesar };
})();


