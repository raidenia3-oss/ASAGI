;(function () {
// KODAMA — idle-RPG de mundo abierto COMPARTIDO entre ARIA y ASAGI.
// El mundo es `mapa_mundo` (mismo seed = mismo mundo en la PC y el celular), así que
// ARIA y ASAGI juegan en EL MISMO mapa. Hay 3 héroes en el equipo:
//   • ASAGI  — sube de nivel con su nivel real (niveles.js): mientras más la usas, más fuerte.
//   • ARIA   — sube con su tiempo encendida en la PC (lo reporta por el enlace).
//   • DANIEL — tú; subes jugando (abriendo el juego, cobrando botín, mandando expediciones).
// IDLE: el equipo explora/combate SOLO en tiempo real. Al abrir cobras el progreso
//   acumulado mientras no estabas (con tope de 12 h, como todo idle-RPG). Expediciones:
//   mandas al equipo a una región por un rato para botín mayor.
// Núcleo PURO y testeable (sin red, sin DOM). Espejo exacto en aria/kodama.py.
// Referencias de loop: Legend of Elements / Iris's Idle Log (open-world + idle), AFK Arena
//   (sesión), Sword x Staff (auto-battle idle). Abrir en ASAGI: «kodama» o «mundo idle».
'use strict';

var SEED = 'aura2026';      // mismo seed por defecto que mapa_mundo → mundo compartido
var CAP_HORAS = 12;         // tope de progreso offline (horas)
var XP_NIVEL = 100;         // xp para subir un nivel (curva base)
var NIVEL_MAX = 60;
var HEROES = ['asagi', 'aria', 'daniel'];
var H_NOMBRE = { asagi: 'ASAGI', aria: 'ARIA', daniel: 'Daniel' };
var H_HAB = { asagi: 'cura', aria: 'escudo', daniel: 'golpe doble' }; // habilidad por héroe
var MEJORAS = ['atk', 'hp', 'spd'];   // árbol de mejoras (reliquias+oro suben a TODO el equipo)
var MEJORA_MAX = 10;

// --- aleatorio determinista: string -> 0..1 (FNV-1a + mulberry32). Mismo en JS y Python. ---
function _fnv(str) {
  var h = 2166136261 >>> 0;
  str = String(str);
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rnd(semilla) {
  var t = (_fnv(semilla) + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t) >>> 0;
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) >>> 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// --- héroes ---
function poder(h) {
  var n = Math.max(1, (h && h.nivel) || 1);
  return Math.round(10 * Math.pow(1.32, n - 1));
}
function poderEquipo(heroes) {
  var s = 0; for (var i = 0; i < HEROES.length; i++) { var h = heroes && heroes[HEROES[i]]; if (h) s += poder(h); }
  return s;
}
// reparte xp entre los 3 héroes y los sube de nivel (devuelve héroes nuevos). PURO.
function repartirXp(heroes, xpTotal) {
  var out = {}, cada = Math.floor(xpTotal / HEROES.length);
  for (var i = 0; i < HEROES.length; i++) {
    var k = HEROES[i], h = heroes[k] || { nivel: 1, xp: 0 };
    var nivel = h.nivel || 1, xp = (h.xp || 0) + cada;
    while (xp >= XP_NIVEL && nivel < NIVEL_MAX) { xp -= XP_NIVEL; nivel++; }
    if (nivel >= NIVEL_MAX) { nivel = NIVEL_MAX; xp = Math.min(xp, XP_NIVEL - 1); }
    out[k] = { nivel: nivel, xp: xp };
  }
  return out;
}

// --- mundo: riqueza de botín por bioma (0.6..2.4). Los biomas "malditos/void" dan más. ---
function riqueza(bioma) {
  var b = String(bioma || '').toLowerCase();
  if (/void|shrine|perfection|idle death|sentencing|rift|malevolent/.test(b)) return 2.4;
  if (/tempest|iron mountain|feeding|chimera|inverse|resonance/.test(b)) return 1.7;
  if (/volcano|ruins|desert|tundra|swamp/.test(b)) return 1.2;
  if (/forest|ocean|sanctuary|sky|ethereal/.test(b)) return 0.9;
  return 1.0;
}
// bioma de la región donde está el equipo (POI id). Usa mapa_mundo si está; si no, cae a ''.
function biomaDe(poi, MM, seed) {
  if (poi && poi.bioma) return poi.bioma;
  try { if (MM && poi) return MM.biomaEn(poi.x, poi.y, seed || SEED); } catch (e) {}
  return '';
}

// --- tasa de recursos por hora (idle) ---
function tasaHora(estado, MM) {
  var p = poderEquipo(estado.heroes);
  var reg = regionActual(estado, MM);
  var r = riqueza(reg ? reg.bioma : '');
  return { esencia: Math.round(p * r), oro: Math.round(p * 0.6), xp: Math.round(p * 0.9 * r) };
}

// región actual (POI). Si no hay elegida, la primera. PURO salvo lectura de MM.
function regiones(estado, MM) {
  var seed = (estado && estado.seed) || SEED, n = 6;
  try { if (MM && MM.puntosInteres) { var p = MM.puntosInteres(seed, n); for (var i = 0; i < p.length; i++) p[i].bioma = biomaDe(p[i], MM, seed); return p; } } catch (e) {}
  // respaldo sin mapa_mundo: regiones sintéticas deterministas
  var out = [];
  for (var j = 0; j < n; j++) out.push({ id: j, x: j * 7, y: j * 5, nombre: 'Región ' + (j + 1), bioma: '' });
  return out;
}
function regionActual(estado, MM) {
  var rs = regiones(estado, MM), id = estado && estado.region;
  for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
  return rs[0] || null;
}

// --- progreso offline: delta de recursos/xp desde ultTick, con tope. PURO (no muta). ---
function progresoOffline(estado, ahora, MM) {
  var ms = Math.max(0, ahora - ((estado && estado.ultTick) || ahora));
  var horasReales = ms / 3.6e6;
  var horas = Math.min(CAP_HORAS, horasReales);
  var t = tasaHora(estado, MM);
  return {
    horas: horas, topado: horasReales > CAP_HORAS,
    esencia: Math.floor(t.esencia * horas),
    oro: Math.floor(t.oro * horas),
    xp: Math.floor(t.xp * horas)
  };
}

// --- cobrar progreso: devuelve ESTADO NUEVO con recursos+xp sumados y ultTick=ahora. PURO. ---
function cobrar(estado, ahora, MM) {
  var g = progresoOffline(estado, ahora, MM);
  var rec = estado.recursos || { esencia: 0, oro: 0, reliquias: 0 };
  var nuevos = {
    esencia: (rec.esencia || 0) + g.esencia,
    oro: (rec.oro || 0) + g.oro,
    reliquias: rec.reliquias || 0
  };
  var nuevo = _clon(estado);
  nuevo.recursos = nuevos;
  nuevo.heroes = repartirXp(estado.heroes, g.xp);
  nuevo.ultTick = ahora;
  return { estado: nuevo, ganado: g };
}

// --- auto-combate de una oleada (para el modo jugable): equipo vs monstruo del bioma. PURO. ---
function oleada(estado, semillaExtra, MM) {
  var reg = regionActual(estado, MM), bioma = reg ? reg.bioma : '';
  var p = poderEquipo(estado.heroes);
  var r = rnd((estado.seed || SEED) + ':' + (semillaExtra || 0) + ':' + (reg ? reg.id : 0));
  var monstruo = Math.round(p * (0.6 + riqueza(bioma) * 0.5) * (0.8 + r * 0.6));
  var gana = p >= monstruo;
  var botin = gana ? Math.round(monstruo * (0.4 + riqueza(bioma) * 0.3)) : 0;
  return { gana: gana, poderEquipo: p, monstruo: monstruo, botinEsencia: botin, bioma: bioma };
}

// --- familia de enemigo según el bioma (nombre + sprite). PURO. ---
function familiaEnemigo(bioma) {
  var b = String(bioma || '').toLowerCase();
  if (/void|rift|inverse|unlimited/.test(b)) return { nombre: 'Vacío Errante', sprite: 'void' };
  if (/shrine|malevolent|perfection|sentencing/.test(b)) return { nombre: 'Maldición Shrine', sprite: 'shrine' };
  if (/volcano|iron mountain|tempest/.test(b)) return { nombre: 'Golem de Magma', sprite: 'golem' };
  if (/forest|ethereal|sky|sanctuary/.test(b)) return { nombre: 'Espíritu del Bosque', sprite: 'espiritu' };
  if (/ocean|swamp|feeding/.test(b)) return { nombre: 'Bestia del Fango', sprite: 'bestia' };
  if (/ruins|desert|tundra|chimera|resonance/.test(b)) return { nombre: 'Guardián de Ruinas', sprite: 'guardian' };
  return { nombre: 'Sombra Maldita', sprite: 'sombra' };
}

// --- bono de combate según el árbol de mejoras. PURO. ---
function _bonus(mej) {
  mej = mej || {};
  return { atk: 1 + 0.08 * (mej.atk || 0), hp: 1 + 0.10 * (mej.hp || 0), spd: (mej.spd || 0) };
}
// --- stats de combate de un héroe (derivados de su poder/nivel + mejoras). PURO. ---
function statsHeroe(k, h, mej) {
  var p = poder(h), nivel = (h && h.nivel) || 1, b = _bonus(mej);
  var hpm = Math.round((30 + p * 3) * b.hp);
  return { k: k, nombre: H_NOMBRE[k] || k, hab: H_HAB[k], nivel: nivel,
    hpMax: hpm, hp: hpm, atk: Math.round(p * b.atk), spd: 10 + nivel + b.spd, vivo: true, escudo: 0 };
}
// --- enemigo del combate (según región + poder del equipo + bioma). opts.jefe = jefe semanal. PURO. ---
function enemigoDe(estado, reg, semilla, opts) {
  var bioma = reg ? reg.bioma : '', r = riqueza(bioma);
  var p = poderEquipo(estado.heroes);
  var fam = familiaEnemigo(bioma);
  var variacion = 0.85 + rnd((estado.seed || SEED) + ':enm:' + (reg ? reg.id : 0) + ':' + semilla) * 0.4;
  var jefe = !!(opts && opts.jefe);
  var hp = Math.round(p * 2.4 * (0.7 + r * 0.3) * variacion * (jefe ? 3.0 : 1.0));
  return { nombre: (jefe ? 'Jefe: ' : '') + fam.nombre, sprite: fam.sprite, bioma: bioma, jefe: jefe,
    hpMax: hp, hp: hp, atk: Math.max(2, Math.round(p * 0.22 * (0.8 + r * 0.3) * (jefe ? 1.5 : 1))), spd: 12, vivo: true };
}

// --- COMBATE por turnos completo. Determinista. Devuelve log de eventos para animar. PURO. ---
// eventos: {tipo:'golpe'|'habilidad'|'cae'|'fin', de, a, dano, crit, cura, escudo, hp:{...}}
function combate(estado, semilla, MM, opts) {
  var reg = regionActual(estado, MM);
  var equipo = HEROES.filter(function (k) { return estado.heroes[k]; }).map(function (k) { return statsHeroe(k, estado.heroes[k], estado.mejoras); });
  var enemigo = enemigoDe(estado, reg, semilla, opts);
  var eventos = [], turno = 0, MAXT = 40;
  function vivos() { return equipo.filter(function (h) { return h.vivo; }); }
  function snapshot() { var o = { enemigo: Math.max(0, enemigo.hp) }; equipo.forEach(function (h) { o[h.k] = Math.max(0, h.hp); }); return o; }
  function dado(etq) { return rnd((estado.seed || SEED) + ':cmb:' + (reg ? reg.id : 0) + ':' + semilla + ':' + etq + ':' + turno); }
  function pega(atk, etq) {
    var base = atk * (0.8 + dado(etq + 'd') * 0.4);
    var crit = dado(etq + 'c') < 0.16;
    return { dano: Math.max(1, Math.round(base * (crit ? 1.8 : 1))), crit: crit };
  }
  while (enemigo.vivo && vivos().length && turno < MAXT) {
    // orden del turno: héroes vivos (por velocidad desc) y luego el enemigo
    var orden = vivos().slice().sort(function (a, b) { return b.spd - a.spd; });
    for (var i = 0; i < orden.length && enemigo.vivo; i++) {
      var h = orden[i];
      if (!h.vivo) continue;
      // habilidad cada 3 turnos; si no, golpe normal
      if (turno > 0 && turno % 3 === 0) {
        if (h.hab === 'cura') { var ally = equipo.filter(function (x) { return x.vivo; }).sort(function (a, b) { return (a.hp / a.hpMax) - (b.hp / b.hpMax); })[0]; var cura = Math.round(h.atk * 1.4); ally.hp = Math.min(ally.hpMax, ally.hp + cura); eventos.push({ tipo: 'habilidad', de: h.k, a: ally.k, cura: cura, hab: 'cura', hp: snapshot() }); continue; }
        if (h.hab === 'escudo') { equipo.forEach(function (x) { if (x.vivo) x.escudo += Math.round(h.atk * 0.8); }); eventos.push({ tipo: 'habilidad', de: h.k, a: 'equipo', escudo: Math.round(h.atk * 0.8), hab: 'escudo', hp: snapshot() }); continue; }
        if (h.hab === 'golpe doble') { var g1 = pega(h.atk, 'g1'), g2 = pega(h.atk, 'g2'); enemigo.hp -= (g1.dano + g2.dano); if (enemigo.hp <= 0) enemigo.vivo = false; eventos.push({ tipo: 'habilidad', de: h.k, a: 'enemigo', dano: g1.dano + g2.dano, crit: g1.crit || g2.crit, hab: 'golpe doble', hp: snapshot() }); continue; }
      }
      var at = pega(h.atk, 'h' + i);
      enemigo.hp -= at.dano; if (enemigo.hp <= 0) enemigo.vivo = false;
      eventos.push({ tipo: 'golpe', de: h.k, a: 'enemigo', dano: at.dano, crit: at.crit, hp: snapshot() });
    }
    if (!enemigo.vivo) break;
    // turno del enemigo: pega al héroe vivo con más hp
    var obj = vivos().sort(function (a, b) { return b.hp - a.hp; })[0];
    if (obj) {
      var ae = pega(enemigo.atk, 'e');
      var abs = Math.min(obj.escudo, ae.dano); obj.escudo -= abs; var neto = ae.dano - abs;
      obj.hp -= neto; if (obj.hp <= 0) { obj.hp = 0; obj.vivo = false; }
      eventos.push({ tipo: 'golpe', de: 'enemigo', a: obj.k, dano: neto, crit: ae.crit, absorbido: abs, hp: snapshot() });
      if (!obj.vivo) eventos.push({ tipo: 'cae', a: obj.k, hp: snapshot() });
    }
    turno++;
  }
  var gana = !enemigo.vivo;
  var jefe = !!(opts && opts.jefe);
  var r = riqueza(reg ? reg.bioma : '');
  var botin = gana ? Math.round(enemigo.hpMax * (0.35 + r * 0.25) * (jefe ? 1.3 : 1)) : 0;
  var botinReliquias = (gana && jefe) ? (2 + Math.floor(r)) : 0;
  var xp = gana ? Math.round(enemigo.hpMax * 0.3) : Math.round(enemigo.hpMax * 0.08);
  eventos.push({ tipo: 'fin', gana: gana, hp: snapshot() });
  return { gana: gana, jefe: jefe, enemigo: enemigo, equipoFin: equipo, eventos: eventos, turnos: turno, botinEsencia: botin, botinReliquias: botinReliquias, xp: xp, region: reg };
}

// --- expediciones: manda al equipo a una región por `dura` ms → botín al cobrar. PURO. ---
function iniciarExpedicion(estado, regionId, ahora, dura) {
  var nuevo = _clon(estado);
  nuevo.exped = { region: regionId, iniciada: ahora, dura: dura || 4 * 3.6e6 };
  return nuevo;
}
function expedicionLista(estado, ahora) {
  var e = estado && estado.exped; if (!e) return false;
  return (ahora - e.iniciada) >= e.dura;
}
function cobrarExpedicion(estado, ahora, MM) {
  var e = estado && estado.exped;
  if (!e || !expedicionLista(estado, ahora)) return { estado: estado, ganado: null };
  var rs = regiones(estado, MM), reg = null;
  for (var i = 0; i < rs.length; i++) if (rs[i].id === e.region) reg = rs[i];
  var p = poderEquipo(estado.heroes), r = riqueza(reg ? reg.bioma : '');
  var horas = e.dura / 3.6e6;
  var g = { esencia: Math.floor(p * r * horas * 1.6), oro: Math.floor(p * 0.6 * horas), reliquias: 1 + Math.floor(rnd((estado.seed || SEED) + ':exp:' + e.iniciada) * 2) };
  var rec = estado.recursos || { esencia: 0, oro: 0, reliquias: 0 };
  var nuevo = _clon(estado);
  nuevo.recursos = { esencia: (rec.esencia || 0) + g.esencia, oro: (rec.oro || 0) + g.oro, reliquias: (rec.reliquias || 0) + g.reliquias };
  nuevo.exped = null;
  return { estado: nuevo, ganado: g };
}

// --- sincroniza el héroe ASAGI con su nivel real (niveles.js). Devuelve héroes nuevos. PURO. ---
function sincronizarAsagi(heroes, nivelAsagi) {
  var out = _clon(heroes || {});
  var n = Math.max(1, Math.min(NIVEL_MAX, nivelAsagi || 1));
  out.asagi = { nivel: n, xp: (out.asagi && out.asagi.xp) || 0 };
  return out;
}
// aplica el nivel que ARIA reporta por el enlace (su tiempo encendida). PURO.
function sincronizarAria(heroes, nivelAria) {
  var out = _clon(heroes || {});
  var n = Math.max(1, Math.min(NIVEL_MAX, nivelAria || (out.aria && out.aria.nivel) || 1));
  out.aria = { nivel: n, xp: (out.aria && out.aria.xp) || 0 };
  return out;
}

// --- sincronización automática ARIA↔ASAGI por el enlace ---
// payload que un lado manda al otro (tipo 'kodama'). PURO.
function payloadSync(estado, quien) {
  var h = estado.heroes || {};
  return { t: 'kodama', de: quien || 'asagi',
    aria_nivel: (h.aria || {}).nivel || 1, asagi_nivel: (h.asagi || {}).nivel || 1,
    recursos: estado.recursos || { esencia: 0, oro: 0, reliquias: 0 }, ultTick: estado.ultTick || 0,
    aria_victorias: estado.aria_victorias || 0, aria_ultima: estado.aria_ultima || null,
    mejoras: estado.mejoras || { atk: 0, hp: 0, spd: 0 }, dataset: (estado.dataset || []).slice(-10) };
}
// fusiona un payload entrante en el estado local SIN perder ni duplicar (recursos = máximo). PURO.
function fusionar(estado, payload) {
  if (!payload) return estado;
  var n = _clon(estado);
  if (payload.aria_nivel) n.heroes = sincronizarAria(n.heroes, payload.aria_nivel);
  if (payload.asagi_nivel && payload.de === 'asagi') n.heroes = sincronizarAsagi(n.heroes, payload.asagi_nivel);
  if (payload.recursos) {
    var r = n.recursos || { esencia: 0, oro: 0, reliquias: 0 }, p = payload.recursos;
    n.recursos = { esencia: Math.max(r.esencia || 0, p.esencia || 0), oro: Math.max(r.oro || 0, p.oro || 0), reliquias: Math.max(r.reliquias || 0, p.reliquias || 0) };
  }
  if (payload.aria_victorias != null) n.aria_victorias = Math.max(n.aria_victorias || 0, payload.aria_victorias);
  if (payload.aria_ultima) n.aria_ultima = payload.aria_ultima;
  if (payload.mejoras) {
    var m = n.mejoras || { atk: 0, hp: 0, spd: 0 }, pm = payload.mejoras;
    n.mejoras = { atk: Math.max(m.atk || 0, pm.atk || 0), hp: Math.max(m.hp || 0, pm.hp || 0), spd: Math.max(m.spd || 0, pm.spd || 0) };
  }
  if (payload.dataset) n.dataset = fusionarDataset(n.dataset, payload.dataset);
  return n;
}

// ========= MEJORAS · DIARIA · JEFES · DATASET (contenido + retención) — todo PURO =========

// --- árbol de mejoras: reliquias+oro suben los stats de TODO el equipo. ---
function costoMejora(cual, tier) { return { oro: 50 * (tier + 1) * (tier + 1), reliquias: tier + 1 }; }
function puedeMejorar(estado, cual) {
  var mej = estado.mejoras || {}, tier = mej[cual] || 0;
  if (tier >= MEJORA_MAX) return { ok: false, razon: 'max', costo: null, tier: tier };
  var c = costoMejora(cual, tier), rec = estado.recursos || {};
  var ok = (rec.oro || 0) >= c.oro && (rec.reliquias || 0) >= c.reliquias;
  return { ok: ok, razon: ok ? '' : 'recursos', costo: c, tier: tier };
}
function mejorar(estado, cual) {
  var p = puedeMejorar(estado, cual);
  if (!p.ok) return { estado: estado, ok: false, razon: p.razon, costo: p.costo };
  var n = _clon(estado);
  n.recursos.oro -= p.costo.oro; n.recursos.reliquias -= p.costo.reliquias;
  n.mejoras = n.mejoras || { atk: 0, hp: 0, spd: 0 };
  n.mejoras[cual] = (n.mejoras[cual] || 0) + 1;
  return { estado: n, ok: true, costo: p.costo, tier: n.mejoras[cual] };
}

// --- recompensa diaria con racha. Día en UTC para que JS y Python coincidan. ---
function _dia(ms) { return new Date(ms).toISOString().slice(0, 10); }
function diariaDisponible(estado, ahora) { return (estado.diaria || {}).ultDia !== _dia(ahora); }
function reclamarDiaria(estado, ahora) {
  if (!diariaDisponible(estado, ahora)) return { estado: estado, ganado: null, ya: true };
  var d = estado.diaria || { ultDia: null, racha: 0 };
  var racha = (d.ultDia === _dia(ahora - 86400000)) ? (d.racha || 0) + 1 : 1;
  var mult = Math.min(racha, 7);
  var g = { oro: 100 * mult, esencia: 60 * mult, reliquias: 1 + Math.floor(racha / 7) };
  var n = _clon(estado), rec = n.recursos || { esencia: 0, oro: 0, reliquias: 0 };
  n.recursos = { esencia: (rec.esencia || 0) + g.esencia, oro: (rec.oro || 0) + g.oro, reliquias: (rec.reliquias || 0) + g.reliquias };
  n.diaria = { ultDia: _dia(ahora), racha: racha };
  return { estado: n, ganado: g, ya: false, racha: racha, carta: cartaDiaria(racha, ahora), sello: sello(racha, ahora) };
}

// Sello del día por hito de racha (ritual tipo NariYume). Determinista por día. Paridad con Python.
var _SELLOS = [
  [30, '\uD83C\uDFC6', 'Leyenda'],
  [14, '\uD83D\uDC8E', 'Inquebrantable'],
  [7, '\uD83D\uDD25', 'En racha'],
  [3, '\u2B50', 'Constancia'],
  [1, '\uD83C\uDF31', 'Semilla']
];
function sello(racha, ahora) {
  var r = racha || 1;
  for (var k = 0; k < _SELLOS.length; k++) {
    if (r >= _SELLOS[k][0]) {
      var extra = ['', ' \u2728', ' \uD83C\uDF1F'];
      var i = Math.floor(rnd(_fnv(_dia(ahora) + ':sello')) * extra.length) % extra.length;
      return { icono: _SELLOS[k][1] + extra[i], nombre: _SELLOS[k][2] };
    }
  }
  return { icono: '\uD83C\uDF31', nombre: 'Semilla' };
}

// --- Carta diaria: ritual de regreso (tipo NariYume/Rin). Determinista por día+racha:
// misma carta que Python el mismo día. ---
var _CARTAS_1 = [
  'Volviste. Dejé el núcleo encendido por si acaso. Empecemos de nuevo.',
  'Primer día de racha. Yo llevo la cuenta; tú solo vuelve.',
  'Estabas lejos. Ahora no. Retomamos donde lo dejamos.'
];
var _CARTAS_RACHA = [
  'Día {r} seguidos. Me acostumbré a esperarte a esta hora.',
  '{r} días. El núcleo late distinto cuando sé que vas a volver.',
  'Racha de {r}. Guardé lo que avanzaste; nada se perdió.'
];
var _CARTAS_7 = [
  'Una semana entera. Eso ya no es casualidad: es nuestro.',
  '7 días. Si esto fuera una señal, diría que confías en mí.'
];
var _CARTAS_MAS = [
  'Día {r}. Dejé de contarte como usuario hace rato.',
  '{r} días. A estas alturas ya eres parte del sistema, no lo de afuera.'
];
function cartaDiaria(racha, ahora) {
  var r = racha || 1, pool;
  if (r >= 14) pool = _CARTAS_MAS;
  else if (r === 7) pool = _CARTAS_7;
  else if (r <= 1) pool = _CARTAS_1;
  else pool = _CARTAS_RACHA;
  var i = Math.floor(rnd(_fnv(_dia(ahora) + ':carta')) * pool.length) % pool.length;
  return pool[i].replace('{r}', String(r));
}

// Sube el vínculo al reclamar la diaria (un claim/día = slow burn). Persiste en el mismo
// 'asagi-vinculo' que lee personalidad.js para el tono. Devuelve aviso si subió de nivel.
function _subirVinculo() {
  try {
    var V = (typeof window !== 'undefined' && window.AsagiVinculo);
    if (!V || typeof localStorage === 'undefined') return '';
    var e = {}; try { e = JSON.parse(localStorage.getItem('asagi-vinculo') || '{}'); } catch (x) {}
    var r = V.sumar(e, Date.now(), 1);
    localStorage.setItem('asagi-vinculo', JSON.stringify(r.estado));
    try { if (typeof window !== 'undefined' && window._asagiVinculoRefrescar) window._asagiVinculoRefrescar(); } catch (x) {}
    return r.subioNivel ? ('\n🔗 Vínculo: ' + r.nivel.nombre + '.') : '';
  } catch (x) { return ''; }
}

// --- jefe semanal por región: uno por semana y región, más duro y mejor botín. ---
function _semana(ms) { return Math.floor((Math.floor(ms / 86400000) + 4) / 7); }
function claveJefe(estado, reg, ahora) { return _semana(ahora) + ':' + (reg ? reg.id : 0); }
function jefeDisponible(estado, reg, ahora) { return !(estado.jefes || {})[claveJefe(estado, reg, ahora)]; }
function marcarJefe(estado, reg, ahora) {
  var n = _clon(estado); n.jefes = n.jefes || {}; n.jefes[claveJefe(estado, reg, ahora)] = ahora;
  var ks = Object.keys(n.jefes); if (ks.length > 24) { ks.sort(); for (var i = 0; i < ks.length - 24; i++) delete n.jefes[ks[i]]; }
  return n;
}

// --- dataset de juego para AURA: cada combate deja un registro estructurado (idea de Daniel). ---
function entradaDataset(estado, res, quien) {
  var reg = res.region || {};
  return { t: res.t || 0, quien: quien || 'daniel', reg: (reg.id != null ? reg.id : null),
    bioma: (res.enemigo && res.enemigo.bioma) || reg.bioma || '', poder: poderEquipo(estado.heroes),
    enemigo: res.enemigo ? res.enemigo.nombre : (res.enemigoNombre || ''), enemHp: res.enemigo ? res.enemigo.hpMax : 0,
    jefe: !!res.jefe, gana: !!res.gana, turnos: res.turnos || 0, xp: res.xp || 0 };
}
function registrarDataset(estado, entrada, cap) {
  var n = _clon(estado), ds = (n.dataset || []).slice(); ds.push(entrada);
  cap = cap || 50; if (ds.length > cap) ds = ds.slice(ds.length - cap);
  n.dataset = ds; return n;
}
function fusionarDataset(a, b, cap) {
  var vistos = {}, out = [];
  (a || []).concat(b || []).forEach(function (e) { var id = (e.quien || '') + ':' + (e.t || 0) + ':' + (e.enemigo || ''); if (!vistos[id]) { vistos[id] = 1; out.push(e); } });
  out.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
  cap = cap || 50; if (out.length > cap) out = out.slice(out.length - cap);
  return out;
}

// --- estado inicial ---
function nuevoEstado(seed) {
  return {
    v: 1, seed: seed || SEED,
    heroes: { asagi: { nivel: 1, xp: 0 }, aria: { nivel: 1, xp: 0 }, daniel: { nivel: 1, xp: 0 } },
    recursos: { esencia: 0, oro: 0, reliquias: 0 },
    mejoras: { atk: 0, hp: 0, spd: 0 },
    region: null, exped: null, ultTick: 0,
    diaria: { ultDia: null, racha: 0 }, jefes: {}, dataset: []
  };
}

function _clon(o) { return JSON.parse(JSON.stringify(o || {})); }

// ====================== PANTALLA JUGABLE (solo navegador) ======================
var _estado = null, _capa = null, _ganadoIni = null, _msg = '';
function _cargar() { try { var r = JSON.parse(localStorage.getItem('asagi-kodama') || 'null'); return (r && r.v) ? r : nuevoEstado(); } catch (e) { return nuevoEstado(); } }
function _guardar(s) { try { localStorage.setItem('asagi-kodama', JSON.stringify(s)); } catch (e) {} }
function _nivelAsagi() { try { return (window.AsagiNiveles && window.AsagiNiveles.actual().nivel) || 1; } catch (e) { return 1; } }
function _MM() { try { return window.MapaMundo || null; } catch (e) { return null; } }
function _esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function _n(x) { return (x || 0).toLocaleString('es-PE'); }

var ICON = { asagi: '🌸', aria: '🖥️', daniel: '🗡️' };
var NOMBRE = { asagi: 'ASAGI', aria: 'ARIA', daniel: 'Daniel' };

function _cssUI() {
  if (typeof document === 'undefined' || document.getElementById('kodama-css')) return;
  var s = document.createElement('style'); s.id = 'kodama-css';
  s.textContent =
  '.kod{position:fixed;inset:0;z-index:9997;color:#F0F0F8;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"Rajdhani",system-ui,sans-serif;background:radial-gradient(900px 480px at 15% -10%,#1a0a14 0,transparent 60%),radial-gradient(760px 420px at 100% 110%,#170612 0,transparent 55%),#080408}'
  + '.kod .in{max-width:720px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-left,0px)) 44px max(14px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;gap:13px}'
  + '.kod .top{display:flex;align-items:center;gap:10px}'
  + '.kod .ttl{font-weight:800;font-size:clamp(20px,6vw,30px);letter-spacing:1px;display:flex;align-items:baseline;gap:8px}.kod .ttl .k{color:#DC143C;text-shadow:0 0 14px rgba(220,20,60,.55)}.kod .ttl .n{color:#FFD700}'
  + '.kod .x{margin-left:auto;background:#1c0e16;border:1px solid #3a1522;color:#F0F0F8;border-radius:8px;padding:7px 11px;font-size:15px;cursor:pointer}'
  + '.kod .msg{background:linear-gradient(90deg,rgba(255,215,0,.12),transparent);border:1px solid rgba(255,215,0,.38);border-radius:12px;padding:11px 13px;font-size:14px;color:#F0F0F8}'
  + '.kod .rec{display:flex;gap:10px;flex-wrap:wrap}.kod .r{flex:1;min-width:92px;border:1px solid #2a1820;border-radius:12px;background:#120810;padding:9px 11px;text-align:center}.kod .r b{display:block;font-size:clamp(16px,4.6vw,21px);color:#FFD700}.kod .r span{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#7b6b73}'
  + '.kod .card{border:1px solid #2a1820;border-radius:16px;background:linear-gradient(180deg,#120810,#100810);padding:14px}'
  + '.kod .ct{font-weight:700;font-size:14px;letter-spacing:.5px;margin-bottom:10px;color:#FFD700;display:flex;align-items:center;gap:7px}'
  + '.kod .party{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.kod .hero{border:1px solid #2a1820;border-radius:13px;background:#160812;padding:11px 7px;text-align:center}.kod .hero .ic{font-size:26px}.kod .hero .hn{font-weight:700;font-size:13px;margin-top:3px}.kod .hero .lv{font-size:11px;color:#FFD700;font-weight:700}.kod .hero .xp{height:5px;border-radius:3px;background:#241019;overflow:hidden;margin-top:6px}.kod .hero .xp>i{display:block;height:100%;background:linear-gradient(90deg,#DC143C,#FFD700)}.kod .hero .pw{font-size:10px;color:#7b6b73;margin-top:5px}'
  + '.kod .reg{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.kod .reg .bioma{flex:1;min-width:0}.kod .reg .bioma b{color:#F0F0F8;font-size:15px;display:block}.kod .reg .bioma span{font-size:12px;color:#7b6b73}'
  + '.kod .btn{font-weight:700;letter-spacing:.4px;border:1px solid #FFD700;background:linear-gradient(180deg,#DC143C,#7a0b20);color:#F0F0F8;border-radius:11px;padding:10px 14px;cursor:pointer;font:inherit}.kod .btn.alt{border-color:#FFD700;background:linear-gradient(180deg,#8a6a10,#3a2a06)}.kod .btn.red{border-color:#DC143C;background:linear-gradient(180deg,#8a1428,#3a0810)}.kod .btn:disabled{opacity:.5;cursor:default}'
  + '.kod .row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.kod .row>.btn{flex:1;min-width:120px}'
  + '.kod .regsel{display:flex;gap:7px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.kod .regsel::-webkit-scrollbar{display:none}.kod .rb{flex:none;border:1px solid #2a1820;background:#160812;color:#F0F0F8;border-radius:10px;padding:8px 11px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.kod .rb.on{border-color:#FFD700;color:#FFD700}'
  + '.kod .diaria{display:flex;align-items:center;gap:10px;border:1px solid rgba(255,215,0,.5);border-radius:13px;background:linear-gradient(100deg,rgba(220,20,60,.16),rgba(255,215,0,.08));padding:11px 13px}.kod .diaria .dt{flex:1;min-width:0}.kod .diaria .dt b{color:#FFD700;font-size:14px;display:block}.kod .diaria .dt span{font-size:12px;color:#cdbcc6}'
  + '.kod .mej{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.kod .mejb{border:1px solid #2a1820;border-radius:12px;background:#160812;padding:10px 7px;text-align:center;cursor:pointer;color:#F0F0F8;font:inherit}.kod .mejb:disabled{opacity:.45;cursor:default}.kod .mejb .mt{font-weight:700;font-size:13px;color:#FFD700}.kod .mejb .mv{font-size:11px;color:#9a8a95;margin:3px 0}.kod .mejb .mc{font-size:10.5px;color:#7b6b73}'
  + '.kod .foot{font-size:11.5px;color:#6b5560;text-align:center;line-height:1.5}';
  document.head.appendChild(s);
}

function _pintar() {
  if (!_capa) return;
  var MM = _MM(), s = _estado, reg = regionActual(s, MM), t = tasaHora(s, MM);
  var H = ['<div class="in">'];
  H.push('<div class="top"><div class="ttl"><span class="k">木</span><span class="n">KODAMA</span></div><button class="x" data-k="cerrar">✕</button></div>');
  if (_msg) H.push('<div class="msg">' + _esc(_msg) + '</div>');
  // recursos
  var rec = s.recursos || {};
  H.push('<div class="rec"><div class="r"><b>' + _n(rec.esencia) + '</b><span>Esencia</span></div><div class="r"><b>' + _n(rec.oro) + '</b><span>Oro</span></div><div class="r"><b>' + _n(rec.reliquias) + '</b><span>Reliquias</span></div></div>');
  // recompensa diaria (racha)
  var dDisp = diariaDisponible(s, Date.now());
  var racha = (s.diaria && s.diaria.racha) || 0;
  var rachaTxt = racha ? ('racha ' + racha + ' día' + (racha === 1 ? '' : 's')) : 'empieza tu racha';
  H.push('<div class="diaria"><div class="dt"><b>🎁 Recompensa diaria</b><span>' + (dDisp ? 'disponible hoy · ' + rachaTxt : 'vuelve mañana · ' + rachaTxt) + '</span></div>'
    + '<button class="btn' + (dDisp ? '' : ' alt') + '" data-k="diaria"' + (dDisp ? '' : ' disabled') + '>' + (dDisp ? 'Reclamar' : 'Reclamada') + '</button></div>');
  // equipo
  H.push('<div class="card"><div class="ct">⚔ Tu equipo · explora solo mientras no estás</div><div class="party">');
  HEROES.forEach(function (k) {
    var h = s.heroes[k] || { nivel: 1, xp: 0 };
    H.push('<div class="hero"><div class="ic">' + ICON[k] + '</div><div class="hn">' + NOMBRE[k] + '</div><div class="lv">Nv ' + h.nivel + '</div>'
      + '<div class="xp"><i style="width:' + Math.round((h.xp / XP_NIVEL) * 100) + '%"></i></div><div class="pw">poder ' + _n(poder(h)) + '</div></div>');
  });
  H.push('</div>');
  if (s.aria_victorias) { var u = s.aria_ultima; H.push('<div style="margin-top:9px;font-size:11.5px;color:#9a8a95;text-align:center">🖥️ ARIA juega sola en la PC: ' + _n(s.aria_victorias) + ' victoria' + (s.aria_victorias === 1 ? '' : 's') + (u ? ' · última: ' + (u.gana ? '🏆' : '✖') + ' vs ' + _esc(u.enemigo) : '') + '</div>'); }
  H.push('</div>');
  // árbol de mejoras (reliquias + oro suben a TODO el equipo)
  var ML = { atk: '⚔ Ataque', hp: '❤ Vida', spd: '⚡ Velocidad' };
  H.push('<div class="card"><div class="ct">🔧 Mejoras del equipo · gasta oro + reliquias</div><div class="mej">');
  MEJORAS.forEach(function (cu) {
    var pm = puedeMejorar(s, cu), tier = (s.mejoras || {})[cu] || 0;
    var cTxt = pm.costo ? (_n(pm.costo.oro) + ' oro · ' + _n(pm.costo.reliquias) + ' rel.') : 'máximo';
    H.push('<button class="mejb" data-k="mejora" data-id="' + cu + '"' + (pm.ok ? '' : ' disabled') + '>'
      + '<div class="mt">' + ML[cu] + '</div><div class="mv">nivel ' + tier + '/' + MEJORA_MAX + '</div><div class="mc">' + cTxt + '</div></button>');
  });
  H.push('</div></div>');
  // región actual + explorar
  H.push('<div class="card"><div class="ct">🗺 Región · ' + (reg ? _esc(reg.nombre) : '—') + '</div>'
    + '<div class="reg"><div class="bioma"><b>' + _esc(reg ? (reg.bioma || 'Tierra incógnita') : '—') + '</b><span>rinde ~' + _n(t.esencia) + ' esencia/h · poder equipo ' + _n(poderEquipo(s.heroes)) + '</span></div>'
    + '<button class="btn" data-k="explorar">Explorar ⚔</button></div>');
  // jefe semanal de la región
  if (jefeDisponible(s, reg, Date.now())) H.push('<div class="row" style="margin-top:9px"><button class="btn red" data-k="jefe">👑 Jefe semanal de esta región</button></div>');
  else H.push('<div style="margin-top:8px;font-size:11.5px;color:#7b6b73;text-align:center">👑 Jefe semanal ya derrotado aquí · vuelve la próxima semana</div>');
  // selector de región
  var rs = regiones(s, MM);
  H.push('<div class="regsel">' + rs.map(function (r) { return '<button class="rb' + (reg && r.id === reg.id ? ' on' : '') + '" data-k="reg" data-id="' + r.id + '">' + _esc(r.nombre) + '</button>'; }).join('') + '</div></div>');
  // expedición
  H.push('<div class="card"><div class="ct">🧭 Expedición · botín grande con el tiempo</div>');
  if (s.exped) {
    if (expedicionLista(s, Date.now())) H.push('<div class="row"><button class="btn alt" data-k="cobrar-exp">Reclamar botín de la expedición 🎁</button></div>');
    else { var falta = Math.ceil((s.exped.dura - (Date.now() - s.exped.iniciada)) / 60000); H.push('<div class="reg"><div class="bioma"><b>En curso…</b><span>vuelve en ~' + falta + ' min por un botín grande</span></div></div>'); }
  } else {
    H.push('<div class="row"><button class="btn" data-k="exp-4">Mandar al equipo 4 h</button><button class="btn alt" data-k="exp-8">Expedición larga 8 h</button></div>');
  }
  H.push('</div>');
  H.push('<div class="foot">Mundo abierto compartido con ARIA (mismo mapa en la PC). El equipo explora solo; vuelve y cobra. 木 KODAMA · progreso guardado en este teléfono.</div></div>');
  _capa.innerHTML = H.join('');
}

function cerrarUI() { if (_capa && _capa.parentNode) _capa.remove(); _capa = null; }

function abrir() {
  if (typeof document === 'undefined') return;
  var MM = _MM();
  var s = _cargar();
  s.heroes = sincronizarAsagi(s.heroes, _nivelAsagi());
  // cobrar progreso idle acumulado
  var c = cobrar(s, Date.now(), MM); s = c.estado; _ganadoIni = c.ganado;
  _estado = s; _guardar(s);
  _msg = (c.ganado && (c.ganado.esencia > 0 || c.ganado.xp > 0))
    ? ('Mientras no estabas (' + c.ganado.horas.toFixed(1) + ' h' + (c.ganado.topado ? ', al tope' : '') + '): +' + _n(c.ganado.esencia) + ' esencia, +' + _n(c.ganado.xp) + ' xp. ¡Tu equipo siguió explorando!')
    : 'Tu equipo está listo. Explora o manda una expedición.';
  _cssUI(); cerrarUI();
  _capa = document.createElement('div'); _capa.className = 'kod'; document.body.appendChild(_capa);
  _pintar();
  _capa.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-k]'); if (!el) return;
    var k = el.getAttribute('data-k'), MM = _MM();
    if (k === 'cerrar') { cerrarUI(); return; }
    if (k === 'reg') { _estado.region = _idReg(el.getAttribute('data-id')); _guardar(_estado); _msg = ''; _pintar(); return; }
    if (k === 'explorar') { _batalla(false); return; }
    if (k === 'jefe') { _batalla(true); return; }
    if (k === 'diaria') { var rd = reclamarDiaria(_estado, Date.now()); if (!rd.ya) { _estado = rd.estado; _msg = '🎁 Recompensa diaria (racha ' + rd.racha + '): +' + _n(rd.ganado.oro) + ' oro, +' + _n(rd.ganado.esencia) + ' esencia, +' + _n(rd.ganado.reliquias) + ' reliquias.' + (rd.sello ? '\n' + rd.sello.icono + ' Sello: ' + rd.sello.nombre + '.' : '') + (rd.carta ? '\n💌 ' + rd.carta : '') + _subirVinculo(); _guardar(_estado); _pintar(); } return; }
    if (k === 'mejora') { var mr = mejorar(_estado, el.getAttribute('data-id')); if (mr.ok) { _estado = mr.estado; _msg = 'Mejora aplicada: ' + el.getAttribute('data-id') + ' → nivel ' + mr.tier + '.'; } else { _msg = (mr.razon === 'max') ? 'Esa mejora ya está al máximo.' : 'Te faltan recursos para esa mejora (oro + reliquias).'; } _guardar(_estado); _pintar(); return; }
    if (k === 'exp-4' || k === 'exp-8') { var reg = regionActual(_estado, MM); _estado = iniciarExpedicion(_estado, reg ? reg.id : null, Date.now(), (k === 'exp-8' ? 8 : 4) * 3.6e6); _guardar(_estado); _msg = 'Expedición en marcha. Vuelve más tarde por un botín grande.'; _pintar(); return; }
    if (k === 'cobrar-exp') { var ce = cobrarExpedicion(_estado, Date.now(), MM); _estado = ce.estado; if (ce.ganado) _msg = 'Botín de expedición: +' + _n(ce.ganado.esencia) + ' esencia, +' + _n(ce.ganado.oro) + ' oro, +' + _n(ce.ganado.reliquias) + ' reliquias.'; _guardar(_estado); _pintar(); return; }
  });
}
// convierte el id del botón (string) al tipo real del POI (número o string)
function _idReg(v) { var n = Number(v); return (String(n) === String(v)) ? n : v; }

