;(function () {
// ASAGI - Reintento inteligente (idea del JARVIS del video: si un paso falla, ve el MOTIVO
// y reintenta/replanea solo, en vez de rendirse). Sin dependencias.
// diagnostico/debeReintentar/espera/resumen son PUROS y testeables; conReintento envuelve
// cualquier función async (el agente, una herramienta) y la reintenta según el motivo.
'use strict';

function _txt(e) {
  if (e == null) return '';
  if (typeof e === 'string') return e;
  if (e.error) return String(e.error);
  if (e.message) return String(e.message);
  if (e.stderr || e.stdout) return String(e.stderr || '') + ' ' + String(e.stdout || '');
  try { return JSON.stringify(e); } catch (x) { return String(e); }
}

// PURO: clasifica un fallo -> {clase, motivo, estrategia}.
// estrategia: 'esperar' (red/servidor: esperar y reintentar), 'permiso' (falta acceso: no insistir,
// pedir al usuario), 'reformular' (vacío/formato: reintentar cambiando el pedido), 'parar' (desconocido).
function diagnostico(err) {
  var t = _txt(err).toLowerCase();
  if (!t.trim()) return { clase: 'vacio', motivo: 'No vino respuesta.', estrategia: 'reformular' };
  if (/sin-?puente|no bridge|sin conexi[oó]n con (aria|termux)/.test(t)) return { clase: 'puente', motivo: 'No hay puente con el plugin/ARIA.', estrategia: 'permiso' };
  if (/permis|denied|not allowed|errno 13|forbidden|403|401|no autoriz/.test(t)) return { clase: 'permiso', motivo: 'Falta un permiso o acceso.', estrategia: 'permiso' };
  if (/timeout|timed out|tiempo de espera|etimedout|deadline/.test(t)) return { clase: 'tiempo', motivo: 'Tardó demasiado.', estrategia: 'esperar' };
  if (/network|red|offline|dns|econn|fetch failed|getaddrinfo|socket|5\d\d|server error|rate.?limit|429/.test(t)) return { clase: 'red', motivo: 'Problema de red o servidor.', estrategia: 'esperar' };
  if (/not found|no se encontr|command not found|404|undefined|null|parse|json|format|vac[ií]o|empty/.test(t)) return { clase: 'formato', motivo: 'Resultado vacío o con formato raro.', estrategia: 'reformular' };
  return { clase: 'desconocido', motivo: _txt(err).slice(0, 120) || 'Error desconocido.', estrategia: 'parar' };
}

// PURO: ¿reintento? Solo si la estrategia lo permite y quedan intentos.
function debeReintentar(diag, intento, max) {
  if (intento >= (max == null ? 2 : max)) return false;
  return diag.estrategia === 'esperar' || diag.estrategia === 'reformular';
}

// PURO: cuánto esperar antes del próximo intento (backoff suave, tope 8 s).
function espera(intento) { return Math.min(8000, 400 * Math.pow(2, Math.max(0, intento))); }

// PURO: arma el texto de lo que pasó (para mostrárselo al usuario, estilo JARVIS honesto).
function resumen(historia) {
  if (!historia || !historia.length) return 'Sin intentos.';
  var L = [];
  historia.forEach(function (h, i) {
    if (h.ok) L.push('✅ Intento ' + (i + 1) + ': salió bien.');
    else L.push('↻ Intento ' + (i + 1) + ': ' + h.motivo + (h.reintenta ? ' → reintento.' : ' → me detengo.'));
  });
  return L.join('\n');
}

// ---- Envoltorio async (impuro: ejecuta de verdad y espera) ----
// fn: función async que devuelve un resultado. esFallo(r): true si r es un fallo (por defecto: r.error o vacío).
// opts: {max, esFallo, onIntento, dormir} -> {ok, valor, intentos, historia}.
async function conReintento(fn, opts) {
  opts = opts || {};
  var max = opts.max == null ? 2 : opts.max;
  var esFallo = opts.esFallo || function (r) { return !r || r.error || (typeof r === 'string' && !r.trim()); };
  var dormir = opts.dormir || function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };
  var historia = [];
  for (var intento = 0; intento <= max; intento++) {
    var r, errCapt = null;
    try { r = await fn(intento); } catch (e) { errCapt = e; r = { error: _txt(e) }; }
    var fallo = errCapt || esFallo(r);
    if (!fallo) { historia.push({ ok: true }); return { ok: true, valor: r, intentos: intento + 1, historia: historia }; }
    var diag = diagnostico(errCapt || r);
    var va = debeReintentar(diag, intento, max);
    historia.push({ ok: false, clase: diag.clase, motivo: diag.motivo, reintenta: va });
    if (opts.onIntento) { try { opts.onIntento(intento + 1, diag, va); } catch (x) {} }
    if (!va) return { ok: false, valor: r, intentos: intento + 1, historia: historia, diag: diag };
    if (diag.estrategia === 'esperar') await dormir(espera(intento));
  }
  return { ok: false, valor: null, intentos: max + 1, historia: historia };
}

var API = { diagnostico: diagnostico, debeReintentar: debeReintentar, espera: espera, resumen: resumen, conReintento: conReintento };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiReintento = API;

})();
