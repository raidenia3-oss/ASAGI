// Emergencias y primeros auxilios SIN internet ni cerebro (idea de SLM-medical: asistente de primeros auxilios offline-first).
// Aquí no hay modelo: son fichas cortas y fijas (pautas básicas de primeros auxilios), siempre iguales, que funcionan sin
// red y sin gastar RAM. Nunca llama sola: solo dice el número; marcar lo decide Daniel.
//   «emergencia» · «números de emergencia» · «primeros auxilios» (índice)
//   «primeros auxilios quemadura» · «qué hago si alguien se atraganta» · «me corté» · «se desmayó» …
(function () {
'use strict';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]+/g, ' ').replace(/\s+/g, ' ').trim(); }

var NUMEROS = '🚨 Números de emergencia en Perú (gratis, desde cualquier celular):\n' +
  '• 106 — SAMU, ambulancia y urgencias médicas\n• 116 — Bomberos (incendio, rescate, accidentes)\n• 105 — Policía\n• 100 — Línea 100 (violencia familiar)\n' +
  'Di lo que pasó, la dirección exacta y no cuelgues hasta que te lo digan.';
var AVISO = '\n⚠ Es una guía básica, no reemplaza a un médico. Si es grave, primero llama al 106.';

// Fichas: clave → [título, palabras que la activan, pasos]
var FICHAS = {
  quemadura: ['🔥 Quemadura', /quem|ampolla|escald/, [
    'Enfría la zona con agua del caño (fresca, no helada) unos 20 minutos.',
    'Quita anillos, relojes o ropa que no esté pegada antes de que se hinche.',
    'Cubre con un plástico limpio o gasa sin apretar.',
    'NO pongas hielo, pasta dental, mantequilla ni revientes las ampollas.',
    'Al 106 o a emergencias si es grande, en cara, manos o genitales, o por químicos o electricidad.']],
  atragantamiento: ['🫁 Atragantamiento', /atragant|ahog(?!ad)|se trag|no puede respirar|algo en la garganta/, [
    'Si puede toser, que siga tosiendo fuerte; no le des agua.',
    'Si no puede toser, hablar ni respirar: 5 golpes firmes entre los omóplatos, inclinado hacia adelante.',
    'Luego 5 compresiones abdominales (Heimlich): puño sobre el ombligo, jala hacia adentro y arriba.',
    'Alterna 5 y 5 hasta que salga. Si se desmaya, llama al 106 y empieza RCP.',
    'Bebé menor de 1 año: NADA en la barriga. Boca abajo sobre tu antebrazo, 5 golpes en la espalda; luego boca arriba, 5 compresiones en el pecho con 2 dedos.']],
  sangrado: ['🩸 Corte o sangrado', /sangr|herid|hemorrag|cortada|corte profundo|\bme cort[eo]\b(?! (?:el |las? |los )?(?:pelo|cabello|unas|barba|flequillo))|\bse corto (?:el|la|un|una|su) (?:dedo|mano|brazo|pierna|pie|cara)/, [
    'Presiona fuerte y sin soltar con un trapo o gasa limpia, al menos 10 minutos.',
    'Si se empapa, pon otro encima; no quites el primero.',
    'Si es en brazo o pierna, levántalo por encima del corazón.',
    'Herida chica: lava con agua y jabón y tapa con una curita.',
    'Al 106 si el sangrado no para, sale a chorros o la herida es profunda.']],
  desmayo: ['😵 Desmayo', /desmay|se cayo y no responde|perdio el conocimiento|inconscien/, [
    'Acuéstalo boca arriba y levántale las piernas unos 30 cm.',
    'Afloja la ropa apretada y dale aire.',
    'Si no despierta en 1 minuto o no respira normal: llama al 106.',
    'Si no respira: empieza RCP (di «primeros auxilios rcp»).']],
  rcp: ['❤ RCP (no respira)', /\brcp\b|reanim|no respira|paro cardi|masaje cardi/, [
    'Solo si NO responde y NO respira normal. Llama al 106 (o pide a alguien que llame) y pon el altavoz.',
    'Boca arriba en el suelo. Talón de la mano en el centro del pecho, la otra encima.',
    'Brazos rectos: hunde unos 5 cm, 100 a 120 veces por minuto (ritmo de «Stayin\' Alive»).',
    'No pares hasta que llegue ayuda o la persona respire. Si hay un desfibrilador (DEA), úsalo.',
    'Bebé menor de 1 año: con 2 dedos en el centro del pecho, unos 4 cm.']],
  infarto: ['💔 Posible infarto (dolor de pecho)', /infart|ataque al corazon|dolor (?:fuerte )?(?:en el|de|del) pecho|duele (?:mucho )?el pecho/, [
    'Llama al 106 ya y di «posible infarto».',
    'Que se siente o recueste como esté más cómodo, sin hacer esfuerzo; afloja la ropa.',
    'No le des comida ni bebida. Pregunta al 106 si puede masticar una aspirina.',
    'Si deja de responder y no respira normal: empieza RCP (di «primeros auxilios rcp»).']],
  convulsion: ['⚡ Convulsión', /convuls|epileps|ataque epilep/, [
    'Aparta lo que pueda golpearla y protege su cabeza con algo blando.',
    'NO la sujetes ni le metas nada en la boca.',
    'Mide el tiempo. Cuando pare, ponla de costado (posición de seguridad).',
    'Al 106 si dura más de 5 minutos, si es la primera vez o si no despierta.']],
  golpe: ['🤕 Golpe en la cabeza', /golpe\w* (?:fuerte )?(?:en |con )?(?:la |su |mi )?cabeza|traumatismo|contusion/, [
    'Ponle frío envuelto en un trapo 15 minutos.',
    'Vigílalo 24 horas: que no duerma solo sin que alguien lo revise.',
    'Al 106 si vomita, se desmaya, está confundido, tiene mucho sueño o le sale sangre o líquido por nariz u oídos.']],
  intoxicacion: ['☠ Intoxicación', /intoxic|envenen|se tomo (?:lejia|veneno|pastillas)|trago (?:lejia|veneno)/, [
    'Llama al 106 y ten a mano el envase de lo que tomó.',
    'NO lo hagas vomitar ni le des leche, salvo que te lo indiquen.',
    'Si fue un gas, sácalo al aire libre sin ponerte en riesgo tú.']]
};