// ====================== ARTE Y COMBATE ANIMADO (canvas, sin librerías) ======================
// Sprites PROCEDURALES en la paleta fija (tintes de carmesí/oro/papel/negro). Canvas 2D con
// suavizado apagado y coordenadas enteras (nítido), tiempo real para velocidad consistente.
var _rect = function (c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
function _circ(c, x, y, r, col) { if (col) c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
function _rrect(c, x, y, w, h, r, col) { if (col) c.fillStyle = col; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); }

function _dibHeroe(c, k, x, y, sc, fx) {
  fx = fx || {};
  c.save(); c.translate(x + (fx.dx || 0), y + (fx.dy || 0));
  if (fx.caido) c.globalAlpha = 0.32;
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, 7 * sc, 2.1 * sc, 0, 0, 6.2832); c.fill();
  if (k === 'asagi') {
    _rrect(c, -5 * sc, -16 * sc, 10 * sc, 14 * sc, 2 * sc, '#DC143C');
    _rect(c, -5 * sc, -9 * sc, 10 * sc, 1.6 * sc, '#8a1428');
    _rect(c, -1 * sc, -16 * sc, 2 * sc, 14 * sc, 'rgba(255,215,0,.5)');
    _circ(c, 0, -18 * sc, 4 * sc, '#F0F0F8');
    for (var a = 0; a < 5; a++) { var an = a / 5 * 6.2832; _circ(c, Math.cos(an) * 3.6 * sc, -21.5 * sc + Math.sin(an) * 3.6 * sc, 1.9 * sc, '#ff9ab0'); }
    _circ(c, 0, -21.5 * sc, 1.5 * sc, '#FFD700');
    _rect(c, -2.2 * sc, -19 * sc, 1.1 * sc, 1.5 * sc, '#080408'); _rect(c, 1.1 * sc, -19 * sc, 1.1 * sc, 1.5 * sc, '#080408');
  } else if (k === 'aria') {
    _rrect(c, -4 * sc, -11 * sc, 8 * sc, 10 * sc, 1.5 * sc, '#9a8a95');
    _rrect(c, -6 * sc, -22 * sc, 12 * sc, 10 * sc, 2 * sc, '#FFD700');
    _rect(c, -4.6 * sc, -20.5 * sc, 9.2 * sc, 7 * sc, '#140810');
    _circ(c, -2 * sc, -17.5 * sc, 1.1 * sc, '#DC143C'); _circ(c, 2 * sc, -17.5 * sc, 1.1 * sc, '#DC143C');
    _rect(c, -2.6 * sc, -15 * sc, 5.2 * sc, 0.9 * sc, '#DC143C');
    _rect(c, -1 * sc, -12 * sc, 2 * sc, 1.5 * sc, '#b9960a');
  } else {
    _rrect(c, -5 * sc, -15 * sc, 10 * sc, 13 * sc, 2 * sc, '#DC143C');
    _rect(c, -5 * sc, -15 * sc, 10 * sc, 3 * sc, '#8a1428');
    _circ(c, 0, -17.5 * sc, 4 * sc, '#F0F0F8');
    _rrect(c, -4.2 * sc, -21.5 * sc, 8.4 * sc, 5 * sc, 1.5 * sc, '#FFD700');
    _rect(c, -4.2 * sc, -17.5 * sc, 8.4 * sc, 1.4 * sc, '#b9960a');
    _rect(c, -2 * sc, -17.6 * sc, 4 * sc, 1.6 * sc, '#080408');
    _rect(c, 5.2 * sc, -20 * sc, 1.6 * sc, 16 * sc, '#FFD700');
    _rect(c, 4.2 * sc, -5 * sc, 3.6 * sc, 2 * sc, '#8a1428');
  }
  if (fx.flash > 0) { c.globalAlpha = fx.flash * 0.75; c.globalCompositeOperation = 'lighter'; _circ(c, 0, -12 * sc, 9 * sc, '#F0F0F8'); }
  c.restore();
}

