// RollerCoin en ASAGI: solo lectura vía ARIA (que usa tu sesión de Google en la PC).
//   "rollercoin" · "cómo va rollercoin" · "mi rollercoin" · "tablero rollercoin" · "poder en rollercoin"
// ARIA responde con el poder, saldos e historial desde rollercoin_google.tablero() (solo lectura, no bots).
(function () {
'use strict';
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.]+/g, '').replace(/\s+/g, ' ').trim(); }
function parsear(t) {
  var n = norm(t), m;
  if (n === 'rollercoin' || /^(?:como va|como esta|c[oó]mo va|c[oó]mo est[aá]|tablero|mi rollercoin|cuanto tengo|cu[aá]nto tengo|resumen|poder en rollercoin|mi poder en rollercoin)\s*(?:rollercoin|rc)?$/.test(n)) return { accion: 'tablero' };
  if (n === 'conecta rollercoin' || n === 'conectar rollercoin' || n === 'rollercoin con google' || n === 'login rollercoin' || n === 'inicia sesion en rollercoin' || n === 'inicia sesi[oó]n en rollercoin' || n === 'entra a rollercoin con google') return { accion: 'conectar' };
  if (n === 'estado rollercoin' || n === 'rollercoin conectado' || n === 'esta conectado rollercoin' || n === 'esta conectada rollercoin') return { accion: 'estado' };
  return null;
}
async function tablero(decir) {
  var cli = window._asagiLan;
  if (!cli || !cli.enviar) { decir('🪙 ARIA no está conectada por LAN. Conecta el celular a la misma WiFi o usa «enlace usb».'); return; }
  decir('🪙 Pidiendo tablero a ARIA…');
  var r = await cli.enviar({ t: 'rollercoin' });
  if (r && r.ok) { decir('🪙 ' + (r.texto || 'RollerCoin: sin datos')); return; }
  decir('🪙 ' + ((r && r.error) || 'ARIA no respondió'));
}
async function estado(decir) {
  var cli = window._asagiLan;
  if (!cli || !cli.enviar) { decir('🪙 ARIA no está conectada por LAN.'); return; }
  decir('🪙 Consultando estado de RollerCoin en ARIA…');
  var r = await cli.enviar({ t: 'receta', url: 'https://rollercoin.com/sign-in', campos: ['status'] });
  if (r && r.ok) { decir('🪙 Estado: ' + JSON.stringify(r.datos)); return; }
  decir('🪙 ARIA no respondió');
}
async function conectar(decir) {
  decir('🪙 Para conectar RollerCoin: en la PC abre ARIA y di «conecta rollercoin».\n' +
    'ARIA abrirá Chrome con su perfil propio → entra con «Log in With Google» + 2FA en tu celular → cierra la ventana.\n' +
    'Después podrás pedir «rollercoin» desde aquí y ARIA leerá tu poder y saldos (solo lectura, nada de bots).');
}
async function ejecutar(c, decir) {
  if (c.accion === 'tablero') { await tablero(decir); return; }
  if (c.accion === 'estado') { await estado(decir); return; }
  if (c.accion === 'conectar') { await conectar(decir); return; }
}
var API = { parsear: parsear, ejecutar: ejecutar };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiRollerCoin = API;
})();