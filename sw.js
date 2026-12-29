const CACHE_NAME = 'asagi-pwa-v283';
const APP_SHELL = [
  './',
  './index.html',
  './ui-adapt.js',
  './brain-router.js',
  './asagi-apps.js',
  './bots.js',
  './bandeja.js',
  './actualizador.js',
  './sync-memoria.js',
  './mapa_mundo.js',
  './enlace.js',
  './personalidad.js',
  './vinculo.js',
  './memoria-panel.js',
  './feed.js',
  './memoria-sync.js',
  './repartidor.js',
  './utilidad.js',
  './razonamiento.js',
  './noticias.js',
  './memoria.js',
  './video-memoria.js',
  './rea.js',
  './piloto.js',
  './termux-saber.js',
  './diagrama.js',
  './enlace-qr.js',
  './mundo.js',
  './kodama.js',
  './dinero.js',
  './celular.js',
  './diseno.js',
  './skills-carpeta.js',
  './pantalla.js',
  './reintento.js',
  './uso.js',
  './vista-previa.js',
  './flujos.js',
  './conexiones.js',
  './herramientas-web.js',
  './tutor-idiomas.js',
  './compresor.js',
  './formulario.js',
  './google-login.js',
  './notas-rag.js',
  './interprete.js',
  './constructor.js',
  './equipo.js',
  './respaldo.js',
  './escucha.js',
  './modelo-grande.js',
  './voz.js',
  './launcher.js',
  './wallpaper.js',
  './defensa.js',
  './gestures.js',
  './palette.js',
  './conocimiento.js',
  './escucha-resumen.js',
  './escucha-continua.js',
  './modo-ligero.js',
  './clave-remota.js',
  './aria-cerebro.js',
  './enjambre.js',
  './foto-ia.js',
  './monitor.js',
  './recon.js',
  './retro.js',
  './ui-fx.js',
  './dictado.js',
  './pendientes.js',
  './notificar.js',
  './enlace-adb.js',
  './herramientas.js',
  './enlace-lan.js',
  './workmanager.js',
  './niveles.js',
  './manos.js',
  './vistas.js',
  './estudia.js',
  './citas.js',
  './personajes.js',
  './sin-cerebro.js',
  './navegador-lector.js',
  './navegador.js',
  './kilo-celular.js',
  './panel-enlace.js',
  './openverse.js',
  './osint.js',
  './wiki.js',
  './notificaciones.js',
  './habilidades.js',
  './musica.js',
  './resumen-dia.js',
  './compras.js',
  './vencimientos.js',
  './menu.js',
  './sobre-mi.js',
  './calculos.js',
  './gemini-guia.js',
  './google.js',
  './memoria-ia.js',
  './buscar-mis-cosas.js',
  './conversacion.js',
  './rutinas.js',
  './escudo.js',
  './chrome.js',
  './youtube.js',
  './redes.js',
  './compartir.js',
  './precios.js',
  './vigia-web.js',
  './explorar.js',
  './efectos.js',
  './centro.js',
  './entrevista.js',
  './instintos.js',
  './intenciones.js',
  './intenciones-registro.js',
  './traspaso.js',
  './aprende.js',
  './iniciativa.js',
  './creador.js',
  './recetas.js',
  './editor.js',
  './ojos.js',
  './tipeo.js',
  './agente.js',
  './utiles.js',
  './personajes/indice.json',
  './personajes/patrick-jane.json',
  './personajes/barney-stinson.json',
  './piensa.js',
  './discord.js',
  './dispositivos.js',
  './radio.js',
  './styles.css',
  './tema-asagi.css',
  './avatar.js',
  './progreso.js',
  './rollercoin.js',
  './assets/icon.svg',
  './config-enlace.js',
  './lottie-anim.js',
  './persona.js',
  './enfoque.js',
  './juegos.js',
  './racha.js',
  './recuerdo.js',
  './assets/vendor/lottie.min.js',
  './assets/anim/pulso.json',
  './app.js',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Solo la propia app (mismo origen) pasa por la cache. Todo lo externo
  // (GitHub del enlace, DNS, monitor, noticias, IA) va SIEMPRE directo a la red:
  // cachearlo devolvia respuestas viejas para siempre.
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