var NOMBRE = { convulsion: 'convulsión', intoxicacion: 'intoxicación', golpe: 'golpe en la cabeza' };

// «se quemó la comida», «se cortó la luz»: le pasó a una cosa, no a una persona (pero «me quemé con la olla» sí es ficha)
var COSAS = /^(?:ya )?se (?:quemo|quema|quemaron|corto|corta|cortaron)\s+(?:el |la |los |las |mi |mis )?(?:comida|arroz|olla|foco|fusible|pan|torta|motor|luz|internet|cable|agua|senal)\b/;

// PURO: «emergencia» → números; «primeros auxilios» → índice; frase de un caso → su ficha.
function parsear(texto) {
  var n = norm(texto);
  if (!n || n.length > 90) return null;
  if (/^(?:numeros? de emergencia|emergencias?|telefonos? de emergencia|a quien llamo|numero de (?:la )?(?:ambulancia|bomberos|policia|samu)|ayuda emergencia)$/.test(n)) return { tipo: 'numeros' };
  var pa = n.match(/^(?:primeros auxilios|auxilios)(?:\s+(?:(?:de|para|en|por)\s+)?(?:una?\s+)?(.+))?$/);
  if (pa) { var f = pa[1] ? ficha(pa[1]) : null; return f ? { tipo: 'ficha', clave: f } : { tipo: 'indice' }; }
  // «qué hago si…», «me quemé», «alguien se atraganta», «se desmayó mi papá»
  if (/^(?:que (?:hago|hacer)|como (?:ayudo|actuar|actuo)|ayuda|auxilio|socorro|me|se|le|tengo|tiene|alguien|mi |a mi|esta|hay)\b/.test(n) && !COSAS.test(n)) { var k = ficha(n); if (k) return { tipo: 'ficha', clave: k }; }
  return null;
}
// lo más grave primero: «se desmayó y no respira» es RCP, no desmayo
var ORDEN = ['rcp', 'atragantamiento', 'infarto', 'convulsion', 'intoxicacion', 'desmayo', 'golpe', 'sangrado', 'quemadura'];
function ficha(t) { var n = norm(t); for (var i = 0; i < ORDEN.length; i++) if (FICHAS[ORDEN[i]][1].test(n)) return ORDEN[i]; return null; }

function texto(c) {
  if (!c) return '';
  if (c.tipo === 'numeros') return NUMEROS + '\nPara pasos rápidos: «primeros auxilios».';
  if (c.tipo === 'indice') return '🩹 Primeros auxilios (funciona sin internet). Toca uno:\n' +
    Object.keys(FICHAS).map(function (k) { return '• «primeros auxilios ' + (NOMBRE[k] || k) + '»'; }).join('\n') + '\nNúmeros: «emergencia» (106 SAMU · 116 Bomberos · 105 Policía).';
  var f = FICHAS[c.clave]; if (!f) return '';
  return f[0] + '\n' + f[2].map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n') + AVISO;
}

var API = { parsear: parsear, texto: texto, claves: Object.keys(FICHAS) };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEmergencia = API;
})();
