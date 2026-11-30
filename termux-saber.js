;(function () {
// ASAGI - "Manual" de Termux + Nix: qué puede hacer ASAGI en el celular y con qué
// comando. Solo capacidades BENIGNAS (multimedia, archivos, texto, dev, info del
// equipo, IA local, Nix). Nada ofensivo/ataque (eso es de Kilo, regla 10).
// PURO y testeable. ASAGI lo usa para: listar lo que puede, y sugerir el comando
// para una tarea en palabras ("cómo bajo un video", "convierte audio"...).
'use strict';

// cmd: plantilla; {x}/{url}/{archivo} = lo que pone el usuario. pkg: paquete a instalar (pkg install -y pkg).
// k: palabras clave (español) para sugerir por tarea.
var CAT = [
  { grupo: '⬇️ Descargar', items: [
    { que: 'Bajar video de YouTube/redes', cmd: 'yt-dlp "{url}"', pkg: 'yt-dlp', k: ['baja','bajar','descarga','video','youtube','tiktok','reel','descargar video'] },
    { que: 'Bajar solo el audio (mp3)', cmd: 'yt-dlp -x --audio-format mp3 "{url}"', pkg: 'yt-dlp', k: ['audio','mp3','musica','cancion','solo audio','extraer audio'] },
    { que: 'Bajar un archivo de una URL', cmd: 'curl -fLO "{url}"', pkg: 'curl', k: ['archivo','url','link','descargar archivo','curl','wget'] }
  ]},
  { grupo: '🎬 Convertir / multimedia', items: [
    { que: 'Convertir video a MP4', cmd: 'ffmpeg -i "{archivo}" salida.mp4', pkg: 'ffmpeg', k: ['convierte','convertir','video','mp4','formato'] },
    { que: 'Convertir/extraer audio a MP3', cmd: 'ffmpeg -i "{archivo}" -q:a 2 salida.mp3', pkg: 'ffmpeg', k: ['convertir audio','audio a mp3','pasar a mp3','video a audio','sacar audio','extraer audio','a mp3'] },
    { que: 'Comprimir/achicar un video', cmd: 'ffmpeg -i "{archivo}" -vcodec libx264 -crf 28 chico.mp4', pkg: 'ffmpeg', k: ['comprime','comprimir','achicar','reducir video','pesa menos'] },
    { que: 'Cortar un trozo (desde 00:10, 15s)', cmd: 'ffmpeg -ss 00:00:10 -i "{archivo}" -t 15 -c copy corte.mp4', pkg: 'ffmpeg', k: ['corta','cortar','recortar','trozo','clip'] },
    { que: 'Unir varios PDF / imágenes a PDF', cmd: 'img2pdf *.jpg -o salida.pdf', pkg: 'img2pdf', k: ['pdf','unir pdf','imagenes a pdf','juntar'] }
  ]},
  { grupo: '🖼️ Imágenes', items: [
    { que: 'Redimensionar una imagen', cmd: 'magick "{archivo}" -resize 50% chica.jpg', pkg: 'imagemagick', k: ['imagen','redimensiona','achicar foto','resize','escala'] },
    { que: 'Convertir imagen (png↔jpg…)', cmd: 'magick "{archivo}" salida.png', pkg: 'imagemagick', k: ['convierte imagen','png','jpg','webp','formato imagen'] },
    { que: 'Hacer un código QR', cmd: 'qrencode -o qr.png "{x}"', pkg: 'qrencode', k: ['qr','codigo qr','genera qr'] }
  ]},
  { grupo: '📄 Texto / documentos / datos', items: [
    { que: 'Convertir documentos (md↔docx↔pdf…)', cmd: 'pandoc "{archivo}" -o salida.pdf', pkg: 'pandoc', k: ['documento','pandoc','docx','markdown','convertir documento'] },
    { que: 'Leer/filtrar JSON', cmd: 'jq "." "{archivo}"', pkg: 'jq', k: ['json','filtrar json','leer json'] },
    { que: 'Buscar texto en archivos', cmd: 'grep -rn "{x}" .', pkg: 'grutils', k: ['busca texto','grep','encontrar palabra'] }
  ]},
  { grupo: '🧠 IA local (sin internet)', items: [
    { que: 'Chatear con el modelo local (ya lo usa ASAGI)', cmd: 'llama-cli -m ~/asagi-3b.gguf', pkg: 'llama-cpp', k: ['ia','modelo','cerebro','chat local','llama'] },
    { que: 'Transcribir audio a texto (voz→texto)', cmd: 'whisper-cpp -m ~/ggml-base.bin -f "{archivo}" -l es', pkg: 'whisper-cpp', k: ['transcribe','transcribir','voz a texto','subtitulos','audio a texto','whisper'] }
  ]},
  { grupo: '🗂️ Archivos', items: [
    { que: 'Ver qué ocupa espacio', cmd: 'du -sh * | sort -h', pkg: '', k: ['espacio','ocupa','pesado','du','que llena'] },
    { que: 'Comprimir en .zip', cmd: 'zip -r paquete.zip "{archivo}"', pkg: 'zip', k: ['zip','comprimir carpeta','empaquetar'] },
    { que: 'Descomprimir un .zip', cmd: 'unzip "{archivo}"', pkg: 'unzip', k: ['descomprime','unzip','abrir zip'] },
    { que: 'Buscar un archivo por nombre', cmd: 'find . -iname "*{x}*"', pkg: '', k: ['encontrar archivo','buscar archivo','find','donde esta'] }
  ]},
  { grupo: '📱 Equipo (Termux:API)', items: [
    { que: 'Nivel de batería', cmd: 'termux-battery-status', pkg: 'termux-api', k: ['bateria','pila','carga'] },
    { que: 'Copiar al portapapeles', cmd: 'termux-clipboard-set "{x}"', pkg: 'termux-api', k: ['portapapeles','copiar','clipboard'] },
    { que: 'Mandar una notificación', cmd: 'termux-notification -t "ASAGI" -c "{x}"', pkg: 'termux-api', k: ['notificacion','avisar','notificar'] },
    { que: 'Ubicación GPS', cmd: 'termux-location', pkg: 'termux-api', k: ['ubicacion','gps','donde estoy'] }
  ]},
  { grupo: '🛠️ Desarrollo', items: [
    { que: 'Correr Python', cmd: 'python "{archivo}"', pkg: 'python', k: ['python','script','correr py'] },
    { que: 'Correr Node.js', cmd: 'node "{archivo}"', pkg: 'nodejs', k: ['node','javascript','js'] },
    { que: 'Clonar un repo de Git', cmd: 'git clone "{url}"', pkg: 'git', k: ['git','clonar','repo','github'] }
  ]},
  { grupo: '📶 Red (solo consulta)', items: [
    { que: 'Probar si hay internet / a un sitio', cmd: 'ping -c 4 "{x}"', pkg: '', k: ['ping','internet','conexion','alcanza'] },
    { que: 'Ver una web en texto', cmd: 'curl -fsSL "{url}"', pkg: 'curl', k: ['ver web','descargar pagina','html'] }
  ]},
  { grupo: '❄️ Nix (miles de programas sin instalar)', items: [
    { que: 'Correr CUALQUIER herramienta sin instalarla', cmd: 'nix: {x}', pkg: '', k: ['nix','sin instalar','herramienta','programa','ejecutar'] },
    { que: 'Ejemplo: cowsay, figlet, neofetch…', cmd: 'nix: cowsay hola', pkg: '', k: ['cowsay','figlet','ejemplo nix'] }
  ]}
];

function _norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

// Todas las capacidades, plano. PURO.
function todas() { var a = []; CAT.forEach(function (c) { c.items.forEach(function (it) { a.push(Object.assign({ grupo: c.grupo }, it)); }); }); return a; }

// Sugerir el/los comandos para una tarea en palabras. Devuelve [{que, cmd, pkg, grupo, puntos}]. PURO.
function sugerir(texto) {
  var t = _norm(texto), res = [];
  todas().forEach(function (it) {
    var p = 0;
    it.k.forEach(function (kw) { if (t.indexOf(_norm(kw)) >= 0) p += kw.indexOf(' ') >= 0 ? 3 : 1; });
    if (_norm(it.que).split(' ').some(function (w) { return w.length > 3 && t.indexOf(w) >= 0; })) p += 1;
    if (p > 0) res.push(Object.assign({ puntos: p }, it));
  });
  return res.sort(function (a, b) { return b.puntos - a.puntos; }).slice(0, 4);
}

// Texto de ayuda: todo lo que ASAGI puede hacer con Termux/Nix, por grupos. PURO.
function ayuda() {
  var L = ['🧰 Lo que puedo hacer en tu celular con Termux + Nix:', ''];
  CAT.forEach(function (c) {
    L.push(c.grupo);
    c.items.forEach(function (it) { L.push('• ' + it.que + (it.pkg ? '  (' + it.pkg + ')' : '')); });
    L.push('');
  });
  L.push('Dime la tarea en palabras (ej.: «cómo bajo un video», «convierte este audio a mp3») y te doy el comando. Para ejecutarlo: «termux: <comando>» o «nix: <programa>».');
  return L.join('\n');
}

// Respuesta a "cómo hago X": muestra el/los comandos sugeridos. PURO.
function comoHago(tarea) {
  var s = sugerir(tarea);
  if (!s.length) return 'No tengo un comando listo para eso. Prueba «qué puedo hacer con termux» para ver la lista, o «termux: <comando>» directo.';
  var L = ['🧰 Para «' + String(tarea).trim() + '» en Termux:', ''];
  s.forEach(function (it) {
    L.push('• ' + it.que + (it.pkg ? '  — instala: pkg install -y ' + it.pkg : ''));
    L.push('  ' + it.cmd);
  });
  L.push('', 'Ejecuta con «termux: <comando>» (cambia {url}/{archivo}/{x} por lo tuyo).');
  return L.join('\n');
}

var API = { CAT: CAT, todas: todas, sugerir: sugerir, ayuda: ayuda, comoHago: comoHago };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
if (typeof window !== 'undefined') window.AsagiTermuxSaber = API;

})();