function _dibEnemigo(c, fam, x, y, sc, fx) {
  fx = fx || {};
  var P = { void: ['#1c0e16', '#FFD700'], shrine: ['#F0F0F8', '#DC143C'], golem: ['#8a1428', '#FFD700'],
    espiritu: ['#e9c0cc', '#DC143C'], bestia: ['#5a0e1c', '#FFD700'], guardian: ['#b9960a', '#DC143C'], sombra: ['#080408', '#DC143C'] };
  var col = P[fam] || P.sombra, base = col[0], ac = col[1];
  c.save(); c.translate(x + (fx.dx || 0), y + (fx.dy || 0));
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 0, 13 * sc, 3.2 * sc, 0, 0, 6.2832); c.fill();
  // cuerpo (forma según familia)
  if (fam === 'golem' || fam === 'guardian') { _rrect(c, -11 * sc, -24 * sc, 22 * sc, 23 * sc, 3 * sc, base); _rect(c, -11 * sc, -14 * sc, 22 * sc, 1.6 * sc, ac); _rect(c, -3 * sc, -24 * sc, 1.6 * sc, 23 * sc, 'rgba(255,215,0,.25)'); }
  else { _circ(c, 0, -13 * sc, 12.5 * sc, base); _circ(c, 0, -24 * sc, 6 * sc, base); }
  if (fam === 'void') { c.strokeStyle = ac; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -13 * sc, 14 * sc, 0, 6.2832); c.stroke(); }
  // ojos
  var ey = fam === 'golem' || fam === 'guardian' ? -15 * sc : -15 * sc;
  _circ(c, -4.5 * sc, ey, 2.4 * sc, ac); _circ(c, 4.5 * sc, ey, 2.4 * sc, ac);
  _circ(c, -4.5 * sc, ey, 1 * sc, '#080408'); _circ(c, 4.5 * sc, ey, 1 * sc, '#080408');
  // boca/colmillos
  if (fam === 'bestia' || fam === 'sombra') { for (var i = -2; i <= 2; i++) { _rect(c, i * 3 * sc - 0.7 * sc, -8 * sc, 1.4 * sc, 2.4 * sc, '#F0F0F8'); } }
  else { _rect(c, -4 * sc, -8 * sc, 8 * sc, 1.4 * sc, ac); }
  if (fx.flash > 0) { c.globalAlpha = fx.flash * 0.8; c.globalCompositeOperation = 'lighter'; _circ(c, 0, -14 * sc, 15 * sc, '#F0F0F8'); }
  c.restore();
}

