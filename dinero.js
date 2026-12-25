// ASAGI - Dinero: conecta las automatizaciones con las apps del celular para AYUDARTE a ganar
// dinero de forma HONESTA y que no te meta en problemas.
//  • Detecta las apps de dinero que tienes instaladas (banca, pagos, cripto, freelance, ventas, recompensas).
//  • Dice, por cada una, qué SÍ puede hacer ASAGI (abrir, recordarte, llevar la cuenta, ARIA te redacta) y qué NO.
//  • Trae el plan de monetización de AURA (sitio de anime + KODAMA + AdSense/afiliados).
// Importante y honesto: ASAGI NO juega ni hace clics por ti en apps de recompensas (RollerCoin y parecidas).
//  Automatizar esos juegos rompe sus reglas → te banean y pierdes lo ganado. No es ingreso de verdad.
//  Para lo público (publicar, enviar, pagar, vender) siempre te pide confirmación. Comandos: «dinero», «mis apps de dinero», «plan de dinero».
(function () {
'use strict';

// Catálogo: patrones (en paquete o nombre) -> categoría. Enfocado en Perú + global.
var APPS = [
  { c: 'banca', nombre: 'Yape', pat: ['yape'] },
  { c: 'banca', nombre: 'Plin', pat: ['plin'] },
  { c: 'banca', nombre: 'BCP', pat: ['viabcp', 'com.bcp'] },
  { c: 'banca', nombre: 'Interbank', pat: ['interbank'] },
  { c: 'banca', nombre: 'BBVA', pat: ['bbva'] },
  { c: 'banca', nombre: 'Scotiabank', pat: ['scotiabank', 'scotia'] },
  { c: 'banca', nombre: 'Mibanco / Caja', pat: ['mibanco', 'caja '] },
  { c: 'pagos', nombre: 'PayPal', pat: ['paypal'] },
  { c: 'pagos', nombre: 'Mercado Pago', pat: ['mercadopago', 'mercado pago'] },
  { c: 'pagos', nombre: 'Payoneer', pat: ['payoneer'] },
  { c: 'pagos', nombre: 'Wise', pat: ['wise', 'transferwise'] },
  { c: 'cripto', nombre: 'Binance', pat: ['binance'] },
  { c: 'cripto', nombre: 'Coinbase', pat: ['coinbase'] },
  { c: 'cripto', nombre: 'Lemon', pat: ['lemon'] },
  { c: 'cripto', nombre: 'Belo', pat: ['belo'] },
  { c: 'cripto', nombre: 'Trust Wallet', pat: ['trustwallet', 'trust wallet'] },
  { c: 'cripto', nombre: 'MetaMask', pat: ['metamask'] },
  { c: 'freelance', nombre: 'Upwork', pat: ['upwork'] },
  { c: 'freelance', nombre: 'Fiverr', pat: ['fiverr'] },
  { c: 'freelance', nombre: 'Workana', pat: ['workana'] },
  { c: 'freelance', nombre: 'Freelancer', pat: ['freelancer'] },
  { c: 'ventas', nombre: 'Mercado Libre', pat: ['mercadolibre', 'mercado libre'] },
  { c: 'ventas', nombre: 'Facebook (Marketplace)', pat: ['com.facebook.katana'] },
  { c: 'ventas', nombre: 'OLX', pat: ['olx'] },
  { c: 'recompensas', nombre: 'RollerCoin', pat: ['rollercoin'] },
  { c: 'recompensas', nombre: 'app de recompensas', pat: ['swagbucks', 'attapoll', 'timebucks', 'earn money', 'gana dinero', 'reward'] }
];

// Qué puede hacer ASAGI con cada categoría (honesto). `no` = lo que NO hará y por qué.
var CATS = {
  banca: { nombre: 'Banca', icono: '🏦', hacer: ['abrir la app cuando lo pidas', 'recordarte revisar saldo o pagos del mes', 'anotar tus ingresos y gastos para llevar la cuenta'], no: 'mover, pagar ni transferir dinero sin tu confirmación' },
  pagos: { nombre: 'Pagos / billetera', icono: '💳', hacer: ['abrir la app', 'recordarte cobros y vencimientos', 'llevar la cuenta de lo que entra'], no: 'enviar ni pagar por ti sin que lo confirmes' },
  cripto: { nombre: 'Cripto', icono: '🪙', hacer: ['abrir la app', 'seguir el precio de una moneda', 'recordarte revisar'], no: 'comprar, vender, operar ni enviar cripto (eso lo haces tú)' },
  freelance: { nombre: 'Trabajo freelance', icono: '💼', hacer: ['ARIA te redacta propuestas y mensajes a clientes', 'recordarte entregas y seguimientos', 'ordenar tus clientes y cobros'], no: 'postular ni cobrar por ti sin tu OK' },
  ventas: { nombre: 'Ventas / marketplace', icono: '🛒', hacer: ['ARIA te arma los anuncios, títulos y descripciones', 'recordarte responder a compradores', 'llevar tus ventas'], no: 'publicar ni vender sin tu confirmación' },
  recompensas: { nombre: 'Recompensas / juegos para ganar', icono: '🎮', hacer: ['abrirla y recordarte entrar tú mismo', 'llevar la cuenta de lo que acumulas'], no: 'jugar ni hacer clics por ti: automatizar esos juegos ROMPE sus reglas, te banean y pierdes lo ganado' }
};

var ORDEN = ['banca', 'pagos', 'cripto', 'freelance', 'ventas', 'recompensas'];

function _lower(a) { return (String(a && a.label || '') + ' ' + String(a && a.package || '')).toLowerCase(); }

// PURO: ¿qué app de dinero del catálogo coincide con esta app instalada? -> {nombre,c} o null.
function clasificar(app) {
  var s = _lower(app);
  for (var i = 0; i < APPS.length; i++) {
    for (var j = 0; j < APPS[i].pat.length; j++) {
      if (s.indexOf(APPS[i].pat[j]) >= 0) return { nombre: APPS[i].nombre, c: APPS[i].c };
    }
  }
  return null;
}

// PURO: de la lista de apps instaladas, saca las de dinero (dedup por nombre del catálogo).
function detectar(apps) {
  var out = [], visto = {};
  (apps || []).forEach(function (a) {
    var m = clasificar(a);
    if (m && !visto[m.nombre]) { visto[m.nombre] = 1; out.push({ label: a.label || m.nombre, package: a.package || '', nombre: m.nombre, c: m.c }); }
  });
  return out;
}

// PURO: texto de análisis honesto de lo detectado.
function analizar(det) {
  if (!det || !det.length) {
    return '💰 No veo apps de dinero instaladas (banca, pagos, cripto, freelance, ventas).\n' +
      'Si instalas una (p. ej. Yape, PayPal o una de freelance), la detecto y te digo cómo la aprovecho.\n\n' + plan();
  }
  var porCat = {};
  det.forEach(function (d) { (porCat[d.c] = porCat[d.c] || []).push(d.nombre); });
  var lineas = ['💰 Tus apps de dinero y qué puedo hacer con cada una:'];
  ORDEN.forEach(function (c) {
    if (!porCat[c]) return;
    var k = CATS[c];
    lineas.push('\n' + k.icono + ' ' + k.nombre + ': ' + porCat[c].join(', '));
    lineas.push('   ✓ ' + k.hacer.join('\n   ✓ '));
    lineas.push('   ✗ No: ' + k.no + '.');
  });
  lineas.push('\n' + plan());
  return lineas.join('\n');
}

// PURO: el plan de monetización de AURA (legal y que de verdad paga).
function plan() {
  return ['💡 Lo que SÍ paga y es legal (plan AURA):',
    '1) Sitio de nicho de anime (noticias + rankings) en GitHub Pages, con AdSense + afiliados. ARIA escribe el contenido solo.',
    '2) KODAMA (ya empezado): el juego atrae gente al sitio y de paso entrena a AURA.',
    '3) Freelance: ARIA te redacta las propuestas; tú cobras por Yape/PayPal/Payoneer.',
    'Di «arranca el sitio de anime» y lo empiezo.'].join('\n');
}

// PURO: entiende la orden.
function parsear(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.]+/g, '').trim();
  if (/^(dinero|mis apps de dinero|apps de dinero|analiza (mis )?apps de dinero|como (gano|ganar) dinero|gana(r)? dinero|quiero ganar dinero|hazme ganar dinero)$/.test(n)) return { accion: 'analizar' };
  if (/^(plan de dinero|plan de ingresos|que puedo monetizar|como monetizo)$/.test(n)) return { accion: 'plan' };
  return null;
}

// Trae la lista de apps instaladas (celular) por el plugin nativo. Devuelve [] si no se puede.
async function appsInstaladas() {
  try {
    var C = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AsagiControl;
    if (C && C.listApps) { var r = await C.listApps(); return (r && r.apps) || []; }
  } catch (e) {}
  return [];
}

async function ejecutar(c, decir) {
  if (c.accion === 'plan') { decir(plan()); return; }
  // analizar: detecta en vivo las apps del celular
  decir('💰 Reviso tus apps de dinero…');
  var apps = await appsInstaladas();
  decir(analizar(detectar(apps)));
}

var API = { APPS: APPS, CATS: CATS, clasificar: clasificar, detectar: detectar, analizar: analizar, plan: plan, parsear: parsear, ejecutar: ejecutar, appsInstaladas: appsInstaladas };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiDinero = API;
})();
