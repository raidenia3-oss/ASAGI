;(function () {
// ASAGI - Wallpaper animado (v3): PERSONALIZABLE.
// Modos: 'constelacion' (red de particulas), 'flujo' (flow field con ruido),
// 'aurora' (bandas de gradiente que fluyen), 'ondas' (ondas que reaccionan al toque).
// Temas de color intercambiables. Ligero: ~30fps, se PAUSA cuando no se ve.
// Interactivo (toque). Inspirado en el artifact de particulas de Daniel + VengenceUI.
//
// posBlob(), nueva() y ruido() son PURAS (testeables); el resto dibuja.

'use strict';

// ---- Temas de color (cada uno: lista de [r,g,b]) ----
const TEMAS = {                    // paleta fija de Daniel: carmesí #DC143C, oro #FFD700, blanco #F0F0F8 (sobre negro)
  cian:    [[220, 20, 60], [255, 215, 0], [240, 240, 248], [160, 12, 40]],     // mixto (por defecto)
  violeta: [[220, 20, 60], [160, 12, 40], [255, 92, 118], [255, 215, 0]],      // carmesí
  verde:   [[255, 215, 0], [255, 236, 150], [220, 20, 60], [200, 160, 0]],     // oro
  rosa:    [[240, 240, 248], [220, 20, 60], [255, 215, 0], [190, 180, 190]],   // blanco
  ambar:   [[255, 215, 0], [220, 20, 60], [255, 236, 150], [140, 12, 40]],     // fuego
}
const MODOS = ['tinta', 'constelacion', 'flujo', 'aurora', 'ondas', 'matrix', 'anime', 'sello', 'imagen', 'video', 'mundo'];
// Caracteres para la lluvia ASCII (katakana + dígitos + símbolos), look Matrix.
const MATRIX_CHARS = 'ｱｶｻﾀﾅﾊﾏﾔﾗ0123456789:.=*+-<>¦|çﾘｸﾂﾇﾍﾐ'.split('');
// Rampa de densidad y katakana para el modo 'sello' (ojo ASCII).
const SELLO_RAMPA = ' .,:;irsXA253hMHGS#9B&@';
const SELLO_KATA = 'ｱｶｻﾀﾅﾊﾏﾔﾗ';

// Retrocompat: COLORES = tema cian.
const COLORES = TEMAS.cian;

// Posicion de un blob de gradiente en el tiempo. Puro. 0..1.
function posBlob(t, i, n = 3) {
  const base = (i / n) * Math.PI * 2;
  return {
    x: 0.5 + 0.32 * Math.sin(t * 0.06 + base),
    y: 0.5 + 0.28 * Math.cos(t * 0.045 + base * 1.3),
  };
}

// Crea una particula con posicion/velocidad deterministica (seed). Puro.
function nueva(i, w, h, rnd) {
  const r = rnd || Math.random;
  return {
    x: r() * w, y: r() * h,
    vx: (r() - 0.5) * 0.35, vy: (r() - 0.5) * 0.35,
    ci: i % 4,
    s: 1 + r() * 1.6,
  };
}

// Ruido de valor 3D barato (hash + interpolacion suave). Puro, determinista.
// Devuelve 0..1. Sirve para flow fields sin dependencias.
function _hash(x, y, z) {
  let h = x * 374761393 + y * 668265263 + z * 2147483647;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return ((h >>> 0) % 1000) / 1000;
}
function _suave(t) { return t * t * (3 - 2 * t); }
function ruido(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = _suave(x - xi), yf = _suave(y - yi), zf = _suave(z - zi);
  function lerp(a, b, t) { return a + (b - a) * t; }
  const c000 = _hash(xi, yi, zi), c100 = _hash(xi + 1, yi, zi);
  const c010 = _hash(xi, yi + 1, zi), c110 = _hash(xi + 1, yi + 1, zi);
  const c001 = _hash(xi, yi, zi + 1), c101 = _hash(xi + 1, yi, zi + 1);
  const c011 = _hash(xi, yi + 1, zi + 1), c111 = _hash(xi + 1, yi + 1, zi + 1);
  const x00 = lerp(c000, c100, xf), x10 = lerp(c010, c110, xf);
  const x01 = lerp(c001, c101, xf), x11 = lerp(c011, c111, xf);
  const y0 = lerp(x00, x10, yf), y1 = lerp(x01, x11, yf);
  return lerp(y0, y1, zf);
}

function crearWallpaper(canvas, opts) {
  opts = opts || {};
  if (!canvas || !canvas.getContext) {
    return { start: function () {}, stop: function () {}, resize: function () {},
      setModo: function () {}, setTema: function () {}, setVideo: function () {}, getModo: function () { return 'tinta'; }, getTema: function () { return 'cian'; } };
  }
  const ctx = canvas.getContext('2d');
  let W = 1, H = 1, dpr = 1, bgImg = null;
  let parts = [];
  let stars = [];                         // starfield de profundidad
  let fugaces = [];                       // estrellas fugaces (constelacion)
  let ondas = [];                         // para modo 'ondas'
  let matrix = null;                      // columnas de lluvia ASCII (modo 'matrix')
  let petalos = [];                       // pétalos de sakura (modo anime)
  let skyline = [];                       // silueta de ciudad (modo anime)
  let imgEl = null, imgLista = false;     // imagen propia (modo imagen)
  let t = 0, raf = null, corriendo = false, ultimo = 0, limpiado = false;
  let modo = opts.modo || 'tinta';
  let tema = (opts.tema === 'auto' || TEMAS[opts.tema]) ? opts.tema : 'cian';
  const DIST = opts.dist || 118;
  const touch = { x: -999, y: -999, on: false };
  const tilt = { x: 0, y: 0 }; let ultimoTilt = 0;            // parallax por inclinación (giroscopio)
  // Estado del modo 'sello' (ojo ASCII): iris que sigue el dedo, estilo (tap) y onda (doble-tap)
  const selloIris = { x: 0, y: 0 }; let selloEstilo = 0, selloBurst = 0, selloUltimoTap = 0;
  let cfgImg = { ajuste: 'cover', x: 50, y: 50 };   // encaje y posición para modo imagen
  // Crossfade entre modos
  let modoAnterior = null, progresoCross = 0, duracionCross = 420, t0Cross = 0;
  let canvasPrev = null, ctxPrev = null;
  // Modo bajo consumo (batería baja): menos FPS y menos partículas
  let fpsBajo = false, fpsInterval = 33;
  // Semilla del modo mundo
  let semillaMundo = localStorage ? (localStorage.getItem('asagi-mundo-semilla') || 'asagi') : 'asagi';

  // Paleta según la hora (tema 'auto', estilo iOS: cambia con el día).
  function autoPal() {
    const h = new Date().getHours();
    if (h < 6) return TEMAS.violeta;       // madrugada
    if (h < 12) return TEMAS.cian;         // mañana
    if (h < 18) return TEMAS.verde;        // tarde
    if (h < 21) return TEMAS.ambar;        // atardecer
    return TEMAS.rosa;                      // noche
  }
  function cols() { return tema === 'auto' ? autoPal() : (TEMAS[tema] || TEMAS.cian); }
  function col(i) { return cols()[i % cols().length]; }

  function nParts() {
    const base = Math.round((W * H) / (modo === 'flujo' ? 2500 : 11000));
    const max = modo === 'flujo' ? 240 : (opts.max || 110);
    return Math.max(modo === 'flujo' ? 110 : 44, Math.min(max, base));
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgImg = null;
    const n = nParts();
    parts = [];
    for (let i = 0; i < n; i++) parts.push(nueva(i, W, H));
    // Starfield de profundidad (parpadea). Barato: puntos pequeños.
    const ns = Math.min(140, Math.round((W * H) / 5200));
    stars = [];
    for (let i = 0; i < ns; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.1 + 0.3, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 1.5, dp: Math.random() });
    // pétalos de sakura (modo anime)
    const np = Math.min(60, Math.round((W * H) / 11000));
    petalos = [];
    for (let i = 0; i < np; i++) petalos.push(nuevoPetalo());
    // silueta de ciudad (determinista por ancho)
    skyline = [];
    let x = -10;
    while (x < W + 10) {
      const w = 18 + (Math.sin(x * 0.7) * 0.5 + 0.5) * 42;
      const h = 30 + (Math.sin(x * 1.3 + 2) * 0.5 + 0.5) * 120;
      skyline.push({ x: x, w: w, h: h });
      x += w + 2;
    }
    limpiado = false;
  }

  function nuevoPetalo() {
    return { x: Math.random() * W, y: Math.random() * -H, vy: 0.5 + Math.random() * 1.1,
      sway: Math.random() * 6.28, swaySp: 0.01 + Math.random() * 0.02, amp: 8 + Math.random() * 22,
      rot: Math.random() * 6.28, rotV: (Math.random() - 0.5) * 0.06, s: 4 + Math.random() * 5, dp: Math.random() };
  }

  // ---- FONDO (gradientes que fluyen, comun a varios modos) ----
  function fondo(alpha) {
    ctx.fillStyle = '#0f060b'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const b = posBlob(t, i, 3);
      // parallax: cada capa se desplaza distinto con la inclinación (profundidad)
      const dep = 10 + i * 9;
      const cx = b.x * W + tilt.x * dep, cy = b.y * H + tilt.y * dep, rad = Math.max(W, H) * 0.5;
      const c = col(i);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (alpha || 0.12) + ')');
      g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
    }
    starfield();
    ctx.globalCompositeOperation = 'source-over';
  }

  // Campo de estrellas que parpadean (profundidad, con leve parallax).
  function starfield() {
    for (const s of stars) {
      const tw = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      const sx = s.x + tilt.x * (4 + s.dp * 10), sy = s.y + tilt.y * (4 + s.dp * 10);
      ctx.fillStyle = 'rgba(125, 216, 219,' + tw.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function vineta() {
    const v = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.85);
    v.addColorStop(0, 'rgba(8, 4, 8, 0)'); v.addColorStop(1, 'rgba(8, 4, 8, 0.55)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function atraer(p) {
    if (!touch.on) return;
    const dx = touch.x - p.x, dy = touch.y - p.y, d2 = dx * dx + dy * dy;
    if (d2 < 22000 && d2 > 1) { p.vx += dx / d2 * 12; p.vy += dy / d2 * 12; }
  }
  function mover(p) {
    p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.vy *= 0.99;
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;
    p.x = Math.max(0, Math.min(W, p.x)); p.y = Math.max(0, Math.min(H, p.y));
    if (Math.hypot(p.vx, p.vy) < 0.12) { p.vx += (Math.random() - 0.5) * 0.1; p.vy += (Math.random() - 0.5) * 0.1; }
  }

  // ---- MODO constelacion ----
  function dibConstelacion() {
    fondo(); ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) { atraer(p); mover(p); }
    const base = cols()[0];
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d < DIST) {
          const al = (1 - d / DIST) * 0.62;
          ctx.strokeStyle = 'rgba(' + base[0] + ',' + base[1] + ',' + base[2] + ',' + al.toFixed(3) + ')';
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    // nodos con bloom (halo suave + núcleo brillante)
    for (const p of parts) {
      const c = col(p.ci);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, (p.s + 0.4) * 4);
      g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.55)');
      g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, (p.s + 0.4) * 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(' + Math.min(255, c[0] + 40) + ',' + Math.min(255, c[1] + 40) + ',' + Math.min(255, c[2] + 40) + ',0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s + 0.4, 0, Math.PI * 2); ctx.fill();
    }
    estrellasFugaces();
    ctx.globalCompositeOperation = 'source-over'; vineta();
  }

  // Estrellas fugaces: aparecen de vez en cuando y cruzan con estela.
  function estrellasFugaces() {
    if (fugaces.length < 1 && Math.random() < 0.012) {
      const fromL = Math.random() < 0.5;
      fugaces.push({ x: fromL ? -20 : W + 20, y: Math.random() * H * 0.5, vx: (fromL ? 1 : -1) * (6 + Math.random() * 4), vy: 2 + Math.random() * 2, vida: 1 });
    }
    for (const f of fugaces) {
      f.x += f.vx; f.y += f.vy; f.vida -= 0.012;
      const len = 16;
      const g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * (len / 6), f.y - f.vy * (len / 6));
      g.addColorStop(0, 'rgba(135, 219, 222,' + Math.max(0, f.vida).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255, 92, 118, 0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * (len / 6), f.y - f.vy * (len / 6)); ctx.stroke();
    }
    fugaces = fugaces.filter((f) => f.vida > 0 && f.x > -40 && f.x < W + 40 && f.y < H + 40);
  }

  // ---- MODO flujo (flow field con ruido) ----
  function dibFlujo() {
    if (!limpiado) { ctx.fillStyle = '#0f060b'; ctx.fillRect(0, 0, W, H); limpiado = true; }
    // estela: velo oscuro traslucido en vez de borrar (mas bajo = estelas largas)
    ctx.fillStyle = 'rgba(15, 6, 11, 0.05)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const esc = 0.0016, zt = t * 0.12;
    for (const p of parts) {
      const ang = ruido(p.x * esc, p.y * esc, zt) * Math.PI * 4;
      p.vx += Math.cos(ang) * 0.18; p.vy += Math.sin(ang) * 0.18;
      if (touch.on) { const dx = touch.x - p.x, dy = touch.y - p.y, d2 = dx * dx + dy * dy; if (d2 < 30000 && d2 > 1) { p.vx += dx / d2 * 7; p.vy += dy / d2 * 7; } }
      p.vx *= 0.92; p.vy *= 0.92;
      const sp = Math.hypot(p.vx, p.vy); if (sp > 3.2) { p.vx *= 3.2 / sp; p.vy *= 3.2 / sp; }  // sin nudos
      const px = p.x, py = p.y; p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = Math.random() * W; p.y = Math.random() * H; continue; }
      const c = col(p.ci), v = Math.min(1, Math.hypot(p.vx, p.vy) / 3);
      ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (0.34 + v * 0.55).toFixed(3) + ')';
      ctx.lineWidth = p.s * 1.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- MODO aurora (bandas de gradiente senoidal) ----
  function dibAurora() {
    ctx.fillStyle = '#0f060b'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const bandas = 4;
    for (let b = 0; b < bandas; b++) {
      const c = col(b);
      const yBase = H * (0.25 + b * 0.16);
      const amp = H * 0.10, fase = t * (0.4 + b * 0.15) + b;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W + 14; x += 14) {
        const xx = Math.min(x, W);
        const n = ruido(xx * 0.003, b * 10, t * 0.1);
        const y = yBase + Math.sin(xx * 0.006 + fase) * amp + (n - 0.5) * amp * 1.4;
        ctx.lineTo(xx, y);
      }
      ctx.lineTo(W, H); ctx.closePath();
      const g = ctx.createLinearGradient(0, yBase - amp, 0, H);
      g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.28)');
      g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over'; vineta();
  }

  // ---- MODO tinta (por defecto): montes en tinta asagi, niebla, luna dorada, motas ----
  // Estilo sumi-e: 4 cordilleras de ruido con parallax por inclinacion, bruma que corre,
  // una luna con aro dorado y motas de oro que suben. Se ve vivo sin distraer.
  let motas = null;
  function dibTinta() {
    const g0 = ctx.createLinearGradient(0, 0, 0, H);
    g0.addColorStop(0, '#13070d'); g0.addColorStop(0.55, '#1a0910'); g0.addColorStop(1, '#0f060b');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
    const tx = tilt.x, ty = tilt.y;
    // luna
    const lx = W * 0.14 + tx * 6, ly = H * 0.135 + ty * 4, lr = Math.min(W, H) * 0.05;
    const gl = ctx.createRadialGradient(lx, ly, lr * 0.2, lx, ly, lr * 3.2);
    gl.addColorStop(0, 'rgba(255, 215, 0, 0.20)'); gl.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, lr * 3.2, 0, 7); ctx.fill();
    const gm = ctx.createRadialGradient(lx - lr * 0.3, ly - lr * 0.3, lr * 0.1, lx, ly, lr);
    gm.addColorStop(0, '#eeeef6'); gm.addColorStop(1, '#ffde2f');
    ctx.fillStyle = gm; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(lx, ly, lr * 1.35, 0, 7); ctx.stroke();
    // cordilleras (de lejos a cerca)
    const capas = [
      { y: 0.48, a: 0.16, c: [70, 9, 24], k: 0.004, p: 4, al: 0.75 },
      { y: 0.58, a: 0.14, c: [35, 11, 20], k: 0.006, p: 9, al: 0.85 },
      { y: 0.70, a: 0.12, c: [27, 9, 16], k: 0.009, p: 16, al: 0.95 },
      { y: 0.84, a: 0.10, c: [19, 7, 13], k: 0.013, p: 26, al: 1 }
    ];
    capas.forEach((cp, i) => {
      const base = H * cp.y + ty * cp.p * 0.6, off = tx * cp.p;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) {
        const n = ruido((x - off) * cp.k, i * 7.3, 0);
        const n2 = ruido((x - off) * cp.k * 3.1, i * 3.1 + 2, 0);
        ctx.lineTo(x, base - (n * 0.8 + n2 * 0.25) * H * cp.a);
      }
      ctx.lineTo(W, H); ctx.closePath();
      const g = ctx.createLinearGradient(0, base - H * cp.a, 0, H);
      g.addColorStop(0, 'rgba(' + cp.c.join(',') + ',' + cp.al + ')');
      g.addColorStop(1, 'rgba(5,11,13,' + cp.al + ')');
      ctx.fillStyle = g; ctx.fill();
      // filo de luz asagi en la cresta mas cercana a la luna
      if (i === 1) { ctx.strokeStyle = 'rgba(222, 24, 63, 0.10)'; ctx.lineWidth = 1.2; ctx.stroke(); }
      // bruma que corre entre capas
      const by = base + H * 0.02, bw = W * 0.9;
      const bx = ((t * (6 + i * 3)) % (W + bw)) - bw;
      const gb = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      gb.addColorStop(0, 'rgba(243, 227, 235, 0)'); gb.addColorStop(0.5, 'rgba(180,220,222,' + (0.05 - i * 0.008) + ')'); gb.addColorStop(1, 'rgba(243, 227, 235, 0)');
      ctx.fillStyle = gb; ctx.fillRect(bx, by - H * 0.03, bw, H * 0.07);
    });
    // motas doradas que suben
    if (!motas || motas.length === 0) { motas = []; for (let i = 0; i < 38; i++) motas.push({ x: Math.random() * W, y: Math.random() * H, v: 0.15 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.6, f: Math.random() * 6.28 }); }
    for (const m of motas) {
      m.y -= m.v; m.f += 0.03; if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
      const a = 0.35 + 0.35 * Math.sin(m.f);
      ctx.fillStyle = 'rgba(226,176,74,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x + Math.sin(m.f) * 6 + tx * 10 * m.r, m.y, m.r, 0, 7); ctx.fill();
    }
    vineta();
  }

  // ---- MODO ondas (anillos que nacen del toque; late solo) ----
  function dibOndas() {
    fondo(0.08); ctx.globalCompositeOperation = 'lighter';
    if (touch.on && (!ondas.length || t - ondas[ondas.length - 1].t0 > 0.35)) ondas.push({ x: touch.x, y: touch.y, t0: t, ci: Math.floor(Math.random() * 4) });
    if (!touch.on && ondas.length < 2 && Math.random() < 0.04) ondas.push({ x: Math.random() * W, y: Math.random() * H, t0: t, ci: Math.floor(Math.random() * 4) });
    ondas = ondas.filter(function (o) { return t - o.t0 < 3.2; });
    for (const o of ondas) {
      const edad = t - o.t0, rad = edad * Math.max(W, H) * 0.18;
      const al = Math.max(0, 0.5 * (1 - edad / 3.2)), c = col(o.ci);
      ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al.toFixed(3) + ')';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (al * 0.3).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over'; vineta();
  }

  // ---- MODO anime (escena original: cielo, luna, estrellas, sakura, ciudad) ----
  function cieloAnime() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d0911');       // indigo profundo
    g.addColorStop(0.42, '#ffd700');    // violeta
    g.addColorStop(0.72, '#cc1238');    // malva
    g.addColorStop(0.9, '#ec3657');     // rosa
    g.addColorStop(1, '#f9506c');       // durazno (horizonte)
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function luna() {
    const mx = W * 0.72 + tilt.x * 12, my = H * 0.22 + tilt.y * 12, r = Math.min(W, H) * 0.12;
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, r * 3);
    halo.addColorStop(0, 'rgba(240, 240, 248, 0.5)'); halo.addColorStop(1, 'rgba(240, 240, 248, 0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, r * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#efeff7'; ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
  }
  function petalo(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(255, 92, 118, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * 0.7, -p.s * 0.3, 0, p.s);
    ctx.quadraticCurveTo(-p.s * 0.7, -p.s * 0.3, 0, -p.s);
    ctx.fill(); ctx.restore();
  }
  function ciudad() {
    ctx.fillStyle = '#11060c';
    const baseY = H;
    for (const b of skyline) {
      ctx.fillRect(b.x + tilt.x * 4, baseY - b.h, b.w, b.h);
      // ventanitas tenues
      ctx.fillStyle = 'rgba(255, 227, 87, 0.16)';
      for (let wy = baseY - b.h + 8; wy < baseY - 6; wy += 14) for (let wx = b.x + 5; wx < b.x + b.w - 5; wx += 11) {
        if ((Math.floor(wx) + Math.floor(wy)) % 3 === 0) ctx.fillRect(wx + tilt.x * 4, wy, 3, 4);
      }
      ctx.fillStyle = '#11060c';
    }
  }
  function dibAnime() {
    cieloAnime();
    // estrellas (solo en el cielo alto)
    for (const s of stars) { if (s.y > H * 0.6) continue; const tw = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)); ctx.fillStyle = 'rgba(255, 255, 255,' + tw.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x + tilt.x * (3 + s.dp * 8), s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
    luna();
    ciudad();
    // sakura cayendo
    for (const p of petalos) {
      p.sway += p.swaySp; p.y += p.vy; p.x += Math.sin(p.sway) * 0.6; p.rot += p.rotV;
      const px = p.x + tilt.x * (6 + p.dp * 14);
      const guard = p; const old = p.x; p.x = px; petalo(p); p.x = old;
      if (p.y > H + 12) { Object.assign(p, nuevoPetalo()); p.y = -12; }
    }
  }

  // ---- MODO imagen: tu foto como fondo, simple y sin efectos ----
  function dibImagen() {
    ctx.fillStyle = '#080408'; ctx.fillRect(0, 0, W, H);
    if (imgEl && imgLista) {
      const ir = imgEl.width / imgEl.height, cr = W / H;
      let dw, dh, dx, dy;
      if (cfgImg.ajuste === 'contain') {
        if (ir > cr) { dw = W; dh = W / ir; } else { dh = H; dw = H * ir; }
      } else {
        if (ir > cr) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; }
      }
      // posición: x,y en 0..100, mapeada al sobrante de espacio
      dx = (W - dw) * (cfgImg.x / 100);
      dy = (H - dh) * (cfgImg.y / 100);
      try { ctx.drawImage(imgEl, dx, dy, dw, dh); } catch (e) {}
      // velo suave para legibilidad del reloj/apps
      const v = ctx.createLinearGradient(0, 0, 0, H);
      v.addColorStop(0, 'rgba(8, 4, 8, 0.35)'); v.addColorStop(0.5, 'rgba(8, 4, 8, 0.10)'); v.addColorStop(1, 'rgba(8, 4, 8, 0.45)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#080408'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#F0F0F8'; ctx.fillText('Elige una imagen en ✶ → Imagen propia', W / 2, H / 2);
    }
  }

  // ---- MODO video / GIF animado (estilo Wallpaper Engine) ----
  let vidEl = null, vidLista = false;
  function dibVideo() {
    ctx.fillStyle = '#0f060b'; ctx.fillRect(0, 0, W, H);
    if (vidEl && vidLista && vidEl.videoWidth) {
      const ir = vidEl.videoWidth / vidEl.videoHeight, cr = W / H;
      let dw, dh; if (ir > cr) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; }
      const sinGiro = (Date.now() - ultimoTilt) > 2500;
      const tx = sinGiro ? Math.sin(t * 0.3) * 0.6 : tilt.x, ty = sinGiro ? Math.cos(t * 0.25) * 0.4 : tilt.y;
      try { ctx.drawImage(vidEl, (W - dw * 1.05) / 2 + tx * 8, (H - dh * 1.05) / 2 + ty * 8, dw * 1.05, dh * 1.05); } catch (e) {}
      const v = ctx.createLinearGradient(0, 0, 0, H);
      v.addColorStop(0, 'rgba(15, 6, 11, 0.40)'); v.addColorStop(0.5, 'rgba(15, 6, 11, 0.08)'); v.addColorStop(1, 'rgba(15, 6, 11, 0.50)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = 'rgba(245, 72, 102, 0.5)'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Elige un video o GIF en ✶', W / 2, H / 2);
    }
  }
  function setVideo(src) {
    if (vidEl) { try { vidEl.pause(); vidEl.removeAttribute('src'); vidEl.load(); } catch (e) {} }
    vidEl = null; vidLista = false;
    if (!src) return;
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.addEventListener('loadeddata', function () { vidEl = v; vidLista = true; try { v.play(); } catch (e) {} });
    v.addEventListener('error', function () { vidEl = null; vidLista = false; });
    try { v.src = src; v.load(); v.play && v.play().catch(function () {}); } catch (e) {}
  }

  // Color por bioma (paleta fija de ASAGI: carmesí, oro, blanco, negro).
  function colorBioma(b) {
    const s = String(b || '').toLowerCase();
    if (s.includes('ocean')) return [20, 30, 60];
    if (s.includes('desert')) return [215, 180, 60];
    if (s.includes('tundra')) return [200, 210, 220];
    if (s.includes('forest')) return [40, 80, 50];
    if (s.includes('volcano')) return [180, 30, 40];
    if (s.includes('ruins')) return [70, 60, 70];
    if (s.includes('sanctuary') || s.includes('shrine')) return [240, 240, 248];
    if (s.includes('swamp')) return [60, 80, 50];
    if (s.includes('sky') || s.includes('ethereal')) return [120, 140, 180];
    if (s.includes('tempest')) return [100, 80, 140];
    if (s.includes('mountain') || s.includes('iron')) return [100, 90, 100];
    if (s.includes('void') || s.includes('rift')) return [50, 20, 60];
    if (s.includes('death') || s.includes('coffin') || s.includes('gamble') || s.includes('sentencing')) return [80, 20, 40];
    if (s.includes('resonance') || s.includes('chamber')) return [160, 60, 120];
    if (s.includes('feeding')) return [140, 30, 60];
    if (s.includes('perfection')) return [220, 20, 60];
    if (s.includes('crossing') || s.includes('inverse')) return [140, 120, 180];
    return [100, 100, 100];
  }

  // ---- MODO mundo (biomas del Mapa Mundo como fondo de pared en movimiento lento) ----
  let mundoOffset = { x: 0, y: 0 };
  function dibMundo(ctxLocal) {
    const MM = window.MapaMundo;
    if (!MM) {
      ctxLocal.fillStyle = '#080408'; ctxLocal.fillRect(0, 0, W, H);
      ctxLocal.fillStyle = '#F0F0F8'; ctxLocal.font = '14px sans-serif'; ctxLocal.textAlign = 'center';
      ctxLocal.fillText('Mapa Mundo no disponible', W / 2, H / 2);
      return;
    }
    // Fondo oscuro
    ctxLocal.fillStyle = '#080408'; ctxLocal.fillRect(0, 0, W, H);
    // Movimiento lento del mundo (drift)
    mundoOffset.x += 0.15; mundoOffset.y += 0.10;
    const cell = Math.max(24, Math.round(Math.min(W, H) / 14)); // tamaño de celda
    const cx = Math.floor(-mundoOffset.x / cell), cy = Math.floor(-mundoOffset.y / cell);
    const colsN = Math.ceil(W / cell) + 2, rowsN = Math.ceil(H / cell) + 2;
    for (let ry = 0; ry < rowsN; ry++) {
      const wy = (cy + ry) * cell + (mundoOffset.y % cell);
      for (let rx = 0; rx < colsN; rx++) {
        const wx = (cx + rx) * cell + (mundoOffset.x % cell);
        const b = MM.biomaEn(cx + rx, cy + ry, semillaMundo);
        const c = colorBioma(b);
        // Brillo suave según elevación
        const elev = MM.elevacionEn ? MM.elevacionEn(cx + rx, cy + ry, semillaMundo) : 50;
        const brillo = 0.6 + (elev / 100) * 0.3;
        ctxLocal.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + brillo.toFixed(2) + ')';
        ctxLocal.fillRect(wx, wy, cell + 1, cell + 1);
        // Borde sutil entre celdas
        ctxLocal.strokeStyle = 'rgba(255, 215, 0, 0.06)';
        ctxLocal.lineWidth = 0.5;
        ctxLocal.strokeRect(wx, wy, cell + 1, cell + 1);
      }
    }
    // Punto central brillante (posicion del jugador)
    const mx = W / 2, my = H / 2;
    const g = ctxLocal.createRadialGradient(mx, my, 0, mx, my, Math.min(W, H) * 0.15);
    g.addColorStop(0, 'rgba(255, 215, 0, 0.5)');
    g.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctxLocal.fillStyle = g; ctxLocal.beginPath(); ctxLocal.arc(mx, my, Math.min(W, H) * 0.15, 0, Math.PI * 2); ctxLocal.fill();
  }

  // ---- MODO matrix (lluvia ASCII verde, look hacker) ----
  function dibMatrix() {
    const fs = Math.max(12, Math.round(W / 34));     // tamaño de fuente segun ancho
    const ncol = Math.max(1, Math.floor(W / fs));
    if (!matrix || matrix.fs !== fs || matrix.col.length !== ncol) {
      matrix = { fs: fs, col: [] };
      for (let i = 0; i < ncol; i++) matrix.col.push({ y: Math.random() * -H, v: 0.5 + Math.random() * 1.1 });
      ctx.fillStyle = '#080408'; ctx.fillRect(0, 0, W, H);   // arranca en negro
    }
    // estela: velo oscuro traslucido (deja rastro verde)
    ctx.fillStyle = 'rgba(11, 5, 9, 0.10)'; ctx.fillRect(0, 0, W, H);
    ctx.font = fs + "px 'Courier New', monospace"; ctx.textBaseline = 'top';
    const base = cols()[0];                           // tinte del tema (verde por defecto)
    for (let i = 0; i < matrix.col.length; i++) {
      const c = matrix.col[i], x = i * fs;
      const ch = MATRIX_CHARS[(Math.random() * MATRIX_CHARS.length) | 0];
      // cabeza brillante
      ctx.fillStyle = 'rgba(255, 92, 118, 0.95)';
      ctx.fillText(ch, x, c.y);
      // un rastro tenue detras
      ctx.fillStyle = 'rgba(' + base[0] + ',' + base[1] + ',' + base[2] + ',0.55)';
      ctx.fillText(MATRIX_CHARS[(Math.random() * MATRIX_CHARS.length) | 0], x, c.y - fs);
      c.y += c.v * fs * 0.6;
      if (c.y > H && Math.random() > 0.975) c.y = Math.random() * -40;
    }
  }

  // ---- MODO 'sello' (Sello Carmesí): ojo de arte ASCII que sigue el dedo ----
  // Idea robada de "CRIMSON SEAL" live wallpaper (@heidi.ascii), rehecha a mano sin librerías.
  // Toque: el iris sigue el dedo. Tap: cambia el patrón del iris. Doble-tap: onda que estalla.
  function dibSello() {
    ctx.fillStyle = '#060305';
    ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.46;
    const ew = Math.min(W * 0.46, H * 0.30);       // semieje horizontal del ojo
    const eh = ew * 0.52;                            // semieje vertical
    const paso = Math.max(10, Math.round(W / 34));  // tamaño de celda ASCII
    ctx.font = (paso + 2) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // el iris sigue el toque (lerp + clamp dentro del ojo)
    let dtx = 0, dty = 0;
    if (touch.on) { dtx = (touch.x - cx) / ew; dty = (touch.y - cy) / eh; }
    dtx = Math.max(-0.5, Math.min(0.5, dtx)); dty = Math.max(-0.5, Math.min(0.5, dty));
    selloIris.x += (dtx - selloIris.x) * 0.12; selloIris.y += (dty - selloIris.y) * 0.12;
    const ix = cx + selloIris.x * ew * 0.6, iy = cy + selloIris.y * eh * 0.6;
    const pulso = 1 + 0.06 * Math.sin(t * 2.2);     // latido del iris
    const ir = eh * 0.82 * pulso, pr = ir * 0.42;
    // onda del doble-tap
    let burstR = -1, burstW = 0;
    if (selloBurst) {
      const dd = (Date.now() - selloBurst) / 650;
      if (dd >= 1) selloBurst = 0;
      else { burstR = dd * Math.max(W, H) * 0.75; burstW = paso * (2.2 - dd * 1.4); }
    }
    for (let gy = paso * 0.5; gy < H; gy += paso) {
      for (let gx = paso * 0.5; gx < W; gx += paso) {
        const nx = (gx - cx) / ew, ny = (gy - cy) / eh;
        const lid = 1 - nx * nx;                      // borde del párpado (almendra)
        const dentro = Math.abs(nx) < 1 && Math.abs(ny) < lid;
        let inten = 0, color = 1;                     // 0 oscuro · 1 carmesí · 2 oro · 3 blanco
        if (!dentro) {
          const n = ruido(gx * 0.03, gy * 0.03, t * 0.15);
          inten = n > 0.74 ? (n - 0.74) * 1.5 : 0; color = 0;
        } else {
          const di = Math.hypot(gx - ix, gy - iy);
          if (di < pr) { inten = 0.10; color = 0; }
          else if (di < ir) {
            const ang = selloEstilo ? Math.atan2(gy - iy, gx - ix) * 3 : 0;
            const anillo = Math.sin(di * 0.5 - t * 3 + ang);
            inten = 0.55 + 0.4 * anillo; color = anillo > 0.6 ? 2 : 1;
          } else { inten = 0.16 + 0.1 * ruido(gx * 0.05, gy * 0.05, t * 0.2); color = 1; }
          if (Math.abs(Math.abs(ny) - lid) < 0.06) { inten = 0.95; color = 2; }   // contorno dorado
        }
        if (burstR >= 0) {
          const dc = Math.hypot(gx - ix, gy - iy);
          if (Math.abs(dc - burstR) < burstW) { inten = Math.max(inten, 0.9); color = 3; }
        }
        if (inten <= 0.04) continue;
        let ch = SELLO_RAMPA[Math.min(SELLO_RAMPA.length - 1, Math.floor(inten * (SELLO_RAMPA.length - 1)))];
        if (color >= 2 && inten > 0.7 && ((gx + gy) % 3 === 0)) ch = SELLO_KATA[Math.floor(gx + gy + t * 4) % SELLO_KATA.length];
        const c = color === 0 ? [120, 10, 30] : color === 1 ? [220, 20, 60] : color === 2 ? [255, 215, 0] : [240, 240, 248];
        ctx.globalAlpha = Math.min(1, inten);
        ctx.fillStyle = 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
        ctx.fillText(ch, gx, gy);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Dibuja un modo concreto en un contexto dado (para crossfade offscreen).
  function dibujarModo(ctxLocal, m) {
    const saved = { fillStyle: ctxLocal.fillStyle, strokeStyle: ctxLocal.strokeStyle, globalAlpha: ctxLocal.globalAlpha, globalCompositeOperation: ctxLocal.globalCompositeOperation };
    if (m === 'tinta') dibTinta();
    else if (m === 'flujo') dibFlujo();
    else if (m === 'aurora') dibAurora();
    else if (m === 'ondas') dibOndas();
    else if (m === 'matrix') dibMatrix();
    else if (m === 'anime') dibAnime();
    else if (m === 'sello') dibSello();
    else if (m === 'imagen') dibImagen();
    else if (m === 'video') dibVideo();
    else if (m === 'mundo') dibMundo(ctxLocal);
    else dibConstelacion();
    ctxLocal.fillStyle = saved.fillStyle; ctxLocal.strokeStyle = saved.strokeStyle;
    ctxLocal.globalAlpha = saved.globalAlpha; ctxLocal.globalCompositeOperation = saved.globalCompositeOperation;
  }

  function dibujar() {
    // Crossfade: dibuja el modo anterior desvaneciendo y el nuevo apareciendo.
    if (modoAnterior !== null && progresoCross < 1 && ctxPrev) {
      const ahora = Date.now();
      progresoCross = Math.min(1, (ahora - t0Cross) / duracionCross);
      // Limpia y dibuja el modo anterior (capturado) con alpha decreciente
      ctx.globalAlpha = 1 - progresoCross;
      ctx.drawImage(canvasPrev, 0, 0);
      ctx.globalAlpha = 1;
      // Dibuja el nuevo modo en un canvas temporal para aplicarle alpha
      try {
        const tmp = document.createElement('canvas');
        tmp.width = W; tmp.height = H;
        const tctx = tmp.getContext('2d');
        dibujarModo(tctx, modo);
        ctx.globalAlpha = progresoCross;
        ctx.drawImage(tmp, 0, 0);
        ctx.globalAlpha = 1;
      } catch (e) {
        // Fallback sin crossfade: dibuja directo
        dibujarModo(ctx, modo);
      }
      if (progresoCross >= 1) { modoAnterior = null; canvasPrev = null; ctxPrev = null; }
      return;
    }
    dibujarModo(ctx, modo);
  }

  // Detecta batería baja para modo bajo consumo (menos FPS, menos partículas).
  async function revisarBateria() {
    try {
      if (!navigator.getBattery) return;
      const b = await navigator.getBattery();
      const bajo = b.level <= 0.20 && !b.charging;
      if (bajo && !fpsBajo) { fpsBajo = true; fpsInterval = 66; limpiado = false; resize(); }
      if (!bajo && fpsBajo) { fpsBajo = false; fpsInterval = 33; limpiado = false; resize(); }
      b.addEventListener('levelchange', revisarBateria);
    } catch (e) {}
  }
  function loop(ts) {
    if (!corriendo) return;
    raf = window.requestAnimationFrame(loop);
    if (window._asagiLigero) return;           // modo ligero: no dibuja (ahorra CPU/batería); resume solo al apagarlo
    if (ts - ultimo < fpsInterval) return;     // ~30 fps normal, ~15 fps bajo consumo
    ultimo = ts; t += fpsInterval / 1000;
    dibujar();
  }

  function start() { if (corriendo) return; corriendo = true; resize(); revisarBateria(); raf = window.requestAnimationFrame(loop); }
  function stop() { corriendo = false; if (raf) window.cancelAnimationFrame(raf); raf = null; }

  function setModo(m) {
    if (MODOS.indexOf(m) === -1) return;
    if (m !== modo) {
      modoAnterior = modo;
      progresoCross = 0; t0Cross = Date.now();
      // Captura el frame actual en offscreen para el crossfade
      try {
        canvasPrev = document.createElement('canvas');
        canvasPrev.width = canvas.width; canvasPrev.height = canvas.height;
        ctxPrev = canvasPrev.getContext('2d');
        ctxPrev.drawImage(canvas, 0, 0);
      } catch (e) { canvasPrev = null; ctxPrev = null; }
    }
    modo = m; limpiado = false; ondas = []; resize();
  }
  function setTema(x) { if (x === 'auto' || TEMAS[x]) tema = x; }
  // Carga una imagen propia (dataURL o URL) para el modo 'imagen'.
  function setImagen(src) {
    if (!src) { imgEl = null; imgLista = false; return; }
    imgLista = false; const im = new Image();
    im.onload = function () { imgEl = im; imgLista = true; bgImg = null; };
    im.onerror = function () { imgEl = null; imgLista = false; };
    try { im.src = src; } catch (e) {}
  }
  // Configura encaje (cover/contain) y posición (x,y en 0..100) para modo imagen.
  function setConfigImg(c) { if (c) { if (c.ajuste) cfgImg.ajuste = c.ajuste; if (c.x != null) cfgImg.x = c.x; if (c.y != null) cfgImg.y = c.y; } }
  function getConfigImg() { return Object.assign({}, cfgImg); }
  if (opts.imagen) setImagen(opts.imagen);

  function onTouch(e) {
    const r = canvas.getBoundingClientRect();
    const pt = (e.touches && e.touches[0]) || e;
    touch.x = (pt.clientX || 0) - r.left; touch.y = (pt.clientY || 0) - r.top; touch.on = true;
  }
  function offTouch() { touch.on = false; touch.x = -999; touch.y = -999; }

  // Parallax por giroscopio (Android no pide permiso). Suave y acotado.
  function onTilt(e) {
    const g = e.gamma, b = e.beta;
    if (g == null || b == null) return;
    const tx = Math.max(-1, Math.min(1, g / 28));
    const ty = Math.max(-1, Math.min(1, (b - 45) / 28));
    tilt.x += (tx - tilt.x) * 0.12; tilt.y += (ty - tilt.y) * 0.12;   // lerp
    ultimoTilt = Date.now();
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  canvas.addEventListener('touchmove', onTouch, { passive: true });
  canvas.addEventListener('mousemove', onTouch);
  canvas.addEventListener('touchend', offTouch);
  canvas.addEventListener('mouseleave', offTouch);
  // Tap (cambia patrón del iris) y doble-tap (onda) para el modo 'sello'.
  function onTap(e) {
    const r = canvas.getBoundingClientRect();
    const pt = (e.changedTouches && e.changedTouches[0]) || e;
    touch.x = (pt.clientX || 0) - r.left; touch.y = (pt.clientY || 0) - r.top; touch.on = true;
    const ahora = Date.now();
    if (ahora - selloUltimoTap < 320) { selloBurst = ahora; selloUltimoTap = 0; }
    else { selloEstilo = selloEstilo ? 0 : 1; selloUltimoTap = ahora; }
  }
  canvas.addEventListener('touchstart', onTap, { passive: true });
  canvas.addEventListener('mousedown', onTap);
  try { window.addEventListener('deviceorientation', onTilt); } catch (e) {}

  return {
    start: start, stop: stop, resize: resize,
    setModo: setModo, setTema: setTema, setImagen: setImagen, setVideo: setVideo,
    setConfigImg: setConfigImg, getConfigImg: getConfigImg,
    getModo: function () { return modo; }, getTema: function () { return tema; },
  };
}

const API = { posBlob, nueva, ruido, crearWallpaper, COLORES, TEMAS, MODOS };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiWallpaper = API;

})();