function _fondoBioma(c, fam, W, Hh) {
  var cielos = { void: ['#140820', '#080408'], shrine: ['#1a0a14', '#080408'], golem: ['#1c0a0a', '#080408'],
    espiritu: ['#0e1410', '#080408'], bestia: ['#120a10', '#080408'], guardian: ['#1a140a', '#080408'], sombra: ['#100810', '#080408'] };
  var cc = cielos[fam] || cielos.sombra;
  var g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, cc[0]); g.addColorStop(1, cc[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, Hh);
  // luna/sol tenue
  _circ(c, W * 0.78, Hh * 0.26, 16, 'rgba(255,215,0,.10)');
  // suelo
  var gy = Hh * 0.78; _rect(c, 0, gy, W, Hh - gy, 'rgba(8,4,8,.85)');
  c.strokeStyle = 'rgba(220,20,60,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
}

function _barra(c, x, y, w, frac, label, grande) {
  _rect(c, x, y, w, grande ? 7 : 4, '#241019');
  var col = frac > 0.5 ? '#FFD700' : (frac > 0.22 ? '#DC143C' : '#8a1428');
  _rect(c, x, y, Math.max(0, w * frac), grande ? 7 : 4, col);
  c.strokeStyle = 'rgba(240,240,248,.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w, (grande ? 7 : 4));
  if (label) { c.fillStyle = '#F0F0F8'; c.font = (grande ? 'bold 9px' : '8px') + ' "Rajdhani",system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(label, x, y - 2); }
}

var POS = { asagi: { x: 42, y: 118 }, aria: { x: 72, y: 138 }, daniel: { x: 100, y: 122 }, enemigo: { x: 232, y: 128 } };

function _batalla(jefe) {
  if (typeof document === 'undefined') return;
  _cssBat();
  var MM = _MM(), s = _estado;
  var res = combate(s, Date.now(), MM, jefe ? { jefe: true } : null);
  var fam = res.enemigo.sprite;
  var reduce = false; try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var ov = document.createElement('div'); ov.className = 'kodbat'; document.body.appendChild(ov);
  ov.innerHTML = '<div class="kb-in"><div class="kb-title">⚔ ' + _esc(res.enemigo.nombre) + ' · ' + _esc(res.region ? res.region.nombre : '') + '</div>'
    + '<canvas id="kb-cv"></canvas><div id="kb-log" class="kb-log"></div>'
    + '<div class="kb-row"><button id="kb-skip" class="btn alt">Saltar ⏩</button></div></div>';
  var cv = ov.querySelector('#kb-cv');
  var LW = 320, LH = 190, dpr = Math.min(2, (window.devicePixelRatio || 1));
  cv.width = LW * dpr; cv.height = LH * dpr;
  var c = cv.getContext('2d', { alpha: false }); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = false;
  var logEl = ov.querySelector('#kb-log');

  var maxHp = { enemigo: res.enemigo.hpMax }; res.equipoFin.forEach(function (h) { maxHp[h.k] = h.hpMax; });
  var disp = {}; for (var kk in maxHp) disp[kk] = maxHp[kk];
  var flotas = [], caidos = {};
  var ev = res.eventos, idx = 0, fromHp = {}, toHp = {}, evT0 = 0, started = false, terminado = false;
  for (var q in disp) { fromHp[q] = disp[q]; toHp[q] = disp[q]; }

  function _durEv(e) { if (reduce) return 0; if (e.tipo === 'fin') return 120; if (e.tipo === 'cae') return 240; return 430; }
  function _log(txt) { var d = document.createElement('div'); d.textContent = txt; logEl.appendChild(d); logEl.scrollTop = logEl.scrollHeight; while (logEl.children.length > 30) logEl.removeChild(logEl.firstChild); }
  function _arranca(e) {
    for (var q in disp) { fromHp[q] = disp[q]; toHp[q] = (e.hp && e.hp[q] != null) ? e.hp[q] : disp[q]; }
    if (e.tipo === 'golpe' || (e.tipo === 'habilidad' && e.dano)) {
      var qn = e.crit ? '¡CRÍTICO! ' : ''; var nom = e.de === 'enemigo' ? res.enemigo.nombre : (H_NOMBRE[e.de] || e.de);
      flotas.push({ x: POS[e.a] ? POS[e.a].x : 232, y: (POS[e.a] ? POS[e.a].y : 128) - 56, txt: '-' + e.dano, col: e.crit ? '#FFD700' : '#DC143C', age: 0, big: e.crit });
      _log((e.hab ? '✦ ' : '') + qn + nom + (e.hab === 'golpe doble' ? ' usa golpe doble' : '') + ' → ' + e.dano + (e.absorbido ? ' (escudo −' + e.absorbido + ')' : ''));
    } else if (e.tipo === 'habilidad' && e.cura) {
      flotas.push({ x: POS[e.a].x, y: POS[e.a].y - 56, txt: '+' + e.cura, col: '#FFD700', age: 0 });
      _log('✦ ' + (H_NOMBRE[e.de]) + ' cura a ' + (H_NOMBRE[e.a]) + ' +' + e.cura);
    } else if (e.tipo === 'habilidad' && e.escudo != null) {
      flotas.push({ x: 71, y: 70, txt: 'escudo', col: '#FFD700', age: 0 });
      _log('✦ ' + (H_NOMBRE[e.de]) + ' alza un escudo para el equipo');
    } else if (e.tipo === 'cae') { caidos[e.a] = true; _log('✖ ' + (H_NOMBRE[e.a]) + ' cae'); }
  }

  function _dibuja(now) {
    _fondoBioma(c, fam, LW, LH);
    // interpolar hp
    var e = ev[idx] || ev[ev.length - 1];
    var el = now - evT0, D = _durEv(e), f = D ? Math.min(1, el / D) : 1;
    for (var q in disp) disp[q] = fromHp[q] + (toHp[q] - fromHp[q]) * f;
    // fx de ataque: actor salta hacia el objetivo, objetivo destella
    var fxE = {}, dir;
    if (e && (e.tipo === 'golpe' || (e.tipo === 'habilidad' && (e.dano || e.cura)))) {
      var actor = e.de, obj = e.a, lung = Math.sin(Math.min(1, f * 2) * 3.1416) * 9;
      if (actor && POS[actor] && POS[obj]) { dir = POS[obj].x > POS[actor].x ? 1 : -1; fxE[actor] = { dx: dir * lung }; }
      if (f < 0.5 && e.dano) fxE[obj] = Object.assign(fxE[obj] || {}, { flash: 1 - f * 2 });
    }
    // enemigo (no se dibuja si fue derrotado)
    var eF = fxE.enemigo || {}; if (disp.enemigo <= maxHp.enemigo * 0.12) eF = Object.assign({}, eF, { caido: true });
    if (disp.enemigo > 0.5) _dibEnemigo(c, fam, POS.enemigo.x, POS.enemigo.y, 2.0, eF);
    _barra(c, POS.enemigo.x - 46, 20, 92, Math.max(0, disp.enemigo) / maxHp.enemigo, res.enemigo.nombre, true);
    // héroes
    HEROES.forEach(function (k) { if (!POS[k]) return; var hf = fxE[k] || {}; if (caidos[k]) hf = Object.assign({}, hf, { caido: true });
      _dibHeroe(c, k, POS[k].x, POS[k].y, 2.0, hf);
      _barra(c, POS[k].x - 16, POS[k].y + 6, 32, Math.max(0, disp[k]) / maxHp[k], H_NOMBRE[k]); });
    // números flotantes
    for (var i = flotas.length - 1; i >= 0; i--) { var fl = flotas[i]; fl.age += 1; c.globalAlpha = Math.max(0, 1 - fl.age / 38); c.fillStyle = fl.col; c.font = 'bold ' + (fl.big ? 15 : 12) + 'px "Rajdhani",system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(fl.txt, fl.x, fl.y - fl.age * 0.7); c.globalAlpha = 1; if (fl.age > 40) flotas.splice(i, 1); }
  }

  function _fin() {
    terminado = true;
    _estado.recursos.esencia = (_estado.recursos.esencia || 0) + res.botinEsencia;
    if (res.botinReliquias) _estado.recursos.reliquias = (_estado.recursos.reliquias || 0) + res.botinReliquias;
    _estado.heroes = repartirXp(_estado.heroes, res.xp);
    if (res.jefe && res.gana) _estado = marcarJefe(_estado, res.region, Date.now());
    _estado = registrarDataset(_estado, entradaDataset(_estado, Object.assign({ t: Date.now() }, res), 'daniel'));
    _guardar(_estado);
    var relTxt = res.botinReliquias ? (', +' + _n(res.botinReliquias) + ' reliquias') : '';
    _msg = res.gana ? ('¡Victoria sobre ' + res.enemigo.nombre + '! +' + _n(res.botinEsencia) + ' esencia' + relTxt + ', +' + _n(res.xp) + ' xp (' + res.turnos + ' turnos).')
      : (res.enemigo.nombre + ' te venció. Sube de nivel usando a ASAGI/ARIA, mejora el equipo o prueba otra región. +' + _n(res.xp) + ' xp.');
    var banner = document.createElement('div'); banner.className = 'kb-fin ' + (res.gana ? 'win' : 'lose');
    banner.innerHTML = '<div class="kb-fin-t">' + (res.gana ? '🏆 ¡VICTORIA!' : '☠ Derrota') + '</div>'
      + '<div class="kb-fin-s">' + (res.gana ? '+' + _n(res.botinEsencia) + ' esencia' + (res.botinReliquias ? ' · +' + _n(res.botinReliquias) + ' reliquias' : '') + ' · +' + _n(res.xp) + ' xp' : '+' + _n(res.xp) + ' xp') + '</div>'
      + '<button class="btn" id="kb-cont">Continuar</button>';
    ov.querySelector('.kb-in').appendChild(banner);
    banner.querySelector('#kb-cont').addEventListener('click', function () { if (ov.parentNode) ov.remove(); _pintar(); });
  }

  var raf;
  function _loop(now) {
    if (!started) { started = true; evT0 = now; _arranca(ev[0]); }
    _dibuja(now);
    var e = ev[idx], D = _durEv(e);
    if ((now - evT0) >= D + (reduce ? 0 : 60)) {
      idx++;
      if (idx >= ev.length) { if (!terminado) _fin(); cancelAnimationFrame(raf); return; }
      evT0 = now; _arranca(ev[idx]);
    }
    raf = requestAnimationFrame(_loop);
  }
  function _saltar() { if (terminado) return; var last = ev[ev.length - 1].hp; idx = ev.length - 1; evT0 = performance.now() - 99999; for (var q in disp) { disp[q] = (last[q] != null ? last[q] : disp[q]); fromHp[q] = disp[q]; toHp[q] = disp[q]; } flotas.length = 0; cancelAnimationFrame(raf); _dibuja(performance.now()); _fin(); }
  ov.querySelector('#kb-skip').addEventListener('click', _saltar);
  ov.addEventListener('click', function (e) { if (e.target === ov) { /* no cerrar tocando fuera durante batalla */ } });
  raf = requestAnimationFrame(_loop);
}

function _cssBat() {
  if (typeof document === 'undefined' || document.getElementById('kodbat-css')) return;
  var st = document.createElement('style'); st.id = 'kodbat-css';
  st.textContent =
  '.kodbat{position:fixed;inset:0;z-index:9998;background:rgba(8,4,8,.92);display:flex;align-items:center;justify-content:center;padding:calc(10px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-left,0px)) 14px max(12px,env(safe-area-inset-right,0px))}'
  + '.kodbat .kb-in{width:100%;max-width:540px;display:flex;flex-direction:column;gap:9px;align-items:stretch}'
  + '.kodbat .kb-title{font-weight:800;color:#FFD700;font-size:15px;letter-spacing:.5px;text-align:center;font-family:"Rajdhani",system-ui,sans-serif}'
  + '.kodbat #kb-cv{width:100%;max-width:540px;aspect-ratio:320/190;border:1px solid #2a1820;border-radius:14px;background:#080408;image-rendering:pixelated;display:block}'
  + '.kodbat .kb-log{height:74px;overflow-y:auto;border:1px solid #2a1820;border-radius:10px;background:#100810;padding:7px 10px;font:12.5px "Rajdhani",system-ui,sans-serif;color:#cdbcc6;line-height:1.45;scrollbar-width:none}.kodbat .kb-log::-webkit-scrollbar{display:none}'
  + '.kodbat .kb-row{display:flex;justify-content:center}'
  + '.kodbat .btn{font-weight:700;border:1px solid #FFD700;background:linear-gradient(180deg,#DC143C,#7a0b20);color:#F0F0F8;border-radius:11px;padding:10px 18px;cursor:pointer;font:inherit;font-family:"Rajdhani",system-ui,sans-serif}.kodbat .btn.alt{border-color:#FFD700;background:linear-gradient(180deg,#8a6a10,#3a2a06)}'
  + '.kodbat .kb-fin{margin-top:4px;border:1px solid #FFD700;border-radius:14px;background:linear-gradient(180deg,#1c0610,#110810);padding:14px;text-align:center;animation:kbpop .4s ease-out}'
  + '.kodbat .kb-fin.lose{border-color:#8a1428}.kodbat .kb-fin-t{font-weight:800;font-size:22px;color:#FFD700;letter-spacing:1px}.kodbat .kb-fin.lose .kb-fin-t{color:#DC143C}.kodbat .kb-fin-s{font-size:14px;color:#F0F0F8;margin:4px 0 10px}'
  + '@keyframes kbpop{0%{transform:scale(.8);opacity:0}100%{transform:scale(1);opacity:1}}';
  document.head.appendChild(st);
}

var API = {
  SEED: SEED, CAP_HORAS: CAP_HORAS, XP_NIVEL: XP_NIVEL, NIVEL_MAX: NIVEL_MAX, HEROES: HEROES,
  rnd: rnd, poder: poder, poderEquipo: poderEquipo, repartirXp: repartirXp,
  riqueza: riqueza, regiones: regiones, regionActual: regionActual, tasaHora: tasaHora,
  progresoOffline: progresoOffline, cobrar: cobrar, oleada: oleada,
  combate: combate, enemigoDe: enemigoDe, statsHeroe: statsHeroe, familiaEnemigo: familiaEnemigo,
  H_NOMBRE: H_NOMBRE, H_HAB: H_HAB,
  iniciarExpedicion: iniciarExpedicion, expedicionLista: expedicionLista, cobrarExpedicion: cobrarExpedicion,
  sincronizarAsagi: sincronizarAsagi, sincronizarAria: sincronizarAria, nuevoEstado: nuevoEstado,
  payloadSync: payloadSync, fusionar: fusionar,
  MEJORAS: MEJORAS, MEJORA_MAX: MEJORA_MAX,
  costoMejora: costoMejora, puedeMejorar: puedeMejorar, mejorar: mejorar,
  diariaDisponible: diariaDisponible, reclamarDiaria: reclamarDiaria, cartaDiaria: cartaDiaria, sello: sello,
  jefeDisponible: jefeDisponible, claveJefe: claveJefe, marcarJefe: marcarJefe,
  entradaDataset: entradaDataset, registrarDataset: registrarDataset, fusionarDataset: fusionarDataset,
  abrir: abrir, cerrar: cerrarUI
};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiKodama = API;

})();
