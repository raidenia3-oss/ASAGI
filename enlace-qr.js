;(function () {
// ASAGI - Emparejar con ARIA por QR (respaldo del emparejamiento automático por WiFi).
// ARIA muestra un QR con el código del enlace (LAN1-<clave>) y, opcional, su IP y puerto.
// ASAGI lo escanea con BarcodeDetector (NATIVO del navegador Android: sin librerías nuevas,
// respeta la regla 5) y guarda la clave igual que el emparejar normal. Si no hay cámara o
// BarcodeDetector, lo dice claro y no rompe nada.
// El formato del payload (construir/parsear) es PURO y testeable; el escaneo es impuro.
'use strict';

// Construye el texto que va dentro del QR. PURO.
//   {clave, host?, tcp?} -> "ASAGI1|LAN1-<clave>|<host>|<tcp>"
function construir(o) {
  o = o || {};
  var clave = String(o.clave || '').trim().toLowerCase();
  if (!clave) return '';
  return ['ASAGI1', 'LAN1-' + clave, String(o.host || '').trim(), String(o.tcp || '').trim()].join('|');
}

// Lee el texto de un QR escaneado -> {clave, host, tcp} o null. PURO y tolerante:
// acepta el formato "ASAGI1|LAN1-xxxx|host|tcp" y también un simple "LAN1-xxxx".
function parsear(texto) {
  var t = String(texto == null ? '' : texto).trim();
  if (!t) return null;
  var clave = '', host = '', tcp = '';
  if (/^ASAGI1\|/i.test(t)) {
    var p = t.split('|');
    clave = (p[1] || '').replace(/^LAN1-/i, '').trim();
    host = (p[2] || '').trim();
    tcp = (p[3] || '').trim();
  } else {
    var m = t.match(/LAN1-([0-9a-z]+)/i);
    if (m) clave = m[1];
  }
  clave = clave.toLowerCase();
  if (!/^[0-9a-z]{6,}$/.test(clave)) return null;          // una clave del enlace, no cualquier QR
  var o = { clave: clave };
  if (/^[\d.]{7,15}$/.test(host)) o.host = host;
  if (/^\d{2,5}$/.test(tcp)) o.tcp = parseInt(tcp, 10);
  return o;
}

// Guarda el emparejamiento leído del QR (misma llave que usa el cliente LAN). Impura.
function aplicar(o, store) {
  store = store || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!o || !o.clave || !store) return false;
  try {
    store.setItem('asagi-lan-clave', o.clave);
    store.setItem('asagi-lan-fuente', 'qr');
    if (o.host) store.setItem('asagi-lan-host-qr', o.host + (o.tcp ? ':' + o.tcp : ''));
    return true;
  } catch (e) { return false; }
}

function _soporta() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window &&
    typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
}

// Abre la cámara, busca UN QR y devuelve su texto. Impura. -> Promise<string>
// onEstado(txt) opcional para avisar en el chat. Se cierra sola al leer o al cancelar (timeout).
function escanear(opts) {
  opts = opts || {};
  return new Promise(function (resolve, reject) {
    if (!_soporta()) { reject(new Error('sin-soporte')); return; }
    var det, stream, video, capa, vivo = true, t0 = Date.now(), limite = opts.timeoutMs || 30000;
    try { det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { reject(new Error('sin-soporte')); return; }
    function cerrar() {
      vivo = false;
      try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      try { if (capa && capa.parentNode) capa.remove(); } catch (e) {}
    }
    capa = document.createElement('div'); capa.className = 'qr-capa';
    video = document.createElement('video'); video.setAttribute('playsinline', ''); video.muted = true;
    var marco = document.createElement('div'); marco.className = 'qr-marco';
    var txt = document.createElement('div'); txt.className = 'qr-txt'; txt.textContent = 'Apunta al QR de ARIA';
    var x = document.createElement('button'); x.className = 'qr-x'; x.type = 'button'; x.textContent = '✕ Cancelar';
    x.addEventListener('click', function () { cerrar(); reject(new Error('cancelado')); });
    capa.appendChild(video); capa.appendChild(marco); capa.appendChild(txt); capa.appendChild(x);
    document.body.appendChild(capa);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      stream = s; video.srcObject = s; return video.play();
    }).then(function () {
      (function mira() {
        if (!vivo) return;
        if (Date.now() - t0 > limite) { cerrar(); reject(new Error('timeout')); return; }
        det.detect(video).then(function (cods) {
          if (!vivo) return;
          if (cods && cods.length && cods[0].rawValue) { var v = cods[0].rawValue; cerrar(); resolve(v); return; }
          requestAnimationFrame(mira);
        }).catch(function () { if (vivo) requestAnimationFrame(mira); });
      })();
    }).catch(function (e) { cerrar(); reject(e); });
  });
}

var API = { construir: construir, parsear: parsear, aplicar: aplicar, escanear: escanear, soporta: _soporta };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiEnlaceQR = API;

})();
